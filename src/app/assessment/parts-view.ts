// The result of an assessment with parts, such as disciplines or single skills: one line for each, with what to review.
import { partsSummary, toStrengthen, type PartResult } from '../../engine/parts.ts'
import { el } from '../../ui'
import { percent } from '../screens/dashboard/work.ts'
import type { AssessmentResult } from './session.ts'
import type { ResultScreen } from './view.ts'

const LITTLE_MORE = 'All parts together need a few more points.'

/** @param nameOf The name of a skill, or undefined when it could not be read. */
export function partsResult(
  { passed, critical, dangers }: AssessmentResult,
  parts: readonly PartResult[],
  nameOf: (skill: string) => string | undefined,
): ResultScreen {
  const summary = partsSummary(parts)
  const weak = toStrengthen(parts)
  // Every part can be reached with the whole still short of its goal.
  const short = !passed && !critical && !dangers && parts.every(({ reached }) => reached)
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

/** At most this many to practice first, so that a child is not sent away with a long list. */
const PRACTICE = 2

/** The same for learners up to grade 5, who have not met percent yet. It names what to practice. */
export function partsResultInWords(
  { passed }: AssessmentResult,
  parts: readonly PartResult[],
  passScore: number,
): ResultScreen {
  const known = ({ score }: PartResult) => score === undefined || score >= passScore - 1e-9
  const weak = parts
    .filter((part) => !known(part))
    .sort((a, b) => +a.reached - +b.reached || a.score! - b.score!)
  const title = passed ? 'You can do this' : 'Not there yet'
  const practice =
    weak.length > 0
      ? `Practice more: ${weak
          .slice(0, PRACTICE)
          .map(({ part }) => part.title)
          .join(', ')}.`
      : !passed && 'Practice a little more.'
  const lead = [practice, !passed && 'Then try again.'].filter(Boolean).join(' ')
  return {
    title,
    words: `${title}. ${lead}`.trim(),
    body: [
      lead && el('p', {}, lead),
      el(
        'ul',
        { class: 'assessment-parts' },
        ...parts
          .filter(({ score }) => score !== undefined)
          .map((row) =>
            el(
              'li',
              {},
              el('h3', {}, row.part.title),
              el('p', {}, known(row) ? 'You can do this.' : 'Practice this more.'),
            ),
          ),
      ),
    ],
  }
}

function rowOf(
  { part, score, reached, review }: PartResult,
  nameOf: (skill: string) => string | undefined,
): HTMLElement {
  // A part that is one skill has its name in the title.
  const names = review
    .filter((skill) => !part.domains.includes(skill))
    .flatMap((skill) => nameOf(skill) ?? [])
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
