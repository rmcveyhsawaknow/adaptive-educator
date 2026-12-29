import type { Catalog } from '../equipment/outfit'
import { site } from '../equipment/site'
import { GOWN, HUNG, simulateTablets, TABLETS } from '../rigs/tablets'

/** Everything the cleanroom has. Course authors find the ids in docs/environments/cleanroom.md. */
export const CLEANROOM_EQUIPMENT = {
  ...GOWN,
  'first-aid-kit': {
    name: 'first aid kit',
    about: 'A green box with a white cross.',
  },
  ...TABLETS,
} satisfies Catalog

export const { equipment, own, needsTable, createWorld } = site({
  equipment: CLEANROOM_EQUIPMENT,
  gearStation: 'gowning room',
  stations: [
    { id: 'gowning-room', name: 'gowning room' },
    { id: 'production-room', name: 'production room' },
    { id: 'quality-bench', name: 'quality bench' },
  ],
  fixed: {
    'gowning-room': [...HUNG, 'hand-sink', 'first-aid-kit'],
    'production-room': ['tablet-press'],
    'quality-bench': ['tablet-scale', 'hardness-tester', 'dissolution-tester', 'batch-record'],
  },
  tools: { 'production-room': ['sample-tray'] },
  simulate: simulateTablets,
})
