// Lab paths: one theme with a lab from a trade, one from technical work and one from study, and the question which
// kind the learner wants more of (docs/design/flows.md, 12, and docs/adaptive/model.md, section 17).
import { LabGuide, type LabPath, type LabStop } from '../../../engine/labs.ts'
import { chooseRoute } from '../../../engine/learn.ts'
import type { EngineState, RouteAnswer, RouteNote } from '../../../engine/records.ts'
import { ROUTE_LABELS } from '../../../engine/routes.ts'
import type { ContentIndex, LabCards, LabPathCard } from '../../../schema/content-index.ts'
import { button, el, icon, note, progress, toast, type Child } from '../../../ui'
import { openEngine, type Engine } from '../../engine.ts'
import { hrefTo, type LabPathId } from '../../router.ts'
import { Narrator } from '../../narrator.ts'
import { findSpeaker } from '../../speech.ts'
import { speakable } from '../../text/speakable.ts'
import type { AppContext, Learner, Screen } from '../../screen.ts'
import type { Dashboard } from '../dashboard/load.ts'
import { activitiesOf, labTries, resultsOf } from '../dashboard/work.ts'
import { aboutOf, labCard } from '../labs/card.ts'
import { loadCards } from '../labs/suggest.ts'
import { couldNotSave, FAMILIES, familyTag, pageOf } from './load.ts'
import { confirmChoice, routeWords } from './meaning.ts'

/** A guest sees the labs that suit this grade, where an adult starts too. */
const GUEST_GRADE = 8

export const labPathPage = (id: string): LabPathId => `path.${id}`
/** The id of the lab path whose page this is. */
export const labPathOf = (id: string | undefined) =>
  id?.startsWith('path.') ? id.slice('path.'.length) : undefined

interface Loaded {
  guide: LabGuide
  index: ContentIndex
  cards: LabCards
}

async function load(context: AppContext, data: Dashboard | undefined): Promise<Loaded> {
  const { content, learner, store } = context
  const [index, cards, engine, results] = await Promise.all([
    content.index(),
    loadCards(content),
    data ?? (openEngine(content) as Promise<Pick<Engine, 'graph' | 'catalog' | 'planner'>>),
    learner && data ? resultsOf(store, learner.profile.id) : new Map<string, number>(),
  ])
  const state: EngineState = data?.state ?? { mastery: [], records: { start: { grade: GUEST_GRADE } } }
  const tries = labTries(activitiesOf(index.courses), state.records.finished, results)
  const guide = new LabGuide(engine.graph, engine.catalog, engine.planner, state, Date.now(), tries)
  return { guide, index, cards }
}

const ANSWERS: Record<RouteAnswer, string> = {
  trade: 'More like the trade lab',
  technical: 'More like the technical lab',
  advanced: 'More like the study lab',
  equal: 'All the same to me',
}
const kindOf = (answer: RouteAnswer) =>
  answer === 'equal'
    ? 'You like all three kinds the same.'
    : `You want more of the ${ROUTE_LABELS[answer]} route.`
const passedIn = ({ stops }: Pick<LabPath, 'stops'>) => stops.filter(({ passed }) => passed).length

/** The lab paths for the Path page, or nothing when there is none at this level. The page works without them. */
export async function labPathSection(
  context: AppContext,
  data: Dashboard | undefined,
  young = false,
): Promise<{ content: Child[]; words: string[] }> {
  const none = { content: [], words: [] }
  // Without what is known about the learner, labs could be far too hard.
  if (context.learner && !data) return none
  try {
    const { guide, index, cards } = await load(context, data)
    const found = guide.paths(index.labPaths)
    if (!found.length) return none
    const answers = data?.state.records.routes ?? {}
    return {
      words: ['Lab paths', ...found.map(({ path }) => path.title)],
      content: [
        el('h2', {}, 'Lab paths'),
        el(
          'p',
          {},
          young
            ? 'Pick one and try its labs.'
            : 'Start with a lab. Each path has three: one from a trade, one from technical work and one from study.',
        ),
        el(
          'ul',
          { class: 'lab-cards' },
          ...found.map(({ path, stops }) => {
            const { title, summary, id } = path
            const lead = stops.find(({ passed }) => !passed) ?? stops[0]!
            const done = passedIn({ stops })
            const answer = answers[id]?.answer
            return labCard({
              route: pageOf(labPathPage(id)),
              title,
              detail: `${stops.length} labs, ${stops.reduce((sum, { minutes }) => sum + minutes, 0)} min`,
              about: summary,
              picture: aboutOf(cards, context.content, lead.course, lead.activity).picture || undefined,
              mark: done === stops.length ? 'Done' : done ? `${done} of ${stops.length} done` : undefined,
              ...(answer && { reason: kindOf(answer) }),
            })
          }),
        ),
      ],
    }
  } catch (error) {
    console.error('The lab paths did not load, so the page goes without them.', error)
    return none
  }
}

/** One lab path. Undefined when there is none with this id. */
export async function labPathScreen(
  context: AppContext,
  id: string,
  data: Dashboard | undefined,
  young: boolean,
): Promise<Screen | undefined> {
  const card = (await context.content.index()).labPaths.find((entry) => entry.id === id)
  if (!card) return undefined
  // A learner whose results did not open would get labs of another level, with nothing done.
  const loaded =
    context.learner && !data
      ? undefined
      : await load(context, data).catch((error: unknown) => {
          console.error(error)
          return undefined
        })
  if (!loaded)
    return {
      title: card.title,
      content: [
        el('p', {}, card.summary),
        note('stop', 'We could not pick the labs for you just now.'),
        button('Try again', {
          kind: 'main',
          onPress: () => context.go(pageOf(labPathPage(id)), { replace: true }),
        }),
      ],
      tab: 'paths',
      back: pageOf(),
    }
  const { guide, index, cards } = loaded
  const found = guide.path(card)
  if (!found) return undefined
  const { path, stops } = found
  const { learner } = context
  const done = passedIn(found)
  const asked = young
    ? takeBackOnly(context, id, data, learner)
    : question(context, found, index, data, learner)
  const titleOf = titlesIn(index)
  const narrator = new Narrator(await findSpeaker())
  const listen = narrator.can()
    ? narrator.button(() => ({
        words: [
          path.title,
          path.summary,
          ...stops.flatMap((stop) => [
            `The ${ROUTE_LABELS[stop.route]} lab`,
            ...(stop.first ? [`Do this first. ${stop.first.reason} ${titleOf(stop.first)}`, 'Then'] : []),
            titleOf(stop),
            speakable(aboutOf(cards, context.content, stop.course, stop.activity).about),
          ]),
        ].join('. '),
      }))
    : undefined
  // Once a lab is done, the question stands ahead of the labs, where the learner comes back to.
  const isOpen = stops.some(({ tried }) => tried) || !!data?.state.records.routes?.[path.id]
  return {
    title: path.title,
    content: [
      listen?.element,
      el('p', {}, path.summary),
      el(
        'p',
        {},
        young
          ? 'Try one lab, or all three.'
          : 'Three labs about one thing, from three kinds of work. Do them in any order.',
      ),
      learner && progress('Labs done', done / stops.length, { text: `${done} of ${stops.length}` }),
      !found.inReach &&
        note('info', 'Some of these labs are far above your level so far. You can still open them.'),
      ...(isOpen ? asked : []),
      el(
        'ul',
        { class: 'lab-cards' },
        ...stops.map((stop) => stopCard(context, path.id, stop, index, cards)),
      ),
      ...(isOpen ? [] : asked),
    ],
    tab: 'paths',
    back: pageOf(),
    destroy() {
      narrator.stop()
      listen?.release()
    },
  }
}

const titlesIn =
  ({ courses }: ContentIndex) =>
  (step: { course: string; activity: string }) =>
    courses.find(({ id }) => id === step.course)?.activities.find(({ id }) => id === step.activity)
      ?.title ?? 'A lesson'

function stopCard(
  { content }: AppContext,
  path: string,
  stop: LabStop,
  index: ContentIndex,
  cards: LabCards,
) {
  const { route, course, activity, minutes, first, lesson, tried, passed } = stop
  const from = labPathPage(path)
  const home = index.courses.find(({ id }) => id === course)!
  const titleOf = titlesIn(index)
  return labCard({
    route: { name: 'lab', course, id: activity, from },
    above: [
      el('div', {}, familyTag(route)),
      ...(first
        ? [
            el('p', {}, el('b', {}, 'Do this first. '), first.reason),
            el(
              'a',
              {
                href: hrefTo({ name: first.type as 'lab', course: first.course, id: first.activity, from }),
              },
              titleOf(first),
            ),
          ]
        : []),
    ],
    title: titleOf(stop),
    detail: `${minutes} min`,
    ...aboutOf(cards, content, course, activity),
    picture: aboutOf(cards, content, course, activity).picture || undefined,
    mark: passed ? 'Done' : tried ? 'Try again' : undefined,
    below: [
      el('p', {}, el('b', {}, 'Go deeper')),
      lesson &&
        el(
          'a',
          { href: hrefTo({ name: 'lesson', course, id: lesson.activity }) },
          `Lesson: ${titleOf(lesson)}`,
        ),
      lesson && el('small', {}, lesson.reason),
      el('a', { href: hrefTo({ name: 'course', course }) }, `Course: ${home.title}`),
    ],
  })
}

/** Saves an answer, or takes it back, and shows the page again. */
const saver =
  ({ store, go }: AppContext, path: string, data: Dashboard, learner: Learner) =>
  async (answer: RouteAnswer | undefined, done: string) => {
    try {
      await store.changeEngine(learner.profile.id, (state) =>
        chooseRoute(data.planner, state, path, answer, Date.now()),
      )
    } catch (error) {
      couldNotSave(error)
      return
    }
    const here = pageOf(labPathPage(path))
    // The learner may have gone on while it was saved.
    if (location.hash.endsWith(hrefTo(here))) go(here, { replace: true })
    toast(done)
  }

const takeBack = (save: ReturnType<typeof saver>) =>
  button('Take my answer back', {
    kind: 'quiet',
    onPress: () => void save(undefined, 'Your answer no longer counts.'),
  })

/** Up to grade 5 nothing is asked. An answer given in the look for older learners still counts, so it can go. */
function takeBackOnly(
  context: AppContext,
  path: string,
  data: Dashboard | undefined,
  learner: Learner | undefined,
): Child[] {
  const answer = data?.state.records.routes?.[path]?.answer
  if (!answer || !data || !learner) return []
  return [el('p', {}, kindOf(answer)), takeBack(saver(context, path, data, learner))]
}

/** Which kind the learner wants more of. It is asked after a lab, because nobody can know before. */
function question(
  context: AppContext,
  { path, stops }: LabPath<LabPathCard>,
  { pathways }: ContentIndex,
  data: Dashboard | undefined,
  learner: Learner | undefined,
): Child[] {
  const heading = el('h2', {}, 'Which kind do you want more of?')
  if (!learner)
    return [
      note(
        'info',
        el('p', {}, 'Set up a learner to keep your results and to say which kind you want more of.'),
        el('a', { class: 'button plain', href: '#onboarding' }, 'Set up'),
      ),
    ]
  if (!data) return []
  const { planner, state } = data
  const saved: RouteNote | undefined = state.records.routes?.[path.id]
  if (!saved && !stops.some(({ tried }) => tried))
    return [
      heading,
      el('p', {}, 'Do one of the labs first. Then you can say it here, and your next work follows.'),
    ]

  const save = saver(context, path.id, data, learner)
  const ask = (answer: RouteAnswer) => {
    const { records } = chooseRoute(planner, state, path.id, answer, Date.now())
    confirmChoice(data, {
      title: answer === 'equal' ? 'Keep all three kinds?' : `More of the ${ROUTE_LABELS[answer]} route?`,
      change: { routes: records.routes },
      further: routeWords(data, pathways, answer, records.routes),
      undo: 'You can change your answer here at any time.',
      yes: answer === 'equal' ? 'Yes, keep all three' : 'Yes, more of this',
      onYes: () => void save(answer, 'Saved. Your next plan follows it.'),
    })
  }
  const options = el(
    'div',
    { class: 'route-answers', role: 'group', 'aria-label': 'Which kind do you want more of?' },
    ...(Object.keys(ANSWERS) as RouteAnswer[])
      .filter((answer) => answer !== saved?.answer)
      .map((answer) =>
        button(ANSWERS[answer], {
          ...(answer !== 'equal' && { icon: FAMILIES[answer].icon }),
          onPress: () => ask(answer),
        }),
      ),
  )
  if (!saved) return [heading, el('p', {}, 'You see what an answer means before it counts.'), options]

  const { answer } = saved
  const next = answer !== 'equal' && pathways.find(({ id }) => id === path.routes[answer].pathway)
  options.hidden = true
  const change = button('Change my answer', {
    onPress: () => {
      options.hidden = false
      change.hidden = true
      options.querySelector('button')!.focus()
    },
  })
  return [
    el('h2', {}, 'Your answer'),
    el('p', {}, icon('check'), ` ${kindOf(answer)}`),
    next &&
      el('a', { class: 'button main', href: hrefTo(pageOf(next.id)) }, `Where this can go: ${next.title}`),
    change,
    options,
    takeBack(save),
  ]
}
