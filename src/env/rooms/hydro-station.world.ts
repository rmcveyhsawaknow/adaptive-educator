import type { Catalog } from '../equipment/outfit'
import { site } from '../equipment/site'
import { HYDRO, simulateHydro } from '../rigs/hydro'
import { DATA_LOGGER } from '../rigs/logger'

/** Everything the hydropower station has. Course authors find the ids in docs/environments/hydro-station.md. */
export const HYDRO_EQUIPMENT = {
  'first-aid-kit': {
    name: 'first aid kit',
    about: 'A green box with a white cross.',
  },
  ...DATA_LOGGER,
  ...HYDRO,
} satisfies Catalog

export const { equipment, own, needsTable, createWorld } = site({
  equipment: HYDRO_EQUIPMENT,
  gearStation: 'design office',
  stations: [
    { id: 'design-office', name: 'design office' },
    { id: 'dam-crest', name: 'dam' },
    { id: 'pipe-tunnel', name: 'pipe tunnel' },
    { id: 'turbine-floor', name: 'turbine floor' },
    { id: 'generator-hall', name: 'generator hall' },
    { id: 'control-room', name: 'control room' },
  ],
  fixed: {
    'design-office': ['station-board', 'first-aid-kit'],
    'dam-crest': ['earth-dam'],
    'pipe-tunnel': ['pressure-pipe'],
    'turbine-floor': ['pump-turbine'],
    'generator-hall': ['motor-generator'],
    'control-room': ['station-controller'],
  },
  tools: { 'design-office': ['data-logger'] },
  simulate: simulateHydro,
})
