// How a wind-up clock with a pendulum turns. No three.js. The parts, steps and texts are in
// content/models/wind-up-clock.json. One cycle is 12 hours, from 12 o'clock to 12 o'clock. The dial faces along z, so
// a turn like the hands of a clock is below 0.

const { PI, sin } = Math
const TURN = 2 * PI

/** Hours in one cycle: the hour hand goes around once. */
export const HOURS = 12

/** Teeth of each wheel. Two names in a row are wheels that touch. */
export const TEETH = {
  barrel: 60,
  barrelPinion: 10,
  center: 16,
  tick: 48,
  cannon: 15,
  between: 45,
  betweenPinion: 12,
  hour: 48,
  /** The wheel with pointed teeth, which the arm holds and lets go */
  escape: 12,
}

/** The angle of the minute hand and the wheels on its shaft, when the cycle stands at `phase`, from 0 to 1. */
export const minuteAt = (phase: number) => -TURN * HOURS * phase
/** The wheel between the two hands. Wheels that touch turn in opposite directions. */
export const betweenAt = (phase: number) => (-minuteAt(phase) * TEETH.cannon) / TEETH.between
export const hourAt = (phase: number) => (-betweenAt(phase) * TEETH.betweenPinion) / TEETH.hour
/** The box with the spring. It turns the shaft of the minute hand. */
export const barrelAt = (phase: number) => (-minuteAt(phase) * TEETH.barrelPinion) / TEETH.barrel
/** The wheel with pointed teeth. */
export const tickAt = (phase: number) => (-minuteAt(phase) * TEETH.center) / TEETH.tick

/** Swings of the pendulum in one cycle, to one side and back. Each lets one tooth of the pointed wheel go by. */
export const SWINGS = (TEETH.escape * tickAt(1)) / TURN
/** How far the pendulum and the arm swing to each side. */
export const REACH = (6 * PI) / 180
export const swingAt = (phase: number) => REACH * sin(TURN * SWINGS * phase)

/** What the clock shows, in minutes after 12. */
export const minutesAt = (phase: number) => HOURS * 60 * phase
