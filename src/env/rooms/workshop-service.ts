import type { Model } from '../equipment/models'
import { panel, remade, type Panel } from '../equipment/rig-parts'
import { placed, type Bay } from '../equipment/shop'
import { COLOR, Kit, SAFETY, type Vec3 } from '../look'
import type { SERVICE } from '../rigs/service'
import { table } from './furniture'
import { loose, tools, type Draw, type Look, type View } from './workshop-trades'

// How the motor, the pump and the heat pump look, open and closed. The rules are in rigs/service.ts.

type EquipmentId = keyof typeof SERVICE
const { PI } = Math
const LYING: Vec3 = [0, 0, PI / 2]
const FACING: Vec3 = [PI / 2, 0, 0]
const [HOT, COLD, WATER] = [SAFETY.stop, COLOR.denim, 0x4f9fcf]

/** The new belt and the one in the machine have the same size: from pulley to pulley */
const BELT = { reach: 0.4, radius: 0.06 }
const vBelt = (kit: Kit, color: number, [x, y, z]: Vec3, slack = 0) => {
  const [half, r] = [BELT.reach / 2, BELT.radius]
  const points: Vec3[] = []
  for (let i = 0; i <= 8; i++) {
    const angle = (i * PI) / 8
    points.push([x + Math.cos(angle) * r, y + half + Math.sin(angle) * r, z])
  }
  points.push([x - r + slack, y, z])
  for (let i = 0; i <= 8; i++) {
    const angle = PI + (i * PI) / 8
    points.push([x + Math.cos(angle) * r, y - half + Math.sin(angle) * r, z])
  }
  points.push([x + r - slack, y, z], [x + r, y + half, z])
  return kit.tube(points, 0.011, color)
}
const can = (kit: Kit, [x, y, z]: Vec3, bulge = 0) => {
  kit
    .cylinder(0.035, 0.11, COLOR.steel, { at: [x, y, z], finish: 'metal' })
    .box([0.03, 0.05, 0.004], COLOR.paper, { at: [x, y, z + 0.035] })
  if (bulge) kit.ball(0.033, COLOR.steel, { at: [x, y + 0.05, z], finish: 'metal' })
  for (const dx of [-0.014, 0.014])
    kit.box([0.006, 0.03, 0.012], COLOR.brass, { at: [x + dx, y + 0.07 + bulge, z] })
  return kit
}
const contactorAt = (kit: Kit, [x, y, z]: Vec3, contact: number = COLOR.brass) => {
  kit.box([0.11, 0.12, 0.05], COLOR.cream, { at: [x, y, z] })
  for (let i = 0; i < 4; i++)
    for (const dy of [-0.045, 0.045])
      kit.box([0.016, 0.018, 0.012], i === 3 ? contact : COLOR.brass, {
        at: [x - 0.039 + i * 0.026, y + dy, z + 0.028],
      })
  return kit.box([0.05, 0.03, 0.01], COLOR.iron, { at: [x, y, z + 0.028] })
}
const fuseAt = (kit: Kit, [x, y, z]: Vec3, window: number = COLOR.paper) => {
  kit.cylinder(0.013, 0.07, COLOR.oak, { at: [x, y, z] })
  for (const dy of [-0.036, 0.036])
    kit.cylinder(0.014, 0.018, COLOR.steel, { at: [x, y + dy, z], finish: 'metal' })
  return kit.box([0.014, 0.022, 0.006], window, { at: [x, y, z + 0.012] })
}
const bearingAt = (kit: Kit, at: Vec3, color: number = COLOR.steel) =>
  kit.ring(0.045, 0.012, color, { at, finish: 'metal' }).ring(0.022, 0.008, color, { at, finish: 'metal' })

export const SERVICE_MODELS: Partial<Record<EquipmentId, Model>> = {
  'personal-lock': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.075, 0.06, 0.03], SAFETY.stop, { at: [0, 0.02, 0] })
        .ring(0.024, 0.006, COLOR.steel, { at: [0, 0.062, 0], finish: 'metal' })
        .box([0.08, 0.12, 0.004], COLOR.paper, { at: [0.012, -0.075, 0.008] })
        .box([0.08, 0.028, 0.005], SAFETY.stop, { at: [0.012, -0.03, 0.009] })
        .box([0.058, 0.007, 0.002], COLOR.iron, { at: [0.012, -0.07, 0.012] })
        .box([0.058, 0.007, 0.002], COLOR.iron, { at: [0.012, -0.095, 0.012] }),
  },
  'proving-unit': {
    pose: 'flat',
    draw: (kit) => {
      kit
        .box([0.09, 0.15, 0.04], SAFETY.caution, { at: [0, 0, 0] })
        .box([0.066, 0.05, 0.004], COLOR.iron, { at: [0, 0.035, 0.021] })
      for (const x of [-0.02, 0.02])
        kit.cylinder(0.01, 0.006, x < 0 ? SAFETY.stop : COLOR.rubber, {
          at: [x, -0.03, 0.022],
          turn: FACING,
        })
      return kit
    },
  },
  'clamp-meter': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.07, 0.15, 0.035], SAFETY.caution, { at: [0, -0.04, 0] })
        .box([0.05, 0.035, 0.004], COLOR.mint, { at: [0, -0.075, 0.019] })
        .cylinder(0.018, 0.008, COLOR.iron, { at: [0, -0.02, 0.02], turn: FACING })
        .ring(0.042, 0.011, COLOR.rubber, { at: [0, 0.075, 0] }),
  },
  'infrared-thermometer': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.15, 0.055, 0.045], SAFETY.caution, { at: [0, 0.04, 0] })
        .cylinder(0.02, 0.02, COLOR.rubber, { at: [0.08, 0.04, 0], turn: LYING })
        .box([0.045, 0.12, 0.035], COLOR.iron, { at: [-0.045, -0.035, 0], turn: [0, 0, -0.2] })
        .box([0.012, 0.03, 0.012], SAFETY.stop, { at: [-0.01, 0.002, 0] }),
  },
  'drive-belt': { pose: 'flat', draw: (kit) => vBelt(kit, COLOR.rubber, [0, 0, 0]) },
  'motor-bearing': { pose: 'flat', draw: (kit) => bearingAt(kit, [0, 0, 0]) },
  'motor-fuse': { pose: 'flat', draw: (kit) => fuseAt(kit, [0, 0, 0]) },
  contactor: { pose: 'flat', draw: (kit) => contactorAt(kit, [0, 0, 0]) },
  'pump-seal': {
    pose: 'flat',
    draw: (kit) => {
      kit.ring(0.04, 0.012, COLOR.iron, { at: [0, 0, 0] })
      kit.ring(0.034, 0.007, COLOR.brass, { at: [0, 0, 0.018], finish: 'metal' })
      return kit.ring(0.036, 0.004, COLOR.steel, { at: [0, 0, 0.03], finish: 'metal' })
    },
  },
  'pump-strainer': { pose: 'flat', draw: (kit) => strainerAt(kit, [0, 0, 0]) },
  'run-capacitor': { pose: 'flat', draw: (kit) => can(kit, [0, 0, 0]) },
  'bleed-resistor': {
    pose: 'flat',
    draw: (kit) => {
      for (const x of [-0.035, 0.035])
        kit
          .cylinder(0.011, 0.1, x < 0 ? SAFETY.stop : COLOR.rubber, { at: [x, 0, 0] })
          .cylinder(0.003, 0.05, COLOR.steel, { at: [x, 0.07, 0], finish: 'metal' }, 6)
      return kit.cylinder(0.012, 0.05, COLOR.cream, { at: [0, -0.06, 0], turn: LYING })
    },
  },
}
function strainerAt(kit: Kit, [x, y, z]: Vec3) {
  kit.cylinder(0.05, 0.012, COLOR.brass, { at: [x, y + 0.055, z], finish: 'metal' })
  for (let i = 0; i < 8; i++) {
    const angle = (i * PI) / 4
    kit.box([0.007, 0.11, 0.007], COLOR.steel, {
      at: [x + Math.cos(angle) * 0.042, y, z + Math.sin(angle) * 0.042],
      finish: 'metal',
    })
  }
  return kit.cylinder(0.046, 0.008, COLOR.steel, { at: [x, y - 0.055, z], finish: 'metal' })
}

// --- Bays ---

/** The box of a disconnect switch, with the test sockets. Its handle moves. */
const switchBox = (kit: Kit, [x, y, z]: Vec3) => {
  kit
    .box([0.24, 0.4, 0.12], COLOR.concrete, { at: [x, y, z] })
    .box([0.2, 0.05, 0.004], SAFETY.caution, { at: [x, y + 0.155, z + 0.062] })
    .cylinder(0.055, 0.012, COLOR.iron, { at: [x, y + 0.02, z + 0.064], turn: FACING })
  for (let i = 0; i < 3; i++)
    kit.cylinder(0.009, 0.008, COLOR.rubber, {
      at: [x - 0.05 + i * 0.05, y - 0.15, z + 0.062],
      turn: FACING,
    })
}
const lever = (kit: Kit, [x, y, z]: Vec3, isOn: boolean) =>
  kit.box([0.026, 0.12, 0.03], SAFETY.stop, {
    at: [x + (isOn ? 0 : 0.035), y + 0.02 + (isOn ? 0.035 : 0), z + 0.085],
    turn: [0, 0, isOn ? 0 : -PI / 2],
  })
const lockAt = ([x, y, z]: Vec3): Vec3 => [x + 0.075, y - 0.06, z + 0.105]

const MOTOR = {
  switch: [-0.62, 1.52, -0.36] as Vec3,
  panel: [0.1, 1.52, -0.36] as Vec3,
  /** The middle of the drive belt */
  belt: [-0.55, 0.55, 0.36] as Vec3,
  high: 0.82,
}
const PUMP = { switch: [-0.62, 1.52, -0.36] as Vec3, middle: [0.12, 0.5, 0] as Vec3, line: 0.92 }
const HEAT = { switch: [0.94, 1.25, 0.16] as Vec3, width: 1.6, height: 1.45, deep: 0.6 }
const HEAT_SCREEN: Panel = { at: [0, HEAT.height + 0.27, 0.05], size: [0.9, 0.3] }

const motorBody = (kit: Kit, [x, y, z]: Vec3) => {
  kit.cylinder(0.13, 0.34, COLOR.steel, { at: [x, y, z], turn: FACING }, 20)
  for (let i = 0; i < 8; i++) {
    const angle = (i * PI) / 4 + 0.2
    kit.box([0.016, 0.03, 0.3], COLOR.steel, {
      at: [x + Math.sin(angle) * 0.135, y + Math.cos(angle) * 0.135, z],
      turn: [0, 0, -angle],
    })
  }
  return kit.box([0.12, 0.08, 0.12], COLOR.iron, { at: [x, y + 0.16, z] })
}
const lamps = (x: number): Bay['lamp'] => [x, 2.3, -1]
const bench = (kit: Kit) => {
  table(kit, [-1.3, 0, -2.05], [1.6, 0.9, 0.8], COLOR.oak, COLOR.iron)
  kit.box([1.4, 0.03, 0.6], COLOR.steel, { at: [-1.3, 0.3, -2.05], finish: 'metal' })
  for (const [i, color] of [COLOR.teal, COLOR.coral].entries())
    kit.box([0.45, 0.22, 0.4], color, { at: [-1.6 + i * 0.6, 0.43, -2.05] })
}
const bayOf = (wall: number, equipment: string, machine: Kit, places: number): Bay => ({
  wall,
  build: bench,
  fixed: { [equipment]: placed(machine, [0.7, 0, -2.05]) },
  slots: { [equipment]: Array.from({ length: places }, () => ({ at: [0, 0, 0] as Vec3 })) },
  ...tools(-1.3),
  shadows: [
    { at: [-1.3, 0, -2.05], size: [1.9, 1] },
    { at: [0.7, 0, -2.05], size: [2, 0.9] },
  ],
  lamp: lamps(0.5),
  view: { eye: [0.35, 1.65, 2.2], target: [0.15, 1.1, -1.9] },
})

function motorBay(): Bay {
  const kit = new Kit()
  switchBox(kit, MOTOR.switch)
  const { high, belt } = MOTOR
  // The frame of the conveyor with its rollers
  for (const z of [-0.24, 0.24]) kit.box([1.75, 0.09, 0.03], COLOR.denim, { at: [0.1, high - 0.05, z] })
  for (const x of [-0.65, 0.85])
    for (const z of [-0.24, 0.24])
      kit.box([0.05, high - 0.09, 0.05], COLOR.denim, { at: [x, (high - 0.09) / 2, z] })
  for (let i = 0; i < 5; i++)
    kit.cylinder(0.035, 0.46, COLOR.steel, {
      at: [-0.7 + i * 0.4, high - 0.05, 0],
      turn: FACING,
      finish: 'metal',
    })
  kit.box([0.5, 0.05, 0.42], COLOR.iron, { at: [belt[0], 0.17, 0.02] })
  motorBody(kit, [belt[0], belt[1] - BELT.reach / 2, 0.06])
  // The case of the panel. What is inside is behind its door.
  const [x, y, z] = MOTOR.panel
  kit
    .box([0.56, 0.66, 0.02], COLOR.concrete, { at: [x, y, z - 0.05] })
    .box([0.5, 0.6, 0.006], COLOR.paper, { at: [x, y, z - 0.038] })
  for (const s of [-1, 1]) {
    kit.box([0.02, 0.66, 0.2], COLOR.concrete, { at: [x + s * 0.28, y, z + 0.04] })
    kit.box([0.58, 0.02, 0.2], COLOR.concrete, { at: [x, y + s * 0.33, z + 0.04] })
  }
  return bayOf(COLOR.slate, 'conveyor-motor', kit, 8)
}
function pumpBay(): Bay {
  const kit = new Kit()
  switchBox(kit, PUMP.switch)
  const [x, y] = PUMP.middle
  kit.box([1, 0.08, 0.5], COLOR.iron, { at: [-0.1, 0.2, 0] })
  for (const dx of [-0.45, 0.25]) kit.box([0.12, 0.17, 0.44], COLOR.concrete, { at: [dx, 0.085, 0] })
  // Motor, lying with its shaft to the right
  kit
    .cylinder(0.16, 0.42, COLOR.steel, { at: [-0.38, y, 0], turn: LYING }, 20)
    .box([0.3, 0.12, 0.26], COLOR.iron, { at: [-0.38, 0.3, 0] })
    .box([0.14, 0.09, 0.14], COLOR.iron, { at: [-0.38, y + 0.18, 0] })
  // The pipe up to the building, along the wall
  kit
    .cylinder(0.045, 0.75, COLOR.teal, { at: [x, y + 0.6, 0] })
    // The check valve
    .cylinder(0.075, 0.13, COLOR.denim, { at: [x, y + 0.38, 0] })
    .box([0.02, 0.07, 0.01], COLOR.paper, { at: [x, y + 0.375, 0.075] })
    .box([0.045, 0.02, 0.01], COLOR.paper, { at: [x, y + 0.415, 0.075] })
    .ball(0.05, COLOR.teal, { at: [x, y + 0.97, 0] })
    .cylinder(0.045, 0.7, COLOR.teal, { at: [x + 0.35, y + 0.97, 0], turn: LYING })
    .ring(0.055, 0.015, COLOR.iron, { at: [x + 0.7, y + 0.97, 0], turn: [0, PI / 2, 0] })
  // The tank and the pipe from it
  kit
    .cylinder(0.24, 0.85, COLOR.cream, { at: [0.95, 0.55, -0.05] }, 24)
    .cylinder(0.25, 0.03, COLOR.iron, { at: [0.95, 0.98, -0.05] }, 24)
    .cylinder(0.25, 0.12, COLOR.iron, { at: [0.95, 0.07, -0.05] }, 24)
    .cylinder(0.045, 0.42, COLOR.teal, { at: [0.52, y, 0], turn: LYING })
  return bayOf(COLOR.mint, 'water-pump', kit, 6)
}
function heatPumpBay(): Bay {
  const kit = new Kit()
  switchBox(kit, HEAT.switch)
  const { width, height, deep } = HEAT
  kit
    .box([width, 0.08, deep], COLOR.iron, { at: [0, 0.04, 0] })
    .box([width, height, 0.02], COLOR.paper, { at: [0, height / 2 + 0.08, -deep / 2 + 0.01] })
    .box([width, 0.02, deep], COLOR.cream, { at: [0, height + 0.08, 0] })
    .box([0.02, height, deep], COLOR.cream, { at: [-width / 2, height / 2 + 0.08, 0] })
    .box([0.02, height, deep], COLOR.cream, { at: [width / 2, height / 2 + 0.08, 0] })
    // The wall between the two coils, with the machine room below
    .box([0.02, 0.85, deep - 0.06], COLOR.cream, { at: [0, 1.08, -0.02] })
    .box([HEAT_SCREEN.size[0] + 0.05, HEAT_SCREEN.size[1] + 0.05, 0.03], COLOR.slate, {
      at: [0, HEAT_SCREEN.at[1], 0.02],
    })
    // The compressor
    .cylinder(0.12, 0.3, COLOR.rubber, { at: [-0.1, 0.27, 0.05] }, 20)
    .ball(0.12, COLOR.rubber, { at: [-0.1, 0.42, 0.05] })
    // The narrow valve
    .box([0.06, 0.06, 0.06], COLOR.brass, { at: [0, 0.57, 0.16], finish: 'metal' })
  // The fins of both coils
  for (const side of [-1, 1])
    for (let i = 0; i < 16; i++)
      kit.box([0.012, 0.62, 0.1], COLOR.steel, {
        at: [side * 0.42 - 0.26 + i * 0.035, 1.12, -0.12],
        finish: 'metal',
      })
  return bayOf(COLOR.sky, 'heat-pump', kit, 6)
}
export const SERVICE_BAYS: Record<string, () => Bay> = {
  'motor-bay': motorBay,
  'pump-bay': pumpBay,
  'heat-pump-bay': heatPumpBay,
}

/** Where the light of a running machine sits */
export const SERVICE_INDICATORS: Record<string, Vec3> = {
  'conveyor-motor': [MOTOR.panel[0] - 0.2, MOTOR.panel[1] + 0.27, MOTOR.panel[2] + 0.16],
  'water-pump': [PUMP.switch[0], PUMP.switch[1] + 0.24, PUMP.switch[2]],
  'heat-pump': [HEAT.switch[0], HEAT.switch[1] + 0.23, HEAT.switch[2]],
}

// --- What changes ---

const dial = (kit: Kit, [x, y, z]: Vec3, share: number) => {
  const angle = 2.2 - 4.4 * Math.min(1, Math.max(0, share))
  return kit
    .cylinder(0.055, 0.025, COLOR.iron, { at: [x, y, z], turn: FACING })
    .cylinder(0.047, 0.004, COLOR.paper, { at: [x, y, z + 0.014], turn: FACING })
    .box([0.006, 0.036, 0.003], SAFETY.stop, {
      at: [x - Math.sin(angle) * 0.016, y + Math.cos(angle) * 0.016, z + 0.018],
      turn: [0, 0, angle],
    })
}
/** A round handle on a valve. Its spokes turn when it closes. */
const wheel = (kit: Kit, [x, y, z]: Vec3, open: number) => {
  kit
    .box([0.12, 0.12, 0.11], COLOR.brass, { at: [x, y, z], finish: 'metal' })
    .cylinder(0.01, 0.1, COLOR.steel, { at: [x, y, z + 0.09], turn: FACING, finish: 'metal' })
    .ring(0.06, 0.01, SAFETY.stop, { at: [x, y, z + 0.14] })
  kit.box([0.12, 0.012, 0.01], SAFETY.stop, { at: [x, y, z + 0.14], turn: [0, 0, (open * PI) / 2] })
  return kit
}

/** What the three machines have in common: the switch, the lock and the places of new parts */
function common({ object, read, slots, parts }: Look, box: Vec3, places: Record<string, Vec3>) {
  const handle = remade(object)
  const has = (equipment: string) => parts().some((part) => part.equipment === equipment)
  const seen = () => {
    const isOff = read('disconnect') === 'off'
    handle(String(isOff), (kit) => lever(kit, box, !isOff))
    let nth = 0
    for (const { equipment = '', slot } of parts()) {
      const [x, y, z] = equipment === 'personal-lock' ? lockAt(box) : (places[equipment] ?? [0, 0, 0])
      slots[slot]?.position.set(x, y - (equipment === 'personal-lock' ? 0.05 * nth : 0), z)
      if (equipment === 'personal-lock') nth++
    }
  }
  return { has, seen, isOpen: () => read('cover') === 'open' }
}
/** A fault that the lab gave. A new part of this kind hides the old one. */
const faulty = ({ read }: Look, fault: string) => Number(read(fault) ?? 0) > 0

export const SERVICE_VIEWS: Partial<Record<EquipmentId, View>> = {
  'conveyor-motor'(look): Draw {
    const { object, read } = look
    const [px, py, pz] = MOTOR.panel
    const [bx, by, bz] = MOTOR.belt
    const { has, seen, isOpen } = common(look, MOTOR.switch, {
      'drive-belt': MOTOR.belt,
      'motor-bearing': [bx, by - BELT.reach / 2, bz - 0.06],
      'motor-fuse': [px - 0.09, py + 0.2, pz],
      contactor: [px - 0.05, py, pz],
    })
    const [inside, cover, wheels, boxes] = [remade(object), remade(object), remade(object), remade(object)]
    const turning = [0, 1].map((i) => {
      const part = loose(
        new Kit()
          .cylinder(BELT.radius - 0.006, 0.03, COLOR.iron, { turn: FACING }, 20)
          .box([0.09, 0.012, 0.004], COLOR.brass, { at: [0, 0, 0.017] })
          .build(),
      )
      part.position.set(bx, by + (i - 0.5) * BELT.reach, bz)
      object.add(part)
      return part
    })
    let moved = 0
    return ({ delta, still }) => {
      seen()
      const [open, isRunning] = [isOpen(), read('on') === true]
      const slack = read('tension') === 'slack' ? 0.03 : 0
      const hold = String(read('hold'))
      const isTripped = read('relay') === 'tripped'
      const flags = [
        open,
        slack,
        hold,
        isTripped,
        ...['drive-belt', 'motor-bearing', 'motor-fuse', 'contactor'].map(has),
      ]
      inside(flags.join(), (kit) => {
        if (!has('drive-belt'))
          vBelt(kit, open && faulty(look, 'worn-belt') ? COLOR.walnut : COLOR.rubber, MOTOR.belt, slack)
        if (!open) return
        if (!has('motor-bearing'))
          bearingAt(
            kit,
            [bx, by - BELT.reach / 2, bz - 0.06],
            faulty(look, 'bad-bearing') ? COLOR.terracotta : COLOR.steel,
          )
        for (let i = 0; i < 3; i++)
          if (i !== 1 || !has('motor-fuse'))
            fuseAt(
              kit,
              [px - 0.15 + i * 0.06, py + 0.2, pz],
              i === 1 && faulty(look, 'blown-fuse') ? COLOR.rubber : COLOR.paper,
            )
        if (!has('contactor'))
          contactorAt(kit, [px - 0.05, py, pz], faulty(look, 'worn-contact') ? COLOR.rubber : COLOR.brass)
        // The overload relay with its dial, and a yellow flag when it has tripped
        kit
          .box([0.11, 0.08, 0.05], COLOR.iron, { at: [px - 0.05, py - 0.14, pz] })
          .cylinder(0.016, 0.008, COLOR.paper, { at: [px - 0.075, py - 0.14, pz + 0.028], turn: FACING })
          .box([0.016, 0.016, 0.02], isTripped ? SAFETY.caution : COLOR.concrete, {
            at: [px - 0.02, py - 0.14, pz + 0.03],
          })
        // The two wires of the holding contact, to the buttons on the door side
        const y = { 'across-start': py + 0.08, 'across-stop': py - 0.06, loose: py - 0.24 }[hold] ?? py
        for (const dy of [0, 0.03])
          kit.tube(
            [
              [px + 0.03, py - 0.04 + dy, pz + 0.03],
              [px + 0.1, (py + y) / 2 + dy, pz + 0.05],
              [px + (hold === 'loose' ? 0.12 : 0.18), y + dy, pz + 0.03],
            ],
            0.005,
            COLOR.coral,
          )
        for (const [dy, color] of [
          [0.1, COLOR.leaf],
          [-0.04, SAFETY.stop],
        ] as const)
          kit.box([0.05, 0.06, 0.03], color, { at: [px + 0.2, py + dy, pz] })
      })
      cover(`${open}`, (kit) => {
        // Closed, the door and the belt guard are in place. Open, the door is swung aside and the guard hangs low.
        if (open)
          kit
            .box([0.02, 0.64, 0.54], COLOR.concrete, { at: [px + 0.3, py, pz + 0.41] })
            .box([0.22, 0.6, 0.02], SAFETY.caution, { at: [bx + 0.42, 0.31, 0.42], turn: [-0.15, 0, 0] })
        else {
          kit
            .box([0.56, 0.64, 0.02], COLOR.concrete, { at: [px, py, pz + 0.15] })
            .box([0.03, 0.09, 0.02], COLOR.iron, { at: [px - 0.23, py, pz + 0.165] })
            .box([0.02, 0.6, 0.12], SAFETY.caution, { at: [bx - 0.12, by, bz] })
            .box([0.02, 0.6, 0.12], SAFETY.caution, { at: [bx + 0.12, by, bz] })
          // Bars that no hand fits through, but that let the belt be seen
          for (let i = 0; i < 9; i++)
            kit.box([0.24, 0.018, 0.012], SAFETY.caution, { at: [bx, by - 0.29 + i * 0.0725, bz + 0.055] })
          for (const [dy, color] of [
            [0.12, COLOR.leaf],
            [-0.02, SAFETY.stop],
          ] as const)
            kit.cylinder(0.034, 0.03, color, { at: [px + 0.08, py + dy, pz + 0.17], turn: FACING })
          kit.cylinder(0.018, 0.02, isTripped ? SAFETY.caution : COLOR.iron, {
            at: [px - 0.08, py + 0.12, pz + 0.165],
            turn: FACING,
          })
        }
      })
      wheels('built', (kit) =>
        kit
          .box([1.72, 0.012, 0.42], COLOR.rubber, { at: [0.1, MOTOR.high, 0] })
          .cylinder(0.018, 0.14, COLOR.steel, {
            at: [bx, by - BELT.reach / 2, bz - 0.08],
            turn: FACING,
            finish: 'metal',
          })
          .cylinder(0.018, 0.14, COLOR.steel, {
            at: [bx, by + BELT.reach / 2, bz - 0.08],
            turn: FACING,
            finish: 'metal',
          }),
      )
      const load = boxes('built', (kit) => {
        for (let i = 0; i < 3; i++)
          kit.box([0.2, 0.16, 0.24], i === 1 ? COLOR.pine : COLOR.oak, {
            at: [i * 0.55, MOTOR.high + 0.09, 0],
          })
      })
      const turn = isRunning && !still ? delta * 5 : 0
      for (const part of turning) part.rotation.z -= turn
      if (isRunning && !still) moved += delta * 0.002 * Number(read('belt-speed') ?? 0)
      load.position.x = -0.58 + (moved % 0.3)
    }
  },
  'water-pump'(look): Draw {
    const { object, read } = look
    const [x, y] = PUMP.middle
    const strainer: Vec3 = [0.4, y - 0.02, 0.1]
    const { has, seen, isOpen } = common(look, PUMP.switch, {
      'pump-seal': [x - 0.02, y, 0.1],
      'pump-strainer': [strainer[0], strainer[1], strainer[2] + 0.02],
    })
    const [body, valves, dials, water] = [remade(object), remade(object), remade(object), remade(object)]
    const coupling = loose(
      new Kit()
        .cylinder(0.018, 0.2, COLOR.steel, { turn: LYING, finish: 'metal' })
        .cylinder(0.045, 0.06, COLOR.coral, { turn: LYING })
        .box([0.062, 0.02, 0.1], COLOR.paper)
        .build(),
    )
    coupling.position.set(-0.08, y, 0)
    object.add(coupling)
    return ({ delta, still }) => {
      seen()
      const open = isOpen()
      body([open, has('pump-seal'), has('pump-strainer')].join(), (kit) => {
        // The casing is a wide ring around the wheel. Its lid is off when it is open.
        kit
          .cylinder(0.19, 0.12, COLOR.denim, { at: [x, y, -0.03], turn: FACING }, 28)
          .box([0.12, 0.2, 0.12], COLOR.denim, { at: [x + 0.12, y + 0.14, -0.03] })
          .box([0.16, 0.18, 0.16], COLOR.denim, { at: [0.4, y, 0] })
          .box([0.16, 0.14, 0.2], COLOR.iron, { at: [x, 0.3, 0] })
        if (open) {
          kit.cylinder(0.16, 0.01, COLOR.concrete, { at: [x, y, 0.032], turn: FACING }, 28)
          for (let i = 0; i < 6; i++) {
            const angle = (i * PI) / 3
            kit.box([0.1, 0.016, 0.03], COLOR.brass, {
              at: [x + Math.cos(angle) * 0.09, y + Math.sin(angle) * 0.09, 0.05],
              turn: [0, 0, angle + 0.5],
              finish: 'metal',
            })
          }
          if (!has('pump-seal')) {
            const color = faulty(look, 'worn-seal') ? COLOR.terracotta : COLOR.brass
            kit.ring(0.04, 0.012, COLOR.iron, { at: [x - 0.02, y, 0.08] })
            kit.ring(0.034, 0.007, color, { at: [x - 0.02, y, 0.1] })
          }
          if (!has('pump-strainer')) {
            strainerAt(kit, strainer)
            if (faulty(look, 'clogged'))
              for (let i = 0; i < 7; i++)
                kit.ball(0.024, i % 2 ? COLOR.leaf : COLOR.walnut, {
                  at: [
                    strainer[0] + ((i % 3) - 1) * 0.022,
                    strainer[1] - 0.04 + i * 0.012,
                    strainer[2] + 0.025,
                  ],
                })
          }
          kit.cylinder(
            0.19,
            0.03,
            COLOR.denim,
            { at: [x - 0.02, 0.2, 0.36], turn: [PI / 2 - 0.25, 0, 0] },
            28,
          )
        } else {
          kit
            .cylinder(0.2, 0.04, COLOR.denim, { at: [x, y, 0.05], turn: FACING }, 28)
            .cylinder(0.06, 0.05, COLOR.teal, { at: [x, y, 0.08], turn: FACING })
            .box([0.14, 0.16, 0.03], COLOR.teal, { at: [0.4, y, 0.09] })
          for (let i = 0; i < 6; i++) {
            const angle = (i * PI) / 3
            kit.cylinder(
              0.012,
              0.02,
              COLOR.steel,
              {
                at: [x + Math.cos(angle) * 0.17, y + Math.sin(angle) * 0.17, 0.078],
                turn: FACING,
                finish: 'metal',
              },
              6,
            )
          }
        }
      })
      const [suction, discharge] = [
        read('suction-valve') === 'open' ? 1 : 0,
        Number(read('discharge-valve')),
      ]
      const isDraining = read('drain') === 'open'
      valves([suction, discharge, isDraining].join(), (kit) => {
        wheel(kit, [0.6, y, 0], suction)
        wheel(kit, [x, y + 0.6, 0], discharge / 100)
        kit
          .cylinder(0.018, 0.1, COLOR.brass, { at: [x - 0.12, y - 0.2, 0.02], finish: 'metal' })
          .box([isDraining ? 0.015 : 0.08, isDraining ? 0.08 : 0.015, 0.015], SAFETY.stop, {
            at: [x - 0.12, y - 0.2, 0.05],
          })
      })
      const [before, behind] = [Number(read('suction-pressure')), Number(read('discharge-pressure'))]
      dials([before, behind].join(), (kit) => {
        dial(kit, [0.44, y + 0.2, 0.05], (before + 15) / 30)
        dial(kit, [x + 0.16, y + 0.32, 0.05], behind / 60)
      })
      const leak = Number(read('leak')) > 0
      const isWet = faulty(look, 'worn-seal') && !has('pump-seal')
      const isRunningOut = isDraining && (suction || discharge)
      water([leak, isWet, isRunningOut].join(), (kit) => {
        if (leak) {
          for (const drop of [0.07, 0.13, 0.2])
            kit.ball(0.013, WATER, { at: [-0.03, y - drop, 0.1], finish: 'glow' })
        }
        if (isWet) kit.cylinder(0.13, 0.006, WATER, { at: [-0.03, 0.245, 0.13] }, 20)
        if (isRunningOut) {
          kit.cylinder(0.014, 0.24, WATER, { at: [x - 0.12, y - 0.36, 0.02], finish: 'glow' })
          kit.cylinder(0.22, 0.006, WATER, { at: [x - 0.12, 0.006, 0.35] }, 24)
        }
      })
      if (read('on') === true && !still) coupling.rotation.x += delta * 5
    }
  },
  'heat-pump'(look): Draw {
    const { object, read } = look
    const { width, height, deep } = HEAT
    const capacitor: Vec3 = [0.3, 0.42, 0.14]
    const filter: Vec3 = [-0.42, 1.12, -0.24]
    const { has, seen, isOpen } = common(look, HEAT.switch, {
      'run-capacitor': capacitor,
      'air-filter': filter,
    })
    const [pipes, inside, door] = [remade(object), remade(object), remade(object)]
    const fans = [-1, 1].map((side) => {
      const kit = new Kit().cylinder(0.04, 0.04, COLOR.iron, { turn: FACING })
      for (let i = 0; i < 4; i++) {
        const angle = (i * PI) / 2
        kit.box([0.17, 0.07, 0.008], COLOR.concrete, {
          at: [Math.cos(angle) * 0.11, Math.sin(angle) * 0.11, 0],
          turn: [0.3, 0, angle],
        })
      }
      const fan = loose(kit.build())
      fan.position.set(side * 0.42, 1.12, side < 0 ? 0.16 : 0.1)
      object.add(fan)
      return fan
    })
    const lines = () => {
      const isOn = read('on') === true
      return [
        `${read('mode') === 'cool' ? 'cooling' : 'heating'}, ${read('outdoor')} °F outdoors`,
        isOn ? `${read('heat-moved')} thousand Btu/h` : 'off',
        isOn ? `${read('power')} kW, COP ${read('cop')}` : '–',
      ]
    }
    const write = panel(object, HEAT_SCREEN, lines)
    let written = ''
    return ({ delta, still }) => {
      seen()
      const [open, isRunning, isCooling] = [isOpen(), read('on') === true, read('mode') === 'cool']
      pipes([isRunning, isCooling].join(), (kit) => {
        // Hot gas goes to the coil that gives heat off. The other coil and the way back are cold.
        const [left, right] = !isRunning
          ? [COLOR.copper, COLOR.copper]
          : isCooling
            ? [COLD, HOT]
            : [HOT, COLD]
        for (const [side, color] of [
          [-1, left],
          [1, right],
        ] as const) {
          const points: Vec3[] = []
          for (let i = 0; i < 6; i++) {
            const row = 0.86 + i * 0.1
            const ends: Vec3[] = [
              [side * 0.42 - 0.27, row, -0.04],
              [side * 0.42 + 0.27, row, -0.04],
            ]
            points.push(...(i % 2 ? ends.reverse() : ends))
          }
          kit.tube(points, 0.014, color)
          kit.tube(
            [
              [side * 0.42 - 0.27, 0.86, -0.04],
              [side * 0.3, 0.7, 0.1],
              [side * 0.05, 0.57, 0.16],
            ],
            0.012,
            color,
          )
          kit.tube(
            [
              [side * 0.42 - 0.27, 1.36, -0.04],
              [side * 0.1 - 0.1, 0.72, 0],
              [-0.1 + side * 0.05, 0.62, 0.05],
            ],
            0.012,
            color,
          )
        }
        // The reversing valve: a brass tube whose slide sits at one end or the other
        kit
          .cylinder(0.03, 0.2, COLOR.brass, { at: [-0.1, 0.6, 0.05], turn: LYING, finish: 'metal' })
          .box([0.05, 0.02, 0.02], COLOR.iron, { at: [-0.1 + (isCooling ? -0.05 : 0.05), 0.635, 0.05] })
          .cylinder(0.012, 0.12, isRunning ? HOT : COLOR.copper, { at: [-0.1, 0.53, 0.05] })
      })
      inside([open, has('run-capacitor'), has('air-filter')].join(), (kit) => {
        if (!open) return
        if (!has('run-capacitor')) can(kit, capacitor, faulty(look, 'weak-capacitor') ? 0.02 : 0)
        // The one from the bench stands behind it, as it is drawn small.
        kit.box(
          [0.58, 0.66, 0.02],
          faulty(look, 'dirty-filter') && !has('air-filter') ? 0x7d766b : COLOR.paper,
          {
            at: [-0.42, 1.12, -0.2],
          },
        )
      })
      door(String(open), (kit) => {
        if (open) {
          kit.box([0.02, height, 0.5], COLOR.cream, {
            at: [-width / 2 - 0.01, height / 2 + 0.08, deep / 2 + 0.24],
          })
          return
        }
        // A window in a frame, so that the learner sees it run
        kit.box([width, height, 0.012], COLOR.daylight, {
          at: [0, height / 2 + 0.08, deep / 2],
          finish: 'glass',
        })
        for (const y of [0.13, height + 0.03])
          kit.box([width, 0.1, 0.024], COLOR.cream, { at: [0, y, deep / 2] })
        for (const side of [-1, 1])
          kit.box([0.08, height, 0.024], COLOR.cream, {
            at: [side * (width / 2 - 0.04), height / 2 + 0.08, deep / 2],
          })
        kit.box([0.02, 0.16, 0.04], COLOR.iron, { at: [width / 2 - 0.04, 0.8, deep / 2 + 0.02] })
        for (const [px, color] of [
          [-0.6, COLD],
          [-0.5, HOT],
        ] as const)
          kit.cylinder(0.02, 0.04, color, { at: [px, 0.13, deep / 2 + 0.02], turn: FACING })
      })
      const key = lines().join()
      if (key !== written) {
        written = key
        write()
      }
      for (const [i, fan] of fans.entries()) {
        const isSlow = i === 1 && faulty(look, 'weak-capacitor') && !has('run-capacitor')
        if (isRunning && !still) fan.rotation.z += delta * (isSlow ? 1 : 5)
      }
    }
  },
}
