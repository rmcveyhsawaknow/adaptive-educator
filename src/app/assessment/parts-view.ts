// The result of an assessment across several disciplines: one line for each, with what to review.
import { partsSummary, toStrengthen, type PartResult } from '../../engine/parts.ts'
import { el } from '../../ui'
import type { AssessmentResult } from './session.ts'
import type { ResultScreen } from './view.ts'

const percent = (share: number) => `${Math.round(share * 100)}%`

/** @param nameOf The name of a skill, or undefined when it could not be read. */
export function partsResult(
  { passed }: AssessmentResult,
  parts: readonly PartResult[],
  nameOf: (skill: string) => string | undefined,
): ResultScreen {
  const summary = partsSummary(parts)
  const weak = toStrengthen(parts)
  const rows = [...weak, ...parts.filter((part) => !weak.includes(part))]
  return {
    title: passed ? 'You can do this' : 'Not there yet',
    words: summary,
    body: [
      el('p', {}, summary),
      // Every part can be reached with the whole still short of its goal.
      !passed && !weak.length && el('p', {}, 'All parts together need a few more points.'),
      el('ul', { class: 'assessment-parts' }, ...rows.map((row) => rowOf(row, nameOf))),
    ],
  }
}

function rowOf(
  { part, score, reached, review }: PartResult,
  nameOf: (skill: string) => string | undefined,
): HTMLElement {
  const names = review.flatMap((skill) => nameOf(skill) ?? [])
  // Rounded down, so nobody reads "60%" beside a goal of 60% that was missed.
  const share = score === undefined ? undefined : `${Math.floor(score * 100 + 1e-7)}%`
  return el(
    'li',
    {},
    el('h3', {}, part.title),
    el(
      'p',
      {},
      share === undefined
        ? 'We could not ask about this, so it has no result.'
        : `${reached ? 'Goal reached' : 'To strengthen'}: ${share}. The goal is ${percent(part.floor)}.`,
    ),
    names.length > 0 && el('p', {}, 'Review:'),
    names.length > 0 && el('ul', {}, ...names.map((name) => el('li', {}, name))),
  )
}
