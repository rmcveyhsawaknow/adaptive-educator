import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  NormalBlending,
  Points,
  PointsMaterial,
} from 'three'

const COUNT = 48
const GRAVITY = 3.2

export interface Spray {
  color: number
  /** Meters per second. Sparks fly fast, sawdust drifts. */
  speed: number
  /** Seconds each grain lasts. */
  life: number
  size: number
  glow?: boolean
}

export const SPARKS: Spray = { color: 0xffc46b, speed: 1.1, life: 0.6, size: 0.014, glow: true }
export const SAWDUST: Spray = { color: 0xe0b67c, speed: 0.45, life: 0.8, size: 0.012 }
export const FOAM: Spray = { color: 0xf7f1e3, speed: 0.22, life: 0.5, size: 0.014 }

/**
 * Small grains that fly from a point for a moment. It costs one draw call, and none at rest. The grains keep the
 * same color and never flash. Skip it when the learner asked for less motion.
 */
export class Particles {
  readonly object: Points<BufferGeometry, PointsMaterial>
  readonly #speeds = new Float32Array(COUNT * 3)
  readonly #ages = new Float32Array(COUNT)
  #spray: Spray = SPARKS
  #left = 0
  #origin: readonly [number, number, number] = [0, 0, 0]

  constructor() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(COUNT * 3), 3))
    this.object = new Points(geometry, new PointsMaterial({ transparent: true, depthWrite: false }))
    this.object.frustumCulled = false
    this.object.raycast = () => {}
    this.object.visible = false
  }

  start(spray: Spray, x: number, y: number, z: number, seconds: number): void {
    const { material } = this.object
    this.#spray = spray
    this.#origin = [x, y, z]
    this.#left = seconds
    material.color.set(spray.color)
    material.size = spray.size
    material.blending = spray.glow ? AdditiveBlending : NormalBlending
    // Spread over one lifetime, so they come as a stream and not as a burst.
    for (let i = 0; i < COUNT; i++) this.#ages[i] = -(i / COUNT) * spray.life
    this.object.visible = true
  }

  update(delta: number): void {
    if (!this.object.visible) return
    this.#left -= delta
    const position = this.object.geometry.getAttribute('position') as BufferAttribute
    let alive = false
    for (let i = 0; i < COUNT; i++) {
      const before = this.#ages[i]
      this.#ages[i] += delta
      if (this.#ages[i] < 0) {
        position.setXYZ(i, 0, -100, 0)
        continue
      }
      if (before < 0 || this.#ages[i] > this.#spray.life) {
        if (this.#left <= 0) {
          this.#ages[i] = this.#spray.life + 1
          position.setXYZ(i, 0, -100, 0)
          continue
        }
        this.#ages[i] = 0
        const angle = Math.random() * Math.PI * 2
        const speed = this.#spray.speed * (0.4 + Math.random() * 0.6)
        this.#speeds.set(
          [Math.cos(angle) * speed, speed * (0.5 + Math.random()), Math.sin(angle) * speed],
          i * 3,
        )
        position.setXYZ(i, ...this.#origin)
      }
      alive = true
      this.#speeds[i * 3 + 1] -= GRAVITY * delta
      position.setXYZ(
        i,
        position.getX(i) + this.#speeds[i * 3] * delta,
        Math.max(0.01, position.getY(i) + this.#speeds[i * 3 + 1] * delta),
        position.getZ(i) + this.#speeds[i * 3 + 2] * delta,
      )
    }
    position.needsUpdate = true
    this.object.visible = alive || this.#left > 0
  }
}
