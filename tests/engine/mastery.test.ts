import { describe, expect, it } from 'vitest'
import type { LearningEvent } from '../../src/engine/events'
import { weigh } from '../../src/engine/evidence'
import { countedScore, MASTERY, Mastery } from '../../src/engine/mastery'
import type { EngineState } from '../../src/engine/records'
import { SkillGraph, type SkillNode } from '../../src/engine/skill-graph'

type Answer = Extract<LearningEvent, { verb: 'answered' }>

const DAY = 86_400_000
const noon = (day: number) => new Date(2026, 0, 1 + day, 12).getTime()

const node = (id: string, prerequisites: string[], aptitudes: SkillNode['aptitudes']): SkillNode => ({
  id,
  name: id,
  grade: 5,
  prerequisites,
  standards: [{ framework: 'test', code: id }],
  aptitudes,
  baseline: true,
})
const graph = new SkillGraph([
  node('m.a.first', [], { quantitative: 1 }),
  node('m.a.second', ['m.a.first'], { quantitative: 1 }),
  node('m.a.third', ['m.a.second'], { quantitative: 1 }),
  node('e.a.read', [], { verbal: 0.8, creative: 0.2 }),
  node('w.a.saw', [], { mechanical: 1 }),
])
const start: EngineState = { mastery: [], records: { start: { grade: 5 } } }

const answer = (over: Partial<Answer> = {}): Answer => ({
  time: noon(0),
  verb: 'answered',
  type: 'lesson',
  activity: 'a',
  object: 'i',
  skills: ['m.a.second'],
  difficulty: 0,
  guess: 0,
  score: 1,
  hints: 0,
  attempt: 1,
  seconds: 20,
  readAloud: true,
  modality: 'read',
  ...over,
})

/** Mastery after these answers, one per call, on the days given. */
function after(...answers: Partial<Answer>[]): Mastery {
  const mastery = new Mastery(graph, start)
  answers.forEach((over) => mastery.answer(answer(over)))
  return mastery
}
const times = (count: number, over: Partial<Answer> = {}) => Array.from({ length: count }, () => over)
/** Enough right answers on hard items to be proficient. */
const strong = (over: Partial<Answer> = {}) => times(10, { difficulty: 2, ...over })

describe('weighing an answer', () => {
  it('follows the formulas of the specification', () => {
    expect(weigh(0, 0, 0, 1)).toEqual({ expected: 0.5, pull: 0.5, information: 0.25 })
    const guessed = weigh(0, 0, 0.25, 1)
    expect(guessed.expected).toBeCloseTo(0.625)
    expect(guessed.pull).toBeCloseTo((0.375 * 0.5) / 0.625)
    expect(guessed.information).toBeCloseTo((0.375 / 0.625) * 0.25)
  })

  it('counts help, second tries and "not learned yet" by the rules', () => {
    expect(countedScore(answer())).toBe(1)
    expect(countedScore(answer({ hints: 1 }))).toBe(0.5)
    expect(countedScore(answer({ hints: 1, score: 0.2 }))).toBe(0.2)
    expect(countedScore(answer({ attempt: 2 }))).toBe(0.5)
    expect(countedScore(answer({ attempt: 2, score: 0 }))).toBeUndefined()
    expect(countedScore(answer({ attempt: 3 }))).toBeUndefined()
    expect(countedScore(answer({ notLearned: true, guess: 0.25 }))).toBe(0)
    expect(countedScore(answer({ notLearned: true, attempt: 2 }))).toBeUndefined()
  })
})

describe('the estimate', () => {
  it('starts at the learner grade with a wide uncertainty', () => {
    const { ability, uncertainty, attempts } = new Mastery(graph, start).get('m.a.first')
    expect([ability, attempts]).toEqual([0, 0])
    expect(uncertainty).toBeCloseTo(Math.sqrt(1.5 ** 2 + 0.5 ** 2))
    expect(
      new Mastery(graph, { mastery: [], records: { start: { grade: 2 } } }).get('m.a.first').ability,
    ).toBe(-2.1)
  })

  it('matches one update worked by hand', () => {
    const { ability, uncertainty } = after({}).get('m.a.second')
    const known = 1 / (1 + Math.exp(-0.04))
    const variance = 1 / (1 / (2.5 + 0.01) + known * (1 - known))
    expect(uncertainty ** 2).toBeCloseTo(variance, 10)
    expect(ability).toBeCloseTo(0.04 + variance * (1 - known), 10)
  })

  it('moves less as evidence builds up, and less for a likely guess', () => {
    const step = (count: number) =>
      after(...times(count + 1)).get('m.a.second').ability -
      after(...times(count)).get('m.a.second').ability
    expect(step(8)).toBeLessThan(step(0) / 3)
    expect(after({ guess: 0.25 }).get('m.a.second').ability).toBeLessThan(
      after({}).get('m.a.second').ability,
    )
  })

  it('shares one answer between its skills', () => {
    const one = after({ skills: ['m.a.first'] }).get('m.a.first')
    const both = after({ skills: ['m.a.first', 'w.a.saw'] })
    expect(both.get('m.a.first').information).toBeCloseTo(one.information / 2)
    expect(both.get('w.a.saw').ability).toBeCloseTo(both.get('m.a.first').ability)
    expect(both.get('m.a.first').ability).toBeLessThan(one.ability)
  })

  it('does not depend on the order of skills that build on each other', () => {
    for (const score of [0, 1]) {
      const both = (...skills: string[]) => after({ skills, score })
      const [one, other] = [both('m.a.first', 'm.a.second'), both('m.a.second', 'm.a.first')]
      for (const id of ['m.a.first', 'm.a.second']) expect(one.get(id)).toEqual(other.get(id))
      expect(one.get('m.a.first').ability).toBe(one.get('m.a.second').ability)
    }
  })

  it('ignores skills that have left the graph', () => {
    expect(after({ skills: ['m.a.gone'] }).changes()).toEqual([])
  })
})

describe('spread to neighbors', () => {
  it('lifts prerequisites on success and lowers what builds on it on failure', () => {
    const up = after({})
    const gain = up.get('m.a.second').ability
    expect(up.get('m.a.first').ability).toBeCloseTo(0.3 * gain)
    expect(up.get('m.a.third').ability).toBe(0)
    const down = after({ score: 0 })
    expect(down.get('m.a.first').ability).toBe(0)
    expect(down.get('m.a.third').ability).toBeCloseTo(0.3 * down.get('m.a.second').ability)
  })

  it('never makes a claim, and never touches a skill with answers of its own', () => {
    const mastery = after(...times(40, { difficulty: 3 }))
    expect(mastery.get('m.a.first').ability).toBeGreaterThan(1)
    expect(mastery.state('m.a.first', noon(0))).toBe('not-started')
    expect(mastery.isSecure('m.a.first', noon(0))).toBe(false)
    const own = after({ skills: ['m.a.first'] }).get('m.a.first').ability
    expect(after({ skills: ['m.a.first'] }, {}).get('m.a.first').ability).toBe(own)
  })
})

describe('states', () => {
  const state = (mastery: Mastery, day = 0) => mastery.state('m.a.second', noon(day))

  it('goes from not started to learning to proficient', () => {
    expect(state(after())).toBe('not-started')
    expect(state(after({}))).toBe('learning')
    expect(state(after(...strong()))).toBe('proficient')
  })

  it('needs four answers, however sure the estimate is', () => {
    const mastery = new Mastery(graph, start)
    mastery.seed(['m.a.second'], 5, 0.1, noon(0))
    times(3).forEach(() => mastery.answer(answer()))
    expect(state(mastery)).toBe('learning')
    mastery.answer(answer())
    expect(state(mastery)).toBe('proficient')
  })

  it('needs success on two days to be mastered', () => {
    const day = (n: number) => strong({ difficulty: 3, time: noon(n) })
    expect(state(after(...day(0), ...day(0)))).toBe('proficient')
    expect(state(after(...day(0), ...day(1)), 1)).toBe('mastered')
  })

  it('counts a day once, also when it began with a miss', () => {
    const days = (...answers: Partial<Answer>[]) => after(...answers).get('m.a.second').successDays
    expect(days({ score: 0 }, {}, {})).toBe(1)
    expect(days({ score: 0 }, {}, { time: noon(1) })).toBe(2)
    expect(days({ score: 0.6 })).toBe(0)
  })

  it('counts a skill as already known only from placement', () => {
    const mastery = new Mastery(graph, start)
    expect(mastery.isSecure('m.a.first', noon(0))).toBe(false)
    mastery.seed(['m.a.first'], 3, 0.7, noon(0))
    expect(mastery.alreadyKnown('m.a.first')).toBe(true)
    expect(mastery.isSecure('m.a.first', noon(400))).toBe(true)
    mastery.answer(answer({ skills: ['m.a.first'] }))
    expect(mastery.isSecure('m.a.first', noon(0))).toBe(true)
    times(8).forEach(() => mastery.answer(answer({ skills: ['m.a.first'], score: 0 })))
    expect(mastery.isSecure('m.a.first', noon(0))).toBe(false)
    mastery.seed(['m.a.first'], 1.5, 0.7, noon(0))
    expect(mastery.alreadyKnown('m.a.first')).toBe(false)
  })
})

describe('forgetting and review', () => {
  it('halves recall every half-life', () => {
    const mastery = after({})
    expect(mastery.recall('m.a.second', noon(0))).toBe(1)
    expect(mastery.recall('m.a.second', noon(0) + 7 * DAY)).toBeCloseTo(0.5)
    expect(mastery.recall('m.a.first', noon(50))).toBe(1)
  })

  it('schedules a proficient skill once recall drops below 0.8', () => {
    const mastery = after(...strong())
    const due = mastery.reviewAt('m.a.second')!
    expect((due - noon(0)) / DAY).toBeCloseTo(7 * Math.log2(1 / 0.8))
    expect(mastery.dueForReview(due - 1000)).toEqual([])
    expect(mastery.dueForReview(due + 1000).map((s) => s.id)).toEqual(['m.a.second'])
    expect(mastery.state('m.a.second', due + 1000)).toBe('needs-review')
    expect(mastery.isSecure('m.a.second', due + 1000)).toBe(true)
  })

  it('lists the least remembered skill first, and never one that is still being learned', () => {
    const mastery = after(
      ...strong({ skills: ['m.a.first'], time: noon(2) }),
      ...strong({ skills: ['w.a.saw'], time: noon(0) }),
      { skills: ['e.a.read'], time: noon(0) },
    )
    expect(mastery.dueForReview(noon(9)).map((s) => s.id)).toEqual(['w.a.saw', 'm.a.first'])
  })

  it('remembers for longer after a late success, and for less after a miss', () => {
    const halfLife = (...answers: Partial<Answer>[]) => after(...answers).get('m.a.second').halfLife
    expect(halfLife({}, {})).toBe(7)
    expect(halfLife({}, { time: noon(7) })).toBeCloseTo(7 * 2.2)
    expect(halfLife({}, { time: noon(7), score: 0 })).toBeCloseTo(7 * 0.6)
    expect(halfLife({}, ...[1, 2, 3, 4, 5].map((d) => ({ time: noon(d), score: 0 })))).toBe(3)
  })

  it('recovers when the clock was a year ahead', () => {
    const days = [1, 2, 3].map((d) => ({ time: noon(d), difficulty: 3 }))
    const mastery = after({ time: noon(365) }, ...days, ...days)
    expect(mastery.recall('m.a.second', noon(3) + 7 * DAY)).toBeLessThan(0.9)
    expect(mastery.get('m.a.second').successDays).toBeGreaterThanOrEqual(3)
  })

  it('starts fading again from a new placement', () => {
    const mastery = after({})
    mastery.seed(['m.a.second'], 1, 0.6, noon(100))
    const { uncertainty, updated } = mastery.get('m.a.second')
    expect(uncertainty).toBeLessThan(0.6)
    expect(updated).toBe(noon(100))
  })

  it('keeps what practice showed when a placement says otherwise', () => {
    const mastery = after(...strong(), ...strong({ time: noon(1) }))
    const before = mastery.get('m.a.second').ability
    mastery.seed(['m.a.second', 'm.a.first'], -2, 0.8, noon(1))
    const { ability, startAbility } = mastery.get('m.a.second')
    expect(ability).toBeLessThan(before)
    expect(ability).toBeGreaterThan((before - 2) / 2)
    expect(startAbility).toBe(-2)
    expect(mastery.get('m.a.first').ability).toBe(-2)
  })

  it('grows less certain with time away, not lower', () => {
    const mastery = after(...strong())
    const sure = mastery.confidence('m.a.second', MASTERY.proficient, noon(0))
    expect(mastery.confidence('m.a.second', MASTERY.proficient, noon(200))).toBeLessThan(sure)
    expect(mastery.get('m.a.second').ability).toBe(after(...strong()).get('m.a.second').ability)
  })
})

describe('text the learner may not be able to read', () => {
  const saw = { skills: ['w.a.saw'], score: 0, readAloud: false }
  const weakReader = times(6, { skills: ['e.a.read'], score: 0, readAloud: false })

  it('does not count against a hands-on skill', () => {
    expect(after(...weakReader, saw).get('w.a.saw').attempts).toBe(0)
    expect(after(...weakReader, { ...saw, readAloud: true }).get('w.a.saw').attempts).toBe(1)
  })

  it('does not count for a hands-on skill either, so guesses cannot pass for skill', () => {
    const guesses = times(40, { ...saw, score: 1, guess: 1 / 3 })
    expect(after(...weakReader, ...guesses).get('w.a.saw').attempts).toBe(0)
  })

  // Half right on work of their grade.
  const onGrade = Array.from({ length: 12 }, (_, i) => ({ skills: ['e.a.read'], score: i % 2 }))

  it('counts for a reader on grade level, a little less than what was heard', () => {
    expect(Math.abs(after(...onGrade).readingLevel())).toBeLessThan(0.4)
    for (const score of [0, 1]) {
      const [silent, heard] = [false, true].map((readAloud) =>
        after(...onGrade, { ...saw, score, readAloud }).get('w.a.saw'),
      )
      expect(silent!.attempts).toBe(1)
      expect(Math.sign(silent!.ability)).toBe(score ? 1 : -1)
      expect(Math.abs(silent!.ability)).toBeLessThan(Math.abs(heard!.ability))
    }
  })

  it('offers to read aloud only when the text may be in the way', () => {
    // Nothing is known about how they read.
    expect(after(saw).offersReading(['w.a.saw'])).toBe(false)
    const weak = after(...weakReader)
    expect(weak.offersReading(['w.a.saw'])).toBe(true)
    // There, reading is what is measured.
    expect(weak.offersReading(['e.a.read'])).toBe(false)
    expect(weak.offersReading(['w.a.saw', 'e.a.read'])).toBe(false)
    expect(weak.offersReading(['not.in.graph'])).toBe(false)
    const strong = after(...times(12, { skills: ['e.a.read'], score: 1, readAloud: false }))
    expect(strong.offersReading(['w.a.saw'])).toBe(false)
  })

  it('leads to the same estimate as what was heard, with more answers', () => {
    // Right 6 times in 10, which is under the bar.
    const work = (readAloud: boolean) =>
      Array.from({ length: 100 }, (_, i) => ({ ...saw, readAloud, score: i % 5 < 3 ? 1 : 0 }))
    const [silent, heard] = [false, true].map((readAloud) => after(...onGrade, ...work(readAloud)))
    expect(Math.abs(silent!.get('w.a.saw').ability - heard!.get('w.a.saw').ability)).toBeLessThan(0.2)
    expect(silent!.state('w.a.saw', noon(0))).toBe('learning')
  })

  it('corrects an estimate that is too high', () => {
    const mastery = after(...onGrade)
    mastery.seed(['w.a.saw'], 3, 0.6, noon(0))
    for (let i = 0; i < 20; i++) mastery.answer(answer(saw))
    expect(mastery.get('w.a.saw').ability).toBeLessThan(1)
  })

  it('counts when the learner reads well, or reading has not been measured', () => {
    expect(after(saw).get('w.a.saw').attempts).toBe(1)
    const strongReader = strong({ skills: ['e.a.read'], difficulty: 3 })
    expect(after(...strongReader, saw).get('w.a.saw').attempts).toBe(1)
  })

  it('always counts for reading itself', () => {
    expect(after(...weakReader).get('e.a.read').attempts).toBe(6)
  })
})

describe('placement', () => {
  it('leaves evidence without changing the estimate', () => {
    const mastery = new Mastery(graph, start)
    const before = mastery.get('m.a.second').ability
    mastery.notePlacement(answer({ type: 'placement' }), 0.5)
    const { ability, attempts, information, weighted } = mastery.get('m.a.second')
    const direct = weigh(0.5, 0, 0, 1)
    expect([ability, attempts]).toEqual([before, 0])
    expect(information).toBeCloseTo(direct.information)
    expect(weighted).toBeCloseTo(direct.information * 0.5 + direct.pull)
  })
})
