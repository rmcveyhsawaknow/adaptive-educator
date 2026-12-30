import { randomTraits, SimulatedLearner, type LearnerTraits } from './learner'
import { rankPathways } from '../../../src/engine/pathways'
import { INTERESTS } from '../../../src/engine/interests'
import { SimulatedEngine, type Options } from './engine'
import { COACH } from '../../../src/engine/coach'
import type { Track } from '../../../src/engine/records'
import { PLACEMENT_DELIVERY } from '../../../src/engine/placement'
import { Rng } from './rng'
import {
  buildSkills,
  DIMENSIONS,
  makeFormat,
  makeItem,
  skillOf,
  PATHWAYS,
  SUBJECTS,
  type Item,
  type Skill,
} from './world'

const byName = <T extends string>(names: readonly T[], values: readonly number[]) =>
  Object.fromEntries(names.map((name, i) => [name, values[i]])) as Record<T, number>

export const SKILLS = buildSkills(7)
/** Subjects tested at the start: the four baseline subjects and the narrated hands-on reasoning set. */
const PLACED = [1, 0, 2, 3, 4]
const BANK_ITEMS_PER_SKILL = 4
const DAYS_PER_WEEK = 5
const ITEMS_PER_ACTIVITY = 5
/** Between fixed items of one question, in logits. */
const ITEM_STEP = 0.8

export interface LearnerResult {
  traits: LearnerTraits
  engine: SimulatedEngine
  learner: SimulatedLearner
  /** True ability per skill before any lesson. */
  startAbility: number[]
  placementErrors: number[]
  placementItems: number[]
  /** 1 where the confidence target was reached. */
  placementConfident: number[]
  /** Share of answers that were right, week by week. */
  success: number[]
  tracks: { baseline: number; stretch: number; exploration: number }
  /** Baseline share while less than 80 percent of the baseline was secure. */
  baselineWhileOpen: number
  coverageStart: number
  coverageEnd: number
  /** Baseline share after 80 percent was secure, and the longest run without any baseline activity. */
  baselineWhileSecure: number | undefined
  longestGap: number
  /** Of the stretch activities, how many were above the learner's grade. */
  stretchAbove: number
  lastDay: number
  /** Share of the practice that the app offered to read aloud. */
  offered: number
}

/** Ways to make the simulated world harsher than the engine expects. */
export interface Conditions extends Options {
  /** Spread of a shared difficulty error per subject, in logits: authors of one subject all too strict or lax. */
  subjectBias?: number
  /** Error in the authored aptitude weights, as the spread of their logarithm. */
  weightError?: number
  /** Multiplies how fast everyone learns. */
  learning?: number
  /** Inventory answers are random, as a young learner's may be. */
  randomInventory?: boolean
  /**
   * Items per question, at fixed difficulties, instead of one written to order. 1 is the planned item alone,
   * 3 adds one easier and one harder. Learners then also get hints and a second try, as in a lesson.
   */
  itemsPerCheck?: number
  /** Share of the practice that nobody reads aloud. 0.3 unless given. */
  silent?: number
  /**
   * What learners do when the app offers to read an item aloud. Without it, nothing is offered. `once` is how often
   * they take the offer for that item, and `always` how often they ask to hear every item from then on.
   */
  offers?: { once: number; always: number }
}

export function simulate(traits: LearnerTraits, seed: number, weeks: number, options: Conditions = {}) {
  const rng = new Rng(seed)
  const learner = new SimulatedLearner(traits, SKILLS, new Rng(seed + 1))
  const startAbility = SKILLS.map((s) => learner.ability(s.id, 0))
  // The engine works from the weights authors wrote down, which may not be the true ones.
  const believed = SKILLS.map((s) => {
    const raw = s.weights.map((w) => w * Math.exp(rng.normal(0, options.weightError ?? 0)))
    const total = raw.reduce((a, b) => a + b, 0)
    return { ...s, weights: raw.map((w) => w / total) }
  })
  const engine = new SimulatedEngine(believed, traits.grade, options)

  const bias = SUBJECTS.map(() => rng.normal(0, options.subjectBias ?? 0))
  const make = (skill: Skill, level: (guess: number) => number) => {
    const guess = makeFormat(skill, rng)
    const item = makeItem(skill, level(guess), guess, rng, options.silent)
    item.trueLevel += bias[skill.subject]
    return item
  }

  /** Around the planned item, one step apart: -1, 1, -2, 2. */
  const othersFor = (skill: Skill) =>
    Array.from({ length: (options.itemsPerCheck ?? 1) - 1 }, (_, i) =>
      make(skill, () => skill.level + ITEM_STEP * Math.ceil((i + 1) / 2) * (i % 2 ? 1 : -1)),
    )

  const placementErrors: number[] = []
  const placementItems: number[] = []
  const placementConfident: number[] = []
  for (const subject of PLACED) {
    // A bank like the real one: several items per skill, at difficulties fixed by their authors.
    const bank = SKILLS.filter((skill) => skill.subject === subject).flatMap((skill) =>
      Array.from({ length: BANK_ITEMS_PER_SKILL }, () => {
        const item = make(skill, () => skill.level + rng.normal(0, 0.3))
        // Placement is read aloud, except where reading is what it measures.
        item.needsReading = subject === 1
        return item
      }),
    )
    engine.place(subject, bank, (item) => learner.answer(item as Item, 0, false))
    const placed = engine.placement(subject)!
    placementErrors.push(placed.ability - learner.subjectLevel(subject))
    placementItems.push(placed.items)
    placementConfident.push(placed.uncertainty <= PLACEMENT_DELIVERY.standardError ? 1 : 0)
  }
  engine.takeInventory((type) => (options.randomInventory ? 1 + rng.int(5) : learner.rate(type)))

  const coverageStart = engine.coverage(0)
  const tracks = { baseline: 0, stretch: 0, exploration: 0 }
  const success: number[] = []
  let open = 0
  let openBaseline = 0
  let secured = 0
  let securedBaseline = 0
  let gap = 0
  let hearsAll = false
  let offered = 0
  let items = 0
  let longestGap = 0
  let above = 0
  let day = 0
  for (let week = 0; week < weeks; week++) {
    let right = 0
    let answered = 0
    for (let d = 0; d < DAYS_PER_WEEK; d++) {
      day = week * 7 + d + 1
      for (const planned of engine.planDay(day)) {
        const unfinished = engine.coverage(day) < 0.8
        const track = planned.kind as Track
        let picked: { course?: string; activity: string; subject: string } = planned
        if (planned.offer) {
          const subjects = planned.offer.map(({ subject }) => Number(subject.slice(1)))
          const chosen = learner.choose(subjects)
          engine.observeChoice(subjects, chosen, day)
          picked = planned.offer[subjects.indexOf(chosen)]
        }
        const skill = SKILLS[skillOf(picked.activity)]
        tracks[track]++
        if (unfinished) {
          open++
          if (track === 'baseline') openBaseline++
        } else {
          secured++
          if (track === 'baseline') securedBaseline++
        }
        gap = track === 'baseline' ? 0 : gap + 1
        longestGap = Math.max(longestGap, gap)
        if (track === 'stretch' && skill.grade > traits.grade) above++
        engine.begin(track)
        /** A no lasts until the end of the activity. */
        let declined = false
        for (let i = 0; i < ITEMS_PER_ACTIVITY; i++) {
          let item: Item
          if (options.itemsPerCheck) {
            const planned = make(skill, () => skill.level)
            const picked = engine.pick(planned, othersFor(skill))
            item = picked.item as Item
            if (picked.hint) {
              item.level -= COACH.givenHint
              item.trueLevel -= COACH.givenHint
            }
          } else item = make(skill, (guess) => engine.itemLevel(skill.id, guess))
          if (options.offers && item.needsReading) {
            if (hearsAll) item.needsReading = false
            else if (!declined && engine.offersReading(item)) {
              offered++
              hearsAll = rng.chance(options.offers.always)
              declined = !hearsAll && !rng.chance(options.offers.once)
              item.needsReading = declined
            }
          }
          items++
          const score = learner.answer(item, day, true)
          engine.observe(item, score, day)
          // Lessons offer a second try. Success is measured on the first.
          if (options.itemsPerCheck && !score)
            engine.observe(item, learner.answer(item, day, false), day, 2)
          right += score
          answered++
        }
        engine.finish(picked, day)
      }
    }
    success.push(right / answered)
  }
  const result: LearnerResult = {
    traits,
    engine,
    learner,
    startAbility,
    placementErrors,
    placementItems,
    placementConfident,
    success,
    tracks,
    baselineWhileOpen: open ? openBaseline / open : 1,
    baselineWhileSecure: secured >= 50 ? securedBaseline / secured : undefined,
    longestGap,
    coverageStart,
    coverageEnd: engine.coverage(day),
    stretchAbove: tracks.stretch ? above / tracks.stretch : 0,
    lastDay: day,
    offered: offered / items,
  }
  return result
}

const slower = (t: LearnerTraits, by: number) => ({ ...t, learningRate: t.learningRate * by })

export function population(count: number, weeks: number, options: Conditions = {}, seed = 1000) {
  const rng = new Rng(seed)
  return Array.from({ length: count }, (_, i) =>
    simulate(slower(randomTraits(rng), options.learning ?? 1), seed + 17 * (i + 1), weeks, options),
  )
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length)
const percentile = (v: number[], p: number) => [...v].sort((a, b) => a - b)[Math.floor(p * (v.length - 1))]

export function rankCorrelation(a: number[], b: number[]): number {
  const ranks = (v: number[]) => v.map((x) => v.filter((y) => y < x).length)
  const x = ranks(a)
  const y = ranks(b)
  const n = a.length
  return 1 - (6 * x.reduce((sum, r, i) => sum + (r - y[i]) ** 2, 0)) / (n * (n * n - 1))
}

/** Share of the required skills the learner can really do. */
function trueCoverage(r: LearnerResult, day: number): number {
  const required = r.engine.required()
  const able = (s: Skill) => (day ? r.learner.ability(s.id, day) : r.startAbility[s.id])
  return required.filter((s) => able(s) >= s.level + Math.log(0.7 / 0.3)).length / required.length
}

export function measure(results: LearnerResult[]) {
  const errors = results.flatMap((r) => r.placementErrors)
  let claimed = 0
  let trueClaims = 0
  let strengthClaims = 0
  let trueStrengths = 0
  const correlations: number[] = []
  const interestFit: number[] = []
  const topFound: number[] = []
  const pathwayFound: number[] = []
  let shown = 0
  for (const r of results) {
    for (const s of SKILLS) {
      const m = r.engine.state(s.id, r.lastDay)
      if (m !== 'proficient' && m !== 'mastered') continue
      claimed++
      if (r.learner.ability(s.id, r.lastDay) >= s.level + Math.log(0.7 / 0.3)) trueClaims++
    }
    const ranked = r.engine.strengths()
    const scores = Array<number>(DIMENSIONS.length).fill(0)
    for (const s of ranked) {
      scores[s.dimension] = s.score
      if (s.confidence >= 0.8) {
        strengthClaims++
        if (r.traits.aptitude[s.dimension] > 0) trueStrengths++
      }
    }
    correlations.push(rankCorrelation(scores, r.traits.aptitude))
    interestFit.push(rankCorrelation(r.engine.interest, r.traits.interest))
    const best = r.traits.aptitude.indexOf(Math.max(...r.traits.aptitude))
    topFound.push(ranked.slice(0, 3).some((s) => s.dimension === best) ? 1 : 0)
    const suggested = r.engine.pathways()
    if (suggested.length) {
      shown++
      const right = rankPathways(
        byName(DIMENSIONS, r.traits.aptitude),
        byName(INTERESTS, r.traits.interest),
        PATHWAYS,
      )[0].pathway.id
      pathwayFound.push(suggested.slice(0, 3).some((p) => p.pathway.id === right) ? 1 : 0)
    }
  }
  const known = results.flatMap((r) =>
    SKILLS.filter((s) => r.engine.alreadyKnown(s.id)).map((s) =>
      r.learner.ability(s.id, r.lastDay) >= s.level + Math.log(0.7 / 0.3) ? 1 : 0,
    ),
  )
  const settled = results.flatMap((r) => r.success.slice(2))
  return {
    placementRmse: Math.sqrt(mean(errors.map((e) => e * e))),
    placementBias: mean(errors),
    placementWithinOne: mean(errors.map((e) => (Math.abs(e) <= 1 ? 1 : 0))),
    placementItemsMean: mean(results.flatMap((r) => r.placementItems)),
    placementConfident: mean(results.flatMap((r) => r.placementConfident)),
    alreadyKnownTrue: mean(known),
    successMean: mean(settled),
    successInBand: mean(settled.map((s) => (s >= 0.7 && s <= 0.85 ? 1 : 0))),
    proficientClaimsTrue: trueClaims / Math.max(1, claimed),
    baselineShareLowest: Math.min(...results.map((r) => r.baselineWhileOpen)),
    baselineShareSecured: mean(results.flatMap((r) => r.baselineWhileSecure ?? [])),
    longestBaselineGap: Math.max(...results.map((r) => r.longestGap)),
    coverageStart: mean(results.map((r) => r.coverageStart)),
    coverageEnd: mean(results.map((r) => r.coverageEnd)),
    coverageTrueStart: mean(results.map((r) => trueCoverage(r, 0))),
    coverageTrueEnd: mean(results.map((r) => trueCoverage(r, r.lastDay))),
    coverageGainLow: percentile(
      results.map((r) => r.coverageEnd - r.coverageStart),
      0.1,
    ),
    stretchAbove: mean(results.map((r) => r.stretchAbove)),
    strengthCorrelation: mean(correlations),
    topStrengthInTopThree: mean(topFound),
    strengthClaims: strengthClaims / results.length,
    strengthClaimsTrue: trueStrengths / Math.max(1, strengthClaims),
    interestCorrelation: mean(interestFit),
    pathwaysShown: shown / results.length,
    bestPathwayInTopThree: mean(pathwayFound),
  }
}

/**
 * How much reading difficulty alone lowers the engine's estimate of hands-on skills, in logits.
 * Each learner is simulated twice, with and without the difficulty. Compares the error of the estimates, because
 * the two runs may practice different skills.
 */
export function readingPenalty(count: number, weeks: number, options: Conditions = {}): number {
  const rng = new Rng(5)
  const error = (r: LearnerResult) =>
    mean(
      SKILLS.filter((s) => s.subject === 4 && r.engine.estimate(s.id).attempts > 0).map(
        (s) => r.engine.estimate(s.id).ability - r.learner.ability(s.id, r.engine.lastDay(s.id)),
      ),
    )
  return mean(
    Array.from({ length: count }, (_, i) => {
      const traits = randomTraits(rng)
      const level = (readingDifficulty: number) =>
        error(simulate({ ...traits, readingDifficulty }, 31 * i + 9, weeks, options))
      return level(0) - level(1.5)
    }),
  )
}
