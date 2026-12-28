// One field or industry: what it is, how the learner is doing, ways to work in it, and where to start.
import type { Fit } from '../../../engine/fit.ts'
import { JOB_LEVELS, type JobLevel } from '../../../schema/field-names.ts'
import type { GradeBand } from '../../../schema/content.ts'
import { button, el, icon, progress, type Child, type IconName } from '../../../ui'
import { Narrator } from '../../narrator.ts'
import { hrefTo, type Route } from '../../router.ts'
import type { Screen } from '../../screen.ts'
import { findSpeaker } from '../../speech.ts'
import { speakable } from '../../text/speakable.ts'
import { fitCard } from './fit.ts'
import { needSection, type NeedOptions } from './need.ts'
import { GRADE_BANDS } from '../grade-bands.ts'
import { mapRoute, routeOf, skillWords, type Entry, type Progress } from './load.ts'

const LEVELS: Record<JobLevel, { title: string; icon: IconName }> = {
  technician: { title: 'Technician', icon: 'tool' },
  professional: { title: 'Professional', icon: 'people' },
  researcher: { title: 'Researcher', icon: 'flask' },
}
const TODAY = new Intl.DateTimeFormat('en-US', { dateStyle: 'long' })
/** Courses listed before the rest are folded away. */
const FIRST = 5

interface Row {
  route: Route
  icon: IconName
  title: string
  detail?: string
}
const links = (rows: readonly Row[]) =>
  el(
    'ul',
    { class: 'link-list' },
    ...rows.map(({ route, icon: name, title, detail }) =>
      el(
        'li',
        {},
        el(
          'a',
          { href: hrefTo(route) },
          icon(name),
          el('span', {}, el('b', {}, title), detail && el('small', {}, detail)),
        ),
      ),
    ),
  )

export async function detail(
  { kind, place, joined, pathways, courses, examples }: Entry,
  {
    made,
    fit,
    choose,
    band,
    grownUps,
    need,
  }: {
    made: Progress | undefined
    /** Only when it is marked with a star on the map too. */
    fit: Fit | undefined
    /** "Learn toward this". Empty where it is not for this reader. */
    choose: Child[]
    band: GradeBand | undefined
    grownUps: boolean
    /** Left out for young learners. */
    need: NeedOptions | undefined
  },
): Promise<Screen> {
  const ways = JOB_LEVELS.flatMap((level) => {
    const day = place.days[level]
    const jobs = place.jobs.filter((job) => job.level === level).map(({ title }) => title)
    return day ? [{ level, day, jobs }] : []
  })
  const narrator = new Narrator(await findSpeaker())
  const listen = narrator.can()
    ? narrator.button(() => ({
        words: [
          `${place.title}. ${place.summary}`,
          ...ways.map(({ level, day }) => `${LEVELS[level].title}. ${day}`),
        ].join(' '),
      }))
    : undefined

  const print = button('Print or save as PDF', { onPress: () => window.print() })
  print.classList.add('not-on-paper')
  // On paper nothing can be opened, and every number has to stand with its source.
  const unfold = () => {
    for (const part of document.querySelectorAll<HTMLDetailsElement>('.need details')) part.open = true
  }

  // Those for the learner's own grades come first. Every other one is still here.
  const rows = [...courses]
    .sort((a, b) => Number(b.gradeBand === band) - Number(a.gradeBand === band))
    .map(({ id, title, gradeBand }): Row => ({
      route: { name: 'course', course: id },
      icon: 'book',
      title,
      detail: GRADE_BANDS[gradeBand],
    }))
  const industry = kind === 'industries'
  const heading = (text: string): Child => el('h2', {}, text)
  return {
    title: place.title,
    content: [
      listen && el('div', {}, listen.element),
      el('p', {}, place.summary),
      made &&
        progress(industry ? 'Skills of its fields you have' : 'Skills you have', made.have / made.of, {
          text: skillWords(made),
        }),
      fit && fitCard(fit, grownUps),
      ...choose,
      ...(industry && examples.length ? [heading('Try an example'), exampleLinks(examples)] : []),
      heading('Ways to work in it'),
      el(
        'ul',
        { class: 'job-levels' },
        ...ways.map(({ level, day, jobs }) =>
          el(
            'li',
            { class: 'card' },
            el('h3', {}, icon(LEVELS[level].icon), LEVELS[level].title),
            el('p', {}, day),
            el('small', {}, `Jobs: ${jobs.join('; ')}`),
          ),
        ),
      ),
      need && needSection(need),
      ...(joined.length
        ? [
            heading(industry ? 'Fields that lead here' : 'Industries that use it'),
            el(
              'ul',
              { class: 'field-links' },
              ...joined.map(({ id, title }) =>
                el(
                  'li',
                  {},
                  el(
                    'a',
                    {
                      class: 'button',
                      href: hrefTo(routeOf(industry ? 'fields' : 'industries', id, grownUps)),
                    },
                    title,
                  ),
                ),
              ),
            ),
          ]
        : []),
      ...(!industry && pathways.length
        ? [
            heading('Paths'),
            links(
              pathways.map(({ id, title, summary }) => ({
                route: { name: 'pathway', id },
                icon: 'path',
                title,
                detail: speakable(summary),
              })),
            ),
          ]
        : []),
      ...(industry
        ? []
        : [
            heading('Courses'),
            ...(rows.length
              ? [
                  links(rows.slice(0, FIRST)),
                  rows.length > FIRST &&
                    el(
                      'details',
                      {},
                      el('summary', {}, `${rows.length - FIRST} more`),
                      links(rows.slice(FIRST)),
                    ),
                ]
              : [el('p', {}, 'The courses for this field are still being written.')]),
          ]),
      ...(!industry && examples.length ? [heading('Examples from work'), exampleLinks(examples)] : []),
      need && print,
      el('small', { class: 'only-on-paper' }, `From Adaptive Educator, ${TODAY.format()}.`),
    ],
    tab: 'paths',
    back: mapRoute(grownUps),
    enter: () => window.addEventListener('beforeprint', unfold),
    destroy() {
      window.removeEventListener('beforeprint', unfold)
      narrator.stop()
      listen?.release()
    },
  }
}

const exampleLinks = (examples: Entry['examples']) =>
  links(
    examples.map(({ course, id, title }) => ({
      route: { name: 'example', course, id },
      icon: 'globe',
      title,
      detail: 'About a minute',
    })),
  )
