import { Group } from 'three'
import { firstAidKit, ModelSet, type Model } from '../equipment/models'
import { isOn, panel, remade, rigTable as table, show, type Panel } from '../equipment/rig-parts'
import { placed, WALL, type Bay } from '../equipment/shop'
import { siteScene, type Bring } from '../equipment/site-scene'
import { standing } from '../lab/drawing'
import { COLOR, Kit, SAFETY } from '../look'
import type { CLEANROOM_EQUIPMENT } from './cleanroom.world'

// The cleanroom of a medicine factory: a room to dress in, a tablet press and a bench that tests the tablets. What can
// be done there is in cleanroom.world.ts.

const { PI } = Math
const WHITE = 0xe9eef0
const FLOOR = 0xc3cdd2
const STEEL = { finish: 'metal' } as const
/** Seconds in which the press goes round once. Slower than a real one, so that nothing flickers. */
const ROUND = 6

const PRESS = { y: 1.24, radius: 0.36, screen: { at: [0.86, 1.62, 0.1], size: [0.52, 0.42] } as Panel }
const SHOWN = {
  scale: { at: [0, 0.055, 0.157], size: [0.3, 0.075] } as Panel,
  jaws: { at: [0, 0.2, 0.09], size: [0.22, 0.09] } as Panel,
  bath: { at: [0, 0.6, 0.05], size: [0.5, 0.12] } as Panel,
}

/** Smooth panels with a gray skirting, as in a room that is washed every day */
const panels = (kit: Kit) => {
  for (const x of [-1.5, 0, 1.5]) kit.box([0.02, 2.5, 0.01], COLOR.steel, { at: [x, 1.35, WALL + 0.01] })
  kit.box([5.86, 0.1, 0.03], COLOR.steel, { at: [0, 0.05, WALL + 0.02] })
}

function gowningRoom(): Bay {
  const hang = (equipment: string, x: number, y: number) => {
    const object = MODEL_SET.build(equipment)
    object.position.set(x, y, WALL + 0.16)
    return object
  }
  const aid = firstAidKit()
  aid.position.set(-2.4, 1.6, WALL + 0.06)
  const sink = new Kit()
    .box([0.62, 0.2, 0.42], COLOR.steel, { at: [0, 0.86, 0], ...STEEL })
    .box([0.5, 0.02, 0.3], 0x7d8a90, { at: [0, 0.962, 0.01] })
    .cylinder(0.018, 0.26, COLOR.steel, { at: [0, 1.09, -0.15], ...STEEL })
    .cylinder(0.016, 0.16, COLOR.steel, { at: [0, 1.21, -0.08], turn: [PI / 2, 0, 0], ...STEEL })
    .box([0.12, 0.2, 0.09], WHITE, { at: [-0.22, 1.42, -0.18] })
    .box([0.26, 0.2, 0.1], WHITE, { at: [0.16, 1.45, -0.18] })
    .box([0.18, 0.05, 0.02], COLOR.paper, { at: [0.16, 1.34, -0.14] })
  return {
    wall: WHITE,
    build(kit) {
      panels(kit)
      kit
        .box([2.8, 0.05, 0.05], COLOR.steel, { at: [0.65, 1.98, WALL + 0.05], ...STEEL })
        // The bench to swing over, with a red line in front of it
        .box([2.4, 0.06, 0.4], COLOR.steel, { at: [0.9, 0.46, -1.2], ...STEEL })
        .box([2.3, 0.43, 0.06], COLOR.steel, { at: [0.9, 0.22, -1.2] })
        .box([5.8, 0.006, 0.06], SAFETY.stop, { at: [0, 0.004, -0.85] })
        // A mirror to look for gaps
        .box([0.56, 1.5, 0.02], COLOR.steel, { at: [2.4, 1.2, WALL + 0.03] })
        .box([0.5, 1.44, 0.01], 0xc9dde3, { at: [2.4, 1.2, WALL + 0.045] })
    },
    fixed: {
      'shoe-covers': hang('shoe-covers', 0.48, 1.6),
      'hair-net': hang('hair-net', 1.83, 1.68),
      'face-mask': hang('face-mask', 1.14, 1.68),
      coverall: hang('coverall', -0.02, 1.36),
      'clean-boots': hang('clean-boots', 1.5, 1.55),
      goggles: hang('goggles', -0.55, 1.68),
      'clean-gloves': hang('clean-gloves', 0.82, 1.62),
      'hand-sink': placed(sink, [-1.6, 0, WALL + 0.26]),
      'first-aid-kit': aid,
    },
    bench: { at: [0.9, 0.49, -1.2], width: 2.2, depth: 0.36 },
    shadows: [
      { at: [0.9, 0.01, -1.2], size: [2.7, 0.7] },
      { at: [-1.6, 0.01, WALL + 0.3], size: [0.9, 0.6] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.75, 2.3], target: [0, 1.15, -2.4] },
  }
}

function productionRoom(): Bay {
  const press = new Kit()
  const { y, radius, screen } = PRESS
  press
    .box([1.15, 0.95, 0.95], COLOR.steel, { at: [0, 0.475, 0], ...STEEL })
    .box([1.15, 0.34, 0.95], COLOR.steel, { at: [0, 1.82, 0], ...STEEL })
    // Clear doors on both sides, and the back
    .box([1.05, 0.7, 0.04], 0xb4c2c7, { at: [0, 1.3, -0.44] })
    // The hopper with the powder, and the shoe that feeds it onto the table
    .cylinder([0.24, 0.07], 0.34, COLOR.steel, { at: [-0.22, 2.17, 0], ...STEEL })
    .cylinder(0.05, 0.13, COLOR.steel, { at: [-0.22, 1.6, 0.1], ...STEEL })
    .cylinder(0.03, 0.34, COLOR.steel, { at: [-0.4, 1.46, 0.2], ...STEEL })
    .box([0.24, 0.05, 0.05], COLOR.steel, { at: [-0.31, 1.6, 0.15] })
    .box([0.2, 0.05, 0.16], COLOR.brass, { at: [-0.36, y + 0.07, 0.2] })
    // The chute, and a box for the tablets
    .box([0.13, 0.025, 0.42], COLOR.steel, { at: [0.3, 1.03, 0.52], turn: [0.45, 0, 0] })
    .box([0.36, 0.2, 0.3], WHITE, { at: [0.3, 0.72, 0.68] })
    .box([0.3, 0.02, 0.24], COLOR.paper, { at: [0.3, 0.825, 0.68] })
    .box([0.06, 0.8, 0.06], COLOR.steel, { at: [0.86, 1, 0.06] })
    .box([screen.size[0] + 0.05, screen.size[1] + 0.05, 0.05], COLOR.slate, { at: [0.86, 1.62, 0.07] })
    .cylinder(0.035, 0.03, SAFETY.stop, { at: [0.86, 1.33, 0.1], turn: [PI / 2, 0, 0] })
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      press.box([0.05, 0.72, 0.05], COLOR.steel, { at: [x * 0.55, 1.3, z * 0.44], ...STEEL })
  press.cylinder(radius + 0.03, 0.08, COLOR.iron, { at: [0, y - 0.09, 0] }, 28)
  return {
    wall: WHITE,
    build(kit) {
      panels(kit)
      table(kit, [1.75, 0.78, -1.55], 1.1, 0.5)
      // A window to the hall, and barrels of powder
      kit
        .box([1.2, 0.8, 0.02], 0xb9d3db, { at: [-2, 1.6, WALL + 0.02] })
        .box([1.28, 0.05, 0.04], COLOR.steel, { at: [-2, 1.18, WALL + 0.03] })
      for (const x of [-2.4, -1.75])
        kit
          .cylinder(0.27, 0.72, 0x5a86a8, { at: [x, 0.37, -2.1] }, 18)
          .cylinder(0.285, 0.05, WHITE, { at: [x, 0.75, -2.1] }, 18)
          .box([0.2, 0.14, 0.01], COLOR.paper, { at: [x, 0.42, -1.828] })
    },
    fixed: { 'tablet-press': placed(press, [-0.25, 0, -1.95]) },
    bench: { at: [1.75, 0.78, -1.55], width: 1, depth: 0.42 },
    shadows: [
      { at: [-0.25, 0.01, -1.95], size: [1.6, 1.3] },
      { at: [1.75, 0.01, -1.55], size: [1.3, 0.7] },
    ],
    lamp: [0, 2.3, -0.8],
    view: { eye: [0.1, 1.75, 1.9], target: [0.1, 1.2, -2.1] },
  }
}

const BENCH = 0.86
function qualityBench(): Bay {
  const scale = new Kit()
    .box([0.34, 0.09, 0.3], WHITE, { at: [0, 0.055, 0] })
    .cylinder(0.055, 0.015, COLOR.steel, { at: [0, 0.115, 0], ...STEEL })
    .box([0.3, 0.26, 0.012], 0xa9b8bd, { at: [0, 0.23, -0.13] })
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      scale.box([0.014, 0.27, 0.014], COLOR.steel, { at: [x * 0.14, 0.235, z * 0.12] })
  scale.box([0.3, 0.012, 0.27], COLOR.steel, { at: [0, 0.372, 0] })
  const jaws = new Kit()
    .box([0.36, 0.1, 0.26], COLOR.slate, { at: [0, 0.05, 0] })
    .box([0.36, 0.2, 0.1], WHITE, { at: [0, 0.2, 0.035] })
    .box([0.36, 0.02, 0.24], COLOR.steel, { at: [0, 0.31, 0] })
    .box([0.11, 0.05, 0.06], COLOR.steel, { at: [-0.1, 0.13, 0.12], ...STEEL })
    .box([0.11, 0.05, 0.06], COLOR.steel, { at: [0.1, 0.13, 0.12], ...STEEL })
  const bath = new Kit()
    .box([1.15, 0.3, 0.36], 0xa9cfdc, { at: [0, 0.16, 0], finish: 'glass' })
    .box([1.2, 0.02, 0.4], COLOR.slate, { at: [0, 0.01, 0] })
    .box([1.2, 0.14, 0.24], WHITE, { at: [0, 0.6, -0.08] })
  for (const s of [-1, 1])
    bath.box([0.05, 0.6, 0.05], COLOR.steel, { at: [s * 0.56, 0.3, -0.16], ...STEEL })
  for (let i = 0; i < 6; i++) {
    const x = -0.45 + i * 0.18
    bath
      .cylinder(0.062, 0.2, COLOR.daylight, { at: [x, 0.23, 0.03], finish: 'glass' }, 14)
      .cylinder(0.006, 0.42, COLOR.steel, { at: [x, 0.36, 0.03] }, 6)
      .box([0.07, 0.022, 0.006], COLOR.steel, { at: [x, 0.16, 0.03] })
  }
  const record = new Kit()
    .box([0.5, 0.025, 0.34], COLOR.denim, { at: [0, 0.0125, 0] })
    .box([0.22, 0.014, 0.3], COLOR.paper, { at: [-0.12, 0.03, 0] })
    .box([0.22, 0.014, 0.3], COLOR.paper, { at: [0.12, 0.03, 0] })
  for (let i = 0; i < 6; i++)
    record.box([0.17, 0.003, 0.008], COLOR.concrete, { at: [-0.12, 0.039, -0.11 + i * 0.04] })
  return {
    wall: WHITE,
    build(kit) {
      panels(kit)
      table(kit, [0, BENCH, -2.1], 3.5, 0.8)
      table(kit, [0, 0.62, -1.05], 1.1, 0.4)
      kit.box([3.4, 0.05, 0.28], COLOR.steel, { at: [0, 1.95, WALL + 0.15], ...STEEL })
      for (let i = 0; i < 9; i++)
        kit.cylinder(0.055, 0.2, i % 3 ? 0x9a6a3a : WHITE, { at: [-1.5 + i * 0.37, 2.08, WALL + 0.15] }, 10)
    },
    fixed: {
      'tablet-scale': placed(scale, [-1.35, BENCH, -2.02]),
      'hardness-tester': placed(jaws, [-0.85, BENCH, -2.02]),
      'dissolution-tester': placed(bath, [0.1, BENCH, -2.1]),
      'batch-record': placed(record, [1.15, BENCH, -1.98]),
    },
    bench: { at: [0, 0.62, -1.05], width: 1, depth: 0.34 },
    shadows: [
      { at: [0, 0.01, -2.1], size: [5, 1] },
      { at: [0, 0.01, -1.05], size: [1.4, 0.6] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.85, 1.35], target: [0, 1.05, -2.1] },
  }
}

// --- What changes ---

const BRING: Record<string, Bring> = {
  'hand-sink'(object, { number }) {
    const parts = remade(object)
    return () =>
      parts(`${number('seconds') > 0}`, (kit) => {
        if (number('seconds') > 0) kit.box([0.5, 0.012, 0.3], 0x9cc7d6, { at: [0, 0.97, 0.01] })
      })
  },
  'tablet-press'(object, rig) {
    const { y, radius, screen } = PRESS
    const kit = new Kit().cylinder(radius, 0.1, COLOR.steel, { at: [0, 0, 0], ...STEEL }, 28)
    for (let i = 0; i < 16; i++) {
      const [x, z] = [Math.sin((i * PI) / 8) * 0.29, Math.cos((i * PI) / 8) * 0.29]
      kit
        .cylinder(0.026, 0.006, i % 2 ? COLOR.paper : COLOR.iron, { at: [x, 0.052, z] }, 10)
        .cylinder(0.02, 0.2, COLOR.iron, { at: [x, 0.2, z] }, 8)
    }
    const turret = new Group().add(kit.build())
    turret.position.set(0, y, 0)
    turret.userData.resizes = true
    object.add(turret)
    const parts = remade(object)
    const text = panel(object, screen, () => [
      isOn(rig) ? 'running' : 'stopped',
      `${rig.number('fill')} mm deep`,
      `${rig.number('force')} kN`,
      `${rig.number('speed')} turns a minute`,
    ])
    return {
      draw() {
        text()
        parts(`${isOn(rig)}`, (box) => {
          if (!isOn(rig)) return
          for (let i = 0; i < 14; i++)
            box.cylinder(
              0.022,
              0.014,
              0xf2c9b0,
              {
                at: [0.2 + (i % 5) * 0.05, 0.842, 0.6 + Math.floor(i / 5) * 0.07],
                turn: [0.1 * (i % 3), 0, 0],
              },
              10,
            )
          for (const [y, z] of [
            [1.1, 0.41],
            [1.04, 0.54],
          ] as const)
            box.cylinder(0.022, 0.014, 0xf2c9b0, { at: [0.3, y, z], turn: [0.45, 0, 0] }, 10)
        })
      },
      move(delta, reducedMotion) {
        if (isOn(rig) && !reducedMotion) turret.rotation.y += (delta * 2 * PI) / ROUND
      },
    }
  },
  'sample-tray'(object, { read }) {
    const parts = remade(object)
    return () =>
      parts(String(read('is-filled') === true), (kit) => {
        if (read('is-filled') !== true) return
        for (let i = 0; i < 20; i++)
          kit.cylinder(
            0.014,
            0.012,
            COLOR.paper,
            { at: [-0.09 + (i % 5) * 0.045, 0.026, -0.055 + Math.floor(i / 5) * 0.037] },
            10,
          )
      })
  },
  'tablet-scale': (object, rig) =>
    panel(object, SHOWN.scale, () => [`${show(rig, 'average', 'mg')}, ${show(rig, 'outside')} outside`]),
  'hardness-tester': (object, rig) => panel(object, SHOWN.jaws, () => [show(rig, 'hardness', 'N')]),
  'dissolution-tester': (object, rig) =>
    panel(object, SHOWN.bath, () => [
      `${rig.number('minutes')} min at 37 °C: ${show(rig, 'dissolved', '%')}`,
    ]),
  'batch-record'(object, { read }) {
    const parts = remade(object)
    return () => {
      const decision = String(read('decision'))
      parts(decision, (kit) => {
        const color = {
          release: SAFETY.safe,
          reject: SAFETY.stop,
          'hold-and-find-out-why': SAFETY.caution,
        }[decision]
        if (color) kit.box([0.13, 0.004, 0.08], color, { at: [0.12, 0.039, 0.06], turn: [0, 0.2, 0] })
      })
    }
  },
}

// --- Things to carry and wear ---

const flat = (draw: Model['draw']): Model => ({ pose: 'flat', draw })
const pair = (draw: (kit: Kit, side: number) => void) => (kit: Kit) => {
  for (const side of [-1, 1]) draw(kit, side)
  return kit
}
const MODELS: Partial<Record<keyof typeof CLEANROOM_EQUIPMENT, Model>> = {
  'shoe-covers': flat(
    pair((kit, s) =>
      kit
        .ball(0.075, 0x7fb2d6, { at: [s * 0.085, 0, 0] }, 1)
        .box([0.12, 0.05, 0.09], 0x7fb2d6, { at: [s * 0.085, -0.055, 0.03] }),
    ),
  ),
  'hair-net': flat((kit) =>
    kit
      .ball(0.11, 0xcfe0ea, { at: [0, 0, 0] }, 2)
      .cylinder(0.112, 0.02, 0x7fb2d6, { at: [0, -0.05, 0] }, 20),
  ),
  'face-mask': flat((kit) =>
    kit
      .box([0.19, 0.1, 0.03], 0x7fb2d6)
      .box([0.17, 0.008, 0.034], WHITE, { at: [0, 0.015, 0] })
      .box([0.17, 0.008, 0.034], WHITE, { at: [0, -0.015, 0] })
      .ring(0.04, 0.004, WHITE, { at: [-0.115, 0, 0] })
      .ring(0.04, 0.004, WHITE, { at: [0.115, 0, 0] }),
  ),
  coverall: flat((kit) => {
    kit
      .ball(0.095, 0xf4f7f8, { at: [0, 0.5, 0] }, 2)
      .box([0.34, 0.5, 0.1], 0xf4f7f8, { at: [0, 0.17, 0] })
      .box([0.012, 0.46, 0.012], COLOR.steel, { at: [0, 0.17, 0.052] })
    for (const s of [-1, 1])
      kit
        .box([0.11, 0.48, 0.09], 0xf4f7f8, { at: [s * 0.215, 0.16, 0], turn: [0, 0, s * 0.16] })
        .box([0.15, 0.6, 0.095], 0xf4f7f8, { at: [s * 0.088, -0.36, 0] })
    return kit
  }),
  'clean-boots': flat(
    pair((kit, s) =>
      kit
        .cylinder([0.075, 0.06], 0.32, 0xf4f7f8, { at: [s * 0.09, 0.05, 0] }, 12)
        .box([0.11, 0.08, 0.2], 0xf4f7f8, { at: [s * 0.09, -0.13, 0.04] })
        .box([0.115, 0.022, 0.205], 0x7fb2d6, { at: [s * 0.09, -0.18, 0.04] }),
    ),
  ),
  goggles: flat((kit) =>
    kit
      .box([0.2, 0.09, 0.05], WHITE)
      .box([0.175, 0.066, 0.02], COLOR.daylight, { at: [0, 0, 0.022] })
      .ring(0.1, 0.008, 0x7fb2d6, { at: [0, 0, -0.05], turn: [PI / 2, 0, 0] }),
  ),
  'clean-gloves': flat(
    pair((kit, s) => {
      kit.box([0.085, 0.24, 0.03], 0x8fc3c9, { at: [s * 0.07, 0.03, 0] })
      for (let i = 0; i < 4; i++)
        kit.box([0.016, 0.08, 0.022], 0x8fc3c9, { at: [s * 0.07 - 0.032 + i * 0.021, -0.13, 0] })
      kit.box([0.018, 0.07, 0.022], 0x8fc3c9, { at: [s * 0.125, -0.06, 0], turn: [0, 0, s * 0.6] })
    }),
  ),
  'sample-tray': standing((kit) => {
    kit
      .box([0.3, 0.014, 0.2], COLOR.steel, { at: [0, 0.009, 0], ...STEEL })
      .box([0.09, 0.003, 0.05], COLOR.paper, { at: [0.09, 0.018, 0.06] })
    for (const s of [-1, 1])
      kit
        .box([0.3, 0.03, 0.01], COLOR.steel, { at: [0, 0.022, s * 0.1] })
        .box([0.01, 0.03, 0.2], COLOR.steel, { at: [s * 0.15, 0.022, 0] })
    return kit
  }),
}
const MODEL_SET = new ModelSet(MODELS)

export const create = siteScene({
  bays: { 'gowning-room': gowningRoom, 'production-room': productionRoom, 'quality-bench': qualityBench },
  models: MODEL_SET,
  bring: BRING,
  indicators: { 'tablet-press': [0.86, 1.25, 0.1] },
  ends: WHITE,
  floor: FLOOR,
  post: COLOR.steel,
})
