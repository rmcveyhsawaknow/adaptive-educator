import { PointLight, type Scene, type Vector3 } from 'three'

// A room has a lamp above its table. Next to a tall model that burns a bright spot into it, and an upright front gets
// little of it. So while the learner is at a study model, that lamp stands in front of it, further away than the model
// is large, where it lights every height about the same.

/** From the middle of the model: a little to the right, above, and toward the learner. In meters. */
const FROM = [0.7, 0.8, 1.7] as const
/** How much farther it stands for each meter of the model's radius. */
const MORE = 1.5
/** The light that reaches the middle of the model: the strength of the lamp by the square of its distance. */
const LIGHT = 1.3

export class StudyLamp {
  readonly #scene: Scene
  /** The lamp that stands in front of the model now, and how the room had it. */
  #lamp: PointLight | undefined
  #home: PointLight | undefined

  constructor(scene: Scene) {
    this.#scene = scene
  }

  /**
   * Takes the lamp that lights the model most. `radius` is that of the model around `center`. Call it in every frame,
   * after the room, and `leave` before the room. The room may then move its lamps or make new ones at any time.
   */
  come(center: Vector3, radius: number): void {
    this.leave()
    const lightOf = (lamp: PointLight) => lamp.intensity / lamp.position.distanceToSquared(center)
    for (const child of this.#scene.children)
      if (child instanceof PointLight && child.intensity > 0)
        if (!this.#lamp || lightOf(child) > lightOf(this.#lamp)) this.#lamp = child
    const lamp = this.#lamp
    if (!lamp) return
    this.#home = new PointLight(0, lamp.intensity, lamp.distance)
    this.#home.position.copy(lamp.position)
    lamp.position
      .set(...FROM)
      .multiplyScalar(1 + radius * MORE)
      .add(center)
    const distance = lamp.position.distanceTo(center)
    lamp.intensity = LIGHT * distance ** 2
    lamp.distance = distance * 3
  }

  /** Puts it back to where the room has it. */
  leave(): void {
    if (!this.#lamp || !this.#home) return
    this.#lamp.position.copy(this.#home.position)
    this.#lamp.intensity = this.#home.intensity
    this.#lamp.distance = this.#home.distance
    this.#lamp = this.#home = undefined
  }
}
