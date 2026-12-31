import {
  BackSide,
  Box3,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Raycaster,
  SkinnedMesh,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
} from 'three'
import type { LabAction } from '../../schema/content'
import type { FrameInfo } from '../core/stage'
import { Backdrop } from './backdrop'
import { NOTHING_TAKEN, type PagePart } from './page'
import { GamepadReader, listen, type Command } from './input'
import {
  shown as shownValue,
  type Action,
  type Control,
  type Outcome,
  type Place,
  type World,
} from './world'

/** Deeds that are done up close, and deeds that leave the learner where they are. */
const WORK = new Set<LabAction>(['inspect', 'use', 'measure', 'mark'])
const STILL = new Set<LabAction>(['set', 'switch-on', 'switch-off'])
/** Meters from the eye to a small thing up close. */
const NEAREST = 0.95
/** With more actions than this, the bubble shows one setting at a time. So it does with two settings of a number. */
const MOST_ACTIONS = 6
/** The setting that an action changes: a number, or a choice between options. */
const settingOf = ({ id, adjusts, deed }: Action) =>
  adjusts ?? (id.startsWith('choose.') ? deed.property : undefined)
/** The settings of a thing, numbers first. */
const settingsOf = (actions: Action[]) => [
  ...new Set([
    ...actions.flatMap(({ adjusts }) => adjusts ?? []),
    ...actions.flatMap((a) => settingOf(a) ?? []),
  ]),
]
/** Goes by the settings and not by what is on offer, which is one less at the end of a range. The menu would jump. */
function isLong(actions: Action[], controls: readonly Control[] = []): boolean {
  const settings = settingsOf(actions)
  const own = controls.filter(({ property }) => settings.includes(property))
  const count = own.map((control) => (control.type === 'choice' ? control.options.length - 1 : 2))
  const others = actions.filter((action) => !settingOf(action)).length
  return (
    own.length > 1 &&
    (own.filter(({ type }) => type === 'number').length > 1 ||
      count.reduce((sum, n) => sum + n, others) > MOST_ACTIONS)
  )
}

export interface StationView {
  /** Where the learner's eyes are, in world units (meters). */
  eye: Vector3
  /** The point in the middle of the picture. */
  target: Vector3
}

/** What an environment provides so its scene can be used. Everything is looked up by the ids in `world`. */
export interface InteractionSetup {
  world: World
  /** A thing with no object can still be used from the action list. */
  objects: Record<string, Object3D>
  /** One view for each station. */
  views: Record<string, StationView>
  /**
   * Empty objects that mark where placed things go, one per slot. Without them, things go on top. The scale of one
   * makes what lies there smaller.
   */
  slots?: Record<string, Object3D[]>
  /** For holders where it matters where a thing lies: the settings that bring it to a point, in order. */
  settle?: Record<string, (piece: string, at: Vector3) => [property: string, value: number][]>
  /** Steps up to what the learner looks at closely or works on. For rooms where the work is small and far away. */
  closeUps?: boolean | readonly string[]
  /** Things that wrap around what they are placed on. With a tool in hand, a click on one means what is inside. */
  covers?: readonly string[]
  /** Whether this point of an object can be seen. Without it, everything that is drawn can. */
  shows?(object: Object3D, point: Vector3): boolean
  /** Stations with a table where all the work is in view. */
  steady?: readonly string[]
  /** Something in the room that the learner can turn and come closer to, in place of turning the head. */
  orbit?: Orbit
}

export interface Orbit {
  /** Whether the learner is in front of it now. */
  readonly active: boolean
  /** Turns it by these angles, in radians. */
  turn(yaw: number, pitch: number): void
  /** Whether the learner can come this much closer, or go this much further away. */
  canZoom(by: number): boolean
  zoom(by: number): void
  /** Its parts are used with one tap and have labels of their own, so they get no bubble. */
  owns(subject: string): boolean
}

interface Pose {
  position: Vector3
  quaternion: Quaternion
  scale: number
}

interface Movable {
  object: Object3D
  /** At home and still, which is most things most of the time. They cost nothing then. */
  resting: boolean
  /** As the environment built it, in world space. */
  home: Pose
  /** Local scale at home, which held things shrink from. */
  baseScale: Vector3
  /** Longest side in meters. */
  size: number
  /** From the object's origin to its middle, at home. */
  middle: Vector3
  /** From the object's origin to the middle of its underside, at home. */
  underside: Vector3
  now: Pose
}

const TRAVEL_SECONDS = 0.9
const GESTURE_SECONDS = 0.7
const LOOK_YAW = 1.1
const LOOK_PITCH = 0.6
/** The part of these that is left at a table. */
const STEADY = 0.3
const HELD_SIZE = 0.28
/** How far from the eye a dragged thing can go, in meters. */
const CARRY_REACH = 6
/** Narrow screens widen the vertical field of view until the picture is this wide, in degrees. */
const MIN_HORIZONTAL_FOV = 48
/** With more buttons than this the bubble gives no hint. */
const MOST_WITH_HINT = 3
/** The same at a table, where what lies at its sides is needed too. */
const TABLE_FOV = 57
const MAX_VERTICAL_FOV = 78
/** A thing lower than this counts as flat. */
const FLAT_METERS = 0.01
const OUTLINE_METERS = 0.012
/** The widest frame around a flat thing that is seen from far off and from low down. */
const WIDEST_FRAME = 0.05
/** Where else to look when a finger just misses, in pixels. */
const NEAR_MISSES = [12, 24]

const damp = (delta: number, speed: number) => 1 - Math.exp(-delta * speed)

const scratch = new Vector3()
const scratchTurn = new Quaternion()

/** The box around an object in world space, without the outlines drawn on it. */
function boundsOf(object: Object3D): Box3 {
  const bounds = new Box3()
  object.updateWorldMatrix(true, true)
  object.traverse((node) => {
    if (!(node instanceof Mesh) || node.userData.outline) return
    const own = node instanceof InstancedMesh ? node : (node as Mesh).geometry
    if (!own.boundingBox) own.computeBoundingBox()
    bounds.union(new Box3().copy(own.boundingBox!).applyMatrix4(node.matrixWorld))
  })
  return bounds
}

function isInside(node: Object3D, root: Object3D): boolean {
  let at: Object3D | null = node
  while (at && at !== root) at = at.parent
  return at === root
}

function shown(object: Object3D | null): boolean {
  for (let node = object; node; node = node.parent) if (!node.visible) return false
  return true
}

/** Draws the world's state in the scene, and turns pointer, keyboard and gamepad input into its actions. */
export class InteractionView {
  readonly #world: World
  readonly #setup: InteractionSetup
  readonly #scene: Scene
  readonly #camera: PerspectiveCamera
  readonly #canvas: HTMLCanvasElement
  readonly #bubble = document.createElement('div')
  readonly #announcer = document.createElement('p')
  readonly #listeners = new AbortController()
  readonly #unsubscribe: () => void
  readonly #gamepad = new GamepadReader()
  readonly #raycaster = new Raycaster()
  readonly #backdrop: Backdrop
  readonly #taken: NonNullable<PagePart['taken']>
  readonly #movables = new Map<string, Movable>()
  readonly #subjects = new Map<Object3D, string>()
  readonly #outlineMaterial = new MeshBasicMaterial({ color: 0xffd23f, side: BackSide })
  #outlines: Mesh[] = []
  /** Around every place that can take what is in the hand. It says nothing about which one is right. */
  readonly #spotMaterial = new MeshBasicMaterial({ color: 0x3fd9b8, side: BackSide })
  #spots: Mesh[] = []
  #spotted = ''
  /** What the learner drags, where it was before, and what is below the pointer. */
  #carried: {
    id: string
    from: Place
    at: Vector2
    over: string | null
    distance: number
    back: () => void
  } | null = null
  /** The hint on dragging goes once somebody has done it. */
  #hasDragged = false
  /** Which of the highlighted thing's actions `act` does. */
  #choice = 0
  /** The id of the choice as it was last shown, because its place in the list can change. */
  #kept: string | undefined
  /** The setting that the raise and lower keys move. */
  #setting: string | undefined
  #outlined: string | null = null
  #pointed: number
  #tidied: number
  /** What the learner has stepped up to. */
  #near: { id: string; pose: { eye: Vector3; yaw: number; pitch: number } } | null = null
  #baseFov: number
  #hoverAt: Vector2 | null = null
  #from: { eye: Vector3; yaw: number; pitch: number }
  #travel = 1
  #look = { yaw: 0, pitch: 0 }
  #lookGoal = { yaw: 0, pitch: 0 }
  #gesture: { tool: string; target: string; time: number } | null = null

  constructor(
    setup: InteractionSetup,
    scene: Scene,
    camera: PerspectiveCamera,
    canvas: HTMLCanvasElement,
    overlay: HTMLElement,
    taken: PagePart['taken'] = () => NOTHING_TAKEN,
  ) {
    this.#setup = setup
    this.#taken = taken
    this.#world = setup.world
    this.#pointed = setup.world.pointed
    this.#tidied = setup.world.tidied
    this.#scene = scene
    this.#camera = camera
    this.#canvas = canvas
    this.#baseFov = camera.fov
    this.#from = this.#stationPose()

    scene.updateMatrixWorld(true)
    for (const thing of this.#world.things) {
      const object = setup.objects[thing.id]
      if (!object) continue
      this.#subjects.set(object, thing.id)
      if (!thing.movable) continue
      const home: Pose = { position: new Vector3(), quaternion: new Quaternion(), scale: 1 }
      object.matrixWorld.decompose(home.position, home.quaternion, scratch)
      const bounds = boundsOf(object)
      this.#movables.set(thing.id, {
        object,
        resting: false,
        home,
        baseScale: object.scale.clone(),
        size: Math.max(...bounds.getSize(scratch).toArray(), 0.001),
        middle: bounds.getCenter(new Vector3()).sub(home.position),
        underside: bounds.getCenter(new Vector3()).setY(bounds.min.y).sub(home.position),
        now: { ...home, position: home.position.clone(), quaternion: home.quaternion.clone() },
      })
    }

    this.#backdrop = new Backdrop(scene, setup.world, setup.objects, camera, this.#raycaster)

    this.#bubble.className = 'env-bubble'

    // The keys go on working after a click, because the view keeps the focus.

    this.#bubble.addEventListener('mousedown', (event) => event.preventDefault())
    this.#bubble.hidden = true
    // The action list offers the same buttons to the keyboard and to screen readers.
    this.#bubble.setAttribute('aria-hidden', 'true')
    // The highlight moves without moving the browser's focus, so it is read out here.
    this.#announcer.className = 'env-announcer'
    this.#announcer.setAttribute('aria-live', 'polite')
    overlay.append(this.#bubble, this.#announcer)
    // The defaults reach a meter, so dust or drawn lines would get in the way of what is behind them.
    this.#raycaster.params.Line.threshold = 0.01
    this.#raycaster.params.Points.threshold = 0.01

    const { signal } = this.#listeners
    listen(
      canvas,
      {
        command: (command) => this.command(command),
        hover: (x, y) => (this.#hoverAt = new Vector2(x, y)),
        tap: (x, y, precise) => this.#tap(x, y, precise),
        grab: (x, y, precise) => this.#grab(x, y, precise),
        carry: (x, y) => void this.#carried?.at.set(x, y),
        drop: (x, y, precise) => this.#drop(x, y, precise),
        release: () => this.#release(),
        zooms: (by) => this.#orbit?.canZoom(by) ?? false,
      },
      signal,
    )
    this.#unsubscribe = this.#world.subscribe((outcome) => this.#onChange(outcome))
    this.#fillBubble()
  }

  get #orbit(): Orbit | undefined {
    const { orbit } = this.#setup
    return orbit?.active ? orbit : undefined
  }

  /** Shows the room around the things, or a plain wall. */
  showRoom(isShown: boolean): void {
    this.#backdrop.show(isShown)
  }

  command(command: Command): void {
    const world = this.#world
    switch (command.type) {
      case 'zoom':
        this.#orbit?.zoom(command.by)
        return
      case 'look':
        if (this.#orbit) return this.#orbit.turn(command.yaw, command.pitch)
        this.#lookBy(command.yaw, command.pitch)
        return
      case 'next':
      case 'previous': {
        const subjects = [...new Set(world.actions.map(({ subject }) => subject))]
        if (!subjects.length) return
        const at = world.focus === null ? -1 : subjects.indexOf(world.focus)
        const step = command.type === 'next' ? 1 : -1
        const from = at === -1 && step === -1 ? 0 : at
        world.setFocus(subjects[(from + step + subjects.length) % subjects.length])
        this.lookToward(world.focus!)
        this.#announce()
        return
      }
      case 'act':
        if (world.focus !== null) this.#act(world.focus)
        return
      case 'choose': {
        const count = world.focus === null ? 0 : world.actionsFor(world.focus).length
        if (!count) return
        this.#choice = (this.#choice + 1) % count
        this.#setting = settingOf(world.actionsFor(world.focus!)[this.#choice]) ?? this.#setting
        this.#fillBubble()
        this.#announce()
        return
      }
      case 'raise':
      case 'lower': {
        const { focus } = world
        const action = focus === null ? undefined : this.#adjustment(focus, command.type)
        if (action) world.perform(action.id)
        return
      }
      case 'cancel':
        if (world.held) world.perform(`put-back:${world.held}`)
        else {
          this.#stepBack()
          world.setFocus(null)
        }
    }
  }

  update({ delta, reducedMotion }: FrameInfo): void {
    const pads = navigator.getGamepads?.() ?? []
    const pad = pads.find((candidate) => candidate?.mapping === 'standard') ?? null
    for (const command of this.#gamepad.read(pad, delta)) this.command(command)

    this.#moveCamera(delta, reducedMotion)
    if (this.#hoverAt) {
      const subject = this.#pick(this.#hoverAt.x, this.#hoverAt.y)
      this.#hoverAt = null
      // Leaving a thing keeps its highlight, so the mouse can reach the buttons beside it.
      if (subject) this.#world.setFocus(subject)
      this.#canvas.style.cursor = subject
        ? this.#canDrag(subject) && !this.#world.held
          ? 'grab'
          : 'pointer'
        : ''
    }
    this.#backdrop.update()
    this.#follow()
    this.#moveThings(delta, reducedMotion)
    // An environment may build a thing again, for example in another color, which drops its outline.
    if (this.#outlines.some((outline) => !isInside(outline, this.#scene))) {
      this.#clearOutline()
      this.#outline(this.#world.focus)
    }
    if (this.#spots.some((spot) => !isInside(spot, this.#scene))) {
      this.#clearSpots()
      this.#markSpots()
    }
    this.#placeBubble()
  }

  dispose(): void {
    this.#listeners.abort()
    this.#unsubscribe()
    this.#clearOutline()
    this.#outlineMaterial.dispose()
    this.#clearSpots()
    this.#spotMaterial.dispose()
    this.#bubble.remove()
    this.#announcer.remove()
    this.#canvas.style.cursor = ''
  }

  // --- Input ---

  #tap(x: number, y: number, precise: boolean) {
    const subject = this.#pick(x, y, !precise)
    // A finger covers what it touches, so the first tap highlights and shows the choices. A mouse has already
    // shown them by hovering.
    if (subject && (precise || subject === this.#world.focus || this.#orbit?.owns(subject)))
      this.#act(subject)
    else {
      if (!subject) this.#stepBack()
      this.#world.setFocus(subject)
    }
  }

  /** At a table the head turns less, so that a drag beside a card does not lose the table. */
  #lookBy(yaw: number, pitch: number) {
    const part = this.#isSteady ? STEADY : 1
    const turn = (now: number, by: number, most: number) =>
      MathUtils.clamp(now + by * part, -most * part, most * part)
    this.#lookGoal.yaw = turn(this.#lookGoal.yaw, yaw, LOOK_YAW)
    this.#lookGoal.pitch = turn(this.#lookGoal.pitch, pitch, LOOK_PITCH)
  }

  #canDrag(subject: string): boolean {
    return !!this.#world.things.find(({ id }) => id === subject)?.movable
  }

  /**
   * A drag on something that can be picked up picks it up. Any other drag looks around. Away from a table, looking
   * around is what most drags are for and picking up can be a danger, such as hot steel. So the thing has to be
   * highlighted there first.
   */
  #grab(x: number, y: number, precise: boolean): boolean {
    const world = this.#world
    const id = this.#pick(x, y, this.#isSteady && !precise)
    if (id === null || !this.#canDrag(id) || this.#orbit?.owns(id)) return false
    if (!this.#isSteady && world.focus !== id) return false
    // Picking this up would put away what is in the hand.
    if (world.held && world.held !== id) return false
    const from = world.placeOf(id)
    const back = this.#wayBack(id)
    if (from.at !== 'hand') {
      const pickUp = world
        .actionsFor(id)
        .find(({ deed }) => deed.action === 'pick-up' || deed.action === 'disconnect')
      if (!pickUp) return false
      const home = boundsOf(this.#setup.objects[id]!).getCenter(new Vector3())
      const distance = home.distanceTo(this.#camera.position)
      world.setFocus(id)
      // Refused, for example without safety glasses. The view stays still, so that the learner can read why.
      if (!world.perform(pickUp.id).done) return true
      this.#carried = { id, from, at: new Vector2(x, y), over: null, distance, back }
    } else this.#carried = { id, from, at: new Vector2(x, y), over: null, distance: 1, back }
    this.#hasDragged = true
    this.#canvas.style.cursor = 'grabbing'
    this.#fillBubble()
    return true
  }

  get #isSteady(): boolean {
    return this.#setup.steady?.includes(this.#world.station) ?? false
  }

  /** Brings a thing back to its place in a row, on a wall or on a map, once it is on its holder again. */
  #wayBack(id: string): () => void {
    const from = this.#world.placeOf(id)
    const slot = from.at === 'on' ? this.#setup.slots?.[from.id]?.[from.slot] : undefined
    if (from.at !== 'on' || !slot) return () => {}
    const position = this.#world.value(id, 'position')
    const point = slot.getWorldPosition(new Vector3())
    return () => {
      // The others in a row have moved together, so there the number counts and not the point.
      const isRow = this.#world.actionsFor(id).some(({ adjusts }) => adjusts === 'position')
      this.#settle(
        id,
        isRow ? [['position', Number(position)]] : this.#setup.settle?.[from.id]?.(id, point),
      )
    }
  }

  #settle(id: string, settings: [property: string, value: number][] = []) {
    for (const [property, value] of settings) {
      const isOffered = this.#world.actionsFor(id).some(({ adjusts }) => adjusts === property)
      if (isOffered && this.#world.value(id, property) !== value) this.#world.set(id, property, value)
    }
  }

  /** What letting go at this point would do: the thing there, or the one that it lies on, takes what is held. */
  #targetAt(x: number, y: number, forgiving = false): { action: Action; point: Vector3 } | null {
    const { held } = this.#world
    const tries = [[x, y]]
    if (forgiving)
      for (const distance of NEAR_MISSES)
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4
          tries.push([x + Math.cos(angle) * distance, y + Math.sin(angle) * distance])
        }
    for (const [atX, atY] of tries) {
      const hit = this.#hitAt(atX!, atY!, true)
      for (let id = hit?.id; hit && id;) {
        const action = this.#world
          .actionsFor(id)
          .find(({ deed }) => (deed.to === id && deed.target === held) || (held && deed.with === held))
        if (action) return { action, point: hit.point }
        const place = this.#world.placeOf(id)
        id = place.at === 'on' ? place.id : undefined
      }
    }
    return null
  }

  /** Each frame of a drag: what is below the pointer lights up. */
  #follow() {
    const carried = this.#carried
    if (!carried) return
    // It was put back another way, for example with Escape or in the list.
    if (this.#world.held !== carried.id) return this.#letGo()
    const hit = this.#hitAt(carried.at.x, carried.at.y, true)
    if (hit) carried.distance = hit.distance
    const over = this.#targetAt(carried.at.x, carried.at.y)?.action.subject ?? null
    if (over === carried.over) return
    carried.over = over
    this.#world.setFocus(over ?? carried.id)
    this.#fillBubble()
  }

  #letGo() {
    this.#carried = null
    this.#canvas.style.cursor = ''
    this.#fillBubble()
  }

  #drop(x: number, y: number, precise: boolean) {
    const carried = this.#carried
    if (!carried || this.#world.held !== carried.id) return this.#letGo()
    const target = this.#targetAt(x, y, !precise)
    if (!target) return this.#release()
    this.#carried = null
    this.#world.setFocus(target.action.subject)
    const { done, deed } = this.#world.perform(target.action.id)
    if (done && deed.to) this.#settle(carried.id, this.#setup.settle?.[deed.to]?.(carried.id, target.point))
    this.#letGo()
  }

  /** Let go over nothing: it goes back to where it was, and that can be the hand. */
  #release() {
    const carried = this.#carried
    this.#carried = null
    if (carried && carried.from.at !== 'hand' && this.#world.held === carried.id) {
      const back =
        carried.from.at === 'on'
          ? this.#world
              .actionsFor(carried.from.id)
              .find(({ deed }) => deed.target === carried.id && deed.to)
          : undefined
      if (this.#world.perform(back?.id ?? `put-back:${carried.id}`).done && back) carried.back()
    }
    this.#letGo()
  }

  #act(subject: string) {
    this.#world.setFocus(subject)
    const action = this.#world.actionsFor(subject)[this.#choice]
    if (action) this.#world.perform(action.id)
  }

  /** The action that turns a thing's control up or down. For a choice, that is the next or previous option. */
  #adjustment(subject: string, direction: 'raise' | 'lower') {
    const actions = this.#world.actionsFor(subject)
    // The setting that is shown. At the end of its range it stays there, and no other one moves in its place.
    const setting = subject === this.#world.focus ? this.#setting : settingsOf(actions)[0]
    const step = actions.find(({ id, adjusts }) => adjusts === setting && id.startsWith(`${direction}.`))
    if (step || setting === undefined) return step
    const options = actions.filter((action) => !action.adjusts && settingOf(action) === setting)
    return options.at(direction === 'raise' ? 0 : -1)
  }

  #announce() {
    const { focus } = this.#world
    if (focus === null) return
    const action = this.#world.actionsFor(focus)[this.#choice]
    this.#announcer.textContent = `${this.#nameOf(focus)}. ${action.label}.`
  }

  #nameOf(subject: string): string {
    const { name } = this.#world.stations.find(({ id }) => id === subject) ?? this.#world.thing(subject)
    return name[0].toUpperCase() + name.slice(1)
  }

  /** The thing at a point of the canvas, or the station it belongs to when that is somewhere else. */
  #pick(x: number, y: number, forgiving = false): string | null {
    const exact = this.#pickExact(x, y)
    if (exact || !forgiving) return exact
    for (const distance of NEAR_MISSES) {
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4
        const near = this.#pickExact(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance)
        if (near) return near
      }
    }
    return null
  }

  /** What a click on this thing is meant for: the thing inside a cover, when the tool in hand works on it. */
  #inside(id: string): string {
    if (!this.#setup.covers?.includes(id)) return id
    const place = this.#world.placeOf(id)
    if (place.at !== 'on') return id
    const { held } = this.#world
    const works = this.#world.actionsFor(place.id).some(({ deed }) => held && deed.with === held)
    return works ? place.id : id
  }

  /** Whether this is the thing in the hand, or lies on it. */
  #isHeld(id: string): boolean {
    const place = this.#world.placeOf(id)
    return place.at === 'hand' || (place.at === 'on' && this.#isHeld(place.id))
  }

  #subjectOf(object: Object3D): string | undefined {
    for (let node: Object3D | null = object; node; node = node.parent) {
      const id = this.#subjects.get(node)
      if (id !== undefined) return id
    }
    return undefined
  }

  /** What is first in line at a point of the canvas. While something is dragged, it is not in its own way. */
  #hitAt(x: number, y: number, pastHeld = false) {
    const { clientWidth, clientHeight } = this.#canvas
    this.#raycaster.setFromCamera(
      new Vector2((x / clientWidth) * 2 - 1, 1 - (y / clientHeight) * 2),
      this.#camera,
    )
    const hit = this.#raycaster.intersectObject(this.#scene).find(({ object, point }) => {
      if (!shown(object) || !(this.#setup.shows?.(object, point) ?? true)) return false
      const id = pastHeld ? this.#subjectOf(object) : undefined
      return id === undefined || !this.#isHeld(id)
    })
    if (!hit) return null
    const id = this.#subjectOf(hit.object)
    return { id: id === undefined ? undefined : this.#inside(id), point: hit.point, distance: hit.distance }
  }

  #pickExact(x: number, y: number): string | null {
    const id = this.#hitAt(x, y)?.id
    if (id === undefined) return null
    return this.#world.actionsFor(id).length ? id : this.#world.stationOf(id)
  }

  // --- Reactions to the world ---

  #onChange(outcome: Outcome | null) {
    if (outcome?.done) {
      const { action, target, with: tool } = outcome.deed
      if (action === 'travel') {
        this.#near = null
        this.#startMoving()
      } else if (tool) {
        this.#gesture = { tool, target, time: 0 }
      }
      const { closeUps } = this.#setup
      const near = Array.isArray(closeUps) ? closeUps.includes(this.#world.station) : closeUps
      if (near && !STILL.has(action)) {
        if (!WORK.has(action)) this.#stepBack()
        else if (this.#near?.id !== target && !this.#setup.orbit?.owns(target)) {
          const pose = this.#closePose(target)
          if (pose) {
            this.#near = { id: target, pose }
            this.#startMoving()
          } else this.#stepBack()
        }
      }
    }
    if (this.#world.tidied !== this.#tidied) {
      this.#tidied = this.#world.tidied
      this.#stepBack()
    }
    const { focus } = this.#world
    if (focus !== this.#outlined) this.#setting = undefined
    if (outcome || focus !== this.#outlined) {
      const actions = focus ? this.#world.actionsFor(focus) : []
      const settings = settingsOf(actions)
      const { deed } = outcome ?? {}
      // Also when it was changed in the list beside the picture.
      if (deed?.action === 'set' && deed.target === focus) this.#setting = deed.property
      if (!settings.includes(this.#setting!)) this.#setting = settings[0]
      // Someone who turns a setting up usually wants to turn it up again.
      const isPaged = settings.length > 0 && isLong(actions, this.#world.thing(focus!).controls)
      const isShown = (action: Action) => !isPaged || [undefined, this.#setting].includes(settingOf(action))
      const again =
        deed?.action === 'set' ? actions.findIndex((a) => a.id === this.#kept && isShown(a)) : -1
      // The option that was chosen is not on offer any more, but the learner stays at its setting.
      const same = actions.findIndex((action) => settingOf(action) === this.#setting)
      this.#choice = Math.max(
        0,
        again !== -1 ? again : deed?.action === 'set' ? same : actions.findIndex(isShown),
      )
    }
    this.#fillBubble()
    this.#outline(this.#world.focus)
    this.#markSpots()
    if (this.#world.pointed !== this.#pointed) {
      this.#pointed = this.#world.pointed
      if (this.#world.focus) this.lookToward(this.#world.focus)
    }
  }

  #outline(subject: string | null) {
    if (subject === this.#outlined) return
    this.#clearOutline()
    this.#outlined = subject
    this.#outlines = this.#rims(subject, this.#outlineMaterial)
  }

  /** Marks every place that can take what is in the hand. The highlighted one has its own frame. */
  #markSpots() {
    const { held, focus } = this.#world
    const spots = held ? this.#spotsFor(held).filter((id) => id !== focus) : []
    const key = spots.join()
    if (key === this.#spotted) return
    this.#clearSpots()
    this.#spotted = key
    this.#spots = spots.flatMap((id) => this.#rims(id, this.#spotMaterial))
  }

  #spotsFor(held: string): string[] {
    return this.#world.reachable.flatMap(({ id, holds }) =>
      holds && this.#world.actionsFor(id).some(({ deed }) => deed.target === held && deed.to === id)
        ? [id]
        : [],
    )
  }

  #clearSpots() {
    this.#removeRims(this.#spots)
    this.#spots = []
    this.#spotted = ''
  }

  /** The same shapes, a little larger and seen from inside, so that only a rim around the thing shows. */
  #rims(subject: string | null, material: MeshBasicMaterial): Mesh[] {
    const rims: Mesh[] = []
    const object = subject ? this.#setup.objects[subject] : undefined
    const meshes: Mesh[] = []
    // What lies on the thing keeps its own look, so that it can be seen and counted.
    const others = new Set<Object3D>()
    for (const { id } of this.#world.things) {
      const place = this.#world.placeOf(id)
      const other = this.#setup.objects[id]
      if (id !== subject && place.at === 'on' && other) others.add(other)
    }
    const collect = (node: Object3D) => {
      if (node !== object && others.has(node)) return
      node.children.forEach(collect)
      if (!(node instanceof Mesh) || node instanceof InstancedMesh || node instanceof SkinnedMesh) return
      // A part that changes size would stretch its outline.
      if (!node.userData.resizes) meshes.push(node)
    }
    if (object) collect(object)
    // Far away the rim is wider, so that it still shows.
    const sight = object
      ? boundsOf(object).getCenter(new Vector3()).sub(this.#stationPose().eye)
      : new Vector3(0, 0, 1)
    const far = sight.length()
    const upright = OUTLINE_METERS * Math.max(1, far / 5)
    for (const mesh of meshes) {
      // A thing made of many small parts names a plain shape, because the parts would show through its top.
      const geometry = (mesh.userData.rim as BufferGeometry | undefined) ?? mesh.geometry
      if (!geometry.boundingBox) geometry.computeBoundingBox()
      const size = geometry.boundingBox!.getSize(new Vector3())
      const center = geometry.boundingBox!.getCenter(new Vector3())
      // The same shape, a little larger and seen from inside, shows only as a rim around the thing.
      const outline = new Mesh(geometry, material)
      const world = mesh.getWorldScale(new Vector3())
      const height = size.y * Math.abs(world.y)
      const isFlat = height > 0 && height < FLAT_METERS
      let rim = upright
      if (isFlat) {
        // A frame that lies down looks narrower the lower the eye is.
        const up = new Vector3(0, 1, 0).applyQuaternion(mesh.getWorldQuaternion(new Quaternion()))
        const slope = Math.max(Math.abs(up.dot(sight)) / far, 0.01)
        rim = MathUtils.clamp(Math.max(0.008, 0.003 * far) / slope, upright, WIDEST_FRAME)
      }
      for (const axis of ['x', 'y', 'z'] as const) {
        const extent = Math.max(size[axis] * Math.abs(world[axis]), 0.001)
        outline.scale[axis] = 1 + (2 * rim) / extent
        outline.position[axis] = center[axis] * (1 - outline.scale[axis])
      }
      // A flat thing gets a flat frame just above the table. Stretched upward, its layers would come out on top.
      if (isFlat) {
        outline.scale.y = 0.01
        outline.position.y = geometry.boundingBox!.min.y + size.y / 4
      }
      outline.raycast = () => {}
      outline.userData.outline = true
      mesh.add(outline)
      rims.push(outline)
    }
    return rims
  }

  #removeRims(rims: Mesh[]) {
    for (const outline of rims) {
      // A plain shape that only the outline uses is not in the scene, where the stage would find and free it.
      if (outline.geometry !== (outline.parent as Mesh | null)?.geometry) outline.geometry.dispose()
      outline.removeFromParent()
    }
  }

  #clearOutline() {
    this.#removeRims(this.#outlines)
    this.#outlines = []
    this.#outlined = null
  }

  /** While something is dragged: what it is, and what letting go would do. */
  #fillCarrying({ id, over }: { id: string; over: string | null }) {
    const title = document.createElement('strong')
    title.textContent = this.#nameOf(id)
    const text = document.createElement('p')
    const action = over
      ? this.#world.actionsFor(over).find(({ deed }) => deed.target === id || deed.with === id)
      : undefined
    const { name, holds } = over ? this.#world.thing(over) : { name: '' }
    text.textContent = !action
      ? 'Drag it to a marked place and let go.'
      : action.deed.action === 'place'
        ? `Let go to put it ${holds?.where ?? 'on'} the ${name}.`
        : `Let go: ${action.label}.`
    this.#bubble.classList.remove('is-short')
    this.#bubble.replaceChildren(title, text)
  }

  /** How to go on, for someone who has a thing before them and does not know what to do with it. */
  #hintFor(focus: string): string {
    const { held } = this.#world
    if (held === focus) return this.#spotsFor(held).length ? 'Choose a marked place for it.' : ''
    if (held || this.#hasDragged || !this.#canDrag(focus)) return ''
    const hasPlace = this.#world.reachable.some(
      ({ id, holds }) => id !== focus && holds && (!holds.only || holds.only.includes(focus)),
    )
    return hasPlace ? 'Drag it to its place, or pick it up first.' : ''
  }

  #fillBubble() {
    if (this.#carried) return this.#fillCarrying(this.#carried)
    const { focus } = this.#world
    const actions = focus ? this.#world.actionsFor(focus) : []
    // The model has its buttons in the picture. With the keyboard the bubble is what shows which action comes next.
    const hasButtons =
      this.#setup.orbit?.owns(focus ?? '') &&
      !(actions.length > 1 && this.#canvas.matches(':focus-visible'))
    if (!focus || !actions.length || hasButtons) {
      this.#bubble.replaceChildren()
      return
    }
    const title = document.createElement('strong')
    title.textContent = this.#nameOf(focus)
    this.#kept = actions[this.#choice]?.id
    const make = (label: string, onClick: () => void) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.tabIndex = -1
      button.textContent = label
      button.addEventListener('click', onClick)
      return button
    }
    // With many settings the list would cover the thing, so it shows one setting at a time.
    const { controls = [] } = settingsOf(actions).length ? this.#world.thing(focus) : {}
    const pages = isLong(actions, controls) ? settingsOf(actions) : []
    const now = controls.find(({ property }) => pages.includes(property) && property === this.#setting)
    this.#bubble.classList.toggle('is-short', now !== undefined)
    if (now) title.textContent = `${this.#nameOf(focus)}: ${now.name} ${this.#shown(focus, now)}`
    const buttons = actions.flatMap((action, i) => {
      const { id, label, deed } = action
      const setting = settingOf(action)
      if (now && setting && setting !== now.property) return []
      let short = label
      if (setting && now?.type === 'number')
        short = `${id.startsWith('raise.') ? 'Raise' : 'Lower'} to ${shownValue(now, Number(deed.value))}`
      if (setting && now?.type === 'choice')
        short = now.options.find(({ value }) => value === deed.value)!.label
      const button = make(short, () => {
        // The setting that was pressed is the one to go on with.
        this.#choice = i
        this.#kept = id
        this.#setting = setting ?? this.#setting
        this.#world.perform(id)
      })
      button.classList.toggle('is-chosen', i === this.#choice)
      return [button]
    })
    if (now) {
      const next = pages[(pages.indexOf(now.property) + 1) % pages.length]
      const control = controls.find(({ property }) => property === next)
      buttons.push(
        make(`Next: ${control!.name}`, () => {
          this.#setting = next
          this.#choice = actions.findIndex((action) => settingOf(action) === next)
          this.#fillBubble()
          this.#announce()
        }),
      )
    }
    // A long list needs its room, so that it does not cover the thing.
    const hint = buttons.length > MOST_WITH_HINT ? '' : this.#hintFor(focus)
    const text = document.createElement('p')
    text.textContent = hint
    this.#bubble.replaceChildren(title, ...(hint ? [text] : []), ...buttons)
  }

  /** The value of a setting in words, such as "20 °C" or "in both beakers". */
  #shown(id: string, control: Control): string {
    const value = this.#world.value(id, control.property)
    if (control.type === 'number') return shownValue(control, Number(value))
    return control.type === 'choice' ? control.options.find((option) => option.value === value)!.label : ''
  }

  // --- Per frame ---

  #startMoving() {
    const { x, y } = this.#camera.rotation
    this.#from = { eye: this.#camera.position.clone(), yaw: y, pitch: x }
    this.#travel = 0
    this.#look = { yaw: 0, pitch: 0 }
    this.#lookGoal = { yaw: 0, pitch: 0 }
  }

  #stepBack() {
    if (!this.#near) return
    this.#near = null
    this.#startMoving()
  }

  /** In front of a thing and a little above it. Null when the learner is that near already, or cannot see it. */
  #closePose(subject: string) {
    const object = this.#setup.objects[subject]
    if (!object || !shown(object) || this.#world.stationOf(subject) !== this.#world.station) return null
    const box = boundsOf(object)
    const middle = box.getCenter(new Vector3())
    const away = this.#stationPose().eye.clone().sub(middle)
    const distance = Math.max(NEAREST, box.getSize(new Vector3()).length() * 1.3)
    if (away.length() <= distance * 1.2) return null
    away.setY(0).setLength(distance * 0.75)
    away.y = distance * 0.65
    return {
      eye: away.clone().add(middle),
      yaw: Math.atan2(away.x, away.z),
      pitch: Math.atan2(-away.y, Math.hypot(away.x, away.z)),
    }
  }

  #stationPose() {
    const view = this.#setup.views[this.#world.station]
    if (!view) throw new Error(`The station "${this.#world.station}" has no view`)
    const { eye } = view
    const direction = view.target.clone().sub(eye)
    return {
      eye,
      yaw: Math.atan2(-direction.x, -direction.z),
      pitch: Math.atan2(direction.y, Math.hypot(direction.x, direction.z)),
    }
  }

  /** Turns the head part of the way toward a thing that may be out of view. */
  lookToward(subject: string): void {
    const object = this.#setup.objects[subject]
    if (!object || !this.#subjects.has(object) || this.#world.stationOf(subject) === null) return // in the hand, so always in view
    if (this.#near?.id === subject || this.#orbit?.owns(subject)) return
    this.#stepBack()
    const { eye, yaw, pitch } = this.#stationPose()
    const direction = boundsOf(object).getCenter(new Vector3()).sub(eye)
    const toYaw = Math.atan2(-direction.x, -direction.z)
    const toPitch = Math.atan2(direction.y, Math.hypot(direction.x, direction.z))
    // Half way is enough to see it, and keeps the picture calm.
    const turn = MathUtils.euclideanModulo(toYaw - yaw + Math.PI, Math.PI * 2) - Math.PI
    const part = this.#isSteady ? STEADY : 1
    const within = (angle: number, most: number) => MathUtils.clamp(angle, -most * part, most * part)
    this.#lookGoal.yaw = within(turn / 2, LOOK_YAW)
    this.#lookGoal.pitch = within((toPitch - pitch) / 2, LOOK_PITCH)
  }

  #moveCamera(delta: number, reducedMotion: boolean) {
    const camera = this.#camera
    const goal = this.#near?.pose ?? this.#stationPose()
    this.#travel = reducedMotion ? 1 : Math.min(1, this.#travel + delta / TRAVEL_SECONDS)
    const t = MathUtils.smoothstep(this.#travel, 0, 1)
    const turn = MathUtils.euclideanModulo(goal.yaw - this.#from.yaw + Math.PI, Math.PI * 2) - Math.PI
    const k = reducedMotion ? 1 : damp(delta, 12)
    this.#look.yaw += (this.#lookGoal.yaw - this.#look.yaw) * k
    this.#look.pitch += (this.#lookGoal.pitch - this.#look.pitch) * k

    camera.position.lerpVectors(this.#from.eye, goal.eye, t)
    camera.rotation.set(
      MathUtils.lerp(this.#from.pitch, goal.pitch, t) + this.#look.pitch,
      this.#from.yaw + turn * t + this.#look.yaw,
      0,
      'YXZ',
    )
    const least = this.#isSteady ? TABLE_FOV : MIN_HORIZONTAL_FOV
    const wide = Math.tan(MathUtils.degToRad(least / 2)) / camera.aspect
    const fov = MathUtils.clamp(MathUtils.radToDeg(Math.atan(wide)) * 2, this.#baseFov, MAX_VERTICAL_FOV)
    if (Math.abs(fov - camera.fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
  }

  #moveThings(delta: number, reducedMotion: boolean) {
    const world = this.#world
    for (const { id } of world.things) {
      const object = this.#setup.objects[id]
      if (object) object.visible = !world.isHidden(id) && world.placeOf(id).at !== 'worn'
    }
    if (this.#gesture) {
      this.#gesture.time += delta
      const over = this.#gesture.time >= GESTURE_SECONDS || this.#gesture.tool !== world.held
      if (over || reducedMotion) this.#gesture = null
    }
    const settled = new Set<string>()
    const move = (id: string) => {
      const movable = this.#movables.get(id)
      if (!movable || settled.has(id)) return
      settled.add(id)
      const place = world.placeOf(id)
      if (place.at === 'on') move(place.id) // a tray moves before what it carries
      const home = place.at === 'home' && this.#gesture?.tool !== id
      if (home && movable.resting) return
      const goal = this.#goalFor(id, movable)
      // What is dragged stays with the pointer.
      const k = reducedMotion ? 1 : damp(delta, this.#carried?.id === id ? 30 : 10)
      movable.now.position.lerp(goal.position, k)
      movable.now.quaternion.slerp(goal.quaternion, k)
      movable.now.scale += (goal.scale - movable.now.scale) * k
      movable.resting =
        home &&
        movable.now.position.distanceTo(goal.position) < 1e-4 &&
        movable.now.quaternion.angleTo(goal.quaternion) < 1e-3 &&
        Math.abs(movable.now.scale - goal.scale) < 1e-4
      this.#apply(id, movable)
    }
    for (const id of this.#movables.keys()) move(id)
  }

  #goalFor(id: string, { home, size, middle, underside }: Movable): Pose {
    const place = this.#world.placeOf(id)
    if (this.#carried?.id === id) {
      const { at, distance } = this.#carried
      const { clientWidth, clientHeight } = this.#canvas
      const point = new Vector3((at.x / clientWidth) * 2 - 1, 1 - (at.y / clientHeight) * 2, 0.5)
      const ray = point.unproject(this.#camera).sub(this.#camera.position).normalize()
      // A little in front of what is below it. In front of a far wall it stays within reach.
      const away = MathUtils.clamp(distance - 0.08 - size / 4, 0.4, CARRY_REACH)
      const position = ray.multiplyScalar(away).add(this.#camera.position).sub(middle)
      return { position, quaternion: home.quaternion, scale: 1 }
    }
    if (place.at === 'hand') {
      const camera = this.#camera
      const depth = 0.75
      const halfHeight = Math.tan(MathUtils.degToRad(camera.fov / 2)) * depth
      const scale = Math.min(1, HELD_SIZE / size)
      const right = Math.min(0.3, halfHeight * camera.aspect - (size * scale) / 2 - 0.02)
      const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), camera.rotation.y)
      const position = camera.localToWorld(new Vector3(right, -halfHeight * 0.55, -depth))
      position.sub(middle.clone().multiplyScalar(scale).applyQuaternion(turn))
      return { position, quaternion: turn.multiply(home.quaternion), scale }
    }
    if (place.at === 'on') {
      const slot = this.#setup.slots?.[place.id]?.[place.slot]
      if (slot) {
        slot.updateWorldMatrix(true, false)
        const position = slot.getWorldPosition(new Vector3())
        // What is in the hand is drawn smaller, and so is what it carries.
        const scale = slot.scale.x * (this.#movables.get(place.id)?.now.scale ?? 1)
        return { position, quaternion: slot.getWorldQuaternion(new Quaternion()), scale }
      }
      const holder = this.#setup.objects[place.id]
      if (holder) {
        const box = boundsOf(holder)
        const position = box.getCenter(new Vector3()).setY(box.max.y).sub(underside)
        // Without marked slots, things stand in a row along the top.
        const capacity = this.#world.thing(place.id).holds?.capacity ?? 1
        position.x += ((place.slot + 0.5) / capacity - 0.5) * (box.max.x - box.min.x)
        return { position, quaternion: home.quaternion, scale: 1 }
      }
    }
    return home
  }

  #apply(id: string, { object, baseScale, now }: Movable) {
    const position = scratch.copy(now.position)
    if (this.#gesture?.tool === id) {
      const target = this.#setup.objects[this.#gesture.target]
      if (target) {
        const reach = Math.sin((Math.PI * this.#gesture.time) / GESTURE_SECONDS)
        const center = boundsOf(target).getCenter(new Vector3())
        const near = center.lerp(this.#camera.position, 0.12) // stop just in front of it
        position.lerp(near, reach)
      }
    }
    const { parent } = object
    if (parent) {
      parent.updateWorldMatrix(true, false)
      parent.worldToLocal(position)
      parent.getWorldQuaternion(scratchTurn).invert()
      object.quaternion.copy(scratchTurn).multiply(now.quaternion)
    } else {
      object.quaternion.copy(now.quaternion)
    }
    object.position.copy(position)
    object.scale.copy(baseScale).multiplyScalar(now.scale)
    object.updateMatrixWorld(true)
  }

  #placeBubble() {
    const { focus } = this.#world
    const { clientWidth: width, clientHeight: height } = this.#canvas
    const bubble = this.#bubble
    if (!focus || !bubble.childElementCount) {
      bubble.hidden = true
      return
    }
    let x = width / 2
    let y = height - 16
    /** How far the thing reaches to the left and right on the screen. */
    let sides: [number, number] | undefined
    let isRead = false
    const object = this.#setup.objects[focus]
    if (object && shown(object)) {
      const box = boundsOf(object)
      const point = box.getCenter(new Vector3()).setY(box.max.y).project(this.#camera)
      if (Math.abs(point.z) > 1) {
        bubble.hidden = true // behind the learner
        return
      }
      x = ((point.x + 1) / 2) * width
      // What lies on a mat must stay in sight, so the list goes above its far edge and not above its middle.
      const tops = [point]
      isRead = object.userData.isRead === true
      if (this.#world.thing(focus).holds || isRead)
        for (const edge of [box.min.x, box.max.x])
          for (const far of [box.min.z, box.max.z]) {
            const corner = new Vector3(edge, box.max.y, far).project(this.#camera)
            if (Math.abs(corner.z) <= 1) tops.push(corner)
          }
      y = ((1 - Math.max(...tops.map((top) => top.y))) / 2) * height - 12
      const across = [box.min.x, box.max.x].flatMap((edge) =>
        [box.min.z, box.max.z].map((depth) => {
          const corner = new Vector3(edge, (box.min.y + box.max.y) / 2, depth).project(this.#camera)
          return ((corner.x + 1) / 2) * width
        }),
      )
      sides = [Math.min(...across) - 12, Math.max(...across) + 12]
      const room = Math.max(sides[0], width - sides[1])
      // The learner has to read what is on it. On a small screen the list beside the room has the same actions.
      if (isRead) bubble.hidden = false // or it has no size
      if (isRead && y < bubble.offsetHeight + 8 && room < bubble.offsetWidth + 8) {
        bubble.hidden = true
        return
      }
    }
    bubble.hidden = false
    // A long list does not fit above the thing and would cover it, so it goes to the side with more room.
    // A short one goes below it instead.
    if (bubble.classList.contains('is-short') && !isRead) y = height - 8
    else if (sides && y < bubble.offsetHeight + 8) {
      const [left, right] = sides
      x = width - right >= left ? right + bubble.offsetWidth / 2 : left - bubble.offsetWidth / 2
    }
    const left = MathUtils.clamp(x - bubble.offsetWidth / 2, 8, Math.max(8, width - bubble.offsetWidth - 8))
    // The words and buttons of the page stay in sight, as far as the bubble fits below them.
    const taken = this.#taken()
    const above = left < taken.width ? Math.max(taken.height, taken.strip) : taken.strip
    const least = Math.min(above + 8, height - bubble.offsetHeight - 8)
    const top = MathUtils.clamp(
      y - bubble.offsetHeight,
      Math.max(8, least),
      Math.max(8, height - bubble.offsetHeight - 8),
    )
    bubble.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
  }
}
