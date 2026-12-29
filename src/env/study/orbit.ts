import type { Orbit } from '../interaction/view'

// Turning a study model on its stand and coming closer to it. No three.js here. `place.ts` moves the model and the
// learner by it.

/** How far the learner can look at it from below and from above, in radians. */
const LOWEST = -0.3
const HIGHEST = 1.2
const CLOSEST = 3
/** One press of a button turns it this far, in radians: once around in twelve. */
const TURN_STEP = Math.PI / 6
const ZOOM_STEP = 1.5

export interface Pose {
  /** How far it was turned from its first position. */
  turn: number
  /** From how far above the learner looks at it. */
  tilt: number
  /** How many times larger it is than at first. */
  zoom: number
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export class StudyOrbit implements Orbit {
  readonly #start: Pose
  readonly #isActive: () => boolean
  readonly #owns: (subject: string) => boolean
  readonly now: Pose
  /** From how far below the learner can look at it, when a stand is in the way sooner than usual. */
  #lowest = LOWEST
  #goal: Pose

  constructor(tilt: number, isActive: () => boolean, owns: (subject: string) => boolean) {
    this.#start = { turn: 0, tilt, zoom: 1 }
    this.now = { ...this.#start }
    this.#goal = { ...this.#start }
    this.#isActive = isActive
    this.#owns = owns
  }

  set lowest(tilt: number) {
    this.#lowest = Math.max(LOWEST, tilt)
  }

  get active(): boolean {
    return this.#isActive()
  }

  owns(subject: string): boolean {
    return this.#owns(subject)
  }

  /** The model follows the finger, so its front goes where the finger goes. */
  turn(yaw: number, pitch: number): void {
    this.#goal.turn += yaw
    this.#goal.tilt = clamp(this.#goal.tilt + pitch, this.#lowest, HIGHEST)
  }

  canZoom(by: number): boolean {
    if (!this.active) return false
    return by === 1 || (by > 1 ? this.#goal.zoom < CLOSEST : this.#goal.zoom > 1)
  }

  zoom(by: number): void {
    this.#goal.zoom = clamp(this.#goal.zoom * by, 1, CLOSEST)
  }

  /** What the buttons do. */
  step(move: 'left' | 'right' | 'up' | 'down' | 'closer' | 'back'): void {
    if (move === 'left') this.turn(-TURN_STEP, 0)
    if (move === 'right') this.turn(TURN_STEP, 0)
    if (move === 'up') this.turn(0, TURN_STEP / 2)
    if (move === 'down') this.turn(0, -TURN_STEP / 2)
    if (move === 'closer') this.zoom(ZOOM_STEP)
    if (move === 'back') this.zoom(1 / ZOOM_STEP)
  }

  /** Back to how it stood at first, the short way round. */
  reset(): void {
    const round = Math.PI * 2
    const turns = Math.round(this.now.turn / round) * round
    this.#goal = { ...this.#start }
    this.now.turn -= turns
  }

  /** With less motion it is there at once. */
  update(delta: number, still: boolean): void {
    const k = still ? 1 : 1 - Math.exp(-delta * 10)
    for (const key of ['turn', 'tilt', 'zoom'] as const)
      this.now[key] += (this.#goal[key] - this.now[key]) * k
  }
}
