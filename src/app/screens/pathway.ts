import { interestsKnown, inventoryDue } from '../../engine/interests.ts'
import {
  explainPathway,
  isDismissed,
  isFollowed,
  suggestPathways,
  type Suggestion,
} from '../../engine/pathways.ts'
import type { PathwayCard } from '../../schema/content-index.ts'
import { button, el, note, type Child } from '../../ui'
import { NotFoundError } from '../content.ts'
import { hrefTo } from '../router.ts'
import type { AppContext, Learner, Screen, ShowScreen } from '../screen.ts'
import { speakable } from '../text/speakable.ts'
import { bandOf, greeting, loadDashboard, type Dashboard } from './dashboard/load.ts'
import { chosenLine } from './fields/choose.ts'
import { fieldsLink } from './fields/link.ts'
import { compare } from './paths/compare.ts'
import { detail } from './paths/detail.ts'
import { labPathOf, labPathScreen, labPathSection } from './paths/lab-paths.ts'
import { likes } from './paths/likes.ts'
import { FAMILIES, mixed, Notes, PAGES, pageOf, pathLinks, type Family } from './paths/load.ts'

/** How many tasters are offered while it is too soon to suggest anything. */
const TASTERS = 3
const DECIDED = 'You have already decided about the ones that fit best.'

/** Paths toward a trade, technical work or more study (docs/design/flows.md, 12). Every one is always open. */
export const pathway: ShowScreen = async (context, route) => {
  const id = 'id' in route ? route.id : undefined
  const { content, learner } = context
  const { pathways: cards } = await content.index()
  const card = cards.find((entry) => entry.id === id)
  const labPath = labPathOf(id)
  if (id && !card && !labPath && !Object.values<string>(PAGES).includes(id)) throw new NotFoundError(id)
  if (!cards.length)
    return {
      title: 'Paths',
      content: [el('p', {}, 'The first paths are being written. Come back soon.')],
      tab: 'paths',
    }

  // The list and the pages need no matching, so they still work when it fails.
  let data: Dashboard | undefined
  if (learner)
    try {
      data = await loadDashboard(context, learner)
    } catch (error) {
      console.error(error)
    }
  const notes = learner && data && new Notes(context, learner, data)
  const young = learner && ['k-2', '3-5'].includes(bandOf(learner))
  if (card) return detail(context, card, data, notes)
  if (labPath) {
    const screen = await labPathScreen(context, labPath, data, !!young)
    if (!screen) throw new NotFoundError(id!)
    return screen
  }
  if (id === PAGES.likes && learner && data && !young) return likes(context, learner)
  if (id === PAGES.compare && !young) return compare(context, cards, data, notes)
  if (young && !id) return tryOuts(context, learner, cards, data, notes)
  if (id || !learner) return everyPath(context, cards, notes)
  return suggested(context, learner, cards, data, notes)
}

const seePaths = (kind: 'main' | 'plain' = 'plain') =>
  el('a', { class: `button ${kind}`, href: hrefTo(pageOf(PAGES.all)) }, 'See every path')
const summaryOf = ({ summary }: PathwayCard) => speakable(summary)

/** Up to grade 5: things to try, without matching. What the learner has not tried comes first. */
async function tryOuts(
  context: AppContext,
  learner: Learner,
  cards: readonly PathwayCard[],
  data: Dashboard | undefined,
  notes: Notes | undefined,
): Promise<Screen> {
  const { record } = context
  const little = bandOf(learner) === 'k-2'
  const title = little ? 'What do you want to try?' : 'Try a job for 10 minutes'
  const tried = ({ id }: PathwayCard) => notes?.of(id).tried ?? 0
  const shown = mixed(cards).sort((a, b) => tried(a) - tried(b))
  const labs = await labPathSection(context, data, true)
  const hello = await greeting(learner, () =>
    [...labs.words, title, ...shown.map(({ title }) => title)].join('. '),
  )
  return {
    title: little ? 'Try' : 'Try-outs',
    content: [
      hello.element,
      ...labs.content,
      el('h2', {}, title),
      pathLinks(shown, (card) => (tried(card) ? 'You tried this' : summaryOf(card)), { record, notes }),
      await fieldsLink(context, 'What do people do with it?'),
      el('p', {}, 'Try as many as you like. You are not choosing for good.'),
    ],
    tab: 'paths',
    destroy: hello.release,
  }
}

/** From grade 6: what fits so far, and why. */
async function suggested(
  context: AppContext,
  learner: Learner,
  cards: readonly PathwayCard[],
  data: Dashboard | undefined,
  notes: Notes | undefined,
): Promise<Screen> {
  const { record, go } = context
  const now = Date.now()
  const followed = cards.filter(({ id }) => isFollowed(notes?.of(id)))
  let found: ReturnType<typeof suggestPathways<PathwayCard>> | undefined
  try {
    found = data && suggestPathways(data.graph, data.state, cards, now)
  } catch (error) {
    console.error(error)
  }
  const reasons = new Map<string, Suggestion<PathwayCard>>(
    found?.suggestions.map((suggestion) => [suggestion.pathway.id, suggestion]),
  )
  const fresh = (found?.suggestions ?? [])
    .map(({ pathway }) => pathway)
    .filter(({ id }) => !followed.some((other) => other.id === id))
  const whyFollowed = (card: PathwayCard) =>
    (found && explainPathway(data!.graph, data!.state, card, now)?.reason) ?? summaryOf(card)
  const { interests } = data?.state.records ?? {}
  const askLikes = !interestsKnown(interests) || inventoryDue(interests, now)
  const survey = (kind: 'main' | 'plain' | 'quiet', label = 'Tell us what you like') =>
    el('a', { class: `button ${kind}`, href: hrefTo(pageOf(PAGES.likes)) }, label)

  const middle = (): (Child | Child[])[] => {
    if (!found)
      return [
        note('stop', 'We could not work out suggestions just now. You can still look at every path.'),
        seePaths('main'),
        button('Try again', { onPress: () => go(pageOf()) }),
      ]
    if (found.missing.length) {
      const waits = [
        found.missing.includes('strengths') && 'Do activities in a few different subjects.',
        found.missing.includes('interests') && 'Tell us what you like.',
      ].filter((line) => line !== false)
      const tasters = mixed(cards.filter(({ id }) => !notes?.of(id).tried && !notes?.of(id).choice)).slice(
        0,
        TASTERS,
      )
      return [
        el('h2', {}, 'Too soon to suggest a path'),
        el(
          'p',
          {},
          `Try a few different things first. ${waits.join(' ')} Every path is open to look at now.`,
        ),
        found.missing.includes('interests') && survey('main'),
        tasters.length > 0 && [
          el('h2', {}, 'Try one for 10 minutes'),
          pathLinks(tasters, summaryOf, { record, notes }),
        ],
        seePaths(),
      ].flat()
    }
    return [
      el('h2', {}, 'Paths worth a look'),
      fresh.length
        ? pathLinks(fresh, ({ id }) => reasons.get(id)!.reason, { record, notes })
        : el('p', {}, DECIDED),
      el('p', {}, 'This is advice from what you did so far. It changes as you learn.'),
      seePaths(),
      askLikes ? survey('plain') : survey('quiet', 'Change what you like'),
    ]
  }
  const said = (card: PathwayCard) => `${card.title}. ${reasons.get(card.id)?.reason ?? whyFollowed(card)}`
  const words = () => [
    ...(followed.length ? ['You follow', ...followed.map(said)] : []),
    ...(!found
      ? ['We could not work out suggestions just now. You can still look at every path.']
      : found.missing.length
        ? ['It is too soon to suggest a path. Try a few different things first. Every path is open now.']
        : fresh.length
          ? ['Paths worth a look', ...fresh.map(said)]
          : [DECIDED]),
  ]
  const labs = await labPathSection(context, data)
  const spoken = labs.words.length ? `${labs.words.join('. ')}. ` : ''
  const hello = await greeting(learner, () => spoken + words().join(' '))
  return {
    title: 'Paths',
    content: [
      hello.element,
      ...labs.content,
      await fieldsLink(context),
      ...(followed.length
        ? [
            el('h2', {}, followed.length > 1 ? 'Paths you follow' : 'The path you follow'),
            pathLinks(followed, whyFollowed, { notes }),
          ]
        : []),
      data && chosenLine(data),
      ...middle().flat(),
      bandOf(learner) === 'adult' &&
        cards.length > 1 &&
        el('a', { class: 'button plain', href: hrefTo(pageOf(PAGES.compare)) }, 'Compare two paths'),
    ],
    tab: 'paths',
    destroy: hello.release,
  }
}

async function everyPath(
  context: AppContext,
  cards: readonly PathwayCard[],
  notes: Notes | undefined,
): Promise<Screen> {
  const { record, learner } = context
  const status = (card: PathwayCard) => {
    const note = notes?.of(card.id)
    if (isFollowed(note)) return 'You follow this'
    return isDismissed(note) ? 'You said this is not for you' : summaryOf(card)
  }
  const groups = (Object.keys(FAMILIES) as Family[])
    .map((family) => ({ family, group: cards.filter((card) => card.family === family) }))
    .filter(({ group }) => group.length)
  return {
    title: learner ? 'Every path' : 'Paths',
    content: [
      !learner &&
        note(
          'info',
          el('p', {}, 'Set up a learner to see which paths fit, and why.'),
          el('a', { class: 'button plain', href: '#onboarding' }, 'Set up'),
        ),
      ...(learner ? [] : (await labPathSection(context, undefined)).content),
      !learner && (await fieldsLink(context)),
      ...groups.flatMap(({ family, group }) => [
        el('h2', {}, FAMILIES[family].title),
        pathLinks(group, status, { record, notes }),
      ]),
    ],
    tab: 'paths',
    ...(learner && { back: pageOf() }),
  }
}
