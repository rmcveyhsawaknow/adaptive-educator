import type { LearningEvent } from '../../../src/engine/events'
import { MASTERY, Mastery, type MasteryState } from '../../../src/engine/mastery'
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
import type {
  EngineState,
  InterestRecord,
  MasteryRecord,
  PlacementRecord,
  PlacementResult,
} from '../../../src/engine/records'
import type { SkillGraph } from '../../../src/engine/skill-graph'
import { rankStrengths, STRENGTHS } from '../../../src/engine/strengths'
import {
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

export const PARAMS = {
  targetSuccess: 0.78,
  stretchSuccess: 0.72,
}
export type Params = typeof PARAMS

export interface Options {
  /** Ignore guessing and use the plain Rasch curve. */
  plainRasch?: boolean
  /** Rank strengths by a weighted average instead of the joint estimate. */
  naiveAptitude?: boolean
  /** Count unread text against skills that are not about reading. */
  ignoreReading?: boolean
}

export type Track = 'baseline' | 'stretch' | 'exploration'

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
  private params: Params
  readonly mastery: Mastery
  private graph: SkillGraph
  private ids: string[]
  private placed: PlacementRecord = { running: {}, results: {} }
  private interests: InterestRecord | undefined
  private credit: Record<Track, number> = { baseline: 0, stretch: 0, exploration: 0 }
  private bySubject: Skill[][]

  constructor(skills: Skill[], grade: number, options: Options = {}, params: Params = PARAMS) {
    this.skills = skills
    this.grade = grade
    this.options = options
    this.params = params
    this.bySubject = SUBJECTS.map((_, s) => skills.filter((k) => k.subject === s))
    this.ids = skills.map(nodeId)
    this.graph = buildGraph(skills)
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
    return this.placed.results[`s${subject}`]
  }

  // Mastery

  observe(item: VisibleItem, score: number, day: number) {
    this.mastery.answer(this.event(item, score, day))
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

  private secure(skill: number, day: number): boolean {
    return this.mastery.isSecure(this.ids[skill], timeOf(day))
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

  required(): Skill[] {
    return this.skills.filter((s) => s.baseline && s.grade <= this.grade)
  }

  /** Share of the required skills that are secure. */
  coverage(day: number): number {
    const required = this.required()
    return required.filter((s) => this.secure(s.id, day)).length / required.length
  }

  shares(day: number): Record<Track, number> {
    const covered = this.coverage(day)
    if (covered < 0.5) return { baseline: 0.7, stretch: 0.18, exploration: 0.12 }
    // 60/25/15 until 80 percent of the baseline is secure, then a steady move to 25/55/20.
    const t = Math.max(0, Math.min(1, (covered - 0.8) / 0.2))
    return { baseline: 0.6 - 0.35 * t, stretch: 0.25 + 0.3 * t, exploration: 0.15 + 0.05 * t }
  }

  /**
   * Every activity credits each track with its share, and the track with the most credit is served.
   * Credit depends on today's shares, so past baseline work is never held against the baseline.
   */
  nextTrack(day: number): Track {
    const shares = this.shares(day)
    const tracks: Track[] = ['baseline', 'stretch', 'exploration']
    for (const t of tracks) this.credit[t] += shares[t]
    const next = tracks.reduce((a, b) => (this.credit[b] > this.credit[a] ? b : a))
    this.credit[next]--
    return next
  }

  private confidence(skill: number, day: number): number {
    return this.mastery.confidence(this.ids[skill], MASTERY.proficient, timeOf(day))
  }

  baselineSkill(day: number): Skill | undefined {
    const required = this.required()
    const wanted = new Map(required.map((s) => [this.ids[s.id], s]))
    const due = this.mastery.dueForReview(timeOf(day)).find((s) => wanted.has(s.id))
    if (due) return wanted.get(due.id)
    const open = required.filter(
      (s) => !this.secure(s.id, day) && s.prerequisites.every((p) => this.secure(p, day)),
    )
    // Lowest grade first. Within a grade, the skill closest to done.
    return open.sort(
      (a, b) => a.grade - b.grade || this.confidence(b.id, day) - this.confidence(a.id, day),
    )[0]
  }

  stretchSkill(day: number): Skill {
    const strong = this.strengths()
    const top = strong.slice(0, 2)
    const value = (s: Skill) => top.reduce((sum, t) => sum + s.weights[t.dimension] * (1 + t.score), 0)
    const reachable = this.skills.filter(
      (s) =>
        !this.secure(s.id, day) &&
        s.grade > this.grade - (s.baseline ? 0 : 3) &&
        s.level < this.estimate(s.id).ability + 0.5,
    )
    const pool = reachable.length
      ? reachable
      : this.skills.filter((s) => Math.abs(s.level - this.estimate(s.id).ability) < 1)
    return pool.reduce((a, b) => (value(b) > value(a) + 1e-9 ? b : a), pool[0] ?? this.skills[0])
  }

  /** Three subjects, led by those the app knows least about. Trades are always on offer. */
  explorationOffer(): number[] {
    const known = SUBJECTS.map((_, s) =>
      this.bySubject[s].reduce((sum, k) => sum + this.estimate(k.id).information, 0),
    )
    const order = SUBJECTS.map((_, s) => s).sort((a, b) => known[a] - known[b])
    const offer = [4, ...order.filter((s) => s !== 4)]
    return offer.slice(0, 3)
  }

  explorationSkill(subject: number, day: number): Skill {
    const open = this.bySubject[subject].filter((s) => !this.secure(s.id, day))
    const pool = open.length ? open : this.bySubject[subject]
    const gap = (s: Skill) => Math.abs(this.estimate(s.id).ability - s.level - 1)
    return pool.reduce((a, b) => (gap(b) < gap(a) ? b : a))
  }

  /** Difficulty that gives the wanted chance of success. After two misses in a row the next item is easier. */
  itemLevel(skill: number, track: Track, misses: number, guess: number): number {
    const target = track === 'stretch' ? this.params.stretchSuccess : this.params.targetSuccess
    const known = (target - guess) / (1 - guess)
    return this.estimate(skill).ability - Math.log(known / (1 - known)) - (misses >= 2 ? 0.7 : 0)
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
