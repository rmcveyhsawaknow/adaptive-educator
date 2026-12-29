import { Group } from 'three'
import { firstAidKit, ModelSet, type Model } from '../equipment/models'
import { casing, remade, type Panel } from '../equipment/rig-parts'
import { placed, WALL, type Bay } from '../equipment/shop'
import { siteScene, type Bring, type Rig } from '../equipment/site-scene'
import { screen, text } from '../lab/drawing'
import { COLOR, Kit, type Vec3 } from '../look'
import { SIGNS, TIMES } from '../rigs/care'
import { graph } from '../rigs/screens'
import type { CLINIC_EQUIPMENT } from './clinic.world'

// The clinic room: a place to wash, two beds with training manikins, and a desk with a chart. What can be done there
// is in clinic.world.ts.

const { PI } = Math
const STEEL = { finish: 'metal' } as const
const [WHITE, WALLS, FLOOR, RAIL] = [0xf1f4f3, 0xdbe7e2, 0xb9c6c4, 0x8fa7ad]
const [PLASTIC, SEAM, GLOVE, GOWN, SHEET] = [0x9fbfae, 0x6f9080, 0x5b9bd0, 0xe8d264, 0xcfe0ec]
const GLOW = 0xb6ff5a
const INCH = 0.0254
const CHART = { at: [0, 1.75, 0], size: [2, 1] } satisfies Panel
/** Where the readings of a manikin are written */
const BOARD = { at: [1.65, 1.55, WALL + 0.09], size: [0.95, 0.7] } satisfies Panel
/** Where the body bends when the head end goes up. The head is on the left. */
const HIP = -0.3

const flat = (draw: Model['draw']): Model => ({ pose: 'flat', draw })

type Id = keyof typeof CLINIC_EQUIPMENT
const MODELS: Partial<Record<Id, Model>> = {
  'exam-gloves': flat((kit) =>
    kit
      .box([0.24, 0.13, 0.08], WHITE)
      .box([0.24, 0.035, 0.082], GLOVE, { at: [0, -0.04, 0] })
      .box([0.1, 0.05, 0.02], GLOVE, { at: [0, 0.03, 0.045], turn: [0.3, 0, 0.2] }),
  ),
  'surgical-mask': flat((kit) =>
    kit
      .box([0.19, 0.1, 0.03], 0x7fb2d6)
      .box([0.17, 0.008, 0.034], WHITE, { at: [0, 0.015, 0] })
      .box([0.17, 0.008, 0.034], WHITE, { at: [0, -0.015, 0] })
      .ring(0.04, 0.004, WHITE, { at: [-0.115, 0, 0] })
      .ring(0.04, 0.004, WHITE, { at: [0.115, 0, 0] }),
  ),
  'eye-shield': flat((kit) =>
    kit
      .box([0.24, 0.2, 0.008], COLOR.daylight, { at: [0, -0.05, 0.03] })
      .box([0.25, 0.035, 0.05], 0x7fb2d6, { at: [0, 0.06, 0.015] })
      .ring(0.1, 0.008, RAIL, { at: [0, 0.06, -0.05], turn: [PI / 2, 0, 0] }),
  ),
  'isolation-gown': flat((kit) => {
    kit.box([0.42, 0.9, 0.07], GOWN).box([0.18, 0.03, 0.075], WHITE, { at: [0, 0.44, 0] })
    for (const s of [-1, 1])
      kit
        .box([0.12, 0.58, 0.07], GOWN, { at: [s * 0.27, 0.13, 0], turn: [0, 0, s * 0.18] })
        .box([0.1, 0.05, 0.072], WHITE, { at: [s * 0.325, -0.17, 0], turn: [0, 0, s * 0.18] })
    return kit.box([0.43, 0.025, 0.075], 0xd3bb48, { at: [0, 0.02, 0] })
  }),
  'digital-thermometer': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.09, 0.02, 0.028], WHITE, { at: [-0.03, 0.012, 0] })
        .box([0.035, 0.004, 0.016], COLOR.slate, { at: [-0.04, 0.023, 0] })
        .cylinder([0.004, 0.007], 0.07, COLOR.steel, { at: [0.05, 0.012, 0], turn: [0, 0, -PI / 2] }),
  },
  'pulse-watch': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .cylinder(0.035, 0.014, COLOR.steel, { at: [0, 0.012, 0], ...STEEL }, 20)
        .cylinder(0.029, 0.003, COLOR.paper, { at: [0, 0.02, 0] }, 20)
        .box([0.003, 0.002, 0.024], COLOR.coral, { at: [0.004, 0.0225, -0.009], turn: [0, 0.3, 0] })
        .box([0.03, 0.006, 0.075], COLOR.slate, { at: [0, 0.005, -0.065] })
        .box([0.03, 0.006, 0.075], COLOR.slate, { at: [0, 0.005, 0.065] }),
  },
  'pressure-cuff': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.11, 0.07, 0.1], WHITE, { at: [-0.09, 0.035, 0] })
        .box([0.08, 0.045, 0.004], COLOR.slate, { at: [-0.09, 0.04, 0.051] })
        .cylinder(0.055, 0.13, 0x35506b, { at: [0.09, 0.055, 0], turn: [PI / 2, 0, 0] }, 20)
        .cylinder(0.045, 0.132, 0x22384d, { at: [0.09, 0.055, 0], turn: [PI / 2, 0, 0] }, 20)
        .cylinder(0.005, 0.09, COLOR.rubber, { at: [0, 0.02, 0.03], turn: [0, 0, PI / 2] }),
  },
  'finger-sensor': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.06, 0.014, 0.034], 0x7fb2d6, { at: [0, 0.008, 0] })
        .box([0.06, 0.016, 0.034], WHITE, { at: [0.002, 0.034, 0], turn: [0, 0, 0.16] })
        .box([0.026, 0.004, 0.022], COLOR.slate, { at: [0, 0.0435, 0], turn: [0, 0, 0.16] })
        .cylinder(0.008, 0.034, COLOR.iron, { at: [-0.026, 0.02, 0], turn: [PI / 2, 0, 0] }),
  },
}
const MODEL_SET = new ModelSet(MODELS)

// --- Stations ---

function washStation(): Bay {
  const hang = (equipment: Id, at: Vec3) => {
    const object = MODEL_SET.build(equipment)
    object.position.set(...at)
    return object
  }
  const aid = firstAidKit()
  aid.position.set(2.45, 1.75, WALL + 0.06)
  const sink = new Kit()
    .box([0.72, 0.2, 0.46], COLOR.steel, { at: [0, 0.86, 0], ...STEEL })
    .box([0.6, 0.02, 0.34], 0x7d8a90, { at: [0, 0.962, 0.01] })
    .cylinder(0.018, 0.26, COLOR.steel, { at: [0, 1.09, -0.17], ...STEEL })
    .cylinder(0.016, 0.18, COLOR.steel, { at: [0, 1.21, -0.09], turn: [PI / 2, 0, 0], ...STEEL })
    .box([0.12, 0.2, 0.09], WHITE, { at: [-0.5, 1.35, -0.2] })
    .box([0.05, 0.03, 0.05], COLOR.teal, { at: [-0.5, 1.235, -0.18] })
    .box([0.28, 0.24, 0.1], WHITE, { at: [0.52, 1.38, -0.2] })
    .box([0.18, 0.06, 0.02], COLOR.paper, { at: [0.52, 1.24, -0.16] })
  const rub = new Kit()
    .box([0.13, 0.24, 0.08], WHITE)
    .box([0.09, 0.12, 0.01], COLOR.sky, { at: [0, 0.02, 0.043] })
    .box([0.07, 0.03, 0.06], COLOR.steel, { at: [0, -0.135, 0.02] })
    .box([0.17, 0.02, 0.12], WHITE, { at: [0, -0.24, 0.02] })
  const bin = new Kit()
    .cylinder([0.19, 0.16], 0.58, COLOR.steel, { at: [0, 0.31, 0], ...STEEL }, 20)
    .box([0.12, 0.02, 0.08], COLOR.iron, { at: [0, 0.03, 0.2] })
    // The card on the wall above it, with two gloves
    .box([0.26, 0.2, 0.01], COLOR.paper, { at: [0, 1, -0.33] })
    .box([0.05, 0.09, 0.012], GLOVE, { at: [-0.06, 1, -0.33] })
    .box([0.05, 0.09, 0.012], GLOVE, { at: [0.06, 1, -0.33], turn: [0, 0, 0.5] })
  const lamp = new Kit()
    .box([0.62, 0.06, 0.12], COLOR.slate)
    .box([0.03, 0.03, 0.2], COLOR.slate, { at: [0, 0, -0.13] })
  return {
    wall: WALLS,
    build(kit) {
      kit.box([5.86, 0.1, 0.03], RAIL, { at: [0, 0.05, WALL + 0.02] })
      // The shelf for supplies
      kit
        .box([1.7, 0.03, 0.3], COLOR.paper, { at: [1.15, 1.02, WALL + 0.17] })
        .box([1.7, 0.03, 0.3], COLOR.paper, { at: [1.15, 0.62, WALL + 0.17] })
        .box([1.7, 0.03, 0.3], COLOR.paper, { at: [1.15, 0.2, WALL + 0.17] })
      for (const x of [0.29, 2.01]) kit.box([0.03, 1.02, 0.3], COLOR.paper, { at: [x, 0.52, WALL + 0.17] })
      for (let i = 0; i < 5; i++)
        kit.box([0.26, 0.16, 0.22], [SHEET, WHITE, COLOR.teal][i % 3]!, {
          at: [0.5 + i * 0.32, i % 2 ? 0.72 : 0.31, WALL + 0.17],
        })
      kit
        .box([0.62, 0.2, 0.24], SHEET, { at: [1.6, 0.32, WALL + 0.17] })
        .box([1.75, 0.04, 0.03], RAIL, { at: [1.15, 1.98, WALL + 0.03] })
    },
    fixed: {
      'hand-sink': placed(sink, [-1.55, 0, WALL + 0.28]),
      'hand-rub': placed(rub, [-0.55, 1.4, WALL + 0.06]),
      'waste-bin': placed(bin, [-0.45, 0, WALL + 0.34]),
      'glow-lamp': placed(lamp, [-1.55, 1.72, WALL + 0.28]),
      'exam-gloves': hang('exam-gloves', [0.5, 1.42, WALL + 0.05]),
      'surgical-mask': hang('surgical-mask', [0.5, 1.72, WALL + 0.03]),
      'eye-shield': hang('eye-shield', [1, 1.72, WALL + 0.16]),
      'isolation-gown': hang('isolation-gown', [1.7, 1.5, WALL + 0.12]),
      'first-aid-kit': aid,
    },
    // The gown hangs over the right end.
    bench: { at: [0.82, 1.035, WALL + 0.17], width: 0.95, depth: 0.26 },
    shadows: [
      { at: [-1.55, 0.01, WALL + 0.35], size: [1, 0.7] },
      { at: [1.15, 0.01, WALL + 0.2], size: [2, 0.6] },
      { at: [-0.45, 0.01, WALL + 0.34], size: [0.5, 0.5] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.7, 2.2], target: [0, 1.15, -2.4] },
  }
}

const bedside = (bed: Id, manikin: Id, record: Id, wall: number, curtain: number) => (): Bay => ({
  wall,
  build(kit) {
    kit
      .box([5.86, 0.1, 0.03], RAIL, { at: [0, 0.05, WALL + 0.02] })
      // The rail on the wall with sockets, and a lamp over the bed
      .box([2.4, 0.16, 0.05], WHITE, { at: [-0.1, 1.45, WALL + 0.03] })
      .box([0.9, 0.07, 0.12], COLOR.lamplight, { at: [-0.6, 2.05, WALL + 0.07] })
      // A cabinet for what the learner brings
      .box([1, 0.78, 0.5], COLOR.oak, { at: [1.85, 0.41, -2] })
      .box([1.06, 0.03, 0.56], WHITE, { at: [1.85, 0.815, -2] })
      .box([0.86, 0.02, 0.02], COLOR.oak, { at: [1.85, 0.6, -1.74] })
      .cylinder(0.012, 1.9, COLOR.steel, { at: [-2.35, 2.25, -1.75], turn: [PI / 2, 0, 0], ...STEEL })
    for (const x of [0, 0.35, 0.7])
      kit.cylinder(0.022, 0.02, [COLOR.teal, COLOR.sky, COLOR.brass][Math.round(x / 0.35)]!, {
        at: [x - 0.4, 1.45, WALL + 0.06],
        turn: [PI / 2, 0, 0],
      })
    for (let i = 0; i < 9; i++)
      kit.box([0.03, 1.75, 0.2], i % 2 ? curtain : SHEET, {
        at: [-2.35 + (i % 2) * 0.03, 1.34, -2.55 + i * 0.2],
      })
  },
  fixed: {
    [bed]: placed(new Kit().box([1.5, 0.05, 0.5], COLOR.iron, { at: [0, 0.16, 0] }), [-0.45, 0, -1.75]),
    [manikin]: placed(new Kit(), [-0.45, 0, -1.75]),
    [record]: placed(casing(new Kit(), [0, 0, 0], BOARD.size), [...BOARD.at]),
  },
  bench: { at: [1.85, 0.83, -2], width: 0.96, depth: 0.46 },
  shadows: [
    { at: [-0.45, 0.01, -1.75], size: [2.5, 1.3] },
    { at: [1.85, 0.01, -2], size: [1.3, 0.8] },
  ],
  lamp: [-0.4, 2.3, -0.8],
  view: { eye: [-0.15, 1.75, 2], target: [-0.15, 0.95, -1.9] },
})

function chartDesk(): Bay {
  const kit = new Kit()
  casing(kit, CHART.at, CHART.size)
  return {
    wall: WALLS,
    build(room) {
      room
        .box([5.86, 0.1, 0.03], RAIL, { at: [0, 0.05, WALL + 0.02] })
        .box([2.4, 0.04, 0.75], COLOR.oak, { at: [0, 0.76, -2.05] })
        .box([0.5, 0.7, 0.6], WHITE, { at: [-0.85, 0.37, -2.05] })
        .box([0.05, 0.74, 0.65], COLOR.steel, { at: [1.1, 0.37, -2.05] })
        .box([0.5, 0.02, 0.18], COLOR.slate, { at: [0, 0.79, -1.85] })
        // A stool, and folders on the wall
        .cylinder(0.19, 0.06, COLOR.teal, { at: [0.2, 0.52, -1.25] }, 20)
        .cylinder(0.025, 0.46, COLOR.steel, { at: [0.2, 0.27, -1.25], ...STEEL })
        .cylinder(0.2, 0.03, COLOR.iron, { at: [0.2, 0.03, -1.25] }, 20)
      for (let i = 0; i < 4; i++)
        room.box([0.3, 0.22, 0.05], [COLOR.sky, COLOR.coral, COLOR.brass, COLOR.leaf][i]!, {
          at: [1.85, 1.2 + i * 0.26, WALL + 0.05],
        })
    },
    fixed: { 'patient-chart': placed(kit, [0, 0, WALL + 0.09]) },
    bench: { at: [-0.74, 0.78, -2.05], width: 0.85, depth: 0.6 },
    shadows: [
      { at: [0, 0.01, -2.05], size: [2.7, 1] },
      { at: [0.2, 0.01, -1.25], size: [0.5, 0.5] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.65, 1.5], target: [0, 1.4, -2.4] },
  }
}

// --- What changes ---

const bedOf = ({ world }: Rig, bed: Id) => {
  const id = world.things.find(({ equipment }) => equipment === bed)?.id
  const read = (property: string) => (id === undefined ? 0 : Number(world.value(id, property)))
  return { top: read('height') * INCH, slope: (read('head') * PI) / 180 }
}

const bringBed: Bring = (object, rig) => {
  const [frame, head] = [remade(object), remade(object)]
  return () => {
    const [top, slope] = [rig.number('height') * INCH, (rig.number('head') * PI) / 180]
    const [isUp, isHeld] = [rig.read('rails') === 'up', rig.read('brakes') === 'on']
    frame([top, isUp, isHeld].join(), (kit) => {
      for (const x of [-0.65, 0.65])
        for (const z of [-0.26, 0.26])
          kit
            .cylinder(0.06, 0.03, COLOR.rubber, { at: [x, 0.062, z], turn: [PI / 2, 0, 0] })
            // The pedal lies low when the brake is on.
            .box([0.1, 0.014, 0.04], isHeld ? COLOR.coral : COLOR.leaf, {
              at: [x + 0.05, isHeld ? 0.09 : 0.13, z + 0.05],
              turn: [0, 0, isHeld ? -0.1 : 0.35],
            })
      for (const x of [-0.4, 0.4])
        kit.box([0.07, Math.max(0.02, top - 0.3), 0.3], COLOR.steel, {
          at: [x, 0.17 + Math.max(0.02, top - 0.3) / 2, 0],
          ...STEEL,
        })
      kit
        .box([2.05, 0.05, 0.88], WHITE, { at: [0, top - 0.13, 0] })
        .box([1 - HIP, 0.1, 0.84], SHEET, { at: [(1 + HIP) / 2, top - 0.05, 0] })
        .box([0.04, 0.42, 0.9], COLOR.oak, { at: [1.04, top + 0.02, 0] })
        .box([0.04, 0.62, 0.9], COLOR.oak, { at: [-1.04, top + 0.12, 0] })
      for (const z of [-0.47, 0.47]) {
        const y = isUp ? top + 0.12 : top - 0.24
        for (const dy of [0, 0.12]) kit.box([0.75, 0.025, 0.025], RAIL, { at: [0.45, y + dy, z] })
        for (const x of [0.1, 0.45, 0.8]) kit.box([0.025, 0.2, 0.025], RAIL, { at: [x, y + 0.03, z] })
      }
    })
    const part = head('built', (kit) =>
      kit
        .box([0.72, 0.1, 0.84], SHEET, { at: [-0.36, -0.05, 0] })
        .box([0.34, 0.09, 0.6], WHITE, { at: [-0.55, 0.04, 0] }),
    )
    part.position.set(HIP, top, 0)
    part.rotation.z = -slope
  }
}

const bringManikin =
  (bed: Id): Bring =>
  (object, rig) => {
    const [upper, legs, hanging, resting, sign] = [
      remade(object),
      remade(object),
      new Group(),
      new Group(),
      remade(object),
    ]
    object.add(hanging, resting)
    const arm = (kit: Kit, sideways: boolean) => {
      // From the shoulder down, or along the body
      const at = (along: number): Vec3 => (sideways ? [along, 0, 0] : [0, -along, 0])
      const turn: Vec3 = sideways ? [0, 0, PI / 2] : [0, 0, 0]
      kit
        .ball(0.06, 0xb9cfe0, { at: at(0) })
        .cylinder(0.062, 0.14, 0xb9cfe0, { at: at(0.07), turn })
        .cylinder(0.044, 0.18, PLASTIC, { at: at(0.2), turn })
        .cylinder(0.047, 0.014, SEAM, { at: at(0.3), turn })
        .cylinder(0.038, 0.22, PLASTIC, { at: at(0.41), turn })
        .cylinder(0.034, 0.012, SEAM, { at: at(0.525), turn })
        .box(sideways ? [0.1, 0.035, 0.08] : [0.035, 0.1, 0.08], PLASTIC, { at: at(0.58) })
      for (let i = 0; i < 4; i++) {
        const [x, y] = at(0.665)
        kit.box(sideways ? [0.08, 0.02, 0.015] : [0.02, 0.08, 0.015], PLASTIC, {
          at: [x, y, -0.03 + i * 0.02],
        })
      }
      return kit
    }
    const [down, along] = [remade(hanging), remade(resting)]
    // The upper arm lies level to the edge of the bed, and the forearm hangs from there.
    down('built', (kit) => {
      kit
        .cylinder(0.062, 0.18, 0xb9cfe0, { at: [0, 0, 0.27], turn: [PI / 2, 0, 0] })
        .cylinder(0.044, 0.14, PLASTIC, { at: [0, 0, 0.42], turn: [PI / 2, 0, 0] })
        .ball(0.05, SEAM, { at: [0, 0, 0.49] })
        .cylinder(0.038, 0.22, PLASTIC, { at: [0, -0.13, 0.49] })
        .cylinder(0.034, 0.012, SEAM, { at: [0, -0.245, 0.49] })
        .box([0.035, 0.1, 0.08], PLASTIC, { at: [0, -0.3, 0.49] })
      for (let i = 0; i < 4; i++)
        kit.box([0.02, 0.08, 0.015], PLASTIC, { at: [0, -0.385, 0.46 + i * 0.02] })
    })
    along('built', (kit) => void arm(kit, true).box([0.5, 0.09, 0.2], WHITE, { at: [0.42, -0.085, 0] }))
    return {
      draw() {
        const level = Number(rig.values?.precautions ?? 0)
        sign(String(level), (kit) => {
          if (level > 0)
            kit
              .box([0.34, 0.24, 0.01], level > 1 ? COLOR.leaf : COLOR.brass, { at: [-0.95, 1.75, -0.84] })
              .box([0.26, 0.04, 0.012], WHITE, { at: [-0.95, 1.8, -0.84] })
              .box([0.2, 0.03, 0.012], WHITE, { at: [-0.95, 1.73, -0.84] })
        })
      },
      // The body lies on the bed, so it moves with it.
      move() {
        const { top, slope } = bedOf(rig, bed)
        const body = upper('built', (kit) => {
          kit
            .box([0.56, 0.18, 0.38], 0xb9cfe0, { at: [-0.3, 0.1, 0] })
            .cylinder(0.05, 0.08, PLASTIC, { at: [-0.61, 0.12, 0], turn: [0, 0, PI / 2] })
            .cylinder(0.054, 0.014, SEAM, { at: [-0.6, 0.12, 0], turn: [0, 0, PI / 2] })
            // A head with a line round it and only a hint of a face, so that nobody takes it for a person
            .ball(0.105, PLASTIC, { at: [-0.74, 0.14, 0] }, 2)
            .ring(0.106, 0.004, SEAM, { at: [-0.74, 0.14, 0], turn: [PI / 2, 0, 0] })
            .box([0.03, 0.03, 0.02], PLASTIC, { at: [-0.72, 0.245, 0] })
            // The far arm
            .cylinder(0.044, 0.5, PLASTIC, { at: [-0.25, 0.07, -0.25], turn: [0, 0, PI / 2] })
          for (const z of [-0.035, 0.035]) kit.box([0.012, 0.008, 0.022], SEAM, { at: [-0.755, 0.24, z] })
        })
        body.position.set(HIP, top, 0)
        body.rotation.z = -slope
        legs('built', (kit) => {
          kit.box([0.98, 0.17, 0.5], COLOR.sky, { at: [0.5, 0.08, 0] })
          for (const z of [-0.11, 0.11]) kit.box([0.09, 0.2, 0.09], COLOR.sky, { at: [0.95, 0.14, z] })
        }).position.set(HIP, top, 0)
        const isResting = rig.read('arm') === 'on-a-pillow'
        hanging.visible = !isResting
        resting.visible = isResting
        // The shoulder, where the slope has taken it
        const [x, y] = [-0.5, 0.12]
        const [cos, sin] = [Math.cos(slope), Math.sin(slope)]
        const shoulder: Vec3 = [HIP + x * cos + y * sin, top - x * sin + y * cos, 0.24]
        hanging.position.set(shoulder[0], shoulder[1], 0)
        resting.position.set(shoulder[0], shoulder[1], 0.27)
        // Bent toward the lap, but never lower than the mattress
        resting.rotation.z = -Math.min(slope, 0.75) * 0.55
      },
    }
  }

const hand = (kit: Kit, side: number, color: number) => {
  kit.box([0.075, 0.1, 0.028], color, { at: [side * 0.09, 0, 0] })
  for (let i = 0; i < 4; i++)
    kit.box([0.014, 0.075, 0.022], color, { at: [side * 0.09 - 0.028 + i * 0.019, 0.085, 0] })
  return kit
    .box([0.015, 0.06, 0.022], color, { at: [side * 0.042, 0.03, 0], turn: [0, 0, side * 0.6] })
    .cylinder(0.026, 0.09, color === GLOVE ? GLOVE : 0xc99a77, { at: [side * 0.09, -0.09, 0] })
}

const bringRecord: Bring = (object, rig) => {
  const { size } = BOARD
  const made = screen(object, size, [0, 0, 0], (context, scale) => {
    const [w, h] = [size[0] * scale, size[1] * scale]
    const again = String(rig.read('repeat')).replace('pressure', 'blood pressure')
    text(context, 'Last readings', 0, -0.4 * h, 0.1 * h, COLOR.slate)
    String(rig.read('lines'))
      .split('\n')
      .forEach((line, i) => {
        const isMarked = line.startsWith(again)
        text(context, line, 0, (-0.24 + 0.13 * i) * h, 0.075 * h, isMarked ? 0xa8481f : COLOR.slate)
      })
    text(context, `Repeat: ${again}`, 0, 0.42 * h, 0.08 * h, 0xa8481f)
    return w
  })
  return () => made.write()
}

const BRING: Partial<Record<Id, Bring>> = {
  'care-bed': bringBed,
  'second-bed': bringBed,
  'training-manikin': bringManikin('care-bed'),
  'second-manikin': bringManikin('second-bed'),
  'glow-lamp'(object, rig) {
    const [tube, hands] = [remade(object), remade(object)]
    const isGloved = () =>
      rig.world.things.some(
        ({ id, equipment }) => equipment === 'exam-gloves' && rig.world.placeOf(id).at === 'worn',
      )
    const draw = () => {
      const isOn = rig.read('on') === true
      const marks = String(rig.read('marks'))
      const off = Number(rig.read('off'))
      tube(String(isOn), (kit) =>
        kit.box([0.54, 0.02, 0.06], isOn ? 0x9a6bff : COLOR.iron, {
          at: [0, -0.035, 0],
          finish: isOn ? 'glow' : undefined,
        }),
      )
      // The hands of the learner are held under the lamp only while it is on.
      hands([isOn, marks, off, isGloved()].join(), (kit) => {
        if (!isOn) return
        for (const side of [-1, 1]) {
          // The left glove comes off first.
          const wearsOne = isGloved() && off < (side < 0 ? 1 : 2)
          hand(kit, side, wearsOne ? GLOVE : 0xc99a77)
          const isMarked = marks === 'on-both' || marks === (wearsOne ? 'on-gloves' : 'on-hands')
          const spots: Vec3[] = !isMarked
            ? []
            : [
                [0.07, 0.03, 0.016],
                [0.11, -0.02, 0.016],
                [0.085, 0.09, 0.013],
                [0.112, 0.1, 0.013],
              ]
          for (const [x, y, z] of spots) kit.ball(0.009, GLOW, { at: [side * x, y, z], finish: 'glow' })
          if (marks === 'on-both') kit.ball(0.01, GLOW, { at: [side * 0.09, -0.1, 0.027], finish: 'glow' })
        }
      }).position.set(0, -0.32, 0.12)
    }
    // It also follows gloves that go on or come off.
    return { draw, move: draw }
  },
  'waste-bin'(object, rig) {
    const lid = remade(object)
    return () => {
      const isOpen = rig.read('first-glove') !== 'not-yet' && rig.read('removed') === 'none'
      lid(String(isOpen), (kit) =>
        kit.cylinder(
          0.2,
          0.03,
          COLOR.iron,
          {
            at: isOpen ? [0, 0.76, -0.17] : [0, 0.62, 0],
            turn: isOpen ? [1.3, 0, 0] : [0, 0, 0],
          },
          20,
        ),
      )
    }
  },
  'bedside-record': bringRecord,
  'second-record': bringRecord,
  'patient-chart'(object, rig) {
    const { at, size } = CHART
    const made = screen(object, size, at, (context, scale) => {
      const { name, unit, digits, spread, range } = SIGNS[String(rig.read('sign'))]!
      const row = String(rig.read('line')).split(' ').map(Number)
      const room = Math.max(4 * spread, 0.25 * (Math.max(...row) - Math.min(...row)))
      const [low, high] = [
        Math.max(range[0], Math.min(...row) - room),
        Math.min(range[1] + spread, Math.max(...row) + room),
      ]
      const marked = String(rig.read('marked')).slice(3).replace('-', ':')
      const index = TIMES.indexOf(marked)
      graph(context, scale, size, {
        x: [0, TIMES.length - 1],
        y: [low, high],
        across: '',
        up: `${name}, ${unit}`,
        lines: [
          { points: row.map((value, i) => [i, value] as const), color: COLOR.teal },
          ...(index < 0
            ? []
            : [{ points: [[index, low] as const, [index, high] as const], color: COLOR.coral, width: 3 }]),
        ],
      })
      // Each number over its point, and its time below. The places are those of `graph`.
      const [w, h] = [size[0] * scale, size[1] * scale]
      row.forEach((value, i) => {
        const x = (-0.42 + (0.88 * i) / (row.length - 1)) * w
        const y = (0.36 - (0.72 * (value - low)) / (high - low)) * h
        text(context, value.toFixed(digits), x, y - 0.06 * h, 0.06 * h, COLOR.daylight)
        text(context, TIMES[i]!, x, 0.43 * h, 0.055 * h, COLOR.daylight)
      })
    })
    return () => made.write()
  },
}

export const create = siteScene({
  bays: {
    'wash-station': washStation,
    'bed-one': bedside('care-bed', 'training-manikin', 'bedside-record', 0xd6e4e8, COLOR.teal),
    'bed-two': bedside('second-bed', 'second-manikin', 'second-record', 0xe6e2d3, COLOR.coral),
    'chart-desk': chartDesk,
  },
  models: MODEL_SET,
  bring: BRING,
  indicators: { 'glow-lamp': [0.27, 0.04, 0.06] },
  ends: WALLS,
  floor: FLOOR,
  post: RAIL,
})
