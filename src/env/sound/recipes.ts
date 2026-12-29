// What the rooms sound like, as plain numbers. Every sound is made on the device from noise and tones, so there is
// nothing to download and nothing to license. `player.ts` plays them.
import type { EnvironmentId } from '../../engine/environment'
import type { Outcome, World } from '../interaction/world'
import { soundOf } from './pitch'

/** One short sound inside an effect. */
export interface Burst {
  /** Seconds after the start of the effect. */
  at: number
  /** Noise through a filter around `hz`, or a clean tone. */
  type: 'noise' | 'sine' | 'triangle'
  hz: number
  /** Where the pitch slides to. */
  to?: number
  /** How narrow the filter for noise is. */
  q?: number
  /** From 0 to 1. */
  gain: number
  attack: number
  decay: number
}

export interface Effect {
  /** Shown as a caption. Small sounds that only repeat what the screen says have none. */
  caption?: string
  bursts: readonly Burst[]
}

const many = (count: number, burst: (i: number) => Burst): Burst[] =>
  Array.from({ length: count }, (_, i) => burst(i))

export const EFFECTS = {
  lift: { bursts: [{ at: 0, type: 'noise', hz: 900, gain: 0.12, attack: 0.02, decay: 0.09 }] },
  knock: {
    bursts: [
      { at: 0, type: 'sine', hz: 190, to: 90, gain: 0.5, attack: 0.002, decay: 0.1 },
      { at: 0, type: 'noise', hz: 1400, gain: 0.16, attack: 0.002, decay: 0.04 },
    ],
  },
  click: {
    bursts: [
      { at: 0, type: 'noise', hz: 2600, q: 3, gain: 0.35, attack: 0.001, decay: 0.03 },
      { at: 0.05, type: 'noise', hz: 1700, q: 3, gain: 0.2, attack: 0.001, decay: 0.03 },
    ],
  },
  rustle: {
    bursts: many(3, (i) => ({
      at: i * 0.11,
      type: 'noise',
      hz: 2400 + i * 400,
      gain: 0.12,
      attack: 0.04,
      decay: 0.12,
    })),
  },
  steps: {
    bursts: many(3, (i) => ({
      at: i * 0.34,
      type: 'noise',
      hz: 220,
      q: 1.5,
      gain: 0.4,
      attack: 0.005,
      decay: 0.09,
    })),
  },
  pencil: {
    caption: 'Pencil scratching',
    bursts: many(3, (i) => ({
      at: i * 0.16,
      type: 'noise',
      hz: 3800,
      q: 2,
      gain: 0.16,
      attack: 0.03,
      decay: 0.11,
    })),
  },
  saw: {
    caption: 'Sawing',
    bursts: many(6, (i) => ({
      at: i * 0.27,
      type: 'noise',
      hz: i % 2 ? 1500 : 2300,
      q: 1.6,
      gain: i % 2 ? 0.22 : 0.34,
      attack: 0.06,
      decay: 0.18,
    })),
  },
  hammer: {
    caption: 'Hammering',
    bursts: [0, 0.38, 0.76, 1.14].flatMap((at, i): Burst[] => [
      { at, type: 'triangle', hz: 640 + i * 70, to: 420, gain: 0.35, attack: 0.001, decay: 0.12 },
      { at, type: 'noise', hz: 2900, gain: 0.3, attack: 0.001, decay: 0.05 },
    ]),
  },
  weld: {
    caption: 'Welding crackle',
    bursts: [
      { at: 0, type: 'noise', hz: 700, gain: 0.14, attack: 0.05, decay: 1.7 },
      ...many(30, (i) => ({
        at: i * 0.055 + (i % 3) * 0.012,
        type: 'noise',
        hz: 2600 + ((i * 7) % 5) * 500,
        q: 1.2,
        gain: 0.14 + ((i * 3) % 4) * 0.05,
        attack: 0.002,
        decay: 0.03,
      })),
    ],
  },
  brush: {
    caption: 'Brushing metal',
    bursts: many(5, (i) => ({
      at: i * 0.2,
      type: 'noise',
      hz: 5200,
      gain: 0.2,
      attack: 0.04,
      decay: 0.13,
    })),
  },
  ratchet: {
    caption: 'Wrench clicking',
    bursts: many(7, (i) => ({
      at: i * 0.09,
      type: 'noise',
      hz: 3100,
      q: 5,
      gain: 0.35,
      attack: 0.001,
      decay: 0.025,
    })),
  },
  pour: {
    caption: 'Pouring',
    bursts: many(9, (i) => ({
      at: i * 0.11,
      type: 'sine',
      hz: 420 + ((i * 5) % 4) * 90 + i * 25,
      to: 700 + i * 30,
      gain: 0.1,
      attack: 0.02,
      decay: 0.1,
    })),
  },
  fizz: {
    caption: 'Fizzing',
    bursts: [{ at: 0, type: 'noise', hz: 6500, q: 0.8, gain: 0.22, attack: 0.1, decay: 2.2 }],
  },
  stop: {
    bursts: [
      { at: 0, type: 'triangle', hz: 330, gain: 0.25, attack: 0.01, decay: 0.2 },
      { at: 0.2, type: 'triangle', hz: 247, gain: 0.25, attack: 0.01, decay: 0.3 },
    ],
  },
  page: { bursts: [{ at: 0, type: 'noise', hz: 3000, to: 1500, gain: 0.2, attack: 0.09, decay: 0.2 }] },
  bird: {
    bursts: many(3, (i) => ({
      at: i * 0.17,
      type: 'sine',
      hz: 2700 + i * 250,
      to: 3500,
      gain: 0.12,
      attack: 0.02,
      decay: 0.09,
    })),
  },
} satisfies Record<string, Effect>

export type EffectId = keyof typeof EFFECTS

/** A steady sound of a room. */
export interface Layer {
  /** Noise below `hz`, or a low tone such as a fan. */
  type: 'noise' | 'hum'
  hz: number
  gain: number
  /** Gets louder and softer again, like wind. `seconds` is one round. */
  swell?: { seconds: number; depth: number }
}

export interface Ambience {
  layers: readonly Layer[]
  /** Heard once in a while, never at a fixed time, and not while the room is calm. */
  sometimes?: { effect: EffectId; gain: number; every: readonly [number, number] }
}

export const AMBIENCE: Record<EnvironmentId, Ambience> = {
  'study-nook': {
    layers: [{ type: 'noise', hz: 420, gain: 0.1, swell: { seconds: 11, depth: 0.4 } }],
    sometimes: { effect: 'bird', gain: 0.25, every: [14, 32] },
  },
  classroom: {
    layers: [
      { type: 'noise', hz: 650, gain: 0.07 },
      { type: 'hum', hz: 120, gain: 0.006 },
    ],
    sometimes: { effect: 'page', gain: 0.35, every: [8, 20] },
  },
  workshop: {
    layers: [
      { type: 'noise', hz: 300, gain: 0.16 },
      { type: 'hum', hz: 100, gain: 0.02 },
    ],
  },
  'science-lab': {
    layers: [
      { type: 'noise', hz: 800, gain: 0.07 },
      { type: 'hum', hz: 180, gain: 0.006 },
    ],
  },
  'field-station': {
    layers: [
      { type: 'noise', hz: 600, gain: 0.1, swell: { seconds: 10, depth: 0.6 } },
      { type: 'noise', hz: 1500, gain: 0.025 },
    ],
    sometimes: { effect: 'bird', gain: 0.35, every: [6, 16] },
  },
  'test-hall': {
    layers: [
      { type: 'noise', hz: 320, gain: 0.07 },
      { type: 'hum', hz: 120, gain: 0.006 },
    ],
  },
  'research-lab': {
    layers: [
      { type: 'noise', hz: 700, gain: 0.08 },
      { type: 'hum', hz: 150, gain: 0.005 },
    ],
  },
  'hydro-station': {
    layers: [
      { type: 'noise', hz: 320, gain: 0.14 },
      { type: 'hum', hz: 120, gain: 0.012 },
    ],
  },
  clinic: {
    layers: [
      { type: 'noise', hz: 380, gain: 0.05 },
      { type: 'hum', hz: 100, gain: 0.004 },
    ],
  },
  cleanroom: {
    layers: [
      { type: 'noise', hz: 420, gain: 0.1 },
      { type: 'hum', hz: 100, gain: 0.005 },
    ],
  },
  'grid-control': {
    layers: [
      { type: 'noise', hz: 500, gain: 0.06 },
      { type: 'hum', hz: 120, gain: 0.008 },
    ],
  },
  museum: {
    layers: [{ type: 'noise', hz: 240, gain: 0.12, swell: { seconds: 17, depth: 0.2 } }],
    sometimes: { effect: 'steps', gain: 0.12, every: [18, 40] },
  },
  'world-location': {
    layers: [{ type: 'noise', hz: 700, gain: 0.12, swell: { seconds: 9, depth: 0.6 } }],
    sometimes: { effect: 'bird', gain: 0.3, every: [9, 24] },
  },
}

const TOOLS: Record<string, EffectId> = {
  'hand-saw': 'saw',
  hammer: 'hammer',
  'welding-gun': 'weld',
  'wire-brush': 'brush',
  'lug-wrench': 'ratchet',
  'torque-wrench': 'ratchet',
  screwdriver: 'ratchet',
  'wire-strippers': 'click',
  water: 'pour',
  vinegar: 'pour',
  beaker: 'pour',
}

/** A string that is plucked. `hz` is how many times it shakes in a second. */
export const plucked = (hz: number): Effect => ({
  caption: `The string sounds ${soundOf(hz) === 'middle' ? 'neither high nor low' : soundOf(hz)}`,
  bursts: [
    { at: 0, type: 'triangle', hz, gain: 0.4, attack: 0.004, decay: 1.8 },
    { at: 0, type: 'sine', hz: hz * 2, gain: 0.12, attack: 0.004, decay: 0.9 },
  ],
})

/** The string that a deed made sound. */
export function stringOf(world: World, { deed, done }: Outcome): Effect | undefined {
  if (!done || world.isTidying || deed.action !== 'set') return undefined
  if (world.things.find(({ id }) => id === deed.target)?.equipment !== 'string-box') return undefined
  return plucked(Number(world.value(deed.target, 'pitch')))
}

/** The sound of something the learner did, if it has one. */
export function effectOf(world: World, { deed, done, unsafe }: Outcome): EffectId | undefined {
  if (world.isTidying) return undefined
  if (!done) return unsafe ? 'stop' : undefined
  const kind = (id: string) => world.things.find((thing) => thing.id === id)?.equipment ?? id
  switch (deed.action) {
    case 'pick-up':
      return 'lift'
    case 'place':
      return 'knock'
    case 'connect':
    case 'disconnect':
    case 'switch-on':
    case 'switch-off':
      return 'click'
    case 'set':
      // A slider sends many of these.
      return typeof deed.value === 'number' ? undefined : 'click'
    case 'wear':
      return 'rustle'
    case 'travel':
      return 'steps'
    case 'mark':
      return 'pencil'
    case 'use':
      if (world.value(deed.target, 'foaming') === true) return 'fizz'
      return TOOLS[kind(deed.with ?? '')]
    default:
      return undefined
  }
}
