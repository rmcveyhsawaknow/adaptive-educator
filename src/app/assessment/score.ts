// Deterministic scoring for every item type. No page code, so it can be tested and reused anywhere.
import type { Item } from '../../schema/content.ts'

type TaskItem = Extract<Item, { type: 'task' }>
export type TaskStep = TaskItem['stages'][number]['steps'][number]
export type TaskHazard = TaskItem['hazards'][number]

/** What the learner answered. Plain data, so an unfinished assessment can be saved. */
export type Response =
  | { type: 'choice'; picked: string }
  | { type: 'multi'; picked: string[] }
  | { type: 'hotspot'; picked: string[] }
  | { type: 'numeric'; text: string }
  /** Entry ids, first to last. */
  | { type: 'order'; order: string[] }
  /** For the pair whose left side is the key, the pair whose right side was chosen. */
  | { type: 'match'; pairs: Record<string, string> }
  /**
   * Ids of the steps that passed their check, of those that were dangerous and stay without points, and of the critical
   * hazards that stopped the learner. `missing` names steps that were right but for one of their `given`, by its place,
   * `stoppedBy` the hazard that cost a step, and `undone` the steps that were right until something was changed.
   */
  | {
      type: 'task'
      passed: string[]
      unsafe?: string[]
      dangers?: string[]
      missing?: Record<string, number>
      stoppedBy?: Record<string, string>
      undone?: string[]
    }

/** Reads "0.75", "-2", "1,250", "3/4" and "1 1/2". Undefined when it is not a number. */
export function parseNumber(text: string): number | undefined {
  const clean = text.trim().replace(/[\u2212\u2013]/g, '-')
  const mixed = /^(-?)(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(clean)
  if (mixed) {
    const [, sign, whole = '0', top, bottom] = mixed
    if (Number(bottom) === 0) return undefined
    const value = Number(whole) + Number(top) / Number(bottom)
    return sign ? -value : value
  }
  if (!/^[-+]?(?:\d+|\d{1,3}(?:,\d{3})+)?(?:\.\d*)?$/.test(clean) || !/\d/.test(clean)) return undefined
  return Number(clean.replaceAll(',', ''))
}

/** Right picks minus wrong picks, so picking everything earns nothing. */
function scorePicks(answers: readonly string[], picked: readonly string[]): number {
  const unique = new Set(picked)
  const right = answers.filter((answer) => unique.has(answer)).length
  return Math.max(0, (right - (unique.size - right)) / answers.length)
}

/** Whether a number is the one in the content file, which can be a fraction such as "1/3". */
function isNear(value: number, answer: number | string, tolerance = 0): boolean {
  const wanted = typeof answer === 'number' ? answer : parseNumber(answer)!
  // Allows for the last digit of a decimal such as 0.1 + 0.2.
  return Math.abs(value - wanted) <= tolerance + 1e-9 * Math.max(1, Math.abs(wanted))
}

/** What the author has to say about this very answer. */
export function feedbackFor(item: Item, response: Response | undefined): string | undefined {
  if (item.type === 'choice' && response?.type === 'choice')
    return item.options.find(({ id }) => id === response.picked)?.feedback
  if (item.type !== 'numeric' || response?.type !== 'numeric') return undefined
  const value = parseNumber(response.text)
  return value === undefined || isNear(value, item.answer, item.tolerance)
    ? undefined
    : item.mistakes?.find(({ answer }) => isNear(value, answer))?.feedback
}

/** From 0 to 1, before any hint cost. */
export function scoreItem(item: Item, response: Response | undefined): number {
  if (!response) return 0
  if (response.type !== item.type) throw new Error(`A ${response.type} answer does not fit ${item.id}`)
  switch (item.type) {
    case 'choice':
      return (response as { picked: string }).picked === item.answer ? 1 : 0
    case 'multi':
    case 'hotspot':
      return scorePicks(item.answers, (response as { picked: string[] }).picked)
    case 'numeric': {
      const value = parseNumber((response as { text: string }).text)
      return value !== undefined && isNear(value, item.answer, item.tolerance) ? 1 : 0
    }
    case 'order': {
      const place = new Map((response as { order: string[] }).order.map((id, i) => [id, i]))
      let right = 0
      let pairs = 0
      item.entries.forEach((first, i) =>
        item.entries.slice(i + 1).forEach((second) => {
          pairs++
          if (place.get(first.id)! < place.get(second.id)!) right++
        }),
      )
      // A random order gets half the pairs right, which is worth nothing.
      return Math.max(0, (2 * right) / pairs - 1)
    }
    case 'match': {
      const { pairs } = response as { pairs: Record<string, string> }
      return item.pairs.filter(({ id }) => pairs[id] === id).length / item.pairs.length
    }
    case 'task': {
      const passed = new Set((response as { passed: string[] }).passed)
      const steps = item.stages.flatMap((stage) => stage.steps)
      return steps.filter((step) => passed.has(step.id)).length / steps.length
    }
  }
}

/** The critical steps of a practical task that are not right. Without them the assessment is not passed. */
export function criticalMissed(item: Item, response: Response | undefined): TaskStep[] {
  if (item.type !== 'task') return []
  const passed = response?.type === 'task' ? response.passed : []
  return item.stages.flatMap(({ steps }) =>
    steps.filter(({ id, critical }) => critical && !passed.includes(id)),
  )
}

/** The critical hazards that stopped the learner. With one of these the assessment is not passed. */
export function criticalDangers(item: Item, response: Response | undefined): TaskHazard[] {
  if (item.type !== 'task' || response?.type !== 'task') return []
  return item.hazards.filter(({ id, critical }) => critical && response.dangers?.includes(id))
}

/** The chance of a right answer by guessing (docs/adaptive/model.md, section 1). */
export function guessChance(item: Item): number {
  if (item.type === 'choice') return 1 / item.options.length
  // With one answer, a hotspot is a choice between its regions.
  if (item.type === 'hotspot' && item.answers.length === 1) return 1 / item.regions.length
  return 0
}

export const pointsFor = (item: Item): number => item.points ?? 1

/** Points after the cost of the hints that were opened. */
export function earnedPoints(item: Item, score: number, hints: number): number {
  const cost = (item.hints ?? []).slice(0, hints).reduce((sum, hint) => sum + hint.cost, 0)
  return pointsFor(item) * Math.max(0, score - cost)
}

/** True when there is nothing to score, also when typed text is not a number. */
export function isEmpty(response: Response | undefined): boolean {
  return !response || (response.type === 'numeric' && parseNumber(response.text) === undefined)
}

/** Whether a saved answer still belongs to the item, which may have changed since. */
export function fits(item: Item, response: Response): boolean {
  if (response.type !== item.type) return false
  const known = (list: readonly { id: string }[], ids: readonly string[]) =>
    ids.every((id) => list.some((entry) => entry.id === id))
  switch (item.type) {
    case 'choice':
      return known(item.options, [(response as { picked: string }).picked])
    case 'multi':
      return known(item.options, (response as { picked: string[] }).picked)
    case 'hotspot':
      return known(item.regions, (response as { picked: string[] }).picked)
    case 'numeric':
      return true
    case 'order': {
      const { order } = response as { order: string[] }
      return (
        order.length === item.entries.length &&
        new Set(order).size === order.length &&
        known(item.entries, order)
      )
    }
    case 'match':
      return known(item.pairs, Object.entries((response as { pairs: Record<string, string> }).pairs).flat())
    case 'task':
      return known(
        item.stages.flatMap((stage) => stage.steps),
        (response as { passed: string[] }).passed,
      )
  }
}
