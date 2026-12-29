// The study model body-and-bones: the dressed body of human-body with its bones and without its muscles, for learners in
// grades 3 to 5. Both models come from human-body.bin.gz. Why there are two: docs/environments/human-body.md.
import type { Body, StudySource, Tier } from './kit.ts'
import { BONES, build as buildBody, OUTSIDE, SCALE, SHARES } from './human-body.ts'

/** Without the muscles there is room for finer bones on slow devices. */
const FINER = {
  low: {
    share: { ...SHARES.low, skin: 0.06, head: 0.115, inside: 0.034 },
    finer: {
      skull: 2.5,
      spine: 0.85,
      'shoulder-bones': 1.8,
      ribs: 1.2,
      'foot-bones': 0.6,
      'hand-bones': 0.6,
    },
  },
  medium: { share: { ...SHARES.medium, inside: 0.4 } },
  high: { share: SHARES.high },
}

/** Bones that human-body shows as one part. A piece goes to the second part when its rear lies in front of this depth. */
const SPLIT: Record<string, [first: string, second: string, depth: number]> = {
  // The ribs reach back to the spine. The breastbone and the cartilage lie in front.
  ribs: ['ribs', 'breastbone', 0.09],
  // The shoulder blades lie behind the collarbones.
  'shoulder-bones': ['shoulder-blades', 'collarbones', 0.01],
}

export function build(tier: Tier): StudySource {
  const { bodies } = buildBody(tier, { ...FINER[tier], parts: [...OUTSIDE, ...BONES] })
  return { bodies: bodies.flatMap(split) }
}

function split(body: Body): Body[] {
  if (!SPLIT[body.part]) return [body]
  const [first, second, depth] = SPLIT[body.part]
  const made = [first, second].map((part): Body => ({ part, name: part, pieces: [] }))
  for (const piece of body.pieces) {
    piece.geometry.computeBoundingBox()
    made[piece.geometry.boundingBox!.min.z / SCALE > depth ? 1 : 0].pieces.push(piece)
  }
  return made
}
