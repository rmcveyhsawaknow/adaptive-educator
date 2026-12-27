import { Coach, type CoachItem } from '../../../src/engine/coach'
import type { LearningEvent } from '../../../src/engine/events'
import { Mastery, type MasteryState } from '../../../src/engine/mastery'
import {
  answerInventory,
  INTERESTS,
  interestsAt,
  interestsKnown,
  observeInterest,
  type InterestProfile,
} from '../../../src/engine/interests'
import { INVENTORIES } from '../../../src/engine/inventory'
import {
  createPlacementChooser,
  observePlacement,
  PLACEMENT_DELIVERY,
  type PlacementItem,
} from '../../../src/engine/placement'
import { Planner } from '../../../src/engine/plan'
import type {
  EngineState,
  InterestRecord,
  PlanItem,
  PlanRecord,
  Track,
  MasteryRecord,
  PlacementRecord,
  PlacementResult,
} from '../../../src/engine/records'
import type { SkillGraph } from '../../../src/engine/skill-graph'
import { rankStrengths, STRENGTHS } from '../../../src/engine/strengths'
import {
  buildCatalog,
  buildGraph,
  DIMENSIONS,
  GRADE_LEVEL,
  nodeId,
  PATHWAYS,
  SUBJECTS,
  vector,
  type Pathway,
  type Skill,
  type VisibleItem,
} from './world'

/**
 * The model specification (docs/adaptive/model.md) written out in the plainest way that runs.
 * Production modules in src/engine replace these parts as their issues land.
 */

export interface Options {
  /** Ignore guessing and use the plain Rasch curve. */
  plainRasch?: boolean
  /** Rank strengths by a weighted average instead of the joint estimate. */
  naiveAptitude?: boolean
  /** Count unread text against skills that are not about reading. */
  ignoreReading?: boolean
}

export interface Strength {
  dimension: number
  score: number
  sd: number
  /** Chance that this dimension is above the learner's own average. */
  confidence: number
}

export class ReferenceEngine {
  readonly skills: Skill[]
  readonly grade: number
  private options: Options
  readonly mastery: Mastery
  private graph: SkillGraph
  private ids: string[]
  private placed: PlacementRecord | undefined
  private interests: InterestRecord | undefined
  private planner: Planner
  private coach: Coach<CoachItem & { source: VisibleItem }> | undefined
  private plan: PlanRecord | undefined
  private finished: Record<string, number> | undefined

  constructor(skills: Skill[], grade: number, options: Options = {}) {
    this.skills = skills
    this.grade = grade
    this.options = options
    this.ids = skills.map(nodeId)
    this.graph = buildGraph(skills)
    this.planner = new Planner(this.graph, buildCatalog(skills))
    this.mastery = new Mastery(this.graph, { mastery: [], records: { start: { grade } } })
  }

  /** The real mastery record of a skill. */
  estimate(skill: number): Readonly<MasteryRecord> {
    return this.mastery.get(this.ids[skill])
  }

  private guess(item: VisibleItem) {
    return this.options.plainRasch ? 0 : item.guess
  }

  // Placement

  /** Runs one placement on the real module, by the rules of the assessment runtime. */
  place(subject: number, bank: readonly VisibleItem[], ask: (item: VisibleItem) => number) {
    const activity = `placement-${subject}`
    const state: EngineState = { mastery: [], records: { start: { grade: this.grade } } }
    type BankItem = PlacementItem & { source: VisibleItem }
    const choose = createPlacementChooser<BankItem>({
      graph: this.graph,
      state,
      activity,
      guessOf: ({ source }) => this.guess(source),
      now: () => timeOf(0),
    })
    const observe = (event: LearningEvent) => {
      this.placed = observePlacement(this.graph, this.mastery, state, this.placed, event)
    }
    const place = { type: 'placement', activity, time: timeOf(0) } as const
    let left = bank.map((source, i): BankItem => ({
      id: `i${i}`,
      source,
      skills: [this.ids[source.skill]],
      difficulty: source.level,
    }))
    const answered: Parameters<typeof choose>[1][number][] = []
    observe({ verb: 'started', ...place })
    const { minItems, maxItems, standardError: target } = PLACEMENT_DELIVERY
    while (answered.length < maxItems) {
      const { item, standardError } = choose(left, answered, 0)
      if (!item || (answered.length >= minItems && standardError <= target)) break
      left = left.filter((other) => other !== item)
      const event = this.event(item.source, ask(item.source), 0)
      answered.push({ item, score: event.score, answer: event })
      observe({ ...event, object: item.id, ...place })
    }
    observe({ verb: 'completed', ...place, seconds: 0 })
  }

  placement(subject: number): PlacementResult | undefined {
    return this.placed?.results[`s${subject}`]
  }

  // Mastery

  observe(item: VisibleItem, score: number, day: number, attempt = 1) {
    this.coach!.observe({ ...this.event(item, score, day), attempt })
  }

  private event(item: VisibleItem, score: number, day: number) {
    return {
      verb: 'answered',
      type: 'lesson',
      activity: 'practice',
      object: 'item',
      skills: [this.ids[item.skill]] as string[],
      difficulty: item.level,
      guess: this.guess(item),
      score,
      hints: 0,
      attempt: 1,
      seconds: 30,
      readAloud: !item.needsReading || !!this.options.ignoreReading,
      modality: 'read',
      time: timeOf(day),
    } as const
  }

  lastDay(skill: number): number {
    return Math.floor(this.estimate(skill).lastSeen / 86_400_000)
  }

  state(skill: number, day: number): MasteryState {
    return this.mastery.state(this.ids[skill], timeOf(day))
  }

  alreadyKnown(skill: number): boolean {
    return this.estimate(skill).attempts === 0 && this.mastery.alreadyKnown(this.ids[skill])
  }

  // Strengths

  strengths(): Strength[] {
    if (this.options.naiveAptitude) return this.naiveStrengths()
    return rankStrengths(this.graph, this.mastery.all(), this.grade).map((s) => ({
      dimension: DIMENSIONS.indexOf(s.dimension),
      score: s.score,
      sd: s.uncertainty,
      confidence: s.confidence,
    }))
  }

  private naiveStrengths(): Strength[] {
    const scores = DIMENSIONS.map((_, d) => {
      let top = 0
      let bottom = 1e-9
      this.skills.forEach(({ id }) => {
        const s = this.estimate(id)
        const w = this.skills[id].weights[d]
        top += w * (s.weighted - s.information * GRADE_LEVEL[this.grade])
        bottom += w * s.information
      })
      return top / bottom
    })
    const mean = scores.reduce((a, b) => a + b, 0) / scores.length
    return scores
      .map((s, d) => ({ dimension: d, score: s - mean, sd: 1, confidence: 0.5 }))
      .sort((a, b) => b.score - a.score)
  }

  // Interests

  takeInventory(rate: (type: number) => number) {
    const ratings = Object.fromEntries(
      INVENTORY.statements.map(({ id, type }) => [id, rate(INTERESTS.indexOf(type))]),
    )
    this.interests = answerInventory(this.interests, INVENTORY, ratings, timeOf(0))
  }

  observeChoice(offered: number[], chosen: number, day: number) {
    const event: LearningEvent = {
      verb: 'chose',
      among: 'subject',
      object: `${chosen}`,
      offered: offered.map(String),
      time: timeOf(day),
    }
    this.interests = observeInterest(this.interests, event, {}, (_, id) => PROFILES[Number(id)])
  }

  /** One value per type, R I A S E C. */
  get interest(): number[] {
    return Object.values(interestsAt(this.interests, this.interests?.updated ?? 0))
  }

  // Planning

  private get saved(): EngineState {
    const { plan, finished, interests } = this
    return { mastery: [], records: { start: { grade: this.grade }, plan, finished, interests } }
  }

  required(): Skill[] {
    return this.skills.filter((s) => s.baseline && s.grade <= this.grade)
  }

  /** Share of the required skills that are secure. */
  coverage(day: number): number {
    return this.planner.secured(this.saved, timeOf(day), this.mastery)
  }

  /** Today's activities. */
  planDay(day: number): readonly PlanItem[] {
    this.plan = this.planner.plan(this.saved, timeOf(day), { days: 1 }, this.mastery)
    return this.plan.items
  }

  finish({ course, activity }: { course?: string; activity: string }, day: number) {
    const { plan, finished } = this.planner.finish(this.saved, course, activity, timeOf(day), this.mastery)
    this.plan = plan
    this.finished = finished
  }

  // Within a session

  /** Starts an activity. The coach works on the same mastery. */
  begin(track: Track) {
    this.coach = new Coach({
      graph: this.graph,
      state: this.saved,
      track,
      guessOf: ({ source }) => this.guess(source),
      mastery: this.mastery,
    })
  }

  /** Picks from fixed items, the one the author planned first. */
  pick(planned: VisibleItem, others: VisibleItem[]): { item: VisibleItem; hint: boolean } {
    const wrap = (source: VisibleItem) => ({
      source,
      skills: [this.ids[source.skill]],
      difficulty: source.level,
      hints: ['hint'],
    })
    const { item, hint } = this.coach!.choose(wrap(planned), others.map(wrap))
    return { item: item.source, hint }
  }

  itemLevel(skill: number, guess: number): number {
    return this.coach!.difficultyFor([this.ids[skill]], guess)
  }

  // Pathways

  /** Best matches first, or nothing while the evidence is thin. */
  pathways(): { pathway: Pathway; match: number }[] {
    const strengths = this.strengths()
    const confident = strengths.filter((s) => s.sd < 0.6 * STRENGTHS.dimensionSd).length
    if (confident < 4) return []
    if (!interestsKnown(this.interests)) return []
    const scores = Array<number>(DIMENSIONS.length).fill(0)
    for (const s of strengths) scores[s.dimension] = s.score
    return rankPathways(scores, this.interest)
  }
}

const INVENTORY = INVENTORIES['6-8']
const PROFILES = SUBJECTS.map(
  ({ interest }) => Object.fromEntries(INTERESTS.map((type, i) => [type, interest[i]])) as InterestProfile,
)

/** Noon on a day of the simulation, in milliseconds. */
const timeOf = (day: number) => (day + 0.5) * 86_400_000

const dot = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * b[i], 0)

function similarity(a: number[], b: number[]): number {
  const center = (v: number[]) => {
    const m = v.reduce((x, y) => x + y, 0) / v.length
    return v.map((x) => x - m)
  }
  const x = center(a)
  const y = center(b)
  return dot(x, y) / (Math.sqrt(dot(x, x) * dot(y, y)) + 1e-9)
}

export function rankPathways(aptitude: number[], interest: number[]) {
  // Faint interests count less than clear ones.
  const size = Math.sqrt(dot(interest, interest))
  const clarity = size / (size + 1)
  return PATHWAYS.map((pathway) => ({
    pathway,
    match:
      0.5 * similarity(aptitude, vector(pathway.aptitude)) +
      0.5 * clarity * similarity(interest, pathway.interest),
  })).sort((a, b) => b.match - a.match)
}
