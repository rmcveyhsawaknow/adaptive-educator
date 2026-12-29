import type { Catalog } from '../equipment/outfit'
import { site } from '../equipment/site'
import { CHEMISTRY, simulateChemistry } from '../rigs/chemistry'
import { FIELDS, simulateFields } from '../rigs/fields'
import { LIFE, simulateLife } from '../rigs/life'
import { LIGHT, simulateLight } from '../rigs/light'
import { DATA_LOGGER } from '../rigs/logger'
import { MOTION, simulateMotion } from '../rigs/motion'
import { PHOTONS, simulatePhotons } from '../rigs/photons'

/** Everything the research lab has. Course authors find the ids in docs/environments/research-lab.md. */
export const RESEARCH_EQUIPMENT = {
  'safety-goggles': {
    name: 'safety goggles',
    about: 'Clear goggles with a soft edge that seals against your face, so splashes cannot get in.',
    wearable: true,
  },
  'lab-gloves': {
    name: 'lab gloves',
    about: 'Thin blue gloves. Take a new pair when they tear or get wet.',
    wearable: true,
  },
  'first-aid-kit': {
    name: 'first aid kit',
    about: 'A green box with a white cross.',
  },
  ...DATA_LOGGER,
  ...CHEMISTRY,
  ...LIGHT,
  ...MOTION,
  ...FIELDS,
  ...LIFE,
  ...PHOTONS,
} satisfies Catalog

export const { equipment, own, needsTable, createWorld } = site({
  equipment: RESEARCH_EQUIPMENT,
  gearStation: 'entrance',
  stations: [
    { id: 'entrance', name: 'entrance' },
    { id: 'chemistry', name: 'chemistry bench' },
    { id: 'light', name: 'light bench' },
    { id: 'photons', name: 'photon table' },
    { id: 'motion', name: 'motion and signals bench' },
    { id: 'fields', name: 'pendulum and magnet bench' },
    { id: 'dna', name: 'DNA bench' },
    { id: 'microbes', name: 'microbe bench' },
  ],
  fixed: {
    entrance: ['safety-goggles', 'lab-gloves', 'laser-goggles', 'first-aid-kit'],
    chemistry: ['titrator', 'calorimeter', 'half-cells'],
    light: ['spectrophotometer', 'optical-bench'],
    photons: ['photon-bench', 'key-bench'],
    motion: ['air-track', 'oscilloscope'],
    fields: ['pendulum-timer', 'magnet-coil'],
    dna: ['thermal-cycler', 'gel-box'],
    microbes: ['incubator', 'gas-burner'],
  },
  tools: {
    entrance: ['data-logger'],
    chemistry: ['salt-jar', 'metal-block'],
    light: ['cuvette', 'light-source'],
    motion: ['sensor'],
    dna: ['sample-tube', 'dna-ladder'],
    microbes: ['wire-loop', 'pipette', 'culture-bottle', 'culture-plate'],
  },
  simulate(world) {
    simulateChemistry(world)
    simulateLight(world)
    simulateMotion(world)
    simulateFields(world)
    simulateLife(world)
    simulatePhotons(world)
  },
})
