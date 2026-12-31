import type { LabAction } from '../../schema/content'
import { isOrAre, isPlural } from './words'

// What the learner can do, with no three.js and no DOM. The 3D view, the action list and the 2D mode all read
// from this one model and act through it, so none of them can offer something the others cannot.

export interface Station {
  id: string
  /** Read after "Go to the", such as "workbench". */
  name: string
  /** What a person sees there, besides its things. */
  about?: string
}

export interface NumberControl {
  type: 'number'
  /** Matches `property` in lab checks, such as "amperage". */
  property: string
  name: string
  min: number
  max: number
  step: number
  value: number
  unit?: string
  /** How the value reads, when it is more than the number and its unit. */
  show?: (value: number) => string
  /**
   * The equipment that the thing must lie on for this to be on offer, such as a row for its place in the row.
   */
  on?: readonly string[]
  /** It counts the things on that holder, so it goes only as far as there are any. */
  among?: boolean
  /** What going up and down is called, when it is a move, such as "Move it to the right". */
  moves?: readonly [up: string, down: string]
  /** The model of the thing says where it went, because it can go on past the value. */
  toldByModel?: boolean
}

/** The value with its unit, as every view shows it. */
export function shown({ show, unit }: NumberControl, value: number): string {
  return show ? show(value) : `${value}${unit ? ` ${unit}` : ''}`
}

/** Where a control starts: at what the lab asks for, when the learner could set that too. */
function startOf({ min, max, step, value }: NumberControl, asked = NaN): number {
  const steps = (asked - min) / step
  return asked >= min && asked <= max && Math.abs(steps - Math.round(steps)) < 1e-6 ? asked : value
}

export interface SwitchControl {
  type: 'switch'
  property: string
  /** Read after "Switch on the". The name of the thing unless set. Needed when a thing has two switches. */
  name?: string
  on: boolean
}

/** A selector with named positions, such as a machine's polarity or the color of a room. */
export interface ChoiceControl {
  type: 'choice'
  property: string
  name: string
  /** `label` is read after "Set the <name> to", such as "evening". */
  options: { value: string; label: string }[]
  value: string
  /** It is let go after its work, such as a trigger. What it did stays, so a step that asks for it does, too. */
  momentary?: boolean
}

export type Control = NumberControl | SwitchControl | ChoiceControl

/** Something in the scene. A thing can have several abilities, and every thing can be inspected. */
export interface Thing {
  id: string
  /** Read after "the", such as "screwdriver". */
  name: string
  station: string
  /** Which model shows it, from a room's equipment list. */
  equipment?: string
  /** The material of a lab that it is one of. */
  material?: string
  /** Its name as the lab wrote it, before it was fitted into a sentence. */
  label?: string
  /**
   * What it measures, such as its length. A room's simulation and lab checks read them like settings. One with the
   * name of a number control is where that control starts, if the control can be set to it.
   */
  values?: Record<string, number>
  /** What the lab calls its settings, for a simulation that can stand for many things. */
  names?: Record<string, string>
  /** What the learner reads when inspecting it. */
  about: string
  movable?: boolean
  wearable?: boolean
  /** Held things that work on this one, and the wording, such as "Tighten the screw with the screwdriver". */
  accepts?: {
    with: string
    action: 'use' | 'measure' | 'mark'
    label?: string
    /** Doing it again with the same tool takes the mark off. */
    undoes?: boolean
  }[]
  /** Held things can be placed on, or connected to, this one. */
  holds?: {
    action: 'place' | 'connect'
    only?: string[]
    capacity?: number
    /** What a sentence says in place of "on": a letter is at the town hall and with the nurse. */
    where?: 'at' | 'with'
  }
  controls?: Control[]
  /** Another station that this one stands for, such as a marker on a map. */
  leadsTo?: string
}

/** Something the learner did. The fields match a lab step, so the lab framework can compare them directly. */
export interface Deed {
  action: LabAction
  target: string
  with?: string
  to?: string
  property?: string
  value?: number | boolean | string
}

/** Something an instrument showed. */
export interface Reading {
  /** What was measured, as a property that lab checks can use, such as "mass". */
  property: string
  /** The thing it belongs to. Its id, and its name at that time. */
  of: string
  name: string
  value: number
  /** The value as the instrument shows it, with its unit, such as "54.0 g". */
  text: string
  /** What the result depends on, such as "ramp at 10°". */
  setup?: string
}

/** What a deed leads to in a room that simulates something. */
export interface Consequence {
  /** The message stands in place of the usual one, for a deed that did not lead to what it says. */
  isInstead?: boolean
  /** Full sentences, read after the message of the deed. */
  message?: string
  readings?: Reading[]
}

/** Called after each deed that was done, before anyone hears of it. It can change values with `setValue`. */
export type Effect = (deed: Deed) => Consequence | undefined

export interface Outcome {
  deed: Deed
  /** False when a guard refused, for example because safety glasses are not on. Nothing changed then. */
  done: boolean
  /** One or two plain sentences for the screen and for screen readers. */
  message: string
  /** It was refused because it would hurt someone. */
  unsafe?: boolean
  readings?: Reading[]
}

export interface Action {
  id: string
  label: string
  /** The thing or station it belongs to. */
  subject: string
  deed: Deed
  /** Set for the smaller and larger steps of a number control. A slider can stand in for the pair. */
  adjusts?: string
}

export interface Refusal {
  message: string
  /** It would hurt someone, and is not only impossible or too early. */
  unsafe?: boolean
}

/** Returns the reason to refuse, or null to allow. */
export type Guard = (deed: Deed) => string | Refusal | null

export type Place =
  { at: 'home' } | { at: 'hand' } | { at: 'worn' } | { at: 'on'; id: string; slot: number }

const HOME: Place = { at: 'home' }

/** The same form as ids in course content. Action ids are joined with dots and colons, so neither may appear. */
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/

function sentence(text: string): string {
  return text[0].toUpperCase() + text.slice(1)
}

export class World {
  #stations: readonly Station[] = []
  #things: readonly Thing[] = []
  readonly #thingById = new Map<string, Thing>()
  readonly #right = new Map<string, unknown>()
  #homes: ReadonlyMap<string, ReadonlySet<string>> = new Map()
  #start: string
  #station: string
  #places = new Map<string, Place>()
  #values = new Map<string, number | boolean | string>()
  #hidden = new Set<string>()
  #notes = new Map<string, string>()
  #focus: string | null = null
  #pointed = 0
  #tidied = 0
  #isTidying = false
  #isTest = false
  #guards = new Set<Guard>()
  #effects = new Set<Effect>()
  #readings: readonly Reading[] = []
  #listeners = new Set<(outcome: Outcome | null) => void>()

  /** Starts at `start` when there is such a station, and otherwise at the first one. */
  constructor({ stations, things, start }: { stations: Station[]; things: Thing[]; start?: string }) {
    if (!stations.length) throw new Error('A world needs at least one station')
    this.#start = this.#station = (stations.find(({ id }) => id === start) ?? stations[0]).id
    this.#add(stations, things)
  }

  /**
   * Adds a station with its things to a room that nobody has used yet, such as the stand of a study model. The learner
   * starts there when `first` is set. A tool of the room with the same id makes room for it, but nothing
   * that a lab brought does.
   */
  extend({ station, things, first }: { station: Station; things: Thing[]; first?: boolean }): void {
    const ids = new Set(things.map(({ id }) => id))
    this.#things = this.#things.filter(
      ({ id, movable, material }) => !(movable && !material && ids.has(id)),
    )
    for (const id of ids) this.#notes.delete(id)
    this.#add([station], things)
    if (first) this.#start = this.#station = station.id
  }

  /** The station with the most things of these materials, or null when none of them stands anywhere. */
  stationWithMost(materials: readonly { id: string }[]): string | null {
    const ids = new Set(materials.map(({ id }) => id))
    const counts = new Map<string, number>()
    for (const { id, material } of this.#things) {
      const station = ids.has(material ?? id) ? this.stationOf(id) : null
      if (station) counts.set(station, (counts.get(station) ?? 0) + 1)
    }
    return [...counts].reduce((most, next) => (next[1] > most[1] ? next : most), ['', 0])[0] || null
  }

  /** Tells the room where a lab wants its materials, so that a place can react to what is put there. */
  expect(homes: ReadonlyMap<string, ReadonlySet<string>>): void {
    this.#homes = homes
  }

  /** Whether a lab wants this thing on that one. Undefined when no lab goes on or it wants nothing there. */
  belongs(id: string, holder: string): boolean | undefined {
    const material = (one: string) => this.#thingById.get(one)?.material ?? one
    const place = material(holder)
    if (![...this.#homes.values()].some((places) => places.has(place))) return undefined
    return this.#homes.get(material(id))?.has(place) ?? false
  }

  /** The lab has found this row right. It stays so until something in the row changes. */
  markRight(id: string): void {
    const order = this.#thingById.has(id) ? this.value(id, 'order') : undefined
    if (order !== undefined) this.#right.set(id, order)
  }

  isRight(id: string): boolean {
    return this.#right.has(id) && this.#right.get(id) === this.value(id, 'order')
  }

  /** The learner starts at another station of a room that nobody has used yet. */
  startAt(station: string): void {
    if (!this.#stations.some(({ id }) => id === station)) throw new Error(`No station "${station}"`)
    this.#start = this.#station = station
  }

  #add(stations: Station[], things: Thing[]) {
    this.#stations = [...this.#stations, ...stations]
    this.#things = [...this.#things, ...things]
    for (const thing of things) this.#thingById.set(thing.id, thing)
    for (const { id, values = {} } of things)
      for (const [property, value] of Object.entries(values)) this.#values.set(`${id}.${property}`, value)
    const ids = [...this.#stations, ...this.#things].map(({ id }) => id)
    const names = things.flatMap(({ controls = [] }) =>
      controls.flatMap((control) => [
        control.property,
        ...(control.type === 'choice' ? control.options.map(({ value }) => value) : []),
      ]),
    )
    const unusable = [...ids, ...names].find((id) => !ID.test(id))
    if (unusable !== undefined) throw new Error(`Use lowercase words joined by hyphens, not "${unusable}"`)
    const repeated = ids.find((id, i) => ids.indexOf(id) !== i)
    if (repeated) throw new Error(`The id "${repeated}" is used twice`)
    for (const { id, station, controls = [], values = {} } of things) {
      if (!this.#stations.some((known) => known.id === station)) {
        throw new Error(`"${id}" is at the unknown station "${station}"`)
      }
      if (controls.filter((control) => control.type === 'switch' && !control.name).length > 1) {
        throw new Error(`"${id}" has two switches without a name`)
      }
      for (const control of controls) {
        if (control.type === 'choice' && !control.options.some(({ value }) => value === control.value)) {
          throw new Error(`"${control.value}" is not an option of "${id}"`)
        }
        this.#values.set(
          `${id}.${control.property}`,
          control.type === 'switch'
            ? control.on
            : control.type === 'number'
              ? startOf(control, values[control.property])
              : control.value,
        )
      }
    }
  }

  get stations(): readonly Station[] {
    return this.#stations
  }

  get things(): readonly Thing[] {
    return this.#things
  }

  get station(): string {
    return this.#station
  }

  get held(): string | null {
    return this.things.find(({ id }) => this.placeOf(id).at === 'hand')?.id ?? null
  }

  /** The thing or station that is highlighted. */
  get focus(): string | null {
    return this.#focus
  }

  /** Goes up when a lesson or a tour points at something, so that the 3D view turns toward it. */
  get pointed(): number {
    return this.#pointed
  }

  /** Goes up when another activity starts here. What the last one had open, such as a label, closes then. */
  get tidied(): number {
    return this.#tidied
  }

  /**
   * Gets the room ready for another activity: back to the first station, nothing highlighted, and everything that a
   * lesson had hidden is there again. What the learner set up or measured stays.
   */
  tidy(): void {
    this.#hidden.clear()
    this.#isTidying = true
    if (this.#station !== this.#start) this.perform(`travel:${this.#start}`)
    this.#isTidying = false
    this.#focus = null
    this.#tidied++
    this.#notify(null)
  }

  /** In a test the room does not show how close the learner is to what is asked for. */
  get isTest(): boolean {
    return this.#isTest
  }

  startTest(): void {
    this.#isTest = true
    this.#notify(null)
  }

  /** What happens now is not the learner's doing. */
  get isTidying(): boolean {
    return this.#isTidying
  }

  placeOf(id: string): Place {
    return this.#places.get(id) ?? HOME
  }

  thing(id: string): Thing {
    const thing = this.#thingById.get(id)
    if (!thing) throw new Error(`There is no "${id}" here`)
    return thing
  }

  value(id: string, property: string): number | boolean | string | undefined {
    return this.#values.get(`${id}.${property}`)
  }

  /** The station a thing is at now. Null while it is in the learner's hand or worn. */
  stationOf(id: string): string | null {
    const place = this.placeOf(id)
    if (place.at === 'home') return this.thing(id).station
    return place.at === 'on' ? this.stationOf(place.id) : null
  }

  isHidden(id: string): boolean {
    return this.#hidden.has(id)
  }

  /** Things the learner can reach from here, without the held one. */
  get reachable(): Thing[] {
    return this.things.filter(({ id }) => !this.#hidden.has(id) && this.stationOf(id) === this.#station)
  }

  /** Everything the learner can do now, in reading order: the hand, what is worn, things here, other stations. */
  get actions(): Action[] {
    const { held } = this
    const worn = this.things.filter(({ id }) => this.placeOf(id).at === 'worn')
    return [
      ...(held ? this.actionsFor(held) : []),
      ...worn.flatMap(({ id }) => this.actionsFor(id)),
      ...this.reachable.flatMap(({ id }) => this.actionsFor(id)),
      ...this.stations.filter(({ id }) => id !== this.#station).flatMap(({ id }) => this.actionsFor(id)),
    ]
  }

  /** What can be done with one thing or station now. The most likely action comes first. */
  actionsFor(subject: string): Action[] {
    const station = this.stations.find(({ id }) => id === subject)
    if (station) {
      if (subject === this.#station) return []
      return [
        {
          id: `travel:${subject}`,
          label: `Go to the ${station.name}`,
          subject,
          deed: { action: 'travel', target: subject },
        },
      ]
    }

    const thing = this.thing(subject)
    const at = this.placeOf(subject).at
    const here = this.stationOf(subject) === this.#station
    if (this.#hidden.has(subject) || (!here && at !== 'hand' && at !== 'worn')) return []

    const actions: Action[] = []
    const add = (key: string, label: string, deed: Deed, adjusts?: string) =>
      actions.push({ id: `${key}:${subject}`, label, subject, deed, adjusts })
    const { held } = this
    const the = `the ${thing.name}`

    const beyond = here && this.stations.find(({ id }) => id === thing.leadsTo && id !== this.#station)
    if (beyond) add('enter', `Go to the ${beyond.name}`, { action: 'travel', target: beyond.id })
    if (at === 'hand') add('put-back', `Put ${the} back`, { action: 'place', target: subject })
    if (at === 'worn') add('take-off', `Take off ${the}`, { action: 'place', target: subject })
    if (held && held !== subject && at !== 'worn') {
      const tool = this.thing(held).name
      for (const { with: needed, action, label, undoes } of thing.accepts ?? []) {
        if (needed !== held) continue
        if (undoes && this.value(subject, 'marked-with') === held) {
          add(action, `Take the mark off ${the}`, { action, target: subject, with: held, value: false })
          continue
        }
        const wording = { use: `Use the ${tool} on`, measure: `Measure with the ${tool}:`, mark: 'Mark' }[
          action
        ]
        add(action, label ?? `${wording} ${the}`, { action, target: subject, with: held })
      }
      if (this.#fits(held, thing)) {
        const label =
          thing.holds!.action === 'connect'
            ? `Connect the ${tool} to ${the}`
            : `Place the ${tool} ${thing.holds!.where ?? 'on'} ${the}`
        add('receive', label, { action: thing.holds!.action, target: held, to: subject })
      }
    }
    if (here && thing.movable) {
      const place = this.placeOf(subject)
      const connected = place.at === 'on' && this.thing(place.id).holds?.action === 'connect'
      if (connected) add('disconnect', `Disconnect ${the}`, { action: 'disconnect', target: subject })
      else add('pick-up', `Pick up ${the}`, { action: 'pick-up', target: subject })
    }
    if (here && thing.wearable) add('wear', `Put on ${the}`, { action: 'wear', target: subject })
    if (here || at === 'hand') {
      for (const control of thing.controls ?? []) this.#addControl(thing, control, add)
    }
    add('inspect', `Look closely at ${the}`, { action: 'inspect', target: subject })
    return actions
  }

  #addControl(
    thing: Thing,
    control: Control,
    add: (k: string, l: string, d: Deed, adjusts?: string) => void,
  ) {
    const { property } = control
    const value = this.value(thing.id, property)
    if (control.type === 'switch') {
      add(`switch.${property}`, `Switch ${value ? 'off' : 'on'} the ${control.name ?? thing.name}`, {
        action: value ? 'switch-off' : 'switch-on',
        target: thing.id,
        property,
        value: !value,
      })
      return
    }
    if (control.type === 'choice') {
      // Starting after the current one, so doing the first action again and again visits them all.
      const at = control.options.findIndex((option) => option.value === value)
      for (const option of [...control.options.slice(at + 1), ...control.options.slice(0, at)]) {
        add(`choose.${property}.${option.value}`, `Set the ${control.name} to ${option.label}`, {
          action: 'set',
          target: thing.id,
          property,
          value: option.value,
        })
      }
      return
    }
    if (!this.isInUse(thing.id, control)) return
    for (const [key, word, change] of [
      ['raise', 'Raise', control.step],
      ['lower', 'Lower', -control.step],
    ] as const) {
      const next = this.#clamp(thing.id, control, (value as number) + change)
      if (next === value) continue
      const move = control.moves?.[change > 0 ? 0 : 1]
      const label = control.toldByModel
        ? move!
        : move
          ? `${move}, to ${control.show ? '' : 'place '}${shown(control, next)}`
          : `${word} the ${control.name} to ${shown(control, next)}`
      add(`${key}.${property}`, label, { action: 'set', target: thing.id, property, value: next }, property)
    }
  }

  /** Does an action that is on offer now. */
  perform(actionId: string): Outcome {
    const action = this.actionsFor(actionId.slice(actionId.indexOf(':') + 1)).find(
      ({ id }) => id === actionId,
    )
    if (!action) throw new Error(`"${actionId}" is not possible now`)
    return this.#attempt(action.deed)
  }

  /** Whether a control means anything now. Some do only while the thing lies on something. */
  isInUse(id: string, control: Control): boolean {
    if (control.type !== 'number' || !control.on) return true
    const place = this.placeOf(id)
    return place.at === 'on' && control.on.includes(this.thing(place.id).equipment ?? '')
  }

  /** How far a control goes now. */
  maxOf(id: string, control: NumberControl): number {
    const place = this.placeOf(id)
    if (!control.among || place.at !== 'on') return control.max
    const beside = this.things.filter((other) => {
      const at = this.placeOf(other.id)
      return at.at === 'on' && at.id === place.id
    })
    return Math.min(control.max, beside.length)
  }

  /** Sets a number control directly, as a slider does. The value is moved to the nearest step in range. */
  set(id: string, property: string, value: number): Outcome {
    const control = this.thing(id).controls?.find((candidate) => candidate.property === property)
    if (control?.type !== 'number') throw new Error(`"${id}" has no number control "${property}"`)
    if (!this.actionsFor(id).some(({ adjusts }) => adjusts === property)) {
      throw new Error(`"${id}" cannot be set now`)
    }
    return this.#attempt({ action: 'set', target: id, property, value: this.#clamp(id, control, value) })
  }

  /**
   * Sets a control the way the learner left it last time, before anyone uses the room, or as a step of a lesson shows
   * it. It is not a deed, so rules and labs do not see it. A value that is not on offer any more is ignored.
   */
  preset(id: string, property: string, value: string | boolean | number): void {
    const control = this.#thingById.get(id)?.controls?.find((candidate) => candidate.property === property)
    const offered =
      control?.type === 'switch'
        ? typeof value === 'boolean'
        : control?.type === 'number'
          ? typeof value === 'number' && value >= control.min && value <= control.max
          : control?.type === 'choice' && control.options.some((option) => option.value === value)
    if (offered) this.#values.set(`${id}.${property}`, value)
  }

  /** Highlights a thing or station, or nothing. It never changes what is possible. */
  setFocus(subject: string | null): void {
    if (subject === this.#focus) return
    this.#focus = subject
    this.#notify(null)
  }

  /** Takes the learner to a thing or a station and highlights the thing. Returns false when it is not to be seen. */
  pointAt(subject: string): boolean {
    const isStation = this.stations.some(({ id }) => id === subject)
    if (!isStation && (!this.#thingById.has(subject) || this.#hidden.has(subject))) return false
    const station = isStation ? subject : this.stationOf(subject)
    if (station !== null && station !== this.#station && !this.perform(`travel:${station}`).done)
      return false
    if (!isStation) {
      this.#pointed++
      this.#focus = subject
      this.#notify(null)
    }
    return true
  }

  /** Shows or hides a thing, for example when a lab step uses it up. A held or worn thing goes home first. */
  setHidden(id: string, hidden: boolean): void {
    if (hidden === this.#hidden.has(this.thing(id).id)) return
    if (hidden) {
      this.#hidden.add(id)
      const { at } = this.placeOf(id)
      if (at === 'hand' || at === 'worn') this.#places.set(id, HOME)
    } else this.#hidden.delete(id)
    if (hidden && this.#focus === id) this.#focus = null
    this.#notify(null)
  }

  /** Adds a rule that can refuse a deed before it happens. Returns a function that removes it. */
  addGuard(guard: Guard): () => void {
    this.#guards.add(guard)
    return () => void this.#guards.delete(guard)
  }

  /** Adds a simulation. Returns a function that removes it. */
  addEffect(effect: Effect): () => void {
    this.#effects.add(effect)
    return () => void this.#effects.delete(effect)
  }

  /** Sets what a simulation works out, such as a temperature. The learner cannot set it directly. */
  setValue(id: string, property: string, value: number | boolean | string): void {
    this.#values.set(`${this.thing(id).id}.${property}`, value)
  }

  /**
   * Says what work has changed about a thing, such as "nailed together". It is read with the state of the thing and
   * after its description, for learners who cannot see it.
   */
  setNote(id: string, note: string): void {
    this.#notes.set(this.thing(id).id, note)
  }

  /**
   * Moves something along with what the learner does, such as a pallet that a jack lifts. Onto the thing `to`, or home.
   * It is not a deed, so rules and labs do not see it. Call it in an effect.
   */
  carryAlong(id: string, to: string | null): void {
    this.thing(id)
    this.#places.set(id, to === null ? HOME : { at: 'on', id: to, slot: this.#freeSlot(to) })
  }

  noteOf(id: string): string {
    return this.#notes.get(id) ?? ''
  }

  /** Everything measured since the notebook was last cleared, oldest first. */
  get readings(): readonly Reading[] {
    return this.#readings
  }

  clearReadings(): void {
    this.#readings = []
    this.#notify(null)
  }

  /** Calls back with each outcome, and with null when only the focus or visibility changed. */
  subscribe(listener: (outcome: Outcome | null) => void): () => void {
    this.#listeners.add(listener)
    return () => void this.#listeners.delete(listener)
  }

  /** Tells the page that values were set without a deed, with `preset` or `setValue`. */
  changed(): void {
    this.#notify(null)
  }

  #notify(outcome: Outcome | null) {
    for (const listener of [...this.#listeners]) listener(outcome)
  }

  #attempt(deed: Deed): Outcome {
    // The newest first: a lab explains a danger in its own words, before the room does.
    for (const guard of [...this.#guards].reverse()) {
      const reason = guard(deed)
      if (reason === null) continue
      const refused = { deed, done: false, ...(typeof reason === 'string' ? { message: reason } : reason) }
      this.#notify(refused)
      return refused
    }
    let swapped = ''
    if (deed.action === 'pick-up' || deed.action === 'disconnect') {
      const { held } = this
      if (held) {
        // A deed of its own, so rules and labs see it.
        const returned = this.#attempt({ action: 'place', target: held })
        if (!returned.done) return returned
        swapped = ` ${returned.message}`
      }
    }
    const messages = [this.#apply(deed) + swapped]
    const readings: Reading[] = []
    for (const effect of this.#effects) {
      const consequence = effect(deed)
      if (consequence?.isInstead) messages[0] = swapped.trim()
      if (consequence?.message) messages.push(consequence.message)
      readings.push(...(consequence?.readings ?? []))
    }
    const outcome: Outcome = { deed, done: true, message: messages.filter(Boolean).join(' ') }
    if (readings.length) {
      outcome.readings = readings
      this.#readings = [...this.#readings, ...readings]
    }
    if (this.#focus !== null && !this.actionsFor(this.#focus).length) this.#focus = null
    this.#notify(outcome)
    return outcome
  }

  #apply({ action, target, with: tool, to, property, value }: Deed): string {
    if (action === 'travel') {
      this.#station = target
      const names = this.reachable.map(({ name }) => name)
      const here = names.length ? ` Here: ${names.join(', ')}.` : ''
      const { name, about } = this.stations.find(({ id }) => id === target)!
      return `You are at the ${name}.${about ? ` ${about}` : ''}${here}`
    }
    const thing = this.thing(target)
    switch (action) {
      case 'inspect': {
        const note = this.noteOf(target)
        return note ? `${thing.about} Now: ${note}.` : thing.about
      }
      case 'wear':
        this.#places.set(target, { at: 'worn' })
        return `You are wearing the ${thing.name}.`
      case 'pick-up':
      case 'disconnect':
        this.#places.set(target, { at: 'hand' })
        return `You are holding the ${thing.name}.`

      case 'place':
      case 'connect': {
        if (to) {
          this.#places.set(target, { at: 'on', id: to, slot: this.#freeSlot(to) })
          const joined = action === 'connect' ? 'connected to' : (this.thing(to).holds?.where ?? 'on')
          return `The ${thing.name} ${isOrAre(thing.name)} ${joined} the ${this.thing(to).name}.`
        }
        // Home, and not onto what it was taken from, or that could never be freed for something else.
        this.#places.set(target, HOME)
        return `The ${thing.name} ${isPlural(thing.name) ? 'are back in their' : 'is back in its'} place.`
      }
      case 'switch-on':
      case 'switch-off':
      case 'set': {
        this.#values.set(`${target}.${property}`, value!)
        const control = thing.controls!.find((candidate) => candidate.property === property)!
        if (control.type === 'switch') {
          const name = control.name ?? thing.name
          return `The ${name} ${isOrAre(name)} ${value ? 'on' : 'off'}.`
        }
        if (control.type === 'choice') {
          const { label } = control.options.find((option) => option.value === value)!
          return `${sentence(control.name)}: ${label}.`
        }
        return control.toldByModel ? '' : `${sentence(control.name)}: ${shown(control, value as number)}.`
      }
      case 'mark':
        if (value === false) return `You took the mark off the ${thing.name}.`
        return `You used the ${this.thing(tool!).name} on the ${thing.name}.`
      default:
        return `You used the ${this.thing(tool!).name} on the ${thing.name}.`
    }
  }

  #fits(held: string, target: Thing): boolean {
    const { holds } = target
    if (!holds || (holds.only && !holds.only.includes(held))) return false
    if (this.#isOn(target.id, held)) return false // a tray cannot be placed on what it carries
    return this.#carried(target.id).length < (holds.capacity ?? 1)
  }

  /** The slots of a holder that are taken. A thing keeps its slot while others come and go. */
  #carried(id: string): number[] {
    return this.things.flatMap((thing) => {
      const place = this.placeOf(thing.id)
      return place.at === 'on' && place.id === id ? [place.slot] : []
    })
  }

  #freeSlot(id: string): number {
    const taken = this.#carried(id)
    let slot = 0
    while (taken.includes(slot)) slot++
    return slot
  }

  #isOn(id: string, carrier: string): boolean {
    const place = this.placeOf(id)
    return place.at === 'on' && (place.id === carrier || this.#isOn(place.id, carrier))
  }

  #clamp(id: string, control: NumberControl, value: number): number {
    const { min, step } = control
    const max = this.maxOf(id, control)
    const stepped = min + Math.round((value - min) / step) * step
    return Number(Math.min(max, Math.max(min, stepped)).toFixed(6))
  }
}
