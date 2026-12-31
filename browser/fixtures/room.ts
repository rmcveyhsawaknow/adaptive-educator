// Test page that shows one real room: room.html?room=study-nook&bay=chair
import '../../src/env/equipment/simulation'
import type { EnvironmentId } from '../../src/engine/environment'
import { Stage } from '../../src/env/core/stage'
import { interactive, type InteractiveEnvironment } from '../../src/env/interaction/interactive'
import { ROOMS } from '../../src/env/registry'
import type { GradeBand } from '../../src/schema/content'

import { JOURNEY } from './journey'
import {
  BOARDS,
  MODELS,
  QUBITS,
  FINDINGS,
  GLOBE,
  GRAPHS,
  HISTORY,
  LANDS_AND_ROUTES,
  MATERIALS,
  MATH,
  NETWORK,
  PHOTONS,
  PICTURES,
  TOWN,
  WARMTH,
  WOODWORK,
} from './materials'
import { media, WING } from './wing'

const query = new URLSearchParams(location.search)
const { world: loadWorld, scene: loadScene, words } = ROOMS[query.get('room') as EnvironmentId]!
const [{ createWorld }, { create }] = await Promise.all([loadWorld(), loadScene()])
const request = {
  bay: query.get('bay') ?? undefined,
  variant: query.get('variant') ?? undefined,
  wing: query.has('wing') ? WING : undefined,
  journey: query.has('journey') ? JOURNEY : undefined,
  media,
  materials:
    {
      box: WOODWORK,
      globe: GLOBE,
      math: MATH,
      graphs: GRAPHS,
      boards: BOARDS,
      models: MODELS,
      qubits: QUBITS,
      network: NETWORK,
      pictures: PICTURES,
      history: HISTORY,
      layers: LANDS_AND_ROUTES,
      town: TOWN,
      warmth: WARMTH,
      findings: FINDINGS,
      photons: PHOTONS,
    }[query.get('materials')!] ?? (query.has('materials') ? MATERIALS : undefined),
  gradeBand: (query.get('band') ?? undefined) as GradeBand | undefined,
}
const world = createWorld(request)

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = element<HTMLCanvasElement>('stage')
const stage = new Stage(canvas)
// For tests of words only. Drawing a full room can take a slow machine many seconds.
if (query.has('still')) stage.pause()
let environment!: InteractiveEnvironment
await stage.goTo(
  interactive(async (context) => (environment = await create(context, request, world)), {
    canvas,
    overlay: element('overlay'),
    panel: element('panel'),
  }),
)

const { mountWords } = (await words?.()) ?? {}
mountWords?.(element('panel'), world, request)

const room = { stage, world, environment }
declare global {
  interface Window {
    room: typeof room
  }
}
window.room = room
