import type { Object3D } from 'three'
import type { World } from '../interaction/world'
import { COLOR, Kit } from '../look'
import type { BoardModel } from './board-models'
import { BACK, base, figure, FLOOR, hull, moving, scene } from './scene-kit'
import { desk, drawn, glow, grown, hop, slide, withParts } from './scene-parts'
import type { CasePlace } from './scenes'

// How the scenes for evidence, arguments and reports look.

const { PI, cos, max, min, sin } = Math
const UP = [PI / 2, 0, 0] as const
const SIDE = [0, 0, PI / 2] as const
const GRASS = 0x6f9450
const KELP = 0x7a7a35
const WATER = 0x5b93ad

/** A wheel with teeth that stands upright. */
function gear(radius: number, color: number, teeth: number): Kit {
  const kit = new Kit()
    .cylinder(radius, 0.014, color, { turn: UP }, 20)
    .cylinder(radius * 0.25, 0.02, COLOR.iron, { turn: UP }, 10)
  for (let i = 0; i < teeth; i++) {
    const angle = (i / teeth) * PI * 2
    kit.box([0.011, 0.011, 0.014], color, {
      at: [cos(angle) * (radius + 0.003), sin(angle) * (radius + 0.003), 0],
      turn: [0, 0, angle],
    })
  }
  return kit
}

function kelp(kit: Kit, x: number, z: number, height: number): Kit {
  kit.tube(
    [
      [x, 0, z],
      [x + 0.008, height * 0.35, z],
      [x - 0.006, height * 0.7, z],
      [x + 0.004, height, z],
    ],
    0.003,
    KELP,
  )
  for (let i = 1; i < 6; i++)
    kit.box([0.026, 0.002, 0.009], KELP, {
      at: [x + (i % 2 ? 0.014 : -0.014), (height * i) / 6, z],
      turn: [0, 0, i % 2 ? 0.5 : -0.5],
    })
  return kit
}

const DRAW: Record<CasePlace, (values: Record<string, number>) => Kit | Object3D> = {
  'scene-weight'({ side = 1 }) {
    const kit = base(side > 0 ? COLOR.leaf : COLOR.brick)
      .cylinder([0.02, 0.04], 0.012, COLOR.steel, { at: [0, FLOOR + 0.006, BACK] }, 14)
      .cylinder(0.005, 0.12, COLOR.steel, { at: [0, FLOOR + 0.066, BACK] }, 8)
    const down = (at: number, t: number) => at * side * 0.026 * t
    const pans = [-1, 1].map((at) =>
      moving(
        new Kit()
          .cylinder([0.036, 0.024], 0.008, COLOR.steel, { at: [0, -0.05, 0] }, 14)
          .cylinder(0.002, 0.05, COLOR.iron, { at: [0, -0.024, 0] }, 5)
          .cylinder(
            0.014,
            at === side ? 0.024 : 0.01,
            COLOR.brass,
            { at: [0, at === side ? -0.034 : -0.041, 0] },
            10,
          ),
        (part, t) => part.position.set(at * 0.088, FLOOR + 0.122 - down(at, t), BACK),
      ),
    )
    return withParts(
      kit,
      moving(new Kit().box([0.18, 0.006, 0.008], COLOR.steel), (part, t) => {
        part.position.set(0, FLOOR + 0.122, BACK)
        part.rotation.z = -side * 0.29 * t
      }),
      ...pans,
    )
  },
  'scene-basket'() {
    const kit = base(COLOR.concrete)
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * PI * 2
      kit.cylinder(
        0.003,
        0.075,
        COLOR.oak,
        {
          at: [cos(angle) * 0.036, FLOOR + 0.038, BACK + sin(angle) * 0.036],
          turn: [sin(angle) * 0.13, 0, -cos(angle) * 0.13],
        },
        5,
      )
    }
    for (const [r, y] of [
      [0.033, 0.006],
      [0.037, 0.04],
      [0.042, 0.075],
    ] as const)
      kit.ring(r, 0.003, COLOR.walnut, { at: [0, FLOOR + y, BACK], turn: UP })
    return withParts(
      kit,
      moving(new Kit().ball(0.019, COLOR.paper, {}, 0), (part, t) => {
        part.position.set(0.12 * (1 - t), FLOOR + 0.018 + sin(t * PI) * 0.12 + t * 0.03, BACK)
        part.rotation.z = t * 7
      }),
    )
  },
  'scene-bookshelf'() {
    const kit = base(COLOR.spruce)
      .box([0.24, 0.006, 0.05], COLOR.oak, { at: [0, FLOOR + 0.006, BACK - 0.03] })
      .box([0.24, 0.006, 0.05], COLOR.oak, { at: [0, FLOOR + 0.07, BACK - 0.03] })
      .box([0.24, 0.006, 0.05], COLOR.oak, { at: [0, FLOOR + 0.134, BACK - 0.03] })
      .box([0.24, 0.134, 0.004], COLOR.walnut, { at: [0, FLOOR + 0.067, BACK - 0.055] })
    for (const side of [-1, 1])
      kit.box([0.006, 0.134, 0.05], COLOR.oak, { at: [side * 0.12, FLOOR + 0.067, BACK - 0.03] })
    const colors = [COLOR.coral, COLOR.teal, COLOR.cream, COLOR.plum, COLOR.brass, COLOR.denim]
    for (let i = 0; i < 24; i++) {
      if (i === 17) continue
      kit.box([0.013, 0.04 + ((i * 5) % 4) * 0.004, 0.036], colors[(i * 7) % 6]!, {
        at: [-0.1 + (i % 12) * 0.018, FLOOR + 0.031 + (i > 11 ? 0.064 : 0), BACK - 0.03],
      })
    }
    return withParts(
      kit,
      moving(
        new Kit().box([0.014, 0.048, 0.038], COLOR.coral, { at: [-0.01, FLOOR + 0.097, BACK - 0.03] }),
        (part, t) => part.position.setZ((1 - t) * 0.034),
      ),
    )
  },
  'scene-abacus'() {
    const kit = base(COLOR.denim)
      .box([0.17, 0.008, 0.012], COLOR.oak, { at: [0, FLOOR + 0.01, BACK] })
      .box([0.17, 0.008, 0.012], COLOR.oak, { at: [0, FLOOR + 0.115, BACK] })
    for (const side of [-1, 1])
      kit
        .box([0.008, 0.113, 0.012], COLOR.oak, { at: [side * 0.081, FLOOR + 0.06, BACK] })
        .box([0.01, 0.006, 0.06], COLOR.oak, { at: [side * 0.081, FLOOR + 0.003, BACK] })
    const rows = [COLOR.coral, COLOR.brass, COLOR.teal].map((color, row) => {
      const y = FLOOR + 0.035 + row * 0.028
      kit.cylinder(0.0018, 0.16, COLOR.steel, { at: [0, y, BACK], turn: SIDE }, 5)
      const beads = new Kit()
      for (let i = 0; i < 5; i++) beads.ball(0.0095, color, { at: [-0.068 + i * 0.017, y, BACK] }, 1)
      return slide(beads, 0.066)
    })
    return withParts(kit, ...rows)
  },
  'scene-gears'() {
    const turning = (kit: Kit, x: number, y: number, by: number) =>
      moving(kit, (part, t) => {
        part.position.set(x, FLOOR + y, BACK)
        part.rotation.z = t * by
      })
    return withParts(
      base(COLOR.slate)
        .box([0.18, 0.01, 0.05], COLOR.iron, { at: [0, FLOOR + 0.005, BACK] })
        .box([0.01, 0.075, 0.006], COLOR.iron, { at: [-0.04, FLOOR + 0.04, BACK - 0.016] })
        .box([0.01, 0.055, 0.006], COLOR.iron, { at: [0.043, FLOOR + 0.03, BACK - 0.016] }),
      turning(gear(0.046, COLOR.brass, 14), -0.04, 0.072, PI),
      turning(gear(0.03, COLOR.copper, 9), 0.043, 0.055, -PI * 1.55),
    )
  },
  'scene-bubble'() {
    const words = new Kit()
      .cylinder(0.04, 0.008, COLOR.paper, { at: [-0.02, 0.06, 0], turn: UP }, 18)
      .cylinder(0.04, 0.008, COLOR.paper, { at: [0.025, 0.06, 0], turn: UP }, 18)
      .cone(0.012, 0.03, COLOR.paper, { at: [-0.045, 0.02, 0], turn: [0, 0, 2.6] }, 4)
    for (const x of [-0.022, 0.002, 0.026]) words.ball(0.006, COLOR.denim, { at: [x, 0.06, 0.004] }, 1)
    return withParts(
      figure(base(COLOR.plum), [-0.08, FLOOR, BACK], COLOR.brass, 4, 1.4),
      moving(words, (part, t) => {
        part.position.set(0.02, FLOOR + 0.045, BACK)
        part.scale.setScalar(0.45 + t * 0.55)
      }),
    )
  },
  'scene-milk-stand'() {
    const kit = desk(base(GRASS), 0, BACK, 0.2)
    for (let i = 0; i < 6; i++)
      kit.box([0.036, 0.006, 0.09], i % 2 ? COLOR.paper : COLOR.sky, {
        at: [(i - 2.5) * 0.036, FLOOR + 0.13, BACK - 0.01],
        turn: [0.3, 0, 0],
      })
    for (const side of [-1, 1])
      kit
        .cylinder(0.004, 0.13, COLOR.walnut, { at: [side * 0.1, FLOOR + 0.065, BACK - 0.036] }, 6)
        .cylinder([0.013, 0.017], 0.034, COLOR.steel, { at: [side * 0.05, FLOOR + 0.066, BACK] }, 12)
        .cylinder(0.009, 0.012, COLOR.steel, { at: [side * 0.05, FLOOR + 0.087, BACK] }, 12)
    return withParts(
      kit,
      hop(
        new Kit().cylinder(0.009, 0.022, COLOR.paper, { at: [0, FLOOR + 0.06, BACK + 0.012] }, 10),
        0.012,
      ),
    )
  },
  'scene-target'() {
    const kit = base(GRASS)
    const at = [0.07, FLOOR + 0.075, BACK] as const
    for (const [i, r] of [0.06, 0.044, 0.028, 0.012].entries())
      kit.cylinder(r, 0.01 + i * 0.003, i % 2 ? COLOR.paper : COLOR.coral, { at, turn: [0, 0, PI / 2] }, 20)
    kit
      .cylinder(
        0.004,
        0.08,
        COLOR.walnut,
        { at: [0.085, FLOOR + 0.036, BACK - 0.03], turn: [0.2, 0, 0.2] },
        6,
      )
      .cylinder(
        0.004,
        0.08,
        COLOR.walnut,
        { at: [0.085, FLOOR + 0.036, BACK + 0.03], turn: [-0.2, 0, 0.2] },
        6,
      )
    const arrow = new Kit()
      .cylinder(0.0022, 0.08, COLOR.oak, { turn: SIDE }, 6)
      .cone(0.006, 0.014, COLOR.iron, { at: [0.044, 0, 0], turn: [0, 0, -PI / 2] }, 6)
      .box([0.018, 0.016, 0.001], COLOR.teal, { at: [-0.034, 0, 0] })
    return withParts(
      kit,
      moving(arrow, (part, t) =>
        part.position.set(-0.19 + t * 0.2, FLOOR + 0.06 + sin(t * PI) * 0.03 + t * 0.015, BACK),
      ),
    )
  },
  'scene-footprints'() {
    const steps = Array.from({ length: 7 }, (_, i) =>
      moving(
        new Kit()
          .cylinder(0.014, 0.0016, COLOR.walnut, { at: [0.011, 0, 0] }, 10)
          .cylinder(0.009, 0.0016, COLOR.walnut, { at: [-0.013, 0, 0] }, 10),
        (part, t) => {
          part.position.set(-0.19 + i * 0.055, FLOOR + 0.0015, BACK + (i % 2 ? 0.02 : -0.02))
          // The first two are there from the start.
          part.scale.setScalar(i < 2 ? 1 : max(0.001, min(1, t * 5 - i + 2)))
        },
      ),
    )
    return withParts(base(COLOR.sandstone), ...steps)
  },
  'scene-megaphone'({ person = 0 }) {
    const kit = base(COLOR.teal)
    if (person) figure(kit, [0.13, FLOOR, BACK], COLOR.cream, 2, 1.05)
    const speaker = figure(new Kit(), [-0.075, 0, 0], COLOR.coral, 0, 1.4)
      .cylinder(
        [0.026, 0.007],
        0.055,
        COLOR.paper,
        { at: [-0.022, 0.095, 0.008], turn: [0, 0, -PI / 2 + PI] },
        14,
      )
      .cylinder(0.0265, 0.005, COLOR.coral, { at: [0.006, 0.095, 0.008], turn: SIDE }, 14)
    const waves = [0.03, 0.05, 0.07].map((x, i) =>
      moving(new Kit().box([0.003, 0.02 + i * 0.016, 0.004], COLOR.paper), (part, t) => {
        part.position.set(x, FLOOR + 0.095, BACK + 0.008)
        part.scale.setScalar(person ? max(0.001, 1 - t) : max(0.001, min(1, t * 3 - i)))
      }),
    )
    return withParts(
      kit,
      moving(speaker, (part, t) => {
        part.position.set(0, FLOOR, BACK)
        // Whoever shouts at a person puts it down in the end.
        if (person) part.position.setX(-0.06 * t)
      }),
      ...waves,
    )
  },
  'scene-fence'() {
    const kit = base(GRASS).box([0.07, 0.003, 0.33], COLOR.sandstone, { at: [0, FLOOR + 0.001, 0] })
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++)
        kit.box([0.016, 0.06, 0.006], COLOR.paper, { at: [side * (0.052 + i * 0.033), FLOOR + 0.03, BACK] })
    for (const side of [-1, 1])
      for (const y of [0.02, 0.045])
        kit.box([0.19, 0.006, 0.005], COLOR.paper, { at: [side * 0.14, FLOOR + y, BACK - 0.005] })
    const gate = new Kit()
      .box([0.08, 0.007, 0.006], COLOR.coral, { at: [0.04, 0.045, 0] })
      .box([0.08, 0.007, 0.006], COLOR.coral, { at: [0.04, 0.02, 0] })
    for (let i = 0; i < 3; i++)
      gate.box([0.012, 0.055, 0.005], COLOR.coral, { at: [0.012 + i * 0.027, 0.03, 0] })
    return withParts(
      kit,
      moving(gate, (part, t) => {
        part.position.set(-0.04, FLOOR, BACK)
        part.rotation.y = -1.5 * (1 - t)
      }),
    )
  },
  'scene-council'() {
    const kit = desk(base(COLOR.aubergine), 0, BACK + 0.02, 0.3)
    for (const [i, x] of [-0.1, 0, 0.1].entries())
      kit.box([0.03, 0.002, 0.03], COLOR.paper, {
        at: [x, FLOOR + 0.05, BACK + 0.024],
        turn: [0, i * 0.2 - 0.2, 0],
      })
    return withParts(
      kit,
      ...[-0.1, 0, 0.1].map((x, i) =>
        hop(
          figure(
            new Kit(),
            [x, FLOOR, BACK - 0.05],
            [COLOR.teal, COLOR.brass, COLOR.coral][i]!,
            i + 1,
            1.35,
          ),
          0.012 + i * 0.005,
        ),
      ),
    )
  },
  'scene-shield'() {
    const shield = new Kit()
      .box([0.1, 0.055, 0.008], COLOR.denim, { at: [0, 0.085, 0] })
      .box([0.012, 0.11, 0.012], COLOR.brass, { at: [0, 0.057, 0] })
      .box([0.1, 0.012, 0.012], COLOR.brass, { at: [0, 0.085, 0] })
    // It gets narrower toward its tip.
    for (let i = 0; i < 5; i++)
      shield.box([0.092 - i * i * 0.0048, 0.012, 0.008], COLOR.denim, { at: [0, 0.052 - i * 0.0115, 0] })
    return withParts(
      base(COLOR.concrete).box([0.12, 0.01, 0.03], COLOR.walnut, { at: [0, FLOOR + 0.005, BACK + 0.02] }),
      moving(shield, (part, t) => {
        part.position.set(0, FLOOR + 0.008, BACK + 0.02)
        part.rotation.x = -1.45 + t * 0.95
      }),
    )
  },
  'scene-torch'() {
    const kit = base(COLOR.slate)
      .cylinder([0.03, 0.045], 0.03, COLOR.concrete, { at: [0, FLOOR + 0.015, BACK] }, 8)
      .cylinder([0.016, 0.008], 0.07, COLOR.brass, { at: [0, FLOOR + 0.06, BACK] }, 10)
      .cylinder([0.024, 0.016], 0.012, COLOR.brass, { at: [0, FLOOR + 0.1, BACK] }, 10)
    return withParts(
      kit,
      moving(
        new Kit()
          .cone(0.018, 0.06, COLOR.coral, { at: [0, 0.03, 0], finish: 'glow' }, 7)
          .cone(0.011, 0.04, COLOR.lamplight, { at: [0, 0.022, 0.008], finish: 'glow' }, 7),
        (part, t) => {
          part.position.set(0, FLOOR + 0.105, BACK)
          part.scale.setScalar(0.25 + t * 0.75)
        },
      ),
    )
  },
  'scene-puzzle'() {
    const kit = base(COLOR.cream)
    const colors = [COLOR.teal, COLOR.brass, COLOR.denim, COLOR.leaf, COLOR.plum]
    const piece = (one: Kit, x: number, z: number, color: number, y = 0) =>
      one
        .box([0.043, 0.007, 0.043], color, { at: [x, y, z] })
        .cylinder(0.008, 0.007, color, { at: [x + 0.022, y, z] }, 10)
    for (let i = 0; i < 5; i++)
      piece(
        kit,
        0.046 - (i % 3) * 0.046,
        BACK - 0.023 + Math.floor(i / 3) * 0.046,
        colors[i]!,
        FLOOR + 0.002,
      )
    const last = piece(new Kit(), 0, 0, COLOR.coral)
    const still = withParts(kit)
    still.add(
      moving(last, (part, t) => part.position.set(-0.046 - (1 - t) * 0.09, FLOOR + 0.002, BACK + 0.023)),
    )
    return still
  },
  'scene-question'() {
    const mark = new Kit()
      .tube(
        [
          [-0.027, 0.098, 0],
          [-0.018, 0.124, 0],
          [0.008, 0.13, 0],
          [0.027, 0.11, 0],
          [0.018, 0.085, 0],
          [0, 0.07, 0],
          [0, 0.05, 0],
        ],
        0.0085,
        COLOR.brass,
      )
      .ball(0.011, COLOR.brass, { at: [0, 0.024, 0] }, 2)
    return withParts(
      base(COLOR.aubergine).cylinder(0.045, 0.012, COLOR.walnut, { at: [0, FLOOR + 0.006, BACK] }, 16),
      moving(mark, (part, t) => {
        part.position.set(0, FLOOR + 0.002, BACK)
        part.rotation.y = t * PI * 2
      }),
    )
  },
  'scene-kelp'() {
    const still = base(WATER)
    const plants = [-0.19, -0.12, -0.05, 0.03, 0.1, 0.18].map((x, i) =>
      moving(kelp(new Kit(), 0, 0, 0.12 + (i % 3) * 0.015), (part, t) => {
        part.position.set(x, FLOOR, BACK + ((i % 2) - 0.5) * 0.05)
        part.scale.y = 0.65 + t * 0.35
      }),
    )
    return withParts(still, ...plants)
  },
  'scene-old-ship'() {
    const ship = hull(new Kit(), 0.13, 0.045, COLOR.walnut)
      .cylinder(0.003, 0.12, COLOR.oak, { at: [0.02, 0.075, 0] }, 6)
      .cylinder(0.003, 0.1, COLOR.oak, { at: [-0.035, 0.065, 0] }, 6)
      .box([0.003, 0.05, 0.05], COLOR.cream, { at: [0.027, 0.095, 0], turn: [0, 0.5, 0] })
      .box([0.003, 0.04, 0.045], COLOR.cream, { at: [-0.028, 0.08, 0], turn: [0, 0.5, 0] })
    return withParts(
      base(WATER),
      moving(ship, (part, t) => {
        part.position.set(-0.07 + t * 0.14, FLOOR, BACK)
        part.rotation.z = sin(t * PI * 4) * 0.08
      }),
    )
  },
  'scene-otter'() {
    const fur = 0x6b4a35
    const kit = base(WATER)
    for (const x of [-0.2, -0.15, 0.15, 0.21]) kelp(kit, x, BACK, FLOOR + 0.05)
    // It swims on its back.
    const otter = new Kit()
      .ball(0.021, fur, { at: [0, 0.008, 0] }, 2)
      .ball(0.019, fur, { at: [0.024, 0.007, 0] }, 2)
      .ball(0.016, fur, { at: [0.048, 0.006, 0] }, 1)
      .ball(0.015, 0xb39a80, { at: [-0.027, 0.015, 0] }, 2)
      .ball(0.004, COLOR.rubber, { at: [-0.03, 0.03, 0] }, 1)
      .box([0.03, 0.005, 0.01], fur, { at: [0.074, 0.006, 0] })
      .ball(0.006, fur, { at: [0.004, 0.028, 0.008] }, 1)
      .ball(0.006, fur, { at: [0.004, 0.028, -0.008] }, 1)
    return withParts(
      kit,
      moving(otter, (part, t) => {
        part.position.set(-0.02, FLOOR, BACK)
        part.rotation.y = t * PI * 2
      }),
    )
  },
  'scene-toolbox'() {
    const kit = base(COLOR.sandstone)
      .box([0.14, 0.045, 0.07], COLOR.coral, { at: [0, FLOOR + 0.023, BACK] })
      .box([0.13, 0.004, 0.06], COLOR.iron, { at: [0, FLOOR + 0.046, BACK] })
      .box([0.03, 0.012, 0.004], COLOR.steel, { at: [0, FLOOR + 0.036, BACK + 0.036] })
      .box([0.055, 0.007, 0.009], COLOR.oak, { at: [0.155, FLOOR + 0.004, BACK + 0.02], turn: [0, 0.5, 0] })
      .box([0.014, 0.014, 0.034], COLOR.steel, {
        at: [0.182, FLOOR + 0.008, BACK + 0.005],
        turn: [0, 0.5, 0],
      })
    const lid = new Kit()
      .box([0.14, 0.01, 0.07], COLOR.brick, { at: [0, 0.005, 0.035] })
      .box([0.05, 0.007, 0.007], COLOR.iron, { at: [0, 0.018, 0.035] })
    return withParts(
      kit,
      moving(lid, (part, t) => {
        part.position.set(0, FLOOR + 0.047, BACK - 0.035)
        part.rotation.x = -t * 1.9
      }),
    )
  },
  'scene-crowd'() {
    const shirts = [COLOR.coral, COLOR.teal, COLOR.brass, COLOR.plum, COLOR.denim, COLOR.cream]
    const rows = [0, 1, 2].map((row) => {
      const people = new Kit()
      for (let i = 0; i < 6; i++)
        figure(
          people,
          [(i - 2.5) * 0.06 + (row % 2) * 0.02, FLOOR, BACK - 0.05 + row * 0.04],
          shirts[(i * 2 + row) % 6]!,
          i + row,
          0.95 + ((i + row) % 3) * 0.12,
        )
      return hop(people, 0.01 + row * 0.006)
    })
    return withParts(base(COLOR.concrete), ...rows)
  },
  'scene-other-side'() {
    const kit = base(GRASS).box([0.07, 0.003, 0.34], WATER, { at: [0, FLOOR + 0.001, 0] })
    figure(kit, [-0.13, FLOOR, BACK], COLOR.teal, 1, 1.35)
    figure(kit, [0.13, FLOOR, BACK], COLOR.coral, 3, 1.35)
    figure(kit, [0.175, FLOOR, BACK - 0.02], COLOR.brass, 4, 1.3)
    const planks = new Kit()
    for (let i = 0; i < 6; i++)
      planks.box([0.014, 0.006, 0.05], COLOR.oak, { at: [(i - 2.5) * 0.016, 0, 0] })
    return withParts(kit, grown(planks, [0, FLOOR + 0.006, BACK]))
  },
  'scene-handshake': () =>
    withParts(
      base(COLOR.sandstone).cylinder(0.1, 0.003, COLOR.plum, { at: [0, FLOOR + 0.001, BACK] }, 20),
      ...[-1, 1].map((side) =>
        slide(
          figure(
            new Kit(),
            [side * 0.1, FLOOR, BACK],
            side < 0 ? COLOR.teal : COLOR.coral,
            side + 2,
            1.4,
          ).cylinder(
            0.004,
            0.036,
            side < 0 ? COLOR.teal : COLOR.coral,
            { at: [side * 0.076, FLOOR + 0.06, BACK + 0.006], turn: [0, 0, PI / 2 + side * 0.2] },
            6,
          ),
          side * -0.045,
        ),
      ),
    ),
  'scene-finish'() {
    const kit = base(GRASS).cylinder(0.0045, 0.16, COLOR.steel, { at: [-0.04, FLOOR + 0.08, BACK] }, 8)
    for (let i = 0; i < 12; i++)
      kit.box([0.02, 0.002, 0.02], (i + Math.floor(i / 2)) % 2 ? COLOR.paper : COLOR.iron, {
        at: [0.09 + (i % 2) * 0.02, FLOOR + 0.001, BACK - 0.05 + Math.floor(i / 2) * 0.02],
      })
    const cloth = new Kit()
    for (let i = 0; i < 12; i++)
      cloth.box([0.02, 0.014, 0.003], (i + Math.floor(i / 4)) % 2 ? COLOR.paper : COLOR.iron, {
        at: [0.014 + (i % 4) * 0.02, Math.floor(i / 4) * 0.014, 0],
      })
    return withParts(
      kit,
      moving(cloth, (part, t) => part.position.set(-0.04, FLOOR + 0.03 + t * 0.09, BACK)),
    )
  },
  'scene-jar'() {
    const kit = base(COLOR.sky)
      .cylinder(0.042, 0.1, COLOR.daylight, { at: [0, FLOOR + 0.05, BACK], finish: 'glass' }, 18)
      .ring(0.042, 0.003, COLOR.steel, { at: [0, FLOOR + 0.1, BACK], turn: UP })
      .ball(0.011, COLOR.coral, { at: [-0.012, FLOOR + 0.012, BACK + 0.008] }, 2)
    return withParts(
      kit,
      moving(new Kit().ball(0.011, COLOR.brass, {}, 2), (part, t) => {
        part.position.set(0.015 + (1 - t) * 0.09, FLOOR + 0.012 + sin(t * PI) * 0.13, BACK - 0.006)
      }),
    )
  },
  'scene-crossroad'() {
    const kit = base(GRASS)
      .box([0.05, 0.003, 0.1], COLOR.sandstone, { at: [0, FLOOR + 0.001, BACK + 0.06] })
      .cylinder(0.004, 0.12, COLOR.walnut, { at: [0.045, FLOOR + 0.06, BACK + 0.02] }, 7)
    for (const side of [-1, 1])
      kit
        .box([0.16, 0.003, 0.04], COLOR.sandstone, {
          at: [side * 0.08, FLOOR + 0.0012, BACK],
          turn: [0, side * 0.35, 0],
        })
        .box([0.05, 0.018, 0.004], COLOR.oak, {
          at: [0.045 + side * 0.026, FLOOR + 0.1 + side * 0.012, BACK + 0.024],
        })
    return withParts(
      kit,
      // A third way that nobody named
      moving(
        new Kit()
          .box([0.04, 0.003, 0.09], COLOR.cream, { at: [0, 0, -0.045] })
          .ball(0.012, COLOR.lamplight, { at: [0, 0.014, -0.075], finish: 'glow' }, 2),
        (part, t) => {
          part.position.set(0, FLOOR + 0.0022, BACK + 0.012)
          part.scale.z = max(0.001, t)
          part.visible = t > 0
        },
      ),
    )
  },
  'scene-chain'() {
    const kit = base(COLOR.slate)
    for (const side of [-1, 1])
      kit.box([0.012, 0.16, 0.012], COLOR.oak, { at: [side * 0.07, FLOOR + 0.08, BACK] })
    kit.box([0.16, 0.012, 0.016], COLOR.oak, { at: [0, FLOOR + 0.16, BACK] })
    const chain = new Kit()
    for (let i = 0; i < 5; i++)
      chain.ring(0.009, 0.0028, COLOR.steel, {
        at: [0, -0.012 - i * 0.0135, 0],
        turn: [0, i % 2 ? PI / 2 : 0, 0],
      })
    chain
      .cylinder([0.02, 0.03], 0.04, COLOR.iron, { at: [0, -0.098, 0] }, 12)
      .ring(0.008, 0.003, COLOR.iron, { at: [0, -0.075, 0] })
    return withParts(
      kit,
      moving(chain, (part, t) => {
        part.position.set(0, FLOOR + 0.154, BACK)
        part.rotation.z = sin(t * PI * 4) * 0.35 * (1 - t * 0.5)
      }),
    )
  },
  'scene-rope'({ mend = 0 }) {
    const kit = base(mend ? COLOR.mint : COLOR.brick)
    const ends = [-1, 1].map((side) => {
      kit.cylinder(0.007, 0.07, COLOR.walnut, { at: [side * 0.19, FLOOR + 0.035, BACK] }, 8)
      const half = new Kit()
        .cylinder(0.006, 0.17, COLOR.sandstone, { at: [side * -0.085, 0, 0], turn: SIDE }, 8)
        .cylinder(0.0072, 0.01, COLOR.coral, { at: [side * -0.165, 0, 0], turn: SIDE }, 8)
      return moving(half, (part, t) => {
        // Whole ropes come apart, and torn ones come together.
        const apart = mend ? 1 - t : t
        part.position.set(side * 0.186, FLOOR + 0.055, BACK)
        part.rotation.z = side * apart * 0.28
        part.scale.x = 1.1 - apart * 0.25
      })
    })
    return withParts(
      kit,
      ...ends,
      ...(mend ? [grown(new Kit().ball(0.013, COLOR.coral), [0, FLOOR + 0.055, BACK])] : []),
    )
  },
  'scene-balloon'() {
    const kit = base(GRASS)
      .box([0.11, 0.05, 0.06], COLOR.brick, { at: [0.16, FLOOR + 0.025, BACK - 0.03] })
      .box([0.12, 0.008, 0.07], COLOR.slate, { at: [0.16, FLOOR + 0.054, BACK - 0.03] })
    const balloon = new Kit()
      .ball(0.044, COLOR.coral, { at: [0, 0.09, 0] }, 3)
      .cylinder([0.036, 0.014], 0.034, COLOR.coral, { at: [0, 0.058, 0] }, 14)
      .ring(0.0442, 0.004, COLOR.brass, { at: [0, 0.09, 0], turn: UP })
      .box([0.022, 0.018, 0.022], COLOR.oak, { at: [0, 0.01, 0] })
    for (const x of [-0.009, 0.009]) balloon.cylinder(0.001, 0.03, COLOR.iron, { at: [x, 0.03, 0] }, 4)
    return withParts(
      kit,
      moving(balloon, (part, t) => part.position.set(-0.06, FLOOR + 0.05 * (1 - t), BACK)),
    )
  },
  'scene-witness': () =>
    withParts(
      base(GRASS)
        .cylinder(0.006, 0.05, COLOR.walnut, { at: [0.14, FLOOR + 0.025, BACK - 0.02] }, 7)
        .ball(0.036, 0x47703a, { at: [0.14, FLOOR + 0.07, BACK - 0.02] }),
      hop(figure(new Kit(), [-0.02, FLOOR, BACK], COLOR.brass, 2, 1.4), 0.025),
    ),
  'scene-newspaper'() {
    const sheet = (width: number, x: number) => {
      const kit = new Kit().box([width, 0.004, 0.14], COLOR.paper, { at: [x, 0, 0] })
      kit.box([width * 0.8, 0.001, 0.014], COLOR.iron, { at: [x, 0.0026, -0.052] })
      for (let i = 0; i < 7; i++)
        for (const side of [-1, 1])
          if (i > 2 || side > 0)
            kit.box([width * 0.36, 0.001, 0.003], COLOR.concrete, {
              at: [x + side * width * 0.21, 0.0026, -0.032 + i * 0.014],
            })
      return kit.box([width * 0.36, 0.001, 0.036], COLOR.steel, { at: [x - width * 0.21, 0.0026, -0.018] })
    }
    return withParts(
      base(COLOR.walnut),
      moving(sheet(0.11, 0.055), (part) => part.position.set(0, FLOOR + 0.003, BACK)),
      moving(sheet(0.11, -0.055), (part, t) => {
        part.position.set(0, FLOOR + 0.004, BACK)
        part.rotation.z = -1.1 * (1 - t)
      }),
    )
  },
  'scene-hailstone'() {
    const kit = base(COLOR.slate)
    for (const [x, y, r] of [
      [-0.17, 0.12, 0.026],
      [-0.13, 0.132, 0.034],
      [-0.09, 0.12, 0.026],
    ] as const)
      kit.ball(r, COLOR.steel, { at: [x, FLOOR + y, BACK - 0.02] }, 2)
    // Cut in half, with its layers. It gets one more.
    kit
      .cylinder(0.034, 0.012, COLOR.daylight, { at: [0.06, FLOOR + 0.06, BACK], turn: UP }, 20)
      .cylinder(0.023, 0.015, COLOR.sky, { at: [0.06, FLOOR + 0.06, BACK], turn: UP }, 18)
      .cylinder(0.012, 0.018, COLOR.paper, { at: [0.06, FLOOR + 0.06, BACK], turn: UP }, 14)
      .cylinder(0.004, 0.03, COLOR.iron, { at: [0.06, FLOOR + 0.012, BACK] }, 8)
    return withParts(
      kit,
      moving(new Kit().cylinder(0.05, 0.009, COLOR.sky, { turn: UP }, 22), (part, t) => {
        part.position.set(0.06, FLOOR + 0.06, BACK)
        part.scale.set(0.6 + t * 0.4, 0.6 + t * 0.4, 1)
      }),
    )
  },
  'scene-school'() {
    const kit = base(GRASS)
      .box([0.24, 0.06, 0.07], COLOR.brick, { at: [0, FLOOR + 0.03, BACK - 0.02] })
      .box([0.25, 0.008, 0.08], COLOR.slate, { at: [0, FLOOR + 0.064, BACK - 0.02] })
      .box([0.05, 0.09, 0.076], COLOR.brick, { at: [0, FLOOR + 0.045, BACK - 0.018] })
      .cone(0.042, 0.03, COLOR.slate, { at: [0, FLOOR + 0.105, BACK - 0.018], turn: [0, PI / 4, 0] }, 4)
    const doors = [-1, 1].map((side) =>
      moving(
        new Kit().box([0.014, 0.036, 0.003], COLOR.walnut, { at: [side * -0.007, 0.018, 0] }),
        (part, t) => {
          part.position.set(side * 0.014, FLOOR, BACK + 0.022)
          part.rotation.y = side * t * 1.8
        },
      ),
    )
    const windows = [-0.09, -0.055, 0.055, 0.09].map((x) => {
      kit.box([0.018, 0.022, 0.003], COLOR.sky, { at: [x, FLOOR + 0.035, BACK + 0.016] })
      return glow([x, FLOOR + 0.035, BACK + 0.018], 0.008)
    })
    return withParts(kit, ...doors, ...windows)
  },
  'scene-rain-cloud'() {
    const kit = base(COLOR.mint)
      .box([0.13, 0.045, 0.07], COLOR.brick, { at: [0, FLOOR + 0.023, BACK] })
      .box([0.08, 0.006, 0.085], COLOR.slate, { at: [-0.034, FLOOR + 0.063, BACK], turn: [0, 0, 0.5] })
      .box([0.08, 0.006, 0.085], COLOR.slate, { at: [0.034, FLOOR + 0.063, BACK], turn: [0, 0, -0.5] })
    for (const [x, y, r] of [
      [-0.05, 0.145, 0.022],
      [0, 0.155, 0.031],
      [0.05, 0.145, 0.024],
    ] as const)
      kit.ball(r, COLOR.steel, { at: [x, FLOOR + y, BACK - 0.01] }, 2)
    const rain = new Kit()
    for (let i = 0; i < 14; i++)
      rain.cylinder(
        0.0018,
        0.018,
        WATER,
        {
          at: [((i * 5) % 13) * 0.012 - 0.075, -((i * 7) % 5) * 0.012, ((i % 3) - 1) * 0.025],
        },
        5,
      )
    return withParts(
      kit,
      moving(rain, (part, t) => {
        part.position.set(0, FLOOR + 0.145 - ((t * 3) % 1) * 0.02, BACK + 0.01)
        part.visible = t > 0
      }),
    )
  },
  'scene-telescope'() {
    const kit = base(0x26304a)
    for (const [i, [x, z]] of [
      [-0.2, -0.13],
      [-0.09, -0.15],
      [0.03, -0.12],
      [0.2, -0.15],
      [0.12, -0.05],
    ].entries())
      kit.ball(0.004 + (i % 2) * 0.002, COLOR.lamplight, { at: [x!, FLOOR + 0.004, z!], finish: 'glow' })
    for (const angle of [0, 2.1, 4.2])
      kit.cylinder(
        0.004,
        0.08,
        COLOR.oak,
        {
          at: [cos(angle) * 0.022, FLOOR + 0.036, BACK + sin(angle) * 0.022],
          turn: [-sin(angle) * 0.5, 0, cos(angle) * 0.5],
        },
        6,
      )
    return withParts(
      kit,
      moving(
        new Kit()
          .cylinder(0.015, 0.09, COLOR.paper, { at: [0.02, 0, 0], turn: SIDE }, 14)
          .cylinder(0.02, 0.05, COLOR.brass, { at: [0.08, 0, 0], turn: SIDE }, 14)
          .cylinder(0.01, 0.03, COLOR.iron, { at: [-0.038, 0, 0], turn: SIDE }, 10),
        (part, t) => {
          part.position.set(0, FLOOR + 0.082, BACK)
          part.rotation.z = 0.15 + t * 0.4
        },
      ),
    )
  },
  'scene-ribbon'({ long = 0 }) {
    const color = long ? COLOR.coral : COLOR.denim
    const wide = long ? 0.46 : 0.09
    const from = long ? -0.23 : -0.045
    return withParts(
      base(COLOR.cream),
      moving(new Kit().box([1, 0.003, 0.036], color, { at: [0.5, 0, 0] }), (part, t) => {
        part.position.set(from, FLOOR + 0.002, BACK)
        part.scale.x = wide * (0.9 + t * 0.1)
      }),
      moving(new Kit().cylinder(0.016, 0.037, color, { turn: UP }, 14), (part, t) => {
        part.position.set(from + wide * (0.9 + t * 0.1), FLOOR + 0.016, BACK)
        part.rotation.z = -t * PI * 2
      }),
    )
  },
  'scene-sun'() {
    const rays = new Kit().cylinder(0.034, 0.008, COLOR.brass, { turn: UP, finish: 'glow' }, 20)
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * PI * 2
      rays.box([0.024, 0.007, 0.006], COLOR.brass, {
        at: [cos(angle) * 0.053, sin(angle) * 0.053, 0],
        turn: [0, 0, angle],
        finish: 'glow',
      })
    }
    return withParts(
      base(GRASS),
      moving(rays, (part, t) => {
        part.position.set(0, FLOOR + 0.07, BACK)
        part.rotation.set(-0.5, 0, t * 1.9)
      }),
    )
  },
  'scene-ball': () =>
    withParts(
      base(COLOR.sandstone),
      moving(
        new Kit()
          .ball(0.05, COLOR.paper, {}, 3)
          .ring(0.0475, 0.0055, COLOR.denim, { turn: [0.5, 1, 0] })
          .ring(0.0475, 0.0055, COLOR.brass, { turn: [0.5, -0.7, 0] }),
        (part, t) => part.position.set(0, FLOOR + 0.05 + Math.abs(sin(t * PI * 3)) * (1 - t) * 0.08, BACK),
      ),
    ),
  'scene-tap'() {
    const kit = base(COLOR.sky)
      .box([0.16, 0.13, 0.008], COLOR.paper, { at: [0, FLOOR + 0.065, BACK - 0.05] })
      .cylinder(0.009, 0.05, COLOR.steel, { at: [0, FLOOR + 0.095, BACK - 0.024], turn: UP }, 10)
      .cylinder(0.009, 0.024, COLOR.steel, { at: [0, FLOOR + 0.084, BACK], turn: [0, 0, 0] }, 10)
      .box([0.1, 0.022, 0.06], COLOR.concrete, { at: [0, FLOOR + 0.011, BACK] })
      .box([0.085, 0.002, 0.045], WATER, { at: [0, FLOOR + 0.0225, BACK] })
    return withParts(
      kit,
      moving(
        new Kit()
          .box([0.044, 0.006, 0.009], COLOR.coral)
          .cylinder(0.004, 0.014, COLOR.steel, { at: [0, -0.008, 0] }, 7),
        (part, t) => {
          part.position.set(0, FLOOR + 0.119, BACK - 0.022)
          part.rotation.y = t * PI * 1.5
        },
      ),
      // The drop is gone once the tap is closed.
      moving(new Kit().ball(0.006, WATER, {}, 1), (part, t) => {
        part.position.set(0, FLOOR + 0.052, BACK)
        part.scale.setScalar(max(0.001, 1 - t))
      }),
    )
  },
}

export const buildCase = (world: World, id: string, equipment: string): BoardModel =>
  scene(world, id, (values) => drawn(DRAW[equipment as CasePlace](values)))
