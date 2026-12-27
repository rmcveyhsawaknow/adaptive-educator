import { COLOR, SIZE, type Kit } from '../look'
import { ModelSet } from './models'

/** Drawn larger than in real life, so that small parts can be seen and tapped on a phone. */
const METERS_PER_INCH = { 'fraction-strip': 0.07, 'paper-strip': 0.12, 'paper-card': 0.12 }
export type Sized = keyof typeof METERS_PER_INCH
export const isSized = (equipment = ''): equipment is Sized => Object.hasOwn(METERS_PER_INCH, equipment)
export const widthOf = (equipment: Sized, inches: number) => inches * METERS_PER_INCH[equipment]

const COLORS = [
  COLOR.coral,
  COLOR.teal,
  COLOR.brass,
  COLOR.plum,
  COLOR.leaf,
  COLOR.denim,
  COLOR.terracotta,
  COLOR.spruce,
]

/** Strips and cards as wide as they are long. Each kind of strip on the table has a color of its own. */
export function drawSized(kit: Kit, equipment: Sized, inches: number, color: number): Kit {
  const width = widthOf(equipment, inches)
  if (equipment === 'paper-card')
    return kit
      .box([width, 0.006, 0.26], COLOR.paper, { at: [0, 0.003, 0] })
      .box([width - 0.04, 0.002, 0.12], COLOR.sky, { at: [0, 0.007, -0.05] })
  return kit.box([width - 0.004, 0.012, 0.08], COLORS[color % COLORS.length], { at: [0, 0.006, 0] })
}

const pen =
  (width: number, body: number, tip: number) =>
  (kit: Kit): Kit =>
    kit
      .cylinder(width, 0.15, body, { at: [0, width, 0], turn: [0, 0, Math.PI / 2] }, 8)
      .cone(width, 0.03, tip, { at: [0.09, width, 0], turn: [0, 0, -Math.PI / 2] }, 8)

export const TABLETOP_MODELS = new ModelSet({
  ruler: {
    pose: 'standing',
    draw(kit) {
      kit.box([0.5, 0.01, 0.06], COLOR.pine, { at: [0, 0.005, 0] })
      for (let i = 0; i <= 10; i++)
        kit.box([0.003, 0.002, i % 5 ? 0.018 : 0.03], COLOR.iron, {
          at: [-0.23 + i * 0.046, 0.011, 0.028 - (i % 5 ? 0.009 : 0.015)],
        })
      return kit
    },
  },
  counter: {
    pose: 'standing',
    draw: (kit) => kit.cylinder(0.026, 0.012, COLOR.coral, { at: [0, 0.006, 0] }, 16),
  },
  tray: {
    pose: 'standing',
    draw(kit) {
      kit.box([0.36, 0.01, 0.24], COLOR.teal, { at: [0, 0.005, 0] })
      for (const s of [-1, 1])
        kit
          .box([0.36, 0.03, 0.01], COLOR.teal, { at: [0, 0.015, s * 0.115] })
          .box([0.01, 0.03, 0.24], COLOR.teal, { at: [s * 0.175, 0.015, 0] })
      return kit
    },
  },
  card: {
    pose: 'standing',
    draw(kit) {
      kit.box([0.15, 0.005, 0.1], COLOR.paper, { at: [0, 0.0025, 0] })
      for (let i = 0; i < 3; i++)
        kit.box([i === 2 ? 0.07 : 0.12, 0.002, 0.006], COLOR.slate, {
          at: [i === 2 ? -0.025 : 0, 0.006, -0.025 + i * 0.024],
        })
      return kit
    },
  },
  chart: {
    pose: 'standing',
    draw(kit) {
      kit.box([0.68, 0.005, 0.36], COLOR.cream, { at: [0, 0.0025, 0] })
      for (const x of [-0.113, 0.113]) kit.box([0.004, 0.002, 0.33], COLOR.slate, { at: [x, 0.006, 0] })
      return kit
    },
  },
  pencil: { pose: 'standing', draw: pen(0.007, COLOR.brass, COLOR.pine) },
  highlighter: { pose: 'standing', draw: pen(0.012, COLOR.lamplight, COLOR.iron) },
})

export const TABLE = { width: 1.4, depth: 0.8, height: SIZE.deskHeight }
