import {
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  InstancedMesh,
  Matrix4,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  BoxGeometry,
  type BufferGeometry,
  type Color,
  type Material,
} from 'three'
import type { Finishes, Surface } from '../finish'
import type { Built } from '../view'
import { CRANK, pose, ROD } from './petrol-engine.data'

// The petrol engine, built from its measurements. The crankshaft lies along z and is the origin. The cut takes
// away the front half, where z is above 0. Lengths are in meters: it stands about 37 centimeters high.

const { PI, cos, sin } = Math
const BORE = 0.04
const BARREL = [0.082, 0.2] as const
const VALVE_X = 0.024
const CAM_Y = 0.318
const BACK = -0.068
const COLORS = {
  cast: 0xb9bec2,
  steel: 0xc9ced2,
  dark: 0x4c5358,
  crank: 0x55724f,
  piston: 0xd8d2c4,
  brass: 0xd6a03a,
  white: 0xf3efe6,
  rubber: 0x2a2c30,
  paint: 0x3f6fa0,
  oil: 0xc98a1e,
  fresh: 0x9cc8e8,
  burning: 0xf08a3a,
  burnt: 0x8c8c8a,
  section: 0xe0694f,
}

export function buildPetrolEngine(finishes: Finishes): Built {
  const round = finishes.detail === 'full' ? 64 : 20
  const parts: Record<string, Group> = {}
  const part = (id: string) => (parts[id] ??= new Group())
  const add = (
    id: string,
    geometry: BufferGeometry,
    surface: Surface,
    color: number,
    place?: (mesh: Mesh) => void,
  ) => {
    const mesh = new Mesh(geometry, finishes.make(surface, color))
    mesh.castShadow = mesh.receiveShadow = true
    place?.(mesh)
    part(id).add(mesh)
    return mesh
  }
  const lathe = (outline: readonly (readonly [number, number])[]) =>
    new LatheGeometry(
      outline.map(([radius, y]) => new Vector2(radius, y)),
      round,
    )
  const alongZ = (mesh: Mesh) => mesh.rotateX(PI / 2)
  const alongX = (mesh: Mesh) => mesh.rotateZ(PI / 2)

  // --- Shell ---
  // The cylinder, with its fins, as one closed solid, so its cut face is filled.
  const wall: [number, number][] = [[BORE + 0.001, BARREL[0]]]
  const fins = 7
  const pitch = (BARREL[1] - BARREL[0] - 0.012) / fins
  wall.push([0.054, BARREL[0]])
  for (let i = 0; i < fins; i++) {
    const y = BARREL[0] + 0.01 + i * pitch
    wall.push([0.054, y], [0.086, y + 0.001], [0.086, y + 0.006], [0.054, y + 0.007])
  }
  wall.push([0.054, BARREL[1]], [BORE + 0.001, BARREL[1]], [BORE + 0.001, BARREL[0]])
  add('barrel', lathe(wall), 'cast', COLORS.cast)

  add(
    'head',
    lathe([
      [BORE + 0.001, 0.2],
      [0.066, 0.2],
      [0.07, 0.206],
      [0.07, 0.262],
      [0.064, 0.27],
      [0, 0.27],
      [0, 0.236],
      [0.026, 0.232],
      [BORE + 0.001, 0.2],
    ]),
    'cast',
    COLORS.cast,
  )
  // Two fins across the head
  for (const y of [0.222, 0.246])
    add('head', new CylinderGeometry(0.082, 0.082, 0.005, round), 'cast', COLORS.cast, (mesh) =>
      mesh.position.set(0, y, 0),
    )

  // The cover over the cams and springs
  add(
    'cover',
    lathe([
      [0.058, 0.27],
      [0.064, 0.27],
      [0.064, 0.33],
      [0.05, 0.346],
      [0.009, 0.346],
      [0.009, 0.34],
      [0.047, 0.34],
      [0.058, 0.327],
      [0.058, 0.27],
    ]),
    'paint',
    COLORS.paint,
  )

  // A can around the crank, lying along z, with a neck up to the cylinder.
  add(
    'crankcase',
    lathe([
      [0, -0.056],
      [0.08, -0.056],
      [0.088, -0.048],
      [0.088, 0.048],
      [0.08, 0.056],
      [0, 0.056],
      [0, 0.048],
      [0.078, 0.048],
      [0.078, -0.048],
      [0, -0.048],
    ]),
    'cast',
    COLORS.cast,
    alongZ,
  )
  add(
    'crankcase',
    lathe([
      [BORE + 0.004, 0.07],
      [0.062, 0.07],
      [0.062, BARREL[0]],
      [BORE + 0.004, BARREL[0]],
      [BORE + 0.004, 0.07],
    ]),
    'cast',
    COLORS.cast,
  )
  // Feet
  for (const x of [-0.07, 0.07])
    add('crankcase', new BoxGeometry(0.05, 0.014, 0.1), 'cast', COLORS.cast, (mesh) =>
      mesh.position.set(x, -0.088, 0),
    )

  // --- Turns the wheel ---
  const piston = part('piston')
  add(
    'piston',
    lathe([
      [0, 0.03],
      [BORE - 0.003, 0.03],
      [BORE - 0.0006, 0.027],
      [BORE - 0.0006, -0.03],
      [BORE - 0.004, -0.03],
      [BORE - 0.004, 0.018],
      [0, 0.018],
    ]),
    'machined',
    COLORS.piston,
  )
  for (const y of [0.019, 0.011, 0.003])
    add('piston', new TorusGeometry(BORE - 0.0006, 0.0013, 8, round), 'dark-steel', COLORS.dark, (mesh) => {
      mesh.rotateX(PI / 2)
      mesh.position.y = y
    })
  add('piston', new CylinderGeometry(0.006, 0.006, 0.07, 20), 'machined', COLORS.steel, alongZ)

  const rod = part('rod')
  const ring = (radius: number, hole: number) => {
    const shape = new Shape().absarc(0, 0, radius, 0, 2 * PI)
    shape.holes.push(new Shape().absarc(0, 0, hole, 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, {
      depth: 0.012,
      bevelEnabled: false,
      curveSegments: round / 2,
    }).translate(0, 0, -0.006)
  }
  add('rod', ring(0.019, 0.0105), 'machined', COLORS.steel)
  add('rod', ring(0.012, 0.0062), 'machined', COLORS.steel, (mesh) => (mesh.position.y = ROD))
  add('rod', new BoxGeometry(0.013, ROD - 0.028, 0.007), 'machined', COLORS.steel, (mesh) =>
    mesh.position.set(0, ROD / 2 + 0.003, 0),
  )

  const crankshaft = part('crankshaft')
  add('crankshaft', new CylinderGeometry(0.011, 0.011, 0.13, 24), 'machined', COLORS.steel, (mesh) => {
    alongZ(mesh)
    mesh.position.z = -0.085
  })
  // The arm with its counterweight, behind the rod
  const web = new Shape()
  web.absarc(0, CRANK, 0.018, -0.3, PI + 0.3)
  web.absarc(0, 0, 0.064, PI + 0.8, 2 * PI - 0.8)
  add(
    'crankshaft',
    new ExtrudeGeometry(web, { depth: 0.014, bevelEnabled: false, curveSegments: round / 2 }),
    'paint',
    COLORS.crank,
    (mesh) => (mesh.position.z = -0.024),
  )
  add('crankshaft', new CylinderGeometry(0.0102, 0.0102, 0.032, 24), 'machined', COLORS.steel, (mesh) => {
    alongZ(mesh)
    mesh.position.set(0, CRANK, 0)
  })
  add('crankshaft', new CylinderGeometry(0.009, 0.009, 0.008, 20), 'dark-steel', COLORS.dark, (mesh) => {
    alongZ(mesh)
    mesh.position.z = BACK
  })

  const flywheel = part('flywheel')
  add(
    'flywheel',
    lathe([
      [0.011, -0.012],
      [0.03, -0.012],
      [0.034, -0.006],
      [0.078, -0.006],
      [0.082, -0.016],
      [0.1, -0.016],
      [0.1, 0.016],
      [0.082, 0.016],
      [0.078, 0.006],
      [0.034, 0.006],
      [0.03, 0.012],
      [0.011, 0.012],
    ]),
    'paint',
    COLORS.crank,
    (mesh) => {
      alongZ(mesh)
      mesh.position.z = -0.118
    },
  )
  // A mark on the rim, so the turning can be seen
  add('flywheel', new BoxGeometry(0.012, 0.012, 0.034), 'ceramic', COLORS.white, (mesh) =>
    mesh.position.set(0, 0.094, -0.118),
  )

  // --- Opens the valves ---
  const valves: Record<string, Group> = {}
  for (const [id, x] of [
    ['inlet-valve', -VALVE_X],
    ['exhaust-valve', VALVE_X],
  ] as const) {
    const moving = new Group()
    moving.position.set(x, 0.231, 0)
    part(id).add(moving)
    valves[id] = moving
    const stem = new Mesh(
      lathe([
        [0, 0],
        [0.013, 0],
        [0.013, 0.002],
        [0.004, 0.008],
        [0.003, 0.012],
        [0.003, 0.072],
        [0.006, 0.072],
        [0.006, 0.075],
        [0, 0.075],
      ]),
      finishes.make('machined', COLORS.steel),
    )
    stem.castShadow = true
    moving.add(stem)
    // The spring stays on the head. It is drawn as a stack of coils.
    for (let i = 0; i < 6; i++)
      add(id, new TorusGeometry(0.0075, 0.0011, 6, 20), 'dark-steel', COLORS.dark, (mesh) => {
        mesh.rotateX(PI / 2)
        mesh.position.set(x, 0.273 + i * 0.005, 0)
      })
  }

  const camShafts: Mesh[] = []
  const lobe = new Shape()
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * 2 * PI
    // The tip points down at angle 0, and its height is the lift of the valve.
    const tip = Math.abs(a > PI ? a - 2 * PI : a) < PI / 4 ? cos(2 * (a > PI ? a - 2 * PI : a)) : 0
    const r = 0.008 + 0.008 * tip
    const [x, y] = [r * sin(a), -r * cos(a)]
    if (i) lobe.lineTo(x, y)
    else lobe.moveTo(x, y)
  }
  for (const x of [-VALVE_X, VALVE_X]) {
    const shaft = add(
      'cams',
      new CylinderGeometry(0.0045, 0.0045, 0.105, 16).rotateX(PI / 2).translate(0, 0, -0.035),
      'machined',
      COLORS.steel,
      (mesh) => mesh.position.set(x, CAM_Y, 0),
    )
    const bump = new Mesh(
      new ExtrudeGeometry(lobe, { depth: 0.012, bevelEnabled: false }).translate(0, 0, -0.006),
      finishes.make('brass', COLORS.brass),
    )
    const wheel = new Mesh(
      new CylinderGeometry(0.018, 0.018, 0.006, 24).rotateX(PI / 2).translate(0, 0, BACK),
      finishes.make('dark-steel', COLORS.dark),
    )
    const mark = new Mesh(
      new CylinderGeometry(0.003, 0.003, 0.008, 10).rotateX(PI / 2).translate(0, 0.012, BACK),
      finishes.make('ceramic', COLORS.white),
    )
    shaft.add(bump, wheel, mark)
    camShafts.push(shaft)
  }

  // The chain runs round the small wheel on the crank and both wheels on the cams.
  const loop = new CatmullRomCurve3(
    [
      [-0.009, -0.002],
      [-0.03, 0.1],
      [-VALVE_X - 0.018, CAM_Y - 0.004],
      [-VALVE_X - 0.006, CAM_Y + 0.017],
      [0, CAM_Y + 0.012],
      [VALVE_X + 0.006, CAM_Y + 0.017],
      [VALVE_X + 0.018, CAM_Y - 0.004],
      [0.03, 0.1],
      [0.009, -0.002],
      [0, -0.009],
    ].map(([x, y]) => new Vector3(x, y, BACK)),
    true,
    'catmullrom',
    0.35,
  )
  add('chain', new TubeGeometry(loop, 160, 0.0016, 6, true), 'dark-steel', COLORS.dark)
  // All links are one draw call.
  const linkCount = finishes.detail === 'full' ? 56 : 24
  const links = new InstancedMesh(
    new SphereGeometry(0.0027, 8, 6),
    finishes.make('machined', COLORS.steel),
    linkCount,
  )
  links.frustumCulled = false
  part('chain').add(links)
  const linkAt = new Matrix4()
  const length = loop.getLength()

  // --- Spark, fuel and gas ---
  add(
    'spark-plug',
    lathe([
      [0, 0.232],
      [0.0025, 0.232],
      [0.0035, 0.24],
      [0.0048, 0.27],
      [0.0075, 0.272],
      [0.0075, 0.282],
      [0.005, 0.284],
      [0.0042, 0.34],
      [0.003, 0.345],
      [0.003, 0.356],
      [0, 0.356],
    ]),
    'ceramic',
    COLORS.white,
  )
  add('spark-plug', new CylinderGeometry(0.0078, 0.0078, 0.01, 6), 'machined', COLORS.steel, (mesh) =>
    mesh.position.set(0, 0.277, 0),
  )
  const spark = add('spark-plug', new SphereGeometry(0.005, 12, 8), 'gas', COLORS.burning, (mesh) =>
    mesh.position.set(0, 0.229, 0),
  )

  add('carburettor', new CylinderGeometry(0.013, 0.013, 0.05, 24), 'cast', COLORS.cast, (mesh) => {
    alongX(mesh)
    mesh.position.set(-0.09, 0.236, 0)
  })
  add('carburettor', new BoxGeometry(0.04, 0.05, 0.04), 'cast', COLORS.cast, (mesh) =>
    mesh.position.set(-0.13, 0.232, 0),
  )
  add('carburettor', new CylinderGeometry(0.016, 0.014, 0.03, 20), 'brass', COLORS.brass, (mesh) =>
    mesh.position.set(-0.13, 0.195, 0),
  )
  add('carburettor', new CylinderGeometry(0.032, 0.032, 0.04, 28), 'paint', COLORS.paint, (mesh) => {
    alongX(mesh)
    mesh.position.set(-0.17, 0.236, 0)
  })
  add(
    'exhaust-pipe',
    new TubeGeometry(
      new CatmullRomCurve3(
        [
          [0.062, 0.236, 0],
          [0.1, 0.236, 0],
          [0.135, 0.21, 0],
          [0.145, 0.12, 0],
          [0.145, -0.02, 0],
        ].map(([x, y, z]) => new Vector3(x, y, z)),
      ),
      40,
      0.012,
      finishes.detail === 'full' ? 20 : 10,
    ),
    'dark-steel',
    0x7a6a5c,
  )

  // The gas fills the space between the piston and the head. Its height is set in `pose`.
  const gas = add(
    'mixture',
    new CylinderGeometry(BORE - 0.002, BORE - 0.002, 1, round).translate(0, 0.5, 0),
    'gas',
    COLORS.fresh,
  )
  gas.castShadow = gas.receiveShadow = false
  const gasColor = gas.material as Material & { color: Color; emissive: Color; emissiveIntensity: number }

  const pool = new Shape()
  pool.absarc(0, 0, 0.077, PI + 0.72, 2 * PI - 0.72)
  add(
    'oil',
    new ExtrudeGeometry(pool, { depth: 0.094, bevelEnabled: false, curveSegments: round / 2 }).translate(
      0,
      0,
      -0.047,
    ),
    'oil',
    COLORS.oil,
  )

  const point = new Vector3()
  const set = (phase: number) => {
    const now = pose(phase)
    crankshaft.rotation.z = -now.crank
    flywheel.rotation.z = -now.crank
    // The crank pin, turned with the shaft
    const [px, py] = [CRANK * sin(now.crank), CRANK * cos(now.crank)]
    rod.position.set(px, py, 0)
    rod.rotation.z = now.lean
    piston.position.set(0, now.pin, 0)
    valves['inlet-valve']!.position.y = 0.231 - now.inlet
    valves['exhaust-valve']!.position.y = 0.231 - now.exhaust
    // The tip of the inlet cam points down halfway through the first stroke.
    camShafts[0]!.rotation.z = PI / 4 - now.cam
    camShafts[1]!.rotation.z = (7 * PI) / 4 - now.cam
    // The chain turns both wheels the way the crank turns. It moves as far as the rim of the crank's small wheel.
    const along = ((now.crank * 0.009) / length) % 1
    for (let index = 0; index < linkCount; index++) {
      loop.getPointAt((((index / linkCount + along) % 1) + 1) % 1, point)
      links.setMatrixAt(index, linkAt.makeTranslation(point.x, point.y, point.z))
    }
    links.instanceMatrix.needsUpdate = true
    const crown = now.pin + 0.03
    gas.position.y = crown
    gas.scale.y = Math.max(0.001, 0.2 - crown)
    const color = [COLORS.fresh, COLORS.burning, COLORS.burnt][now.gas]!
    gasColor.color.setHex(color)
    gasColor.emissive.setHex(color)
    gasColor.emissiveIntensity = 0.25 + 0.75 * now.glow
    spark.visible = now.glow > 0
    spark.scale.setScalar(0.6 + now.glow)
  }
  set(0)

  return {
    parts,
    cutToo: ['oil'],
    cut: { axis: 'z', at: 0, keeps: -1 },
    section: COLORS.section,
    pose: set,
  }
}
