import { Rng } from './rng'

/** The synthetic curriculum the simulated learners study. It has the shape of the real one, not its content. */

export const DIMENSIONS = [
  'verbal',
  'quantitative',
  'spatial',
  'mechanical',
  'procedural',
  'scientific',
  'creative',
  'social',
] as const
export type Dimension = (typeof DIMENSIONS)[number]

export const RIASEC = ['R', 'I', 'A', 'S', 'E', 'C'] as const

/** Difficulty of on-grade work in logits, kindergarten to grade 12. Zero is grade 5. Growth shrinks with age. */
export const GRADE_LEVEL = [-4.3, -3.1, -2.1, -1.3, -0.6, 0, 0.5, 0.95, 1.35, 1.7, 2, 2.3, 2.6]

export interface Skill {
  id: number
  subject: number
  grade: number
  /** Authored difficulty in logits. */
  level: number
  /** One weight per dimension, summing to 1. */
  weights: number[]
  prerequisites: number[]
  baseline: boolean
}

export interface Subject {
  name: string
  baseline: boolean
  weights: Partial<Record<Dimension, number>>
  /** How much the subject appeals to each interest type, R I A S E C. */
  interest: number[]
}

export const SUBJECTS: Subject[] = [
  {
    name: 'math',
    baseline: true,
    weights: { quantitative: 0.75, spatial: 0.15, procedural: 0.1 },
    interest: [0, 1, 0, 0, 0, 0.6],
  },
  {
    name: 'language arts',
    baseline: true,
    weights: { verbal: 0.8, creative: 0.2 },
    interest: [0, 0, 1, 0.5, 0.3, 0],
  },
  {
    name: 'science',
    baseline: true,
    weights: { scientific: 0.7, quantitative: 0.2, procedural: 0.1 },
    interest: [0.3, 1, 0, 0, 0, 0],
  },
  {
    name: 'social studies',
    baseline: true,
    weights: { verbal: 0.5, social: 0.5 },
    interest: [0, 0.3, 0, 1, 0.6, 0],
  },
  {
    name: 'workshop',
    baseline: false,
    weights: { mechanical: 0.45, procedural: 0.3, spatial: 0.25 },
    interest: [1, 0.2, 0, 0, 0, 0.4],
  },
  {
    name: 'design',
    baseline: false,
    weights: { creative: 0.65, spatial: 0.35 },
    interest: [0.3, 0, 1, 0, 0.2, 0],
  },
  {
    name: 'teamwork',
    baseline: false,
    weights: { social: 0.8, verbal: 0.2 },
    interest: [0, 0, 0, 1, 1, 0],
  },
]

export type PathwayFamily = 'trade' | 'technical' | 'advanced'

export interface Pathway {
  name: string
  family: PathwayFamily
  aptitude: Partial<Record<Dimension, number>>
  interest: number[]
}

export const PATHWAYS: Pathway[] = [
  {
    name: 'welding',
    family: 'trade',
    aptitude: { mechanical: 1, procedural: 0.8, spatial: 0.6 },
    interest: [1, 0, 0.2, 0, 0, 0.3],
  },
  {
    name: 'electrical',
    family: 'trade',
    aptitude: { mechanical: 0.8, procedural: 1, scientific: 0.4 },
    interest: [1, 0.4, 0, 0, 0, 0.5],
  },
  {
    name: 'carpentry',
    family: 'trade',
    aptitude: { spatial: 1, mechanical: 0.8, creative: 0.3 },
    interest: [1, 0, 0.5, 0, 0, 0.2],
  },
  {
    name: 'computing',
    family: 'technical',
    aptitude: { quantitative: 0.8, procedural: 1 },
    interest: [0.4, 1, 0, 0, 0, 0.8],
  },
  {
    name: 'health technician',
    family: 'technical',
    aptitude: { scientific: 0.8, social: 0.8, procedural: 0.6 },
    interest: [0.5, 0.5, 0, 1, 0, 0.3],
  },
  {
    name: 'digital design',
    family: 'technical',
    aptitude: { creative: 1, spatial: 0.8 },
    interest: [0.3, 0, 1, 0, 0.3, 0],
  },
  {
    name: 'mathematics and physics',
    family: 'advanced',
    aptitude: { quantitative: 1, scientific: 0.7, verbal: 0.2 },
    interest: [0, 1, 0.2, 0, 0, 0.2],
  },
  {
    name: 'law and humanities',
    family: 'advanced',
    aptitude: { verbal: 1, social: 0.5, quantitative: 0.2 },
    interest: [0, 0.6, 0.6, 0.5, 0.8, 0],
  },
  {
    name: 'life sciences',
    family: 'advanced',
    aptitude: { scientific: 1, verbal: 0.4, quantitative: 0.4 },
    interest: [0.1, 1, 0, 0.6, 0, 0],
  },
]

export const vector = (weights: Partial<Record<Dimension, number>>): number[] =>
  DIMENSIONS.map((d) => weights[d] ?? 0)

const SKILLS_PER_GRADE = 3

export function buildSkills(seed: number): Skill[] {
  const rng = new Rng(seed)
  const skills: Skill[] = []
  SUBJECTS.forEach((subject, s) => {
    let previous: number[] = []
    for (let grade = 0; grade < GRADE_LEVEL.length; grade++) {
      const current: number[] = []
      for (let k = 0; k < SKILLS_PER_GRADE; k++) {
        // Skills in one subject lean on its dimensions in different proportions.
        const raw = vector(subject.weights).map((w) => (w ? w * Math.exp(rng.normal(0, 0.5)) : 0))
        const total = raw.reduce((a, b) => a + b, 0)
        const id = skills.length
        skills.push({
          id,
          subject: s,
          grade,
          level: GRADE_LEVEL[grade] + (k - 1) * 0.15,
          weights: raw.map((w) => w / total),
          prerequisites: previous.length ? [previous[k]] : [],
          baseline: subject.baseline,
        })
        current.push(id)
      }
      previous = current
    }
  })
  return skills
}

export interface Item {
  skill: number
  /** Difficulty the author gave it. The engine sees only this. */
  level: number
  /** Difficulty learners really meet. Authors are not exact. */
  trueLevel: number
  /** Chance of a right answer by guessing: 1 / options, or 0 for a typed or hands-on answer. */
  guess: number
  /** True when nobody reads the item aloud. */
  needsReading: boolean
  /** Reading level the text asks for, in logits. */
  readingLevel: number
}

export const AUTHOR_ERROR = 0.5

/** What the engine is told about an item: everything except how hard it really is. */
export type VisibleItem = Omit<Item, 'trueLevel'>

/** Picks the answer format. Workshop tasks are hands-on, so they cannot be guessed. */
export function makeFormat(skill: Skill, rng: Rng): number {
  return SUBJECTS[skill.subject].name !== 'workshop' && rng.chance(0.6) ? 0.25 : 0
}

export function makeItem(skill: Skill, wantedLevel: number, guess: number, rng: Rng): Item {
  const level = Math.max(skill.level - 1.5, Math.min(skill.level + 1.5, wantedLevel)) + rng.normal(0, 0.2)
  return {
    skill: skill.id,
    level,
    trueLevel: level + rng.normal(0, AUTHOR_ERROR),
    guess,
    needsReading: rng.chance(0.3),
    readingLevel: GRADE_LEVEL[skill.grade],
  }
}
