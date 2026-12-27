import type { EventPlace } from '../../engine/events'
import type { NewEvent } from '../../app/storage/event-log'
import { speakable } from '../../app/text/speakable'
import type { Hazard, Lab, LabAction } from '../../schema/content'
import type { Deed, Guard, Outcome, World } from '../interaction/world'

// Follows a learner through the steps of a lab or a practical task, whatever room it happens in. It only
// watches the `World` and may refuse a deed. No three.js and no DOM.

export type Procedure = Pick<Lab, 'goal' | 'materials' | 'stages' | 'hazards'>
export type Stage = Procedure['stages'][number]
export type Step = Stage['steps'][number]
/** Guided and hinted labs show each step. Independent ones show the goal only. */
export type Guidance = Lab['guidance'][number]

export interface Feedback {
  /** `stop` is for safety, `order` for something that comes later. */
  kind: 'good' | 'miss' | 'order' | 'stop'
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
const FREE: ReadonlySet<LabAction> = new Set([
  'inspect',
  'pick-up',
  'travel',
  'wear',
  'measure',
  'set',
  'switch-off',
])

const round = (seconds: number) => Math.round(seconds * 10) / 10

/** Properties that describe the result of one attempt, and not of work that grows. */
const JUDGED = /^bead-|-score$/

export class ProcedureSession {
  readonly procedure: Procedure
  readonly #options: ProcedureOptions
  readonly #now: () => number
  readonly #steps: readonly Step[]
  readonly #done = new Set<string>()
  /** What the check of a step looked at before the last deed. */
  readonly #before = new Map<string, number | boolean | string | undefined>()
  /** Steps whose deed was done before their turn. */
  readonly #early = new Set<string>()
  readonly #misses = new Map<string, number>()
  readonly #hints = new Map<string, number>()
  /** Steps that were tried before their turn, although the order matters. */
  readonly #outOfOrder = new Set<string>()
  readonly #ranInto: Hazard[] = []
  /** Limits that are passed at the moment, so each time counts once. */
  readonly #beyond = new Set<string>()
  #unsafe = 0
  /** The step that a guided lab has pointed out. */
  #shownStep = ''
  #guidance: Guidance
  #world: World | undefined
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
    return this.procedure.stages.find(({ steps }) => steps.some(({ id }) => !this.#done.has(id)))
  }

  /** The step to do now. In a stage without an order, the first one that is left. */
  get step(): Step | undefined {
    return this.stage?.steps.find(({ id }) => !this.#done.has(id))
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
    return this.step !== undefined && isSetting(this.step)
  }

  /** Follows what happens in this room from now on. It must be a new one, with the materials set out. */
  attach(world: World): void {
    if (this.#left || this.#result) return // the room took longer than the learner
    this.#detach()
    this.#world = world
    const removeGuard = world.addGuard(this.#guard)
    const unsubscribe = world.subscribe((outcome) => outcome && this.#follow(outcome))
    this.#detach = () => {
      removeGuard()
      unsubscribe()
      this.#world = undefined
    }
    // A machine can start above a limit. That is not the learner's doing.
    for (const hazard of this.procedure.hazards) if (this.#isBeyond(hazard)) this.#beyond.add(hazard.id)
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
    const next = this.#nextThing()
    if (next) this.#world!.pointAt(next)
  }

  /** What the learner needs for the open step. */
  #nextThing(): string | undefined {
    const { step } = this
    if (!step || !this.#world) return
    // First the tool, then the place for it, as the learner would do it.
    const held = this.#world.held
    const order = [step.with, ['place', 'connect'].includes(step.action) ? step.target : undefined, step.to]
    const next = order.find((id) => id && !(held && this.#material(held) === id)) ?? step.target
    const thing =
      this.#units(next).find((id) => this.#world!.placeOf(id).at === 'home') ?? this.#units(next)[0]
    return thing ?? next
  }

  /** Checks a setting. */
  check(): void {
    const { step } = this
    if (!this.open || this.#alarm || !step || !isSetting(step)) return
    if (this.#passes(step)) this.#complete(step)
    else this.#miss(step)
    this.#changed()
  }

  /** The learner has read why it was dangerous. */
  goOn(): void {
    this.#alarm = undefined
    this.#feedback = undefined
    this.resume()
    this.#changed()
  }

  /** Refuses what is dangerous or comes too early, before it happens. */
  readonly #guard: Guard = (deed) => {
    if (!this.open) return null
    if (this.#alarm) return 'Read why the work stopped first.'
    const hazard = this.procedure.hazards.find((candidate) => this.#isUnsafe(candidate, deed))
    if (hazard) {
      this.#stop(hazard)
      this.#changed()
      return { message: `Stop. ${hazard.name}. ${speakable(hazard.teaching)}`, unsafe: true }
    }
    const matching = this.#steps.filter((step) => this.#matches(step, deed))
    for (const step of matching) this.#before.set(step.id, this.#valueFor(step, deed.target))
    if (this.#openSteps().some((step) => matching.includes(step))) return null
    const later = matching.find(({ id }) => !this.#done.has(id))
    if (!later) return null
    // Doing something again is fine, for example switching a circuit back on.
    const free =
      FREE.has(deed.action) ||
      (deed.action === 'place' && !deed.to) ||
      matching.some(({ id }) => this.#done.has(id))
    // Going on to the next thing says that the settings before it are right.
    for (let { step } = this; step && step !== later && isSetting(step); step = this.step) {
      if (!this.#passes(step)) {
        if (free) return null
        this.#miss(step)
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
    this.#feedback = {
      kind: 'order',
      text:
        this.#guidance === 'independent'
          ? 'Something else has to be done before that.'
          : `That comes later. First: ${first.instruction}`,
    }
    this.#changed()
    return speakable(this.#feedback.text)
  }

  #follow({ deed, done, message, unsafe, readings }: Outcome) {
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
    this.#checkLimits()
    const steps = this.#openSteps()
    const matching = steps.filter((candidate) => this.#matches(candidate, deed))
    // Two steps can ask for the same thing with different results, in any order.
    const passes = (candidate: Step) => this.#passes(candidate, readings, deed.target)
    const step = matching.find((candidate) => !isSetting(candidate) && passes(candidate)) ?? matching[0]
    if (step) {
      if (isSetting(step)) {
        // It counts once the learner checks it.
      } else if (passes(step)) this.#complete(step)
      else if (!this.#isCloser(step, deed)) this.#miss(step)
    } else {
      const others = this.#steps.filter((other) => this.#matches(other, deed))
      if (!others.some(({ id }) => this.#done.has(id))) for (const { id } of others) this.#early.add(id)
      // The same thing with another tool or in another place, or another thing in its place. Doing any step again or early is no mistake.
      const almost =
        others.length === 0 &&
        steps.find(
          ({ action, target, to }) =>
            action === deed.action &&
            (target === this.#material(deed.target)
              ? !to || deed.to
              : to && deed.to && to === this.#material(deed.to)) &&
            // A vise or a shelf of the room is not a wrong place, only a stop on the way.
            (!deed.to || this.procedure.materials.some(({ id }) => id === this.#material(deed.to!))),
        )
      if (almost) this.#miss(almost)
    }
    this.#settle()
    this.#changed()
  }

  /** Steps that can be done now. */
  #openSteps(): Step[] {
    const { stage, step } = this
    if (!stage || !step) return []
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
          (this.#holds(candidate) || (candidate.action === 'inspect' && this.#early.has(candidate.id))),
      )
      if (!step) return
      // When the room was like this from the start, it says nothing about the learner.
      this.#complete(step, this.#early.has(step.id))
    }
  }

  #complete(step: Step, byLearner = true) {
    this.#tick()
    this.#done.add(step.id)
    if (byLearner) this.#recordTry(step, 1, (this.#misses.get(step.id) ?? 0) + 1)
    this.#onStep = 0
    this.#feedback = { kind: 'good', text: 'Done.' }
    if (!this.step) this.#finish()
  }

  #miss(step: Step) {
    this.#tick()
    const misses = (this.#misses.get(step.id) ?? 0) + 1
    this.#misses.set(step.id, misses)
    this.#recordTry(step, 0, misses)
    this.#onStep = 0
    const text =
      step.feedback ??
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
      readAloud: false,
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

  #isUnsafe({ rule }: Hazard, deed: Deed): boolean {
    switch (rule.type) {
      case 'forbid':
        return rule.action === deed.action && rule.target === this.#material(deed.target)
      case 'limit':
        return (
          rule.target === this.#material(deed.target) &&
          rule.property === deed.property &&
          typeof deed.value === 'number' &&
          deed.value > rule.max &&
          // Turning it down is right, even when it is still too high.
          deed.value > Number(this.#world!.value(deed.target, rule.property) ?? -Infinity)
        )
      case 'require-before': {
        const [first, then] = [rule.step, rule.before].map((id) =>
          this.#steps.find((step) => step.id === id),
        )
        if (!first || !then || !this.#matches(then, deed)) return false
        // The next board gets the same treatment, and what held the last one is out of the way.
        const isNext =
          this.#done.has(then.id) &&
          this.#steps.some((step) => !this.#done.has(step.id) && this.#matches(step, deed))
        if (isNext && ['place', 'connect'].includes(first.action)) return false
        // Gear that was taken off again protects nobody.
        if (LASTING.has(first.action)) return !this.#holds(first)
        if (isSetting(first)) return !this.#passes(first)
        return !this.#done.has(first.id) && !this.#early.has(first.id)
      }
    }
  }

  /** A limit can also be passed by what follows from a deed, such as a temperature that rises. */
  #checkLimits() {
    for (const hazard of this.procedure.hazards) {
      if (!this.#isBeyond(hazard)) this.#beyond.delete(hazard.id)
      else if (!this.#beyond.has(hazard.id)) {
        this.#beyond.add(hazard.id)
        this.#stop(hazard)
      }
    }
  }

  #isBeyond({ rule }: Hazard): boolean {
    return (
      rule.type === 'limit' &&
      this.#units(rule.target).some((id) => {
        const value = this.#world!.value(id, rule.property)
        return typeof value === 'number' && value > rule.max
      })
    )
  }

  /** Some steps take several goes, such as filling a beaker. Getting closer without going past is no mistake. */
  #isCloser(step: Step, { target }: Deed): boolean {
    const { check } = step
    const after = this.#valueFor(step, target)
    if (step.action === 'measure' || check.type === 'done' || typeof after !== 'number') return false
    // These judge one attempt, so a better one that is still not right needs its feedback too.
    if (JUDGED.test(check.property)) return false
    const [min, max] =
      check.type === 'range' ? [check.min, check.max] : [Number(check.value), Number(check.value)]
    const start = this.#before.get(step.id)
    const before = typeof start === 'number' ? start : 0
    return before < min ? after > before && after < min : after < before && after > max
  }

  #matches(step: Step, deed: Deed): boolean {
    const { action, target, with: tool, to, check } = step
    return (
      action === deed.action &&
      target === this.#material(deed.target) &&
      (!tool || (deed.with !== undefined && tool === this.#material(deed.with))) &&
      (['place', 'connect'].includes(action)
        ? to === (deed.to === undefined ? undefined : this.#material(deed.to))
        : true) &&
      // A machine can have several switches or settings.
      (!['set', 'switch-on', 'switch-off'].includes(action) ||
        check.type === 'done' ||
        !this.#hasControl(deed.target, check.property) ||
        check.property === deed.property)
    )
  }

  #hasControl(id: string, property: string): boolean {
    return this.#world!.thing(id).controls?.some((control) => control.property === property) ?? false
  }

  /** The material a thing is one of. Stations and things of the room stand for themselves. */
  #material(id: string): string {
    return this.#world!.things.find((thing) => thing.id === id)?.material ?? id
  }

  /** The things that a material was set out as. */
  #units(material: string): string[] {
    return this.#world!.things.filter(({ id }) => this.#material(id) === material).map(({ id }) => id)
  }

  /** What the step leads to is the case now. */
  #holds(step: Step): boolean {
    const world = this.#world!
    const { action, target, to } = step
    const units = this.#units(target)
    const some = (test: (id: string) => boolean) => units.some(test)
    const isOn = (id: string) =>
      world
        .thing(id)
        .controls?.some(({ type, property }) => type === 'switch' && world.value(id, property) === true) ??
      false
    const state = () => {
      switch (action) {
        case 'travel':
          return world.station === target
        case 'wear':
          return some((id) => world.placeOf(id).at === 'worn')
        case 'pick-up':
          return some((id) => world.placeOf(id).at === 'hand')
        case 'switch-on':
          return some(isOn)
        case 'switch-off':
          return units.length > 0 && !some(isOn)
        case 'disconnect':
          return units.length > 0 && !some((id) => world.placeOf(id).at === 'on')
        case 'place':
        case 'connect':
          return to
            ? this.#placed(step) > 0
            : units.length > 0 && units.every((id) => world.placeOf(id).at === 'home')
        default:
          return false
      }
    }
    return state() && this.#passes(step)
  }

  /** How many of the material are on what the step names, or on anything. */
  #placed({ target, to }: Step): number {
    const world = this.#world!
    return this.#units(target).filter((id) => {
      const place = world.placeOf(id)
      return place.at === 'on' && (!to || this.#material(place.id) === to)
    }).length
  }

  /** `readings` are what an instrument just showed. `unit` is the piece that was worked on. */
  #passes(step: Step, readings: Outcome['readings'] = [], unit?: string): boolean {
    const { check } = step
    if (check.type === 'done') return true
    const reading = readings.findLast(({ property }) => property === check.property)
    if (step.action === 'measure' && !reading) return false
    const values = reading ? [reading.value] : this.#valuesFor(step, unit)
    return values.some((value) =>
      check.type === 'range'
        ? typeof value === 'number' && value >= check.min - 1e-9 && value <= check.max + 1e-9
        : typeof value === 'number' && typeof check.value === 'number'
          ? Math.abs(value - check.value) < 1e-6
          : value === check.value,
    )
  }

  #valueFor(step: Step, unit?: string) {
    return this.#valuesFor(step, unit)[0]
  }

  /** What the check of a step looks at now: the target, or else what it is on or was done with. */
  #valuesFor(step: Step, unit?: string): (number | boolean | string)[] {
    const { check, target, to, with: tool } = step
    if (check.type === 'done') return []
    if (check.property === 'placed') return [this.#placed(step)]
    const read = (ids: string[]) => ids.flatMap((id) => this.#world!.value(id, check.property) ?? [])
    // Laying one thing on another changes the lower one, such as how much of it is covered.
    if (step.action === 'place' && to) {
      const below = read(this.#units(to))
      if (below.length) return below
    }
    const own = unit !== undefined && this.#material(unit) === target ? read([unit]) : []
    if (own.length) return own
    for (const material of [target, to, tool]) {
      const found = material ? read(this.#units(material)) : []
      if (found.length) return found
    }
    return []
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
        return misses ? [{ step, misses, hints: this.#hints.get(step.id) ?? 0 }] : []
      }),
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

/** Deeds that leave something the way it should stay. */
const LASTING: ReadonlySet<LabAction> = new Set(['wear', 'switch-on', 'switch-off', 'place', 'connect'])

const isSetting = ({ action, check }: Step) => action === 'set' && check.type !== 'done'
