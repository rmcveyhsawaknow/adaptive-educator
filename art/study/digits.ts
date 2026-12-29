// Digits for the scales and dials of study models, drawn with short bars.
import { BoxGeometry, PlaneGeometry, type BufferGeometry } from 'three'
import type { Tier } from './kit.ts'

const { atan2, hypot } = Math

/** Lines of the ten digits in a box that is 1 high. */
const DIGITS: Record<string, readonly (readonly [number, number])[]> = {
  '0': [
    [0.3, 1],
    [0.06, 0.8],
    [0.06, 0.2],
    [0.3, 0],
    [0.54, 0.2],
    [0.54, 0.8],
    [0.3, 1],
  ],
  '1': [
    [0.1, 0.78],
    [0.34, 1],
    [0.34, 0],
  ],
  '2': [
    [0.05, 0.78],
    [0.2, 1],
    [0.42, 1],
    [0.55, 0.8],
    [0.5, 0.56],
    [0.05, 0],
    [0.57, 0],
  ],
  '3': [
    [0.05, 0.86],
    [0.28, 1],
    [0.53, 0.86],
    [0.5, 0.62],
    [0.24, 0.53],
    [0.53, 0.42],
    [0.55, 0.16],
    [0.28, 0],
    [0.04, 0.14],
  ],
  '4': [
    [0.42, 0],
    [0.42, 1],
    [0.02, 0.32],
    [0.6, 0.32],
  ],
  '5': [
    [0.52, 1],
    [0.12, 1],
    [0.08, 0.55],
    [0.36, 0.62],
    [0.56, 0.42],
    [0.52, 0.14],
    [0.28, 0],
    [0.04, 0.12],
  ],
  '6': [
    [0.48, 0.96],
    [0.2, 0.76],
    [0.06, 0.4],
    [0.1, 0.1],
    [0.32, 0],
    [0.54, 0.14],
    [0.54, 0.4],
    [0.32, 0.54],
    [0.08, 0.36],
  ],
  '7': [
    [0.04, 1],
    [0.56, 1],
    [0.22, 0],
  ],
  '8': [
    [0.3, 0.54],
    [0.08, 0.7],
    [0.12, 0.93],
    [0.3, 1],
    [0.48, 0.93],
    [0.52, 0.7],
    [0.3, 0.54],
    [0.05, 0.32],
    [0.1, 0.08],
    [0.3, 0],
    [0.5, 0.08],
    [0.55, 0.32],
    [0.3, 0.54],
  ],
  '9': [
    [0.12, 0.04],
    [0.4, 0.24],
    [0.54, 0.6],
    [0.5, 0.9],
    [0.28, 1],
    [0.06, 0.86],
    [0.06, 0.6],
    [0.28, 0.46],
    [0.52, 0.64],
  ],
}

/**
 * The bars of a number, `tall` meters high, with the middle of its left side at `x`, `y`, facing along z at `z`. On the
 * low tier a bar is only the face that shows, to save triangles.
 */
export function numberBars(
  tier: Tier,
  text: string,
  { x, y, z, tall, thick }: { x: number; y: number; z: number; tall: number; thick: number },
): BufferGeometry[] {
  return text.split('').flatMap((digit, place) => {
    const points = DIGITS[digit]!.map(
      ([a, b]) => [x + (a + place * 0.74) * tall, y + (b - 0.5) * tall] as const,
    )
    return points.slice(1).map(([bx, by], i) => {
      const [ax, ay] = points[i]!
      const long = hypot(bx - ax, by - ay) + thick * 0.9
      const bar = tier === 'low' ? new PlaneGeometry(long, thick) : new BoxGeometry(long, thick, 0.0006)
      return bar.rotateZ(atan2(by - ay, bx - ax)).translate((ax + bx) / 2, (ay + by) / 2, z + i * 0.00002)
    })
  })
}
