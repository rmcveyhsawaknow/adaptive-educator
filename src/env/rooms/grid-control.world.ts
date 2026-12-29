import type { Catalog } from '../equipment/outfit'
import { site } from '../equipment/site'
import { GRID, simulateGrid } from '../rigs/grid'
import { DATA_LOGGER } from '../rigs/logger'
import { PROTECTION, simulateProtection } from '../rigs/protection'

/** Everything the grid control center has. Course authors find the ids in docs/environments/grid-control.md. */
export const GRID_EQUIPMENT = {
  'hard-hat': {
    name: 'hard hat',
    about: 'A yellow helmet that does not carry current, for work in the yard.',
    wearable: true,
  },
  'face-shield': {
    name: 'face shield',
    about: 'A clear, curved shield that keeps the heat of an arc from your face.',
    wearable: true,
  },
  'insulating-gloves': {
    name: 'insulating gloves',
    about:
      'Thick rubber gloves with leather over them. Before each use, look for holes and fill them with air.',
    wearable: true,
  },
  'first-aid-kit': {
    name: 'first aid kit',
    about: 'A green box with a white cross.',
  },
  ...DATA_LOGGER,
  ...GRID,
  ...PROTECTION,
} satisfies Catalog

export const { equipment, own, needsTable, createWorld } = site({
  equipment: GRID_EQUIPMENT,
  gearStation: 'yard door',
  stations: [
    { id: 'control-room', name: 'control room' },
    { id: 'planning-desk', name: 'planning desk' },
    { id: 'relay-room', name: 'relay room' },
    { id: 'yard-door', name: 'yard door' },
    { id: 'substation-yard', name: 'substation yard' },
  ],
  fixed: {
    'control-room': ['grid-board'],
    'planning-desk': ['region-planner'],
    'relay-room': ['relay-panel'],
    'yard-door': ['hard-hat', 'face-shield', 'insulating-gloves', 'first-aid-kit'],
    'substation-yard': ['line-bay'],
  },
  tools: {
    'control-room': ['data-logger'],
    'substation-yard': ['voltage-detector'],
  },
  simulate(world) {
    simulateGrid(world)
    simulateProtection(world)
  },
})
