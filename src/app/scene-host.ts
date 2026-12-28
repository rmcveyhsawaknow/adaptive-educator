// Owns the one place where rooms are shown. It stays in the page while screens come and go. The code for
// rooms is downloaded the first time a screen has a place, and three.js only when that place is shown in 3D.
import type { PlaceView } from '../env/place-view.ts'
import type { QuestionCard } from '../env/question-card.ts'
import type { EnvironmentGuide, GuidePreference, RoomChoices } from '../env/registry.ts'
import { button, el, sceneLayout } from '../ui'
import { captions } from './captions.ts'
import type { EventPlace, Exploration } from '../engine/events.ts'
import type { Cue } from './lesson/cues.ts'
import { Narrator } from './narrator.ts'
import type { Screen } from './screen.ts'
import type { StudyPanel } from './study/panel.ts'
import { findSpeaker } from './speech.ts'
import type { Preferences } from './storage/schema.ts'

/** How loud each choice is, from 0 to 1. */
const LEVELS: Record<Preferences['sound'], number> = { off: 0, quiet: 0.3, normal: 0.6, loud: 1 }

export interface SceneChoice extends GuidePreference {
  /** 2D mode, chosen by the learner. */
  flatView: boolean
  sound: Preferences['sound']
  captions: boolean
}

export interface SceneHostOptions {
  /** Read each time a screen opens. */
  choice: () => SceneChoice
  /** The learner pressed the switch beside the scene. */
  onFlat: (flat: boolean) => void
  /** The learner turned the sound of the rooms on or off. */
  onSound: (sound: Preferences['sound']) => void
  /** The learner looked at something on the study model of an activity. */
  onExplore: (place: EventPlace, what: Exploration) => void
  /** A learner changed something in their own room, such as its colors. */
  onRoom: (change: RoomChoices, learner?: string) => void
}

export class SceneHost {
  readonly element: HTMLElement
  /** Where the screen goes: beside the scene, or alone when there is none. */
  readonly panel = el('div', { class: 'screen' })
  readonly #canvas = el('canvas', { id: 'stage', 'aria-hidden': 'true' })
  readonly #overlay = el('div')
  readonly #status = el('p', { class: 'scene-status', role: 'status' })
  readonly #switch = button('')
  readonly #soundSwitch = button('Turn sound on', { icon: 'listen', onPress: () => this.#toggleSound() })
  /** The words of a voice and the names of sounds. The page has them too, so screen readers skip it. */
  readonly #caption = el('p', { class: 'scene-caption', 'aria-hidden': 'true' })
  /** The list of what can be done in the place, and why it is flat when the learner did not ask for that. */
  readonly #actions = el('div')
  /** Holds the list and the notes about it. */
  readonly #aside = el('div', {}, this.#actions)
  readonly #box: HTMLElement
  readonly #options: SceneHostOptions
  #engine: Promise<{ view: PlaceView; guide: EnvironmentGuide }> | undefined
  /** The last choice given to the view, which also goes flat by itself. */
  #flat = false
  #sound: Preferences['sound'] = 'off'
  /** What the sound goes back to when it is turned on. */
  #loudness: Preferences['sound'] = 'quiet'
  #listener: string | undefined
  /** What the rooms are told, from 0 to 1. */
  #level = 0
  /** Counts the calls to `show`, so a slow one can tell that it was replaced. */
  #turn = 0
  #arrival: Promise<void> = Promise.resolve()
  /** The last thing a lesson asked for. */
  #cues: readonly Cue[] = []
  /** Reads the labels of exhibits and places. Only there when the device has a voice. */
  #narrator: Narrator | undefined
  /** The words about the study model that stands here. */
  #study: StudyPanel | undefined
  /** What a lesson has hidden in the room. */
  readonly #hidden = new Set<string>()

  constructor(options: SceneHostOptions) {
    this.#options = options
    this.#switch.classList.add('scene-switch')
    this.#switch.hidden = true // it has no name until the room is known
    this.#switch.addEventListener('click', () => void this.#toggle())
    this.#soundSwitch.classList.add('scene-sound')
    // On a narrow screen only the icon is seen.
    const words = el('span', {}, this.#soundSwitch.lastChild!)
    this.#soundSwitch.append(words)
    captions.follow((caption) => {
      this.#caption.textContent = this.#options.choice().captions ? (caption?.text ?? '') : ''
      this.#engine?.then(({ view }) => view.duck(!!caption?.isVoice)).catch(() => {})
    })
    const layout = sceneLayout(
      [this.#canvas, this.#overlay, this.#status, this.#soundSwitch, this.#switch],
      [this.panel, this.#aside],
    )
    this.element = layout.element
    this.#box = layout.scene
    this.#hide()
  }

  /** Takes the learner to a place, or puts the scene away. Never throws: the text works without it. */
  show(setting: Screen['scene'], decoration = false, studies?: EventPlace): Promise<void> {
    return (this.#arrival = this.#show(setting, decoration, studies))
  }

  /** Does what a step of the lesson asks for, once the learner is there. The words work without it. */
  async cue(cues: readonly Cue[]): Promise<void> {
    const arrival = this.#arrival
    // Also when there is nothing to do, so that what an earlier step asked for is not done late.
    this.#cues = cues
    if (cues.length === 0) return
    await arrival
    // Another step or another place came first.
    if (arrival !== this.#arrival || cues !== this.#cues || this.#box.hidden || !this.#engine) return
    const { view } = await this.#engine
    for (const { cue, target, ...how } of cues) {
      if (!view.cue(cue, target, how)) continue
      if (cue === 'hide') this.#hidden.add(target)
      if (cue === 'show') this.#hidden.delete(target)
    }
    this.#study?.update()
  }

  async #show(setting: Screen['scene'], decoration: boolean, studies?: EventPlace): Promise<void> {
    const turn = ++this.#turn
    this.#study?.destroy()
    this.#study = undefined
    Promise.resolve(setting).catch(() => {}) // it is looked at below, after the code has loaded
    if (this.#narrator?.playing) this.#narrator.stop()
    if (!setting) return this.#hide()
    this.element.classList.remove('without-scene')
    this.element.dataset.scene = 'loading'
    this.#box.hidden = false
    this.#box.inert = decoration
    this.#box.append(this.#caption)
    const { sound, learner } = this.#options.choice()
    if (learner !== this.#listener) this.#loudness = 'quiet'
    this.#listener = learner
    // A room that is only a picture has no switch, so it is silent.
    this.#setSound(sound, decoration)
    this.#aside.hidden = decoration
    const loading = setTimeout(() => (this.#status.textContent = 'Getting the room ready…'), 300)
    try {
      const { view, guide } = await (this.#engine ??= this.#start())
      if (turn !== this.#turn) return
      view.resume()
      // The next activity may be in the same room, and finds it as it was.
      for (const target of this.#hidden) view.cue('show', target)
      this.#hidden.clear()
      const { flatView } = this.#options.choice()
      if (flatView !== this.#flat) {
        this.#flat = flatView
        await view.setFlat(flatView)
        if (turn !== this.#turn) return
      }
      // A drawing of a room adds nothing where there is nothing to do in it.
      if (decoration && view.state.flat) return this.#hide()
      const place = await setting
      if (turn !== this.#turn) return
      await guide.enter(place)
      if (turn !== this.#turn) return
      if (decoration && view.state.flat) return this.#hide()
      if (studies) await this.#explain(view, studies, turn)
      if (turn !== this.#turn) return
      this.element.dataset.scene = view.state.flat ? 'flat' : 'ready'
    } catch (error) {
      console.error('The room could not be shown.', error)
      if (turn === this.#turn) {
        this.#hide()
        const place = await Promise.resolve(setting).catch(() => undefined)
        if (turn === this.#turn) place?.visit?.failed?.()
      }
    } finally {
      clearTimeout(loading)
      if (turn === this.#turn) this.#status.textContent = ''
    }
  }

  /** The screen has ended, and the next one is on its way. */
  leave(): void {
    this.#study?.end()
  }

  /** Puts the words about the study model above the list of actions. The room works without them. */
  async #explain({ shown }: PlaceView, studies: EventPlace, turn: number): Promise<void> {
    if (!shown?.study) return
    try {
      const { createStudyPanel } = await import('./study/panel.ts')
      if (turn !== this.#turn) return
      this.#study = createStudyPanel({
        study: shown.study,
        world: shown.world,
        onExplore: (what) => this.#options.onExplore(studies, what),
        listen: (words) => this.#voice(words, 'Read about this aloud'),
      })
      this.#aside.prepend(this.#study.element)
    } catch (error) {
      console.warn('The words about the study model did not load.', error)
    }
  }

  present(card: QuestionCard | null): void {
    this.#engine?.then(({ view }) => view.present(card)).catch(() => {})
  }

  async #toggle() {
    const { view } = await this.#engine!
    this.#flat = !view.state.flat
    this.#options.onFlat(this.#flat)
    await view.setFlat(this.#flat)
    if (!this.#box.hidden) this.element.dataset.scene = view.state.flat ? 'flat' : 'ready'
  }

  #toggleSound() {
    const sound = this.#sound === 'off' ? this.#loudness : 'off'
    this.#options.onSound(sound)
    this.#setSound(sound)
  }

  #setSound(sound: Preferences['sound'], isMuted = false) {
    this.#sound = sound
    if (sound !== 'off') this.#loudness = sound
    const words = sound === 'off' ? 'Turn sound on' : 'Turn sound off'
    this.#soundSwitch.lastChild!.textContent = words
    this.#soundSwitch.title = words
    this.#soundSwitch.classList.toggle('is-off', sound === 'off')
    this.#level = isMuted ? 0 : LEVELS[sound]
    this.#engine?.then(({ view }) => view.setSound(this.#level)).catch(() => {})
  }

  #hide() {
    this.element.classList.add('without-scene')
    delete this.element.dataset.scene
    this.#box.hidden = true
    this.#aside.hidden = true
    this.element.append(this.#caption)
    // Nothing is drawn while no one can see it, which saves the battery.
    this.#engine?.then(({ view }) => this.#box.hidden && view.pause()).catch(() => {})
  }

  /** Asks again for each place, because some devices list their voices late. */
  async #findVoice() {
    if (this.#narrator) return
    const speaker = await findSpeaker()
    if (speaker) this.#narrator ??= new Narrator(speaker)
  }

  async #voice(words: () => string, name: string) {
    await this.#findVoice()
    return this.#narrator?.button(() => ({ words: words() }), undefined, name)
  }
  readonly #listen = (words: () => string) => this.#voice(words, 'Read this label aloud')

  async #start() {
    try {
      const [{ PlaceView }, { EnvironmentGuide }] = await Promise.all([
        import('../env/place-view.ts'),
        import('../env/registry.ts'),
      ])
      this.#flat = this.#options.choice().flatView
      const updateSwitch = ({ flat, can3D }: PlaceView['state']) => {
        this.#switch.textContent = flat ? 'Show in 3D' : 'Flat view'
        this.#switch.hidden = !can3D
      }
      const view = new PlaceView(
        { view: this.#box, canvas: this.#canvas, overlay: this.#overlay, panel: this.#actions },
        { flat: this.#flat, onChange: updateSwitch, onSound: (name) => captions.sound(name) },
      )
      updateSwitch(view.state)
      view.setSound(this.#level)
      return {
        view,
        guide: new EnvironmentGuide(
          view,
          this.#options.choice,
          this.#options.onRoom,
          undefined,
          this.#listen,
        ),
      }
    } catch (error) {
      this.#engine = undefined // the next screen may have more luck, for example back online
      throw error
    }
  }
}
