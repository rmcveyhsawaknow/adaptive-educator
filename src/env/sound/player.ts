// Plays the recipes of a room with Web Audio. Silent until a learner turns sound on and has touched the page.
import type { EnvironmentId } from '../../engine/environment'
import type { World } from '../interaction/world'
import { AMBIENCE, effectOf, EFFECTS, stringOf, type Ambience, type Effect } from './recipes'

const NOISE_SECONDS = 3
/** Smooth changes of loudness, in seconds. */
const FADE = 0.4
/** How much is left of the room while something is read aloud, and during an assessment. */
const DUCKED = 0.25
const CALM = 0.4
/** A slider sends many changes. The string is plucked once it rests this long, in milliseconds. */
const REST = 200
const silent = () => {}

/** White noise that every effect and layer of a context shares. */
const noises = new WeakMap<BaseAudioContext, AudioBuffer>()
function noiseOf(context: BaseAudioContext): AudioBuffer {
  let noise = noises.get(context)
  if (!noise) {
    noise = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    noises.set(context, noise)
  }
  return noise
}

/** Puts one effect on the clock of the context. */
export function scheduleEffect(
  context: BaseAudioContext,
  out: AudioNode,
  { bursts }: Effect,
  loudness = 1,
  start = context.currentTime,
): void {
  for (const { at, type, hz, to, q = 0.9, gain, attack, decay } of bursts) {
    const from = start + at
    const until = from + attack + decay
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(0, from)
    envelope.gain.linearRampToValueAtTime(gain * loudness, from + attack)
    envelope.gain.exponentialRampToValueAtTime(0.0001, until)
    envelope.gain.linearRampToValueAtTime(0, until + 0.01)
    envelope.connect(out)
    let pitch: AudioParam
    if (type === 'noise') {
      const source = context.createBufferSource()
      source.buffer = noiseOf(context)
      const filter = context.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      source.connect(filter).connect(envelope)
      const offset = Math.random() * Math.max(0, NOISE_SECONDS - (until - from) - 0.1)
      source.start(from, offset, until - from + 0.02)
      pitch = filter.frequency
    } else {
      const source = context.createOscillator()
      source.type = type
      source.connect(envelope)
      source.start(from)
      source.stop(until + 0.02)
      pitch = source.frequency
    }
    pitch.setValueAtTime(hz, from)
    if (to) pitch.exponentialRampToValueAtTime(to, until)
  }
}

/** Starts the steady sounds of a room. Returns a function that ends them. */
export function startAmbience(context: BaseAudioContext, out: AudioNode, { layers }: Ambience): () => void {
  const sources: AudioScheduledSourceNode[] = []
  const nodes: AudioNode[] = []
  for (const { type, hz, gain, swell } of layers) {
    const level = context.createGain()
    level.gain.value = gain
    level.connect(out)
    nodes.push(level)
    if (type === 'noise') {
      const source = context.createBufferSource()
      source.buffer = noiseOf(context)
      source.loop = true
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = hz
      source.connect(filter).connect(level)
      sources.push(source)
    } else {
      const source = context.createOscillator()
      source.frequency.value = hz
      source.connect(level)
      sources.push(source)
    }
    if (swell) {
      const wave = context.createOscillator()
      wave.frequency.value = 1 / swell.seconds
      const depth = context.createGain()
      depth.gain.value = gain * swell.depth
      wave.connect(depth).connect(level.gain)
      sources.push(wave)
    }
  }
  for (const source of sources) source.start()
  return () => {
    for (const source of sources) source.stop()
    for (const node of nodes) node.disconnect()
  }
}

/** The way out of every sound. Several effects at once stay below what hurts. */
export function openOutput(context: BaseAudioContext): GainNode {
  const master = context.createGain()
  const limiter = context.createDynamicsCompressor()
  // Only peaks are held back. A lower threshold would also make quiet sounds louder.
  limiter.threshold.value = -3
  limiter.knee.value = 0
  limiter.ratio.value = 20
  limiter.attack.value = 0.002
  master.connect(limiter).connect(context.destination)
  return master
}

export interface PlaceWithSound {
  environment: EnvironmentId
  world: World
  calm?: boolean
}

interface Buses {
  context: AudioContext
  master: GainNode
  /** The steady sounds. Effects are not turned down for calm, because the learner makes them. */
  room: GainNode
  /** What the learner does. Each place gets a new one, so nothing is heard after leaving. */
  deeds: GainNode
}

/** The sound of the place on screen. */
export class RoomSound {
  readonly #onEffect: (caption: string) => void
  #buses: Buses | null = null
  #level = 0
  #place: PlaceWithSound | null = null
  #ducked = false
  #paused = false
  #leavePlace = () => {}
  #stopAmbience = silent
  #timer: ReturnType<typeof setTimeout> | undefined
  #pluck: ReturnType<typeof setTimeout> | undefined
  #awaitsTouch = false

  constructor(onEffect: (caption: string) => void = () => {}) {
    this.#onEffect = onEffect
    document.addEventListener('visibilitychange', this.#update)
  }

  /** How loud, from 0 to 1. At 0 nothing runs. */
  setLevel(level: number): void {
    this.#level = level
    this.#update()
  }

  /** Follows the learner to a place. Call it again when `calm` changes. */
  enter(place: PlaceWithSound): void {
    if (this.#place?.world !== place.world) {
      this.#leavePlace()
      const { world } = place
      this.#leavePlace = world.subscribe((outcome) => {
        const effect = outcome && effectOf(world, outcome)
        if (effect) this.#play(EFFECTS[effect])
        const string = outcome && stringOf(world, outcome)
        if (!string) return
        clearTimeout(this.#pluck)
        this.#pluck = setTimeout(() => this.#play(string), REST)
      })
      this.#stop()
    }
    this.#place = place
    this.#update()
  }

  /** Makes room for a voice. */
  duck(ducked: boolean): void {
    this.#ducked = ducked
    this.#update()
  }

  pause(paused: boolean): void {
    this.#paused = paused
    this.#update()
  }

  dispose(): void {
    this.#leavePlace()
    this.#place = null
    this.#level = 0
    this.#update()
    this.#forgetTouch()
    document.removeEventListener('visibilitychange', this.#update)
    this.#buses?.context.removeEventListener('statechange', this.#update)
    this.#buses?.context.close().catch(() => {})
    this.#buses = null
  }

  get #isOn(): boolean {
    return this.#level > 0 && !!this.#place && !this.#paused && !document.hidden
  }

  /** Browsers keep a page silent until someone touches it, and so do we where they do not. */
  readonly #touched = () => {
    this.#forgetTouch()
    this.#update()
  }
  #forgetTouch() {
    this.#awaitsTouch = false
    for (const type of ['pointerup', 'keydown']) removeEventListener(type, this.#touched, true)
  }

  readonly #update = () => {
    if (!this.#isOn) {
      this.#stop()
      this.#forgetTouch()
      if (this.#buses?.context.state === 'running') this.#buses.context.suspend().catch(() => {})
      return
    }
    if (navigator.userActivation?.hasBeenActive !== false) {
      this.#buses ??= this.#open()
      // Some browsers allow this only during a touch, so it is tried again at the next one.
      if (this.#buses.context.state !== 'running') this.#buses.context.resume().catch(() => {})
    }
    if (this.#buses?.context.state !== 'running') {
      if (!this.#awaitsTouch)
        for (const type of ['pointerup', 'keydown']) addEventListener(type, this.#touched, true)
      this.#awaitsTouch = true
      return
    }
    this.#forgetTouch()
    const { context, master, room } = this.#buses
    const place = this.#place!
    const now = context.currentTime
    master.gain.setTargetAtTime(this.#level * (this.#ducked ? DUCKED : 1), now, FADE / 3)
    room.gain.setTargetAtTime(place.calm ? CALM : 1, now, FADE / 3)
    if (this.#stopAmbience === silent) {
      const ambience: Ambience = AMBIENCE[place.environment]
      this.#stopAmbience = startAmbience(context, room, ambience)
      this.#sometimes(ambience)
    }
  }

  #open(): Buses {
    const context = new AudioContext()
    context.addEventListener('statechange', this.#update)
    const master = openOutput(context)
    master.gain.value = 0
    const room = context.createGain()
    room.connect(master)
    const deeds = context.createGain()
    deeds.connect(master)
    return { context, master, room, deeds }
  }

  #play(effect: Effect) {
    // The clock of a context that waits stands still, and everything would sound at once later.
    if (!this.#isOn || this.#buses?.context.state !== 'running') return
    scheduleEffect(this.#buses.context, this.#buses.deeds, effect)
    if (effect.caption) this.#onEffect(effect.caption)
  }

  #sometimes({ sometimes }: Ambience) {
    if (!sometimes) return
    const [least, most] = sometimes.every
    this.#timer = setTimeout(
      () => {
        const { context, room } = this.#buses!
        if (!this.#place?.calm && !this.#ducked && context.state === 'running')
          scheduleEffect(context, room, EFFECTS[sometimes.effect], sometimes.gain)
        this.#sometimes({ layers: [], sometimes })
      },
      (least + Math.random() * (most - least)) * 1000,
    )
  }

  #stop() {
    clearTimeout(this.#timer)
    clearTimeout(this.#pluck)
    this.#stopAmbience()
    this.#stopAmbience = silent
    if (!this.#buses) return
    const { context, master, deeds } = this.#buses
    deeds.disconnect()
    this.#buses.deeds = context.createGain()
    this.#buses.deeds.connect(master)
  }
}
