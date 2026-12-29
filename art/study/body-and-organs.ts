// The study model body-and-organs: the dressed body of human-body with its bones and its organs, without muscles, for
// grade 6 and up. The organs come from human-organs.bin.gz, which human-organs-source.ts makes. Why it is a model of
// its own: docs/environments/human-body.md.
import type { Surface } from '../../src/env/study/finish.ts'
import type { Mesh } from './human-body-muscles.ts'
import type { Body, StudySource, Tier } from './kit.ts'
import {
  BONES,
  build as buildBody,
  geometryOf,
  lighter,
  OUTSIDE,
  pieces,
  SCALE,
  SHARES,
  stored,
} from './human-body.ts'

const ARTERY = 0xb3322b
const VEIN = 0x3f5f9e
/** Colors that tell the organs apart. In a real body most of them are shades of red and brown. */
const LOOK: Record<string, [color: number, surface: Surface]> = {
  cerebrum: [0xd9b3a6, 'vessel'],
  cerebellum: [0xc58f86, 'vessel'],
  'brain-stem': [0xe3cfae, 'vessel'],
  'voice-box': [0xcfd9dc, 'vessel'],
  windpipe: [0xb9cdd3, 'vessel'],
  lungs: [0xdd9a98, 'vessel'],
  heart: [0x9c2f2c, 'muscle'],
  gullet: [0xc9805f, 'vessel'],
  stomach: [0xd98f6c, 'vessel'],
  'small-bowel': [0xe0a184, 'vessel'],
  'large-bowel': [0xb9715c, 'vessel'],
  liver: [0x7d3327, 'vessel'],
  gallbladder: [0x5f7a3a, 'vessel'],
  pancreas: [0xe2bd74, 'vessel'],
  spleen: [0x6e3150, 'vessel'],
  kidneys: [0x8f3f34, 'vessel'],
  'adrenal-glands': [0xd9a640, 'vessel'],
  ureters: [0xd8c79a, 'vessel'],
  bladder: [0xd6b98c, 'vessel'],
  'lung-arteries': [VEIN, 'vessel'],
  'lung-veins': [ARTERY, 'vessel'],
  arteries: [ARTERY, 'vessel'],
  veins: [VEIN, 'vessel'],
  'portal-vein': [0x6d5796, 'vessel'],
  diaphragm: [0xa8443a, 'muscle'],
}
export const ORGAN_PARTS = Object.keys(LOOK)

/** How much of the stored organs each tier has, and the fewest triangles of a piece that it keeps. */
const ORGANS = {
  low: { share: 0.0165, most: 2.4, least: 130 },
  medium: { share: 0.15, most: 2.5, least: 0 },
  high: { share: 1, most: 1, least: 0 },
}
const BODY = {
  low: { ...SHARES.low, skin: 0.054, clothes: 0.035, head: 0.11, inside: 0.009, bone: 160 },
  medium: { ...SHARES.medium, skin: 0.22, head: 0.42, clothes: 0.24, inside: 0.12 },
  high: { ...SHARES.high, skin: 0.8, inside: 0.42 },
}
/** Many folds beside each other look right with fewer triangles than one large smooth shape. */
const WEIGHT: Record<string, number> = {
  lungs: 1.3,
  cerebrum: 0.6,
  'small-bowel': 0.7,
  arteries: 0.8,
  veins: 0.8,
  stomach: 3,
  bladder: 5,
  gullet: 2.5,
  kidneys: 1.5,
  spleen: 1.5,
  liver: 1.3,
}
/** Bones that this model shows as one part. */
const JOINED: Record<string, readonly string[]> = {
  skull: ['skull', 'jaw'],
  'arm-bones': ['upper-arm-bones', 'forearm-bones', 'hand-bones'],
  'leg-bones': ['thigh-bones', 'kneecaps', 'lower-leg-bones', 'foot-bones'],
}
const ofLimbs = [...JOINED['arm-bones'], ...JOINED['leg-bones']]

export function build(tier: Tier): StudySource {
  const body = buildBody(tier, {
    share: BODY[tier],
    parts: [...OUTSIDE, ...BONES],
    // The limbs are far from what this model is about.
    finer: {
      pelvis: 1.6,
      ribs: tier === 'low' ? 1.1 : 1,
      ...Object.fromEntries(ofLimbs.map((part) => [part, tier === 'low' ? 0.4 : 0.6])),
    },
  }).bodies
  const bodies = body.filter(({ part }) => !Object.values(JOINED).flat().includes(part))
  for (const [part, names] of Object.entries(JOINED))
    bodies.push({
      part,
      name: part,
      pieces: body.filter((one) => names.includes(one.part)).flatMap(({ pieces }) => pieces),
    })
  const shapes = stored('human-organs.bin.gz')
  shapes.set('diaphragm', stored().get('diaphragm')!)
  const { share, most, least } = ORGANS[tier]
  const made = (shape: Mesh, color: number, surface: Surface): Body['pieces'][number] => ({
    geometry: geometryOf(shape).scale(SCALE, SCALE, SCALE),
    surface,
    color,
    smooth: true,
  })
  const plain = (part: string) => (tier === 'low' ? shapes.get(`plain-${part}`) : undefined)
  for (const part of ['spine', 'skull']) {
    const shape = plain(part)
    const bone = bodies.find((one) => one.part === part)!
    if (shape) bone.pieces = [made(shape, bone.pieces[0].color, 'bone')]
  }
  for (const [part, [color, surface]] of Object.entries(LOOK)) {
    const whole = plain(part)
    const kept = pieces(shapes.get(part)!)
      .sort((a, b) => b.index.length - a.index.length)
      .filter(({ index }, i) => i < 6 || index.length / 3 >= least)
      .map((piece) => {
        // Small shapes keep a larger share, or they would turn into boxes.
        const small = Math.min(most, Math.max(1, (4500 / piece.index.length) ** 0.5))
        return lighter(piece, share * (WEIGHT[part] ?? 1) * small)
      })
    bodies.push({
      part,
      name: part,
      pieces: (whole ? [whole] : kept).map((shape) => made(shape, color, surface)),
    })
  }
  return { bodies }
}
