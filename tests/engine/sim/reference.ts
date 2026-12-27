import { logistic, normalCdf } from '../../../src/engine/evidence'
import { MASTERY, Mastery, type MasteryState } from '../../../src/engine/mastery'
import type { MasteryRecord } from '../../../src/engine/records'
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
  placementPriorSd: 1.5,
  placementItems: 15,
  placementMinItems: 8,
  placementStopSd: 0.6,
  aptitudeSd: 0.8,
  generalSd: 1.2,
  strengthConfidence: 0.8,
  targetSuccess: 0.78,
  stretchSuccess: 0.72,
  interestStep: 0.25,
  minChoices: 10,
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
  private ids: string[]
  readonly placement: ({ mean: number; sd: number; items: number } | undefined)[] = SUBJECTS.map(
    () => undefined,
  )
  readonly interest = [0, 0, 0, 0, 0, 0]
  private evidenceOfInterest = { inventory: false, choices: 0 }
  private credit: Record<Track, number> = { baseline: 0, stretch: 0, exploration: 0 }
  private bySubject: Skill[][]

  constructor(skills: Skill[], grade: number, options: Options = {}, params: Params = PARAMS) {
    this.skills = skills
    this.grade = grade
    this.options = options
    this.params = params
    this.bySubject = SUBJECTS.map((_, s) => skills.filter((k) => k.subject === s))
    this.ids = skills.map(nodeId)
    this.mastery = new Mastery(buildGraph(skills), { mastery: [], records: { start: { grade } } })
  }

  /** The real mastery record of a skill. */
  estimate(skill: number): Readonly<MasteryRecord> {
    return this.mastery.get(this.ids[skill])
  }

  private guess(item: VisibleItem) {
    return this.options.plainRasch ? 0 : item.guess
  }

  // Placement

  /** Runs one adaptive test. `ask` presents an item for a skill at a level and returns it with the score. */
  place(
    subject: number,
    ask: (skill: Skill, level: (guess: number) => number) => { item: VisibleItem; score: number },
  ) {
    const { placementPriorSd, placementItems, placementMinItems, placementStopSd } = this.params
    const start = GRADE_LEVEL[this.grade]
    const grid = Array.from({ length: 121 }, (_, i) => start - 6 + i * 0.1)
    let weights = grid.map((x) => Math.exp(-((x - start) ** 2) / (2 * placementPriorSd ** 2)))
    let mean = start
    let sd = placementPriorSd
    let items = 0
    const used = new Set<number>()
    while (items < placementItems && (items < placementMinItems || sd > placementStopSd)) {
      const open = this.bySubject[subject].filter((s) => !used.has(s.id))
      const skill = open.reduce((a, b) => (Math.abs(b.level - mean) < Math.abs(a.level - mean) ? b : a))
      used.add(skill.id)
      const { item, score } = ask(
        skill,
        (guess) => mean - mostInformative(this.options.plainRasch ? 0 : guess),
      )
      const c = this.guess(item)
      weights = weights.map((w, i) => {
        const p = c + (1 - c) * logistic(grid[i] - item.level)
        return w * p ** score * (1 - p) ** (1 - score)
      })
      const total = weights.reduce((a, b) => a + b, 0)
      weights = weights.map((w) => w / total)
      const before = mean
      mean = weights.reduce((sum, w, i) => sum + w * grid[i], 0)
      sd = Math.sqrt(weights.reduce((sum, w, i) => sum + w * (grid[i] - mean) ** 2, 0))
      this.mastery.notePlacement(this.event(item, score, 0), before)
      items++
    }
    this.placement[subject] = { mean, sd, items }
    this.mastery.seed(
      this.bySubject[subject].map((s) => this.ids[s.id]),
      mean,
      sd,
      timeOf(0),
    )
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
    const n = DIMENSIONS.length
    if (this.options.naiveAptitude) return this.naiveStrengths()
    // Unknowns: one overall level, then one value per dimension. Solves for all of them together.
    const size = n + 1
    const { generalSd, aptitudeSd } = this.params
    const { skillSpread } = MASTERY
    const precision = Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (_, j) => (i === j ? 1 / (i ? aptitudeSd : generalSd) ** 2 : 0)),
    )
    const right = Array<number>(size).fill(0)
    this.skills.forEach(({ id }) => {
      const s = this.estimate(id)
      if (s.information < 0.05) return
      const x = [1, ...this.skills[id].weights]
      const y = s.weighted / s.information - GRADE_LEVEL[this.grade]
      const trust = 1 / (1 / s.information + skillSpread ** 2)
      for (let i = 0; i < size; i++) {
        right[i] += trust * x[i] * y
        for (let j = 0; j < size; j++) precision[i][j] += trust * x[i] * x[j]
      }
    })
    const cov = invert(precision)
    const mean = cov.map((row) => row.reduce((sum, c, j) => sum + c * right[j], 0))
    return DIMENSIONS.map((_, d) => {
      // This dimension minus the average of all eight.
      const contrast = Array.from({ length: size }, (_, i) => (i === 0 ? 0 : (i === d + 1 ? 1 : 0) - 1 / n))
      let score = 0
      let variance = 0
      for (let i = 0; i < size; i++) {
        score += contrast[i] * mean[i]
        for (let j = 0; j < size; j++) variance += contrast[i] * contrast[j] * cov[i][j]
      }
      const sd = Math.sqrt(variance)
      return { dimension: d, score, sd, confidence: normalCdf(score / sd) }
    }).sort((a, b) => b.score - a.score)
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

  takeInventory(rate: (type: number) => number, perType: number) {
    this.evidenceOfInterest.inventory = true
    for (let t = 0; t < 6; t++) {
      let sum = 0
      for (let i = 0; i < perType; i++) sum += rate(t) - 3
      this.interest[t] = (sum / perType) * 0.85
    }
  }

  observeChoice(offered: number[], chosen: number) {
    this.evidenceOfInterest.choices++
    const pull = offered.map((s) => Math.exp(dot(SUBJECTS[s].interest, this.interest)))
    const total = pull.reduce((a, b) => a + b, 0)
    for (let t = 0; t < 6; t++) {
      const expected = offered.reduce((sum, s, i) => sum + (pull[i] / total) * SUBJECTS[s].interest[t], 0)
      this.interest[t] += this.params.interestStep * (SUBJECTS[chosen].interest[t] - expected)
    }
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
    const confident = strengths.filter((s) => s.sd < 0.6 * this.params.aptitudeSd).length
    if (confident < 4) return []
    const { inventory, choices } = this.evidenceOfInterest
    if (!inventory && choices < this.params.minChoices) return []
    const scores = Array<number>(DIMENSIONS.length).fill(0)
    for (const s of strengths) scores[s.dimension] = s.score
    return rankPathways(scores, this.interest)
  }
}

/** Noon on a day of the simulation, in milliseconds. */
const timeOf = (day: number) => (day + 0.5) * 86_400_000

/** How far below the ability an item should sit to tell the most, given its guessing chance. */
const mostInformative = (guess: number) => Math.log((1 + Math.sqrt(1 + 8 * guess)) / 2)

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

function invert(matrix: number[][]): number[][] {
  const n = matrix.length
  const a = matrix.map((row, i) => [...row, ...row.map((_, j) => (i === j ? 1 : 0))])
  for (let i = 0; i < n; i++) {
    const pivot = a[i][i]
    for (let j = 0; j < 2 * n; j++) a[i][j] /= pivot
    for (let r = 0; r < n; r++) {
      if (r === i) continue
      const f = a[r][i]
      for (let j = 0; j < 2 * n; j++) a[r][j] -= f * a[i][j]
    }
  }
  return a.map((row) => row.slice(n))
}
