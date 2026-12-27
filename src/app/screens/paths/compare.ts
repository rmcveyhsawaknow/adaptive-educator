// Two paths side by side, for an adult who is deciding where to put their time (docs/design/flows.md, 12).
import { Mastery } from '../../../engine/mastery.ts'
import { isFollowed, suggestPathways } from '../../../engine/pathways.ts'
import type { PathwayCard } from '../../../schema/content-index.ts'
import { el, progress, uniqueId } from '../../../ui'
import { hrefTo } from '../../router.ts'
import type { AppContext, Screen } from '../../screen.ts'
import type { Dashboard } from '../dashboard/load.ts'
import { familyTag, mixed, pageOf, type Notes } from './load.ts'

/** Skills named in each list. */
const NAMED = 3

export async function compare(
  { content }: AppContext,
  cards: readonly PathwayCard[],
  data: Dashboard | undefined,
  notes: Notes | undefined,
): Promise<Screen> {
  // What the learner follows, then what fits, then anything from different families.
  let suggested: PathwayCard[] = []
  try {
    suggested = data
      ? suggestPathways(data.graph, data.state, cards, Date.now()).suggestions.map(({ pathway }) => pathway)
      : []
  } catch (error) {
    console.error(error)
  }
  const start = new Set([
    ...cards.filter(({ id }) => isFollowed(notes?.of(id))),
    ...suggested,
    ...mixed(cards),
  ])
  const mastery = data && new Mastery(data.graph, data.state)

  const facts = async ({ id, title, family, skills }: PathwayCard): Promise<Node[]> => {
    const { nextSteps } = await content.pathway(id)
    const list = (title: string, ids: readonly string[], none: string) => [
      el('h3', {}, title),
      ids.length
        ? el('ul', {}, ...ids.slice(0, NAMED).map((skill) => el('li', {}, data!.graph.get(skill).name)))
        : el('p', {}, none),
    ]
    const real = skills.filter((skill) => data?.graph.has(skill))
    const have = mastery ? real.filter((skill) => data!.planner.hasSkill(skill, mastery, Date.now())) : []
    // What the learner showed most recently says more than what their grade suggests.
    const recent = [...have].sort((a, b) => mastery!.get(b).lastSeen - mastery!.get(a).lastSeen)
    const training = nextSteps.filter(({ kind }) => kind !== 'school-course' && kind !== 'job')
    return [
      el('h2', {}, title),
      el('div', {}, familyTag(family)),
      ...(data
        ? [
            progress('Skills ready', real.length ? have.length / real.length : 0),
            ...list('You already have', recent, 'Nothing here yet.'),
            ...list(
              'Still to build',
              real.filter((skill) => !have.includes(skill)),
              'Nothing. You have them all.',
            ),
          ]
        : []),
      el('h3', {}, 'What comes after'),
      el('ul', {}, ...(training.length ? training : nextSteps).map(({ title }) => el('li', {}, title))),
      el('a', { class: 'button plain', href: hrefTo(pageOf(id)) }, 'Open this path'),
    ]
  }

  const column = async (first: PathwayCard, label: string) => {
    const id = uniqueId('path')
    const select = el(
      'select',
      { id },
      ...cards.map((card) => el('option', { value: card.id, selected: card === first }, card.title)),
    )
    const shown = el('div', { 'aria-live': 'polite' }, ...(await facts(first)))
    let turn = 0
    select.addEventListener('change', () => {
      const mine = ++turn
      const card = cards.find((entry) => entry.id === select.value)!
      facts(card).then(
        (parts) => {
          if (mine === turn) shown.replaceChildren(...parts)
        },
        (error: unknown) => {
          console.error(error)
          if (mine === turn) shown.replaceChildren('This path could not be opened. Try again.')
        },
      )
    })
    return el('div', { class: 'card' }, el('label', { for: id }, label), select, shown)
  }
  const [one, two] = [...start]
  return {
    title: 'Compare paths',
    content: [
      el('p', {}, 'You do not have to pick one. You can follow both.'),
      el(
        'div',
        { class: 'compare' },
        await column(one!, 'First path'),
        two && (await column(two, 'Second path')),
      ),
    ],
    tab: 'paths',
    back: pageOf(),
  }
}
