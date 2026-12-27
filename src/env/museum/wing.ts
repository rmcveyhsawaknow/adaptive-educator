import type { Exhibit, Wing, WingRoom } from '../../schema/content'

// What the scene and the words of the museum both need to know about a wing. No three.js here.

export type { Exhibit, Wing, WingRoom }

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
