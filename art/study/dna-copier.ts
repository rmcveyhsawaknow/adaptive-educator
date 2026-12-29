// A thermal cycler with three tubes, and next to it a gel box with its power supply. The cut takes away the front of the
// cycler, through the row of tubes, and the front wall of the gel box. What moves is in dna-copier-motion.ts.
import { BoxGeometry, Path, Shape, SphereGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { between, HIDDEN, smoothPath, turned, workshop, type Point } from './parts.ts'
import {
  acrossAt,
  apartAt,
  copiedAt,
  DNA,
  GEL,
  heatAt,
  IN_LANE,
  isCopying,
  isRunning,
  LANES,
  PIECES,
  piecesAt,
  pipetteAt,
  ranAt,
  RUNS,
  TUBE,
} from './dna-copier-motion.ts'

const { PI } = Math
const COLORS = {
  case: 0xdfe3e2,
  lid: 0x3f6f8f,
  plate: 0x8c949a,
  foot: 0x33383c,
  block: 0xbcc4c9,
  pump: 0xf0ece0,
  fin: 0x9aa4ab,
  fan: 0x2b3136,
  tube: 0xdcebf2,
  liquid: 0x9fd3e6,
  old: 0x2f5fb3,
  fresh: 0xe08a1e,
  enzyme: 0x4f9a55,
  screen: 0x10181c,
  curve: 0xff8a5c,
  dot: 0xffe27a,
  tank: 0xcfe6ee,
  buffer: 0x9fcfe2,
  gel: 0xf0dfa8,
  tray: 0xb9c6cc,
  band: 0xff7a1a,
  wire: 0xb8bdc1,
  black: 0x1d2226,
  red: 0xc2342c,
  supply: 0x55616a,
  tip: 0xf1f4f5,
  dye: 0x4a3fa8,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, block, tube, extruded } = workshop(tier)
  const box = (from: Point, to: Point, round = 0.001) =>
    block(to[0] - from[0], to[1] - from[1], to[2] - from[2], round).translate(
      (from[0] + to[0]) / 2,
      (from[1] + to[1]) / 2,
      (from[2] + to[2]) / 2,
    )
  const rect = (into: Shape | Path, x: number, y: number, w: number, h: number) => {
    into.moveTo(x - w / 2, y - h / 2)
    into.lineTo(x + w / 2, y - h / 2)
    into.lineTo(x + w / 2, y + h / 2)
    into.lineTo(x - w / 2, y + h / 2)
    into.closePath()
    return into
  }
  /** Four walls around a room, from one height to another. x and z are the middle, w and d the outside. */
  const walls = (x: number, z: number, w: number, d: number, low: number, high: number, thick: number) => {
    const shape = rect(new Shape(), 0, 0, w, d) as Shape
    shape.holes.push(rect(new Path(), 0, 0, w - 2 * thick, d - 2 * thick))
    return extruded(shape, high - low)
      .rotateX(-PI / 2)
      .translate(x, (low + high) / 2, z)
  }

  // --- The cycler: case, lid, block, heat pumps, fins and fan
  const [CX, CZ, WIDE, DEEP] = [TUBE.x, -0.02, 0.18, 0.124]
  const shell = body('case')
  shell(walls(CX, CZ, WIDE, DEEP, 0.008, 0.0935, 0.003), 'paint', COLORS.case)
  shell(walls(CX, CZ, WIDE, DEEP, 0.0935, 0.0965, 0.0135), 'paint', COLORS.case)
  const base = rect(new Shape(), 0, 0, WIDE - 0.0062, DEEP - 0.0062) as Shape
  const vent = new Path()
  vent.absarc(0, 0, 0.037, 0, 2 * PI, true)
  base.holes.push(vent)
  shell(
    extruded(base, 0.003)
      .rotateX(-PI / 2)
      .translate(CX, 0.0096, CZ),
    'paint',
    COLORS.case,
  )
  for (const x of [CX - 0.078, CX + 0.078])
    for (const z of [CZ - 0.05, CZ + 0.05])
      shell(bar([x, 0, z], [x, 0.0082, z], 0.006), 'paint', COLORS.foot)

  // Slits for the air on both sides
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++)
      shell(
        new BoxGeometry(0.0004, 0.014, 0.004).translate(CX + side * 0.0901, 0.032, CZ - 0.04 + i * 0.016),
        'paint',
        COLORS.foot,
      )

  const lid = body('lid')
  lid(box([CX - 0.088, 0.106, CZ - 0.06], [CX + 0.088, 0.128, CZ + 0.06], 0.006), 'paint', COLORS.lid)
  body('lid', 'plate')(
    box([CX - 0.074, 0.1005, CZ - 0.046], [CX + 0.074, 0.1055, CZ + 0.046]),
    'machined',
    COLORS.plate,
  )
  for (const x of [CX - 0.06, CX + 0.06])
    body('lid', 'plate')(
      bar([x - 0.012, 0.1012, CZ - 0.0585], [x + 0.012, 0.1012, CZ - 0.0585], 0.005),
      'machined',
      COLORS.plate,
    )

  const [LOW, TOP] = [0.05, 0.095]
  const metal = body('block')
  const wells = [CX - 0.049, CX, CX + 0.049]
  // Below, the wells get narrow like the tubes. They are drawn in thin layers, each with a smaller hole.
  const layer = (radius: number, from: number, to: number) => {
    const plan = rect(new Shape(), 0, 0, 0.15, DEEP - 0.029) as Shape
    for (const x of wells) {
      const hole = new Path()
      hole.absarc(x - CX, CZ, radius, 0, 2 * PI, true)
      plan.holes.push(hole)
    }
    metal(
      extruded(plan, to - from, 0, by(6, 14, 24))
        .rotateX(-PI / 2)
        .translate(CX, (from + to) / 2, CZ),
      'plastic',
      COLORS.block,
    )
  }
  const widest = TUBE.inner + TUBE.wall + 0.0004
  layer(widest, 0.07, TOP - 0.0005)
  const layers = by(3, 6, 10)
  for (let i = 0; i < layers; i++) {
    const high = (i + 1) / layers
    layer(0.0064 + (widest - 0.0064) * high, 0.0538 + (i / layers) * 0.0162, 0.0538 + high * 0.0162)
  }
  metal(box([CX - 0.075, LOW, CZ - 0.0475], [CX + 0.075, 0.0538, CZ + 0.0475]), 'plastic', COLORS.block)

  const pumps = body('heat-pumps')
  for (const x of [CX - 0.037, CX + 0.037]) {
    for (const y of [0.0442, 0.0492])
      pumps(
        box([x - 0.034, y - 0.0007, CZ - 0.042], [x + 0.034, y + 0.0007, CZ + 0.042]),
        'plastic',
        COLORS.pump,
      )
    const legs = by(5, 8, 12)
    for (let i = 0; i < legs; i++)
      pumps(
        new BoxGeometry(0.003, 0.0038, 0.076).translate(x + ((i + 0.5) / legs - 0.5) * 0.064, 0.0467, CZ),
        'plastic',
        i % 2 ? COLORS.black : COLORS.block,
      )
  }
  const cooling = body('cooling')
  cooling(box([CX - 0.0872, 0.0395, CZ - 0.046], [CX + 0.0872, 0.0434, CZ + 0.046]), 'plastic', COLORS.fin)
  const fins = by(10, 16, 22)
  for (let i = 0; i < fins; i++)
    cooling(
      new BoxGeometry(0.0016, 0.0145, 0.09).translate(CX + ((i + 0.5) / fins - 0.5) * 0.15, 0.0326, CZ),
      'plastic',
      COLORS.fin,
    )
  cooling(walls(CX, CZ, 0.084, 0.084, 0.0112, 0.0254, 0.0035), 'plastic', COLORS.fan)
  for (const turn of [0, PI / 2])
    cooling(
      new BoxGeometry(0.078, 0.0014, 0.004).rotateY(turn).translate(CX, 0.0122, CZ),
      'plastic',
      COLORS.fan,
    )
  const fan = body('cooling', 'fan', true)
  fan(bar([0, -0.0035, 0], [0, 0.004, 0], 0.011), 'plastic', COLORS.fan)
  for (let i = 0; i < 7; i++)
    fan(
      new BoxGeometry(0.027, 0.0012, 0.014)
        .rotateX(0.45)
        .translate(0.0225, 0, 0)
        .rotateY((i * 2 * PI) / 7),
      'plastic',
      COLORS.plate,
    )

  // --- Tubes with liquid
  const [R, W] = [TUBE.inner, TUBE.wall]
  for (const x of wells) {
    body('tubes', 'tubes')(
      lathe([
        [0, 0.0538],
        [0.006, 0.0538],
        [R + W, 0.07],
        [R + W, TUBE.top - 0.0008],
        [R + W + 0.0022, TUBE.top - 0.0008],
        [R + W + 0.0022, 0.1002],
        [0, 0.1002],
        [0, 0.0987],
        [R, 0.0987],
        [R, 0.07],
        [0.0045, 0.0555],
        [0, 0.0555],
      ]).translate(x, 0, 0),
      'glass',
      COLORS.tube,
    )
    body('tubes', 'liquid')(
      lathe([
        [0, 0.0557],
        [0.0044, 0.0557],
        [R - 0.0002, 0.07],
        [R - 0.0002, 0.0935],
        [0, 0.0935],
      ]).translate(x, 0, 0),
      'glass',
      COLORS.liquid,
    )
  }

  // --- DNA in the tube in the middle. A strand is a rail with half of each rung.
  const RUNGS = 15
  const span = (DNA.high - DNA.low) / RUNGS
  /** `side` is where the rail is, -1 for left. The rungs point to the middle of the pair. */
  const strand = (
    add: ReturnType<typeof body>,
    at: number,
    side: number,
    from: number,
    to: number,
    color: number,
  ) => {
    const x = TUBE.x + at + side * DNA.half
    add(
      bar([x, DNA.low + from * span, 0], [x, DNA.low + to * span, 0], 0.0013, 0.0013, by(5, 8, 12)),
      'plastic',
      color,
    )
    for (let i = from; i < to; i++)
      add(
        new BoxGeometry(DNA.half, 0.0009, 0.0009).translate(
          x - (side * DNA.half) / 2,
          DNA.low + (i + 0.5) * span,
          0,
        ),
        'plastic',
        color,
      )
  }
  strand(body('old-strands', 'old-left', true), 0, -1, 0, RUNGS, COLORS.old)
  strand(body('old-strands', 'old-right', true), 0, 1, 0, RUNGS, COLORS.old)
  const each = RUNGS / PIECES
  for (let k = 0; k < PIECES; k++) {
    const add = body(k ? 'new-strands' : 'primers', `new-${k}`, true)
    // The two strands of DNA run in opposite ways, so one copy grows up and the other one down.
    const color = k ? COLORS.fresh : COLORS.red
    strand(add, -DNA.apart, 1, k * each, (k + 1) * each, color)
    strand(add, DNA.apart, -1, RUNGS - (k + 1) * each, RUNGS - k * each, color)
  }
  for (const name of ['enzyme-left', 'enzyme-right']) {
    const add = body('enzyme', name, true)
    const ball = (r: number, x: number, y: number, z: number) =>
      add(new SphereGeometry(r, by(8, 14, 20), by(6, 10, 14)).translate(x, y, z), 'plastic', COLORS.enzyme)
    ball(0.0036, 0, 0.0005, -0.0042)
    ball(0.0026, 0.0024, -0.0016, -0.0028)
    ball(0.0026, -0.0024, -0.0016, -0.0028)
  }

  // --- Screen on a post behind the lid
  const FACE = { x: CX, y: 0.166, z: -0.092, w: 0.104, h: 0.05 }
  const screen = body('screen')
  screen(bar([CX, 0.05, -0.0935], [CX, 0.146, -0.0935], 0.005), 'plastic', COLORS.plate)
  screen(bar([CX, 0.056, -0.0935], [CX, 0.056, -0.0815], 0.004), 'plastic', COLORS.plate)
  screen(
    block(FACE.w + 0.01, FACE.h + 0.01, 0.007, 0.002).translate(FACE.x, FACE.y, FACE.z - 0.0036),
    'plastic',
    COLORS.fan,
  )
  screen(
    new BoxGeometry(FACE.w, FACE.h, 0.0006).translate(FACE.x, FACE.y, FACE.z + 0.0001),
    'spark',
    COLORS.screen,
  )
  const spot = (across: number, heat: number): Point => [
    FACE.x + (across - 0.5) * (FACE.w - 0.016),
    FACE.y + ((heat - 77.5) / 35) * (FACE.h - 0.016),
    FACE.z + 0.0011,
  ]
  const fine = by(30, 60, 100)
  for (let i = 0; i < fine; i++) {
    const [a, b] = [i / fine, (i + 1) / fine]
    screen(
      bar(spot(a, heatAt(a * 0.4999)), spot(b, heatAt(b * 0.4999)), 0.0006, 0.0006, by(3, 5, 6)),
      'spark',
      COLORS.curve,
    )
  }
  body('screen', 'dot', true)(new SphereGeometry(0.0022, by(8, 12, 16), by(6, 8, 12)), 'spark', COLORS.dot)

  // --- Gel box: tank, buffer, tray, gel and wires
  const [GX, GZ, GW, GD] = [0.106, -0.034, 0.17, 0.082]
  const tank = body('tank')
  tank(walls(GX, GZ, GW, GD, 0.003, 0.05, 0.0025), 'glass', COLORS.tank)
  tank(box([GX - GW / 2, 0, GZ - GD / 2], [GX + GW / 2, 0.003, GZ + GD / 2]), 'glass', COLORS.tank)
  body('buffer')(
    box(
      [GX - GW / 2 + 0.0027, 0.0032, GZ - GD / 2 + 0.0027],
      [GX + GW / 2 - 0.0027, 0.038, GZ + GD / 2 - 0.0027],
      0.0004,
    ),
    'glass',
    COLORS.buffer,
  )
  const [gx0, gx1, gz0, gz1] = [GEL.from, GEL.to, -0.068, -0.008]
  const gel = body('gel')
  const slab = rect(new Shape(), (gx0 + gx1) / 2, 0, gx1 - gx0, gz1 - gz0) as Shape
  for (const z of LANES) slab.holes.push(rect(new Path(), GEL.well, -(z + 0.038), 0.003, 0.0105))
  gel(
    extruded(slab, 0.0075)
      .rotateX(-PI / 2)
      .translate(0, GEL.top - 0.00375, -0.038),
    'glass',
    COLORS.gel,
  )
  gel(box([gx0, 0.0205, gz0], [gx1, 0.0224, gz1], 0.0004), 'glass', COLORS.gel)
  gel(box([gx0 + 0.004, 0.003, gz0 + 0.002], [gx1 - 0.004, 0.0204, gz1 - 0.002]), 'glass', COLORS.tray)

  const poles = body('electrodes')
  const [backZ, WIRE] = [GZ - GD / 2, 0.012]
  for (const [x, color] of [
    [0.0325, COLORS.black],
    [0.1795, COLORS.red],
  ] as const) {
    poles(
      bar([x, WIRE, backZ + 0.0035], [x, WIRE, -0.008], 0.0007, 0.0007, by(4, 7, 10)),
      'machined',
      COLORS.wire,
    )
    poles(
      bar([x, WIRE, backZ + 0.0042], [x, 0.0535, backZ + 0.0042], 0.0009, 0.0009, by(4, 7, 10)),
      'machined',
      COLORS.wire,
    )
    poles(
      box([x - 0.006, 0.0502, backZ - 0.002], [x + 0.006, 0.0595, backZ + 0.009], 0.002),
      'plastic',
      color,
    )
    const socket = x < 0.1 ? 0.09 : 0.122
    const lead = smoothPath([
      [x, 0.056, backZ - 0.001],
      [x, 0.062, backZ - 0.012],
      [(x + socket) / 2, 0.073, backZ - 0.016],
      [socket, 0.08, backZ - 0.017],
      [socket, 0.0825, backZ - 0.021],
      [socket, 0.0825, backZ - 0.0275],
    ])
    poles(tube(lead, 0.0018, by(12, 30, 60)), 'plastic', color)
  }
  const supply = body('supply')
  supply(box([0.056, 0.004, -0.15], [0.156, 0.1, -0.1015], 0.003), 'paint', COLORS.supply)
  for (const x of [0.066, 0.146])
    for (const z of [-0.142, -0.11]) supply(bar([x, 0, z], [x, 0.005, z], 0.005), 'paint', COLORS.foot)
  supply(
    new BoxGeometry(0.032, 0.013, 0.0008).translate(0.106, 0.0915, -0.1014).translate(-0.028, 0, 0),
    'spark',
    COLORS.screen,
  )

  // --- Bands of DNA in the gel, and the pipette that fills the wells
  RUNS.forEach((_, r) => {
    const add = body('bands', `band-${r}`, true)
    LANES.forEach((z, lane) => {
      if (IN_LANE[lane]!.includes(r))
        add(
          new BoxGeometry(0.0028, 0.002, 0.0098).translate(GEL.well, GEL.top - 0.0008, z),
          'spark',
          COLORS.band,
        )
    })
  })
  const TIP = 0.0405
  const pipette = body('pipette', 'pipette', true)
  pipette(
    lathe([
      [0.0006, 0],
      [0.0012, 0],
      [0.0045, 0.034],
      [0.0045, 0.04],
      [0.0036, 0.04],
      [0.0036, 0.034],
      [0.0006, 0],
    ]),
    'glass',
    COLORS.tip,
  )
  pipette(bar([0, 0.036, 0], [0, 0.075, 0], 0.0036, 0.006), 'plastic', COLORS.lid)
  pipette(bar([0, 0.004, 0], [0, 0.016, 0], 0.0008, 0.0021), 'plastic', COLORS.dye)

  const one = new Vector3(1, 1, 1)
  const pose = (phase: number) => {
    const apart = apartAt(phase)
    // In the end, the copies are taken away, and the first pair is back for the next round.
    const size =
      phase < 0.9 ? 1 : phase < 0.965 ? 1 - between(phase, 0.93, 0.96) : between(phase, 0.97, 0.995)
    const scaled = (x: number, s: number): Pose => ({
      position: new Vector3((1 - s) * TUBE.x + x, (1 - s) * DNA.low, 0),
      scale: one.clone().multiplyScalar(Math.max(s, 1e-5)),
    })
    const poses: Record<string, Pose> = {
      'old-left': scaled(-apart, size),
      'old-right': scaled(apart, size),
      fan: { position: new Vector3(CX, 0.0175, CZ), rotation: turned('y', 2 * PI * 6 * phase) },
      dot: {
        position: new Vector3(...spot(acrossAt(phase), heatAt(phase))),
        scale: phase < 0.95 ? one : HIDDEN.scale!,
      },
    }
    const there = phase < 0.965 ? piecesAt(phase) : 0
    for (let k = 0; k < PIECES; k++) poses[`new-${k}`] = k < there ? scaled(0, size) : HIDDEN
    const rise = copiedAt(phase) * (DNA.high - DNA.low)
    const show = isCopying(phase) ? one : HIDDEN.scale!
    poses['enzyme-left'] = { position: new Vector3(TUBE.x - DNA.apart, DNA.low + rise, 0), scale: show }
    poses['enzyme-right'] = { position: new Vector3(TUBE.x + DNA.apart, DNA.high - rise, 0), scale: show }
    RUNS.forEach(({ far }, r) => {
      poses[`band-${r}`] = isRunning(phase)
        ? { position: new Vector3(ranAt(phase) * far, 0, 0), scale: one }
        : HIDDEN
    })
    const { lane, down } = pipetteAt(phase)
    poses.pipette = {
      position: new Vector3(GEL.well, TIP - 0.0125 + 0.03 * (1 - down), lane),
      scale: phase > 0.505 && phase < 0.635 ? one : HIDDEN.scale!,
    }
    return poses
  }
  return { bodies, pose, frames: by(120, 180, 240) }
}
