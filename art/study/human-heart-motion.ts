// When the parts of the heart squeeze and its valves open, through one beat. No shapes here, so tests can check it.
// The order follows "How the Heart Beats" by the National Heart, Lung, and Blood Institute.

const smooth = (from: number, to: number, at: number) => {
  const t = Math.min(1, Math.max(0, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export interface Beat {
  /** How hard the atria squeeze, from 0 to 1. */
  atria: number
  /** How hard the ventricles squeeze. */
  ventricles: number
  /** How far the valves between the atria and the ventricles are open. */
  inlets: number
  /** How far the valves on the way out are open. */
  outlets: number
}

/** `phase` runs from 0 to 1 through one beat. */
export function beat(phase: number): Beat {
  const at = phase % 1
  return {
    atria: smooth(0.46, 0.55, at) - smooth(0.58, 0.67, at),
    ventricles: smooth(0.62, 0.8, at) - smooth(0.85, 1, at),
    inlets: 1 - smooth(0.6, 0.645, at) + smooth(0.955, 1, at),
    outlets: smooth(0.67, 0.72, at) - smooth(0.86, 0.91, at),
  }
}
