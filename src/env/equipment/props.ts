import type { Catalog, Equipment } from './outfit'

// Small models with a plate in front that the words of a lab stand on, and the places they are brought to. They do
// what a card and a chart do, with something to see. No three.js here. `prop-models.ts` puts them together, and one
// file for each group draws them, such as `props-work.ts`.

type Words = Record<string, readonly [name: string, about: string]>
interface Group {
  things: Words
  places: Words
}

export const PROPS = {
  work: {
    things: {
      'thing-pumps': ['box of pumps', 'A strong wooden box with a pump in it.'],
      'thing-filters': ['box of filters', 'A cardboard box with three round filters.'],
      'thing-foam': ['box of foam', 'A light box full of soft white blocks.'],
      'thing-bent-post': ['rack post', 'A blue steel post of a rack. It is bent inward near the floor.'],
      'thing-dock-door': [
        'dock door',
        'A high wall with a wide door. The door is open, and behind it is only air.',
      ],
      'thing-trailer': ['trailer', 'A long trailer with a wedge of wood in front of its wheels.'],
      'thing-raised-forks': [
        'raised forks',
        'A forklift holds its forks high in the air. A person with a broom is below them.',
      ],
      'thing-forklift': ['forklift', 'A forklift carries a box just above the floor.'],
      'thing-full-rack': ['full rack', 'One level of a rack with three large boxes side by side.'],
      'thing-bells': ['bells', 'A tray with bicycle bells.'],
      'thing-spokes': ['spokes', 'A bundle of long thin steel spokes.'],
      'thing-brake-pads': ['brake pads', 'Two pairs of black brake pads.'],
      'thing-locks': ['locks', 'Two bicycle locks with a steel bow.'],
      'thing-bike-frame': ['bicycle frame', 'A bicycle frame without wheels.'],
      'thing-glue': ['box of glue', 'A small box with three tubes of glue.'],
      'thing-gauge': ['gauge', 'A round gauge with a needle, on a stand. Its needle shows no real value.'],
      'thing-hand-wheel': ['hand wheel', 'A red wheel that is turned by hand to open or close a valve.'],
      'thing-pill-bottle': ['bottle', 'A plastic bottle with a white cap, for tablets or capsules.'],
      'thing-liquid-bottle': ['bottle', 'A tall bottle for a liquid medicine.'],
      'thing-drop-bottle': ['bottle', 'A small bottle with a long tip that lets out single drops.'],
      'thing-label': ['label', 'A long printed label that comes off its roll.'],
    },
    places: {
      'place-shelf': ['shelf', 'One level of a steel rack with a wide board.'],
      'place-stop': ['stop', 'A barrier with red and white stripes across the way.'],
      'place-go': ['go on', 'An open way with a white arrow on the floor.'],
      'place-cart': ['cart', 'A flat cart with four wheels and a handle.'],
      'place-door': ['door', 'A room with an open door right behind it.'],
      'place-corner': ['corner', 'The far corner of a room. A lamp hangs above it.'],
      'place-cable': [
        'cable',
        'A switch cabinet on the left, a motor on the right, and a long cable between them.',
      ],
      'place-shaft': [
        'shaft',
        'A motor on the left, a pump on the right, and one steel shaft between them.',
      ],
      'place-pipe': ['pipe', 'A pump on the left, and a wide pipe that goes from it to the right.'],
      'place-basket': [
        'basket',
        'A flat basket on a counter. It keeps what belongs to one order together.',
      ],
      'place-counter': ['counter', 'A counter. A person stands on the other side.'],
      'place-pharmacist': [
        'pharmacist',
        'A desk with a lamp. A pharmacist in a white coat sits behind it.',
      ],
    },
  },
  nature: {
    things: {
      'thing-thermometer': ['thermometer', 'A thermometer on a post. Its reading is on the plate.'],
      'thing-drain': ['drain pipe', 'A gray pipe that sticks out of a bank. Brown water runs out of it.'],
      'thing-vine': ['vine', 'A tree trunk with a thick vine wound around it up to the top.'],
      'thing-willow': [
        'willow',
        'A young willow with thin branches that hang down, and low herbs around it.',
      ],
      'thing-net': ['net', 'Two small plants, each inside a tube of net.'],
      'thing-tower': ['tower', 'A high wooden tower with a ladder and a small roof.'],
      'thing-lawn': ['lawn', 'A flat square of short green grass.'],
      'thing-moose': ['moose', 'A large brown moose with wide antlers. It stands in deep snow.'],
      'thing-wolf': ['wolf', 'A gray wolf that runs with its head low.'],
      'thing-fir': ['fir', 'A young fir. Its lower branches are bitten off on one side.'],
      'thing-owls': ['owls', 'Two owls on the two ends of one branch.'],
      'thing-weeds': ['weeds', 'Three small carrots with high weeds around them.'],
      'thing-pine-roots': [
        'pine',
        'A pine on a block of soil that is cut open. White threads run around its roots.',
      ],
      'thing-bee': ['bee', 'A bee on a large yellow flower.'],
      'thing-fallen-trees': [
        'fallen trees',
        'Three trunks that lie on a slope, all in the same direction.',
      ],
      'thing-crust': ['crust', 'Gray silt with a thin black skin on it.'],
      'thing-moss': ['moss', 'Flat green cushions on wet stones.'],
      'thing-alder': ['alder', 'A thick bush with many stems and round leaves.'],
      'thing-spruce': ['spruce', 'A dark spruce with thick branches down to the ground.'],
      'thing-hemlock': ['hemlock', 'A small hemlock with a bent tip between two tall trunks.'],
      'thing-sailboat': ['sailboat', 'A small sailboat with one white sail.'],
      'thing-fish': ['fish', 'A greenish fish on two short pins.'],
    },
    places: {
      'place-ice-cave': ['ice cave', 'A dark cave in a wall of blue ice.'],
      'place-ice-hut': ['hut', 'A red hut on the ice, with snow on its roof.'],
      'place-hurt-woods': ['hurt woods', 'River woods with bare trees along the bank.'],
      'place-new-woods': ['new woods', 'A bank of a river, with dark soil and a row of small stakes.'],
      'place-crate': ['crate', 'A large wooden crate on the grass.'],
      'place-den': ['den', 'A den between rocks, with some old bones in front of it.'],
      'place-tug': ['tug of war', 'A rope between two posts. Two figures pull it in different directions.'],
      'place-arch': ['arch', 'Two stones that lean on each other. Each one keeps the other from falling.'],
      'place-burnt': ['burnt ground', 'Black ground with three burnt stumps. Thin smoke rises from one.'],
      'place-valley': ['valley', 'A valley that a glacier has left. The ice stands far or near behind it.'],
      'place-dock': ['dock', 'A wooden dock at a lake. Someone waits on it.'],
      'place-buoy': ['buoy', 'A red and white buoy, far out on the lake.'],
      'place-lighthouse': ['lighthouse', 'A red and white lighthouse on rocks by the sea.'],
      'place-reef': ['reef', 'Sharp gray rocks that stick out of the sea, with white foam around them.'],
      'place-pail': ['pail', 'A steel pail with water in it.'],
    },
  },
  town: {
    things: {
      'thing-swing': ['swing', 'A swing with two seats on chains.'],
      'thing-pond': ['pond', 'A round pond with stones around it and two ducks.'],
      'thing-garden': ['garden', 'A small garden with three rows of flowers.'],
      'thing-bus': ['bus', 'A yellow bus.'],
      'thing-street-sign': ['street sign', 'A green street sign on a post.'],
      'thing-building': ['building', 'A brick building with two rows of windows.'],
      'thing-rider': ['rider', 'A person with a brown bag.'],
      'thing-hands': ['photos', 'Two framed photos, each of one open hand.'],
      'thing-paper-birds': [
        'paper birds',
        'Folded paper birds that hang from a wooden bar on thin threads.',
      ],
      'thing-speaker': ['speaker', 'A wooden box with two round loudspeakers.'],
      'thing-picture': ['picture', 'A picture of a red bird in a wooden frame.'],
    },
    places: {
      'place-playground': [
        'playground',
        'A playground with a climbing frame and a sandbox. Children play there.',
      ],
      'place-meadow': ['meadow', 'A green meadow in a park, with a path and a tree.'],
      'place-fence': ['quiet corner', 'A bench behind a low white fence.'],
      'place-field': ['wide field', 'A wide field with a high goal and a ball.'],
      'place-open-gate': ['open gate', 'A park gate that stands wide open. Four people go in.'],
      'place-shut-gate': ['shut gate', 'A high park gate that is shut. Two people stand outside.'],
      'place-notice': ['notice board', 'A wooden board with a small roof at the entrance of a park.'],
      'place-measure': ['measuring place', 'A tape measure on the floor, and a camera on three legs.'],
      'place-armchair': ['armchair', 'A person sits in a large soft armchair.'],
      'place-round-table': ['round table', 'People stand around a table and talk.'],
      'place-easel': ['easel', 'A wooden easel with a sheet of paper.'],
      'place-wall': ['gallery wall', 'A light wall with framed pictures.'],
      'place-telephone': ['telephone', 'A red telephone with a cord.'],
      'place-tool-wall': ['tool wall', 'A board on a wall, with screwdrivers, a hammer and rings.'],
      'place-plaza': ['plaza', 'A round fountain on a paved plaza, with houses and trees.'],
      'place-beds': [
        'garden',
        'Three flower beds with wooden edges. A cord is stretched between two stakes.',
      ],
      'place-bus-stop': ['bus stop', 'A bus stop with a roof, a bench and a round sign.'],
      'place-press': [
        'printing press',
        'A machine with rollers that prints on a long strip of paper. A pile of printed sheets lies beside it.',
      ],
    },
  },
  desk: {
    things: {
      'thing-phone': ['phone', 'A cell phone in a stand. Its screen is on.'],
      'thing-price-tag': ['price tag', 'A price tag on a red string. No number stands on it.'],
      'thing-calendar': ['calendar', 'A desk calendar with rows of small squares.'],
      'thing-key': ['key', 'A brass key.'],
      'thing-hammer': ['hammer', 'A hammer with a wooden handle.'],
      'thing-server': ['server', 'A black computer cabinet with small green lights.'],
      'thing-disk': ['disk', 'An open hard disk with a round shiny plate.'],
      'thing-clipboard': ['clipboard', 'A sheet of paper with writing, on a clipboard.'],
      'thing-id-card': ['ID card', 'A card with a small picture of a person and some lines beside it.'],
      'thing-coins': ['coins', 'Three piles of coins.'],
      'thing-portrait': ['portrait', 'A picture of a person in a frame, without a face.'],
      'thing-clip': ['sound clip', 'Thin bars, some high and some low, that stand for a sound.'],
    },
    places: {
      'place-desk': ['desk', 'A desk with a sheet of paper, a pencil and an eraser.'],
      'place-trash': ['wastebasket', 'A round steel wastebasket.'],
      'place-cabinet': ['filing cabinet', 'A wide filing cabinet with six drawers.'],
      'place-magnifier': ['magnifying glass', 'A large magnifying glass on a sheet with writing.'],
      'place-logbook': ['logbook', 'A thick open book with lines of writing.'],
      'place-safe': ['safe', 'A gray steel safe with one shelf inside.'],
      'place-shredder': ['shredder', 'A machine with a slot that cuts paper into strips.'],
      'place-sieve': ['sieve', 'A round sieve on four legs.'],
      'place-mail-tray': ['mail tray', 'A tray for letters, with two levels.'],
      'place-review-desk': ['desk', 'A person sits at a desk with a lamp and a pile of papers.'],
      'place-start': ['start', 'A start line with a green flag, and a small red car.'],
      'place-loop': ['round track', 'A round track with a small red car on it.'],
      'place-finish': ['finish', 'A finish line with a black and white flag, and a small red car.'],
      'place-podium': ['podium', 'A stage with a wooden stand and a microphone.'],
    },
  },
  lab: {
    things: {
      'thing-laptop': ['laptop', 'An open laptop.'],
      'thing-film': ['X-ray picture', 'A dark sheet with light bones on it.'],
      'thing-padlock': ['padlock', 'A brass padlock.'],
      'thing-plug': ['plug', 'A white plug at the end of a cable. It is pulled out.'],
      'thing-bead': ['bead', 'A round bead on a thin rod.'],
      'thing-photos': ['photos', 'A pile of photos of a round metal part.'],
      'thing-tank': ['tank', 'A glass tank with water, and a pipe above it.'],
      'thing-bowl': ['bowl', 'A bowl of soup with steam above it.'],
      'thing-panes': [
        'panes of glass',
        'Four panes of glass in a row, with a beam of light in front of the first one.',
      ],
      'thing-snowman': ['snowman', 'A snowman with an orange nose.'],
      'thing-ladder': ['ladder', 'A wooden ladder.'],
    },
    places: {
      'place-login': [
        'computers',
        'A laptop on the left and a server on the right, with a cable between them.',
      ],
      'place-chair': ['desk', 'A desk with a laptop. The chair beside it is turned away.'],
      'place-router': ['waiting room', 'A waiting room with two chairs and a box with two antennas.'],
      'place-xray': ['X-ray machine', 'A white table with the arm of an X-ray machine above it.'],
      'place-stair': ['stair', 'A stair of stone. The higher the number, the higher it is.'],
      'place-chain': ['chain', 'Round beads of different colors on a chain.'],
      'place-helix': [
        'double helix',
        'Two long strands that wind around each other, with short bars between them.',
      ],
      'place-penguin': ['penguin', 'A grown penguin on a wooden stand.'],
      'place-eggs': ['nest', 'A nest of stones with three eggs.'],
      'place-slope': ['hill', 'A path from left to right. It goes up, stays level or goes down.'],
      'place-even-steps': [
        'steps',
        'Bars in a row. Each one is higher than the one before by the same amount.',
      ],
      'place-growing-steps': [
        'steps',
        'Bars in a row. Each one is higher than the one before by a larger amount.',
      ],
      'place-belt': ['conveyor belt', 'A belt that carries round metal parts under a camera.'],
      'place-ladder': ['ladder', 'A ladder at a brick wall, with a person on it.'],
      'place-candles': [
        'candles',
        'A candle with a thin wick, a candle with a thick wick, and a ruler between them.',
      ],
      'place-fog': ['fog', 'Hills behind thick fog.'],
    },
  },
  street: {
    things: {
      'thing-fence': ['fence', 'A fence with wire between wooden posts.'],
      'thing-door': ['door', 'A wooden door in a wall. It is shut.'],
      'thing-warning-sign': ['warning sign', 'A yellow sign on a post, with an exclamation mark.'],
      'thing-tunnel': ['tunnels', 'A road on a bank of earth, with three round tunnels under it.'],
      'thing-green-bridge': ['green bridge', 'A wide bridge with grass and trees on it, over a road.'],
      'thing-newspaper': ['newspaper', 'A folded newspaper.'],
      'thing-mill': ['mill', 'A brick mill with a water wheel at a river.'],
      'thing-truck': ['truck', 'A truck with a long blue box.'],
      'thing-bread': ['bread', 'Three loaves of bread on a board.'],
      'thing-dike': ['dike', 'A high green bank between the sea and a small house.'],
      'thing-beacon': ['beacon', 'A white tower with a light, on rocks in the sea.'],
      'thing-ferry': ['ferry', 'A white ferry with a row of windows.'],
      'thing-pipes': ['pipes', 'A pile of steel pipes.'],
    },
    places: {
      'place-road': ['road', 'A road through the woods.'],
      'place-taxi': ['street', 'A street with houses, and a yellow taxi.'],
      'place-hall': [
        'hall',
        'A hall with a stage and rows of red seats. Each row has more seats than the one before.',
      ],
      'place-chimney': ['chimney', 'A factory with a high chimney, next to a village.'],
      'place-band': ['band', 'Three people play music on a stage. Others stand nearby and listen.'],
      'place-fireworks': ['fireworks', 'Many people on a dark field look up at the sky.'],
      'place-big-shop': ['large shop', 'One very large shop. There is no other shop on the street.'],
    },
  },
} as const satisfies Record<string, Group>

export type PropGroup = keyof typeof PROPS
export type ThingOf<G extends PropGroup> = keyof (typeof PROPS)[G]['things']
export type PlaceOf<G extends PropGroup> = keyof (typeof PROPS)[G]['places']

const GROUPS: readonly Group[] = Object.values(PROPS)
export const isPropOf =
  (group: PropGroup) =>
  (equipment = ''): boolean =>
    Object.hasOwn(PROPS[group].things, equipment) || Object.hasOwn(PROPS[group].places, equipment)
export const isPropThing = (equipment = ''): boolean =>
  GROUPS.some(({ things }) => Object.hasOwn(things, equipment))
export const isProp = (equipment = ''): boolean =>
  isPropThing(equipment) || GROUPS.some(({ places }) => Object.hasOwn(places, equipment))

/** More would cover each other. */
export const ON_PLACE = 6

const THINGS = GROUPS.flatMap(({ things }) => Object.entries(things))
const PLACES = GROUPS.flatMap(({ places }) => Object.entries(places))
const BROUGHT = ['card', 'word-card', 'letter', ...THINGS.map(([id]) => id)]

export const PROP_TABLE: Catalog = {
  ...Object.fromEntries(
    THINGS.map(([id, [name, about]]): [string, Equipment] => [id, { name, about, movable: true }]),
  ),
  ...Object.fromEntries(
    PLACES.map(([id, [name, about]]): [string, Equipment] => [
      id,
      { name, about, holds: { action: 'place', only: BROUGHT, capacity: ON_PLACE } },
    ]),
  ),
}
