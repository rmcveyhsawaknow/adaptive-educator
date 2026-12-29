import type { Catalog } from '../../../src/engine/catalog'
import { INTERESTS } from '../../../src/engine/interests'
import type { PathwayProfile } from '../../../src/engine/pathways'
import { difficultyOf, GRADE_LEVEL, LAST_GRADE, type Challenge } from '../../../src/engine/scale'
import { DIMENSIONS, SkillGraph, type Dimension } from '../../../src/engine/skill-graph'
import { Rng } from './rng'

export { DIMENSIONS, GRADE_LEVEL }

/** The synthetic curriculum the simulated learners study. It has the shape of the real one, not its content. */

export const RIASEC = ['R', 'I', 'A', 'S', 'E', 'C'] as const

export interface Skill {
  id: number
  subject: number
  grade: number
  challenge: Challenge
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

export const PATHWAYS: PathwayProfile[] = [
  {
    id: 'welding',
    family: 'trade',
    aptitudes: { mechanical: 1, procedural: 0.8, spatial: 0.6 },
    interests: { realistic: 1, artistic: 0.2, conventional: 0.3 },
  },
  {
    id: 'electrical',
    family: 'trade',
    aptitudes: { mechanical: 0.8, procedural: 1, scientific: 0.4 },
    interests: { realistic: 1, investigative: 0.4, conventional: 0.5 },
  },
  {
    id: 'carpentry',
    family: 'trade',
    aptitudes: { spatial: 1, mechanical: 0.8, creative: 0.3 },
    interests: { realistic: 1, artistic: 0.5, conventional: 0.2 },
  },
  {
    id: 'computing',
    family: 'technical',
    aptitudes: { quantitative: 0.8, procedural: 1 },
    interests: { realistic: 0.4, investigative: 1, conventional: 0.8 },
  },
  {
    id: 'health technician',
    family: 'technical',
    aptitudes: { scientific: 0.8, social: 0.8, procedural: 0.6 },
    interests: { realistic: 0.5, investigative: 0.5, social: 1, conventional: 0.3 },
  },
  {
    id: 'digital design',
    family: 'technical',
    aptitudes: { creative: 1, spatial: 0.8 },
    interests: { realistic: 0.3, artistic: 1, enterprising: 0.3 },
  },
  {
    id: 'mathematics and physics',
    family: 'advanced',
    aptitudes: { quantitative: 1, scientific: 0.7, verbal: 0.2 },
    interests: { investigative: 1, artistic: 0.2, conventional: 0.2 },
  },
  {
    id: 'law and humanities',
    family: 'advanced',
    aptitudes: { verbal: 1, social: 0.5, quantitative: 0.2 },
    interests: { investigative: 0.6, artistic: 0.6, social: 0.5, enterprising: 0.8 },
  },
  {
    id: 'life sciences',
    family: 'advanced',
    aptitudes: { scientific: 1, verbal: 0.4, quantitative: 0.4 },
    interests: { realistic: 0.1, investigative: 1, social: 0.6 },
  },
]

export const vector = (weights: Partial<Record<Dimension, number>>): number[] =>
  DIMENSIONS.map((d) => weights[d] ?? 0)

const CHALLENGES = ['easier', 'on-grade', 'harder'] as const

export function buildSkills(seed: number): Skill[] {
  const rng = new Rng(seed)
  const skills: Skill[] = []
  SUBJECTS.forEach((subject, s) => {
    let previous: number[] = []
    for (let grade = 0; grade <= LAST_GRADE; grade++) {
      const current: number[] = []
      for (let k = 0; k < CHALLENGES.length; k++) {
        // Skills in one subject lean on its dimensions in different proportions.
        const raw = vector(subject.weights).map((w) => (w ? w * Math.exp(rng.normal(0, 0.5)) : 0))
        const total = raw.reduce((a, b) => a + b, 0)
        const id = skills.length
        skills.push({
          id,
          subject: s,
          grade,
          challenge: CHALLENGES[k],
          level: difficultyOf(grade, CHALLENGES[k]),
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

/** Each subject has three domains, spread over all grades and challenges. */
export const domainOf = (skill: Skill): number => (skill.id + skill.grade) % 3

/** The id a simulated skill has in the real skill graph. */
export const nodeId = (skill: Skill) => `s${skill.subject}.d${domainOf(skill)}.k${skill.id}`

/** The real skill graph, built from the synthetic curriculum. */
export function buildGraph(skills: Skill[]): SkillGraph {
  return new SkillGraph(
    skills.map((skill) => ({
      id: nodeId(skill),
      name: `Skill ${skill.id}`,
      grade: skill.grade,
      challenge: skill.challenge,
      prerequisites: skill.prerequisites.map((id) => nodeId(skills[id])),
      standards: [{ framework: 'simulated', code: `${skill.id}` }],
      aptitudes: Object.fromEntries(skill.weights.flatMap((w, d) => (w ? [[DIMENSIONS[d], w]] : []))),
      baseline: skill.baseline,
    })),
  )
}

/** One course per subject and grade, with a five-minute activity for each skill. */
export function buildCatalog(skills: Skill[]): Catalog {
  return {
    subjects: SUBJECTS.map(({ name, interest }, s) => ({
      id: `s${s}`,
      name,
      interests: Object.fromEntries(INTERESTS.map((type, i) => [type, interest[i]])),
    })),
    courses: SUBJECTS.flatMap(({ name }, s) =>
      GRADE_LEVEL.slice(0, LAST_GRADE + 1).map((_, grade) => ({
        id: `c${s}-${grade}`,
        subject: `s${s}`,
        trade: name === 'workshop',
        activities: skills
          .filter((skill) => skill.subject === s && skill.grade === grade)
          .map((skill) => ({
            type: 'lesson' as const,
            id: `k${skill.id}`,
            skills: [nodeId(skill)],
            minutes: 5,
          })),
      })),
    ),
  }
}

/** The skill an activity of the catalog teaches. */
export const skillOf = (activity: string) => Number(activity.slice(1))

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

export function makeItem(skill: Skill, wantedLevel: number, guess: number, rng: Rng, silent = 0.3): Item {
  const level = Math.max(skill.level - 1.5, Math.min(skill.level + 1.5, wantedLevel)) + rng.normal(0, 0.2)
  return {
    skill: skill.id,
    level,
    trueLevel: level + rng.normal(0, AUTHOR_ERROR),
    guess,
    needsReading: rng.chance(silent),
    readingLevel: GRADE_LEVEL[skill.grade],
  }
}
