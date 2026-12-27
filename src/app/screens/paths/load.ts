// What the pages about paths share: the learner's decisions, cards and tasters.
import { makePlan } from '../../../engine/learn.ts'
import { dayOf } from '../../../engine/mastery.ts'
import { isFollowed } from '../../../engine/pathways.ts'
import type { Planner } from '../../../engine/plan.ts'
import type { PathwayNote } from '../../../engine/records.ts'
import type { PathwayCard } from '../../../schema/content-index.ts'
import { el, icon, toast, type IconName } from '../../../ui'
import { hrefTo, type Route } from '../../router.ts'
import type { AppContext, Learner } from '../../screen.ts'
import type { Dashboard } from '../dashboard/load.ts'
import './paths.css'

export type Family = PathwayCard['family']

export const FAMILIES: Record<Family, { tag: string; title: string; icon: IconName }> = {
  trade: { tag: 'Trade', title: 'Trades', icon: 'tool' },
  technical: { tag: 'Technical', title: 'Technical work', icon: 'flask' },
  advanced: { tag: 'Study', title: 'Advanced study', icon: 'book' },
}

/** Pages that are not a path. No path can have these ids, because file ids hold no dots. */
export const PAGES = { all: 'every.path', compare: 'compare.paths', likes: 'what.i.like' } as const

export const pageOf = (id?: string): Route => ({ name: 'pathway', ...(id && { id }) })

export const familyTag = (family: Family) => el('span', { class: 'tag' }, FAMILIES[family].tag)

export const couldNotSave = (error: unknown) => {
  console.error(error)
  toast('This could not be saved. Try again.')
}

/** What the learner decided about each path. */
export class Notes {
  readonly #store: AppContext['store']
  readonly learner: string
  readonly #planner: Planner
  #notes: Readonly<Record<string, PathwayNote>>

  constructor({ store }: AppContext, { profile }: Learner, { planner, state }: Dashboard) {
    this.#store = store
    this.learner = profile.id
    this.#planner = planner
    this.#notes = state.records.pathways ?? {}
  }

  of(id: string): PathwayNote {
    return this.#notes[id] ?? {}
  }

  /**
   * Saves it, with a plan that fits it. Resolves to whether that worked. The learner is told when it did not.
   */
  async set(id: string, note: PathwayNote): Promise<boolean> {
    let next = this.#notes
    try {
      await this.#store.changeEngine(this.learner, (state) => {
        next = { ...state.records.pathways, [id]: note }
        const records = { ...state.records, pathways: next }
        const { plan } = state.records
        const decided = plan && plan.day === dayOf(Date.now()) && note.choice !== this.of(id).choice
        return {
          records: {
            pathways: next,
            ...(decided && makePlan(this.#planner, { ...state, records }, Date.now()).records),
          },
        }
      })
    } catch (error) {
      couldNotSave(error)
      return false
    }
    this.#notes = next
    return true
  }
}

/** Paths opened since the app started. Going back to one is not a new choice. */
const opened = new Set<string>()

/**
 * Links to paths. Opening one of several is a free choice, which tells the engine what the learner likes. Going
 * back to a path, or to one they follow, is not.
 */
export function pathLinks(
  cards: readonly PathwayCard[],
  detail: (card: PathwayCard) => string,
  { record, notes }: { record?: AppContext['record'] | undefined; notes?: Notes | undefined } = {},
): HTMLElement {
  return el(
    'ul',
    { class: 'link-list path-list' },
    ...cards.map((card) => {
      const { id, title, family } = card
      const link = el(
        'a',
        { href: hrefTo(pageOf(id)) },
        icon(FAMILIES[family].icon),
        el('span', {}, el('b', {}, title), el('small', {}, detail(card))),
        familyTag(family),
      )
      link.addEventListener('click', () => {
        const key = `${notes?.learner}.${id}`
        if (cards.length < 2 || isFollowed(notes?.of(id)) || opened.has(key)) return
        opened.add(key)
        record?.({ verb: 'chose', among: 'pathway', object: id, offered: cards.map(({ id }) => id) })
      })
      return el('li', {}, link)
    }),
  )
}

/** Families take turns, so the first few always differ. The order within a family is kept. */
export function mixed(cards: readonly PathwayCard[]): PathwayCard[] {
  const seen = new Map<Family, number>()
  return cards
    .map((card) => {
      const turn = seen.get(card.family) ?? 0
      seen.set(card.family, turn + 1)
      return { card, turn }
    })
    .sort((a, b) => a.turn - b.turn)
    .map(({ card }) => card)
}
