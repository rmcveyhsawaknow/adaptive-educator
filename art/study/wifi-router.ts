// A home router that stands upright, in its real size. Its board faces +z, and the cut takes away the front of the case.
// The way of the packets is in wifi-router-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  CABLE_END,
  lookupAt,
  MANY,
  packetAt,
  PLACE,
  TO_RADIO,
  TO_SWITCH,
  waveAt,
} from './wifi-router-motion.ts'

const { PI, floor, sin } = Math

const COLORS = {
  case: 0xc6cdd3,
  foot: 0x3a3f45,
  board: 0x1f6b4a,
  trace: 0xc9a24a,
  chip: 0x23272b,
  mark: 0xb9c0c6,
  pin: 0xb8bdc2,
  sink: 0x9aa1a6,
  jack: 0xaeb4ba,
  hole: 0x15181b,
  plug: 0xcfd8df,
  internet: 0x2f6fc4,
  wired: 0xd8a52a,
  antenna: 0x2b2f33,
  copper: 0xc67a3a,
  small: 0xb98a5a,
  tin: 0x8d949a,
  led: 0x6fdc7a,
  packetWired: 0xf08a24,
  packetAir: 0x8a4fd0,
  wave: 0x8a4fd0,
  look: 0xffdf7a,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, unshaded = false) => {
    const made: Body = { part, name, pieces: [], unshaded }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease?: number) =>
      void made.pieces.push({ geometry, surface, color, crease })
  }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    new BoxGeometry(w, h, d).translate(x, y, z)
  const outline = (x: number, low: number, high: number, r: number) => {
    const shape = new Shape()
    shape.moveTo(-x + r, low)
    shape.absarc(x - r, low + r, r, -PI / 2, 0)
    shape.absarc(x - r, high - r, r, 0, PI / 2)
    shape.absarc(-x + r, high - r, r, PI / 2, PI)
    shape.absarc(-x + r, low + r, r, PI, 1.5 * PI)
    return shape
  }
  const extruded = (shape: Shape, depth: number, z: number) =>
    new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: by(5, 10, 18) }).translate(
      0,
      0,
      z,
    )
  const slot = (x: number, y: number, w: number, h: number) => {
    const hole = new Path()
    hole.moveTo(x - w / 2, y - h / 2)
    hole.lineTo(x - w / 2, y + h / 2)
    hole.lineTo(x + w / 2, y + h / 2)
    hole.lineTo(x + w / 2, y - h / 2)
    hole.closePath()
    return hole
  }

  // --- Case: a ring, a back and a front with slots for the warm air ---
  const [WIDE, LOW, HIGH, WALL] = [0.108, -0.072, 0.072, 0.0024]
  const [BACK, FRONT] = [-0.02, 0.02]
  const FACE = -0.0116 // the front side of the board
  const PORTS = [-0.05, PLACE.laptop[1], -0.006]
  const LIGHTS = [-0.03, -0.015, 0, 0.015]
  const shell = body('case', 'case')
  // The ring is open at the sides, where the sockets are. Pieces of wall fill the space around them
  const arch = (from: number) => {
    const [r, inner] = [0.012, 0.01]
    const [x, y] = [WIDE - WALL - inner, HIGH - WALL - inner]
    const shape = new Shape()
    shape.moveTo(WIDE, from)
    shape.absarc(WIDE - r, HIGH - r, r, 0, PI / 2)
    shape.absarc(-WIDE + r, HIGH - r, r, PI / 2, PI)
    shape.lineTo(-WIDE, from)
    shape.lineTo(-WIDE + WALL, from)
    shape.absarc(-x, y, inner, PI, PI / 2, true)
    shape.absarc(x, y, inner, PI / 2, 0, true)
    shape.lineTo(WIDE - WALL, from)
    shape.closePath()
    return extruded(shape, FRONT - BACK, BACK)
  }
  const [SIDE_TOP, SIDE_LOW] = [0.012, -0.0598]
  shell(arch(SIDE_TOP), 'plastic', COLORS.case)
  shell(arch(-SIDE_LOW).rotateZ(PI), 'plastic', COLORS.case)
  const [NEAR, FAR] = [FACE + 0.0002, FACE + 0.0139]
  const wall = (side: number, low: number, high: number, back: number, front: number) =>
    shell(
      box(WALL, high - low, front - back, side * (WIDE - WALL / 2), (low + high) / 2, (back + front) / 2),
      'plastic',
      COLORS.case,
    )
  const SOCKET = 0.0155 / 2
  const sides: [number, [number, number][]][] = [
    [
      -1,
      [
        [-0.05, 0.0053],
        [PLACE.internet[1], SOCKET],
      ],
    ],
    [1, PORTS.map((y) => [y, SOCKET])],
  ]
  for (const [side, sockets] of sides) {
    wall(side, SIDE_LOW, SIDE_TOP, BACK, NEAR)
    wall(side, SIDE_LOW, SIDE_TOP, FAR, FRONT)
    let low = SIDE_LOW
    for (const [y, half] of sockets) {
      wall(side, low, y - half, NEAR, FAR)
      low = y + half
    }
    wall(side, low, SIDE_TOP, NEAR, FAR)
  }
  shell(extruded(outline(WIDE, LOW, HIGH, 0.012), WALL, BACK - WALL), 'plastic', COLORS.case)
  const front = outline(WIDE, LOW, HIGH, 0.012)
  for (let row = 0; row < 7; row++)
    for (const x of [-0.055, 0, 0.055]) front.holes.push(slot(x, 0.052 - row * 0.009, 0.042, 0.003))
  for (const x of LIGHTS) front.holes.push(slot(x, -0.058, 0.004, 0.004))
  shell(extruded(front, WALL, FRONT), 'plastic', COLORS.case)

  const foot = body('foot', 'foot')
  foot(box(0.17, 0.008, 0.07, 0, LOW - 0.0085, 0), 'rubber', COLORS.foot)
  for (const x of [-0.06, 0.06]) foot(box(0.02, 0.005, 0.03, x, LOW - 0.0023, 0), 'rubber', COLORS.foot)

  // --- Board, with its lines and many tiny parts ---
  const board = body('board', 'board')
  board(box(0.206, 0.134, 0.0016, 0, 0, FACE - 0.0008), 'plastic', COLORS.board)
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    // First across, then up or down, as on a real board
    if (x1 !== x2)
      board(box(Math.abs(x2 - x1), 0.0008, 0.0003, (x1 + x2) / 2, y1, FACE + 0.0001), 'brass', COLORS.trace)
    if (y1 !== y2)
      board(box(0.0008, Math.abs(y2 - y1), 0.0003, x2, (y1 + y2) / 2, FACE + 0.0001), 'brass', COLORS.trace)
  }
  // A wide one brings the power from its socket to the coils
  board(box(0.036, 0.004, 0.0003, -0.074, -0.05, FACE + 0.0001), 'brass', COLORS.trace)
  const lanes = by(2, 4, 6)
  for (let i = 0; i < lanes; i++) {
    const step = (i - (lanes - 1) / 2) * (0.011 / lanes)
    const [px, py] = PLACE.processor
    line(PLACE.internet[0], PLACE.internet[1] + step, px - 0.002, PLACE.internet[1] + step)
    line(px, py + 0.012 + step, PLACE.memory[0], py + 0.012 + step)
    line(px, TO_SWITCH + step * 0.6, PLACE.switch[0] + step, PLACE.switch[1])
    line(px + step, py - 0.01, px + step, -0.044)
    line(px, TO_RADIO[1] + step * 0.4, TO_RADIO[0] + step, 0.046)
    line(-0.056, 0.046 + step * 0.5, PLACE.radio[0], 0.046 + step * 0.5)
    const beside = PLACE.switch[0] + 0.012 + step * 0.6
    for (const y of PORTS) {
      line(beside, PLACE.switch[1], beside, y)
      line(
        y === PLACE.laptop[1] ? PLACE.switch[0] : beside,
        y + step * 0.6,
        PLACE.laptop[0],
        y + step * 0.6,
      )
    }
  }
  const free = (x: number, y: number) =>
    ![
      [-0.012, -0.002, 0.024, 0.034],
      [0.034, 0.008, 0.013, 0.012],
      [0.046, -0.03, 0.014, 0.014],
      [-0.012, -0.046, 0.011, 0.008],
      [0.036, 0.046, 0.013, 0.013],
      [-0.056, 0.046, 0.013, 0.013],
      [0.09, -0.028, 0.017, 0.036],
      [-0.09, -0.032, 0.017, 0.036],
      [-0.055, -0.05, 0.026, 0.017],
      [-0.0075, -0.058, 0.03, 0.006],
    ].some(([cx, cy, w, h]) => Math.abs(x - cx!) < w! && Math.abs(y - cy!) < h!)
  const tiny = by(24, 130, 320)
  for (let i = 0; i < tiny; i++) {
    const share = (n: number) => n - floor(n)
    const x = (share(sin(i * 12.9898) * 43758.5453) - 0.5) * 0.19
    const y = (share(sin(i * 78.233 + 1) * 12543.123) - 0.5) * 0.12
    if (!free(x, y)) continue
    const flat = i % 2 === 0
    const [w, h] = flat ? [0.002, 0.001] : [0.001, 0.002]
    board(box(w, h, 0.0008, x, y, FACE + 0.0004), 'ceramic', i % 3 ? COLORS.small : COLORS.chip)
    if (tier !== 'low')
      for (const s of [-1, 1])
        board(
          flat
            ? box(0.0005, 0.0011, 0.0009, x + s * 0.0011, y, FACE + 0.0004)
            : box(0.0011, 0.0005, 0.0009, x, y + s * 0.0011, FACE + 0.0004),
          'machined',
          COLORS.pin,
        )
  }

  /** A black chip with metal legs on its four sides. */
  const chip = (
    part: string,
    [x, y]: readonly [number, number],
    w: number,
    h: number,
    high = 0.0018,
    add = body(part, part),
  ) => {
    add(box(w, h, high, x, y, FACE + 0.0003 + high / 2), 'plastic', COLORS.chip)
    add(
      new CylinderGeometry(0.0006, 0.0006, 0.0002, by(6, 12, 18))
        .rotateX(PI / 2)
        .translate(x - w / 2 + 0.0016, y + h / 2 - 0.0016, FACE + 0.0003 + high),
      'plastic',
      COLORS.mark,
    )
    if (tier === 'low') return
    const legs = (size: number) => floor(size / by(1, 0.0014, 0.0009))
    for (const s of [-1, 1]) {
      for (let i = 0; i < legs(w); i++)
        add(
          box(
            0.0005,
            0.0014,
            0.0004,
            x - w / 2 + ((i + 0.5) * w) / legs(w),
            y + s * (h / 2 + 0.0005),
            FACE + 0.0003,
          ),
          'machined',
          COLORS.pin,
        )
      for (let i = 0; i < legs(h); i++)
        add(
          box(
            0.0014,
            0.0005,
            0.0004,
            x + s * (w / 2 + 0.0005),
            y - h / 2 + ((i + 0.5) * h) / legs(h),
            FACE + 0.0003,
          ),
          'machined',
          COLORS.pin,
        )
    }
  }
  chip('processor', PLACE.processor, 0.027, 0.027, 0.0022)
  chip('memory', PLACE.memory, 0.013, 0.011)
  chip('storage', [-0.012, -0.046], 0.01, 0.0055)
  chip('switch-chip', PLACE.switch, 0.015, 0.015)
  const radios = body('radio', 'radio')
  for (const at of [PLACE.radio, [-0.056, 0.046]] as const) chip('radio', at, 0.012, 0.012, 0.0018, radios)

  // --- The heat sink covers only the top part of the processor here, so that the chip can be seen ---
  const sink = body('heat-sink', 'heat-sink')
  const [SX, SY] = [PLACE.processor[0], 0.0055]
  sink(box(0.036, 0.01, 0.0018, SX, SY, FACE + 0.0036), 'machined', COLORS.sink)
  const fins = by(6, 11, 15)
  for (let i = 0; i < fins; i++)
    sink(
      box(0.0011, 0.01, 0.0095, SX - 0.0172 + (i / (fins - 1)) * 0.0344, SY, FACE + 0.0092),
      'machined',
      COLORS.sink,
    )

  // --- Sockets, plugs and cables. The packets run along the middle of the cables ---
  const WAY = FACE + 0.0077
  const jack = (add: ReturnType<typeof body>, side: number, y: number) => {
    const [deep, high, thick] = [0.021, 0.0155, 0.0135]
    const x = side * (WIDE + 0.0012 - deep / 2)
    const z = FACE + thick / 2 + 0.0002
    add(box(deep, high, 0.001, x, y, z - thick / 2 + 0.0005), 'machined', COLORS.jack)
    add(box(deep, high, 0.001, x, y, z + thick / 2 - 0.0005), 'machined', COLORS.jack)
    for (const s of [-1, 1])
      add(box(deep, 0.001, thick, x, y + (s * (high - 0.001)) / 2, z), 'machined', COLORS.jack)
    add(
      box(0.004, high - 0.002, thick - 0.002, x - side * (deep / 2 - 0.002), y, z),
      'plastic',
      COLORS.hole,
    )
    const wires = by(4, 8, 8)
    for (let i = 0; i < wires; i++)
      add(
        box(0.009, 0.0005, 0.0005, x - side * 0.003, y - 0.0042 + (i * 0.0084) / (wires - 1), z - 0.0035),
        'brass',
        COLORS.trace,
      )
  }
  jack(body('internet-port', 'internet-port'), -1, PLACE.internet[1])
  const ports = body('cable-port', 'cable-ports')
  for (const y of PORTS) jack(ports, 1, y)
  const cable = (part: string, side: number, y: number, color: number) => {
    const add = body(part, part)
    add(box(0.018, 0.0105, 0.0075, side * (WIDE - 0.0055), y, WAY), 'plastic', COLORS.plug)
    add(box(0.013, 0.0085, 0.0085, side * (WIDE + 0.0085), y, WAY), 'rubber', color)
    const path = new CatmullRomCurve3(
      [
        [WIDE + 0.013, y],
        [CABLE_END - 0.03, y],
        [CABLE_END, y - 0.004],
        [CABLE_END + 0.018, y - 0.022],
        [CABLE_END + 0.02, LOW - 0.012],
      ].map(([x, h]) => new Vector3(side * x!, h!, WAY)),
    )
    add(new TubeGeometry(path, by(10, 28, 48), 0.0029, by(6, 12, 18)), 'rubber', color)
  }
  cable('internet-cable', -1, PLACE.internet[1], COLORS.internet)
  cable('laptop-cable', 1, PLACE.laptop[1], COLORS.wired)

  // --- Power: a round socket, a coil and capacitors ---
  const power = body('power', 'power')
  const POWER_Z = FACE + 0.0062
  power(box(0.013, 0.01, 0.011, -WIDE + 0.0068, -0.05, POWER_Z), 'plastic', COLORS.chip)
  power(
    new CylinderGeometry(0.0032, 0.0032, 0.0008, by(10, 20, 32))
      .rotateZ(PI / 2)
      .translate(-WIDE - 0.0002, -0.05, POWER_Z),
    'machined',
    COLORS.pin,
  )
  const mains = body('power-cable', 'power-cable')
  mains(
    new CylinderGeometry(0.0046, 0.0046, 0.02, by(10, 20, 32))
      .rotateZ(PI / 2)
      .translate(-WIDE - 0.0108, -0.05, POWER_Z),
    'rubber',
    COLORS.antenna,
  )
  mains(
    new TubeGeometry(
      new CatmullRomCurve3(
        [
          [WIDE + 0.02, -0.05],
          [WIDE + 0.034, -0.052],
          [WIDE + 0.044, -0.063],
          [WIDE + 0.047, LOW - 0.012],
        ].map(([x, y]) => new Vector3(-x!, y!, POWER_Z)),
      ),
      by(8, 20, 32),
      0.0019,
      by(5, 10, 14),
    ),
    'rubber',
    COLORS.antenna,
  )
  for (const x of [-0.066, -0.052]) {
    power(box(0.009, 0.009, 0.0045, x, -0.043, FACE + 0.0024), 'dark-steel', COLORS.tin)
    power(
      new TorusGeometry(0.0028, 0.0008, by(5, 8, 12), by(12, 24, 36)).translate(x, -0.043, FACE + 0.0048),
      'brass',
      COLORS.copper,
      50,
    )
  }
  for (const x of [-0.073, -0.063, -0.053, -0.043]) {
    power(
      new CylinderGeometry(0.0034, 0.0034, 0.0085, by(10, 20, 32))
        .rotateX(PI / 2)
        .translate(x, -0.0585, FACE + 0.0045),
      'machined',
      COLORS.tin,
    )
    power(
      new CylinderGeometry(0.0035, 0.0035, 0.0012, by(10, 20, 32))
        .rotateX(PI / 2)
        .translate(x, -0.0585, FACE + 0.0008),
      'plastic',
      COLORS.chip,
    )
  }

  // --- Small lights at the front ---
  const lights = body('lights', 'lights', true)
  for (const x of LIGHTS) {
    lights(box(0.0034, 0.0034, 0.0022, x, -0.058, FACE + 0.0012), 'spark', COLORS.led)
    lights(box(0.003, 0.003, 0.0012, x, -0.058, FRONT + WALL - 0.0006), 'spark', COLORS.led)
  }

  // --- Antennas on top, and the wires from the radio chips to them ---
  const TOPS = [-0.086, -0.036, PLACE.antenna[0], 0.086]
  const antennas = body('antenna', 'antennas')
  const wires = body('antenna-wire', 'antenna-wires')
  for (const x of TOPS) {
    antennas(
      new CylinderGeometry(0.0062, 0.0062, 0.013, by(12, 24, 40)).translate(x, HIGH + 0.0065, -0.004),
      'plastic',
      COLORS.antenna,
    )
    const blade = outline(0.0066, 0, 0.115, 0.005)
    antennas(
      new ExtrudeGeometry(blade, {
        depth: 0.004,
        bevelEnabled: tier !== 'low',
        bevelSize: 0.001,
        bevelThickness: 0.001,
        bevelSegments: by(1, 2, 3),
        curveSegments: by(4, 8, 12),
      }).translate(x, HIGH + 0.012, -0.006),
      'plastic',
      COLORS.antenna,
    )
    const from = x < 0 ? -0.056 : PLACE.radio[0]
    const side = x === from ? 0 : Math.sign(x - from) * 0.004
    wires(
      new TubeGeometry(
        new CatmullRomCurve3(
          [
            [from + side, 0.0525, FACE + 0.001],
            [from + side, 0.0565, FACE + 0.005],
            [(from + x) / 2, 0.061, FACE + 0.006],
            [x, 0.064, -0.004],
            [x, HIGH + 0.004, -0.004],
          ].map(([a, b, d]) => new Vector3(a, b, d)),
          false,
          'centripetal',
        ),
        by(10, 26, 44),
        0.0009,
        by(5, 8, 12),
      ),
      'brass',
      COLORS.copper,
    )
  }

  // --- What moves: packets, a sign at the processor, and waves ---
  for (let i = 0; i < MANY; i++) {
    body('packets', `laptop-${i}`)(new BoxGeometry(0.0098, 0.0098, 0.0098), 'paint', COLORS.packetWired)
    body('packets', `phone-${i}`)(
      new SphereGeometry(0.006, by(10, 18, 28), by(7, 12, 20)),
      'paint',
      COLORS.packetAir,
    )
  }
  body('look-up', 'look-up', true)(new BoxGeometry(0.018, 0.0024, 0.0014), 'spark', COLORS.look)
  const RINGS = 3
  for (let i = 0; i < RINGS; i++) {
    const wave = body('waves', `wave-${i}`, true)
    for (const s of [0, PI])
      wave(
        new TorusGeometry(1, 0.032, by(5, 8, 12), by(12, 28, 44), PI * 0.55).rotateZ(s - PI * 0.275),
        'paint',
        COLORS.wave,
      )
  }

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    for (const kind of ['laptop', 'phone'] as const)
      for (let i = 0; i < MANY; i++) {
        const { x, y, seen } = packetAt(kind, phase, i)
        made[`${kind}-${i}`] = {
          position: new Vector3(x, y, WAY),
          scale: seen > 0.03 ? new Vector3(seen, seen, seen) : none,
        }
      }
    const look = lookupAt(phase)
    const share = 0.5 + 0.5 * sin(phase * 2 * PI * 30)
    made['look-up'] = {
      position: new Vector3(PLACE.processor[0] + 0.024 + 0.008 * share, PLACE.memory[1], FACE + 0.003),
      scale: look > 0.03 ? new Vector3(look, look, look) : none,
    }
    for (let i = 0; i < RINGS; i++) {
      const { spread, seen } = waveAt(phase, i, RINGS)
      const size = 0.012 + 0.03 * spread
      made[`wave-${i}`] = {
        position: new Vector3(PLACE.antenna[0], HIGH + 0.075, -0.004),
        scale: seen > 0.03 ? new Vector3(size, size, 0.05 * seen + 0.002) : none,
      }
    }
    return made
  }
  return { bodies, pose, frames: by(72, 120, 160) }
}
