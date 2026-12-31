import type { EnvironmentId } from '../engine/environment'
import type { LessonStep } from '../schema/content'
import type { Stage, StageEvent } from './core/stage'
import type { QualityMode } from './core/quality'
import { mountFlatView } from './flat/flat-view'
import type { InteractionHost, InteractiveLoader } from './interaction/interactive'
import type { World } from './interaction/world'
import type { StudyRequest } from './study/world'
import { Board, type QuestionCard } from './question-card'
import type { RoomSound } from './sound/player'
import { supportsWebGL2 } from './support'

export type SceneCue = Extract<LessonStep, { type: 'scene' }>['cue']
/** How a step wants the study model to be: its view, and a step of its process by id. */
export type StudyCue = Pick<Extract<LessonStep, { type: 'scene' }>, 'view' | 'step'>

export interface PlaceHost extends InteractionHost {
  /** The positioned box around the canvas and overlay. The drawing of the 2D mode goes in it. */
  view: HTMLElement
}

export interface PlaceToShow {
  environment: EnvironmentId
  /** Shared by the 3D view and the 2D mode, so nothing is lost when one replaces the other. */
  world: World
  /** Downloads the 3D scene. It is never called in 2D mode, so a device without WebGL skips the download. */
  load: () => Promise<InteractiveLoader> | InteractiveLoader
  /** Nothing moves by itself here, for example during an assessment. */
  calm?: boolean
  /** The model that stands here. */
  study?: StudyRequest
  /** Adds words that belong to the place, such as museum labels. They stay when the view changes. */
  words?: (root: HTMLElement) => () => void
}

/** Why the 2D mode is on. The learner chose it, or 3D is missing, stopped, or did not load for this place. */
export type FlatReason = 'chosen' | 'unsupported' | 'stopped' | 'failed'

export interface ViewState {
  flat: FlatReason | null
  /** False when switching to 3D would not work now. Hide the switch then. */
  can3D: boolean
}

export interface PlaceViewOptions {
  /** The learner's saved choice, `flatView` in their preferences. */
  flat?: boolean
  quality?: QualityMode
  onChange?: (state: ViewState) => void
  onStageEvent?: (event: StageEvent) => void
  /** A tool made a sound that a caption can name. */
  onSound?: (caption: string) => void
}

const NOTICES: Record<FlatReason, string> = {
  chosen: '',
  unsupported: 'This device cannot show 3D, so you are using the flat view. You can do everything here.',
  stopped: 'The 3D view stopped, so we switched to the flat view. You have not lost your place.',
  failed: 'The 3D view did not load, so we switched to the flat view. You have not lost your place.',
}

/** Browsers usually give a lost graphics context back within a second or two. */
const RESTORE_MS = 4000

/**
 * Shows places in 3D, or in 2D when the learner prefers it or 3D is not possible. Create one and keep it.
 * three.js is downloaded the first time a place is shown in 3D.
 */
export class PlaceView {
  readonly #host: PlaceHost
  readonly #board = new Board()
  readonly #roomFollowers = new Set<(isShown: boolean) => void>()
  #isRoomShown = true
  readonly #options: PlaceViewOptions
  #sound: Promise<RoomSound> | null = null
  /** What the sound was told last, for when its code has loaded. */
  #soundLevel = 0
  #ducked = false
  readonly #notice = document.createElement('p')
  readonly #words = document.createElement('div')
  #removeWords: (() => void) | null = null
  #stage: Promise<Stage> | null = null
  /** Where the learner is going, and how it should be shown. */
  #place: PlaceToShow | null = null
  #flat: FlatReason | null
  /** What is on screen. */
  #shown: { place: PlaceToShow; flat: FlatReason | null } | null = null
  #removeFlat: (() => void) | null = null
  #contextLost = false
  #paused = false
  #restoreTimer: ReturnType<typeof setTimeout> | undefined
  /** Counts draws, so a slow one that was replaced does nothing when it finishes. */
  #turn = 0
  #drawing: Promise<void> = Promise.resolve()

  constructor(host: PlaceHost, options: PlaceViewOptions = {}) {
    this.#host = {
      board: this.#board,
      room: (follow) => {
        this.#roomFollowers.add(follow)
        follow(this.#isRoomShown)
        return () => this.#roomFollowers.delete(follow)
      },
      ...host,
    }
    this.#options = options
    this.#flat = supportsWebGL2() ? (options.flat ? 'chosen' : null) : 'unsupported'
    // In the page from the start, so that screen readers read a notice when it appears.
    this.#notice.className = 'env-notice'
    this.#notice.setAttribute('role', 'status')
    host.panel.before(this.#notice)
    host.panel.prepend(this.#words)
  }

  /** The place on screen, which stays the old one while the next is loading. */
  get shown(): PlaceToShow | null {
    return this.#shown?.place ?? null
  }

  get state(): ViewState {
    return { flat: this.#flat, can3D: this.#flat !== 'unsupported' && !this.#contextLost }
  }

  /**
   * Takes the learner to a place. Showing the place that is already on screen gives up on one that is still
   * loading. Resolves to false when a later call went somewhere else.
   */
  async show(place: PlaceToShow): Promise<boolean> {
    this.#place = place
    if (this.#shown?.place === place) {
      this.#flat = this.#shown.flat
      this.#turn++
      const stage = await this.#openedStage()
      if (this.#place === place) stage?.cancelLoading()
      return this.#place === place
    }
    // Each place gets a new try, unless the learner chose the 2D mode or 3D cannot work now.
    if (this.#flat === 'failed' || (this.#flat === 'stopped' && !this.#contextLost)) this.#flat = null
    await this.#render()
    return this.#place === place
  }

  /**
   * Does what a `scene` step of a lesson asks for in the place on screen, in 3D and in 2D. `focus` and `play` go to
   * the thing and highlight it, `highlight` does so only when it is within reach, and `show` and `hide` do what they
   * say. Returns false when that is not possible here, and the words of the step say what matters.
   */
  cue(cue: SceneCue, target: string, how: StudyCue = {}): boolean {
    const { world, study } = this.shown ?? {}
    if (!world) return false
    if (study && how.view !== undefined) {
      const at = study.model.steps?.findIndex(({ id }) => id === how.step) ?? -1
      world.preset(study.id, 'view', how.view)
      world.preset(study.id, 'step', at + 1)
      world.preset(study.id, 'running', cue === 'play' && at < 0)
      // What the learner looked at before is not what this step is about.
      world.setValue(study.id, 'part', 'none')
      world.changed()
    }
    if (cue === 'focus' || cue === 'play') return world.pointAt(target)
    if (!world.things.some(({ id }) => id === target)) return false
    if (cue === 'show' || cue === 'hide') {
      world.setHidden(target, cue === 'hide')
      return true
    }
    const near = world.stationOf(target) === null || world.stationOf(target) === world.station
    return near && world.pointAt(target)
  }

  /** Turns movement in a place down or up again, also while it is on screen. */
  setCalm(place: PlaceToShow, calm = false): void {
    place.calm = calm
    if (this.shown !== place) return
    void this.#openedStage().then((stage) => stage?.setCalm(!!place.calm))
    void this.#updateSound()
  }

  /** How loud the rooms are, from 0 to 1. The code for sound is downloaded the first time it is above 0. */
  setSound(level: number): void {
    this.#soundLevel = level
    void this.#updateSound()
  }

  /** Turns the room down while something is read aloud. */
  duck(ducked: boolean): void {
    this.#ducked = ducked
    void this.#updateSound()
  }

  async #updateSound(): Promise<void> {
    if (!this.#sound && this.#soundLevel === 0) return
    this.#sound ??= import('./sound/player').then(({ RoomSound }) => new RoomSound(this.#options.onSound))
    let sound: RoomSound | undefined
    try {
      sound = await this.#sound
      sound.setLevel(this.#soundLevel)
      sound.duck(this.#ducked)
      sound.pause(this.#paused)
      if (this.#shown) sound.enter(this.#shown.place)
    } catch (error) {
      console.warn('The sound did not load. Everything it says is on the page too.', error)
      sound?.dispose()
      this.#sound = null
    }
  }

  /** Shows a question on the board of the room, or takes it down. It is a picture of what the page says. */
  present(card: QuestionCard | null): void {
    void this.#board.show(card)
  }

  /** Shows the room around the things, or a plain wall. It holds for the places that come later, too. */
  showRoom(isShown: boolean): void {
    this.#isRoomShown = isShown
    for (const follow of this.#roomFollowers) follow(isShown)
  }

  /** The learner's switch. Going back to 3D does nothing while `can3D` is false. */
  async setFlat(flat: boolean): Promise<void> {
    if (flat === (this.#flat !== null) || (!flat && !this.state.can3D)) return
    this.#flat = flat ? 'chosen' : null
    await this.#render()
  }

  /**
   * Stops drawing while a screen without a scene covers the room, which saves battery. It can be called at any
   * time, and holds for scenes that load later.
   */
  pause(): void {
    this.#setPaused(true)
  }

  resume(): void {
    this.#setPaused(false)
  }

  #setPaused(paused: boolean) {
    this.#paused = paused
    // Reads the latest value when the stage is ready, so quick calls cannot finish in the wrong order.
    void this.#openedStage().then((stage) => (this.#paused ? stage?.pause() : stage?.resume()))
    void this.#updateSound()
  }

  async dispose(): Promise<void> {
    this.#turn++
    this.#place = null
    this.#shown = null
    clearTimeout(this.#restoreTimer)
    this.#removeFlat?.()
    this.#removeFlat = null
    this.#notice.remove()
    this.#removeWords?.()
    this.#words.remove()
    void this.#sound?.then((sound) => sound.dispose()).catch(() => {})
    this.#sound = null
    this.#soundLevel = 0
    const stage = await this.#openedStage()
    stage?.dispose()
  }

  /** Draws what was asked for last. Waits for later requests too, so callers see where the learner ended up. */
  async #render(): Promise<void> {
    let drawing = (this.#drawing = this.#draw(++this.#turn))
    await drawing
    while (drawing !== this.#drawing) await (drawing = this.#drawing)
  }

  async #draw(turn: number): Promise<void> {
    const place = this.#place
    if (!place) return this.#announce()
    if (this.#flat) return this.#showFlat(place, turn)
    try {
      const [stage, { interactive }] = await Promise.all([
        this.#openStage(),
        import('./interaction/interactive'),
      ])
      if (turn !== this.#turn) return
      this.#host.canvas.hidden = false // it needs a size before the scene is drawn
      const entered = await stage.goTo(async (context) => {
        const load = await place.load()
        const checked: InteractiveLoader = async (inner) => {
          const environment = await load(inner)
          if (environment.interaction.world !== place.world) {
            throw new Error('A scene must use the world of its place, or the 2D mode loses the work')
          }
          return environment
        }
        return interactive(checked, this.#host)(context)
      })
      if (!entered || turn !== this.#turn) return
      stage.setCalm(!!place.calm)
      this.#keepingFocus(() => {
        this.#removeFlat?.()
        this.#removeFlat = null
      })
      this.#arrive({ place, flat: null })
      this.#announce()
    } catch (error) {
      if (turn !== this.#turn) return
      console.error('The 3D view did not load', error)
      this.#flat = 'failed'
      await this.#showFlat(place, turn)
    }
  }

  async #showFlat(place: PlaceToShow, turn: number) {
    const { view, panel, canvas } = this.#host
    this.#keepingFocus(() => {
      this.#removeFlat?.()
      this.#removeFlat = mountFlatView(view, panel, place.environment, place.world, place.study)
    })
    canvas.hidden = true
    this.#arrive({ place, flat: this.#flat })
    this.#announce()
    const stage = await this.#openedStage()
    // Frees the scene, and with it the action list that belonged to the 3D view.
    if (turn === this.#turn) this.#keepingFocus(() => stage?.clear())
  }

  #arrive(shown: { place: PlaceToShow; flat: FlatReason | null }) {
    if (shown.place !== this.#shown?.place) {
      this.#removeWords?.()
      this.#removeWords = shown.place.words?.(this.#words) ?? null
    }
    this.#shown = shown
    void this.#updateSound()
  }

  /** The stage, if one was ever needed. */
  #openedStage(): Promise<Stage | null> {
    return this.#stage?.catch(() => null) ?? Promise.resolve(null)
  }

  #openStage(): Promise<Stage> {
    this.#stage ??= import('./core/stage').then(({ Stage }) => {
      const stage = new Stage(this.#host.canvas, {
        quality: this.#options.quality,
        onEvent: (event) => {
          this.#onStageEvent(event)
          this.#options.onStageEvent?.(event)
        },
      })
      if (this.#paused) stage.pause()
      return stage
    })
    this.#stage.catch(() => (this.#stage = null)) // a failed download can be tried again
    return this.#stage
  }

  #onStageEvent({ type }: StageEvent) {
    if (type === 'context-lost') {
      this.#contextLost = true
      this.#restoreTimer = setTimeout(() => {
        if (this.#flat) return
        this.#flat = 'stopped'
        void this.#render()
      }, RESTORE_MS)
    } else if (type === 'context-restored') {
      this.#contextLost = false
      clearTimeout(this.#restoreTimer)
      // The learner may be in the middle of something, so going back to 3D is left to them.
      this.#options.onChange?.(this.state)
    }
  }

  #announce() {
    this.#notice.textContent = this.#flat ? NOTICES[this.#flat] : ''
    this.#options.onChange?.(this.state)
  }

  /** Both views offer the same actions, so the keyboard goes to the same one after a switch. */
  #keepingFocus(change: () => void) {
    const { panel } = this.#host
    const active = panel.contains(document.activeElement) ? document.activeElement : null
    const action = active?.closest<HTMLElement>('[data-action]')?.dataset.action
    change()
    if (!action || panel.contains(document.activeElement)) return
    const same = panel.querySelector<HTMLElement>(`[data-action="${CSS.escape(action)}"]`)
    const next =
      same?.querySelector('input') ?? same ?? panel.querySelector<HTMLElement>('.env-actions button')
    next?.focus()
  }
}
