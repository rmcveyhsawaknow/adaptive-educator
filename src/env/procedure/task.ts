import { speakable } from '../../app/text/speakable'
import type { LabAction } from '../../schema/content'
import type { Deed, Guard, Outcome, World } from '../interaction/world'
import { isSetting, StepChecks, type Hazard, type Procedure, type Step } from './checks'

const PREPARING: ReadonlySet<LabAction> = new Set(['inspect', 'pick-up', 'wear', 'travel'])
/** Deeds that work with something, so what was made ready for them has served its purpose. */
const WORK: ReadonlySet<LabAction> = new Set(['use', 'measure', 'inspect'])
const SWITCHES: ReadonlySet<LabAction> = new Set(['switch-on', 'switch-off'])
const PUTS: ReadonlySet<LabAction> = new Set(['place', 'connect', 'disconnect', 'pick-up'])

export interface TaskOptions {
  procedure: Procedure
  /** Steps that were dangerous in an earlier try. They earn nothing in this one either. */
  unsafe?: readonly string[]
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
  readonly #steps: readonly Step[]
  readonly #checks: StepChecks
  readonly #passed = new Set<string>()
  readonly #unsafe: Set<string>
  /** A setting counts when the learner goes on, so that sliding through the right value does not. */
  #setting: { steps: Step[]; unit: string; property?: string } | undefined
  readonly #beyond = new Set<string>()
  #alarm: Hazard | undefined
  #warning: string | undefined
  #warningCosts = false
  #touched = false
  readonly #detach: () => void

  constructor(world: World, { procedure, unsafe = [], onChange = () => {} }: TaskOptions) {
    this.#hazards = procedure.hazards
    this.#onChange = onChange
    this.#steps = procedure.stages.flatMap(({ steps }) => steps)
    this.#checks = new StepChecks(world, this.#steps)
    this.#unsafe = new Set(unsafe)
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

  /** Ids of the steps that are right now, in the order of the task. */
  get passed(): string[] {
    const passed = new Set(this.#passed)
    this.#settle(passed)
    return this.#steps.map(({ id }) => id).filter((id) => passed.has(id) && !this.#unsafe.has(id))
  }

  /** Ids of the steps that were dangerous. */
  get unsafe(): string[] {
    return [...this.#unsafe]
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
    const hazard = this.#hazards.find((candidate) =>
      this.#checks.isUnsafe(candidate, deed, (id) => this.#passed.has(id)),
    )
    if (!hazard) return null
    const { rule } = hazard
    this.#stop(
      hazard,
      rule.type === 'require-before' ? [rule.before] : this.#matching(deed).map(({ id }) => id),
    )
    this.#onChange()
    return { message: `Stop. ${hazard.name}. ${speakable(hazard.teaching)}`, unsafe: true }
  }

  #matching(deed: Deed): Step[] {
    return this.#steps.filter((step) => this.#checks.matches(step, deed))
  }

  #stop(hazard: Hazard, steps: string[]) {
    this.#touched = true
    this.#alarm ??= hazard
    this.#warning = undefined
    // Something dangerous that is no part of a step costs the one the learner was at.
    const at = this.#steps.find(({ id }) => !this.#passed.has(id) && !this.#unsafe.has(id))
    for (const id of steps.length ? steps : at ? [at.id] : []) this.#unsafe.add(id)
  }

  /** The step that a deed against a safety rule of the room costs, if it belongs to one. */
  #costOf(deed: Deed): Step | undefined {
    const [step] = this.#matching(deed)
    if (step || deed.action !== 'disconnect') return step
    // Taking a part out is judged with putting it in.
    const part = this.#checks.material(deed.target)
    return this.#steps.find(({ action, target }) => action === 'connect' && target === part)
  }

  #follow({ deed, done, message, unsafe, readings }: Outcome) {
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
    const { unit, property } = this.#setting ?? {}
    if (deed.action !== 'set' || deed.target !== unit || deed.property !== property) {
      this.#settle(this.#passed)
      this.#setting = undefined
    }
    const settings = matching.filter(isSetting)
    const others = matching.filter((step) => !isSetting(step))
    if (settings.length) this.#setting = { steps: settings, unit: deed.target, property: deed.property }
    if (others.length) {
      const passes = (step: Step) => this.#checks.passes(step, readings, deed.target)
      const open = others.filter(({ id }) => !this.#passed.has(id))
      const right = open.find(passes)
      if (right) this.#passed.add(right.id)
      // Doing it once more replaces the last try. Measuring something else as well undoes nothing.
      else if (!open.length && deed.action !== 'measure' && !passes(others.at(-1)!))
        this.#passed.delete(others.at(-1)!.id)
    }
    this.#lookAgain()
    // Looking around and getting ready is not an answer yet.
    if (matching.length || (!PREPARING.has(deed.action) && !(deed.action === 'place' && !deed.to)))
      this.#touched = true
    for (const hazard of this.#hazards) {
      if (!this.#checks.isBeyond(hazard)) this.#beyond.delete(hazard.id)
      else if (!this.#beyond.has(hazard.id)) {
        this.#beyond.add(hazard.id)
        this.#stop(hazard, [])
      }
    }
    this.#onChange()
  }

  /** The learner goes on from a setting, which says that it is right. */
  #settle(passed: Set<string>) {
    if (!this.#setting) return
    const { steps, unit } = this.#setting
    const right = steps.filter((step) => this.#checks.passes(step, [], unit))
    const next = right.find(({ id }) => !passed.has(id))
    if (next) passed.add(next.id)
    // A control that is set several times in a task cannot be right for all of them at the end.
    else if (!right.length && steps.length === 1 && !this.#isUsed(steps[0]!)) passed.delete(steps[0]!.id)
  }

  /** It has served for what comes after it, such as a vise for the cut or a voltage for a measurement. */
  #isUsed(step: Step): boolean {
    return this.#steps
      .slice(this.#steps.indexOf(step) + 1)
      .some(({ id, action }) => WORK.has(action) && this.#passed.has(id))
  }

  /** Something put in place or switched on can be undone, and taking one too many away puts a step right. */
  #lookAgain() {
    for (const step of this.#steps) {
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
