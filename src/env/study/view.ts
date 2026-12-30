import {
  AnimationMixer,
  BackSide,
  Box3,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  Plane,
  Raycaster,
  Vector3,
  type AnimationAction,
  type Material,
  type MeshLambertMaterial,
  type Object3D,
} from 'three'
import { boundsOf } from './bounds'
import type { StudyModel } from '../../schema/content'
import type { Finishes, Surface } from './finish'
import { look, shellOf, toward, type Shell } from './model'
import { Sight } from './sight'

// Draws a study model in its views. It knows nothing about any one model: the file from art/study/ has one object for
// each part, and this file fades, cuts and dims them by the rules in model.ts.

/** The flat color of cut faces (docs/design/art-direction.md). */
const SECTION = { machine: 0xe0694f, living: 0xb0584f, other: 0xe0694f }

interface Drawn {
  mesh: Mesh
  material: Material & { opacity: number }
  /** The opacity of the surface itself, such as 0.5 for oil. */
  own: number
  /** How much of it is there before others are made pale, so that a pale part can still be picked. */
  there: number
  /** Fills the cut face of a part that is cut. */
  cap?: Mesh
}

const AXIS = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) }
/** The color that marks the highlighted thing everywhere, and how much of it a part takes. */
const HIGHLIGHT = 0xffd23f
const GLOW = 0.22
/** How much of that the whole model gets. More would change the colors that the words speak of. */
const WHOLE = 0.3
const TINT = new Color(HIGHLIGHT)
/** Below this a part does not take the pointer, throw a shadow or show its cut face. */
const FAINT = 0.3
/** The model is on this layer too, so that a close-up can leave out the room. */
export const MODEL_LAYER = 1

/**
 * What turns the color that the skin was made with into another. The corners of the shapes hold that color, darker in
 * the folds, so the brightest corner has it pure.
 */
function tintFor(skin: number, drawn: readonly Drawn[]): Color {
  const made = new Color(0, 0, 0)
  const corner = new Color()
  for (const { mesh } of drawn) {
    const colors = mesh.geometry.getAttribute('color')
    for (let i = 0; i < colors.count; i++) {
      corner.fromBufferAttribute(colors, i)
      made.setRGB(Math.max(made.r, corner.r), Math.max(made.g, corner.g), Math.max(made.b, corner.b))
    }
  }
  const tint = new Color(skin)
  return tint.setRGB(tint.r / made.r, tint.g / made.g, tint.b / made.b)
}

export class StudyModelView {
  readonly object = new Group()
  /** One for each part. They stay when the shapes change, so the room can keep pointing at them. */
  readonly parts: Readonly<Record<string, Group>>
  /** Around the model as it stands at rest, in its own coordinates. Empty until it has shapes. */
  readonly bounds = new Box3()
  readonly #model: StudyModel
  #mixer: AnimationMixer | undefined
  #cycle: AnimationAction | undefined
  #drawn = new Map<string, Drawn[]>()
  /** Finds places for the labels. Made when labels are first asked for. */
  #sight: Sight | undefined
  /** A change of view is under way. */
  #isMoving = false
  readonly #plane = new Plane()
  readonly #local = new Plane()
  /** How far the cut plane has to travel from outside the model to its place. */
  #travel = 1
  #shell: Shell
  #view = 'complete'
  #picked: string | undefined
  #focused: string | undefined
  #step = 0
  /** The color of the skin that was chosen. */
  #skin: number | undefined
  #dirty = true
  #looks = 0

  /** The renderer needs `localClippingEnabled`, or the cutaway view looks like the complete one. */
  constructor(model: StudyModel) {
    this.#model = model
    this.#shell = shellOf(model, 'complete')
    this.parts = Object.fromEntries(
      model.parts.map(({ id }) => {
        const group = new Group()
        group.name = id
        return [id, group]
      }),
    )
    this.object.add(...Object.values(this.parts))
    const { axis, keeps } = model.cut
    this.#local.normal.copy(AXIS[axis]).multiplyScalar(keeps)
  }

  /** Takes the shapes of the model, in place of those it had. `scene` is taken apart, so give a clone of a shared one. */
  dress(scene: Object3D, finishes: Finishes): void {
    const { kind, id, cut, parts } = this.#model
    const objects = new Map<string, Object3D>()
    scene.traverse((node) => {
      const name = (node.userData.name ?? node.name) as string
      if (!objects.has(name)) objects.set(name, node)
    })
    for (const part of parts)
      if (!objects.has(part.id))
        throw new Error(`The model "${id}" has no object for its part "${part.id}"`)
    this.bounds.copy(boundsOf(scene))
    this.#undress()
    for (const part of parts) {
      const object = this.parts[part.id].add(...objects.get(part.id)!.children)
      const list: Drawn[] = []
      const made = new Map<string, Drawn['material']>()
      object.traverse((child) => {
        if (!(child instanceof Mesh)) return
        const surface = (child.material as Material).name as Surface
        if (!made.has(surface)) made.set(surface, finishes.make(surface) as Drawn['material'])
        const material = (child.material = made.get(surface)!)
        child.receiveShadow = finishes.solid(surface)
        child.userData.part = part.id
        // It glows instead of getting an outline, which would not follow its motion.
        child.userData.resizes = true
        const drawn: Drawn = { mesh: child, material, own: material.opacity, there: 1 }
        const shell = part.layer === 'shell'
        if (shell || part.cut) {
          material.clippingPlanes = [this.#plane]
          // What is cut away throws no shadow on what it hid.
          material.clipShadows = true
          // What fills the shell, such as oil, shows its own color where it is cut. So do clear shells, such as glass
          // and water, because red would hide that one can see through them, and things that glow, such as lava.
          // Where a model has faces of its own at the cut, red would only show as thin lines along its edges.
          const plain = shell && !cut.faces && !material.transparent && surface !== 'spark'
          const cap = new Mesh(
            child.geometry,
            new MeshBasicMaterial({
              color: plain ? SECTION[kind] : 0xffffff,
              vertexColors: !plain,
              side: BackSide,
              clippingPlanes: [this.#plane],
            }),
          )
          cap.morphTargetInfluences = child.morphTargetInfluences
          cap.morphTargetDictionary = child.morphTargetDictionary
          cap.frustumCulled = child.frustumCulled
          cap.visible = false
          // Rays look at hidden meshes too, which would cost as much as the part itself.
          cap.raycast = (ray, hits) => {
            if (cap.visible) Mesh.prototype.raycast.call(cap, ray, hits)
          }
          cap.userData.part = part.id
          cap.userData.resizes = true
          drawn.cap = cap
        }
        list.push(drawn)
      })
      // Added afterwards, so the walk above does not meet them.
      for (const { mesh, cap } of list) if (cap) mesh.add(cap)
      this.#drawn.set(part.id, list)
      for (const { mesh, cap } of list) for (const node of [mesh, cap]) node?.layers.enable(MODEL_LAYER)
    }
    this.#paint()
    const [clip] = scene.animations
    if (clip) {
      this.#mixer = new AnimationMixer(this.object)
      this.#cycle = this.#mixer.clipAction(clip)
      this.#cycle.play()
    }
    const far = this.bounds[cut.keeps > 0 ? 'min' : 'max'][cut.axis]
    this.#travel = Math.abs(far - cut.at) + 0.01
    this.#dirty = true
  }

  /** A number that changes with every change of how the model looks, except its motion. */
  get looks(): number {
    return this.#looks
  }

  /** Whether the places for the labels were found for this `pose`, and no earlier one. */
  hasLooked(pose: string): boolean {
    return this.#sight?.isDone(pose) ?? false
  }

  set(view: string): void {
    if (view === this.#view) return
    this.#view = view
    this.#dirty = true
  }

  /** The part that stays solid while the others step back, or none. */
  pick(part: string | undefined): void {
    if (part === this.#picked) return
    this.#picked = part
    this.#dirty = true
  }

  /** The step of the process whose parts stay solid, counted from 1, or 0 for none. */
  step(step: number): void {
    if (step === this.#step) return
    this.#step = step
    this.#dirty = true
  }

  /** Gives the skin of a person another color, or the one it was made with. Lighter and darker places in it stay. */
  color(skin: number | undefined): void {
    if (skin === this.#skin) return
    this.#skin = skin
    this.#paint()
    this.#looks++
  }

  #paint(): void {
    if (!this.#model.person) return
    const skins = [...this.#drawn.values()].flat().filter(({ material }) => material.name === 'skin')
    const tint = this.#skin === undefined ? undefined : tintFor(this.#skin, skins)
    for (const { material } of skins)
      (material as Material as MeshLambertMaterial).color.copy(tint ?? new Color(0xffffff))
  }

  /** Makes a part, or the whole model, glow a little, because the learner points at it. */
  focus(part: string | 'whole' | undefined): void {
    if (part === this.#focused) return
    this.#glow(this.#focused, 0)
    this.#glow(part, GLOW)
    this.#focused = part
    this.#looks++
  }

  #glow(part: string | undefined, share: number): void {
    const isWhole = part === 'whole'
    const drawn = isWhole ? [...this.#drawn.values()].flat() : (this.#drawn.get(part ?? '') ?? [])
    for (const { material } of drawn) {
      const { emissive } = material as Partial<MeshLambertMaterial>
      if (emissive) emissive.setHex(HIGHLIGHT).multiplyScalar(isWhole ? share * WHOLE : share)
      // Gas and flames have no light on them that could be added to, so they take on some of the color itself. Their
      // own color tells whether they are fresh, burning or burnt, so it stays when the whole model is pointed at.
      else
        (material as Material as MeshBasicMaterial).color
          .setHex(0xffffff)
          .lerp(TINT, share && !isWhole ? 0.35 : 0)
    }
  }

  /** Whether a point of this mesh can be seen, so the pointer can hit it. */
  shows(mesh: Object3D, point: Vector3): boolean {
    const drawn = this.#drawn
      .get(mesh.userData.part as string)
      ?.find((entry) => entry.mesh === mesh || entry.cap === mesh)
    if (!drawn || drawn.there < Math.min(FAINT, drawn.own)) return false
    // A cut face is there only while it is drawn, and the raycaster does not look at that.
    if (mesh === drawn.cap && !drawn.cap.visible) return false
    return !(drawn.cap?.visible && this.#plane.distanceToPoint(point) < 0)
  }

  /** Whether a part is there to be looked at in this view, from the outside or through the shell. */
  isOpen(part: string): boolean {
    const { layer } = this.#model.parts.find(({ id }) => id === part)!
    if (layer === 'inside' && this.#view === 'complete') return false
    return (this.#drawn.get(part) ?? []).some(({ there, own }) => there >= Math.min(FAINT, own))
  }

  /**
   * A place on each of these parts that can be seen from the eye, in the room. It is looked for again after `pose` has
   * changed, a little in each frame. A part that is hidden behind others has none.
   */
  anchors(parts: readonly string[], eye: Vector3, pose: string): Map<string, Vector3> {
    if (!this.#drawn.size) return new Map()
    // The model may have been turned in this frame, and its parts follow only when it is drawn.
    this.object.updateWorldMatrix(true, true)
    this.#sight ??= this.#look()
    if (!this.#isMoving) this.#sight.look(eye, pose)
    return new Map(
      parts.flatMap((part) => {
        const at = this.#sight!.of(part)
        return at ? [[part, at]] : []
      }),
    )
  }

  /** Whether a mesh went pale for a step. The learner looks through it at the parts of the step. */
  #isAside(mesh: Mesh): boolean {
    if (!this.#step || this.#picked) return false
    const part = this.#model.parts.find(({ id }) => id === mesh.userData.part)!
    return look(this.#model, part, this.#shell, { step: this.#step }).pale
  }

  #look(): Sight {
    const meshes = new Map([...this.#drawn].map(([part, list]) => [part, list.map(({ mesh }) => mesh)]))
    const middle = this.bounds.getCenter(new Vector3()).applyMatrix4(this.object.matrixWorld)
    const radius = this.bounds.getSize(new Vector3()).length() / 2
    return new Sight(
      meshes,
      middle,
      radius,
      (mesh, place) => this.shows(mesh, place) && !this.#isAside(mesh),
    )
  }

  /** The part under the pointer. A clear shell, and what is cut away at that spot, are not hit. */
  hit(raycaster: Raycaster): string | undefined {
    return raycaster
      .intersectObject(this.object, true)
      .find(({ object, point }) => this.shows(object, point))?.object.userData.part as string | undefined
  }

  /** `phase` is where the process stands, from 0 to 1 through one cycle. */
  update(delta: number, still: boolean, phase?: number): void {
    if (phase !== undefined && this.#cycle) {
      // The end of a cycle is its start.
      this.#cycle.time = phase % 1
      this.#mixer!.update(0)
    }
    const goal = shellOf(this.#model, this.#view)
    const { opacity, cut, off } = this.#shell
    const moving = (this.#isMoving = opacity !== goal.opacity || cut !== goal.cut || off !== goal.off)
    if (moving) this.#shell = toward(this.#shell, goal, delta, still)
    // The plane is kept in the room's coordinates, and the model may have been turned.
    this.object.updateWorldMatrix(true, false)
    const { at, keeps } = this.#model.cut
    this.#local.constant = -keeps * (at - keeps * (1 - this.#shell.cut) * this.#travel)
    this.#plane.copy(this.#local).applyMatrix4(this.object.matrixWorld)
    if (!moving && !this.#dirty) return
    this.#dirty = false
    this.#looks++
    for (const part of this.#model.parts) {
      const { opacity, cut } = look(this.#model, part, this.#shell, {
        picked: this.#picked,
        step: this.#step,
      })
      const whole = look(this.#model, part, this.#shell).opacity
      for (const drawn of this.#drawn.get(part.id) ?? []) {
        const { mesh, material, own, cap } = drawn
        drawn.there = own * whole
        const value = own * opacity
        const solid = value >= 0.999
        mesh.visible = value > 0
        if (material.transparent === solid) material.needsUpdate = true
        material.transparent = !solid
        material.opacity = value
        // A see-through part must not hide what is behind it.
        material.depthWrite = solid
        mesh.renderOrder = solid ? 0 : 1
        mesh.castShadow = solid
        if (cap) {
          cap.visible = cut > 0 && opacity > FAINT
          const fill = cap.material as MeshBasicMaterial
          fill.transparent = !solid
          fill.opacity = value
        }
      }
    }
  }

  #undress(): void {
    this.#mixer?.stopAllAction()
    this.#mixer = this.#cycle = undefined
    for (const list of this.#drawn.values())
      for (const { cap } of list) (cap?.material as Material | undefined)?.dispose()
    this.#drawn = new Map()
    this.#sight = undefined
    this.#focused = undefined
    for (const part of Object.values(this.parts)) part.clear()
  }

  /** The shapes belong to the asset cache and the materials to the finishes, so neither is freed here. */
  dispose(): void {
    this.#undress()
  }
}
