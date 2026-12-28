import { site } from '../equipment/site'
import type { Catalog } from '../equipment/outfit'
import { CONTROL, simulateControl } from '../rigs/control'
import { ELECTRONICS, simulateElectronics } from '../rigs/electronics'
import { FLUIDS, simulateFluids } from '../rigs/fluids'
import { LOGIC, simulateLogic } from '../rigs/logic'
import { DATA_LOGGER } from '../rigs/logger'
import { MACHINES, simulateMachines } from '../rigs/machines'
import { MATERIALS, simulateMaterials } from '../rigs/materials'
import { simulateStructures, STRUCTURES } from '../rigs/structures'

/** Everything the engineering test hall has. Course authors find the ids in docs/environments/test-hall.md. */
export const HALL_EQUIPMENT = {
  'safety-goggles': {
    name: 'safety goggles',
    about: 'Clear goggles that wrap around the side of your face.',
    wearable: true,
  },
  'first-aid-kit': {
    name: 'first aid kit',
    about: 'A green box with a white cross.',
  },
  ...DATA_LOGGER,
  ...MATERIALS,
  ...STRUCTURES,
  ...FLUIDS,
  ...MACHINES,
  ...CONTROL,
  ...ELECTRONICS,
  ...LOGIC,
} satisfies Catalog

export const { equipment, own, needsTable, createWorld } = site({
  equipment: HALL_EQUIPMENT,
  gearStation: 'entrance',
  stations: [
    { id: 'entrance', name: 'entrance' },
    { id: 'materials', name: 'materials bay' },
    { id: 'structures', name: 'structures bay' },
    { id: 'fluids', name: 'water bay' },
    { id: 'wind', name: 'wind bay' },
    { id: 'machines', name: 'machines bay' },
    { id: 'drives', name: 'drives bay' },
    { id: 'control', name: 'control bay' },
    { id: 'electronics', name: 'electronics bay' },
  ],
  fixed: {
    entrance: ['safety-goggles', 'first-aid-kit'],
    materials: ['load-frame', 'beam-rig', 'column-rig'],
    structures: ['truss-rig', 'soil-box'],
    fluids: ['flow-bench', 'dye-tube'],
    wind: ['wind-tunnel'],
    machines: ['rotor-rig', 'heat-exchanger'],
    drives: ['motor-brake', 'transformer'],
    control: ['tank-rig', 'microcontroller'],
    electronics: ['logic-board', 'ac-bench', 'amplifier-board'],
  },
  tools: {
    entrance: ['data-logger'],
    materials: ['test-sample', 'test-beam'],
    structures: ['drain-rod'],
    wind: ['wing-section', 'test-body'],
    control: ['rule-card', 'program-line'],
    electronics: [
      'transistor',
      'op-amp',
      'chip-and',
      'chip-or',
      'chip-not',
      'chip-nand',
      'chip-nor',
      'chip-xor',
      'chip-flip-flop',
    ],
  },
  simulate(world) {
    simulateMaterials(world)
    simulateStructures(world)
    simulateFluids(world)
    simulateMachines(world)
    simulateControl(world)
    simulateElectronics(world)
    simulateLogic(world)
  },
})
