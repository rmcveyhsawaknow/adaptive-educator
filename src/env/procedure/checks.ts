import type { Lab, LabAction } from '../../schema/content'
import type { Deed, Outcome, World } from '../interaction/world'

export type Procedure = Pick<Lab, 'goal' | 'materials' | 'stages' | 'hazards'>
export type Stage = Procedure['stages'][number]
export type Step = Stage['steps'][number]
export type Given = NonNullable<Step['given']>[number]
export type Hazard = Procedure['hazards'][number]

/** Deeds that leave something the way it should stay. */
const LASTING: ReadonlySet<LabAction> = new Set(['wear', 'switch-on', 'switch-off', 'place', 'connect'])

/** A row of cards is one whole, so a later step on it always starts a new one. */
const ROWS: ReadonlySet<string> = new Set(['row', 'timeline', 'gallery-wall'])

/** What is set on these is a drawing or a row, which has to be right as a whole at the end. */
const DRAWN: ReadonlySet<string> = new Set([
  'bar-chart',
  'graph-board',
  'protractor-board',
  'tile-grid',
  'grid-board',
  ...ROWS,
])

/** Deeds that take something from where it lies. */
const MOVES: ReadonlySet<LabAction> = new Set(['pick-up', 'disconnect', 'place', 'connect', 'wear'])

/** A mark was taken off again. No step asks for that. */
export const isUndone = ({ action, value }: Deed) => action === 'mark' && value === false

export const isSetting = ({ action, check }: Step) => action === 'set' && check.type !== 'done'

const meets = (check: Given['check'], value: number | boolean | string | undefined): boolean =>
  check.type === 'range'
    ? typeof value === 'number' && value >= check.min - 1e-9 && value <= check.max + 1e-9
    : typeof value === 'number' && typeof check.value === 'number'
      ? Math.abs(value - check.value) < 1e-6
      : value === check.value

/** Compares what happens in a room with the steps and hazards of a procedure. It remembers nothing. */
export class StepChecks {
  readonly #world: World
  readonly #steps: readonly Step[]
  /** Materials on which nothing else may lie at the end. */
  readonly #only: ReadonlySet<string>
  /** Steps whose proof does not count any more, see `Proofs`. */
  readonly #lapsed: ReadonlySet<string>

  constructor(
    world: World,
    steps: readonly Step[],
    materials: Procedure['materials'] = [],
    lapsed: ReadonlySet<string> = new Set(),
  ) {
    this.#world = world
    this.#steps = steps
    this.#lapsed = lapsed
    this.#only = new Set(materials.flatMap(({ id, only }) => (only ? [id] : [])))
  }

  isUnsafe({ rule }: Hazard, deed: Deed, wasDone: (step: string) => boolean): boolean {
    switch (rule.type) {
      case 'forbid':
        return rule.action === deed.action && rule.target === this.material(deed.target)
      case 'limit':
        return (
          rule.target === this.material(deed.target) &&
          rule.property === deed.property &&
          typeof deed.value === 'number' &&
          deed.value > rule.max &&
          // Turning it down is right, even when it is still too high.
          deed.value > Number(this.#world.value(deed.target, rule.property) ?? -Infinity)
        )
      case 'require-before': {
        const [first, then] = [rule.step, rule.before].map((id) =>
          this.#steps.find((step) => step.id === id),
        )
        if (!first || !then) return false
        // Taking a wire off a board is work on it as much as putting it on.
        const isApart = (first.until || rule.apart) && this.#takesApart(then, deed)
        if (!this.matches(then, deed) && !isApart) return false
        const sets = ({ check }: Step) =>
          check.type !== 'done' && check.property === deed.property && meets(check, deed.value)
        // Closing a switch is not opening it.
        if (rule.exact && !sets(then)) return false
        // A deed that does the first step is the right one, even when a later step asks for the same.
        if (
          !wasDone(first.id) &&
          this.matches(first, deed) &&
          !(rule.exact && isSetting(first) && !sets(first))
        )
          return false
        // The next board gets the same treatment, and what held the last one is out of the way.
        const isNext =
          wasDone(then.id) && this.#steps.some((step) => !wasDone(step.id) && this.matches(step, deed))
        if (isNext && !(rule.apart && isApart) && ['place', 'connect'].includes(first.action)) return false
        // Trying to start a locked machine leaves it off. What the try showed is what counts.
        if (isSetting(first) || this.#showsMore(first)) return !this.passes(first)
        // Gear that was taken off again protects nobody.
        if (LASTING.has(first.action)) return !this.holds(first)
        return !wasDone(first.id)
      }
    }
  }

  /** The deed takes away what the step puts in place. Ask before it is done. */
  #takesApart({ action, target, to }: Step, deed: Deed): boolean {
    if (!['place', 'connect'].includes(action) || !['pick-up', 'disconnect'].includes(deed.action))
      return false
    const place = this.#world.placeOf(deed.target)
    return (
      this.material(deed.target) === target && place.at === 'on' && (!to || this.material(place.id) === to)
    )
  }

  isBeyond({ rule }: Hazard): boolean {
    return (
      rule.type === 'limit' &&
      this.units(rule.target).some((id) => {
        const value = this.#world.value(id, rule.property)
        return typeof value === 'number' && value > rule.max
      })
    )
  }

  matches(step: Step, deed: Deed): boolean {
    const { action, target, with: tool, to, check, also = [] } = step
    return (
      action === deed.action &&
      !isUndone(deed) &&
      [target, ...also].includes(this.material(deed.target)) &&
      (!tool || (deed.with !== undefined && tool === this.material(deed.with))) &&
      (['place', 'connect'].includes(action)
        ? to === (deed.to === undefined ? undefined : this.material(deed.to))
        : true) &&
      // A machine can have several switches or settings.
      (!['set', 'switch-on', 'switch-off'].includes(action) ||
        check.type === 'done' ||
        !this.#hasControl(deed.target, check.property) ||
        check.property === deed.property)
    )
  }

  /** Two things of one kind were compared, but the one to be measured was in the hand. */
  isSwapped({ action, target, with: tool }: Step, deed: Deed): boolean {
    return (
      action === 'measure' &&
      deed.action === 'measure' &&
      deed.with !== undefined &&
      tool === this.material(deed.target) &&
      target === this.material(deed.with) &&
      this.#world.thing(deed.target).equipment === this.#world.thing(deed.with).equipment
    )
  }

  /** The step turns a switch to see something else, such as a press on start that tells if a machine is locked. */
  #showsMore({ action, target, check }: Step): boolean {
    return (
      (action === 'switch-on' || action === 'switch-off') &&
      check.type !== 'done' &&
      !this.units(target).some((id) => this.#hasControl(id, check.property))
    )
  }

  #hasControl(id: string, property: string): boolean {
    return this.#world.thing(id).controls?.some((control) => control.property === property) ?? false
  }

  /** The material a thing is one of. Stations and things of the room stand for themselves. */
  material(id: string): string {
    return this.#world.things.find((thing) => thing.id === id)?.material ?? id
  }

  /** The things that a material was set out as. */
  units(material: string): string[] {
    return this.#world.things.filter(({ id }) => this.material(id) === material).map(({ id }) => id)
  }

  /** The switch that the step is about is on. */
  isOn({ target, check }: Step): boolean {
    return this.units(target).some((id) => {
      const switches = this.#world.thing(id).controls?.filter(({ type }) => type === 'switch') ?? []
      // A machine can have several switches, and the check can name one.
      const named = switches.filter(({ property }) => check.type !== 'done' && check.property === property)
      return (named.length ? named : switches).some(
        ({ property }) => this.#world.value(id, property) === true,
      )
    })
  }

  /** What the step leads to is the case now. */
  holds(step: Step): boolean {
    const world = this.#world
    const { action, target, to } = step
    const units = this.units(target)
    const some = (test: (id: string) => boolean) => units.some(test)
    const state = () => {
      switch (action) {
        case 'wear':
          return some((id) => world.placeOf(id).at === 'worn')
        case 'pick-up':
          return some((id) => world.placeOf(id).at === 'hand')
        case 'switch-on':
          return this.isOn(step)
        case 'switch-off':
          return units.length > 0 && !this.isOn(step)
        case 'disconnect':
          return units.length > 0 && !some((id) => world.placeOf(id).at === 'on')
        case 'place':
        case 'connect':
          return to
            ? this.placed(step) > 0
            : units.length > 0 && units.every((id) => world.placeOf(id).at === 'home')
        case 'mark':
          return this.isErasable(step) && some((id) => this.#isMarked(id, step.with))
        default:
          return false
      }
    }
    return state() && this.passes(step)
  }

  /** Another thing of the same kind as the target, or the target itself. */
  isAlike({ target }: Step, id: string): boolean {
    const { equipment } = this.#world.thing(id)
    return this.units(target).some((unit) => this.#world.thing(unit).equipment === equipment)
  }

  /** The same work on something of the same kind, which can be the wrong one. */
  isAttempt(step: Step, deed: Deed): boolean {
    return (
      step.action === deed.action &&
      !isUndone(deed) &&
      (deed.to === undefined ? !step.to : step.to === this.material(deed.to)) &&
      this.isAlike(step, deed.target)
    )
  }

  /** The step marks something from which the mark can be taken off again. */
  isErasable({ action, target }: Step): boolean {
    return (
      action === 'mark' &&
      this.units(target).some((id) => this.#world.thing(id).accepts?.some(({ undoes }) => undoes))
    )
  }

  #isMarked(id: string, tool?: string): boolean {
    const by = this.#world.value(id, 'marked-with')
    return typeof by === 'string' && by !== 'none' && (!tool || this.material(by) === tool)
  }

  /** Whether something of the same kind has this mark, although no step asks for it. */
  hasStrayMark(step: Step): boolean {
    const wanted = this.#steps.filter(
      ({ action, with: tool }) => action === 'mark' && (!tool || tool === step.with),
    )
    return this.#world.things.some(
      ({ id }) =>
        this.isAlike(step, id) &&
        this.#isMarked(id, step.with) &&
        !wanted.some(({ target }) => target === this.material(id)),
    )
  }

  /** The steps that put something on this. */
  stepsOn(surface: string): Step[] {
    return this.#steps.filter(({ action, to }) => to === surface && ['place', 'connect'].includes(action))
  }

  /** A later step moves it on, so where it lay before says nothing about the end. */
  #isMovedOn(step: Step): boolean {
    return this.#steps
      .slice(this.#steps.indexOf(step) + 1)
      .some(({ action, target, to }) => target === step.target && MOVES.has(action) && to !== step.to)
  }

  /** What this lies on, when only the right things may lie there and this is none of them. */
  strayOn(id: string): string | undefined {
    const place = this.#world.placeOf(id)
    if (place.at !== 'on' || this.#world.isHidden(id)) return undefined
    const surface = this.material(place.id)
    const belongs = this.stepsOn(surface).some(
      (step) =>
        step.target === this.material(id) && (this.units(step.target).length > 1 || !this.#isMovedOn(step)),
    )
    return this.#only.has(surface) && !belongs ? surface : undefined
  }

  /** What things lie on where they do not belong, once for each of them. */
  strays(): string[] {
    return this.#world.things.flatMap(({ id }) => this.strayOn(id) ?? [])
  }

  /** The result of the step has to be so at the end, too. A drawing says so by itself. */
  stays(step: Step): boolean {
    return step.stays ?? this.#staysDrawn(step)
  }

  /** The step sets something on a drawing or a row, such as a bar of a chart or the order of cards. */
  isDrawn(step: Step): boolean {
    const [unit] = this.units(step.target)
    return isSetting(step) && unit !== undefined && DRAWN.has(this.#world.thing(unit).equipment ?? '')
  }

  #staysDrawn(step: Step): boolean {
    const [unit] = this.units(step.target)
    if (unit === undefined || !this.isDrawn(step)) return false
    const propertyOf = ({ check }: Step) => (check.type === 'done' ? '' : check.property)
    // The area of a shape, for example, changes with each of its corners.
    const isWorkedOut = (one: Step) => !this.#hasControl(unit, propertyOf(one))
    return !this.#steps
      .slice(this.#steps.indexOf(step) + 1)
      .some(
        (later) =>
          later.target === step.target &&
          later.action === 'set' &&
          (ROWS.has(this.#world.thing(unit).equipment!) ||
            propertyOf(later) === propertyOf(step) ||
            isWorkedOut(later) !== isWorkedOut(step)),
      )
  }

  /** What a step put in place is there now. Other things may have changed what its check looks at. */
  isBack(step: Step): boolean {
    const { check } = step
    if (this.stays(step)) return this.isAsLeft(step)
    return check.type !== 'done' && check.property === 'placed' ? this.holds(step) : this.placed(step) > 0
  }

  /** All that the step asked for is so now. */
  isAsLeft(step: Step): boolean {
    if (step.until) return !this.#lapsed.has(step.id)
    return step.action === 'set' ? this.passes(step) : this.holds(step)
  }

  /** More pieces lie there than the step allows. */
  hasTooMany(step: Step): boolean {
    const { check } = step
    if (check.type === 'done' || check.property !== 'placed') return false
    return this.placed(step) > (check.type === 'range' ? check.max : Number(check.value))
  }

  /** Steps whose result has to be there at the end and is not: something is gone, or too much. */
  undone(): Step[] {
    const gone = this.#goneFromSurfaces()
    return this.#steps.filter((step) => (this.stays(step) ? !this.isAsLeft(step) : gone.includes(step)))
  }

  /** The same for the steps that put something where only the right things may lie. */
  #goneFromSurfaces(): Step[] {
    return [...this.#only].flatMap((surface) => {
      const units = this.units(surface)
      const space = units.reduce((sum, id) => sum + (this.#world.thing(id).holds?.capacity ?? 1), 0)
      const lying = this.#world.things.filter(({ id }) => {
        const place = this.#world.placeOf(id)
        return place.at === 'on' && units.includes(place.id)
      }).length
      const steps = this.stepsOn(surface)
      return steps.filter((step, i) => {
        // More of the same on the same thing, such as counters on a tray, is looked at once.
        if (this.#isMovedOn(step) || steps.slice(i + 1).some(({ target }) => target === step.target))
          return false
        // One thing after the other can lie on a balance, and never both.
        return !this.isBack(step) && (lying < space || this.placed(step) > 0)
      })
    })
  }

  /** How many of the material are on what the step names, or on anything. */
  placed({ target, to }: Step): number {
    const world = this.#world
    return this.units(target).filter((id) => {
      const place = world.placeOf(id)
      return place.at === 'on' && (!to || this.material(place.id) === to)
    }).length
  }

  /** `readings` are what an instrument just showed. `unit` is the piece that was worked on. */
  passes(step: Step, readings: Outcome['readings'] = [], unit?: string): boolean {
    const { check } = step
    if (this.missing(step, unit)) return false
    if (check.type === 'done') return true
    const reading = readings.findLast(({ property }) => property === check.property)
    if (step.action === 'measure' && !reading) return false
    const values = reading ? [reading.value] : this.#valuesFor(step, unit)
    return values.some((value) => meets(check, value))
  }

  /** The first thing that has to be true for the step to count, and is not. `unit` is the piece that was worked on. */
  missing({ given = [] }: Step, unit?: string): Given | undefined {
    const pieces = (target: string) =>
      unit !== undefined && this.material(unit) === target ? [unit] : this.units(target)
    return given.find(
      ({ target, check }) =>
        !pieces(target).some((id) => meets(check, this.#world.value(id, check.property))),
    )
  }

  /** Everything the check of a step looks at now, to see if it changes. */
  reading(step: Step): string {
    return JSON.stringify(this.#valuesFor(step))
  }

  valueFor(step: Step, unit?: string) {
    return this.#valuesFor(step, unit)[0]
  }

  /** What the check of a step looks at now: the target, or else what it is on or was done with. */
  #valuesFor(step: Step, unit?: string): (number | boolean | string)[] {
    const { check, target, to, with: tool } = step
    if (check.type === 'done') return []
    if (check.property === 'placed') return [this.placed(step)]
    const read = (ids: string[]) => ids.flatMap((id) => this.#world.value(id, check.property) ?? [])
    // Laying one thing on another changes the lower one, such as how much of it is covered.
    if (step.action === 'place' && to) {
      const below = read(this.units(to))
      if (below.length) return below
    }
    const own = unit !== undefined && this.material(unit) === target ? read([unit]) : []
    if (own.length) return own
    for (const material of [target, to, tool]) {
      const found = material ? read(this.units(material)) : []
      if (found.length) return found
    }
    return []
  }
}
