// Test page that puts a study model in any room, the way a lesson does. ?room= &model= &quality= &tilt= &flat
import { NAMED_ROOMS, type EnvironmentId } from '../../src/engine/environment'
import type { QualityMode } from '../../src/env/core/quality'
import { PlaceView } from '../../src/env/place-view'
import { EnvironmentGuide, ROOMS } from '../../src/env/registry'
import type { StudyModel } from '../../src/schema/content'
import { JOURNEY } from './journey'
import { media, WING } from './wing'

const query = new URLSearchParams(location.search)
const room = (query.get('room') ?? 'workshop') as EnvironmentId
const id = query.get('model') ?? 'petrol-engine'
const model = (await (await fetch(`/content/models/${id}.json`)).json()) as StudyModel
if (query.has('tilt')) model.tilt = Number(query.get('tilt'))

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = element<HTMLCanvasElement>('stage')
const view = new PlaceView(
  { view: element('view'), canvas, overlay: element('overlay'), panel: element('panel') },
  { quality: (query.get('quality') ?? 'low') as QualityMode, flat: query.has('flat') },
)
const KIND = {
  workshop: 'trade',
  'science-lab': 'science',
  museum: 'history',
  classroom: 'book',
  'study-nook': 'book',
  'world-location': 'geography',
  'field-station': 'science',
  'test-hall': 'science',
  'research-lab': 'science',
  'grid-control': 'science',
  cleanroom: 'science',
  clinic: 'science',
  'hydro-station': 'science',
} as const
const NAMED: readonly string[] = NAMED_ROOMS
const guide = new EnvironmentGuide(
  view,
  () => ({ space: room === 'classroom' ? 'shared' : 'private' }),
  () => {},
  ROOMS,
)
await guide.enter({
  course: {
    environment: {
      kind: KIND[room],
      ...(NAMED.includes(room) && { room: room as (typeof NAMED_ROOMS)[number] }),
    },
  },
  ...(room === 'museum' && { wing: WING, media }),
  ...(room === 'world-location' && { journey: JOURNEY }),
  study: { id: 'thing', model, media: (file) => `/content/models/media/${id}/${file}` },
})
const study = { guide, view, model, world: view.shown!.world, room: view.shown!.environment }
declare global {
  interface Window {
    study: typeof study
  }
}
window.study = study
