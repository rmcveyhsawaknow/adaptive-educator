import { Box3, Color, Light, PerspectiveCamera, Sphere, Vector3, type Scene } from 'three'
import type { StudyModel } from '../../schema/content'
import type { Inset } from '../core/stage'
import { NOTHING_TAKEN, type PagePart } from '../interaction/page'
import type { World } from '../interaction/world'
import { COLOR } from '../look'
import { mountBars, type Bars } from './bars'
import { CLEAR, Labels, type Anchor } from './labels'
import type { StudyOrbit } from './orbit'
import { MODEL_LAYER, type StudyModelView } from './view'
import './study.css'

// What lies over the picture of a study model: the names of its parts, a close-up in the corner and the controls.

/** The picture in the corner. The sizes are in pixels, and `share` is of the width of the scene. */
const CLOSE_UP = { fov: 30, share: 0.22, least: 96, most: 210, background: new Color(COLOR.cream) }
/** A part wider than this share of the model fills the picture anyway. */
const LARGE = 0.6
const EDGE = 8

/** What the learner looks at in this frame. */
export interface Attention {
  /** The part that was picked or is pointed at. */
  subject?: string
  /** The part for the close-up. */
  close?: string
  /** The parts that a step is about. All that can be seen, unless set. */
  parts?: readonly string[]
  eye: Vector3
  /** Changes when the parts may be hidden by others than before. */
  pose: string
  /** Where the process stands. */
  phase: number
  /** Half the width of the model for each meter of distance. */
  share: number
}

export class StudyCover {
  readonly element = document.createElement('div')
  /** The picture to draw in the corner now. */
  closeUp: Inset | undefined
  readonly #model: StudyModel
  readonly #view: StudyModelView
  readonly #scene: Scene
  readonly #camera: PerspectiveCamera
  readonly #labels: Labels
  readonly #bars: Bars
  readonly #taken: NonNullable<PagePart['taken']>
  readonly #sizes: ResizeObserver
  readonly #frame = document.createElement('div')
  readonly #caption = document.createElement('span')
  /** The close-up as it was drawn last. It stands in for it while nothing changes. */
  readonly #copy = document.createElement('canvas')
  readonly #near = new PerspectiveCamera(CLOSE_UP.fov, 1, 0.005, 5)
  readonly #box = new Box3()
  readonly #sphere = new Sphere()
  readonly #point = new Vector3()
  #lit = false
  /** What decided how the last frame looked, and for how many frames that has been the same. */
  #last: readonly unknown[] = []
  #same = 0
  /** What the places of the labels were last looked for with. */
  #sought = ''

  constructor(
    world: World,
    id: string,
    model: StudyModel,
    view: StudyModelView,
    orbit: StudyOrbit,
    scene: Scene,
    camera: PerspectiveCamera,
    taken: PagePart['taken'] = () => NOTHING_TAKEN,
  ) {
    this.#taken = taken
    this.#model = model
    this.#view = view
    this.#scene = scene
    this.#camera = camera
    this.#near.layers.set(MODEL_LAYER)
    this.#labels = new Labels(model, (part) => {
      const subject = `${id}-${part}`
      world.setFocus(subject)
      world.perform(`inspect:${subject}`)
    })
    this.#bars = mountBars(world, id, model, orbit)
    this.#frame.className = 'study-close-up'
    this.#frame.setAttribute('aria-hidden', 'true')
    this.#frame.append(this.#copy, this.#caption)
    this.element.className = 'study-cover'
    this.element.append(this.#labels.element, this.#frame, this.#bars.element)
    // The size of the text can change, for example with the look for an age.
    this.#sizes = new ResizeObserver(() => {
      this.#labels.forget()
      this.#last = []
    })
    this.#sizes.observe(this.#bars.element.lastElementChild!)
  }

  update({ subject, close, parts, eye, pose, phase, share }: Attention): void {
    const { clientWidth: width, clientHeight: height } = this.element
    if (!width || !height) return
    const words = this.#taken()
    if (
      this.#isAsBefore([
        width,
        height,
        words.width,
        words.height,
        subject,
        close,
        pose,
        phase,
        this.#view.looks,
      ])
    ) {
      this.#same++
      // The first of these frames makes the copy of the close-up.
      this.closeUp &&= this.#same > 1 ? undefined : { ...this.closeUp, copy: this.#copy }
      this.#copy.hidden = false
      return
    }
    this.#same = 0
    this.#copy.hidden = true
    const bottom = height - this.#bars.height - EDGE / 2
    this.closeUp =
      close && this.#view.isOpen(close) ? this.#lookCloser(close, eye, width, bottom) : undefined
    this.#frame.hidden = !this.closeUp
    if (this.closeUp) {
      this.#caption.textContent = this.#model.parts.find(({ id }) => id === close)!.name
      for (const [name, value] of Object.entries(this.closeUp.box))
        this.#frame.style.setProperty(name, `${value}px`)
    }

    const named = this.#model.parts
      .map(({ id }) => id)
      .filter((id) => this.#view.isOpen(id) && (!parts || parts.includes(id) || id === subject))
      .sort((a, b) => Number(b === subject) - Number(a === subject))
    this.#sought = `${pose} ${named.join()}`
    const places = this.#view.anchors(named, eye, this.#sought)
    const anchors = named.flatMap((id): Anchor[] => {
      const point = places.get(id)?.project(this.#camera)
      if (!point || Math.abs(point.z) > 1) return []
      return [{ id, x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height }]
    })
    const { fov, aspect } = this.#camera
    const half = (share / Math.tan((fov * Math.PI) / 360) / aspect) * (width / 2)
    this.#labels.update({
      anchors,
      subject,
      area: {
        width: width - this.#bars.side - EDGE,
        top: this.#bars.top,
        topLeft: words.height ? Math.max(this.#bars.top, words.height + EDGE) : undefined,
        bottom,
        // Only when the close-up reaches into the column.
        bottomLeft:
          this.closeUp && 2 * EDGE + this.closeUp.box.width > width / 2 - half - this.#labels.widest - CLEAR
            ? this.closeUp.box.top - EDGE / 2
            : undefined,
        from: width / 2 - half,
        to: width / 2 + half,
      },
    })
  }

  /** The learner is somewhere else. When they come back, everything is drawn again. */
  rest(): void {
    this.closeUp = undefined
    this.#last = []
    // The room may have other lights by then.
    this.#lit = false
  }

  /** Whether nothing has changed since the last frame, so that the labels and the close-up can stay as they are. */
  #isAsBefore(now: unknown[]): boolean {
    // A camera that comes to rest goes on by less and less. A tenth of a millimeter cannot be seen.
    const places = [this.#camera.matrixWorld, this.#view.object.matrixWorld, this.#camera.projectionMatrix]
    now.push(...places.flatMap(({ elements }) => elements.map((n) => Math.round(n * 1e4))))
    const isSame = this.#view.hasLooked(this.#sought) && now.every((value, i) => value === this.#last[i])
    this.#last = now
    return isSame
  }

  /** A part from near by, seen from where the learner is. */
  #lookCloser(part: string, eye: Vector3, width: number, bottom: number): Inset | undefined {
    const box = this.#box.setFromObject(this.#view.parts[part])
    if (box.isEmpty()) return undefined
    const { center, radius } = box.getBoundingSphere(this.#sphere)
    if (radius > (LARGE * this.#view.bounds.getSize(this.#point).length()) / 2) return undefined
    if (!this.#lit)
      this.#scene.traverse((node) => {
        if (node instanceof Light) node.layers.enable(MODEL_LAYER)
      })
    this.#lit = true
    const side = Math.round(Math.min(CLOSE_UP.most, Math.max(CLOSE_UP.least, width * CLOSE_UP.share)))
    this.#near.position
      .copy(eye)
      .sub(center)
      .setLength(radius / Math.sin((CLOSE_UP.fov * Math.PI) / 360))
      .add(center)
    this.#near.lookAt(center)
    this.#near.updateMatrixWorld()
    return {
      camera: this.#near,
      box: { left: EDGE, top: bottom - side, width: side, height: side },
      background: CLOSE_UP.background,
    }
  }

  dispose(): void {
    this.#sizes.disconnect()
    this.#bars.dispose()
    this.element.remove()
  }
}
