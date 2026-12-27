import { markdown } from '../../app/text/markdown'
import { el } from '../../ui'
import type { World } from '../interaction/world'
import type { RoomRequest } from '../registry'
import { mountTour, storyWords } from '../tour'
import { EMPTY_WING, wallIds, yearName, type WingRoom } from './wing'

const panelWords = ({ panel = '', timeline = [] }: WingRoom) => [
  ...markdown(panel),
  timeline.length > 0 &&
    el(
      'ol',
      { class: 'tour-timeline' },
      ...timeline.map(({ year, label }) => el('li', {}, el('strong', {}, yearName(year)), ` ${label}`)),
    ),
]

const panelSaid = ({ panel = '', timeline = [] }: WingRoom) =>
  [panel, ...timeline.map(({ year, label }) => `${yearName(year)}: ${label}`)].filter(Boolean).join('\n\n')

/** The labels of the museum, and a tour through the wing. */
export function mountWords(
  root: HTMLElement,
  world: World,
  { wing = EMPTY_WING, media, listen }: RoomRequest,
): () => void {
  const stops = wing.rooms.flatMap((room) => {
    const ids = wallIds(wing, room)
    const wall = [room.panel && ids.panel, room.timeline?.length && ids.timeline].filter(
      (id) => !!id,
    ) as string[]
    return [
      ...(wall.length
        ? [{ ids: wall, title: room.title, build: () => panelWords(room), say: panelSaid(room) }]
        : []),
      ...room.exhibits.map((exhibit) => ({
        ids: [exhibit.id],
        title: exhibit.name,
        say: exhibit.story,
        build: () => storyWords(exhibit, wing.sources, media),
      })),
    ]
  })
  return mountTour(root, world, {
    label: 'Museum tour',
    title: wing.title,
    summary: wing.summary,
    stops,
    listen,
  })
}
