// The shapes that exhibits can have. Each stands on a plinth: about 40 cm wide, drawn from its underside up.
import type { Group } from 'three'
import { COLOR, Kit } from '../look'

const { PI } = Math
type Draw = (kit: Kit) => Kit

const FORMS = {
  jar: (kit) =>
    kit
      .spin(
        [
          [0.05, 0],
          [0.12, 0.06],
          [0.17, 0.2],
          [0.15, 0.33],
          [0.07, 0.42],
          [0.09, 0.48],
        ],
        COLOR.terracotta,
        {},
        14,
      )
      .cylinder(0.172, 0.03, COLOR.brass, { at: [0, 0.2, 0] }, 14),
  bowl: (kit) =>
    kit
      .spin(
        [
          [0.07, 0],
          [0.08, 0.03],
          [0.17, 0.1],
          [0.2, 0.18],
        ],
        COLOR.teal,
        {},
        16,
      )
      .cylinder([0.19, 0.1], 0.12, COLOR.cream, { at: [0, 0.119, 0] }, 16),
  tablet(kit) {
    kit.box([0.3, 0.4, 0.06], COLOR.sandstone, { at: [0, 0.23, 0], turn: [-0.15, 0, 0] })
    kit.box([0.34, 0.05, 0.16], COLOR.iron, { at: [0, 0.025, 0] })
    for (let row = 0; row < 6; row++)
      for (let i = 0; i < 6 - (row % 2); i++)
        kit.box([0.022, 0.018 + (i % 2) * 0.01, 0.01], COLOR.walnut, {
          at: [-0.105 + i * 0.042, 0.36 - row * 0.05, 0.05 - row * 0.0075 - 0.008],
          turn: [-0.15, 0, (i % 3) * 0.4],
        })
    return kit
  },
  scroll(kit) {
    kit.box([0.38, 0.006, 0.24], COLOR.cream, { at: [0, 0.05, 0.02], turn: [0.25, 0, 0] })
    for (const x of [-0.19, 0.19])
      kit
        .cylinder(0.03, 0.24, COLOR.cream, { at: [x, 0.06, 0.02], turn: [PI / 2 + 0.25, 0, 0] })
        .cylinder(0.012, 0.31, COLOR.walnut, { at: [x, 0.06, 0.02], turn: [PI / 2 + 0.25, 0, 0] }, 8)
    for (let row = 0; row < 5; row++)
      kit.box([0.26 - (row % 2) * 0.05, 0.004, 0.008], COLOR.iron, {
        at: [0, 0.0735 - row * 0.0103, -0.06 + row * 0.04],
        turn: [0.25, 0, 0],
      })
    return kit
  },
  book: (kit) =>
    kit
      .box([0.32, 0.025, 0.24], COLOR.walnut, { at: [0, 0.04, 0], turn: [0.2, 0, 0] })
      .box([0.15, 0.03, 0.22], COLOR.paper, { at: [-0.077, 0.065, 0], turn: [0.2, 0, 0.1] })
      .box([0.15, 0.03, 0.22], COLOR.paper, { at: [0.077, 0.065, 0], turn: [0.2, 0, -0.1] }),
  statue: (kit) =>
    kit
      .box([0.26, 0.05, 0.2], COLOR.iron, { at: [0, 0.025, 0] })
      .cylinder([0.075, 0.095], 0.24, COLOR.sandstone, { at: [0, 0.17, 0] })
      .box([0.24, 0.13, 0.12], COLOR.sandstone, { at: [0, 0.33, 0] })
      .cylinder(0.035, 0.05, COLOR.sandstone, { at: [0, 0.41, 0] })
      .ball(0.07, COLOR.sandstone, { at: [0, 0.48, 0] }, 2),
  mask: (kit) =>
    kit
      .cylinder(0.012, 0.2, COLOR.iron, { at: [0, 0.1, -0.02] }, 8)
      .box([0.18, 0.02, 0.14], COLOR.iron, { at: [0, 0.01, -0.02] })
      .spin(
        [
          [0, -0.16],
          [0.09, -0.12],
          [0.13, 0],
          [0.12, 0.1],
          [0, 0.17],
        ],
        COLOR.brass,
        { at: [0, 0.34, 0] },
        12,
      )
      .box([0.05, 0.016, 0.02], COLOR.iron, { at: [-0.05, 0.37, 0.115] })
      .box([0.05, 0.016, 0.02], COLOR.iron, { at: [0.05, 0.37, 0.115] })
      .cone(0.02, 0.07, COLOR.brass, { at: [0, 0.335, 0.13] }, 4)
      .box([0.07, 0.014, 0.02], COLOR.coral, { at: [0, 0.27, 0.105] }),
  figurine: (kit) =>
    kit
      .box([0.2, 0.1, 0.09], COLOR.teal, { at: [0, 0.16, 0] })
      .box([0.08, 0.08, 0.075], COLOR.teal, { at: [0.12, 0.23, 0] })
      .box([0.05, 0.035, 0.05], COLOR.teal, { at: [0.17, 0.215, 0] })
      .cylinder(0.014, 0.12, COLOR.teal, { at: [-0.07, 0.06, 0.03] }, 6)
      .cylinder(0.014, 0.12, COLOR.teal, { at: [-0.07, 0.06, -0.03] }, 6)
      .cylinder(0.014, 0.12, COLOR.teal, { at: [0.07, 0.06, 0.03] }, 6)
      .cylinder(0.014, 0.12, COLOR.teal, { at: [0.07, 0.06, -0.03] }, 6)
      .cylinder(0.008, 0.11, COLOR.teal, { at: [-0.115, 0.17, 0], turn: [0, 0, 0.5] }, 6),
  pyramid(kit) {
    for (let i = 0; i < 9; i++)
      kit.box([0.44 - i * 0.048, 0.034, 0.44 - i * 0.048], i > 7 ? COLOR.brass : COLOR.sandstone, {
        at: [0, 0.017 + i * 0.034, 0],
      })
    return kit
  },
  temple(kit) {
    kit
      .box([0.44, 0.03, 0.3], COLOR.cream, { at: [0, 0.015, 0] })
      .box([0.4, 0.03, 0.26], COLOR.cream, { at: [0, 0.045, 0] })
    for (let i = 0; i < 5; i++)
      for (const z of [-0.1, 0.1])
        kit.cylinder([0.014, 0.018], 0.19, COLOR.cream, { at: [-0.16 + i * 0.08, 0.155, z] }, 8)
    return kit
      .box([0.41, 0.03, 0.27], COLOR.cream, { at: [0, 0.265, 0] })
      .box([0.24, 0.02, 0.28], COLOR.terracotta, { at: [-0.1, 0.315, 0], turn: [0, 0, 0.35] })
      .box([0.24, 0.02, 0.28], COLOR.terracotta, { at: [0.1, 0.315, 0], turn: [0, 0, -0.35] })
  },
  house: (kit) =>
    kit
      .box([0.4, 0.02, 0.32], COLOR.leaf, { at: [0, 0.01, 0] })
      .box([0.24, 0.16, 0.2], COLOR.sandstone, { at: [0, 0.1, 0] })
      .box([0.27, 0.02, 0.23], COLOR.walnut, { at: [0, 0.19, 0] })
      .box([0.05, 0.09, 0.01], COLOR.walnut, { at: [-0.05, 0.065, 0.103] })
      .box([0.04, 0.04, 0.01], COLOR.iron, { at: [0.06, 0.12, 0.103] }),
  boat: (kit) =>
    kit
      .box([0.12, 0.05, 0.1], COLOR.iron, { at: [0, 0.025, 0] })
      .box([0.3, 0.05, 0.11], COLOR.walnut, { at: [0, 0.08, 0] })
      .box([0.12, 0.04, 0.08], COLOR.walnut, { at: [-0.18, 0.105, 0], turn: [0, 0, -0.6] })
      .box([0.12, 0.04, 0.08], COLOR.walnut, { at: [0.18, 0.105, 0], turn: [0, 0, 0.6] })
      .cylinder(0.008, 0.34, COLOR.oak, { at: [0, 0.27, 0] }, 6)
      .box([0.2, 0.17, 0.008], COLOR.cream, { at: [0, 0.32, 0.012] }),
  coin: (kit) =>
    kit
      .box([0.14, 0.03, 0.1], COLOR.iron, { at: [0, 0.015, 0] })
      .cylinder(0.12, 0.02, COLOR.brass, { at: [0, 0.145, 0], turn: [PI / 2, 0, 0], finish: 'metal' }, 24)
      .ring(0.1, 0.006, COLOR.brass, { at: [0, 0.145, 0.012], finish: 'metal' })
      .ball(0.04, COLOR.brass, { at: [0, 0.155, 0.004], finish: 'metal' }),
  necklace(kit) {
    kit.spin(
      [
        [0.11, 0],
        [0.12, 0.06],
        [0.05, 0.2],
        [0.05, 0.32],
      ],
      COLOR.iron,
      {},
      12,
    )
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * 2 * PI
      kit.ball(0.017, [COLOR.teal, COLOR.brass, COLOR.coral][i % 3], {
        at: [Math.sin(a) * 0.1, 0.165 - Math.cos(a) * 0.045, Math.cos(a) * 0.1],
      })
    }
    return kit
  },
  helmet: (kit) =>
    kit
      .cylinder([0.05, 0.09], 0.12, COLOR.iron, { at: [0, 0.06, 0] })
      .spin(
        [
          [0.14, 0],
          [0.15, 0.08],
          [0.12, 0.18],
          [0, 0.24],
        ],
        COLOR.brass,
        { at: [0, 0.12, 0], finish: 'metal' },
        14,
      )
      .box([0.03, 0.12, 0.02], COLOR.brass, { at: [0, 0.13, 0.145], finish: 'metal' })
      .box([0.03, 0.08, 0.28], COLOR.coral, { at: [0, 0.38, 0] }),
  tool: (kit) =>
    kit
      .box([0.14, 0.02, 0.1], COLOR.iron, { at: [0, 0.01, 0] })
      .cylinder(0.006, 0.08, COLOR.iron, { at: [0, 0.05, 0] }, 6)
      .spin(
        [
          [0, -0.14],
          [0.06, -0.08],
          [0.08, 0.02],
          [0.06, 0.1],
          [0, 0.13],
        ],
        COLOR.concrete,
        { at: [0, 0.22, 0] },
        7,
      ),
  lamp: (kit) =>
    kit
      .spin(
        [
          [0.05, 0],
          [0.04, 0.03],
          [0.13, 0.08],
          [0.1, 0.13],
          [0.03, 0.14],
        ],
        COLOR.terracotta,
        {},
        14,
      )
      .cylinder([0.02, 0.035], 0.1, COLOR.terracotta, { at: [0.14, 0.11, 0], turn: [0, 0, -1.2] }, 8)
      .ring(0.04, 0.01, COLOR.terracotta, { at: [-0.14, 0.09, 0] })
      .cone(0.016, 0.05, COLOR.lamplight, { at: [0.19, 0.16, 0], finish: 'glow' }, 8),
  textile(kit) {
    kit
      .box([0.4, 0.02, 0.02], COLOR.walnut, { at: [0, 0.47, 0] })
      .box([0.4, 0.03, 0.12], COLOR.walnut, { at: [0, 0.015, 0] })
    for (const x of [-0.19, 0.19]) kit.box([0.02, 0.46, 0.02], COLOR.walnut, { at: [x, 0.24, 0] })
    const colors = [COLOR.coral, COLOR.cream, COLOR.denim, COLOR.brass]
    for (let i = 0; i < 10; i++)
      kit.box([0.32, 0.037, 0.008], colors[i % 4], { at: [0, 0.44 - i * 0.038, 0.004] })
    return kit
  },
  globe: (kit) =>
    kit
      .cylinder([0.03, 0.1], 0.06, COLOR.brass, { at: [0, 0.03, 0] })
      .ball(0.16, COLOR.teal, { at: [0, 0.23, 0] }, 2)
      .ring(0.185, 0.01, COLOR.brass, { at: [0, 0.23, 0], turn: [0, 0.4, 0.4] }),
  machine(kit) {
    kit.box([0.4, 0.03, 0.24], COLOR.walnut, { at: [0, 0.015, 0] })
    for (const [x, r, color] of [
      [-0.09, 0.11, COLOR.brass],
      [0.1, 0.075, COLOR.steel],
    ] as const) {
      kit.cylinder(r, 0.03, color, { at: [x, 0.16, 0.03], turn: [PI / 2, 0, 0], finish: 'metal' }, 18)
      kit.cylinder(0.015, 0.14, COLOR.iron, { at: [x, 0.16, 0], turn: [PI / 2, 0, 0] }, 8)
      kit.box([0.03, 0.16, 0.03], COLOR.iron, { at: [x, 0.09, -0.05] })
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 2 * PI
        kit.box([0.018, 0.018, 0.028], color, {
          at: [x + Math.cos(a) * r, 0.16 + Math.sin(a) * r, 0.03],
          turn: [0, 0, a],
          finish: 'metal',
        })
      }
    }
    return kit
  },
  /** Holds the exhibit's own picture. The room puts it into the frame. */
  picture: (kit) =>
    kit
      .box([0.46, 0.38, 0.03], COLOR.brass, { at: [0, 0.24, 0], turn: [-0.12, 0, 0] })
      .box([0.2, 0.03, 0.16], COLOR.iron, { at: [0, 0.025, 0] })
      .box([0.03, 0.26, 0.02], COLOR.iron, { at: [0, 0.14, -0.06], turn: [0.3, 0, 0] }),
} satisfies Record<string, Draw>

export const FORM_IDS: readonly string[] = Object.keys(FORMS)

/** A covered shape, for a form that is not built yet. */
const COVERED: Draw = (kit) =>
  kit
    .box([0.3, 0.3, 0.3], COLOR.cream, { at: [0, 0.15, 0] })
    .cone(0.24, 0.16, COLOR.cream, { at: [0, 0.36, 0] }, 4)

export const buildForm = (form: string): Group =>
  (Object.hasOwn(FORMS, form) ? FORMS[form as keyof typeof FORMS] : COVERED)(new Kit()).build()
