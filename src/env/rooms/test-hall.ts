import { CylinderGeometry } from 'three'
import { firstAidKit, ModelSet, type Model } from '../equipment/models'
import { casing, rigTable as table } from '../equipment/rig-parts'
import { placed, WALL, type Bay } from '../equipment/shop'
import { siteScene } from '../equipment/site-scene'
import { WING } from '../rigs/fluids'
import { COLOR, Kit, SAFETY } from '../look'
import type { HALL_EQUIPMENT } from './test-hall.world'
import {
  AC,
  AMP,
  BEAM,
  BRAIN,
  BRING,
  COLUMN,
  DYE,
  EXCHANGER,
  FRAME,
  LOGIC_BOARD,
  ROTOR,
  SOIL_BOX,
  TANK,
  TRUSS,
  TUNNEL,
} from './test-hall-rigs'

// The engineering test hall: one long hall with a bay for each kind of rig. What can be done there is in
// test-hall.world.ts, and what the rigs show is in test-hall-rigs.ts.

const { PI } = Math
const PAINT = COLOR.teal
/** Where the front of most rigs is */
const BACK = -1.95

/** Yellow lines on the floor around a rig */
const lines = (kit: Kit, x: number, width: number, front = -1.2) => {
  kit.box([width, 0.006, 0.06], SAFETY.caution, { at: [x, 0.003, front] })
  for (const s of [-1, 1])
    kit.box([0.06, 0.006, front - WALL], SAFETY.caution, {
      at: [x + (s * width) / 2, 0.003, (front + WALL) / 2],
    })
}

// --- The bays ---

function entrance(): Bay {
  const aid = firstAidKit()
  aid.position.set(1.25, 1.62, WALL + 0.06)
  const goggles = MODEL_SET.build('safety-goggles')
  goggles.position.set(-0.75, 1.62, WALL + 0.13)
  return {
    wall: COLOR.cream,
    build(kit) {
      kit
        .box([0.5, 0.05, 0.05], COLOR.walnut, { at: [-0.75, 1.73, WALL + 0.03] })
        .box([1.1, 0.7, 0.03], COLOR.paper, { at: [0.25, 1.75, WALL + 0.02] })
      // A plan of the hall
      for (let i = 0; i < 7; i++)
        kit.box([0.11, 0.2, 0.012], [PAINT, COLOR.denim, COLOR.brass, COLOR.coral][i % 4]!, {
          at: [-0.17 + i * 0.14, 1.82, WALL + 0.04],
        })
      kit.box([1, 0.02, 0.012], COLOR.iron, { at: [0.25, 1.62, WALL + 0.04] })
      table(kit, [0, 0.85, -2.1], 2.4, 0.7)
    },
    fixed: { 'safety-goggles': goggles, 'first-aid-kit': aid },
    bench: { at: [0, 0.85, -2.1], width: 2.2, depth: 0.6 },
    shadows: [{ at: [0, 0.01, -2.1], size: [2.6, 0.9] }],
    lamp: [0, 2.2, -1],
  }
}

function materials(): Bay {
  const { x: frameX, grip } = FRAME
  const frame = new Kit()
    .box([0.9, 0.5, 0.5], PAINT, { at: [0, 0.25, 0] })
    .box([0.9, 0.14, 0.4], PAINT, { at: [0, 2.12, 0] })
    .box([0.62, 0.1, 0.24], COLOR.steel, { at: [0, grip + 0.42, 0], finish: 'metal' })
  for (const s of [-1, 1])
    frame.cylinder(0.05, 1.6, COLOR.steel, { at: [s * 0.36, 1.27, 0], finish: 'metal' })
  // The grips
  for (const s of [-1, 1])
    frame.box([0.12, 0.2, 0.12], COLOR.iron, { at: [0, grip + s * 0.27, 0], finish: 'metal' })
  frame.box([0.08, grip - 0.85, 0.08], COLOR.steel, {
    at: [0, 0.5 + (grip - 0.85) / 2, 0],
    finish: 'metal',
  })
  casing(frame, FRAME.screen.at, FRAME.screen.size)

  const beam = new Kit()
    .box([BEAM.long + 0.3, 0.3, 0.4], PAINT, { at: [0, 0.15, 0] })
    .box([0.1, 1.5, 0.1], COLOR.steel, { at: [-0.3, 1, -0.24], finish: 'metal' })
    .box([0.1, 1.5, 0.1], COLOR.steel, { at: [0.3, 1, -0.24], finish: 'metal' })
    .box([0.8, 0.14, 0.4], PAINT, { at: [0, 1.75, -0.1] })
    .cylinder(0.07, 0.24, COLOR.steel, { at: [0, 1.57, 0], finish: 'metal' })
  casing(beam, BEAM.screen.at, BEAM.screen.size)

  const column = new Kit()
    .box([0.5, 0.35, 0.4], PAINT, { at: [0, 0.175, 0] })
    .box([0.08, 1.75, 0.08], COLOR.steel, { at: [-0.2, 1.2, -0.12], finish: 'metal' })
    .box([0.5, 0.08, 0.3], PAINT, { at: [0, 2.08, -0.04] })
  casing(column, COLUMN.screen.at, COLUMN.screen.size)
  return {
    wall: COLOR.concrete,
    build(kit) {
      lines(kit, 0, 5.2)
      table(kit, [0.62, 0.62, -0.85], 1.5, 0.42)
    },
    fixed: {
      'load-frame': placed(frame, [frameX, 0, BACK - 0.2]),
      'beam-rig': placed(beam, [BEAM.x, 0, BACK - 0.2]),
      'column-rig': placed(column, [COLUMN.x, 0, BACK - 0.2]),
    },
    slots: {
      'load-frame': [{ at: [0, grip, 0], turn: [0, 0, PI / 2] }],
      'beam-rig': [{ at: [0, BEAM.top, 0.05] }],
    },
    bench: { at: [0.62, 0.62, -0.85], width: 1.4, depth: 0.36 },
    shadows: [
      { at: [frameX, 0.01, BACK - 0.2], size: [1.2, 0.9] },
      { at: [BEAM.x, 0.01, BACK - 0.2], size: [2.4, 0.8] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.8, 2.9], target: [0, 1.1, -1.9] },
  }
}

function structures(): Bay {
  const truss = new Kit()
  table(truss, [0, 0.75, 0], 1.9, 0.6)
  truss.box([1.9, 1.15, 0.03], COLOR.cream, { at: [0, 1.36, -0.24] })
  for (const [i, s] of [-1, 1].entries())
    truss
      .box([0.12, TRUSS.y - 0.78, 0.12], COLOR.slate, {
        at: [(s * TRUSS.span) / 2, 0.75 + (TRUSS.y - 0.78) / 2, -0.05],
      })
      .add(new CylinderGeometry(0.001, 0.05, 0.06, i ? 8 : 3), COLOR.brass, {
        at: [(s * TRUSS.span) / 2, TRUSS.y - 0.05, -0.05],
      })
  const { width, height, y } = SOIL_BOX
  const box = new Kit()
  table(box, [0, 0.75, 0], width + 0.2, 0.6)
  for (const s of [-1, 1])
    box.box([0.04, height, 0.4], COLOR.slate, { at: [s * (width / 2 + 0.02), y, -0.05] })
  box.box([width + 0.08, 0.04, 0.4], COLOR.slate, { at: [0, y - height / 2 - 0.02, -0.05] })
  casing(box, SOIL_BOX.screen.at, SOIL_BOX.screen.size)
  return {
    wall: COLOR.concrete,
    build(kit) {
      lines(kit, 0, 5.2)
      table(kit, [0, 0.62, -0.8], 1.1, 0.4)
    },
    fixed: {
      'truss-rig': placed(truss, [-1.35, 0, BACK - 0.2]),
      'soil-box': placed(box, [1.35, 0, BACK - 0.2]),
    },
    bench: { at: [0, 0.62, -0.8], width: 1, depth: 0.34 },
    shadows: [
      { at: [-1.35, 0.01, BACK - 0.2], size: [2.1, 0.8] },
      { at: [1.35, 0.01, BACK - 0.2], size: [2, 0.8] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.75, 2.9], target: [0, 1.15, -2] },
  }
}

function fluids(): Bay {
  const bench = new Kit()
  table(bench, [0, 0.8, 0], 3, 0.6)
  bench
    // The tank below, the pump and its motor
    .box([0.9, 0.42, 0.45], COLOR.denim, { at: [-0.9, 0.44, 0] })
    .cylinder(0.13, 0.1, COLOR.coral, { at: [-1.15, 0.95, 0], turn: [PI / 2, 0, 0] })
    .cylinder(0.09, 0.28, COLOR.slate, { at: [-1.15, 0.95, -0.2], turn: [PI / 2, 0, 0] })
    .tube(
      [
        [-1.15, 0.6, 0.02],
        [-1.15, 0.8, 0.02],
        [-1.15, 0.94, 0.02],
      ],
      0.028,
      COLOR.steel,
    )
    // Out of the pump, through the valve and the venturi
    .cylinder(0.028, 0.32, COLOR.steel, { at: [-1.04, 1.16, 0.02], finish: 'metal' })
    .cylinder(0.028, 0.55, COLOR.steel, { at: [-0.78, 1.31, 0.02], turn: [0, 0, PI / 2], finish: 'metal' })
    .ball(0.05, COLOR.steel, { at: [-1.04, 1.31, 0.02] })
    .cylinder([0.016, 0.05], 0.12, COLOR.brass, { at: [-0.32, 1.31, 0.02], turn: [0, 0, -PI / 2] })
    .cylinder(0.016, 0.12, COLOR.brass, { at: [-0.21, 1.31, 0.02], turn: [0, 0, PI / 2] })
    .cylinder([0.05, 0.016], 0.22, COLOR.brass, { at: [-0.05, 1.31, 0.02], turn: [0, 0, -PI / 2] })
    .cylinder(0.05, 0.14, COLOR.brass, { at: [-0.44, 1.31, 0.02], turn: [0, 0, PI / 2] })
    .cylinder(0.05, 0.1, COLOR.brass, { at: [0.11, 1.31, 0.02], turn: [0, 0, PI / 2] })
    .cylinder(0.028, 0.6, COLOR.steel, { at: [0.45, 1.31, 0.02], turn: [0, 0, PI / 2], finish: 'metal' })
    // The coil of pipe, and the tank that is timed
    .ring(0.2, 0.024, COLOR.steel, { at: [0.85, 1.48, -0.12] })
    .ring(0.2, 0.024, COLOR.steel, { at: [0.85, 1.48, -0.06] })
    .ring(0.2, 0.024, COLOR.steel, { at: [0.85, 1.48, 0] })
    .box([0.36, 0.42, 0.36], COLOR.daylight, { at: [1.24, 1.02, 0.05], finish: 'glass' })
    .box([0.38, 0.02, 0.38], COLOR.slate, { at: [1.24, 0.81, 0.05] })
    .cylinder(0.024, 0.32, COLOR.steel, { at: [1.16, 1.31, 0.02], turn: [0, 0, PI / 2], finish: 'metal' })
  const dye = new Kit()
  table(dye, [0, 0.8, 0], DYE.long + 0.2, 0.5)
  for (const s of [-1, 1]) dye.box([0.1, 0.38, 0.14], COLOR.slate, { at: [s * (DYE.long / 2), 0.98, 0] })
  dye
    .cylinder(DYE.wide / 2 + 0.008, DYE.long, COLOR.daylight, {
      at: [0, DYE.y, 0],
      turn: [0, 0, PI / 2],
      finish: 'glass',
    })
    .cylinder(0.05, 0.12, COLOR.daylight, { at: [-DYE.long / 2, 1.36, 0], finish: 'glass' })
    .cylinder(0.044, 0.09, COLOR.denim, { at: [-DYE.long / 2, 1.35, 0] })
  return {
    wall: COLOR.sky,
    build: (kit) => lines(kit, 0, 5.4),
    fixed: {
      'flow-bench': placed(bench, [-0.95, 0, BACK - 0.2]),
      'dye-tube': placed(dye, [1.75, 0, BACK - 0.2]),
    },
    bench: { at: [1.75, 0.8, -1.95], width: 1, depth: 0.12 },
    shadows: [
      { at: [-0.95, 0.01, BACK - 0.2], size: [3.2, 0.8] },
      { at: [1.75, 0.01, BACK - 0.2], size: [1.7, 0.8] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.75, 3], target: [0, 1.15, -2] },
  }
}

function wind(): Bay {
  const { width, height, y } = TUNNEL
  const tunnel = new Kit()
  const wall = 0.03
  for (const s of [-1, 1])
    tunnel.box([width, wall, 0.62], PAINT, { at: [0, y + s * (height / 2 + wall / 2), 0] })
  tunnel
    .box([width, height, wall], COLOR.slate, { at: [0, y, -0.3] })
    // The mouth on the left and the fan on the right
    .add(new CylinderGeometry(0.62, 0.42, 0.55, 4, 1, true, PI / 4), PAINT, {
      at: [-width / 2 - 0.26, y, 0],
      turn: [0, 0, PI / 2],
    })
    .add(new CylinderGeometry(0.42, 0.4, 0.6, 12, 1), PAINT, {
      at: [width / 2 + 0.3, y, 0],
      turn: [0, 0, PI / 2],
    })
    .cylinder(0.05, 0.3, COLOR.slate, { at: [TUNNEL.model, y - height / 2 - 0.18, 0] })
    .box([0.4, 0.16, 0.36], COLOR.cream, { at: [TUNNEL.model, y - height / 2 - 0.38, 0] })
  for (const x of [-1.2, 1.2])
    for (const z of [-0.24, 0.24])
      tunnel.box([0.07, y - height / 2, 0.07], COLOR.slate, { at: [x, (y - height / 2) / 2, z] })
  casing(tunnel, TUNNEL.screen.at, TUNNEL.screen.size)
  return {
    wall: COLOR.spruce,
    build(kit) {
      lines(kit, 0, 5.4)
      table(kit, [0, 0.55, -0.85], 1.3, 0.56)
    },
    fixed: { 'wind-tunnel': placed(tunnel, [0, 0, BACK - 0.15]) },
    slots: { 'wind-tunnel': [{ at: [TUNNEL.model, y, 0] }] },
    bench: { at: [0, 0.55, -0.85], width: 1.2, depth: 0.52 },
    shadows: [{ at: [0, 0.01, BACK - 0.15], size: [4, 0.9] }],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.65, 1.7], target: [0, 1.2, -2] },
  }
}

function machines(): Bay {
  const rotor = new Kit()
    .box([1.5, 0.62, 0.6], PAINT, { at: [0, 0.31, 0] })
    .box([0.26, 0.24, 0.3], COLOR.slate, { at: [-0.6, 0.76, 0] })
    .cylinder(0.025, 1.1, COLOR.steel, { at: [0, ROTOR.y, 0], turn: [0, 0, PI / 2], finish: 'metal' })
  for (const s of [-1, 1])
    rotor.box([0.08, ROTOR.y - 0.56, 0.16], COLOR.iron, { at: [s * 0.36, 0.6 + (ROTOR.y - 0.56) / 2, 0] })
  casing(rotor, ROTOR.screen.at, ROTOR.screen.size)
  const { y, long } = EXCHANGER
  const exchanger = new Kit()
  table(exchanger, [0, 0.75, 0], 2.2, 0.6)
  for (const s of [-1, 1]) {
    exchanger
      .box([0.08, y - 0.95, 0.3], COLOR.slate, { at: [s * long * 0.3, 0.75 + (y - 0.95) / 2, 0] })
      .cylinder(0.22, 0.04, COLOR.steel, { at: [(s * long) / 2, y, 0], turn: [0, 0, PI / 2] })
      .ball(0.19, COLOR.coral, { at: [s * (long / 2 + 0.04), y, 0] })
      // Hot water in at the left end, and cold water into the shell
      .cylinder(0.04, 0.2, COLOR.coral, { at: [s * (long / 2 + 0.1), y + s * -0.22, 0] })
      .cylinder(0.04, 0.2, COLOR.denim, { at: [s * (long / 2 - 0.16), y + s * 0.26, 0] })
  }
  exchanger.cylinder(0.19, long, COLOR.daylight, { at: [0, y, 0], turn: [0, 0, PI / 2], finish: 'glass' })
  casing(exchanger, EXCHANGER.screen.at, EXCHANGER.screen.size)
  return {
    wall: COLOR.concrete,
    build: (kit) => lines(kit, 0, 5.4),
    fixed: {
      'rotor-rig': placed(rotor, [-1.5, 0, BACK - 0.2]),
      'heat-exchanger': placed(exchanger, [1.3, 0, BACK - 0.2]),
    },
    bench: { at: [1.3, 0.75, -1.93], width: 1.6, depth: 0.1 },
    shadows: [
      { at: [-1.5, 0.01, BACK - 0.2], size: [1.8, 0.8] },
      { at: [1.3, 0.01, BACK - 0.2], size: [2.4, 0.8] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.75, 2.8], target: [0, 1.15, -2] },
  }
}

function drives(): Bay {
  const motor = new Kit()
    .box([2, 0.62, 0.6], PAINT, { at: [0, 0.31, 0] })
    .cylinder(0.17, 0.42, COLOR.denim, { at: [-0.5, 0.84, 0.02], turn: [0, 0, PI / 2] })
    .box([0.34, 0.06, 0.3], COLOR.iron, { at: [-0.5, 0.65, 0.02] })
    .box([0.14, 0.1, 0.1], COLOR.slate, { at: [-0.5, 1.03, 0.02] })
    .cylinder(0.022, 0.9, COLOR.steel, { at: [0.05, 0.84, 0.02], turn: [0, 0, PI / 2], finish: 'metal' })
    // The brake with its arm
    .box([0.12, 0.34, 0.34], COLOR.iron, { at: [0.72, 0.78, 0.02] })
    .box([0.05, 0.05, 0.5], COLOR.brass, { at: [0.72, 0.97, 0.12] })
  for (let i = 0; i < 6; i++)
    motor.box([0.36, 0.01, 0.02], COLOR.slate, {
      at: [-0.5, 0.84 + 0.172 * Math.sin((i * PI) / 7 + 0.2), 0.02 + 0.172 * Math.cos((i * PI) / 7 + 0.2)],
    })
  casing(motor, [0, 1.5, -0.2], [1.5, 0.62])
  const transformer = new Kit()
  table(transformer, [0, 0.75, 0], 1.5, 0.6)
  for (const s of [-1, 1])
    transformer
      .box([0.1, 0.46, 0.12], COLOR.slate, { at: [s * 0.22, 1.02, 0] })
      .box([0.54, 0.1, 0.12], COLOR.slate, { at: [0, 1.02 + s * 0.2, 0] })
      .cylinder(0.02, 0.05, s < 0 ? COLOR.denim : COLOR.coral, { at: [s * 0.5, 0.78, 0.18] })
  transformer
    .cylinder(0.095, 0.24, COLOR.copper, { at: [-0.22, 1.02, 0] })
    .box([0.86, 0.66, 0.34], COLOR.daylight, { at: [0, 1.09, 0], finish: 'glass' })
  casing(transformer, [0, 1.72, -0.2], [0.8, 0.3])
  return {
    wall: COLOR.slate,
    build: (kit) => lines(kit, 0, 5.2),
    fixed: {
      'motor-brake': placed(motor, [-1.2, 0, BACK - 0.2]),
      transformer: placed(transformer, [1.45, 0, BACK - 0.2]),
    },
    bench: { at: [1.45, 0.75, -1.9], width: 1.2, depth: 0.1 },
    shadows: [
      { at: [-1.2, 0.01, BACK - 0.2], size: [2.2, 0.8] },
      { at: [1.45, 0.01, BACK - 0.2], size: [1.7, 0.8] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.7, 2.8], target: [0, 1.1, -2] },
  }
}

function control(): Bay {
  const tank = new Kit()
    .box([1.1, 0.5, 0.7], PAINT, { at: [TANK.x, 0.25, 0] })
    .cylinder(TANK.radius + 0.01, TANK.height, COLOR.daylight, {
      at: [TANK.x, 0.5 + TANK.height / 2, 0],
      finish: 'glass',
    })
    .cylinder(0.09, 0.2, COLOR.coral, { at: [TANK.x - 0.42, 0.6, 0.1] })
    .tube(
      [
        [TANK.x - 0.42, 0.7, 0.1],
        [TANK.x - 0.42, 1.2, 0.1],
        [TANK.x - 0.4, 1.72, 0.08],
        [TANK.x - 0.12, 1.74, 0],
      ],
      0.025,
      COLOR.steel,
    )
    .cylinder(0.025, 0.28, COLOR.steel, { at: [TANK.x + 0.38, 0.56, 0], turn: [0, 0, PI / 2] })
    .cylinder(0.025, 0.28, COLOR.steel, { at: [TANK.x + 0.36, 0.64, 0.12], turn: [0, 0, PI / 2] })
    // The rack with the controller
    .box([0.62, 2, 0.4], COLOR.slate, { at: [TANK.rack, 1, -0.1] })
  for (let i = 0; i < 3; i++) {
    tank.box([0.52, 0.16, 0.02], COLOR.iron, { at: [TANK.rack, 0.3 + i * 0.22, 0.11] })
    for (let n = 0; n < 5; n++)
      tank.box([0.025, 0.025, 0.01], n % 2 ? COLOR.lamplight : COLOR.leaf, {
        at: [TANK.rack - 0.18 + n * 0.09, 0.3 + i * 0.22, 0.123],
      })
  }
  casing(tank, TANK.screen.at, TANK.screen.size)
  // The microcontroller with its pins, below a rack for the lines of its program
  const brain = new Kit()
    .box([BRAIN.width, 1.2, 0.06], COLOR.slate, { at: [0, BRAIN.top - 0.5, 0] })
    .box([0.08, 0.9, 0.08], COLOR.slate, { at: [0, 0.45, -0.02] })
    .box([0.5, 0.03, 0.4], COLOR.slate, { at: [0, 0.015, 0] })
    .box([0.4, 0.26, 0.02], 0x1f6b52, { at: [0, 0.72, 0.045] })
    .box([0.1, 0.1, 0.02], COLOR.rubber, { at: [0.03, 0.72, 0.06] })
    .box([0.07, 0.05, 0.03], COLOR.steel, { at: [-0.17, 0.72, 0.06], finish: 'metal' })
  for (const y of [0.61, 0.83])
    for (let i = 0; i < 10; i++)
      brain.box([0.016, 0.02, 0.03], COLOR.brass, { at: [-0.14 + i * 0.032, y, 0.062] })
  return {
    wall: COLOR.mint,
    build(kit) {
      lines(kit, 0, 5)
      table(kit, [0.1, 0.62, -0.85], 1.5, 0.45)
      // The cable from the board to the rack
      kit.tube(
        [
          [2.1, 0.62, BACK - 0.2],
          [1.75, 0.3, BACK - 0.1],
          [1.4, 0.35, BACK - 0.2],
        ],
        0.012,
        COLOR.coral,
      )
    },
    fixed: {
      'tank-rig': placed(tank, [0, 0, BACK - 0.2]),
      microcontroller: placed(brain, [2.15, 0, BACK - 0.2]),
    },
    slots: {
      'tank-rig': Array.from({ length: 6 }, (_, i) => ({
        at: [TANK.rack, 1.86 - i * 0.17, 0.115] as const,
        turn: [PI / 2, 0, 0] as const,
      })),
      microcontroller: Array.from({ length: 8 }, (_, i) => ({
        at: [0, BRAIN.top - i * BRAIN.step, 0.03] as const,
        turn: [PI / 2, 0, 0] as const,
      })),
    },
    bench: { at: [0.1, 0.62, -0.85], width: 1.4, depth: 0.38 },
    shadows: [{ at: [0, 0.01, BACK - 0.2], size: [4, 0.9] }],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.65, 2.4], target: [0, 1.15, -2] },
  }
}

function electronics(): Bay {
  const ac = new Kit()
  table(ac, [0, 0.85, 0], 1.3, 0.6)
  ac.box([0.26, 0.18, 0.26], COLOR.denim, { at: [-0.48, 0.94, 0.05] })
    .cylinder(0.03, 0.02, COLOR.cream, { at: [-0.44, 0.97, 0.185], turn: [PI / 2, 0, 0] })
    .box([0.92, 0.02, 0.24], COLOR.paper, { at: [0.12, 0.86, 0.1] })
    // The resistor, and the wires that close the ring
    .cylinder(0.022, 0.12, COLOR.oak, { at: [-0.22, 0.94, 0.1], turn: [0, 0, PI / 2] })
    .box([0.1, 0.012, 0.012], COLOR.copper, { at: [-0.33, 0.94, 0.1] })
    .box([0.06, 0.012, 0.012], COLOR.copper, { at: [-0.14, 0.94, 0.1] })
    .box([0.14, 0.012, 0.012], COLOR.copper, { at: [0.23, 0.94, 0.1] })
    .box([0.012, 0.012, 0.16], COLOR.copper, { at: [0.5, 0.94, 0.03] })
    .box([0.9, 0.012, 0.012], COLOR.copper, { at: [0.06, 0.94, -0.05] })
    .box([0.06, 0.55, 0.05], COLOR.slate, { at: [0, 1.1, -0.24] })
  casing(ac, AC.screen.at, AC.screen.size)

  const board = new Kit()
  const [wide, high] = LOGIC_BOARD.size
  board.box([wide + 0.06, high + 0.06, 0.04], COLOR.slate, { at: [0, LOGIC_BOARD.y, -0.015] })
  for (const s of [-1, 1])
    board
      .box([0.07, LOGIC_BOARD.y, 0.07], COLOR.slate, { at: [s * 0.6, LOGIC_BOARD.y / 2, -0.08] })
      .box([0.07, 0.04, 0.5], COLOR.slate, { at: [s * 0.6, 0.02, 0] })

  const amp = new Kit()
  table(amp, [0, 0.85, 0], 1.3, 0.6)
  amp
    .box([0.6, 0.02, 0.34], 0x1f6b52, { at: [0.1, 0.862, 0.08] })
    .box([0.16, 0.03, 0.12], COLOR.rubber, { at: [0.1, 0.885, 0.08] })
    .box([0.24, 0.16, 0.24], COLOR.denim, { at: [-0.46, 0.93, 0.05] })
    .cylinder(0.02, 0.02, COLOR.brass, { at: [0.36, 0.88, 0.16] })
    .tube(
      [
        [-0.36, 0.9, 0.17],
        [-0.26, 0.93, 0.2],
        [-0.16, 0.88, 0.16],
      ],
      0.007,
      COLOR.coral,
    )
    .box([0.06, 0.55, 0.05], COLOR.slate, { at: [0, 1.1, -0.24] })
  casing(amp, AMP.screen.at, AMP.screen.size)
  return {
    wall: COLOR.sky,
    build(kit) {
      lines(kit, 0, 5.4)
      table(kit, [0, 0.62, -0.85], 2.2, 0.45)
    },
    fixed: {
      'ac-bench': placed(ac, [-1.85, 0, BACK - 0.2]),
      'logic-board': placed(board, [0, 0, BACK - 0.2]),
      'amplifier-board': placed(amp, [1.85, 0, BACK - 0.2]),
    },
    slots: {
      'logic-board': LOGIC_BOARD.places.map(([x, y]) => ({
        at: [x, LOGIC_BOARD.y + y, 0.014] as const,
        turn: [PI / 2, 0, 0] as const,
      })),
      'amplifier-board': [{ at: [0.1, 0.9, 0.08] }],
    },
    bench: { at: [0, 0.62, -0.85], width: 2.1, depth: 0.38 },
    shadows: [
      { at: [-1.85, 0.01, BACK - 0.2], size: [1.5, 0.8] },
      { at: [1.85, 0.01, BACK - 0.2], size: [1.5, 0.8] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.65, 2.4], target: [0, 1.15, -2] },
  }
}

// --- Tools ---

const standing = (draw: Model['draw']): Model => ({ pose: 'standing', draw })
const chip = (): Model =>
  standing((kit) => {
    kit.box([0.16, 0.024, 0.08], COLOR.rubber, { at: [0, 0.014, 0] })
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1])
        kit.box([0.014, 0.012, 0.022], COLOR.steel, { at: [-0.054 + i * 0.036, 0.006, s * 0.048] })
    return kit
  })

/** Tools that stay in their place are built by their bay. */
const MODELS: Partial<Record<keyof typeof HALL_EQUIPMENT, Model>> = {
  'safety-goggles': standing((kit) =>
    kit
      .box([0.2, 0.09, 0.05], COLOR.teal)
      .box([0.175, 0.066, 0.02], COLOR.daylight, { at: [0, 0, 0.022] })
      .ring(0.1, 0.008, COLOR.rubber, { at: [0, 0, -0.05], turn: [PI / 2, 0, 0] }),
  ),
  'data-logger': standing((kit) => {
    kit
      .box([0.2, 0.025, 0.14], COLOR.slate, { at: [0, 0.0125, 0] })
      .box([0.16, 0.004, 0.1], COLOR.daylight, { at: [0, 0.026, 0] })
      .cylinder(0.012, 0.06, COLOR.brass, { at: [0.15, 0.012, 0.03], turn: [0, 0, PI / 2] })
    for (let i = 0; i < 4; i++)
      kit.box([0.02, 0.003, 0.015 + 0.016 * i], COLOR.teal, { at: [-0.05 + i * 0.032, 0.029, 0.02] })
    return kit
  }),
  'test-sample': standing((kit) => kit.box([0.44, 0.012, 0.09], COLOR.rubber, { at: [0, 0.006, 0] })),
  'test-beam': standing((kit) => kit.box([0.52, 0.01, 0.1], COLOR.rubber, { at: [0, 0.005, 0] })),
  'drain-rod': standing((kit) =>
    kit
      .ring(0.09, 0.01, COLOR.brass, { at: [0, 0.012, 0], turn: [PI / 2, 0, 0] })
      .ring(0.075, 0.01, COLOR.brass, { at: [0, 0.03, 0], turn: [PI / 2, 0, 0] })
      .cylinder(0.02, 0.08, COLOR.iron, { at: [0.12, 0.022, 0.05], turn: [PI / 2, 0, 0] }),
  ),
  'wing-section': standing((kit) => {
    // Longer than thick, and more curved on top
    const chord = WING.chord * TUNNEL.scale
    for (let i = 0; i < 10; i++) {
      const at = (i + 0.5) / 10
      const thick = 0.6 * chord * 0.2 * (1.48 * Math.sqrt(at) - 0.63 * at - 1.76 * at ** 2 + 0.92 * at ** 3)
      kit.box([chord / 10 + 0.004, thick * 2, 0.42], COLOR.coral, {
        at: [(at - 0.5) * chord, chord * 0.16 * at * (1 - at) + 0.028, 0],
      })
    }
    return kit
  }),
  'test-body': standing((kit) => kit.box([0.31, 0.012, 0.31], COLOR.slate, { at: [0, 0.006, 0] })),
  'program-line': standing((kit) => kit.box([0.56, 0.008, 0.115], COLOR.leaf, { at: [0, 0.004, 0] })),
  transistor: standing((kit) =>
    kit
      .box([0.12, 0.01, 0.09], COLOR.cream, { at: [0, 0.005, 0] })
      .cylinder(0.022, 0.05, COLOR.rubber, { at: [-0.02, 0.05, 0] })
      .box([0.03, 0.02, 0.012], COLOR.steel, { at: [-0.02, 0.018, 0] })
      .cylinder(0.008, 0.045, COLOR.oak, { at: [0.035, 0.02, 0], turn: [PI / 2, 0, 0] }),
  ),
  'op-amp': standing((kit) =>
    kit
      .box([0.12, 0.01, 0.09], COLOR.cream, { at: [0, 0.005, 0] })
      .box([0.05, 0.02, 0.04], COLOR.rubber, { at: [-0.02, 0.022, 0] })
      .cylinder(0.008, 0.045, COLOR.oak, { at: [0.03, 0.02, 0], turn: [PI / 2, 0, 0] })
      .cylinder(0.008, 0.045, COLOR.denim, { at: [0.048, 0.02, 0], turn: [PI / 2, 0, 0] }),
  ),
  'chip-and': chip(),
  'chip-or': chip(),
  'chip-not': chip(),
  'chip-nand': chip(),
  'chip-nor': chip(),
  'chip-xor': chip(),
  'chip-flip-flop': chip(),
  'rule-card': standing((kit) => kit.box([0.4, 0.008, 0.14], COLOR.oak, { at: [0, 0.004, 0] })),
}
const MODEL_SET = new ModelSet(MODELS)

export const create = siteScene({
  bays: { materials, structures, fluids, entrance, wind, machines, drives, control, electronics },
  models: MODEL_SET,
  bring: BRING,
  indicators: {
    'flow-bench': [-1.3, 1.12, 0.1],
    'rotor-rig': [-0.6, 0.92, 0.16],
    'motor-brake': [-0.9, 0.7, 0.31],
    'tank-rig': [TANK.rack + 0.24, 1.98, 0.12],
  },
  ends: COLOR.concrete,
  floor: 0xb9b6ad,
  post: COLOR.slate,
})
