import type { Catalog, Equipment } from './outfit'

// Small models with a plate in front that the words of a lab stand on, and the places they are brought to. They do
// what a card and a chart do, with something to see. No three.js here. `prop-models.ts` puts them together, and one
// file for each group draws them: `props-work.ts`, `props-nature.ts`, `props-town.ts`,
// `props-build.ts` and `props-civic.ts`.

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
      'place-go': ['go on', 'An open lane with a white arrow on the floor.'],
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
      'place-counter': ['counter', 'The counter of a shop. A customer stands on the other side.'],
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
    },
  },
  town: {
    things: {
      'thing-swing': ['swing', 'A swing with two seats on chains.'],
      'thing-pond': ['pond', 'A round pond with stones around it and two ducks.'],
      'thing-garden': ['garden', 'A small garden with three rows of flowers.'],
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
    },
  },
  build: {
    things: {
      'thing-stud-wall': ['wall frame', 'A wooden frame for a wall, before the sheets go on.'],
      'thing-open-wall': ['open wall', 'A wooden frame with a wire and a pipe in it.'],
      'thing-wire': ['roll of wire', 'A roll of yellow cable beside an outlet.'],
      'thing-heating': ['heating pipe', 'A radiator with a copper pipe.'],
      'thing-paint': ['can of paint', 'An open can of paint and a roller.'],
      'thing-carpet': ['carpet', 'A carpet. Half of it is rolled up.'],
      'thing-cabinet': ['cabinet', 'A cabinet with two doors.'],
      'thing-drywall': ['drywall', 'A stack of large flat sheets.'],
      'thing-sofa': ['sofa', 'A sofa with a box and a lamp beside it.'],
      'thing-food-trays': ['two trays', 'A tray with tacos and a tray with bowls of noodles.'],
      'thing-beam-bridge': ['model of a bridge', 'A flat bridge on two posts.'],
      'thing-rope-bridge': ['model of a bridge', 'A bridge that hangs on ropes between two towers.'],
      'thing-arch-bridge': ['model of a bridge', 'A bridge with an arch below it.'],
      'thing-truss-bridge': ['model of a bridge', 'A bridge with a frame of triangles on its sides.'],
    },
    places: {
      'place-inspector': [
        'inspector',
        'An inspector with a yellow helmet, beside a board with two boxes. A box is ticked after each inspection.',
      ],
      'place-permit': ['permit desk', 'A desk with a stack of forms and a large rubber stamp.'],
      'place-saw': ['saw', 'A table with a round saw. A board lies on it.'],
      'place-computer': ['computer', 'A computer with a program on its screen.'],
      'place-sensors': ['sensors', 'Three posts with sensors in the water. One of them is bent.'],
      'place-canal-gate': ['gate', 'A steel gate in a canal, between two walls.'],
      'place-food-truck': ['food truck', 'A food truck with an open window and a striped roof.'],
      'place-gas-tank': ['gas tank', 'A gas tank with a hose to a stove.'],
      'place-stream': ['stream', 'A stream between two banks, with a bridge.'],
      'place-clock': ['clock', 'A large clock on a post.'],
      'place-road': ['road', 'A road with two cars. Children wait at its side.'],
      'place-coins': ['coins', 'Three high piles of coins.'],
    },
  },
  civic: {
    things: {
      'thing-councillor': ['person with a folder', 'A person with a red folder in front of a high door.'],
      'thing-old-woman': ['old woman', 'An old woman with gray hair and a cane, on a bench.'],
      'thing-baker': ['baker', 'A baker with a white hat, behind loaves of bread.'],
      'thing-water-glass': ['glass of water', 'A glass of water under a tap.'],
      'thing-old-pipe': ['old pipe', 'An old gray pipe in an open trench.'],
      'thing-river': ['river', 'A river that flows past a border post.'],
      'thing-opening-hours': ['clock', 'A clock above an open door.'],
      'thing-crossing-guard': [
        'crossing guard',
        'A person in a yellow vest holds up a red sign on a road.',
      ],
      'thing-raised-crossing': [
        'raised crossing',
        'A crossing with white stripes. It is higher than the road.',
      ],
      'thing-high-bridge': ['high bridge', 'A bridge high over a road, with an elevator on one side.'],
    },
    places: {
      'place-mirror': ['mirror', 'A person who looks at a mirror.'],
      'place-ballot-box': ['ballot box', 'A box with a slot for votes.'],
      'place-bus-stop': ['bus stop', 'A bus stop with a sign and a bench. It has no roof.'],
      'place-lots': ['drum with lots', 'A round drum full of balls in two colors, with a handle.'],
      'place-two-cups': ['two cups', 'Two cups that look the same. They stand upside down.'],
      'place-form': ['form', 'A form with a line for a name, and a pen.'],
      'place-factory': ['factory', 'A factory with two chimneys.'],
      'place-bank': ['bank', 'A bank with columns and a round steel door.'],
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
/** Things lie on these. At the others. */
const FLAT = [
  'shelf',
  'go',
  'cart',
  'basket',
  'crate',
  'burnt',
  'dock',
  'meadow',
  'field',
  'notice',
  'form',
]
const whereIn = (id: string) => (FLAT.includes(id.slice('place-'.length)) ? undefined : 'at')
export const PROP_THINGS: readonly string[] = THINGS.map(([id]) => id)
const BROUGHT = ['card', 'word-card', 'letter', ...PROP_THINGS]

export const PROP_TABLE: Catalog = {
  ...Object.fromEntries(
    THINGS.map(([id, [name, about]]): [string, Equipment] => [id, { name, about, movable: true }]),
  ),
  ...Object.fromEntries(
    PLACES.map(([id, [name, about]]): [string, Equipment] => [
      id,
      { name, about, holds: { action: 'place', only: BROUGHT, capacity: ON_PLACE, where: whereIn(id) } },
    ]),
  ),
}
