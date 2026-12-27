// A made-up museum wing for tests. It fills one room to its limit and uses every shape.
import { FORM_IDS } from '../../src/env/museum/forms'
import type { Exhibit, Wing } from '../../src/env/museum/wing'

const exhibit = (form: string): Exhibit => ({
  id: `sample-${form}`,
  name: `sample ${form}`,
  about: `A sample ${form} on a plinth.`,
  story: `This **${form}** is only a sample.`,
  form,
  sources: ['handbook'],
  ...(form === 'picture' && { image: { src: 'media/sample.svg', alt: 'A red circle' } }),
})
const forms = [...FORM_IDS, 'not-built-yet']

export const WING: Wing = {
  id: 'sample-wing',
  title: 'Sample wing',
  summary: 'A wing for tests.',
  sources: [
    {
      id: 'handbook',
      title: 'Museum handbook',
      publisher: 'Sample press',
      url: 'https://example.org/handbook',
      accessed: '2026-12-27',
      use: 'reference',
    },
  ],
  rooms: Array.from({ length: Math.ceil(forms.length / 8) }, (_, i) => ({
    id: `room-${i + 1}`,
    title: `Room ${i + 1}`,
    panel: `Welcome to room ${i + 1}.`,
    timeline: [
      { year: 1969, label: 'Third event' },
      { year: -3100, label: 'First event' },
      { year: 79, label: 'Second event' },
    ],
    exhibits: forms.slice(i * 8, i * 8 + 8).map(exhibit),
  })),
}
export const media = () =>
  `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><circle cx="40" cy="30" r="25" fill="#c00"/></svg>')}`
