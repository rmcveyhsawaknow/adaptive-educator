import type { Catalog } from './outfit'

// Small toys for learners who cannot read yet. No three.js here. `toy-models.ts` builds them.
// The words say what a person sees, because some learners get nothing else.

const LOOKS = {
  bed: 'A small bed with a pillow and a blue blanket.',
  bee: 'A bee with yellow and dark stripes and two wings.',
  bell: 'A golden bell.',
  bird: 'A small blue bird with a yellow beak.',
  box: 'A cardboard box with tape on it.',
  bus: 'A yellow bus with windows and four wheels.',
  cloud: 'A gray cloud on a stand.',
  cup: 'A cup with a handle.',
  duck: 'A yellow duck with an orange beak.',
  key: 'A golden key.',
  leaf: 'One green leaf.',
  pig: 'A pink pig with a flat nose.',
  rain: 'A cloud on a stand, with blue drops below it.',
  seed: 'A large brown seed.',
  snake: 'A green snake that winds along.',
  snow: 'A hill of white snow, and flakes above it.',
  sock: 'A striped sock.',
  sprout: 'A small green sprout with two leaves. It comes out of the ground.',
  sun: 'A bright sun with rays, on a stand.',
  tree: 'A tree with a brown trunk and a green crown.',
  umbrella: 'An open umbrella.',
} as const
export type Toy = keyof typeof LOOKS

export const TOYS: Catalog = Object.fromEntries(
  Object.entries(LOOKS).map(([name, about]) => [
    `toy-${name}`,
    { name: `toy ${name}`, about: `A small toy. ${about}`, movable: true },
  ]),
)
export const toyOf = (equipment = ''): Toy | undefined =>
  Object.hasOwn(TOYS, equipment) ? (equipment.replace(/^toy-/, '') as Toy) : undefined
