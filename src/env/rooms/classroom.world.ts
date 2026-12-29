import { tableRoom } from '../equipment/tabletop'
import type { WorldModule } from '../registry'

/** How many simulated classmates are in the room. */
export const COMPANY = ['full', 'few', 'none'] as const

/** Book work among simulated classmates. They work on their own things and never react to the learner. */
export const createWorld: WorldModule['createWorld'] = ({ bay, materials }) =>
  tableRoom({
    start: bay,
    materials,
    stations: [
      { id: 'seat', name: 'desk' },
      { id: 'library', name: 'book corner' },
    ],
    things: [
      {
        id: 'board',
        name: 'board',
        station: 'seat',
        about: 'Pictures from your lesson appear here. The words are always on the page beside this view.',
      },
      {
        id: 'notebook',
        name: 'notebook',
        station: 'seat',
        about: 'Your own notebook. Pictures from your lesson appear on it too.',
      },
      {
        id: 'seating',
        name: 'seating chart',
        station: 'seat',
        about:
          'The classmates here are simulated. They are not real people, and nobody can see you or your work.',
        controls: [
          {
            type: 'choice',
            property: 'company',
            name: 'class',
            options: [
              { value: 'full', label: 'five classmates' },
              { value: 'few', label: 'two classmates' },
              { value: 'none', label: 'no classmates' },
            ] satisfies { value: (typeof COMPANY)[number]; label: string }[],
            value: 'full',
          },
        ],
      },
      {
        id: 'globe',
        name: 'globe',
        station: 'library',
        about: 'A globe of the Earth. About seven tenths of the surface is covered by water.',
      },
      {
        id: 'plant',
        name: 'plant',
        station: 'library',
        about: 'A leafy plant that the class takes turns to water.',
      },
    ],
  })
