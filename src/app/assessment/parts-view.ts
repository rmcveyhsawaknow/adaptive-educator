// The result of an assessment across several disciplines: one line for each, with what to review.
import { partsSummary, toStrengthen, type PartResult } from '../../engine/parts.ts'
import { el } from '../../ui'
import { percent } from '../screens/dashboard/work.ts'
import type { AssessmentResult } from './session.ts'
import type { ResultScreen } from './view.ts'

const LITTLE_MORE = 'All parts together need a few more points.'

/** @param nameOf The name of a skill, or undefined when it could not be read. */
export function partsResult(
  { passed }: AssessmentResult,
  parts: readonly PartResult[],
  nameOf: (skill: string) => string | undefined,
): ResultScreen {
  const summary = partsSummary(parts)
  const weak = toStrengthen(parts)
  // Every part can be reached with the whole still short of its goal.
  const short = !passed && parts.every(({ reached }) => reached)
  const rows = [...weak, ...parts.filter((part) => !weak.includes(part))]
  return {
    title: passed ? 'You can do this' : 'Not there yet',
    words: short ? `${summary} ${LITTLE_MORE}` : summary,
    body: [
      el('p', {}, summary),
      short && el('p', {}, LITTLE_MORE),
      el('ul', { class: 'assessment-parts' }, ...rows.map((row) => rowOf(row, nameOf))),
    ],
  }
}

function rowOf(
  { part, score, reached, review }: PartResult,
  nameOf: (skill: string) => string | undefined,
): HTMLElement {
  const names = review.flatMap((skill) => nameOf(skill) ?? [])
  return el(
    'li',
    {},
    el('h3', {}, part.title),
    el(
      'p',
      {},
      score === undefined
        ? 'We could not ask about this, so it has no result.'
        : `${reached ? 'Goal reached' : 'To strengthen'}: ${percent(score, reached)}. The goal is ${percent(part.floor)}.`,
    ),
    names.length > 0 && el('p', {}, 'Review:'),
    names.length > 0 && el('ul', {}, ...names.map((name) => el('li', {}, name))),
  )
}
