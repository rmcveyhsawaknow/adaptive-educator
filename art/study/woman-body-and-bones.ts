// The study model woman-body-and-bones: a dressed woman with her bones, beside body-and-bones, which shows a man. Her
// bones come from the CT scan of the Visible Human Female. What is hers and what is ours, and why:
// docs/environments/human-body.md. The shapes come from woman-body.bin.gz, which woman-body-source.ts makes.
import { Color, type Vector3 } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import { COLORS, geometryOf, lighter, OUTSIDE, pieces, SCALE, stored, walled } from './human-body.ts'
import type { Mesh } from './human-body-muscles.ts'
import type { Body, StudySource, Tier } from './kit.ts'

export const WOMAN_BONES = [
  'skull',
  'jaw',
  'spine',
  'ribs',
  'breastbone',
  'collarbones',
  'shoulder-blades',
  'upper-arm-bones',
  'forearm-bones',
  'hand-bones',
  'pelvis',
  'thigh-bones',
  'kneecaps',
  'lower-leg-bones',
  'foot-bones',
] as const

/** How much of the stored detail each tier has. */
const SHARES = {
  low: { skin: 0.063, clothes: 0.065, small: 0.06, bone: 0.033 },
  medium: { skin: 0.37, clothes: 0.3, small: 0.4, bone: 0.3 },
  high: { skin: 1, clothes: 1, small: 1, bone: 1 },
}
/** How far the skin and the clothes stand off, in real meters: with few triangles their corners cut in deeper. */
const RAISE = { low: 0.004, medium: 0.001, high: 0 }
/** On slow devices, bones of many small parts need more triangles, and large plain ones fewer. */
const FINER: Record<string, number> = {
  skull: 1.5,
  jaw: 1.5,
  'hand-bones': 1.7,
  'foot-bones': 1.2,
  kneecaps: 1.5,
}

const LOOK: Record<string, [color: number, surface: Surface]> = {
  skin: [COLORS.skin, 'skin'],
  clothes: [COLORS.clothes, 'rubber'],
  hair: [0x3a251a, 'rubber'],
}

/** The eyes, in real meters. The skin around them has to stay where it is. */
const EYE = { x: 0.028, y: 1.5605 }
/** The lips, a little darker than the skin around them. */
const LIPS = { y: 1.5025, z: 0.18, wide: 0.023, high: 0.0085 }

function raised({ places, index }: Mesh, by: number): Mesh {
  if (!by) return { places, index }
  const normal = geometryOf({ places, index }).getAttribute('normal').array
  return {
    places: places.map((place, i) => {
      const [x, y, z] = places.subarray(i - (i % 3), i - (i % 3) + 3)
      const eye = z > 0.12 && Math.hypot((Math.abs(x) - EYE.x) / 0.024, (y - EYE.y) / 0.018) < 1
      return place + normal[i] * (eye ? 0 : y > 1.46 ? by / 2 : by)
    }),
    index,
  }
}

const lips = (at: Vector3, target: Color) => {
  const [x, y, z] = [at.x / SCALE, at.y / SCALE, at.z / SCALE]
  const far = Math.hypot(x / LIPS.wide, (y - LIPS.y) / LIPS.high)
  const amount = z < LIPS.z ? 0 : 1 - Math.min(1, Math.max(0, (far - 0.75) / 0.35))
  return target.lerp(new Color(0x9c4a3c), amount * 0.6)
}

export function build(tier: Tier): StudySource {
  const share = SHARES[tier]
  const shapes = stored('woman-body.bin.gz')
  const piece = (mesh: Mesh, surface: Surface, color: number): Body['pieces'][number] => ({
    geometry: geometryOf(mesh).scale(SCALE, SCALE, SCALE),
    surface,
    color,
    smooth: true,
  })
  const outside = OUTSIDE.map((part): Body => {
    const mesh = shapes.get(part)!
    if (part === 'eyes')
      return {
        part,
        name: part,
        pieces: (
          [
            ['eyes', COLORS.white],
            ['irises', COLORS.iris],
            ['pupils', 0x15100e],
          ] as const
        ).map(([name, color]) => piece(lighter(shapes.get(name)!, share.small), 'plastic', color)),
      }
    const [color, surface] = LOOK[part]
    if (part === 'hair')
      return {
        part,
        name: part,
        // The hair and two eyebrows. A brow of a few triangles would change the look of the face.
        pieces: pieces(mesh).map((one) =>
          piece(lighter(one, Math.max(share.small, 150 / one.index.length)), surface, color),
        ),
      }
    const light = raised(lighter(mesh, share[part]), RAISE[tier])
    return {
      part,
      name: part,
      pieces: [
        { ...piece(walled(light, 0.0015), surface, color), ...(part === 'skin' ? { tint: lips } : {}) },
      ],
    }
  })
  const bones = WOMAN_BONES.map((part): Body => ({
    part,
    name: part,
    pieces: pieces(shapes.get(part)!).map((one) =>
      piece(
        lighter(one, Math.min(1, share.bone * (tier === 'low' ? (FINER[part] ?? 1) : 1))),
        'bone',
        COLORS.bone,
      ),
    ),
  }))
  return { bodies: [...outside, ...bones] }
}
