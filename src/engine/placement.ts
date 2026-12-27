// Finds a learner's starting level in one subject. See docs/adaptive/model.md, section 3.
// The assessment runtime asks which item comes next. The engine sees the saved answers and does the rest.
import type { Item } from '../schema/content.ts'
import { logistic, weigh } from './evidence.ts'
import type { LearningEvent } from './events.ts'
import { countedScore, Mastery, MASTERY, type ScoredTry } from './mastery.ts'
import type {
  EngineState,
  PlacementAnswer,
  PlacementRecord,
  PlacementResult,
  PlacementRun,
} from './records.ts'
import { GRADE_LEVEL } from './scale.ts'
import { partsOf, type SkillGraph, type SkillNode } from './skill-graph.ts'

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const PLACEMENT = {
  startUncertainty: 1.5,
  /** With no grade to start from: the middle of the scale, wide enough for all of it. */
  unknownStart: -0.6,
  unknownUncertainty: 2.5,
  /** A retake must be able to move the estimate, however sure the last one was. */
  retakeUncertainty: 1,
  gridReach: 6,
  gridStep: 0.1,
  /** An item is a candidate when it tells at least this share of what the best one would. */
  usefulShare: 0.5,
  /** How far one domain is expected to sit from the level of its subject. Part of MASTERY.skillSpread. */
  domainSpread: 0.35,
  maxSeconds: 600,
  /** Kindergarten to grade 2 are offered a break this often. */
  breakEvery: 5,
  breakUpToGrade: 2,
} as const

/** The `delivery` of every placement assessment. */
export const PLACEMENT_DELIVERY = {
  mode: 'adaptive',
  minItems: 8,
  maxItems: 15,
  standardError: 0.6,
} as const

const DAY = 86_400_000

export interface Start {
  ability: number
  uncertainty: number
}

/** Where a placement begins: the learner's grade, or for a retake, what is known today. */
export function placementStart(
  graph: SkillGraph,
  mastery: Mastery,
  { records }: EngineState,
  subject: string,
  time: number,
): Start {
  const { startUncertainty, unknownStart, unknownUncertainty, retakeUncertainty } = PLACEMENT
  const skills = skillsOf(graph, subject)
  const last = records.placement?.results[subject]
  const practiced = skills.some(({ id }) => mastery.get(id).attempts > 0)
  if (skills.length && (last || practiced)) {
    const ability = skills.reduce((sum, { id }) => sum + mastery.get(id).ability, 0) / skills.length
    if (!last) return { ability, uncertainty: startUncertainty }
    const days = Math.max(0, time - last.time) / DAY
    const aged = Math.sqrt(last.uncertainty ** 2 + MASTERY.forgetVariancePerDay * days)
    return { ability, uncertainty: Math.min(startUncertainty, Math.max(retakeUncertainty, aged)) }
  }
  const grade = records.start?.grade
  return grade === undefined
    ? { ability: unknownStart, uncertainty: unknownUncertainty }
    : { ability: GRADE_LEVEL[grade]!, uncertainty: startUncertainty }
}

const skillsOf = (graph: SkillGraph, subject: string): SkillNode[] =>
  graph.skills.filter(({ id }) => partsOf(id).subject === subject)

/** The exact Bayesian update on a grid of possible abilities. */
export function estimateAbility(start: Start, answers: readonly PlacementAnswer[]): Start {
  const { gridReach, gridStep } = PLACEMENT
  const steps = Math.round((2 * gridReach) / gridStep)
  let total = 0
  let sum = 0
  let squares = 0
  for (let i = 0; i <= steps; i++) {
    // Distance from the start.
    const x = -gridReach + i * gridStep
    let weight = Math.exp(-((x / start.uncertainty) ** 2) / 2)
    for (const { difficulty, guess, score } of answers) {
      const chance = guess + (1 - guess) * logistic(start.ability + x - difficulty)
      weight *= chance ** score * (1 - chance) ** (1 - score)
    }
    total += weight
    sum += weight * x
    squares += weight * x * x
  }
  const mean = sum / total
  return { ability: start.ability + mean, uncertainty: Math.sqrt(squares / total - mean ** 2) }
}

/** How each domain compares with the subject. With few answers it stays close to the subject. */
export function estimateDomains(
  subject: Start,
  answers: readonly PlacementAnswer[],
): Record<string, Start> {
  const { domainSpread } = PLACEMENT
  const sums: Record<string, { pull: number; information: number }> = {}
  for (const { domain, difficulty, guess, score } of answers) {
    const sum = (sums[domain] ??= { pull: 0, information: 0 })
    const { pull, information } = weigh(subject.ability, difficulty, guess, score)
    sum.pull += pull
    sum.information += information
  }
  return Object.fromEntries(
    Object.entries(sums).map(([domain, { pull, information }]) => {
      const variance = 1 / (1 / domainSpread ** 2 + information)
      return [
        domain,
        {
          ability: subject.ability + variance * pull,
          uncertainty: Math.sqrt(subject.uncertainty ** 2 + variance),
        },
      ]
    }),
  )
}

/** What an answer says about the subject, or undefined when it is not evidence. */
function asAnswer(mastery: Mastery, item: ScoredTry & { difficulty: number; guess?: number }) {
  const score = countedScore(item)
  const [skill] = mastery.countedSkills(item)
  if (score === undefined || !skill) return undefined
  const { difficulty, guess = 0, notLearned } = item
  return { domain: partsOf(skill).domain, difficulty, guess: notLearned ? 0 : guess, score }
}

// --- Choosing items ---

/** What the choice needs from an item. Content items have it. */
export type PlacementItem = Pick<Item, 'skills' | 'difficulty'>

/**
 * The next item: from the domain asked about least, then the skill asked about least, then the most telling one.
 * Only items that tell nearly as much as the best one take part, so no answer is spent on balance alone.
 */
export function nextItem<T extends PlacementItem>(
  left: readonly T[],
  asked: readonly PlacementItem[],
  ability: number,
  guessOf: (item: T) => number,
): T | undefined {
  const domains = new Map<string, number>()
  const skills = new Map<string, number>()
  const count = (counts: Map<string, number>, key: string) => counts.set(key, (counts.get(key) ?? 0) + 1)
  for (const item of asked) {
    count(domains, partsOf(item.skills[0]!).domain)
    count(skills, item.skills[0]!)
  }
  const candidates = left.map((item) => ({
    item,
    information: weigh(ability, item.difficulty, guessOf(item), 1).information,
    domain: domains.get(partsOf(item.skills[0]!).domain) ?? 0,
    skill: skills.get(item.skills[0]!) ?? 0,
  }))
  const best = Math.max(...candidates.map(({ information }) => information))
  return candidates
    .filter(({ information }) => information >= PLACEMENT.usefulShare * best)
    .sort((a, b) => a.domain - b.domain || a.skill - b.skill || b.information - a.information)[0]?.item
}

export interface ChooserOptions<T> {
  graph: SkillGraph
  /** As saved when the session starts or is carried on. */
  state: EngineState
  /** The id of the placement assessment. */
  activity: string
  /** Chance of a right answer by guessing: `guessChance` of the assessment runtime. */
  guessOf: (item: T) => number
  now?: () => number
}

/** The `choose` option of an AssessmentSession. Make a new one for every session. */
export function createPlacementChooser<T extends PlacementItem>(options: ChooserOptions<T>) {
  const { graph, state, activity, guessOf, now = Date.now } = options
  const mastery = new Mastery(graph, state)
  let start: Start | undefined
  return (
    left: readonly T[],
    answered: readonly {
      item: T
      score: number
      answer: { hints: number; readAloud: boolean; notLearned?: boolean }
    }[],
    seconds: number,
  ): { item: T | undefined; standardError: number } => {
    const usable = left.filter((item) => graph.has(item.skills[0]!))
    const first = answered[0]?.item ?? usable[0]
    if (!first) return { item: undefined, standardError: Infinity }
    const { subject } = partsOf(first.skills[0]!)
    if (usable.some((item) => partsOf(item.skills[0]!).subject !== subject))
      throw new Error(`${activity} mixes subjects. A placement measures one`)
    // A session that is carried on keeps the start it had, also when lessons came in between.
    if (!answered.length) start = placementStart(graph, mastery, state, subject, now())
    start ??=
      state.records.placement?.running[activity]?.start ??
      placementStart(graph, mastery, state, subject, now())
    const answers = answered.flatMap(({ item, score, answer }) => {
      const { skills, difficulty } = item
      return (
        asAnswer(mastery, { ...answer, skills, difficulty, score, attempt: 1, guess: guessOf(item) }) ?? []
      )
    })
    const { ability, uncertainty } = estimateAbility(start, answers)
    const item =
      seconds >= PLACEMENT.maxSeconds
        ? undefined
        : nextItem(
            usable,
            answered.map((entry) => entry.item),
            ability,
            guessOf,
          )
    return { item, standardError: uncertainty }
  }
}

/** Whether to offer a break after this many answers. */
export const offerBreak = (grade: number, answered: number): boolean =>
  grade <= PLACEMENT.breakUpToGrade && answered > 0 && answered % PLACEMENT.breakEvery === 0

// --- Learning from the saved events ---

const EMPTY: PlacementRecord = { running: {}, results: {} }

/**
 * Follows a placement event by event. Answers are kept with the run, and when it is complete, every skill of the
 * subject starts from the result. Returns the record to save.
 */
export function observePlacement(
  graph: SkillGraph,
  mastery: Mastery,
  state: EngineState,
  record: PlacementRecord = EMPTY,
  event: LearningEvent,
): PlacementRecord {
  if (!('type' in event) || event.type !== 'placement') return record
  const { activity } = event
  const { [activity]: run, ...others } = record.running
  switch (event.verb) {
    case 'started':
      return run ? { ...record, running: others } : record
    case 'answered':
    case 'performed': {
      const known = event.skills.find((id) => graph.has(id))
      if (!known) return record
      const subject = run?.subject ?? partsOf(known).subject
      const before: PlacementRun = run ?? {
        subject,
        start: placementStart(
          graph,
          mastery,
          { ...state, records: { ...state.records, placement: record } },
          subject,
          event.time,
        ),
        answers: [],
      }
      const answer = asAnswer(mastery, event)
      if (answer) mastery.notePlacement(event, estimateAbility(before.start, before.answers).ability)
      const answers = answer ? [...before.answers, answer] : before.answers
      return { ...record, running: { ...others, [activity]: { ...before, answers } } }
    }
    case 'completed': {
      if (!run) return record
      if (!run.answers.length) return { ...record, running: others }
      const estimate = estimateAbility(run.start, run.answers)
      const result: PlacementResult = {
        ...estimate,
        time: event.time,
        items: run.answers.length,
        domains: estimateDomains(estimate, run.answers),
      }
      seedSubject(graph, mastery, run.subject, result)
      return { running: others, results: { ...record.results, [run.subject]: result } }
    }
    default:
      return record
  }
}

function seedSubject(graph: SkillGraph, mastery: Mastery, subject: string, result: PlacementResult): void {
  const { domainSpread } = PLACEMENT
  const unseen = { ability: result.ability, uncertainty: Math.hypot(result.uncertainty, domainSpread) }
  // What is left of the spread between skills once the domain has its share.
  const spread = Math.sqrt(MASTERY.skillSpread ** 2 - domainSpread ** 2)
  for (const { id } of skillsOf(graph, subject)) {
    const { ability, uncertainty } = result.domains[partsOf(id).domain] ?? unseen
    mastery.seed([id], ability, Math.hypot(uncertainty, spread), result.time)
  }
}

// --- Explaining the result ---

export interface PlacementReport {
  /** Lowest and highest grade the work fits, from kindergarten (0) to 12. */
  grades: [number, number]
  /** Skills the learner most likely has, hardest first. */
  canDo: SkillNode[]
  /** Skills the learner is ready for, easiest first. */
  next: SkillNode[]
  /** "rough" when the answers did not settle on a level. */
  certainty: 'clear' | 'rough'
  /** Whole sentences that say all of this. */
  text: string[]
}

const LISTED = 3
const gradeName = (grade: number) => (grade === 0 ? 'kindergarten' : `grade ${grade}`)

/** The grades whose work sits within one standard deviation of the ability. */
export function gradeRange({ ability, uncertainty }: Start): [number, number] {
  const near = GRADE_LEVEL.flatMap((level, grade) =>
    Math.abs(level - ability) <= uncertainty ? [grade] : [],
  )
  if (near.length) return [near[0]!, near.at(-1)!]
  const closest = GRADE_LEVEL.reduce(
    (best, level, grade) =>
      Math.abs(level - ability) < Math.abs(GRADE_LEVEL[best]! - ability) ? grade : best,
    0,
  )
  return [closest, closest]
}

/**
 * Says what a placement found. Undefined before there is a result.
 * @param name The subject as the learner reads it, such as "math".
 */
export function reportPlacement(
  graph: SkillGraph,
  state: EngineState,
  subject: string,
  name: string,
): PlacementReport | undefined {
  const result = state.records.placement?.results[subject]
  if (!result) return undefined
  // A mastery as it was right after placement, so the report does not change with later lessons.
  const mastery = new Mastery(graph, { mastery: [], records: {} })
  seedSubject(graph, mastery, subject, result)
  const has = (id: string) =>
    partsOf(id).subject !== subject ||
    mastery.confidence(id, MASTERY.proficient, result.time) >= MASTERY.claimConfidence
  const skills = skillsOf(graph, subject)
  const canDo = skills
    .filter(({ id }) => has(id))
    .sort((a, b) => graph.difficulty(b.id) - graph.difficulty(a.id))
    .slice(0, LISTED)
  const next = graph
    .frontier(has)
    .sort((a, b) => graph.difficulty(a.id) - graph.difficulty(b.id))
    .slice(0, LISTED)
  const grades = gradeRange(result)
  const certainty = result.uncertainty <= PLACEMENT_DELIVERY.standardError ? 'clear' : 'rough'
  const names = (list: SkillNode[]) => list.map((skill) => skill.name).join('; ')
  const range =
    grades[0] === grades[1]
      ? `${gradeName(grades[0])} level`
      : `${gradeName(grades[0])} to ${gradeName(grades[1])} level`
  const text = [
    ...(canDo.length ? [`You can most likely do this already: ${names(canDo)}.`] : []),
    `In ${name}, work at ${range} fits you now.`,
    ...(next.length ? [`Good next steps: ${names(next)}.`] : []),
    certainty === 'clear'
      ? `Your ${result.items} answers point to the same level, so this is a good place to start.`
      : `This is a first guess from ${result.items === 1 ? 'one answer' : `${result.items} answers`}. It gets better as you work.`,
    'You can take this check again at any time.',
  ]
  return { grades, canDo, next, certainty, text }
}
