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
import { GRADE_LEVEL, LAST_GRADE } from './scale.ts'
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
  /** With fewer answers that count, there is no result. */
  minAnswers: 4,
  /** Stop after this many answers that text may have blocked. More of them tell nothing. */
  maxBlocked: 5,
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

/** The start of a run, with what the reading rule needs. Fixed for the whole run, also after a break. */
function startRun(
  graph: SkillGraph,
  mastery: Mastery,
  state: EngineState,
  subject: string,
  time: number,
): PlacementRun['start'] {
  const reading = mastery.readingLevel()
  return {
    ...placementStart(graph, mastery, state, subject, time),
    ...(Number.isFinite(reading) && { reading }),
  }
}

/** Where a placement begins: the learner's grade, or what is known from an earlier placement or lessons. */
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
  const grade = records.start?.grade
  // Without a grade, a few lessons say too little about the whole subject.
  const practiced = grade !== undefined && skills.some(({ id }) => mastery.get(id).attempts > 0)
  if (skills.length && (last || practiced)) {
    const ability = skills.reduce((sum, { id }) => sum + mastery.get(id).ability, 0) / skills.length
    if (!last) return { ability, uncertainty: startUncertainty }
    const days = Math.max(0, time - last.time) / DAY
    const aged = Math.sqrt(last.uncertainty ** 2 + MASTERY.forgetVariancePerDay * days)
    return { ability, uncertainty: Math.min(startUncertainty, Math.max(retakeUncertainty, aged)) }
  }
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

/** What an answer says about the subject, or undefined when it is not evidence. An item measures its first skill. */
function asAnswer(
  mastery: Mastery,
  { reading = Infinity }: PlacementRun['start'],
  answer: ScoredTry & { object: string; difficulty: number; guess?: number },
): PlacementAnswer | undefined {
  const { object, skills, difficulty, guess = 0, notLearned } = answer
  const score = countedScore(answer)
  if (score === undefined || !mastery.countedSkills(answer, reading).includes(skills[0]!)) return undefined
  return {
    item: object,
    domain: partsOf(skills[0]!).domain,
    difficulty,
    guess: notLearned ? 0 : guess,
    score,
  }
}

// --- Choosing items ---

/** What the choice needs from an item. Content items have it. */
export type PlacementItem = Pick<Item, 'id' | 'skills' | 'difficulty'>

/**
 * The next item: from the domain asked about least, then the skill asked about least, then the most telling one.
 * Only items that tell nearly as much as the best one take part, so no answer is spent on balance alone.
 */
export function nextItem<T extends Omit<PlacementItem, 'id'>>(
  left: readonly T[],
  asked: readonly Omit<PlacementItem, 'id'>[],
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
  let start: PlacementRun['start'] | undefined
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
    if (!answered.length) start = startRun(graph, mastery, state, subject, now())
    start ??=
      state.records.placement?.running[activity]?.start ?? startRun(graph, mastery, state, subject, now())
    const from = start
    const answers = answered.flatMap(({ item, score, answer }) => {
      const { id: object, skills, difficulty } = item
      const guess = guessOf(item)
      return (
        asAnswer(mastery, from, { ...answer, object, skills, difficulty, guess, score, attempt: 1 }) ?? []
      )
    })
    const blocked = answered.length - answers.length
    const { ability, uncertainty } = estimateAbility(start, answers)
    const item =
      seconds >= PLACEMENT.maxSeconds || blocked >= PLACEMENT.maxBlocked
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
  saved: PlacementRecord | undefined,
  event: LearningEvent,
): PlacementRecord | undefined {
  if (!('type' in event) || event.type !== 'placement') return saved
  const record = saved ?? EMPTY
  const { activity } = event
  const { [activity]: run, ...others } = record.running
  switch (event.verb) {
    case 'started':
      return run ? { ...record, running: others } : record
    case 'answered':
    case 'performed': {
      const [skill] = event.skills
      if (!skill || !graph.has(skill)) return record
      const subject = run?.subject ?? partsOf(skill).subject
      const before: PlacementRun = run ?? {
        subject,
        start: startRun(
          graph,
          mastery,
          { ...state, records: { ...state.records, placement: record } },
          subject,
          event.time,
        ),
        answers: [],
      }
      const answer = asAnswer(mastery, before.start, event)
      // After a crash an item can come back whose answer was already saved.
      const earlier = before.answers.filter(({ item }) => item !== event.object)
      if (answer && earlier.length === before.answers.length)
        mastery.notePlacement(event, estimateAbility(before.start, earlier).ability)
      const answers = answer ? [...earlier, answer] : before.answers
      return { ...record, running: { ...others, [activity]: { ...before, answers } } }
    }
    case 'completed': {
      if (!run) return record
      if (run.answers.length < PLACEMENT.minAnswers) return { ...record, running: others }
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
  /** Lowest and highest grade the answers are typical for, from kindergarten (0) to 16. */
  grades: [number, number]
  /** Skills the learner most likely has, hardest first. */
  canDo: SkillNode[]
  /** Good places to start: skills the learner may not have yet, but whose prerequisites they likely do. */
  next: SkillNode[]
  /** "rough" when the answers did not settle on a level. */
  certainty: 'clear' | 'rough'
  /** One sentence about the grades. */
  level: string
  /** Whole sentences that say all of this. */
  text: string[]
}

const LISTED = 3
const gradeName = (grade: number) =>
  grade === 0 ? 'kindergarten' : grade <= LAST_GRADE ? `grade ${grade}` : 'the years after grade 12'

/** The grades whose work sits within one standard deviation of the ability, up to the last one the subject has. */
export function gradeRange({ ability, uncertainty }: Start, last = LAST_GRADE): [number, number] {
  const levels = GRADE_LEVEL.slice(0, last + 1)
  const near = levels.flatMap((level, grade) => (Math.abs(level - ability) <= uncertainty ? [grade] : []))
  if (near.length) return [near[0]!, near.at(-1)!]
  const closest = levels.reduce(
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
  const has = (id: string, chance: number) =>
    partsOf(id).subject !== subject || mastery.confidence(id, MASTERY.proficient, result.time) >= chance
  const skills = skillsOf(graph, subject)
  const canDo = skills
    .filter(({ id }) => has(id, MASTERY.claimConfidence))
    .sort((a, b) => graph.difficulty(b.id) - graph.difficulty(a.id))
    .slice(0, LISTED)
  const next = graph
    .frontier((id) => has(id, 0.5))
    .sort((a, b) => graph.difficulty(a.id) - graph.difficulty(b.id))
    .slice(0, LISTED)
  const grades = gradeRange(result, Math.max(LAST_GRADE, ...skills.map(({ grade }) => grade)))
  const certainty = result.uncertainty <= PLACEMENT_DELIVERY.standardError ? 'clear' : 'rough'
  const names = (list: SkillNode[]) => list.map((skill) => skill.name).join('; ')
  const [low, high] = grades.map(gradeName)
  const level = `In ${name}, your answers are typical for ${low === high ? low : `${low} to ${high}`}.`
  const text = [
    ...(canDo.length ? [`You can most likely do this already: ${names(canDo)}.`] : []),
    level,
    ...(next.length ? [`Good places to start: ${names(next)}.`] : []),
    certainty === 'clear'
      ? 'We have a good idea of your level.'
      : 'This is a rough estimate. It gets better as you work.',
    'You can take this check again at any time.',
  ]
  return { grades, canDo, next, certainty, level, text }
}
