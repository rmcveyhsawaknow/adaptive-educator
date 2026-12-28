import { Mesh, WebGLRenderer, type Color, type PerspectiveCamera, type Scene } from 'three'
import { AssetCache, type AssetScope } from './assets'
import { prefersLessMotion } from '../../ui/look'
import {
  FrameGovernor,
  pickTier,
  QUALITY,
  type DeviceCapability,
  type QualityMode,
  type QualitySettings,
} from './quality'
import { disposeTree, LeakWatch } from './resources'

export interface FrameInfo {
  /** Seconds since the last frame, at most 0.1 so nothing jumps after a stall. */
  delta: number
  /** Seconds this scene has been running, not counting pauses. */
  elapsed: number
  /** The learner asked for less motion. Skip camera sway, idle animation and long transitions. */
  reducedMotion: boolean
}

export interface EnvironmentContext {
  /** Load every shared texture and model through this. */
  assets: AssetScope
  quality: QualitySettings
  /** Aborted when the learner moves on before the scene is ready. */
  signal: AbortSignal
  /** For light that is made on the device. A scene must not draw with it by itself. */
  renderer?: WebGLRenderer
}

/**
 * One place the learner can be. The stage draws `scene` through `camera`, keeps the camera's aspect ratio
 * right, and frees everything in `scene` afterwards. The hooks are optional.
 */
export interface EnvironmentScene {
  scene: Scene
  camera: PerspectiveCamera
  /** The scene is on screen for the first time. */
  enter?(): void
  update?(frame: FrameInfo): void
  /** A second, smaller picture of the same scene on top of the first, for this frame. */
  inset?(): Inset | undefined
  /** Drawing starts: right after `enter`, and again after every pause. Start sound and timers here. */
  resume?(): void
  /** Drawing stops: the tab is hidden, the app paused, the graphics context is lost, or the learner is leaving. */
  pause?(): void
  /** The tier changed while the scene is live. Pixel ratio and shadows are already handled. */
  setQuality?(quality: QualitySettings): void
  /**
   * Frames take too long. Makes what the scene can spare lighter, such as the detail of a study model, before the whole
   * picture gets worse. Returns false when there is nothing left.
   */
  lighten?(): boolean
  /** Textures drawn on the GPU, such as render targets, are empty after a lost context. Draw them again here. */
  contextRestored?(): void
  /** Free what is not in the scene graph: listeners, audio, render targets. */
  dispose?(): void
}

/** A picture in a corner, such as a close-up. */
export interface Inset {
  camera: PerspectiveCamera
  /** Where it goes on the canvas, in CSS pixels from its top left corner. */
  box: { left: number; top: number; width: number; height: number }
  background: Color
  /** Gets a copy of the picture, so that it need not be drawn again while nothing changes. */
  copy?: HTMLCanvasElement
}

export type EnvironmentLoader = (
  context: EnvironmentContext,
) => Promise<EnvironmentScene> | EnvironmentScene

export type StageEvent =
  /** `progress` runs from 0 to 1 and never goes back. */
  | { type: 'loading'; progress: number }
  | { type: 'entered' }
  | { type: 'quality'; quality: QualitySettings }
  /** Nothing can be drawn until `context-restored`. Offer the 2D mode if it does not come soon. */
  | { type: 'context-lost' }
  | { type: 'context-restored' }

export interface StageStats {
  geometries: number
  textures: number
  programs: number
  assets: number
  drawCalls: number
  triangles: number
}

export interface StageOptions {
  quality?: QualityMode
  onEvent?: (event: StageEvent) => void
}

interface Live {
  environment: EnvironmentScene
  assets: AssetScope
  elapsed: number
}

const MAX_DELTA_MS = 100
/** A longer gap means the tab was suspended, so it says nothing about how fast the device draws. */
const SUSPENDED_MS = 1000

function readCapability(renderer: WebGLRenderer): DeviceCapability {
  return {
    cores: navigator.hardwareConcurrency,
    memoryGB: (navigator as { deviceMemory?: number }).deviceMemory,
    touch: matchMedia('(pointer: coarse)').matches,
    maxTextureSize: renderer.capabilities.maxTextureSize,
  }
}

/** Runs a scene's hook. A mistake in one environment must not stop the stage from cleaning up or moving on. */
function attempt(hook: () => void) {
  try {
    hook()
  } catch (error) {
    console.error('An environment hook failed', error)
  }
}

/**
 * The one renderer and canvas that every environment shares. Create it once, keep the canvas in the page across
 * routes, and call `goTo` to change places.
 */
export class Stage {
  readonly #renderer: WebGLRenderer
  readonly #canvas: HTMLCanvasElement
  readonly #assets = new AssetCache()
  readonly #onEvent: (event: StageEvent) => void
  readonly #motion = matchMedia('(prefers-reduced-motion: reduce)')
  readonly #leaks = new LeakWatch()
  readonly #listeners = new AbortController()
  readonly #resizeObserver: ResizeObserver
  readonly #governor: FrameGovernor
  #mode: QualityMode
  #live: Live | null = null
  #loading: AbortController | null = null
  #running = false
  #pausedByApp = false
  #calm = false
  #contextLost = false
  #disposed = false
  #lastFrame: number | null = null
  /** The size on the page that the canvas was last drawn for. */
  #size = ''

  /** Throws when WebGL2 is not available. Check `supportsWebGL2` first and use the 2D mode instead. */
  constructor(canvas: HTMLCanvasElement, { quality = 'auto', onEvent = () => {} }: StageOptions = {}) {
    this.#canvas = canvas
    this.#onEvent = onEvent
    this.#mode = quality
    this.#renderer = new WebGLRenderer({ canvas, antialias: true })
    // Study models are cut open with a plane of their own.
    this.#renderer.localClippingEnabled = true
    // A frame can have two pictures, and both count.
    this.#renderer.info.autoReset = false
    this.#governor = new FrameGovernor(pickTier(readCapability(this.#renderer)))
    this.#applyQuality()

    const { signal } = this.#listeners
    // Added after the renderer's own listeners, so the renderer has already rebuilt its state when these run.
    canvas.addEventListener('webglcontextlost', () => this.#onContextLost(), { signal })
    canvas.addEventListener('webglcontextrestored', () => this.#onContextRestored(), { signal })
    document.addEventListener('visibilitychange', () => this.#syncRunning(), { signal })
    this.#resizeObserver = new ResizeObserver(() => {
      // The first report after the canvas appears is often the size the new place was just drawn at.
      if (this.#size === this.#canvasSize) return
      this.#resize()
      this.step(0)
    })
    this.#resizeObserver.observe(canvas)
  }

  get quality(): QualitySettings {
    return QUALITY[this.#mode === 'auto' ? this.#governor.tier : this.#mode]
  }

  /** False before the first environment, and after one that threw on its first frame. */
  get occupied(): boolean {
    return this.#live !== null
  }

  get stats(): StageStats {
    const { memory, render, programs } = this.#renderer.info
    return {
      geometries: memory.geometries,
      textures: memory.textures,
      programs: programs?.length ?? 0,
      assets: this.#assets.size,
      drawCalls: render.calls,
      triangles: render.triangles,
    }
  }

  /**
   * Loads an environment while the current one stays on screen, then swaps and frees the old one. Resolves to
   * true once the new one is live, or false when a later `goTo` or `dispose` replaced this call. When loading
   * fails the promise rejects and the current environment stays. When the new scene throws on its first frame
   * the promise also rejects, but the old scene is gone by then and the stage is empty.
   */
  async goTo(load: EnvironmentLoader): Promise<boolean> {
    if (this.#disposed) throw new Error('The stage has been disposed')
    this.#loading?.abort()
    const loading = new AbortController()
    this.#loading = loading
    const { signal } = loading

    let progress = 0
    const report = (value: number) => {
      if (this.#loading !== loading) return // replaced, or live and loading more on demand
      progress = Math.max(progress, value)
      this.#onEvent({ type: 'loading', progress })
    }
    const assets = this.#assets.scope((loaded, total) => report(loaded / (total + 1)))
    report(0)

    let environment: EnvironmentScene
    try {
      environment = await load({ assets, quality: this.quality, signal, renderer: this.#renderer })
    } catch (error) {
      assets.release()
      if (signal.aborted) return false
      this.#loading = null
      throw error
    }
    const next: Live = { environment, assets, elapsed: 0 }
    if (signal.aborted) {
      this.#free(next)
      return false
    }

    report(1)
    this.#loading = null
    this.#leave()
    this.#live = next
    try {
      this.#resize()
      environment.setQuality?.(this.quality) // the tier may have moved while loading
      environment.enter?.()
      this.step(0) // shows the new place even while paused
    } catch (error) {
      if (this.#live === next) this.#live = null
      this.#free(next)
      throw error
    }
    if (this.#live !== next) return false // the scene itself moved on
    this.#syncRunning()
    this.#onEvent({ type: 'entered' })
    return true
  }

  /** Gives up on a `goTo` that is still loading. It resolves to false and the current environment stays. */
  cancelLoading(): void {
    this.#loading?.abort()
    this.#loading = null
  }

  /** Leaves the current place, stops any loading and frees both, for example when the 2D mode takes over. */
  clear(): void {
    this.cancelLoading()
    this.#leave()
  }

  /** Stops drawing, for example while a 2D screen covers the canvas. */
  pause(): void {
    this.#pausedByApp = true
    this.#syncRunning()
  }

  resume(): void {
    this.#pausedByApp = false
    this.#syncRunning()
  }

  setQuality(mode: QualityMode): void {
    if (mode === this.#mode) return
    this.#mode = mode
    this.#governor.reset()
    this.#applyQuality()
  }

  /** Moves as little as when the learner asked for less motion, for example during an assessment. */
  setCalm(calm: boolean): void {
    this.#calm = calm
  }

  /** The learner's own setting comes first. A page that has not applied it follows the device. */
  get #reducedMotion(): boolean {
    if (this.#calm) return true
    return document.documentElement.dataset.motion === undefined
      ? this.#motion.matches
      : prefersLessMotion()
  }

  /** Advances the scene by `ms` and draws one frame. Pause first to control time exactly, as the tests do. */
  step(ms: number): void {
    const live = this.#live
    if (!live || this.#contextLost) return
    const delta = Math.min(ms, MAX_DELTA_MS) / 1000
    live.elapsed += delta
    live.environment.update?.({ delta, elapsed: live.elapsed, reducedMotion: this.#reducedMotion })
    if (this.#live !== live) return // the update left this place, so it must not be drawn again
    const { scene, camera } = live.environment
    this.#renderer.info.reset()
    this.#renderer.render(scene, camera)
    const inset = live.environment.inset?.()
    if (inset) this.#drawInset(scene, inset)
  }

  #drawInset(scene: Scene, { camera, box: { left, top, width, height }, background, copy }: Inset) {
    const renderer = this.#renderer
    const { clientWidth, clientHeight } = this.#canvas
    const behind = scene.background
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    scene.background = background
    // Nothing has moved since the first picture, so its shadows are still right.
    renderer.shadowMap.autoUpdate = false
    renderer.setScissorTest(true)
    renderer.setViewport(left, clientHeight - top - height, width, height)
    renderer.setScissor(left, clientHeight - top - height, width, height)
    try {
      renderer.render(scene, camera)
    } finally {
      renderer.setScissorTest(false)
      renderer.setViewport(0, 0, clientWidth, clientHeight)
      renderer.shadowMap.autoUpdate = true
      scene.background = behind
    }
    if (!copy) return
    const ratio = renderer.getPixelRatio()
    copy.width = width * ratio
    copy.height = height * ratio
    copy
      .getContext('2d')
      ?.drawImage(
        this.#canvas,
        left * ratio,
        top * ratio,
        copy.width,
        copy.height,
        0,
        0,
        copy.width,
        copy.height,
      )
  }

  dispose(): void {
    if (this.#disposed) return
    this.#disposed = true
    this.#loading?.abort()
    this.#leave()
    this.#listeners.abort()
    this.#resizeObserver.disconnect()
    this.#renderer.dispose()
  }

  #frame = (now: number) => {
    const ms = this.#lastFrame === null ? 0 : now - this.#lastFrame
    this.#lastFrame = now
    this.step(ms)
    if (
      this.#mode === 'auto' &&
      ms > 0 &&
      ms < SUSPENDED_MS &&
      this.#governor.sample(ms, () => this.#live?.environment.lighten?.() ?? false)
    )
      this.#applyQuality()
  }

  /** One place decides whether the loop runs, so hidden tabs, app pauses and context loss cannot disagree. */
  #syncRunning() {
    this.#setRunning(!!this.#live && !this.#pausedByApp && !this.#contextLost && !document.hidden)
  }

  #setRunning(run: boolean) {
    if (run === this.#running) return
    this.#running = run
    this.#lastFrame = null
    this.#governor.reset()
    this.#renderer.setAnimationLoop(run ? this.#frame : null)
    const environment = this.#live?.environment
    attempt(() => (run ? environment?.resume?.() : environment?.pause?.()))
  }

  #leave() {
    const old = this.#live
    if (!old) return
    this.#setRunning(false)
    this.#live = null
    this.#free(old)
    if (import.meta.env.DEV) {
      const { geometries, textures } = this.#renderer.info.memory
      if (this.#leaks.left(geometries + textures)) {
        console.warn(
          `Environments are leaking: ${geometries} geometries and ${textures} textures left behind.`,
        )
      }
    }
  }

  #free({ environment, assets }: Live) {
    attempt(() => environment.dispose?.())
    // Everything the scene owns is freed here, so an environment cannot forget to.
    disposeTree(environment.scene, (resource) => this.#assets.owns(resource))
    assets.release()
    this.#renderer.renderLists.dispose()
  }

  #applyQuality() {
    const { quality } = this
    const shadows = this.#renderer.shadowMap
    const shadowsChanged = shadows.enabled !== quality.shadows
    shadows.enabled = quality.shadows
    this.#resize()
    if (this.#live) {
      // Materials are compiled with or without shadows, so they must be built again.
      if (shadowsChanged) {
        this.#live.environment.scene.traverse((node) => {
          if (node instanceof Mesh) for (const item of [node.material].flat()) item.needsUpdate = true
        })
      }
      this.#live.environment.setQuality?.(quality)
    }
    this.step(0)
    this.#onEvent({ type: 'quality', quality })
  }

  get #canvasSize(): string {
    return `${this.#canvas.clientWidth}x${this.#canvas.clientHeight}`
  }

  /** Resizing clears the canvas, so draw a frame afterwards, even while paused. */
  #resize() {
    this.#size = this.#canvasSize
    const { clientWidth: width, clientHeight: height } = this.#canvas
    if (!width || !height) return // hidden by a 2D screen
    const pixelRatio = Math.min(devicePixelRatio, this.quality.maxPixelRatio)
    this.#renderer.setDrawingBufferSize(width, height, pixelRatio)
    const live = this.#live
    if (!live) return
    live.environment.camera.aspect = width / height
    live.environment.camera.updateProjectionMatrix()
  }

  #onContextLost() {
    this.#contextLost = true
    this.#syncRunning()
    this.#onEvent({ type: 'context-lost' })
  }

  #onContextRestored() {
    this.#contextLost = false
    this.#leaks.reset() // the renderer starts counting again from zero
    this.#resize()
    attempt(() => this.#live?.environment.contextRestored?.())
    this.step(0)
    this.#syncRunning()
    this.#onEvent({ type: 'context-restored' })
  }
}
