import { site } from '../equipment/site'
import { CARE, simulateCare } from '../rigs/care'
import { simulateVitals, TO_MEASURE, VITALS } from '../rigs/vitals'

/** Everything the clinic room has. Course authors find the ids in docs/environments/clinic.md. */
export const CLINIC_EQUIPMENT = {
  ...CARE,
  ...VITALS,
  'training-manikin': { ...CARE['training-manikin'], accepts: TO_MEASURE },
  'second-manikin': { ...CARE['second-manikin'], accepts: TO_MEASURE },
}
const TOOLS = ['digital-thermometer', 'pulse-watch', 'pressure-cuff', 'finger-sensor']

export const { equipment, own, needsTable, createWorld } = site({
  equipment: CLINIC_EQUIPMENT,
  gearStation: 'wash station',
  stations: [
    { id: 'wash-station', name: 'wash station' },
    { id: 'bed-one', name: 'first bed' },
    { id: 'bed-two', name: 'second bed' },
    { id: 'chart-desk', name: 'chart desk' },
  ],
  fixed: {
    'wash-station': [
      'hand-sink',
      'hand-rub',
      'exam-gloves',
      'eye-shield',
      'isolation-gown',
      'surgical-mask',
      'waste-bin',
      'glow-lamp',
      'first-aid-kit',
    ],
    'bed-one': ['care-bed', 'training-manikin', 'bedside-record'],
    'bed-two': ['second-bed', 'second-manikin', 'second-record'],
    'chart-desk': ['patient-chart'],
  },
  tools: { 'bed-one': TOOLS },
  simulate(world) {
    simulateCare(world)
    simulateVitals(world)
  },
})
