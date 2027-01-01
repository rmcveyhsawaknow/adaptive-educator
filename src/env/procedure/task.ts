import { speakable } from '../../app/text/speakable'
import type { LabAction } from '../../schema/content'
import type { Deed, Guard, Outcome, World } from '../interaction/world'
import { isSetting, StepChecks, type Hazard, type Procedure, type Step } from './checks'
import { isPress, Presses } from './presses'
import { Proofs } from './proofs'

const PREPARING: ReadonlySet<LabAction> = new Set(['inspect', 'pick-up', 'wear', 'travel'])
/** Deeds that work with something, so what was made ready for them has served its purpose. */
const WORK: ReadonlySet<LabAction> = new Set(['use', 'measure', 'inspect'])
const SWITCHES: ReadonlySet<LabAction> = new Set(['switch-on', 'switch-off'])
const PUTS: ReadonlySet<LabAction> = new Set(['place', 'connect', 'disconnect', 'pick-up'])

/** The study model that something is a part of. */
const modelOf = (world: World, id: string): string | undefined =>
  world.things.some((thing) => thing.id === id && thing.equipment === 'study-model-part')
    ? world.things
        .filter((thing) => thing.equipment === 'study-model' && id.startsWith(`${thing.id}-`))
        .sort((a, b) => b.id.length - a.id.length)[0]?.id
    : undefined

export interface TaskOptions {
  procedure: Procedure
  /** Steps that were dangerous in an earlier try. They earn nothing in this one either. */
  unsafe?: readonly string[]
  /** The hazard that cost each of these steps, by the id of the step. */
  stoppedBy?: Readonly<Record<string, string>>
  /** Critical hazards that stopped the learner in an earlier try. */
  dangers?: readonly string[]
  /** The learner did something that counts, or a hazard stopped or let go of the work. */
  onChange?: () => void
}

/**
 * Watches a practical task in an assessment. Unlike a lab, it does not tell whether a step is right, and it never
 * says what comes next. The learner can correct their work until they go on, as with every other answer: the last
 * try of a step counts. Only a danger stops the work, and the step that was dangerous earns nothing.
 */
export class TaskSession {
  readonly #hazards: Procedure['hazards']
  readonly #onChange: () => void
  readonly #stages: Procedure['stages']
  readonly #steps: readonly Step[]
  readonly #checks: StepChecks
  readonly #proofs = new Proofs()
  readonly #presses = new Presses()
  /** Settings of a machine that were right while it did its work, such as the clamps of a mill during the cut. */
  readonly #served = new Set<string>()
  /** Steps that were right but for something else, and which of their `given` that was. */
  readonly #missing = new Map<string, number>()
  /** When a try of a step showed something wrong. */
  readonly #failed = new Map<string, number>()
  /** What each thing was on before its last deed. Taking one thing puts another back first, which is a deed too. */
  readonly #from = new Map<string, string | undefined>()
  readonly #world: World
  readonly #passed = new Set<string>()
  /** For a row with several answers, the step that a wrong last look took away. */
  readonly #taken = new Map<string, string>()
  /** When the deed of a step was last done, right or not, and when a measurement counted. */
  readonly #tried = new Map<string, number>()
  readonly #credited = new Map<string, number>()
  #deeds = 0
  /** The parts of each study model that were looked at, the last one at the end. */
  readonly #looks = new Map<string, string[]>()
  #lookedAt: string | undefined
  readonly #unsafe: Set<string>
  readonly #dangers: Set<string>
  readonly #stoppedBy: Map<string, string>
  /** Steps that were right at some time. */
  readonly #wasRight = new Set<string>()
  /** A setting counts when the learner goes on, so that sliding through the right value does not. */
  #setting: { steps: Step[]; unit: string; property?: string } | undefined
  readonly #beyond = new Set<string>()
  #alarm: Hazard | undefined
  #warning: string | undefined
  #warningCosts = false
  #touched = false
  readonly #detach: () => void

  constructor(
    world: World,
    { procedure, unsafe = [], stoppedBy = {}, dangers = [], onChange = () => {} }: TaskOptions,
  ) {
    this.#world = world
    world.startTest()
    this.#hazards = procedure.hazards
    this.#onChange = onChange
    this.#stages = procedure.stages
    this.#steps = procedure.stages.flatMap(({ steps }) => steps)
    this.#checks = new StepChecks(world, this.#steps, procedure.materials, this.#proofs.lapsed)
    this.#unsafe = new Set(unsafe)
    this.#dangers = new Set(dangers)
    this.#stoppedBy = new Map(Object.entries(stoppedBy))
    for (const hazard of this.#hazards) if (this.#checks.isBeyond(hazard)) this.#beyond.add(hazard.id)
    // Nobody has to touch what is right already.
    for (const step of this.#steps) if (this.#isRightFromTheStart(step)) this.#passed.add(step.id)
    const removeGuard = world.addGuard(this.#guard)
    const unsubscribe = world.subscribe((outcome) => outcome && this.#follow(outcome))
    this.#detach = () => {
      removeGuard()
      unsubscribe()
    }
  }

  /** The hazard that stopped the work. Nothing can be done until `goOn` is called. */
  get alarm(): Hazard | undefined {
    return this.#alarm
  }

  /** What the room said when the learner went against one of its own safety rules. */
  get warning(): string | undefined {
    return this.#warning
  }

  /** The warning cost the learner a step. */
  get warningCosts(): boolean {
    return this.#warningCosts
  }

  /** The learner has worked on it. Until then the task is blank. */
  get touched(): boolean {
    return this.#touched
  }

  /**
   * The parts that count as the answer, by name, once the learner has looked at a study model that the task asks
   * about. `count` is how many the task asks for.
   */
  get looked(): { names: string[]; count: number } | undefined {
    const model = this.#lookedAt
    if (!model) return undefined
    const names = this.#answerIn(model).map((id) => this.#world.thing(id).name)
    return { names, count: this.#looksAt(model).length }
  }

  /** Ids of the steps that are right now, in the order of the task. */
  get passed(): string[] {
    const passed = new Set(this.#passed)
    this.#settle(passed)
    for (const step of this.#steps)
      if (this.#checks.stays(step) && !this.#checks.isAsLeft(step)) passed.delete(step.id)
    // Each thing that lies where it does not belong costs a step there, or putting everything on it would do.
    for (const surface of this.#checks.strays()) {
      const cost = this.#checks.stepsOn(surface).findLast((step) => passed.has(step.id))
      if (cost) passed.delete(cost.id)
    }
    return this.#steps.map(({ id }) => id).filter((id) => passed.has(id) && !this.#unsafe.has(id))
  }

  /**
   * For steps that would be right but for something that had to be true first: the place of it in their `given`. Its
   * feedback tells more than that of the step.
   */
  get missing(): Record<string, number> {
    const passed = new Set(this.passed)
    return Object.fromEntries(
      [...this.#missing].filter(([id, place]) => {
        const step = this.#steps.find((one) => one.id === id)!
        // What has been put right since says nothing any more.
        return !passed.has(id) && this.#checks.missing({ ...step, given: [step.given![place]!] })
      }),
    )
  }

  /** Ids of the steps that were dangerous. */
  get unsafe(): string[] {
    return [...this.#unsafe]
  }

  /** For the steps that a hazard of the task cost, its id. The room has rules of its own, which are not here. */
  get stoppedBy(): Record<string, string> {
    return Object.fromEntries(this.#stoppedBy)
  }

  /** Ids of the steps that have to stay as they were left, were right, and are not so any more. */
  get undone(): string[] {
    return this.#steps
      .filter(
        (step) =>
          step.stays &&
          this.#wasRight.has(step.id) &&
          !this.#unsafe.has(step.id) &&
          !this.#checks.isAsLeft(step),
      )
      .map(({ id }) => id)
  }

  /** Ids of the critical hazards that stopped the learner. They decide that the assessment is not passed. */
  get dangers(): string[] {
    return [...this.#dangers]
  }

  goOn(): void {
    this.#alarm = undefined
    this.#onChange()
  }

  leave(): void {
    this.#detach()
  }

  readonly #guard: Guard = (deed) => {
    if (this.#alarm) return 'Read why the work stopped first.'
    const place = this.#world.placeOf(deed.target)
    this.#from.set(deed.target, place.at === 'on' ? place.id : undefined)
    const wasDone = (id: string) => this.#passed.has(id) && !this.#proofs.lapsed.has(id)
    const found = this.#hazards.filter((candidate) => this.#checks.isUnsafe(candidate, deed, wasDone))
    // One deed can be dangerous in several ways. The learner reads about one, and none that is critical is missed.
    const [hazard] = [...found.filter(({ critical }) => critical), ...found]
    if (!hazard) return null
    for (const one of new Set([hazard, ...found.filter(({ critical }) => critical), found[0]!]))
      this.#stop(
        one,
        one.rule.type === 'require-before' ? [one.rule.before] : this.#matching(deed).map(({ id }) => id),
      )
    this.#onChange()
    return { message: `Stop. ${hazard.name}. ${speakable(hazard.teaching)}`, unsafe: true }
  }

  #matching(deed: Deed): Step[] {
    return this.#steps.filter((step) => this.#checks.matches(step, deed))
  }

  /**
   * A task can ask for the same measurement again after more work, such as a test at the end. That one only counts
   * once the learner did something else that the task asks for, or measuring twice in a row would pass both.
   */
  #hasItsTurn(step: Step, same: readonly Step[]): boolean {
    const at = this.#steps.indexOf(step)
    // Taking a lock off comes after putting it on, which starts with picking it up as well.
    if (step.action === 'pick-up')
      return this.#steps
        .slice(0, at)
        .every(
          ({ id, action, target }) =>
            target !== step.target ||
            !['place', 'connect'].includes(action) ||
            this.#tried.has(id) ||
            this.#unsafe.has(id),
        )
    if (step.action !== 'measure') return true
    const credited = same
      .filter(({ id }) => this.#credited.has(id))
      .sort((a, b) => this.#credited.get(a.id)! - this.#credited.get(b.id)!)
      .at(-1)
    if (!credited) return true
    const stage = this.#stages.find(({ steps }) => steps.includes(step))!
    if (!stage.ordered && stage.steps.includes(credited)) return true
    const [from, to] = [this.#steps.indexOf(credited), at].sort((a, b) => a - b)
    const between = this.#steps.slice(from! + 1, to).filter((other) => !same.includes(other))
    // Two in a row can be read from the same state, such as two values of one outlet.
    if (!between.length) return true
    // Where the task has work in between, going back and forth between two measurements is none.
    const isWork = ({ action }: Step) => action !== 'measure'
    const needsWork = between.some(isWork)
    const since = this.#credited.get(credited.id)!
    return this.#steps.some(
      (other) =>
        !same.includes(other) && (!needsWork || isWork(other)) && (this.#tried.get(other.id) ?? 0) > since,
    )
  }

  #stop(hazard: Hazard, steps: string[]) {
    this.#touched = true
    this.#alarm ??= hazard
    if (hazard.critical) this.#dangers.add(hazard.id)
    this.#warning = undefined
    // Something dangerous that is no part of a step costs the one the learner was at. A critical step decides
    // about the whole assessment, so it only pays for a danger of its own.
    const at = this.#steps.find(
      ({ id, critical }) => !critical && !this.#passed.has(id) && !this.#unsafe.has(id),
    )
    for (const id of steps.length ? steps : at ? [at.id] : []) {
      // A critical one decides about the assessment, so it is the one to read about.
      const before = this.#hazards.find((one) => one.id === this.#stoppedBy.get(id))
      if (!this.#unsafe.has(id) || (hazard.critical && !before?.critical))
        this.#stoppedBy.set(id, hazard.id)
      this.#unsafe.add(id)
    }
  }

  /** The step that a deed against a safety rule of the room costs, if it belongs to one. */
  #costOf(deed: Deed): Step | undefined {
    const [step] = this.#matching(deed)
    if (step || deed.action !== 'disconnect') return step
    // Taking a part out is judged with putting it in.
    const part = this.#checks.material(deed.target)
    return this.#steps.find(({ action, target }) => action === 'connect' && target === part)
  }

  #follow(outcome: Outcome) {
    const { deed, done, message, unsafe, readings } = outcome
    const matching = this.#matching(deed)
    if (!done) {
      // The room has safety rules of its own. The one who only reaches for a tool has done nothing yet.
      if (unsafe && !this.#alarm && deed.action !== 'pick-up') {
        const step = this.#costOf(deed)
        if (step) this.#unsafe.add(step.id)
        this.#warningCosts = step !== undefined
        this.#warning = message
        this.#touched = true
        this.#onChange()
      }
      return
    }
    this.#warning = undefined
    this.#proofs.follow(this.#checks, this.#steps, deed, this.#from.get(deed.target), readings)
    // No step asks for the lever of a drill press, but it works all the same while the drill press runs.
    if (this.#runs(deed)) this.#serve(deed.target)
    const { unit, property } = this.#setting ?? {}
    if (deed.action !== 'set' || deed.target !== unit || deed.property !== property) {
      this.#settle(this.#passed)
      this.#setting = undefined
    }
    const left = this.#steps.filter(({ id }) => !this.#passed.has(id))
    const press = this.#presses.follow(this.#world, this.#checks, left, outcome)
    if (press) this.#serve(deed.target, press)
    // Someone who sets the work before a failed step anew is going to try that step again.
    const placed = matching.map((step) => this.#steps.indexOf(step))
    if (matching.some(isSetting))
      for (const id of this.#failed.keys())
        if (placed.every((at) => at < this.#steps.findIndex((step) => step.id === id)))
          this.#failed.delete(id)
    const settings = matching.filter(isSetting)
    const others = matching.filter((step) => !isSetting(step))
    if (settings.length) this.#setting = { steps: settings, unit: deed.target, property: deed.property }
    if (others.length) {
      const passes = (step: Step) => this.#checks.passes(step, readings, deed.target)
      const open = others.filter((step) => !this.#passed.has(step.id) && this.#hasItsTurn(step, others))
      const right = open.find(passes)
      for (const step of open) {
        const missing = this.#checks.missing(step, deed.target)
        // Without a check of its own, any look at the thing would seem to be this step.
        const isRight = this.#checks.passes({ ...step, given: [] }, readings, deed.target)
        if (!isRight && !right) this.#failed.set(step.id, this.#deeds)
        const isNear = missing && step.check.type !== 'done' && isRight && !this.#isBehind(step)
        if (isNear) this.#missing.set(step.id, step.given!.indexOf(missing))
        else this.#missing.delete(step.id)
      }
      if (right) {
        this.#passed.add(right.id)
        this.#credited.set(right.id, this.#deeds + 1)
      }
      // Doing it once more replaces the last try. Measuring something else as well undoes nothing.
      else if (!open.length && deed.action !== 'measure' && !passes(others.at(-1)!)) {
        const last = others.at(-1)!.id
        const isOneOfSeveral = deed.action === 'inspect' && others.length > 1 && this.#isRow(deed.target)
        if (!isOneOfSeveral) this.#passed.delete(last)
        else if (!others.some(passes) && !this.#isEmpty(deed.target)) {
          this.#passed.delete(last)
          this.#taken.set(deed.target, last)
        }
      }
      // The wrong word was about an earlier answer, and it is put right.
      const taken = this.#taken.get(deed.target)
      if (
        taken &&
        deed.action === 'inspect' &&
        others.some((step) => this.#passed.has(step.id) && passes(step))
      ) {
        this.#passed.add(taken)
        this.#taken.delete(deed.target)
      }
    }
    if (deed.action === 'inspect') this.#look(deed.target)
    this.#deeds++
    for (const { id } of matching) this.#tried.set(id, this.#deeds)
    for (const step of this.#steps)
      if (this.#passed.has(step.id) && this.#cameAtItsTurn(step)) this.#wasRight.add(step.id)
    this.#lookAgain()
    // Looking around the room and getting ready is not an answer yet. A part of a study model is, see #look.
    if (matching.length || (!PREPARING.has(deed.action) && !(deed.action === 'place' && !deed.to)))
      this.#touched = true
    // The learner reads about one of them, so a critical one comes first.
    for (const hazard of [...this.#hazards].sort((a, b) => +!!b.critical - +!!a.critical)) {
      if (!this.#checks.isBeyond(hazard)) this.#beyond.delete(hazard.id)
      else if (!this.#beyond.has(hazard.id)) {
        this.#beyond.add(hazard.id)
        this.#stop(hazard, [])
      }
    }
    this.#onChange()
  }

  /**
   * A row is cleared for each answer, so what lies there is one answer of several. A machine or a map is one piece of
   * work, and its last state counts.
   */
  #isRow(unit: string): boolean {
    return this.#world.thing(unit).equipment === 'row'
  }

  #isEmpty(row: string): boolean {
    return this.#world.value(row, 'pieces') === 0
  }

  /**
   * A last look or test proves something about the work before it. One that came earlier, such as a look at closed
   * bottles before anything was done, was never what the step asks for.
   */
  #cameAtItsTurn(step: Step): boolean {
    if (!step.until) return true
    return (
      this.#checks.isAsLeft(step) &&
      this.#steps
        .slice(0, this.#steps.indexOf(step))
        .every(({ id }) => this.#tried.has(id) || this.#passed.has(id) || this.#unsafe.has(id))
    )
  }

  /**
   * The learner tried this step, it was wrong, and they went on with the work after it. What they measure now is for a
   * later step, such as the last test of a board, and says nothing about this one.
   */
  #isBehind(step: Step): boolean {
    const failed = this.#failed.get(step.id)
    return (
      failed !== undefined &&
      this.#steps
        .slice(this.#steps.indexOf(step) + 1)
        .some(
          ({ id, action }) =>
            action !== 'measure' && action !== 'inspect' && (this.#tried.get(id) ?? 0) > failed,
        )
    )
  }

  /** The parts of a model that the task asks for. */
  #looksAt(model: string): string[] {
    const targets = this.#steps
      .filter(({ action, target }) => action === 'inspect' && modelOf(this.#world, target) === model)
      .map(({ target }) => target)
    return [...new Set(targets)]
  }

  /** Looking at every part is no answer. Those that the learner looked at last are, as many as the task asks for. */
  #answerIn(model: string): string[] {
    return (this.#looks.get(model) ?? []).slice(-this.#looksAt(model).length)
  }

  #look(part: string) {
    const model = modelOf(this.#world, part)
    if (!model || !this.#looksAt(model).length) return
    this.#lookedAt = model
    this.#looks.set(model, [...(this.#looks.get(model) ?? []).filter((id) => id !== part), part])
    this.#touched = true
    const answer = this.#answerIn(model)
    for (const { id, action, target, also = [] } of this.#steps)
      if (
        action === 'inspect' &&
        modelOf(this.#world, target) === model &&
        ![target, ...also].some((one) => answer.includes(one))
      )
        this.#passed.delete(id)
  }

  /** The learner goes on from a setting, which says that it is right. */
  #settle(passed: Set<string>) {
    if (!this.#setting) return
    const { steps, unit } = this.#setting
    const right = steps.filter((step) => this.#checks.passes(step, [], unit))
    const next = right.find(({ id }) => !passed.has(id))
    const pressed = steps.filter((step) => this.#presses.has(step))
    for (const { id } of pressed) passed.add(id)
    if (next) passed.add(next.id)
    // A control that is set several times in a task cannot be right for all of them at the end.
    else if (!right.length && !pressed.length && steps.length === 1 && !this.#isUsed(steps[0]!))
      passed.delete(steps[0]!.id)
  }

  /** A press on a machine that is switched on. */
  #runs(deed: Deed): boolean {
    if (!isPress(this.#world, deed)) return false
    const { controls = [] } = this.#world.thing(deed.target)
    return controls.some(
      ({ type, property }) => type === 'switch' && this.#world.value(deed.target, property) === true,
    )
  }

  /** A machine did its work. The settings that were right for it have served, and the last work counts. */
  #serve(unit: string, press?: Step) {
    const before = press ? this.#steps.slice(0, this.#steps.indexOf(press)) : this.#steps
    for (const step of before) {
      if (!isSetting(step) || step.target !== this.#checks.material(unit)) continue
      if (this.#checks.passes(step, [], unit)) this.#served.add(step.id)
      // It was changed for this work, so what was right before is not the last try.
      else if (this.#served.delete(step.id) && !this.#isUsed(step) && !this.#isSetAgain(step))
        this.#passed.delete(step.id)
    }
  }

  /** Another step sets the same control, so it cannot be right for both at the end. */
  #isSetAgain(step: Step): boolean {
    const propertyOf = ({ check }: Step) => (check.type === 'done' ? undefined : check.property)
    return this.#steps.some(
      (other) =>
        other !== step &&
        isSetting(other) &&
        other.target === step.target &&
        propertyOf(other) === propertyOf(step),
    )
  }

  /** It has served for what comes after it, such as a vise for the cut or a voltage for a measurement. */
  #isUsed(step: Step): boolean {
    return (
      this.#served.has(step.id) ||
      this.#steps
        .slice(this.#steps.indexOf(step) + 1)
        .some(({ id, action }) => WORK.has(action) && this.#passed.has(id))
    )
  }

  /** Something put in place or switched on can be undone, and taking one too many away puts a step right. */
  #lookAgain() {
    for (const step of this.#steps) {
      // What is marked at the end is the answer, and marking every card is none.
      if (this.#checks.isErasable(step)) {
        if (this.#checks.holds(step) && !this.#checks.hasStrayMark(step)) this.#passed.add(step.id)
        else this.#passed.delete(step.id)
        continue
      }
      const isPut = (step.action === 'place' || step.action === 'connect') && !!step.to
      if (!isPut && !SWITCHES.has(step.action) && step.action !== 'wear') continue
      if (this.#checks.holds(step)) {
        if (step.action === 'place' && isPut) this.#passed.add(step.id)
        continue
      }
      const others = this.#steps.filter((other) => other !== step)
      const goesOn =
        // The task itself moves or switches it again.
        others.some(
          ({ action, target, to, check }) =>
            (target === step.target &&
              ((isPut && PUTS.has(action)) || (SWITCHES.has(step.action) && SWITCHES.has(action)))) ||
            (isPut && to === step.to && (check.type !== 'done' || step.check.type !== 'done')),
        ) || this.#isUsed(step)
      if (!goesOn) this.#passed.delete(step.id)
    }
  }

  #isRightFromTheStart(step: Step): boolean {
    const others = this.#steps.filter(({ id, target }) => id !== step.id && target === step.target)
    if (isSetting(step)) return !others.some(isSetting) && this.#checks.passes(step)
    return (
      SWITCHES.has(step.action) &&
      !others.some(({ action }) => SWITCHES.has(action)) &&
      this.#checks.holds(step)
    )
  }
}
