// Which paths are worth a look, from what the learner is strong in and what they like, and why.
// See docs/adaptive/model.md, section 9. It only orders and explains. Every path stays open.
import {
  INTEREST_LABELS,
  INTERESTS,
  interestsAt,
  interestsKnown,
  type Interest,
  type InterestProfile,
  type InterestValues,
} from './interests.ts'
import type { EngineState, PathwayNote } from './records.ts'
import { Mastery } from './mastery.ts'
import { DIMENSIONS, type Dimension, type SkillGraph } from './skill-graph.ts'
import { FAMILIES, leansOf, ROUTE, ROUTE_LABELS, type Leans, type PathwayFamily } from './routes.ts'
import { rankStrengths, STRENGTH_LABELS, STRENGTHS, type Strength } from './strengths.ts'

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const PATHWAY = {
  /** So many of the eight dimensions must be known at least this well. */
  minDimensions: 4,
  maxUncertainty: 0.6 * STRENGTHS.dimensionSd,
  top: 3,
  /** An interest is named as a reason from here up. */
  liked: 0.5,
  /** How many strengths, and how many interests, a reason names. */
  reasons: 2,
} as const

export { FAMILIES, type PathwayFamily }

/** What the engine needs to know about a path. The cards of the content index have it. */
export interface PathwayProfile extends FitProfile {
  family: PathwayFamily
}

/** What matters somewhere, on a path or in a field. */
export interface FitProfile {
  id: string
  aptitudes: Partial<Record<Dimension, number>>
  interests: InterestProfile
}

export interface Suggestion<P extends FitProfile> {
  pathway: P
  /** Above 0 is a good match. Only for ordering. Do not show it, because it is not a chance of success. */
  match: number
  /** Strengths of the learner that matter on this path. */
  strengths: Dimension[]
  /** What the learner likes and would do on this path. */
  likes: Interest[]
  /** What matters on this path and is below the learner's own average so far. */
  growing: Dimension[]
  /** Skills with the most evidence for the strengths named. */
  skills: string[]
  /** Shown to the learner. */
  reason: string
}

export type Missing = 'strengths' | 'interests'

export interface Suggestions<P extends PathwayProfile> {
  /** What is still missing. Empty when there is enough to suggest from. */
  missing: Missing[]
  /** Best match first. Empty while anything is missing. */
  suggestions: Suggestion<P>[]
}

/** How alike the shapes of two profiles are, from -1 to 1. A flat profile is like nothing. */
function similarity<T extends string>(
  names: readonly T[],
  a: Partial<Record<T, number>>,
  b: Partial<Record<T, number>>,
): number {
  const center = (profile: Partial<Record<T, number>>) => {
    const mean = averageOf(names, profile)
    return names.map((name) => (profile[name] ?? 0) - mean)
  }
  const [x, y] = [center(a), center(b)]
  return dot(x, y) / (Math.sqrt(dot(x, x) * dot(y, y)) + 1e-9)
}
const dot = (a: readonly number[], b: readonly number[]) => a.reduce((sum, v, i) => sum + v * b[i]!, 0)
const averageOf = <T extends string>(names: readonly T[], profile: Partial<Record<T, number>>) =>
  names.reduce((sum, name) => sum + (profile[name] ?? 0), 0) / names.length

/** All paths, best match first. It does not ask whether there is enough evidence. */
export function rankPathways<P extends FitProfile>(
  strengths: Partial<Record<Dimension, number>>,
  interests: InterestValues,
  pathways: readonly P[],
): { pathway: P; match: number }[] {
  // Faint interests count less than clear ones.
  const size = Math.hypot(...INTERESTS.map((type) => interests[type]))
  const clarity = size / (size + 1)
  return pathways
    .map((pathway) => ({
      pathway,
      match:
        0.5 * similarity(DIMENSIONS, strengths, pathway.aptitudes) +
        0.5 * clarity * similarity(INTERESTS, interests, pathway.interests),
    }))
    .sort((a, b) => b.match - a.match)
}

/** Everything about the learner that says something about paths, fields and industries. */
export interface Evidence {
  missing: Missing[]
  strengths: Strength[]
  scores: Partial<Record<Dimension, number>>
  interests: InterestValues
}

export function evidenceOf(
  graph: SkillGraph,
  { mastery, records }: EngineState,
  time: number,
  estimates = new Mastery(graph, { mastery, records }),
): Evidence {
  const ranked = rankStrengths(graph, estimates.all(), records.start?.grade)
  const known = ranked.filter(({ uncertainty }) => uncertainty < PATHWAY.maxUncertainty)
  const missing: Missing[] = []
  if (known.length < PATHWAY.minDimensions) missing.push('strengths')
  if (!interestsKnown(records.interests)) missing.push('interests')
  // A strength the learner said does not fit counts as neither high nor low.
  const strengths = ranked.filter(({ dimension }) => !records.dismissedStrengths?.includes(dimension))
  return {
    missing,
    strengths,
    scores: Object.fromEntries(strengths.map(({ dimension, score }) => [dimension, score])),
    interests: interestsAt(records.interests, time),
  }
}

/** The top three, and the best of every family missing from them. Leaves out what the learner said no to. */
export function suggestPathways<P extends PathwayProfile>(
  graph: SkillGraph,
  state: EngineState,
  pathways: readonly P[],
  time: number,
  estimates?: Mastery,
): Suggestions<P> {
  const evidence = evidenceOf(graph, state, time, estimates)
  const { missing, scores, interests } = evidence
  if (missing.length) return { missing, suggestions: [] }
  const open = pathways.filter(({ id }) => !isDismissed(state.records.pathways?.[id]))
  const leans = leansOf(state.records.routes, time)
  const matches = withLeans(rankPathways(scores, interests, open), leans)
  const shown = matches.slice(0, PATHWAY.top)
  for (const family of FAMILIES)
    if (!shown.some(({ pathway }) => pathway.family === family)) {
      const best = matches.find(({ pathway }) => pathway.family === family)
      if (best) shown.push(best)
    }
  return { missing, suggestions: shown.map((entry) => explainWith(entry, evidence, leans)) }
}

/** How one path fits, also when it is not suggested. Undefined while there is too little evidence. */
export function explainPathway<P extends PathwayProfile>(
  graph: SkillGraph,
  state: EngineState,
  pathway: P,
  time: number,
): Suggestion<P> | undefined {
  const evidence = evidenceOf(graph, state, time)
  if (evidence.missing.length) return undefined
  const leans = leansOf(state.records.routes, time)
  const ranked = rankPathways(evidence.scores, evidence.interests, [pathway])
  return explainWith(withLeans(ranked, leans)[0]!, evidence, leans)
}

/** The route that the learner chose after labs counts beside strengths and interests (section 17). */
const withLeans = <P extends PathwayProfile>(
  matches: readonly { pathway: P; match: number }[],
  leans: Leans,
) =>
  matches
    .map(({ pathway, match }) => ({ pathway, match: match + ROUTE.pathway * leans[pathway.family] }))
    .sort((a, b) => b.match - a.match)

function explainWith<P extends PathwayProfile>(
  entry: { pathway: P; match: number },
  evidence: Evidence,
  leans: Leans,
): Suggestion<P> {
  const found = explain(entry, evidence)
  const { family } = entry.pathway
  if (leans[family] <= 0) return found
  const chosen = `ou want more of the ${ROUTE_LABELS[family]} route`
  // Without a strength or an interest, the choice is the reason.
  const reason =
    found.strengths.length || found.likes.length ? `${found.reason} Y${chosen}.` : `Y${chosen}.`
  return { ...found, reason }
}

export function explain<P extends FitProfile>(
  { pathway, match }: { pathway: P; match: number },
  { strengths, interests }: Evidence,
): Suggestion<P> {
  const needs = averageOf(DIMENSIONS, pathway.aptitudes)
  const having = (status: Strength['status']) =>
    strengths
      .filter((entry) => entry.status === status && (pathway.aptitudes[entry.dimension] ?? 0) > needs)
      .map(({ dimension }) => dimension)
      .slice(0, PATHWAY.reasons)
  const average = averageOf(INTERESTS, interests)
  const appeal = averageOf(INTERESTS, pathway.interests)
  const likes = INTERESTS.filter(
    (type) =>
      interests[type] >= PATHWAY.liked &&
      interests[type] > average &&
      (pathway.interests[type] ?? 0) > appeal,
  )
    .sort((a, b) => interests[b] - interests[a])
    .slice(0, PATHWAY.reasons)
  const strong = having('strength')
  return {
    pathway,
    match,
    strengths: strong,
    likes,
    growing: having('growing'),
    skills: [
      ...new Set(
        strengths.filter(({ dimension }) => strong.includes(dimension)).flatMap(({ skills }) => skills),
      ),
    ].slice(0, STRENGTHS.reasons),
    reason: reasonFor(strong, likes, match),
  }
}

function reasonFor(strengths: readonly Dimension[], likes: readonly Interest[], match: number): string {
  const strong = strengths.map((dimension) => STRENGTH_LABELS[dimension]).join(' and ')
  const liked = likes.map((type) => INTEREST_LABELS[type].toLowerCase()).join(' and ')
  if (strong && liked) return `You are strong in ${strong}, and you like ${liked}.`
  if (strong) return `You are strong in ${strong}.`
  if (liked) return `You like ${liked}.`
  return match > 0
    ? 'Nothing stands out yet, so this is one to compare.'
    : 'This is a different kind of path, so you can compare.'
}

export const isDismissed = (note: PathwayNote | undefined) => note?.choice === 'dismissed'
export const isFollowed = (note: PathwayNote | undefined) => note?.choice === 'followed'
