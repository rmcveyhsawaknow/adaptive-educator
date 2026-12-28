import {
  AnimationMixer,
  BackSide,
  Box3,
  Group,
  Mesh,
  MeshBasicMaterial,
  Plane,
  Vector3,
  type AnimationAction,
  type Material,
  type MeshLambertMaterial,
  type Object3D,
  type Raycaster,
} from 'three'
import type { StudyModel } from '../../schema/content'
import type { Finishes, Surface } from './finish'
import { look, shellOf, toward, type Shell } from './model'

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
/** Below this a part does not take the pointer, throw a shadow or show its cut face. */
const FAINT = 0.3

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
  readonly #plane = new Plane()
  readonly #local = new Plane()
  /** How far the cut plane has to travel from outside the model to its place. */
  #travel = 1
  #shell: Shell
  #view = 'complete'
  #picked: string | undefined
  #focused: string | undefined
  #step = 0
  #dirty = true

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
    this.bounds.setFromObject(scene)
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
          // What fills the shell, such as oil, shows its own color where it is cut.
          const cap = new Mesh(
            child.geometry,
            new MeshBasicMaterial({
              color: shell ? SECTION[kind] : 0xffffff,
              vertexColors: !shell,
              side: BackSide,
              clippingPlanes: [this.#plane],
            }),
          )
          cap.morphTargetInfluences = child.morphTargetInfluences
          cap.morphTargetDictionary = child.morphTargetDictionary
          cap.frustumCulled = child.frustumCulled
          cap.visible = false
          cap.userData.part = part.id
          cap.userData.resizes = true
          drawn.cap = cap
        }
        list.push(drawn)
      })
      // Added afterwards, so the walk above does not meet them.
      for (const { mesh, cap } of list) if (cap) mesh.add(cap)
      this.#drawn.set(part.id, list)
    }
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

  /** Makes a part, or the whole model, glow a little, because the learner points at it. */
  focus(part: string | 'whole' | undefined): void {
    if (part === this.#focused) return
    this.#glow(this.#focused, 0)
    this.#glow(part, GLOW)
    this.#focused = part
  }

  #glow(part: string | undefined, share: number): void {
    const drawn = part === 'whole' ? [...this.#drawn.values()].flat() : (this.#drawn.get(part ?? '') ?? [])
    for (const { material } of drawn) {
      const { emissive } = material as Partial<MeshLambertMaterial>
      if (emissive) emissive.setHex(HIGHLIGHT).multiplyScalar(share)
      // Gas and flames have no light on them that could be added to, so they take on the color itself.
      else (material as Material as MeshBasicMaterial).color.setHex(share ? HIGHLIGHT : 0xffffff)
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
    const moving = opacity !== goal.opacity || cut !== goal.cut || off !== goal.off
    if (moving) this.#shell = toward(this.#shell, goal, delta, still)
    // The plane is kept in the room's coordinates, and the model may have been turned.
    this.object.updateWorldMatrix(true, false)
    const { at, keeps } = this.#model.cut
    this.#local.constant = -keeps * (at - keeps * (1 - this.#shell.cut) * this.#travel)
    this.#plane.copy(this.#local).applyMatrix4(this.object.matrixWorld)
    if (!moving && !this.#dirty) return
    this.#dirty = false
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
    this.#focused = undefined
    for (const part of Object.values(this.parts)) part.clear()
  }

  /** The shapes belong to the asset cache and the materials to the finishes, so neither is freed here. */
  dispose(): void {
    this.#undress()
  }
}
