import {
  DIMENSIONS,
  GRADE_LEVEL,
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
  skillSpread: 0.5,
  practiceVariance: 0.01,
  expectedGain: 0.04,
  proficient: Math.log(0.7 / 0.3),
  mastered: Math.log(0.85 / 0.15),
  claimConfidence: 0.8,
  minAnswers: 4,
  halfLifeDays: 7,
  reviewRecall: 0.8,
  forgetVariancePerDay: 0.003,
  aptitudeSd: 0.8,
  generalSd: 1.2,
  strengthConfidence: 0.8,
  readingMargin: 1,
  targetSuccess: 0.78,
  stretchSuccess: 0.72,
  interestStep: 0.25,
  success: 0.7,
  minChoices: 10,
}
export type Params = typeof PARAMS

export interface Options {
  /** Ignore guessing and use the plain Rasch curve. */
  plainRasch?: boolean
  /** Rank strengths by a weighted average instead of the joint estimate. */
  naiveAptitude?: boolean
  /** Do not subtract the gain practice is expected to bring before ranking strengths. */
  rawGrowth?: boolean
  /** Count unread text against skills that are not about reading. */
  ignoreReading?: boolean
}

export const logistic = (x: number) => 1 / (1 + Math.exp(-x))
const normalCdf = (x: number) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const tail =
    (Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)) *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  return x > 0 ? 1 - tail : tail
}

/** Chance of success, the pull of one answer on the ability, and how much the answer tells us. */
export function evidence(ability: number, level: number, guess: number, score: number) {
  const known = logistic(ability - level)
  const p = guess + (1 - guess) * known
  const pull = ((score - p) * known) / p
  const information = ((1 - p) / p) * known * known
  return { p, pull, information }
}

export interface SkillState {
  mean: number
  variance: number
  answers: number
  halfLife: number
  lastDay: number
  /** Days on which the skill was practiced with success. */
  goodDays: number
  lastGoodDay: number
  /** The placement seed, kept to decide what is already known. */
  placedMean: number
  placedVariance: number
  /** Direct evidence only, used for strengths: summed information and information-weighted ability. */
  information: number
  weighted: number
}

export type MasteryState = 'not started' | 'learning' | 'proficient' | 'mastered' | 'needs review'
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
  readonly state: SkillState[]
  readonly placement: ({ mean: number; sd: number; items: number } | undefined)[] = SUBJECTS.map(
    () => undefined,
  )
  readonly interest = [0, 0, 0, 0, 0, 0]
  private evidenceOfInterest = { inventory: false, choices: 0 }
  private credit: Record<Track, number> = { baseline: 0, stretch: 0, exploration: 0 }
  private bySubject: Skill[][]
  private dependents: number[][]

  constructor(skills: Skill[], grade: number, options: Options = {}, params: Params = PARAMS) {
    this.skills = skills
    this.grade = grade
    this.options = options
    this.params = params
    this.bySubject = SUBJECTS.map((_, s) => skills.filter((k) => k.subject === s))
    this.dependents = skills.map(() => [])
    for (const s of skills) for (const p of s.prerequisites) this.dependents[p].push(s.id)
    this.state = skills.map(() => ({
      mean: GRADE_LEVEL[grade],
      variance: params.placementPriorSd ** 2 + params.skillSpread ** 2,
      answers: 0,
      halfLife: params.halfLifeDays,
      lastDay: -1,
      goodDays: 0,
      lastGoodDay: -1,
      placedMean: GRADE_LEVEL[grade],
      placedVariance: params.placementPriorSd ** 2 + params.skillSpread ** 2,
      information: 0,
      weighted: 0,
    }))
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
      this.note(item, score, before)
      items++
    }
    this.placement[subject] = { mean, sd, items }
    for (const s of this.bySubject[subject]) {
      this.state[s.id].mean = mean
      this.state[s.id].variance = sd ** 2 + this.params.skillSpread ** 2
      this.state[s.id].placedMean = mean
      this.state[s.id].placedVariance = this.state[s.id].variance
    }
  }

  /** Records direct evidence for the strength estimate. */
  private note(item: VisibleItem, score: number, at: number) {
    if (!this.options.ignoreReading && this.readingBlocks(item)) return
    const { pull, information } = evidence(at, item.level, this.guess(item), score)
    const s = this.state[item.skill]
    const gain = this.options.rawGrowth ? 0 : this.params.expectedGain * s.answers
    s.information += information
    s.weighted += information * (at - gain) + pull
  }

  /** True when a wrong answer could be about reading instead of the skill itself. */
  private readingBlocks(item: VisibleItem): boolean {
    if (!item.needsReading || this.skills[item.skill].weights[0] >= 0.3) return false
    return this.readingEstimate() < item.readingLevel + this.params.readingMargin
  }

  /** Today's estimate over the reading skills that have direct evidence. */
  private readingEstimate(): number {
    let top = 0
    let bottom = 0
    for (const skill of this.bySubject[1]) {
      const s = this.state[skill.id]
      top += s.information * s.mean
      bottom += s.information
    }
    return bottom ? top / bottom : Infinity
  }

  // Mastery

  observe(item: VisibleItem, score: number, day: number) {
    if (!this.options.ignoreReading && this.readingBlocks(item)) return
    const s = this.state[item.skill]
    const success = score >= this.params.success
    if (s.lastDay >= 0 && day > s.lastDay) {
      const recall = this.recall(item.skill, day)
      s.variance += this.params.forgetVariancePerDay * (day - s.lastDay)
      s.halfLife = Math.max(3, Math.min(180, s.halfLife * (success ? 1 + 2 * (1 - recall) + 0.2 : 0.6)))
    }
    this.note(item, score, s.mean)
    if (success && day > s.lastGoodDay) {
      s.goodDays++
      s.lastGoodDay = day
    }
    s.lastDay = day
    s.answers++
    const before = s.mean
    s.mean += this.params.expectedGain
    s.variance += this.params.practiceVariance
    const { pull, information } = evidence(s.mean, item.level, this.guess(item), score)
    s.variance = 1 / (1 / s.variance + information)
    s.mean += s.variance * pull
    this.propagate(item.skill, s.mean - before)
  }

  /** Success hints at the prerequisites, failure hints at what builds on the skill. One step, and faintly. */
  private propagate(skill: number, change: number) {
    const related = change > 0 ? this.skills[skill].prerequisites : this.dependents[skill]
    for (const id of related) if (this.state[id].answers === 0) this.state[id].mean += 0.3 * change
  }

  recall(skill: number, day: number): number {
    const s = this.state[skill]
    return s.lastDay < 0 ? 1 : 2 ** (-(day - s.lastDay) / s.halfLife)
  }

  /** Chance that the learner is past the given bar on this skill. */
  private past(skill: number, bar: number, day: number): number {
    const s = this.state[skill]
    const away = s.lastDay < 0 ? 0 : day - s.lastDay
    const variance = s.variance + this.params.forgetVariancePerDay * away
    return normalCdf((s.mean - this.skills[skill].level - bar) / Math.sqrt(variance))
  }

  mastery(skill: number, day: number): MasteryState {
    const s = this.state[skill]
    const { proficient, mastered, claimConfidence, minAnswers, reviewRecall } = this.params
    if (s.answers === 0) return 'not started'
    if (s.answers < minAnswers || this.past(skill, proficient, day) < claimConfidence) return 'learning'
    if (this.recall(skill, day) < reviewRecall) return 'needs review'
    return s.goodDays >= 2 && this.past(skill, mastered, day) >= claimConfidence ? 'mastered' : 'proficient'
  }

  /** Placement can show that a much easier skill is already known, so it is not taught again. */
  alreadyKnown(skill: number): boolean {
    const s = this.state[skill]
    const above = s.placedMean - this.skills[skill].level - this.params.proficient
    return s.answers === 0 && normalCdf(above / Math.sqrt(s.placedVariance)) >= 0.95
  }

  private secure(skill: number, day: number): boolean {
    const m = this.mastery(skill, day)
    return m === 'proficient' || m === 'mastered' || m === 'needs review' || this.alreadyKnown(skill)
  }

  // Strengths

  strengths(): Strength[] {
    const n = DIMENSIONS.length
    if (this.options.naiveAptitude) return this.naiveStrengths()
    // Unknowns: one overall level, then one value per dimension. Solves for all of them together.
    const size = n + 1
    const { generalSd, aptitudeSd, skillSpread } = this.params
    const precision = Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (_, j) => (i === j ? 1 / (i ? aptitudeSd : generalSd) ** 2 : 0)),
    )
    const right = Array<number>(size).fill(0)
    this.state.forEach((s, id) => {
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
      this.state.forEach((s, id) => {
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

  baselineSkill(day: number): Skill | undefined {
    const required = this.required()
    const due = required.filter((s) => this.mastery(s.id, day) === 'needs review')
    if (due.length) return due.reduce((a, b) => (this.recall(b.id, day) < this.recall(a.id, day) ? b : a))
    const open = required.filter(
      (s) => !this.secure(s.id, day) && s.prerequisites.every((p) => this.secure(p, day)),
    )
    // Lowest grade first. Within a grade, the skill closest to done.
    return open.sort(
      (a, b) =>
        a.grade - b.grade ||
        this.past(b.id, this.params.proficient, day) - this.past(a.id, this.params.proficient, day),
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
        s.level < this.state[s.id].mean + 0.5,
    )
    const pool = reachable.length
      ? reachable
      : this.skills.filter((s) => Math.abs(s.level - this.state[s.id].mean) < 1)
    return pool.reduce((a, b) => (value(b) > value(a) + 1e-9 ? b : a), pool[0] ?? this.skills[0])
  }

  /** Three subjects, led by those the app knows least about. Trades are always on offer. */
  explorationOffer(): number[] {
    const known = SUBJECTS.map((_, s) =>
      this.bySubject[s].reduce((sum, k) => sum + this.state[k.id].information, 0),
    )
    const order = SUBJECTS.map((_, s) => s).sort((a, b) => known[a] - known[b])
    const offer = [4, ...order.filter((s) => s !== 4)]
    return offer.slice(0, 3)
  }

  explorationSkill(subject: number, day: number): Skill {
    const open = this.bySubject[subject].filter((s) => !this.secure(s.id, day))
    const pool = open.length ? open : this.bySubject[subject]
    const gap = (s: Skill) => Math.abs(this.state[s.id].mean - s.level - 1)
    return pool.reduce((a, b) => (gap(b) < gap(a) ? b : a))
  }

  /** Difficulty that gives the wanted chance of success. After two misses in a row the next item is easier. */
  itemLevel(skill: number, track: Track, misses: number, guess: number): number {
    const target = track === 'stretch' ? this.params.stretchSuccess : this.params.targetSuccess
    const known = (target - guess) / (1 - guess)
    return this.state[skill].mean - Math.log(known / (1 - known)) - (misses >= 2 ? 0.7 : 0)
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
