import type { Catalog } from './outfit'

// The drawings of picture cards, for learners who cannot read yet. No three.js here. `picture-models.ts` draws them.
// The words say what a person sees, because some learners get nothing else.

export const PICTURES = {
  apple: 'A red apple with a stem and a green leaf.',
  ball: 'A round ball with a blue and a yellow stripe.',
  banana: 'A yellow, curved banana.',
  bed: 'A bed with a pillow and a blue blanket.',
  bee: 'A bee with yellow and dark stripes and two wings.',
  bell: 'A golden bell.',
  bird: 'A small blue bird with a yellow beak.',
  boat: 'A boat with a sail on the water.',
  book: 'An open book.',
  box: 'A cardboard box with tape on it.',
  bread: 'A loaf of bread.',
  bus: 'A yellow bus with four windows.',
  car: 'A red car.',
  carrot: 'An orange carrot with green leaves.',
  cat: 'An orange cat with pointed ears and whiskers.',
  cloud: 'A gray cloud.',
  cup: 'A cup with a handle.',
  dog: 'A brown dog with hanging ears.',
  drum: 'A drum with two sticks.',
  duck: 'A yellow duck on the water.',
  egg: 'A white egg.',
  fish: 'An orange fish with a tail and fins.',
  flower: 'A pink flower with a stem and two leaves.',
  frog: 'A green frog with large eyes.',
  hat: 'A hat with a wide brim and a band.',
  house: 'A house with a roof, a door and a window.',
  key: 'A golden key.',
  kite: 'A kite with a tail on a string.',
  leaf: 'One green leaf.',
  moon: 'A thin, curved moon in a dark sky.',
  nest: 'A nest of twigs with three eggs in it.',
  pig: 'A pink pig with a flat nose.',
  rain: 'Rain that falls from a cloud.',
  rainbow: 'A rainbow.',
  rock: 'Two gray rocks.',
  seed: 'A seed under the ground.',
  snake: 'A green snake that winds along.',
  snow: 'Snow that falls from a cloud.',
  sock: 'A striped sock.',
  sprout: 'A small green sprout that comes out of the ground.',
  star: 'A yellow star in a dark sky.',
  sun: 'A bright sun.',
  tree: 'A tree with a brown trunk and a green crown.',
  umbrella: 'An open umbrella.',
} as const

export type Picture = keyof typeof PICTURES
export type PictureId = `picture-${Picture}`

/** Such as "picture-cat". */
export const pictureOf = (equipment = ''): Picture | undefined => {
  const name = equipment.replace(/^picture-/, '')
  return name !== equipment && Object.hasOwn(PICTURES, name) ? (name as Picture) : undefined
}

const named = (name: string) => `picture of ${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`
/** What there is no single one of. */
const PLAIN: readonly string[] = ['bread', 'rain', 'snow']

export const PICTURE_CARDS: Catalog = Object.fromEntries(
  Object.entries(PICTURES).map(([name, about]) => [
    `picture-${name}`,
    {
      name: PLAIN.includes(name)
        ? `picture of ${name}`
        : ['sun', 'moon'].includes(name)
          ? `picture of the ${name}`
          : named(name),
      about: `A picture card. ${about}`,
      movable: true,
    },
  ]),
)
