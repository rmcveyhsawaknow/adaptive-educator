import { Color, DirectionalLight, Fog, HemisphereLight, PointLight, type Scene } from 'three'
import { COLOR } from './palette'
import type { Vec3 } from './kit'

export type Mood = 'day' | 'evening' | 'workshop' | 'gallery'

interface MoodSettings {
  background: number
  /** Light from above and light bounced from the floor. */
  sky: number
  floor: number
  fill: number
  key: number
  keyStrength: number
  keyFrom: Vec3
}

const MOODS: Record<Mood, MoodSettings> = {
  day: {
    background: 0xd6e6e6,
    sky: 0xeaf6ff,
    floor: 0xc9a77a,
    fill: 2.1,
    key: 0xfff0d2,
    keyStrength: 2.2,
    keyFrom: [-3, 5, 3.5],
  },
  evening: {
    background: 0x1c2f38,
    sky: 0x86a5c4,
    floor: 0x7a4e30,
    fill: 1.25,
    key: 0xffc98a,
    keyStrength: 1.1,
    keyFrom: [3, 4, 3],
  },
  workshop: {
    background: 0x343b41,
    sky: 0xe6f0f5,
    floor: 0x7d756a,
    fill: 1.7,
    key: 0xfff6e6,
    keyStrength: 1.9,
    keyFrom: [2, 6, 3],
  },
  gallery: {
    background: 0x1f1520,
    sky: 0xb49ac0,
    floor: 0x6b4a3a,
    fill: 1.1,
    key: 0xffe2b8,
    keyStrength: 1.0,
    keyFrom: [1, 6, 4],
  },
}

/** At most this many lamps in one scene. Each one adds work to every pixel. */
export const MAX_LAMPS = 2

/**
 * Lights a room: soft light from all sides, one key light, and up to two lamps that show where to look.
 * Only the key light casts shadows, and only when the quality tier allows it. Its shadows reach 4.5 meters from
 * its target, so a long room moves the light along with the learner.
 */
export function lightRoom(
  scene: Scene,
  mood: Mood,
  {
    shadows = false,
    lamps = [],
  }: { shadows?: boolean; lamps?: { at: Vec3; color?: number; strength?: number }[] } = {},
): { key: DirectionalLight; lamps: PointLight[] } {
  if (lamps.length > MAX_LAMPS) throw new Error(`A room can have ${MAX_LAMPS} lamps, not ${lamps.length}`)
  const m = MOODS[mood]
  scene.background = new Color(m.background)
  scene.fog = new Fog(m.background, 9, 20)
  scene.add(new HemisphereLight(m.sky, m.floor, m.fill))
  const key = new DirectionalLight(m.key, m.keyStrength)
  key.position.set(...m.keyFrom)
  key.castShadow = shadows
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.0005
  key.shadow.normalBias = 0.03
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 0.5, far: 14 })
  scene.add(key, key.target)
  const points = lamps.map(({ at, color = COLOR.lamplight, strength = 5 }) => {
    const lamp = new PointLight(color, strength, 6)
    lamp.position.set(...at)
    scene.add(lamp)
    return lamp
  })
  return { key, lamps: points }
}
