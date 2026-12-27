import type { Course } from '../../schema/content'

// A museum wing as content describes it (content/wings/<id>.json). No three.js here.

export interface Exhibit {
  id: string
  name: string
  /** What a person would see. Plain text. */
  about: string
  /** Why it matters. Markdown. */
  story: string
  /** Which built-in shape shows it. The ids are in docs/environments/museum.md. */
  form: string
  image?: { src: string; alt: string; caption?: string; source?: string }
  /** As text, because many dates are not exact: "about 1250 BCE". */
  date?: string
  origin?: string
  sources: string[]
}

export interface WingRoom {
  id: string
  title: string
  /** What the panel on the wall says. Markdown. */
  panel?: string
  /** Years before the common era are negative. */
  timeline?: { year: number; label: string }[]
  exhibits: Exhibit[]
}

export interface Wing {
  id: string
  title: string
  summary: string
  sources: Course['sources']
  rooms: WingRoom[]
}

/** Shown when a course has no wing of its own yet. */
export const EMPTY_WING: Wing = {
  id: 'empty-gallery',
  title: 'Museum',
  summary: 'This gallery has no exhibits yet.',
  sources: [],
  rooms: [{ id: 'gallery', title: 'Empty gallery', exhibits: [] }],
}

export function yearName(year: number): string {
  if (year < 0) return `${-year} BCE`
  return year < 1000 ? `${year} CE` : String(year)
}

/** The panel and the timeline of a room are things too. Their ids give way when an exhibit has the same one. */
export function wallIds(wing: Wing, room: WingRoom): { panel: string; timeline: string } {
  const taken = new Set(
    wing.rooms.flatMap(({ id, exhibits }) => [id, ...exhibits.map((exhibit) => exhibit.id)]),
  )
  const free = (id: string): string => (taken.has(id) ? free(`wall-${id}`) : id)
  return { panel: free(`${room.id}-panel`), timeline: free(`${room.id}-timeline`) }
}
