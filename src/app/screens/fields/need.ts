// The need for people in one field or industry, each number with its years, its kind and its source.
import type { Figure, JobNeed, Need } from '../../../engine/need.ts'
import type { FieldList } from '../../../schema/content-index.ts'
import { button, choices, el, note, openDialog, type Child } from '../../../ui'
import type { Kind } from './load.ts'
import { AGE_GROUPS, workingYears, type AgeGroup, type AgeRange } from './age.ts'
import {
  directionMark,
  EDUCATION_LABELS,
  countedUntil,
  figureWords,
  growthHeadline,
  IN_PLACE,
  KIND_LABELS,
  PLACES,
  whenWords,
  type Mark,
  type Place,
} from './need-words.ts'

/** Stands under every view of need. */
export const CHOOSE = 'Pick what you care about. Need can change, and so can you.'

export const markElement = ({ arrow, word }: Mark) =>
  el('span', { class: 'need-mark' }, arrow && el('span', { 'aria-hidden': 'true' }, `${arrow}\u00a0`), word)

export interface NeedOptions {
  kind: Kind
  needOf: (place: Place) => Need | undefined
  sources: FieldList['sources']
  /** Which place was looked at last. Changed here. */
  shown: { place: Place }
  age: () => AgeRange | undefined
  /** For an adult: the group they picked, and how to save another. */
  adult?: { group: () => AgeGroup | null; save: (group: AgeGroup | null) => Promise<void> }
  year: number
  /** The reader, or the child of a grown-up who reads this. */
  about: 'you' | 'them'
}

export function needSection({
  kind,
  needOf,
  sources,
  shown,
  age,
  adult,
  year,
  about,
}: NeedOptions): HTMLElement {
  const link = (key: string) => {
    const source = sources[key]
    return (
      source &&
      el(
        'li',
        {},
        el(
          'a',
          { class: 'need-source', href: source.url, target: '_blank', rel: 'noopener noreferrer' },
          source.title,
        ),
        `, ${source.publisher}. Read on ${source.accessed}.`,
      )
    )
  }
  /** A number never stands without its place, years, kind and sources. */
  const notesOf = ({ notes }: Figure) => notes.map((text) => el('small', {}, text))
  const sourceOf = (entry: Figure, name = '') =>
    el(
      'details',
      {},
      el(
        'summary',
        {},
        `${name}${KIND_LABELS[entry.kind]}, ${PLACES[entry.place]}, ${whenWords(entry.when)}. Source`,
      ),
      // The notes on a sum are about single jobs, which show them again below.
      ...(entry.sum ? notesOf(entry) : []),
      el('ul', {}, ...entry.sources.map(link)),
    )
  const figure = (shown: Figure, headline: string, text: string, ...more: Child[]) =>
    el(
      'div',
      { class: 'card need-figure' },
      el('b', {}, headline),
      el('p', {}, text),
      shown.sum &&
        el(
          'small',
          {},
          `${shown.measure === 'change-percent' ? 'Worked out by this app from the people in' : 'Added up by this app from'}: ${shown.names.join('; ')}.`,
        ),
      ...(shown.sum ? [] : notesOf(shown)),
      sourceOf(shown),
      ...more,
    )

  const growth = ({ growth, small }: Need): Child[] => {
    if (!growth) return []
    const { percent: change, allWork } = growth
    const all = allWork ? ` All jobs: ${figureWords(allWork)}.` : ''
    const few =
      small && change.value > 0 ? ' Few people work in it, so even fast growth means few jobs.' : ''
    return [
      figure(
        change,
        growthHeadline(growth),
        `${figureWords(change)} ${whenWords(change.when)}.${all}${few}`,
        ...(allWork ? notesOf(allWork) : []),
        // The rate of all jobs has a kind and sources of its own.
        allWork && sourceOf(allWork, 'All jobs: '),
      ),
    ]
  }
  const job = ({ title, employed, growth, openings, pay, education }: JobNeed): Child => {
    const figures = [employed, growth, openings, pay].filter((entry) => entry !== undefined)
    if (!figures.length && !education) return null
    return el(
      'details',
      {},
      el('summary', {}, title),
      education &&
        el(
          'div',
          { class: 'need-figure' },
          el('p', {}, 'Usual way in: ', el('b', {}, EDUCATION_LABELS[education.value])),
          el(
            'small',
            {},
            `${KIND_LABELS[education.kind]}, ${PLACES[shown.place]}, ${whenWords(education.when)}.`,
          ),
          el('ul', {}, ...education.sources.map(link)),
        ),
      ...figures.map((entry) => figure(entry, figureWords(entry), JOB_TEXT[entry.measure] ?? '')),
    )
  }
  const later = ({ later }: Need): Child => {
    const mark = directionMark(later.direction)
    return el(
      'div',
      { class: 'card need-figure' },
      el('b', {}, 'Later: ', markElement(mark)),
      later.drivers.length === 0 &&
        el(
          'p',
          {},
          later.early.length
            ? 'We found no source that looks that far ahead.'
            : 'We found no source that says where it is heading.',
        ),
      ...[...later.drivers, ...later.early].map((driver) => {
        const { title, body, until, direction, sources } = driver
        return el(
          'details',
          {},
          el('summary', {}, `${title}: ${directionMark(direction).word.toLowerCase()}`),
          el('p', {}, body),
          later.early.includes(driver) &&
            el('p', {}, `This looks ahead only to ${until}, so it does not say what comes later.`),
          el('small', {}, `Direction only${until ? `, up to ${until}` : ''}. Sources:`),
          el('ul', {}, ...sources.map(link)),
        )
      }),
    )
  }

  const years = el('div')
  const drawYears = (need: Need | undefined) => {
    const bar = workingYears(age(), countedUntil(need), year, about)
    const at = (to: number) => `${Math.min(1, (to - bar.start) / (bar.end - bar.start)) * 100}%`
    years.replaceChildren(
      el(
        'div',
        { class: 'need-years' },
        el('h3', {}, about === 'you' ? 'My working years' : 'Their working years'),
        el(
          'div',
          { class: 'years-bar', 'aria-hidden': 'true' },
          !!bar.counted && el('span', { class: 'counted', style: `inline-size: ${at(bar.counted)}` }),
          !!bar.grown && el('span', { class: 'grown', style: `inset-inline-start: ${at(bar.grown)}` }),
        ),
        el(
          'div',
          { class: 'years-ends', 'aria-hidden': 'true' },
          el('span', {}, `${bar.start}`),
          el('span', {}, `${bar.end}`),
        ),
        el('p', {}, bar.words),
        !!(bar.counted || bar.grown) &&
          el(
            'small',
            { 'aria-hidden': 'true' },
            [bar.counted && 'Filled: official numbers.', bar.grown && 'Line: age 18.']
              .filter(Boolean)
              .join(' '),
          ),
        askAge(),
      ),
    )
  }
  let asking = false
  const askAge = (): Child => {
    if (!adult) return null
    const now = adult.group()
    if (!asking)
      return button(
        now ? `Your age group: ${AGE_GROUPS[now].label}. Change it` : 'Show my own working years',
        {
          kind: 'quiet',
          onPress() {
            asking = true
            draw()
            const input = (chosen: string) => years.querySelector<HTMLElement>(`input${chosen}`)
            ;(input(':checked') ?? input(''))?.focus()
          },
        },
      )
    const finish = () => {
      asking = false
      draw()
      years.querySelector<HTMLElement>('button')?.focus()
    }
    const names = Object.entries(AGE_GROUPS).map(([value, { label }]) => ({
      value: value as AgeGroup | 'none',
      label,
    }))
    let picked: AgeGroup | 'none' | undefined = now ?? undefined
    return el(
      'div',
      { class: 'card' },
      choices<AgeGroup | 'none'>(
        'Pick your age group',
        [...names, ...(now ? [{ value: 'none' as const, label: 'Not given' }] : [])],
        { chosen: now ? [now] : [], columns: 3, onChange: ([value]) => (picked = value) },
      ),
      el('small', {}, 'This stays on this device. You can remove it here or in My data.'),
      button('Show them', {
        kind: 'main',
        onPress: () => {
          if (!picked) return finish()
          void adult.save(picked === 'none' ? null : picked).then(finish)
        },
      }),
      button('Skip', { kind: 'quiet', onPress: finish }),
    )
  }

  const status = el('p', { role: 'status', class: 'only-read' })
  const body = el('div', { class: 'need-body' })
  const draw = () => {
    const need = needOf(shown.place)
    const { now, openings, more = [], jobs = [] } = need ?? {}
    const perJob = jobs.map(job).filter(Boolean)
    const where = IN_PLACE[shown.place]
    const any = need && (now || need.growth || openings || more.length > 0)
    body.replaceChildren(
      ...[
        !any &&
          note('info', `We found no number for all of it ${where}. That does not mean the need is low.`),
        ...(need ? growth(need) : []),
        any && !need.growth && note('info', `We found no figure for its growth ${where}.`),
        now &&
          figure(
            now,
            figureWords(now),
            // A physicist counts for quantum technology too, and most of them work on something else.
            kind === 'fields' && now.sum
              ? `worked in these jobs ${where} ${whenWords(now.when)}. Not all of them work in this field.`
              : `worked in it ${where} ${whenWords(now.when)}.`,
          ),
        openings &&
          figure(
            openings,
            figureWords(openings),
            `expected ${where} ${whenWords(openings.when)}. Many are to take the place of people who leave.`,
          ),
        ...more.map((entry) =>
          figure(entry, figureWords(entry), `${entry.names.join('; ')}, ${whenWords(entry.when)}.`),
        ),
        need && later(need),
        perJob.length > 0 && el('h3', {}, 'Each job in numbers'),
        ...perJob,
      ].filter((child) => child !== false && child != null),
    )
    drawYears(need)
  }
  draw()

  return el(
    'section',
    { class: 'need' },
    el('h2', {}, 'Is it needed?'),
    choices(
      'Where',
      Object.entries(PLACES).map(([value, label]) => ({ value: value as Place, label })),
      {
        chosen: [shown.place],
        hideLegend: true,
        onChange([place]) {
          shown.place = place
          draw()
          status.textContent = `Need ${IN_PLACE[place]}.`
        },
      },
    ),
    status,
    body,
    years,
    el('p', {}, CHOOSE),
    howSure(),
  )
}

const JOB_TEXT: Partial<Record<Figure['measure'], string>> = {
  employed: 'People in this job.',
  'change-percent': 'Growth of this job.',
  openings: 'Many are to take the place of people who leave.',
  pay: 'Half earn more, and half earn less.',
}

const howSure = () => {
  const open = button('How sure is this?', {
    onPress: () =>
      openDialog({
        title: 'How sure is this?',
        content: [
          el(
            'dl',
            {},
            ...[
              [
                'Official count',
                'A statistics office counted it, or asked many workplaces and worked it out.',
              ],
              ['Official projection', 'A statistics office worked it out for about ten years.'],
              [
                'Estimate by an agency',
                'A large agency, such as the World Health Organization, worked it out. Nobody counted everyone.',
              ],
              ['Survey', 'What employers say they expect. An opinion.'],
              ['Industry study', 'A study of one industry, often made or paid for by that industry.'],
              ['What could happen', 'Only if countries take extra steps. Not what is expected.'],
              ['Direction only', 'A cause we know, such as more older people. No count.'],
            ].flatMap(([label, text]) => [el('dt', {}, el('b', {}, label)), el('dd', {}, text)]),
          ),
          note('info', 'A projection can be wrong. New inventions change jobs.'),
        ],
        actions: [{ label: 'Back', kind: 'main' }],
      }),
  })
  open.classList.add('not-on-paper')
  return open
}
