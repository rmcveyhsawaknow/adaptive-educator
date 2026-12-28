// How the water in the beaker changes from ice to vapor and back. Lengths in millimeters, and y is the height over the
// floor of the beaker. No three.js. The parts, steps and texts are in content/models/water-beaker.json.
// The molecules lie in one flat sheet. In ice each keeps its place in a pattern of six-sided rings. In the liquid they
// push, hold on to each other and are shaken, more so when it is warm. As vapor they fly from wall to wall.

const { PI, abs, cos, cbrt, hypot, max, min, sin, sqrt } = Math

/** The inner radius of the beaker, the height of the liquid and that of the ice when all is frozen, and the lid. */
export const ROOM = { radius: 36, liquid: 42, ice: 46, lid: 92 }
export const MANY = 20
/** Molecules closer than this push each other away. */
export const NEAR = 10.3
/** The centers of two molecules never come closer than this. */
export const APART = 8
/** Bubbles of vapor, and drops at the lid. Each bubble brings up two molecules, and each drop takes some down. */
export const BUBBLES = [0.49, 0.55, 0.575] as const
export const BUBBLE = 11
export const DROPS = [-22, 0, 22] as const
export const DROP = 10.6

type Point = [x: number, y: number]
/** A turn as a quaternion: x, y, z, w. */
export type Turn = [number, number, number, number]
export interface Molecule {
  x: number
  y: number
  turn: Turn
  /** Frozen in its place, in the liquid, in a bubble or above the water, or in a drop. */
  state: 'ice' | 'liquid' | 'vapor' | 'drop'
}

const between = (phase: number, from: number, to: number) => min(1, max(0, (phase - from) / (to - from)))
const smooth = (t: number) => t * t * (3 - 2 * t)

/** The temperature in degrees Celsius. It stands still while the ice melts, while the water boils and while it freezes. */
export function temperatureAt(phase: number): number {
  const points: Point[] = [
    [0, -20],
    [0.1, 0],
    [0.3, 0],
    [0.46, 100],
    [0.64, 100],
    [0.82, 0],
    [0.96, 0],
    [1, -20],
  ]
  const next = points.findIndex(([at]) => at >= phase)
  if (next <= 0) return -20
  const [[a, low], [b, high]] = [points[next - 1]!, points[next]!]
  return low + ((phase - a) / (b - a)) * (high - low)
}
/** Heat goes in while this is 1 and leaves while it is -1. */
export const heatAt = (phase: number) => (phase < 0.64 ? 1 : -1)
/** The share of the water that is ice. */
export const frozenAt = (phase: number) =>
  phase < 0.5 ? 1 - between(phase, 0.1, 0.3) : between(phase, 0.82, 0.96)
/** The size of the block of ice, from 0 to 1. */
export const blockAt = (phase: number) => cbrt(frozenAt(phase))
/** The height of the liquid. A little less stands in the beaker while some of it is vapor. */
export const levelAt = (phase: number) =>
  ROOM.liquid * smooth(between(1 - frozenAt(phase), 0, 0.12)) -
  2 * smooth(between(phase, 0.5, 0.6)) * (1 - smooth(between(phase, 0.72, 0.78)))
/** The lowest point of the block. Ice floats with about 8% of its height above the water, once there is enough of it. */
export const bottomAt = (phase: number) =>
  max(0, levelAt(phase) - (ROOM.liquid / ROOM.ice) * ROOM.ice * blockAt(phase))

/** A bubble starts on the floor, grows, rises and opens at the surface. */
export function bubbleAt(which: number, phase: number) {
  const start = BUBBLES[which]!
  const rise = between(phase, start + 0.02, start + 0.06)
  const size = smooth(between(phase, start, start + 0.025))
  const x = [-14, 7, -15][which]!
  return {
    x: x + 2 * sin(rise * 5),
    y: BUBBLE + 1 + (levelAt(phase) - 2 * BUBBLE) * smooth(rise),
    size: phase >= start && phase < start + 0.06 ? size : 0,
    done: phase >= start + 0.06,
  }
}
/** The height of the underside of the lid, which is a little curved, at the sheet of molecules. */
export const lidAt = (x: number) => ROOM.lid + 0.4 + (6 * (x * x + 49)) / 38 ** 2
/** A drop grows under the cold lid from 0.62 on, and then falls into the water. */
export function dropAt(which: number, phase: number) {
  const [start, falls] = [0.62 + which * 0.015, 0.74 + which * 0.02]
  const fall = between(phase, falls, falls + 0.022)
  const size = phase >= start && fall < 1 ? 0.25 + 0.75 * smooth(between(phase, start, 0.715)) : 0
  const high = lidAt(DROPS[which]!) - 0.85 * DROP * size
  return {
    x: DROPS[which]!,
    y: high - (high - levelAt(phase)) * fall * fall,
    size,
    done: fall >= 1,
  }
}

const multiply = ([ax, ay, az, aw]: Turn, [bx, by, bz, bw]: Turn): Turn => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
]
const around = (axis: 0 | 1 | 2, angle: number): Turn => {
  const turn: Turn = [0, 0, 0, cos(angle / 2)]
  turn[axis] = sin(angle / 2)
  return turn
}
/** Part of the way from one turn to another. */
function toward(a: Turn, b: Turn, share: number): Turn {
  const sign = a.reduce((sum, n, i) => sum + n * b[i]!, 0) < 0 ? -1 : 1
  const mixed = a.map((n, i) => n + (sign * b[i]! - n) * share)
  const length = hypot(...mixed)
  return mixed.map((n) => n / length) as Turn
}

/** Places in the ice, seen from the middle of the block: rings of six, as in real ice. */
const SITES: { at: Point; turn: Turn }[] = (() => {
  const step = 10
  const sites: { at: Point; turn: Turn }[] = []
  for (let row = -3; row <= 3; row++)
    for (let column = -4; column <= 4; column++) {
      const x = (column + (abs(row) % 2) / 2) * step * sqrt(3)
      const y = row * 1.5 * step
      // The lower one of each pair holds its two H down to the sides. The upper one holds one H down to the lower one,
      // and one out of the sheet, where the next sheet of a real piece of ice would be
      sites.push({ at: [x, y - step / 2], turn: around(2, PI) })
      sites.push({ at: [x, y + step / 2], turn: multiply(around(1, -0.97), around(2, -2.23)) })
    }
  // Without the two upper corners
  return sites.filter(({ at: [x, y] }) => abs(x) < 33 && abs(y) < 20.5 && (y < 15 || abs(x) < 20))
})()
export const PLACES = SITES.length

/** Where each molecule is at `count` + 1 moments of one cycle. Always the same, because the chance in it is counted out. */
export function follow(count: number): Molecule[][] {
  let seed = 20261228
  const chance = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  const middle = (phase: number) => bottomAt(phase) + (ROOM.ice / 2) * blockAt(phase)
  const list = SITES.map(({ at: [x, y], turn }, i) => ({
    x,
    y: y + middle(0),
    vx: 0,
    vy: 0,
    turn,
    state: 'ice' as Molecule['state'],
    site: i as number | undefined,
    bubble: -1,
    drop: -1,
    spin: (chance() - 0.5) * 2,
    beat: chance() * 2 * PI,
  }))
  const fits = ([x, y]: Point, size: number) =>
    abs(x) < ROOM.radius * size - 1.5 && abs(y) < (ROOM.ice / 2) * size - 1.5
  const frames: Molecule[][] = []
  /** Bubbles and leaps from the surface that have begun. */
  const begun = new Set<number>()
  const inner = Math.ceil(2880 / count)
  const total = count * inner
  for (let tick = 0; tick <= total; tick++) {
    const phase = tick / total
    const [size, center, level, heat] = [
      blockAt(phase),
      middle(phase),
      levelAt(phase),
      temperatureAt(phase),
    ]
    // Melting and freezing
    for (const one of list)
      if (one.site !== undefined && phase < 0.5 && !fits(SITES[one.site]!.at, size)) {
        one.site = undefined
        one.state = 'liquid'
      }
    if (phase > 0.8)
      SITES.forEach(({ at }, site) => {
        if (!fits(at, size) || list.some((one) => one.site === site)) return
        const free = list.filter((one) => one.site === undefined)
        const far = (one: (typeof list)[number]) => hypot(one.x - at[0], one.y - at[1] - center)
        free.sort((a, b) => far(a) - far(b))
        if (free[0]) Object.assign(free[0], { site, state: 'ice' })
      })
    // Each bubble takes the two molecules that are nearest when it starts
    BUBBLES.forEach((start, which) => {
      const bubble = bubbleAt(which, phase)
      if (phase >= start && !begun.has(which)) {
        begun.add(which)
        const near = list
          .filter((one) => one.state === 'liquid' && one.bubble < 0)
          .sort((a, b) => hypot(a.x - bubble.x, a.y - bubble.y) - hypot(b.x - bubble.x, b.y - bubble.y))
        for (const one of near.slice(0, 2)) Object.assign(one, { bubble: which, state: 'vapor' })
      }
      if (bubble.done)
        for (const one of list)
          if (one.bubble === which && one.state === 'vapor' && one.vy === 0) {
            one.vx = (chance() - 0.5) * 0.5
            one.vy = 0.32
          }
    })
    // Two more leave from the surface
    ;[0.5, 0.56].forEach((start, i) => {
      if (phase < start || begun.has(10 + i)) return
      begun.add(10 + i)
      const top = list.filter((one) => one.state === 'liquid').sort((a, b) => b.y - a.y)[0]!
      Object.assign(top, { bubble: 10 + i, state: 'vapor', vx: i ? 0.2 : -0.2, vy: 0.3 })
    })
    // The cold lid catches the vapor
    if (phase > 0.63)
      for (const one of list.filter((one) => one.state === 'vapor' && one.drop < 0)) {
        const which = DROPS.findIndex(
          (_, i) =>
            phase > 0.63 + i * 0.02 && list.filter((other) => other.drop === i).length < [3, 3, 2][i]!,
        )
        if (which >= 0 && one.y > 55) one.drop = which
      }
    for (const one of list) {
      if (one.site !== undefined) {
        const { at, turn } = SITES[one.site]!
        const share = phase < 0.5 ? 1 : phase < 0.95 ? 0.012 : 0.06
        one.x += (at[0] - one.x) * share
        one.y += (at[1] + center - one.y) * share
        one.turn = toward(one.turn, turn, share)
        one.vx = one.vy = 0
        continue
      }
      const warm = 0.8 + max(0, heat) / 160
      one.turn = multiply(around(2, one.spin * 0.0045 * warm), one.turn)
      if (one.drop >= 0) {
        const drop = dropAt(one.drop, phase)
        if (drop.done) Object.assign(one, { state: 'liquid', drop: -1, bubble: 99, vx: 0, vy: 0 })
        else {
          const mates = list.filter((other) => other.drop === one.drop)
          const place = mates.indexOf(one)
          const goal: Point =
            mates.length > 2
              ? [drop.x + [-4.4, 4.4, 0][place]!, drop.y + [1.4, 1.4, -4.8][place]!]
              : [drop.x + (place ? 4.8 : -4.8), drop.y]
          const falls = phase > 0.735 + one.drop * 0.02
          const share = falls ? 0.35 : 0.035
          one.x += (goal[0] - one.x) * share
          one.y += (goal[1] - one.y) * share
          if (hypot(goal[0] - one.x, goal[1] - one.y) < 3) one.state = 'drop'
          continue
        }
      }
      if (one.state === 'vapor') {
        const bubble = one.bubble < 3 ? bubbleAt(one.bubble, phase) : undefined
        if (bubble && !bubble.done) {
          const second = list.find((other) => other.bubble === one.bubble) !== one
          one.x += (bubble.x + (second ? 4.9 : -4.9) - one.x) * 0.3
          one.y += (bubble.y + (second ? 1.5 : -1.5) - one.y) * 0.3
          one.vy = 0
          continue
        }
        for (const other of list)
          if (other !== one && other.state !== 'liquid') {
            const [dx, dy] = [one.x - other.x, one.y - other.y]
            const far = hypot(dx, dy)
            if (far < 24 && far > 0) {
              one.vx += (dx / far) * 0.02
              one.vy += (dy / far) * 0.02
            }
          }
        if (abs(one.x) > 29) one.vx = -abs(one.vx) * Math.sign(one.x)
        if (one.y > 82) one.vy = -abs(one.vy)
        if (one.y < level + 9) one.vy = abs(one.vy) + 0.01
        const speed = hypot(one.vx, one.vy) || 1
        one.vx *= 0.34 / speed
        one.vy *= 0.34 / speed
        one.x += one.vx
        one.y += one.vy
        continue
      }
      // Liquid: pushed by those too near, held by those a little farther, and shaken
      let [fx, fy] = [(chance() - 0.5) * 0.075 * warm, (chance() - 0.5) * 0.075 * warm - 0.0012]
      for (const other of list) {
        if (
          other === one ||
          (other.state === 'vapor' && other.bubble < 3 && !bubbleAt(other.bubble, phase).done)
        )
          continue
        const [dx, dy] = [one.x - other.x, one.y - other.y]
        const far = hypot(dx, dy) || 1e-3
        const force = far < NEAR ? (NEAR - far) * 0.022 : far < 14 ? -0.0011 : 0
        fx += (dx / far) * force
        fy += (dy / far) * force
      }
      for (let which = 0; which < 3; which++) {
        const bubble = bubbleAt(which, phase)
        const far = hypot(one.x - bubble.x, one.y - bubble.y) || 1e-3
        const reach = BUBBLE * bubble.size + 5.5
        if (bubble.size && far < reach) {
          fx += ((one.x - bubble.x) / far) * (reach - far) * 0.12
          fy += ((one.y - bubble.y) / far) * (reach - far) * 0.12
        }
      }
      const top = max(level, 14) - 5
      if (abs(one.x) > 30) fx -= Math.sign(one.x) * (abs(one.x) - 30) * 0.05
      if (one.y < 5) fy += (5 - one.y) * 0.05
      if (one.y > top) fy -= (one.y - top) * 0.03
      // A slow stir, so that they pass each other
      fx += -0.0016 * warm * cos((one.y / 42) * PI)
      fy += 0.0016 * warm * sin((one.x / 30) * PI) * 0.6
      one.vx = (one.vx + fx) * 0.93
      one.vy = (one.vy + fy) * 0.93
      one.x += one.vx
      one.y += one.vy
    }
    // Nobody passes through anybody. Those in the ice, in a bubble or in a drop push the others away
    const held = (one: (typeof list)[number]) =>
      (one.site !== undefined && phase < 0.5) ||
      one.state === 'drop' ||
      (one.state === 'vapor' && one.bubble < 3 && !bubbleAt(one.bubble, phase).done)
    for (let round = 0; round < 8; round++) {
      list.forEach((one, i) => {
        for (const other of list.slice(i + 1)) {
          const [dx, dy] = [one.x - other.x, one.y - other.y]
          const far = hypot(dx, dy) || 1e-3
          if (far >= APART) continue
          const [a, b] = [held(one) ? 0 : 1, held(other) ? 0 : 1]
          const push = (APART - far) / far / max(1, a + b)
          one.x += dx * push * a
          one.y += dy * push * a
          other.x -= dx * push * b
          other.y -= dy * push * b
        }
      })
      for (const one of list) {
        one.x = max(-31.5, min(31.5, one.x))
        one.y = max(4, min(ROOM.lid - 4, one.y))
      }
    }
    if (tick % inner === 0) {
      const shake = shakeAt(heat)
      frames.push(
        list.map(({ x, y, turn, state, beat }) => ({
          x: x + (state === 'ice' ? shake * sin(2 * PI * 30 * phase + beat) : 0),
          y: y + (state === 'ice' ? shake * cos(2 * PI * 26 * phase + 2 * beat) : 0),
          turn,
          state,
        })),
      )
    }
  }
  return frames
}

/** How far a molecule in the ice swings to each side. Ice at −20 °C is far from standing still. */
function shakeAt(heat: number): number {
  return 0.45 + (0.25 * (min(heat, 0) + 20)) / 20
}
