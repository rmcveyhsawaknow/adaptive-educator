// How a painting is made, layer by layer. No three.js here, so that the tests can read it.

/** From 0 to 1 between two moments. */
export const between = (x: number, from: number, to: number) =>
  Math.min(Math.max((x - from) / (to - from), 0), 1)

/** The layers that come one after another, from the back to the front. Each arrives between two moments of the cycle. */
export const ARRIVES = {
  canvas: [0.08, 0.17],
  size: [0.23, 0.28],
  ground: [0.3, 0.36],
  sketch: [0.42, 0.48],
  'first-paint': [0.54, 0.6],
  paint: [0.63, 0.7],
  varnish: [0.76, 0.83],
  board: [0.89, 0.95],
  frame: [0.89, 0.95],
  wire: [0.89, 0.97],
} as const

export type Layer = keyof typeof ARRIVES
export const LAYERS = Object.keys(ARRIVES) as Layer[]

/** The finished painting is taken apart at the start of the cycle, all at once. */
const APART = [0.03, 0.06] as const

/** How far a layer still is from its place, from 0 (there) to 1 (just came), and if it can be seen, from 0 to 1. */
export function layerAt(layer: Layer, phase: number) {
  const now = phase - Math.floor(phase)
  if (now < APART[1]) {
    const gone = between(now, ...APART)
    return { away: gone, seen: 1 - gone }
  }
  const [from, to] = ARRIVES[layer]
  const way = between(now, from, to)
  // It slows down before it touches the layer below
  return { away: (1 - way) ** 2, seen: between(now, from, from + 0.015) }
}

/**
 * How far above its place and in front of it a layer is at the start of its way, in meters. The layers of the picture
 * come from above, so that the one below can still be seen. The canvas comes straight from the front, because its
 * folded edges would go through the wood. When the painting is taken apart, it stays behind the paint.
 */
export function pathOf(layer: Layer, phase: number): readonly [up: number, front: number] {
  if (layer === 'board' || layer === 'wire') return [0, -0.07]
  if (layer === 'frame') return [0, 0.07]
  if (layer === 'canvas') return [0, phase - Math.floor(phase) < APART[1] ? 0 : 0.07]
  return [0.15, 0.03]
}
