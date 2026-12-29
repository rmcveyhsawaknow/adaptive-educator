import { tableRoom } from '../equipment/tabletop'
import type { WorldModule } from '../registry'

export const NOOK_THEMES = ['spruce', 'clay', 'plum'] as const
export const NOOK_TIMES = ['day', 'evening', 'night'] as const

/** The learner's own room. They set its colors, the light and the time of day with the things in it. */
export const createWorld: WorldModule['createWorld'] = ({ bay, materials }) =>
  tableRoom({
    start: bay,
    materials,
    stations: [
      { id: 'desk', name: 'desk' },
      { id: 'chair', name: 'reading chair' },
    ],
    things: [
      {
        id: 'book',
        name: 'open book',
        station: 'desk',
        about: 'Pictures from your lesson appear on its pages and on the board above the desk.',
      },
      {
        id: 'lamp',
        name: 'desk lamp',
        station: 'desk',
        about: 'A brass lamp that lights the desk.',
        controls: [{ type: 'switch', property: 'on', on: true }],
      },
      {
        id: 'window',
        name: 'window',
        station: 'desk',
        about: 'It looks out over the garden. Choose the time of day you like to study in.',
        controls: [
          {
            type: 'choice',
            property: 'time',
            name: 'time of day',
            options: NOOK_TIMES.map((value) => ({ value, label: value })),
            value: 'evening',
          },
        ],
      },
      {
        id: 'paint',
        name: 'paint cards',
        station: 'chair',
        about: 'Three sets of colors for this room. Pick the one you like.',
        controls: [
          {
            type: 'choice',
            property: 'theme',
            name: 'room colors',
            options: [
              { value: 'spruce', label: 'spruce green' },
              { value: 'clay', label: 'warm clay' },
              { value: 'plum', label: 'soft plum' },
            ] satisfies { value: (typeof NOOK_THEMES)[number]; label: string }[],
            value: 'spruce',
          },
        ],
      },
      {
        id: 'globe',
        name: 'globe',
        station: 'chair',
        about: 'A small globe on a brass stand. The Earth turns once a day, toward the east.',
      },
    ],
  })
