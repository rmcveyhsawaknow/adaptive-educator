import {
  BufferAttribute,
  CanvasTexture,
  Color,
  Fog,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type Object3D,
} from 'three'
import { keepWithoutRoom } from '../interaction/backdrop'
import { COLOR, contactShadows, Kit, lightRoom, SIZE } from '../look'
import { buildSiteForm, clearOf, TALLEST, usualHeight } from '../places/forms'
import { footprint, GRID, levelGround, RIVER, SEA, SURFACE } from '../places/ground'
import {
  EMPTY_JOURNEY,
  globeIn,
  GLOBE_ROOM,
  siteId,
  WORLD_MAP,
  type Land,
  type Site,
} from '../places/journey'
import { LAND, MAP } from '../places/land'
import { fanOutOnGlobe } from '../places/globe-pins'
import { fanOut } from '../places/pins'
import { mapShapes, mapState, pinsIn, ROUTE, ROUTE_LOOKS, routePlaces, type Shape } from '../places/layers'
import { setTableIn } from '../equipment/set-table'
import { isOpenFloor } from '../equipment/order'
import type { InteractionSetup } from '../interaction/view'
import type { SceneModule } from '../registry'

const { PI } = Math
const WALL = -2.6
const RADIUS = 0.62
/** The heads of the pins on the globe, in meters. */
const PIN = { height: 0.075, gap: 0.075 }
const GLOBE_AT = [0.85, 1.42, -1.35] as const
/** Where the learner stands in the room with the globe. */
const EYE = new Vector3(-0.05, 1.65, 2.4)
const FLAT_MAP = { x: -1.1, y: 1.7, width: 1.9 }

const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`

/**
 * The world map for the globe and the wall. North is up and the middle is where 0° and 0° meet. Call `draw` again
 * when what lies on the map changes.
 */
function drawMap(): { texture: CanvasTexture; draw(shapes: Shape[]): void } {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const context = canvas.getContext('2d')!
  context.scale(canvas.width / MAP.width, canvas.height / MAP.height)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  const draw = (shapes: Shape[]) => {
    context.fillStyle = hex(COLOR.denim)
    context.fillRect(0, 0, MAP.width, MAP.height)
    context.fillStyle = '#a9c08a'
    const land = new Path2D(LAND)
    context.fill(land)
    const put = ({ d, fill, line, width = 1, onLand }: Shape) => {
      context.save()
      if (onLand) context.clip(land)
      const path = new Path2D(d)
      if (fill) context.fillStyle = fill
      if (fill) context.fill(path)
      if (line) context.strokeStyle = line
      context.lineWidth = width
      context.lineJoin = 'round'
      if (line) context.stroke(path)
      context.restore()
    }
    shapes.forEach(put)
    // Where another map covers the sea too, the coast is drawn again.
    if (shapes.length) put({ d: LAND, line: 'rgba(32, 40, 52, 0.55)', width: 2 })
    context.strokeStyle = 'rgba(247, 241, 227, 0.45)'
    for (let degrees = 0; degrees <= 360; degrees += 30) {
      context.lineWidth = degrees === 180 ? 5 : 2
      context.beginPath()
      context.moveTo(degrees * 5, 0)
      context.lineTo(degrees * 5, MAP.height)
      context.stroke()
      if (degrees > 180) continue
      context.lineWidth = degrees === 90 ? 5 : 2
      context.beginPath()
      context.moveTo(0, degrees * 5)
      context.lineTo(MAP.width, degrees * 5)
      context.stroke()
    }
    texture.needsUpdate = true
  }
  return { texture, draw }
}

/** A point on the globe before it is turned, as three.js wraps the map around a sphere. */
function onGlobe(latitude: number, longitude: number, radius: number): Vector3 {
  const [lat, lon] = [MathUtils.degToRad(latitude), MathUtils.degToRad(longitude)]
  return new Vector3(
    Math.cos(lat) * Math.cos(lon),
    Math.sin(lat),
    -Math.cos(lat) * Math.sin(lon),
  ).multiplyScalar(radius)
}

const GROUND: Record<Land, readonly [low: number, high: number]> = {
  desert: [0xd9b57f, 0xc99b62],
  grass: [0x8fae62, 0x6f9450],
  forest: [0x6f9450, 0x4f7a44],
  rock: [0xa09c90, 0x7f7c72],
  snow: [0xf1f5f6, 0xd3e2e8],
}
const SKY = { day: 0xbfe0ec, evening: 0xe8b48a }
const WATER = 0x4b86a0
/** Anything farther out would be lost in the haze. */
const FARTHEST = 80

function buildSite(site: Site, seed: number) {
  const group = new Group()
  const shadows: { at: [number, number, number]; size: [number, number] }[] = []
  const stand = (form: string, x: number, atLeast: number, wanted = usualHeight(form)) => {
    const height = Math.min(wanted, TALLEST)
    const z = Math.min(clearOf(atLeast, height), FARTHEST)
    const object = buildSiteForm(form, height)
    object.position.set(x, 0, -z)
    group.add(object)
    return object
  }
  const scenery = (site.scenery ?? []).map(({ form, x, z, height }) => stand(form, x, z, height))
  const points = site.points.map(({ id, form, x, z, height }) => [id, stand(form, x, z, height)] as const)
  const things = [...scenery, ...points.map(([, object]) => object)]
  const land = levelGround(seed, site.water, things.map(footprint))
  for (const object of things) {
    const { x, z } = object.position
    object.position.y = land.under(footprint(object))
    const size = object.scale.x
    shadows.push({ at: [x, object.position.y + 0.02, z], size: [size * 0.9, size * 0.7] })
  }

  const ground = new PlaneGeometry(GRID.size, GRID.size, GRID.parts, GRID.parts).rotateX(-PI / 2)
  const position = ground.getAttribute('position')
  const colors = new Float32Array(position.count * 3)
  const [low, high] = GROUND[site.land].map((color) => new Color(color))
  const mixed = new Color()
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)]
    position.setY(i, land.height(x, z))
    const patch = 0.5 + 0.5 * Math.sin(x * 0.21 + seed) * Math.sin(z * 0.17 + seed * 2)
    mixed.lerpColors(low, high, patch).toArray(colors, i * 3)
  }
  ground.setAttribute('color', new BufferAttribute(colors, 3))
  ground.computeVertexNormals()
  const surface = new Mesh(ground, new MeshLambertMaterial({ vertexColors: true }))
  surface.receiveShadow = true
  group.add(surface)

  if (site.water) {
    const river = site.water === 'river'
    const water = new Mesh(
      new PlaneGeometry(240, river ? RIVER.wide : SEA.wide).rotateX(-PI / 2),
      new MeshBasicMaterial({ color: WATER }),
    )
    // The slope of the shore begins a little before the sea.
    if (river) water.position.set(0, 0.03, -RIVER.far)
    else water.position.set(0, SURFACE.height, -(SURFACE.near + SEA.wide / 2))
    group.add(water)
  }

  if (shadows.length) group.add(contactShadows(shadows))
  return { group, points }
}

function buildGlobeRoom(texture: CanvasTexture) {
  const kit = new Kit()
  const h = SIZE.wallHeight
  kit
    .box([6.4, 0.1, 5.4], COLOR.oak, { at: [0, -0.05, 0] })
    .box([6.4, h, 0.12], COLOR.sky, { at: [0, h / 2, WALL - 0.06] })
    .box([0.12, h, 5.4], COLOR.sky, { at: [-3.2, h / 2, 0] })
    .box([0.12, h, 5.4], COLOR.sky, { at: [3.2, h / 2, 0] })
    .box([6.4, 0.14, 0.03], COLOR.paper, { at: [0, 0.07, WALL + 0.015] })
  for (let i = 0; i < 9; i++) kit.box([6.3, 0.005, 0.012], COLOR.walnut, { at: [0, 0.001, -2.4 + i * 0.6] })
  const furniture = new Kit()
  const { x, y, width } = FLAT_MAP
  furniture.box([width + 0.14, width / 2 + 0.14, 0.04], COLOR.walnut, { at: [x, y, WALL + 0.02] })
  // A low cabinet for maps under the one on the wall
  furniture.box([1.9, 0.6, 0.45], COLOR.walnut, { at: [x, 0.34, WALL + 0.25] })
  for (let i = 0; i < 3; i++)
    furniture
      .box([1.8, 0.16, 0.02], COLOR.oak, { at: [x, 0.16 + i * 0.18, WALL + 0.48] })
      .box([0.14, 0.02, 0.03], COLOR.brass, { at: [x, 0.16 + i * 0.18, WALL + 0.495] })
  const [gx, gy, gz] = GLOBE_AT
  furniture
    .cylinder([0.07, 0.09], gy - RADIUS - 0.05, COLOR.walnut, { at: [gx, (gy - RADIUS - 0.05) / 2, gz] })
    .cylinder([0.2, 0.36], 0.08, COLOR.walnut, { at: [gx, 0.04, gz] }, 18)
    .cylinder(0.2, 0.05, COLOR.brass, { at: [gx, gy - RADIUS - 0.06, gz], finish: 'metal' }, 18)

  const kept = new Group().add(
    furniture.build(),
    contactShadows([
      { at: [gx, 0, gz], size: [0.9, 0.9] },
      { at: [x, 0, WALL + 0.25], size: [2.1, 0.7] },
    ]),
  )
  const group = new Group().add(kit.build(), keepWithoutRoom(kept, GLOBE_ROOM))
  const globe = new Group()
  const ball = new Mesh(new SphereGeometry(RADIUS, 48, 32), new MeshLambertMaterial({ map: texture }))
  const spin = new Group().add(ball)
  globe.add(spin)
  // It stands to the side, so its middle is turned toward the learner.
  const stand = new Group().add(globe)
  stand.position.set(gx, gy, gz)
  stand.lookAt(EYE)
  const map = new Mesh(new PlaneGeometry(width, width / 2), new MeshBasicMaterial({ map: texture }))
  map.position.set(x, y, WALL + 0.045)
  group.add(stand, map)
  return { group, globe, ball, spin, map }
}

export const create: SceneModule['create'] = async (
  _context,
  { bay, journey = EMPTY_JOURNEY, materials },
  world,
) => {
  const scene = new Scene()
  const objects: Record<string, Object3D> = {}
  const views: Record<string, { eye: Vector3; target: Vector3 }> = {}
  const { texture, draw } = drawMap()
  const { group: room, globe, ball, spin, map } = buildGlobeRoom(texture)
  scene.add(room)
  // The markers are things of their own, so the globe is only the ball.
  const globeId = globeIn(world)
  objects[globeId] = ball
  objects[WORLD_MAP] = map
  const pins = pinsIn(materials)
  const places = routePlaces(journey, materials)
  let drawn: string | undefined
  const drawAgain = () => {
    const now = mapState(world, globeId)
    if (now === drawn) return
    drawn = now
    draw(mapShapes(world, globeId, places))
  }
  drawAgain()
  for (const [i, { id }] of world.things.filter(({ equipment }) => equipment === ROUTE).entries()) {
    const spool = new Kit()
      .cylinder(0.075, 0.02, COLOR.oak, { at: [0, 0.01, 0] }, 16)
      .cylinder(
        0.055,
        0.09,
        new Color(ROUTE_LOOKS[i % ROUTE_LOOKS.length]!.color).getHex(),
        { at: [0, 0.065, 0] },
        16,
      )
      .cylinder(0.075, 0.02, COLOR.oak, { at: [0, 0.12, 0] }, 16)
      .build()
    spool.position.set(FLAT_MAP.x - 0.6 + i * 0.3, 0.64, WALL + 0.3)
    room.add(spool)
    objects[id] = spool
  }
  views[GLOBE_ROOM] = { eye: EYE.clone(), target: new Vector3(-0.05, 1.35, -1.9) }

  const flatMarks = new Kit()
  const markers = [
    ...journey.locations.map((one) => ({ ...one, color: one.site ? COLOR.coral : COLOR.brass })),
    ...pins.map((one) => ({ ...one, color: COLOR.denim })),
  ]
  const heads = fanOutOnGlobe(
    markers.map(({ latitude, longitude }) => onGlobe(latitude, longitude, 1)),
    PIN.gap / (RADIUS + PIN.height),
  )
  const marks = markers.map(({ latitude, longitude }) => ({
    x: (longitude / 360) * FLAT_MAP.width,
    y: (latitude / 180) * (FLAT_MAP.width / 2),
  }))
  const flatHeads = fanOut(marks, 0.042)
  for (const [i, { id, latitude, longitude, color }] of markers.entries()) {
    const base = onGlobe(latitude, longitude, RADIUS)
    const head = heads[i]
      .clone()
      .multiplyScalar(RADIUS + PIN.height)
      .sub(base)
    const length = head.length()
    const pin = new Kit()
      .ball(0.03, color, { at: [0, length, 0] }, 2)
      .cylinder(0.006, length, COLOR.iron, { at: [0, length / 2, 0] }, 6)
      .build()
    pin.position.copy(base)
    pin.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), head.normalize())
    spin.add(pin)
    objects[id] = pin
    const [from, to] = [marks[i], flatHeads[i]]
    flatMarks.ball(0.018, color, { at: [to.x, to.y, 0.01] })
    const away = Math.hypot(to.x - from.x, to.y - from.y)
    if (away > 0.001)
      flatMarks.box([away, 0.005, 0.004], COLOR.iron, {
        at: [(from.x + to.x) / 2, (from.y + to.y) / 2, 0.004],
        turn: [0, 0, Math.atan2(to.y - from.y, to.x - from.x)],
      })
  }
  if (markers.length) {
    const dots = flatMarks.build()
    dots.traverse((node) => (node.raycast = () => {})) // a tap there is meant for the map
    dots.position.copy(map.position)
    room.add(keepWithoutRoom(dots, GLOBE_ROOM))
  }

  const sites = new Map<string, { group: Group; site: Site }>()
  for (const [i, { id, site }] of journey.locations.entries()) {
    if (!site) continue
    const { group, points } = buildSite(site, i + 1)
    group.visible = false
    // At a site, the land is what the learner came for.
    scene.add(keepWithoutRoom(group, siteId(id)))
    sites.set(siteId(id), { group, site })
    for (const [point, object] of points) objects[point] = object
    views[siteId(id)] = { eye: new Vector3(0, 1.8, 8), target: new Vector3(0, 3, -14) }
  }

  const { key, lamps } = lightRoom(scene, 'day', {
    shadows: true,
    lamps: [{ at: [0.4, 2.4, 0.2], strength: 4 }],
  })
  const indoors = { fog: scene.fog, background: scene.background, key: key.color.clone() }

  const interaction: InteractionSetup = { world, objects, views }
  // The table for a lab stands where the course happens: at a site, or beside the globe.
  const start = sites.has(siteId(bay ?? '')) ? siteId(bay!) : GLOBE_ROOM
  const tableAt = [-0.4, 0, start === GLOBE_ROOM ? 0.8 : 5] as const
  const setTable = await setTableIn(scene, world, interaction, tableAt)
  const camera = new PerspectiveCamera(46, 1, 0.1, 200)
  let station = ''
  /** The rooms trade places while the learner blinks, so nobody flies through the wall. */
  const arrive = () => {
    station = world.station
    const here = sites.get(isOpenFloor(station) ? start : station)
    room.visible = !here
    for (const { group } of sites.values()) group.visible = group === here?.group
    for (const lamp of lamps) lamp.visible = !here
    if (here) {
      const sky = SKY[here.site.time ?? 'day']
      scene.background = new Color(sky)
      scene.fog = new Fog(sky, 40, 120)
      key.color.setHex(here.site.time === 'evening' ? 0xffc98a : 0xfff0d2)
    } else {
      scene.background = indoors.background
      scene.fog = indoors.fog
      key.color.copy(indoors.key)
    }
  }
  arrive()

  const goal = () => ({
    turn: -PI / 2 - MathUtils.degToRad(world.value(globeId, 'longitude') as number),
    tilt: MathUtils.degToRad(world.value(globeId, 'latitude') as number),
  })
  const face = (turn: number, tilt: number) => {
    spin.rotation.y = turn
    globe.rotation.x = tilt
  }
  face(goal().turn, goal().tilt)
  return {
    scene,
    camera,
    update({ delta, reducedMotion }) {
      if (station !== world.station) arrive()
      setTable({ delta, reducedMotion })
      if (!room.visible) return
      drawAgain()
      const { turn, tilt } = goal()
      const k = reducedMotion ? 1 : 1 - Math.exp(-delta * 5)
      // The short way around
      const away = MathUtils.euclideanModulo(turn - spin.rotation.y + PI, 2 * PI) - PI
      face(spin.rotation.y + away * k, globe.rotation.x + (tilt - globe.rotation.x) * k)
    },
    dispose: () => texture.dispose(),
    studyAt: tableAt,
    interaction,
  }
}
