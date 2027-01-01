import type { EventPlace } from '../../engine/events'
import type { NewEvent } from '../../app/storage/event-log'
import { speakable } from '../../app/text/speakable'
import type { Lab, LabAction } from '../../schema/content'
import { isOrAre, isPlural } from '../interaction/words'
import type { Deed, Guard, Outcome, World } from '../interaction/world'
import {
  isSetting,
  isUndone,
  StepChecks,
  type Hazard,
  type Procedure,
  type Stage,
  type Step,
} from './checks'
import { Presses } from './presses'
import { Proofs } from './proofs'

// Follows a learner through the steps of a lab or a practical task, whatever room it happens in. It only
// watches the `World` and may refuse a deed. No three.js and no DOM.

export type { Procedure, Stage, Step }

/** Guided and hinted labs show each step. Independent ones show the goal only. */
export type Guidance = Lab['guidance'][number]

export interface Feedback {
  /** `stop` is for safety, `order` for something that comes later, `find` for what the learner has to find. */
  kind: 'good' | 'miss' | 'order' | 'stop' | 'find'
  /** Markdown. */
  text: string
}

export interface StepResult {
  step: Step
  misses: number
  hints: number
}

export interface ProcedureResult {
  /** From 0 to 1. */
  accuracy: number
  order: number
  safety: number
  /** The parts put together by the weights of the rubric. Time never counts. */
  score: number
  passed: boolean
  seconds: number
  /** Steps that took more than one try. */
  missed: StepResult[]
  /** Things that belong nowhere and were put somewhere, as sentences. */
  misplaced: string[]
  /** Hazards the learner ran into, each once. */
  hazards: Hazard[]
}

export interface ProcedureOptions {
  procedure: Procedure
  place: EventPlace
  skills: string[]
  difficulty: number
  rubric?: Pick<Lab['rubric'], 'weights' | 'passScore'>
  guidance: Guidance
  record?: (...events: NewEvent[]) => void
  /** Called after every change. */
  onChange?: () => void
  /** Milliseconds. Replaced in tests. */
  now?: () => number
}

/** What each safety mistake takes off the safety score. The room's own rules count like a caution. */
const COST = { danger: 0.5, caution: 0.25 }

/** Doing these before their turn does no harm, and preparing well is good work. */
const FREE: ReadonlySet<LabAction> = new Set(['inspect', 'pick-up', 'wear', 'measure', 'set', 'switch-off'])

/** Both steps ask for a value of the same setting. */
const isSame = (one: Step, other: Step) =>
  one.target === other.target &&
  'property' in one.check &&
  'property' in other.check &&
  one.check.property === other.check.property

const round = (seconds: number) => Math.round(seconds * 10) / 10

/** Properties that describe the result of one attempt, and not of work that grows. */
const JUDGED = /^bead-|-score$|^(gems|number|goal-blocks)$/

/** What stands on a thing, or else its whole name. */
const labelOf = (name: string) => /[“"]([^”"]+)/.exec(name)?.[1] ?? name
/** What kind of thing a place is: "corner" for the "Quiet corner “Wants to be safe”", "house" for the "Way to the house". */
const kindOf = (name: string) => name.split(/[“":]/)[0]!.trim().split(' ').at(-1)!.toLowerCase()
/** "Bring it to the lane or to the barrier", "Put it on the right chart". */
const CHOICE = /\bor (to|on|in|into|leave)\b|\b(to|on|in) (the|its) right \p{L}/iu
/** Whether the words send the learner to this place: "Put it in the safe", and not "Is it safe?" */
const leadsTo = (instruction: string, place: string) => {
  // A name can hold a period or a colon: "Mr. Ito, 2 hours".
  const text = instruction.replaceAll(place, plain(place))
  return [...text.matchAll(/\b(?:to|on|onto|in|into|at) ([^.?!:]+)/giu)].some(([, there = '']) =>
    ` ${plain(there)} `.includes(` ${plain(place)} `),
  )
}
const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}-]+/gu, ' ')
    .trim()

export class ProcedureSession {
  readonly procedure: Procedure
  readonly #options: ProcedureOptions
  readonly #now: () => number
  readonly #steps: readonly Step[]
  readonly #done = new Set<string>()
  /** What is left when every step is done but something lies where it does not belong. */
  #tidying: Step | undefined
  /** What the check of a step looked at before the last deed. */
  readonly #before = new Map<string, number | boolean | string | undefined>()
  /** Steps whose deed was done before their turn. */
  readonly #early = new Set<string>()
  /** Steps that were done once, also when what they put in place was taken away again. */
  readonly #counted = new Set<string>()
  readonly #misses = new Map<string, number>()
  readonly #hints = new Map<string, number>()
  /** Tries that count against a step, although they were with a thing that no step is about. The words of that step would not help. */
  readonly #strange = new Map<string, number>()
  readonly #misplaced = new Set<string>()
  /** Steps that were read aloud. Without step by step words, the goal is all there is to read. */
  readonly #heard = new Set<string>()
  #heardGoal = false
  /** Steps that were tried before their turn, although the order matters. */
  readonly #outOfOrder = new Set<string>()
  readonly #ranInto: Hazard[] = []
  /** The setting that was changed last, or the thing on which something was put or taken away. A check is about it. */
  #changedLast: { target: string; property?: string } | undefined
  /** What each setting step reads now, and the steps whose reading changed last and since the last check. */
  #readings = new Map<string, string>()
  #touchedLast = new Set<string>()
  #touched = new Set<string>()
  /** The same since a step was done, each with the things and settings that were moved. */
  #worked = new Map<string, Set<string>>()
  /** The thing with the setting that was changed since a step was done and since the last check. */
  #moved: string | undefined
  /** What a step read when the learner heard that it fits a later one. Another such value is a wrong try. */
  #heardLater = new Map<string, string>()
  /** Steps that have to stay as they are, and were right before the deed that is going on. */
  #stayed: Step[] = []
  /** What each thing was on before its last deed. Taking one thing puts another back first, which is a deed too. */
  readonly #from = new Map<string, string | undefined>()
  /** Limits that are passed at the moment, so each time counts once. */
  readonly #beyond = new Set<string>()
  #unsafe = 0
  /** The step that a guided lab has pointed out. */
  #shownStep = ''
  #guidance: Guidance
  #world: World | undefined
  /** Set together with the room. */
  #checks: StepChecks | undefined
  readonly #proofs = new Proofs()
  readonly #presses = new Presses()
  #detach = () => {}
  #feedback: Feedback | undefined
  #alarm: Hazard | undefined
  #result: ProcedureResult | undefined
  #begun = false
  #left = false
  #since: number | undefined
  #total = 0
  /** Time since the last step was done. */
  #onStep = 0

  constructor(options: ProcedureOptions) {
    const { procedure, guidance, now = () => performance.now() } = options
    this.procedure = procedure
    this.#options = options
    this.#guidance = guidance
    this.#now = now
    this.#steps = procedure.stages.flatMap(({ steps }) => steps)
  }

  get guidance(): Guidance {
    return this.#guidance
  }

  /** The learner is working on it now. */
  get open(): boolean {
    return this.#begun && !this.#left && !this.#result
  }

  get ready(): boolean {
    return this.#world !== undefined
  }

  get stage(): Stage | undefined {
    const { stages } = this.procedure
    const open = stages.find(({ steps }) => steps.some(({ id }) => !this.#done.has(id)))
    return open ?? (this.#tidying && stages.at(-1))
  }

  /** The step to do now. In a stage without an order, the first one that is left. */
  get step(): Step | undefined {
    return this.stage?.steps.find(({ id }) => !this.#done.has(id)) ?? this.#tidying
  }

  /** How many steps are done, and how many there are. */
  get progress(): { done: number; of: number } {
    return { done: this.#done.size, of: this.#steps.length }
  }

  isDone(step: string): boolean {
    return this.#done.has(step)
  }

  get feedback(): Feedback | undefined {
    return this.#feedback
  }

  /** The hazard that stopped the work. Nothing can be done until `goOn` is called. */
  get alarm(): Hazard | undefined {
    return this.#alarm
  }

  get result(): ProcedureResult | undefined {
    return this.#result
  }

  /** The hint of the open step, once the learner asked for it. */
  get hint(): string | undefined {
    return this.step && this.#hints.has(this.step.id) ? this.step.hint : undefined
  }

  /** The learner says when a setting is right, because moving through the right value is not knowing it. */
  get needsCheck(): boolean {
    return this.#toCheck !== undefined
  }

  /** The setting that a press of Check is about. In a stage without an order, that can be one of a later step. */
  get #toCheck(): Step | undefined {
    const { step } = this
    if (!step || isSetting(step)) return step
    const { target, property } = this.#changedLast ?? {}
    if (property === undefined) return undefined
    return this.#openSteps().find(
      (one) =>
        isSetting(one) &&
        one.target === target &&
        'property' in one.check &&
        one.check.property === property,
    )
  }

  /** Follows what happens in this room from now on. It must be a new one, with the materials set out. */
  attach(world: World): void {
    if (this.#left || this.#result) return // the room took longer than the learner
    this.#detach()
    this.#world = world
    this.#checks = new StepChecks(world, this.#steps, this.procedure.materials, this.#proofs.lapsed)
    const homes = new Map<string, Set<string>>()
    for (const { action, target, also = [], to } of this.#steps)
      if (action === 'place' && to)
        for (const one of [target, ...also]) homes.set(one, (homes.get(one) ?? new Set()).add(to))
    world.expect(homes)
    this.#compareReadings()
    const removeGuard = world.addGuard(this.#guard)
    const unsubscribe = world.subscribe((outcome) => outcome && this.#follow(outcome))
    this.#detach = () => {
      removeGuard()
      unsubscribe()
      this.#world = undefined
    }
    // A machine can start above a limit. That is not the learner's doing.
    for (const hazard of this.procedure.hazards)
      if (this.#checks!.isBeyond(hazard)) this.#beyond.add(hazard.id)
    this.resume()
    this.#settle()
    this.#changed()
  }

  /** Starts. The clock runs from here. */
  begin(): void {
    if (this.#begun) return
    this.#begun = true
    this.#options.record?.({ verb: 'started', ...this.#options.place })
    this.resume()
    this.#settle()
    this.#changed()
  }

  pause(): void {
    this.#tick()
    this.#since = undefined
  }

  resume(): void {
    if (this.open && !this.#alarm && this.#world) this.#since ??= this.#now()
  }

  /** The learner leaves. Work that is not finished is recorded, and starts again next time. */
  leave(): void {
    if (this.open) {
      this.pause()
      this.#options.record?.({ verb: 'left', ...this.#options.place, seconds: round(this.#total) })
    }
    this.#left = true
    this.#detach()
  }

  /** Shows the steps of an independent lab. */
  showSteps(): void {
    this.#guidance = 'hinted'
    this.#changed()
  }

  takeHint(): void {
    const { step } = this
    if (!step?.hint) return
    this.#hints.set(step.id, 1)
    this.#changed()
  }

  /** Takes the learner to what the open step is about, wherever it is. */
  showMe(): void {
    const [world, step] = [this.#world, this.#stepInHand()]
    const next = this.#nextThing(step)
    if (next) world!.pointAt(next)
    if (next || !world || !step) return
    if (world.held !== null && this.#isSorting(step)) {
      const [place] = this.#checks!.units(step.to!)
      if (place) world.pointAt(world.thing(place).station)
      // It says the same for a thing that belongs nowhere.
      this.#feedback = { kind: 'find', text: 'It is your task to find out what goes where.' }
      this.#changed()
      return
    }
    if (!step.find) return
    // It leads to the place, and the rest is the task. It says the same whatever the learner holds.
    const [unit] = this.#checks!.units(step.target)
    if (unit && this.#isToolSought(step)) {
      world.pointAt(unit)
      this.#feedback = {
        kind: 'find',
        text: `Finding the right tool is your task. You need it for the ${world.thing(unit).name}.`,
      }
      this.#changed()
      return
    }
    const home = unit && world.thing(unit).station
    const station = world.stations.find(({ id }) => id === home)
    if (station) world.pointAt(station.id)
    this.#feedback = {
      kind: 'find',
      text: `Finding the right one is your task${station ? `. Start at the ${station.name}` : ''}, and look closely at each.`,
    }
    this.#changed()
  }

  /** In a stage without an order, the step for what the learner holds. Otherwise the open one. */
  #stepInHand(): Step | undefined {
    const held = this.#world?.held
    const material = held == null ? undefined : this.#checks!.material(held)
    return this.#openSteps().find((one) => material !== undefined && one.target === material) ?? this.step
  }

  /**
   * Things go to different places in this stage and the step does not say where, so the place is the answer. The room
   * sees this by itself, whether the step has `find` or not.
   */
  #isSorting(step: Step): boolean {
    const { find, to, target } = step
    const stage = this.procedure.stages.find(({ steps }) => steps.includes(step))
    if (!to || !stage || stage.ordered) return false
    const places = [...new Set(stage.steps.flatMap((one) => one.to ?? []))]
    if (places.length < 2) return false
    // What stands on the thing itself says nothing about the place.
    const instruction = step.instruction.replaceAll(labelOf(this.#materialName(target)), '')
    if (CHOICE.test(instruction)) return true
    const kinds = places.map((place) => kindOf(this.#materialName(place)))
    const isNamed = (place: string) => {
      const name = this.#materialName(place)
      const isOnly = kinds.filter((kind) => kind === kindOf(name)).length === 1
      return (
        // "What comes second?" asks for the thing that belongs at “Second”, and `find` says that it does.
        ((find || labelOf(name) === name) && this.#names(instruction, place)) ||
        leadsTo(instruction, labelOf(name)) ||
        (isOnly && leadsTo(instruction, kindOf(name)))
      )
    }
    return !isNamed(to) || places.some((place) => place !== to && isNamed(place))
  }

  #names(instruction: string, material: string): boolean {
    return instruction.toLowerCase().includes(labelOf(this.#materialName(material)).toLowerCase())
  }

  #materialName(material: string): string {
    return this.procedure.materials.find(({ id }) => id === material)?.name ?? material
  }

  /**
   * The tool is what the learner has to find: the step names the thing to work on, such as "the battery" for a car
   * battery, and not what to use. With a mark, the thing itself is what they look for.
   */
  #isToolSought({ action, find, with: tool, target, instruction }: Step): boolean {
    if (!find || !tool || action === 'mark' || this.#names(instruction, tool)) return false
    // With two batteries, saying which one would give that away.
    const { equipment } = this.#world!.thing(this.#checks!.units(target)[0] ?? target)
    if (this.procedure.materials.some((one) => one.id !== target && one.equipment === equipment))
      return false
    const kind = this.#nameOf(target).split(' ').at(-1)!.toLowerCase()
    return instruction
      .toLowerCase()
      .split(/[^\p{L}\p{N}-]+/u)
      .includes(kind)
  }

  /** What the learner needs for the open step. Nothing when they have to find it themselves. */
  #nextThing(step = this.step): string | undefined {
    if (!step || !this.#world) return
    const held = this.#world.held
    const has = (id: string) => held !== null && this.#checks!.material(held) === id
    const isPlaceSought = this.#isSorting(step)
    // First the tool, then the place for it, as the learner would do it.
    const order = step.find
      ? [
          this.#isToolSought(step) ? undefined : step.with,
          held && !(step.with && has(step.with)) && !isPlaceSought ? step.to : undefined,
        ]
      : [
          step.with,
          ['place', 'connect'].includes(step.action) ? step.target : undefined,
          isPlaceSought ? undefined : step.to,
          isPlaceSought ? undefined : step.target,
        ]
    const next =
      order.find((id) => id && !has(id)) ?? (step.find || isPlaceSought ? undefined : step.target)
    if (!next) return undefined
    const units = this.#checks!.units(next)
    return units.find((id) => this.#world!.placeOf(id).at === 'home') ?? units[0] ?? next
  }

  /** A step was read aloud, or the goal. Tell it once the learner really hears it. */
  markReadAloud(step?: Step): void {
    if (step) this.#heard.add(step.id)
    else this.#heardGoal = true
  }

  /** Checks a setting. */
  check(): void {
    const step = this.#toCheck
    if (!this.open || this.#alarm || !step) return
    // In a stage without an order, another setting can be right first.
    const open = this.#openSteps().filter(isSetting)
    const isAgain = this.#counted.has(step.id)
    const passes = (one: Step) => this.#isSet(one)
    // What was put right again needs one press for all of it.
    const right = isAgain ? open.filter(passes) : open.filter(passes).slice(0, 1)
    if (right.length) {
      for (const one of right) this.#complete(one)
      if (isAgain) this.#changedLast = undefined
      // What comes next can be so already, such as a switch that is on.
      this.#settle()
    } else if (isAgain && !this.#changedLast) {
      // The step has just opened again, so this is no new try.
      this.#feedback = { kind: 'miss', text: this.#whatIsWrong(step) }
    } else if (isAgain || !this.#isAboutLater(open)) {
      const { target, property } = this.#changedLast ?? {}
      // What nobody has worked on is no wrong answer.
      const tried = open.filter((one) => !this.#isSet(one) && (isAgain || this.#worked.has(one.id)))
      const about = tried.filter((one) => one.target === target)
      const wrong =
        about.find(({ check }) => 'property' in check && check.property === property) ??
        about[0] ??
        (isAgain ? step : tried[0])
      if (!wrong) this.#feedback = { kind: 'order', text: this.#whatIsLeft(step) }
      else if (!isAgain && this.#isBegun(wrong))
        // It says the same for right and wrong cards, so nobody can try them out.
        this.#feedback = {
          kind: 'order',
          text: `Not finished yet. More belongs ${this.#where(wrong.target)} the ${this.#nameOf(wrong.target)}.`,
        }
      else if (isAgain || !this.#isForLater(wrong)) this.#miss(wrong)
    }
    this.#touched.clear()
    this.#moved = undefined
    this.#changed()
  }

  /** For a check when nothing that is open was set since the last step that is done. */
  #whatIsLeft({ target, find, instruction }: Step): string {
    const nothing = this.#moved
      ? 'What you changed is not what is asked for yet.'
      : 'There is nothing new to check yet.'
    if (this.#guidance !== 'independent') return `${nothing} Next: ${instruction}`
    // The name of what the learner has to find would give it away.
    if (find) return `${nothing} Something else is still to be done.`
    const name = this.#nameOf(target)
    return `${nothing} ${this.#moved === target ? `Try another setting of the ${name}.` : `Work on the ${name} next.`}`
  }

  /** A row of cards that has fewer than it needs, or one for a word that is empty. */
  #isBegun({ target, check }: Step): boolean {
    if (check.type !== 'equals' || typeof check.value !== 'string') return false
    const world = this.#world!
    const [unit = target] = this.#checks!.units(target)
    // A word with a letter too few is a wrong spelling, and "more belongs there" would give that away.
    if (check.property === 'spells') return world.value(unit, 'pieces') === 0
    if (check.property !== 'order') return false
    // A wrong card can have a hyphen in its id, so the order itself does not say how many there are.
    const laid = world.things.filter(({ id }) => {
      const place = world.placeOf(id)
      return place.at === 'on' && place.id === unit
    })
    return typeof world.value(unit, 'order') === 'string' && laid.length < check.value.split('-').length
  }

  /**
   * The learner worked on a later part and on none of the `open` ones, so the check is about that part. Goals often
   * name several parts and no order. A right one is no miss, and words about another thing would not help.
   */
  #isAboutLater(open: readonly Step[]): boolean {
    if (open.some(({ id }) => this.#touched.has(id) || this.#touchedLast.has(id))) return false
    // Of two steps with the same setting, only the first counts. The other one asks for it later on.
    const later = this.#steps
      .filter((step) => isSetting(step) && !this.#counted.has(step.id) && this.#touchedLast.has(step.id))
      .filter((step, i, all) => all.findIndex((one) => isSame(one, step)) === i)
    const first = this.step
    if (!later.length || !first) return false
    if (this.#guidance !== 'independent')
      // The step on the page names the part. It says the same for a right and a wrong one, so nobody can try them out.
      this.#feedback = { kind: 'order', text: `That comes later. First: ${first.instruction}` }
    else if (later.some((step) => this.#isSet(step)))
      this.#feedback = {
        kind: 'order',
        text: later.some(({ target }) => target === first.target)
          ? `That fits. Another setting of the ${this.#nameOf(first.target)} comes first.`
          : `That fits. Another part comes first: the ${this.#nameOf(first.target)}.`,
      }
    else this.#miss(later[0]!)
    return true
  }

  /** The value is right for a later step of this stage, which asks for another value of the same setting. */
  #isForLater(open: Step): boolean {
    const now = this.#checks!.reading(open)
    if (!this.#worked.has(open.id) || (this.#heardLater.get(open.id) ?? now) !== now) return false
    const later = this.stage?.steps.find(
      (step) =>
        step !== open &&
        isSetting(step) &&
        !this.#counted.has(step.id) &&
        isSame(open, step) &&
        this.#checks!.passes(step),
    )
    if (!later) return false
    this.#heardLater.set(open.id, now)
    this.#feedback = {
      kind: 'order',
      text:
        this.#guidance === 'independent'
          ? `That fits later on. Another value of the ${this.#nameOf(open.target)} comes first.`
          : `That comes later. First: ${open.instruction}`,
    }
    return true
  }

  /** Steps that are left and have nothing before them but settings that are right. */
  #withinReach(): Step[] {
    const reach: Step[] = []
    for (const { steps, ordered } of this.procedure.stages) {
      let isBlocked = false
      for (const step of steps) {
        if (this.#counted.has(step.id) || (isSetting(step) && this.#presses.has(step))) continue
        reach.push(step)
        if (isSetting(step) ? this.#isSet(step) : this.#early.has(step.id)) continue
        isBlocked = true
        if (ordered) break
      }
      if (isBlocked) break
    }
    return reach
  }

  /** The setting is right, or it was and has done its work. */
  #isSet(step: Step): boolean {
    return this.#checks!.passes(step) || (!this.#counted.has(step.id) && this.#presses.has(step))
  }

  /** The learner has read why it was dangerous. */
  goOn(): void {
    this.#alarm = undefined
    this.#feedback = undefined
    if (this.#tidying) this.#finishWhenTidy()
    this.resume()
    this.#changed()
  }

  /** Refuses what is dangerous or comes too early, before it happens. */
  readonly #guard: Guard = (deed) => {
    if (!this.open) return null
    if (this.#alarm) return 'Read why the work stopped first.'
    const place = this.#world!.placeOf(deed.target)
    this.#from.set(deed.target, place.at === 'on' ? place.id : undefined)
    this.#stayed = this.#steps.filter(
      (step) => this.#checks!.stays(step) && this.#done.has(step.id) && this.#checks!.isAsLeft(step),
    )
    const wasDone = (id: string) =>
      (this.#done.has(id) || this.#early.has(id)) && !this.#proofs.lapsed.has(id)
    const hazard = this.procedure.hazards.find((one) => this.#checks!.isUnsafe(one, deed, wasDone))
    if (hazard) {
      this.#stop(hazard)
      this.#changed()
      return { message: `Stop. ${hazard.name}. ${speakable(hazard.teaching)}`, unsafe: true }
    }
    const matching = this.#steps.filter((step) => this.#checks!.matches(step, deed))
    for (const step of matching) this.#before.set(step.id, this.#checks!.valueFor(step, deed.target))
    if (this.#openSteps().some((step) => matching.includes(step))) return null
    const attempt = this.#openSteps().find((step) => this.#checks!.isAttempt(step, deed))
    // Before it is time to find something, nothing tells the right one from the others.
    const hidden = attempt
      ? undefined
      : this.#steps.find(
          (step) => step.find && !this.#done.has(step.id) && this.#checks!.isAttempt(step, deed),
        )
    const later = matching.find(({ id }) => !this.#done.has(id)) ?? hidden
    if (!later) return null
    // Looking at each thing is how one finds something, also at one that a later step asks for.
    if (attempt && this.#isLooking(deed)) return null
    // The wrong one now, although a later step asks for it.
    if (attempt && (attempt.action === 'mark' || attempt.find)) {
      this.#miss(attempt)
      this.#changed()
      return speakable(this.#feedback!.text)
    }
    // Doing something again is fine, for example switching a circuit back on.
    const free =
      FREE.has(deed.action) ||
      (deed.action === 'place' && !deed.to) ||
      // Watching a study model move is a way of looking at it.
      deed.property === 'running' ||
      matching.some(({ id }) => this.#done.has(id))
    // Going on to the next thing says that the settings before it are right.
    const goesOn = this.#comesNext(later)
    for (let { step } = this; step && step !== later && isSetting(step); step = this.step) {
      if (!this.#isSet(step)) {
        if (free) return null
        // Something much later says nothing about the setting, so its feedback would only give it away.
        if (!goesOn) break
        // One that nobody has worked on is no wrong answer, only left out.
        if (!this.#worked.has(step.id)) break
        if (!this.#isForLater(step)) this.#miss(step)
        this.#changed()
        return speakable(this.#feedback!.text)
      }
      this.#complete(step)
      if (this.#openSteps().includes(later)) {
        this.#changed()
        return null
      }
    }
    if (free) return null
    this.#outOfOrder.add(later.id)
    const first = this.step!
    const isSameThing = [deed.target, deed.to].some(
      (id) => id !== undefined && this.#checks!.material(id) === first.target,
    )
    this.#feedback = {
      kind: 'order',
      text:
        this.#guidance === 'independent'
          ? // The name of a card, or of what the learner has to find, would give it away.
            isSetting(first) && !first.find
            ? isSameThing
              ? `Another setting of the ${this.#nameOf(first.target)} comes first.`
              : `Another part comes first: the ${this.#nameOf(first.target)}.`
            : 'Something else has to be done before that.'
          : `That comes later. First: ${first.instruction}`,
    }
    this.#changed()
    return speakable(this.#feedback.text)
  }

  /** Steps whose reading is another one than before. What was only looked at has not changed. */
  #compareReadings(): string[] {
    const changed: string[] = []
    for (const step of this.#steps) {
      if (!isSetting(step)) continue
      const now = this.#checks!.reading(step)
      if (this.#readings.get(step.id) !== now) changed.push(step.id)
      this.#readings.set(step.id, now)
    }
    return changed
  }

  #noteTouched({ action, target, to, property }: Deed, open: readonly Step[]) {
    const changed = this.#compareReadings()
    // Work on the thing of an open step counts as work on that step, also when its reading stays the same. A step that
    // reads one control of it is left out where another control was moved.
    if (action === 'set' || action === 'place') {
      const isOther = (id: string, { check }: Step) =>
        'property' in check &&
        check.property !== property &&
        this.#world!.thing(id).controls?.some((control) => control.property === check.property)
      for (const id of to === undefined ? [target] : [target, to])
        for (const step of open)
          if (isSetting(step) && step.target === this.#checks!.material(id) && !isOther(id, step))
            changed.push(step.id)
    }
    if (!changed.length) return
    this.#touchedLast = new Set(changed)
    for (const id of changed) {
      this.#touched.add(id)
      const moved = this.#worked.get(id) ?? new Set()
      this.#worked.set(id, moved.add(`${this.#checks!.material(target)} ${property ?? ''}`))
    }
  }

  #follow(outcome: Outcome) {
    const { deed, done, message, unsafe, readings } = outcome
    if (!this.open || this.#alarm) return
    if (!done) {
      // The room has safety rules of its own, such as goggles for chemicals.
      if (unsafe) {
        this.#unsafe++
        this.#feedback = { kind: 'stop', text: message }
        this.#changed()
      }
      return
    }
    this.#feedback = undefined
    const from = this.#from.get(deed.target)
    this.#proofs.follow(this.#checks!, this.#steps, deed, from, readings)
    this.#presses.follow(this.#world!, this.#checks!, this.#withinReach(), outcome)
    for (const id of this.#proofs.lapsed) this.#early.delete(id)
    this.#checkLimits()
    const steps = this.#openSteps()
    this.#noteTouched(deed, steps)
    if (['set', 'switch-on', 'switch-off'].includes(deed.action) && deed.property !== 'running')
      // What some step asks for, such as a finished setting that is put back, needs no words.
      this.#moved = this.#steps.some((one) => this.#checks!.matches(one, deed) && this.#checks!.passes(one))
        ? undefined
        : this.#checks!.material(deed.target)
    for (const id of [deed.to, deed.target, from]) {
      const target = id === undefined ? undefined : this.#checks!.material(id)
      if (!target || !steps.some((step) => isSetting(step) && step.target === target)) continue
      this.#changedLast = { target, property: deed.property }
      break
    }
    const matching = steps.filter((candidate) => this.#checks!.matches(candidate, deed))
    // Two steps can ask for the same thing with different results, in any order.
    const passes = (candidate: Step) =>
      this.#counted.has(candidate.id)
        ? this.#checks!.isBack(candidate)
        : this.#checks!.passes(candidate, readings, deed.target)
    const step = matching.find((candidate) => !isSetting(candidate) && passes(candidate)) ?? matching[0]
    if (step) {
      if (isSetting(step)) {
        // It counts once the learner checks it.
      } else if (passes(step)) this.#complete(step)
      else if (this.#checks!.missing(step, deed.target) || !this.#isCloser(step, deed))
        this.#miss(step, deed.target)
    } else if (this.#isLooking(deed)) {
      // A wrong one is told but is no miss, and it does not count early for a later step. Someone who works alone
      // has not been told what to find.
      if (this.#guidance !== 'independent')
        this.#feedback = {
          kind: 'find',
          text: `That is the ${this.#world!.thing(deed.target).name}, not what you have to find. Keep looking.`,
        }
    } else {
      const others = this.#steps.filter((other) => this.#checks!.matches(other, deed))
      // A look at something with a check counts only while the check is true, so it has to come at its turn. So does
      // a look at what a later step wants found. Someone who works alone hears nothing of steps, so theirs counts.
      const early = others.filter(
        (other) =>
          (other.action !== 'inspect' ||
            (other.check.type === 'done' && !(other.find && this.#guidance !== 'independent'))) &&
          !this.#checks!.missing(other, deed.target) &&
          // A proof has to show what it is for.
          (!other.until || this.#checks!.passes(other, readings, deed.target)),
      )
      if (!others.some(({ id }) => this.#done.has(id))) for (const { id } of early) this.#early.add(id)
      const swapped = steps.find((one) => !one.find && this.#checks!.isSwapped(one, deed))
      // The same thing with another tool or in another place, or another thing in its place. Doing any step again or early is no mistake.
      const isNear = ({ action, target, to }: Step) =>
        action === deed.action &&
        // Another setting of the same thing is no wrong answer, such as the next step of a study model.
        action !== 'set' &&
        (target === this.#checks!.material(deed.target)
          ? !to || deed.to
          : to && deed.to && to === this.#checks!.material(deed.to)) &&
        // A vise or a shelf of the room is not a wrong place, only a stop on the way.
        (!deed.to || this.procedure.materials.some(({ id }) => id === this.#checks!.material(deed.to!)))
      if (swapped) {
        // A right comparison, only the other way around, so it is no miss.
        const [target, tool] = [deed.target, deed.with!].map((id) => this.#world!.thing(id).name)
        this.#feedback = {
          kind: 'find',
          text: `Now do it the other way around. Pick up the ${target}, and compare the ${tool} with it.`,
        }
      } else if (!others.length && !isUndone(deed) && this.#missNear(steps.filter(isNear), deed)) {
        // It was told about the thing in question.
      } else if (deed.to && !others.length) {
        const surface = this.#checks!.strayOn(deed.target)
        if (surface) this.#missPlace(deed.target, surface)
      }
    }
    // One counter too many in a box that was right. What was taken away is told at the end, since the learner may be
    // on the way with it.
    const spoiled =
      deed.to &&
      !this.#feedback &&
      this.#stayed.find((one) => this.#done.has(one.id) && !this.#checks!.isAsLeft(one))
    if (spoiled) this.#feedback = { kind: 'miss', text: this.#whatIsWrong(spoiled) }
    this.#settle()
    this.#changed()
  }

  /** A wrong thing, or the right one in a wrong place. `near` are the open steps that are almost what was done. */
  #missNear(near: Step[], deed: Deed): boolean {
    const thing = this.#checks!.material(deed.target)
    // "Where does the cone belong?" is about the cone. "Which card fits here?" is about the place.
    const isAbout = (step: Step) => step.target === thing && (!step.find || this.#isSorting(step))
    // Where the order does not matter, a thing that was right can be moved again.
    const loose = this.stage?.ordered ? [] : (this.stage?.steps ?? [])
    const own =
      near.find(isAbout) ??
      loose.find(
        (step) => deed.to && step.action === deed.action && isAbout(step) && this.#done.has(step.id),
      )
    const here = near.filter(({ to }) => to && deed.to && to === this.#checks!.material(deed.to))
    const step =
      here[0] ??
      near[0] ??
      // The wrong card was marked, for example.
      this.#openSteps().find((one) => one.action === 'mark' && this.#checks!.isAttempt(one, deed))
    if (!step) return false
    this.#miss(own ?? step)
    // Several things belong here, and the words of a step are about one of them. That is so when one is left, too.
    const belong = loose.filter(({ to, find }) => to && !find && to === step.to)
    const differ = new Set(here.map(({ feedback }) => feedback)).size > 1
    if (!own && deed.to && (differ || belong.length > 1)) {
      this.#countStrange(step, deed.target, deed.to)
      this.#feedback = { kind: 'miss', text: this.#doesNotBelong(deed.target, deed.to) }
    }
    return true
  }

  #doesNotBelong(id: string, surface: string): string {
    const { name } = this.#world!.thing(id)
    return `The ${name} ${isPlural(name) ? 'do' : 'does'} not belong ${this.#where(surface)} the ${this.#nameOf(surface)}.`
  }

  /** The learner looks for what the open step is about, and this could be it. */
  #isLooking(deed: Deed): boolean {
    const { step } = this
    return Boolean(step?.find && deed.action === 'inspect' && this.#checks!.isAttempt(step, deed))
  }

  /** Only settings are left before this step can be done. */
  #comesNext(later: Step): boolean {
    // Work that is ticked off by itself is no work left.
    const isDone = (step: Step) =>
      this.#done.has(step.id) ||
      isSetting(step) ||
      this.#checks!.holds(step) ||
      (step.action === 'inspect' && this.#early.has(step.id))
    const next = this.#steps.find((step) => (step === later ? !this.#done.has(step.id) : !isDone(step)))
    const stage = this.procedure.stages.find(({ steps }) => steps.includes(later))!
    return next === later || (!stage.ordered && next !== undefined && stage.steps.includes(next))
  }

  /** Steps that can be done now. */
  #openSteps(): Step[] {
    const { stage, step } = this
    if (!stage || !step || step === this.#tidying) return []
    // Everything was done once, so the order no longer matters.
    if (this.#counted.has(step.id)) return this.#steps.filter(({ id }) => !this.#done.has(id))
    return stage.ordered ? [step] : stage.steps.filter(({ id }) => !this.#done.has(id))
  }

  /** Ticks off steps that are already true, so nobody has to undo something only to do it again. */
  #settle() {
    const world = this.#world
    if (!this.open || !world) return
    for (;;) {
      const step = this.#openSteps().find(
        (candidate) =>
          !isSetting(candidate) &&
          ((this.#counted.has(candidate.id)
            ? this.#checks!.isBack(candidate)
            : this.#checks!.holds(candidate)) ||
            (candidate.action === 'inspect' && this.#early.has(candidate.id))),
      )
      if (!step) break
      // When the room was like this from the start, it says nothing about the learner.
      this.#complete(step, this.#early.has(step.id))
    }
    const open = this.#openSteps()
    if (!open.length) return this.#finishWhenTidy()
    // It stays said until it is right, and then the next one is named.
    const again = open.find(({ id }) => this.#counted.has(id))
    if (again && this.#feedback?.kind !== 'miss')
      this.#feedback = this.#checks!.isAsLeft(again)
        ? {
            kind: 'good',
            text: `That is right again. Press ${this.#guidance === 'independent' ? 'Check my work' : 'Check'}.`,
          }
        : { kind: 'miss', text: this.#whatIsWrong(again) }
  }

  /** The last look. What does not belong has to come off, and what was moved away again is open again. */
  #finishWhenTidy() {
    if (!this.open) return
    const [stray] = this.#checks!.strays()
    const undone = this.#checks!.undone()
    this.#tidying = undefined
    let text: string
    if (undone.length) {
      for (const { id } of undone) this.#done.delete(id)
      this.#changedLast = undefined
      text = this.#whatIsWrong(this.#steps.find((step) => undone.includes(step))!)
    } else if (stray) {
      const words = `Something ${this.#where(stray)} the ${this.#nameOf(stray)} does not belong there. Look again, and take it off.`
      // The words are the open step then, unless the learner works without the steps.
      text = this.#guidance === 'independent' ? words : 'Not finished yet.'
      this.#tidying = {
        id: ':take-off', // no step of a lab can have this id
        instruction: words,
        action: 'pick-up',
        target: stray,
        check: { type: 'done' },
        find: true,
      }
    } else return this.#finish()
    // What was just said about one thing helps more.
    if (this.#feedback?.kind !== 'miss') this.#feedback = { kind: 'miss', text }
  }

  /** What is no longer as it was where this step put something. */
  #whatIsWrong(step: Step): string {
    if (this.#checks!.isDrawn(step)) {
      // Charts are named after what they show, such as "Trout", so their names stand on their own.
      const { label, name, controls = [] } = this.#world!.thing(this.#checks!.units(step.target)[0]!)
      const { check } = step
      const setting = controls.find((one) => check.type !== 'done' && one.property === check.property)
      // A name with a quote of its own, such as Chart “Output”, needs no other.
      const title = label ?? name
      const quoted = title.includes('“') ? title : `“${title}”`
      return `Look at ${quoted} again. ${setting ? `The setting “${setting.name}”` : 'Something there'} is not right any more.`
    }
    const surface = this.#nameOf(step.to ?? step.target)
    const them = isPlural(surface) ? 'them' : 'it'
    if (step.action === 'wear') return `The ${surface} ${isOrAre(surface)} off. Put ${them} on again.`
    const on = this.#checks!.isOn(step)
    if (step.action === (on ? 'switch-off' : 'switch-on'))
      return `The ${surface} ${isOrAre(surface)} ${on ? 'on' : 'off'}. Switch ${them} ${on ? 'off' : 'on'} again.`
    if (step.until) {
      const [did, again] = {
        measure: ['measured', `Measure ${them} again.`],
        inspect: ['looked at', `Look at ${them} closely again.`],
      }[step.action as string] ?? ['worked on', 'Do that work again.']
      const isAfterProof = step.until.every((id) => this.#steps.some((one) => one.id === id))
      return `${isAfterProof ? 'You did an earlier test again' : 'Something was changed'} after you ${did} the ${surface}. ${again}`
    }
    const where = this.#where(step.to ?? step.target)
    const isCounted = step.check.type !== 'done' && step.check.property === 'placed'
    if (this.#checks!.stays(step) && !isCounted && (!step.to || this.#checks!.placed(step) > 0))
      return `The ${surface} ${isOrAre(surface)} not right any more. Look at ${them} again.`
    return this.#checks!.hasTooMany(step)
      ? `There is too much ${where} the ${surface}. Count again.`
      : `Something that belongs ${where} the ${surface} is gone.`
  }

  /** What a sentence says between a thing and the place that holds it. */
  #where(id: string): string {
    return this.#world!.thing(this.#checks!.units(id)[0] ?? id).holds?.where ?? 'on'
  }

  #nameOf(id: string): string {
    return this.#world!.thing(this.#checks!.units(id)[0] ?? id).name
  }

  /** A wrong card on a chart whose steps are done, for example. It counts against the last of them. */
  #missPlace(id: string, surface: string) {
    const step = this.#checks!.stepsOn(surface).findLast((one) => this.#done.has(one.id))
    if (step) {
      this.#miss(step)
      this.#countStrange(step, id, surface)
    }
    this.#feedback = { kind: 'miss', text: this.#doesNotBelong(id, surface) }
  }

  #countStrange(step: Step, id: string, surface: string) {
    if (this.#steps.some(({ target }) => target === this.#checks!.material(id))) return
    this.#strange.set(step.id, (this.#strange.get(step.id) ?? 0) + 1)
    this.#misplaced.add(this.#doesNotBelong(id, surface))
  }

  #complete(step: Step, byLearner = true) {
    // The next step with the same control asks for another value, and nobody has worked on that yet. The same is so
    // for a setting that only moved along, such as the column of a house that was put on a map.
    const own = `${step.target} ${isSetting(step) && 'property' in step.check ? step.check.property : ''}`
    const moved = new Set(this.#worked.get(step.id)).add(own)
    for (const one of this.#steps)
      if (
        one === step ||
        isSame(one, step) ||
        [...(this.#worked.get(one.id) ?? [])].every((id) => moved.has(id))
      )
        for (const ids of [this.#worked, this.#touched, this.#touchedLast]) ids.delete(one.id)
    this.#moved = undefined
    // What was changed last has its answer now.
    if (isSetting(step)) {
      this.#touchedLast.clear()
      this.#touched.clear()
    }
    this.#tick()
    this.#done.add(step.id)
    if (step.action === 'set') this.#world?.markRight(step.target)
    if (byLearner && !this.#counted.has(step.id))
      this.#recordTry(step, 1, (this.#misses.get(step.id) ?? 0) + 1)
    this.#onStep = 0
    this.#counted.add(step.id)
    this.#feedback = { kind: 'good', text: 'Done.' }
  }

  #miss(step: Step, unit?: string) {
    this.#tick()
    const misses = (this.#misses.get(step.id) ?? 0) + 1
    this.#misses.set(step.id, misses)
    // It was right once already, so this is another try.
    this.#recordTry(step, 0, misses + (this.#counted.has(step.id) ? 1 : 0))
    this.#onStep = 0
    const { target, check } = step
    // A clear shell shows the inside as well, so "It is still closed" would be wrong.
    const isClear =
      check.type === 'equals' &&
      check.property === 'view' &&
      check.value === 'cutaway' &&
      this.#checks!.valueFor(step, unit) === 'transparent'
    const name = this.#nameOf(target)
    const text =
      (isClear &&
        `You can see inside, but the ${name} ${isOrAre(name)} not cut open yet. Set the view to cut open.`) ||
      this.#checks!.missing(step, unit)?.feedback ||
      step.feedback ||
      (this.#guidance === 'independent'
        ? 'Not yet. Look at the result again.'
        : `Not yet. ${step.instruction}`)
    this.#feedback = { kind: 'miss', text }
  }

  #recordTry(step: Step, score: number, attempt: number) {
    const { place, skills, difficulty, record } = this.#options
    record?.({
      verb: 'performed',
      ...place,
      object: step.id,
      skills,
      difficulty,
      score,
      hints: this.#hints.get(step.id) ?? 0,
      attempt,
      seconds: round(this.#onStep),
      readAloud: this.#guidance === 'independent' ? this.#heardGoal : this.#heard.has(step.id),
      modality: 'hands-on',
    })
  }

  #stop(hazard: Hazard) {
    this.#ranInto.push(hazard)
    this.#alarm ??= hazard
    this.#feedback = undefined
    // Reading about safety takes the time it takes.
    this.pause()
    this.#options.record?.({ verb: 'endangered', ...this.#options.place, object: hazard.id })
  }

  /** A limit can also be passed by what follows from a deed, such as a temperature that rises. */
  #checkLimits() {
    for (const hazard of this.procedure.hazards) {
      if (!this.#checks!.isBeyond(hazard)) this.#beyond.delete(hazard.id)
      else if (!this.#beyond.has(hazard.id)) {
        this.#beyond.add(hazard.id)
        this.#stop(hazard)
      }
    }
  }

  /** Some steps take several goes, such as filling a beaker. Getting closer without going past is no mistake. */
  #isCloser(step: Step, { target }: Deed): boolean {
    const { check } = step
    const after = this.#checks!.valueFor(step, target)
    if (step.action === 'measure' || check.type === 'done' || typeof after !== 'number') return false
    // These judge one attempt, so a better one that is still not right needs its feedback too.
    if (JUDGED.test(check.property)) return false
    const [min, max] =
      check.type === 'range' ? [check.min, check.max] : [Number(check.value), Number(check.value)]
    const start = this.#before.get(step.id)
    const before = typeof start === 'number' ? start : 0
    return before < min ? after > before && after < min : after < before && after > max
  }

  #tick() {
    if (this.#since === undefined) return
    const now = this.#now()
    this.#total += (now - this.#since) / 1000
    this.#onStep += (now - this.#since) / 1000
    this.#since = now
  }

  #finish() {
    const { place, rubric, record } = this.#options
    const { weights, passScore } = rubric ?? {
      weights: { accuracy: 1, order: 0, safety: 0, time: 0 },
      passScore: 0,
    }
    const share = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
    // The same as a second try elsewhere: half, and after that a quarter.
    const accuracy = share(this.#steps.map(({ id }) => [1, 0.5][this.#misses.get(id) ?? 0] ?? 0.25))
    const order = 1 - this.#outOfOrder.size / this.#steps.length
    const lost = this.#ranInto.reduce((sum, { severity }) => sum + COST[severity], 0)
    const safety = Math.max(0, 1 - lost - this.#unsafe * COST.caution)
    const counted = weights.accuracy + weights.order + weights.safety
    const score = counted
      ? (accuracy * weights.accuracy + order * weights.order + safety * weights.safety) / counted
      : accuracy
    this.#result = {
      accuracy,
      order,
      safety,
      score,
      passed: score >= passScore - 1e-9,
      seconds: round(this.#total),
      missed: this.#steps.flatMap((step) => {
        const misses = this.#misses.get(step.id)
        return misses && misses > (this.#strange.get(step.id) ?? 0)
          ? [{ step, misses, hints: this.#hints.get(step.id) ?? 0 }]
          : []
      }),
      misplaced: [...this.#misplaced],
      hazards: [...new Set(this.#ranInto)],
    }
    this.#since = undefined
    this.#alarm = undefined
    record?.({
      verb: 'completed',
      ...place,
      seconds: round(this.#total),
      score: Math.min(1, score),
      modality: 'hands-on',
    })
  }

  #changed() {
    // A guided lab highlights what each new step needs, when it is in reach.
    const { step } = this
    if (this.open && this.#guidance === 'guided' && this.#world && step && step.id !== this.#shownStep) {
      this.#shownStep = step.id
      const next = this.#nextThing()
      if (next && this.#world.reachable.some(({ id }) => id === next)) this.#world.setFocus(next)
    }
    this.#options.onChange?.()
  }
}
