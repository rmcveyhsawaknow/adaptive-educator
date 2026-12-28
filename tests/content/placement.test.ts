import { describe, expect, it } from 'vitest'
import { readContentFolder } from '../../scripts/content-files'
import { guessChance } from '../../src/app/assessment/score'
import { logistic } from '../../src/engine/evidence'
import { Mastery } from '../../src/engine/mastery'
import {
  createPlacementChooser,
  estimateAbility,
  PLACEMENT_DELIVERY,
  placementStart,
} from '../../src/engine/placement'
import type { EngineState } from '../../src/engine/records'
import { GRADE_LEVEL, LAST_GRADE } from '../../src/engine/scale'
import { SkillGraph } from '../../src/engine/skill-graph'
import type { Item } from '../../src/schema/content'
import { validateContent } from '../../src/schema/validate'
import { Rng } from '../engine/sim/rng'

const { library, problems } = validateContent(readContentFolder('content'))
const graph = new SkillGraph([...library.skills.values()].flatMap((file) => file.skills))
const banks = [...library.banks.values()].filter(({ id }) => id.startsWith('placement-'))

const BANDS = {
  'k-2': [0, 2],
  '3-5': [3, 5],
  '6-8': [6, 8],
  '9-12': [9, 12],
  'college-career': [13, 16],
} as const
// After grade 12 a bank is welcome, but not required.
const bands = ['k-2', '3-5', '6-8', '9-12'] as const

/** Issue #47 asks for 40 items in every grade band of these. */
const CORE = ['math', 'ela', 'science', 'social-studies']
const SUBJECTS = [...CORE, 'geography', 'practical']

const bankOf = (subject: string, band: string) =>
  banks.find((bank) => bank.subject === subject && bank.gradeBand === band)
/** One placement joins the items of every grade. */
const itemsOf = (subject: string) =>
  banks.filter((bank) => bank.subject === subject).flatMap((b) => b.items)

describe('placement banks', () => {
  it('are valid', () => {
    expect(problems.filter(({ file }) => file.startsWith('banks/'))).toEqual([])
  })

  it.each(CORE.flatMap((subject) => bands.map((band) => [subject, band])))(
    'hold at least 40 %s items for %s',
    (subject, band) => {
      expect(bankOf(subject, band)?.items.length).toBeGreaterThanOrEqual(40)
    },
  )

  it.each([...CORE, 'geography'])('ask about every %s skill in the band of its grade', (subject) => {
    for (const band of bands) {
      const [low, high] = BANDS[band]
      const inBand = graph.skills.filter(
        ({ id, grade }) => id.startsWith(`${subject}.`) && grade >= low && grade <= high,
      )
      const asked = new Set(bankOf(subject, band)?.items.map(({ skills }) => skills[0]))
      expect(inBand.map(({ id }) => id).filter((id) => !asked.has(id))).toEqual([])
      expect([...asked].filter((id) => !inBand.some((skill) => skill.id === id))).toEqual([])
    }
  })

  it('stay in one subject, with item ids that are unique across its bands', () => {
    for (const subject of SUBJECTS) {
      const items = itemsOf(subject)
      expect(items.filter(({ skills }) => !skills.every((id) => id.startsWith(`${subject}.`)))).toEqual([])
      expect(new Set(items.map(({ id }) => id)).size).toBe(items.length)
      expect(new Set(items.map(({ id, explanation, ...item }) => JSON.stringify(item))).size).toBe(
        items.length,
      )
    }
  })

  it('keep the difficulty near the level of the grade band', () => {
    for (const bank of banks) {
      const [low, high] = BANDS[bank.gradeBand as keyof typeof BANDS]
      for (const { id, difficulty } of bank.items) {
        expect(difficulty, `${bank.id} ${id}`).toBeGreaterThanOrEqual(GRADE_LEVEL[low]! - 1)
        expect(difficulty, `${bank.id} ${id}`).toBeLessThanOrEqual(GRADE_LEVEL[high]! + 1)
      }
    }
  })

  it('spread the right answers over the options', () => {
    for (const subject of SUBJECTS) {
      const choices = itemsOf(subject).filter((item) => item.type === 'choice' && item.options.length === 3)
      for (const id of ['a', 'b', 'c']) {
        const share = choices.filter((item) => item.type === 'choice' && item.answer === id).length
        expect(share / choices.length, `${subject}, option ${id}`).toBeGreaterThan(0.2)
        expect(share / choices.length, `${subject}, option ${id}`).toBeLessThan(0.45)
      }
    }
  })

  it('do not give the answer away by its length', () => {
    for (const subject of [...CORE, 'geography']) {
      const choices = itemsOf(subject).flatMap((item) => (item.type === 'choice' ? [item] : []))
      const telling = choices.filter(({ options, answer }) => {
        const length = (o: (typeof options)[number]) => o.text?.length ?? 0
        const right = length(options.find(({ id }) => id === answer)!)
        const other = Math.max(...options.filter(({ id }) => id !== answer).map(length))
        return right > 1.35 * other && right - other > 8
      })
      expect(telling.length / choices.length, subject).toBeLessThan(0.15)
    }
  })

  it('show no feedback, because a placement never says right or wrong', () => {
    const withFeedback = banks
      .flatMap(({ items }) => items)
      .filter(
        (item) =>
          (item.type === 'choice' && item.options.some(({ feedback }) => feedback)) ||
          (item.type === 'numeric' && item.mistakes),
      )
    expect(withFeedback).toEqual([])
  })
})

describe('hands-on reasoning items', () => {
  const items = itemsOf('practical')

  it('put the question in a picture and a short sentence, so that reading level matters little', () => {
    for (const { id, image, prompt } of items) {
      expect(image?.alt.length, id).toBeGreaterThan(40)
      expect(prompt.split(' ').length, id).toBeLessThanOrEqual(30)
    }
  })

  it('cover spatial, mechanical and procedural reasoning', () => {
    const strongest = items.map(({ skills }) => {
      const weights = Object.entries(graph.get(skills[0]!)!.aptitudes)
      return weights.sort(([, a], [, b]) => b! - a!)[0]![0]
    })
    for (const aptitude of ['spatial', 'mechanical', 'procedural'])
      expect(strongest.filter((name) => name === aptitude).length, aptitude).toBeGreaterThanOrEqual(8)
  })
})

/** Sits one placement. The learner answers by the true level, and guesses otherwise. */
function sit(subject: string, grade: number, truth: number, rng: Rng) {
  const state: EngineState = { mastery: [], records: { start: { grade } } }
  const { minItems, maxItems, standardError: enough } = PLACEMENT_DELIVERY
  const choose = createPlacementChooser<Item>({
    graph,
    state,
    activity: `placement-${subject}`,
    guessOf: guessChance,
    now: () => 0,
  })
  const items = itemsOf(subject)
  const answered: Parameters<typeof choose>[1][number][] = []
  for (;;) {
    const left = items.filter((item) => !answered.some((entry) => entry.item === item))
    const { item, standardError } = choose(left, answered, 0)
    if (!item || answered.length === maxItems || (answered.length >= minItems && standardError <= enough)) {
      const start = placementStart(graph, new Mastery(graph, state), state, subject, 0)
      const { ability } = estimateAbility(
        start,
        answered.map(({ item, score }) => ({
          item: item.id,
          domain: '',
          difficulty: item.difficulty,
          guess: guessChance(item),
          score,
        })),
      )
      return { error: ability - truth, standardError, items: answered.map((entry) => entry.item) }
    }
    const guess = guessChance(item)
    const right = rng.chance(guess + (1 - guess) * logistic(truth - item.difficulty))
    answered.push({ item, score: right ? 1 : 0, answer: { hints: 0, readAloud: true } })
  }
}

describe('a simulated placement with these items', () => {
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length

  it.each(SUBJECTS)('finds the level of learners in every grade in %s', (subject) => {
    const rng = new Rng(47)
    const runs = GRADE_LEVEL.slice(0, LAST_GRADE + 1).flatMap((level, grade) =>
      Array.from({ length: 30 }, () => ({ grade, ...sit(subject, grade, level + rng.normal(), rng) })),
    )
    const errors = runs.map(({ error }) => error)
    // The true levels lie 1 logit around the start. The checks must come clearly closer than that.
    expect(Math.sqrt(mean(errors.map((e) => e * e)))).toBeLessThan(0.75)
    expect(Math.abs(mean(errors))).toBeLessThan(0.12)
    // The uncertainty starts at 1.5.
    expect(mean(runs.map(({ standardError }) => standardError))).toBeLessThan(0.8)
  })

  it.each(CORE)('is nearly sure enough to stop early from grade 3 up in %s', (subject) => {
    const rng = new Rng(48)
    const runs = GRADE_LEVEL.slice(3, LAST_GRADE + 1).flatMap((level, i) =>
      Array.from({ length: 30 }, () => sit(subject, i + 3, level + rng.normal(), rng)),
    )
    expect(mean(runs.map(({ standardError }) => standardError))).toBeLessThan(0.72)
  })
})
