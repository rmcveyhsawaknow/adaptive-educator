import type { StudyModel } from '../model'

// The first study model. Issue #481 gives these files a schema and moves them to content/models/. No three.js.

const NASA = {
  title: 'NASA Glenn Research Center, Engine mechanical operation',
  url: 'https://www.nasa.gov/aeronautics/aeronautics-stem/bga/engine-mechanical-operation/',
}
const MANUAL = 'https://courses.washington.edu/engr100/Section_Wei/engine/UofWindsorManual'
const BRIGGS = {
  title: 'Briggs & Stratton, Glossary of engine terms',
  url: 'https://www.briggsandstratton.com/en-gb/support/glossary',
}

export const PETROL_ENGINE: StudyModel = {
  id: 'petrol-engine',
  name: 'Petrol engine',
  summary:
    'One cylinder of a four-stroke petrol engine, about as large as the engine of a medium-sized motorbike.',
  groups: [
    { id: 'turns', name: 'Turns the wheel' },
    { id: 'valves', name: 'Opens the valves' },
    { id: 'gas', name: 'Fuel and gas' },
    { id: 'spark', name: 'Makes the spark' },
  ],
  parts: [
    {
      id: 'barrel',
      name: 'Cylinder',
      layer: 'shell',
      about:
        'A thick metal tube with thin fins around it. The piston slides inside it, and the fins give heat to the air.',
    },
    {
      id: 'head',
      name: 'Cylinder head',
      layer: 'shell',
      about:
        'The lid on top of the cylinder. It holds both valves and the spark plug, and has a small domed space where the fuel burns.',
    },
    {
      id: 'cover',
      name: 'Valve cover',
      layer: 'shell',
      about:
        'A painted cap on top of the head. It covers the cams and the valve springs and keeps their oil in.',
    },
    {
      id: 'crankcase',
      name: 'Crankcase',
      layer: 'shell',
      about: 'A round metal case below the cylinder. The crankshaft turns inside it, above a pool of oil.',
    },
    {
      id: 'piston',
      name: 'Piston',
      layer: 'inside',
      group: 'turns',
      about:
        'A short metal plug that fits the cylinder closely and slides up and down in it. Thin rings around it seal the gap.',
    },
    {
      id: 'rod',
      name: 'Connecting rod',
      layer: 'inside',
      group: 'turns',
      about:
        'A bar with a ring at each end. The small ring holds the piston and the large one holds the crank, so it turns a push into a swing.',
    },
    {
      id: 'crankshaft',
      name: 'Crankshaft',
      layer: 'inside',
      group: 'turns',
      about:
        'A shaft with an arm on it. The rod pushes the arm round, as a foot pushes the pedal of a bicycle. A heavy lobe opposite the arm balances it.',
    },
    {
      id: 'flywheel',
      name: 'Flywheel',
      layer: 'outside',
      group: 'turns',
      about:
        'A heavy wheel on the end of the crankshaft, behind the engine. It keeps turning between pushes.',
    },
    {
      id: 'inlet-valve',
      name: 'Inlet valve',
      layer: 'inside',
      group: 'valves',
      about:
        'A metal stem with a flat round end, like a nail with a wide head, held shut by a spring. It opens downward to let fuel and air in.',
    },
    {
      id: 'exhaust-valve',
      name: 'Exhaust valve',
      layer: 'inside',
      group: 'valves',
      about: 'The same shape as the inlet valve, on the other side. It opens to let the burnt gas out.',
    },
    {
      id: 'cams',
      name: 'Cams',
      layer: 'inside',
      group: 'valves',
      about:
        'Two short shafts above the valves, each with an egg-shaped bump. As a shaft turns, its bump pushes one valve open.',
    },
    {
      id: 'chain',
      name: 'Timing chain',
      layer: 'outside',
      group: 'valves',
      about:
        'A loop of chain at the back, from a small wheel on the crankshaft up to two wheels twice its size on the cams.',
    },
    {
      id: 'spark-plug',
      name: 'Spark plug',
      layer: 'inside',
      group: 'spark',
      about:
        'A white rod through the middle of the head, with a metal tip that reaches into the space above the piston.',
    },
    {
      id: 'carburettor',
      name: 'Carburettor',
      layer: 'outside',
      group: 'gas',
      about:
        'A small metal body on a pipe on the left side of the head, with an air filter on its end. It mixes a fine spray of fuel into the air.',
    },
    {
      id: 'exhaust-pipe',
      name: 'Exhaust pipe',
      layer: 'outside',
      group: 'gas',
      about: 'A pipe that curves down from the right side of the head and carries the burnt gas away.',
    },
    {
      id: 'mixture',
      name: 'Fuel and air',
      layer: 'inside',
      group: 'gas',
      about:
        'The gas in the space above the piston. It is drawn as a pale blue mist when it is fresh, orange while it burns and grey when it is burnt. Real gas in an engine cannot be seen.',
    },
    {
      id: 'oil',
      name: 'Oil',
      layer: 'inside',
      about: 'A pool of amber oil in the bottom of the crankcase.',
    },
  ],
  steps: [
    {
      id: 'suck',
      name: 'Suck',
      at: 0.125,
      parts: ['piston', 'inlet-valve', 'carburettor', 'mixture'],
      body: 'The inlet valve is open. The piston goes down and pulls fuel and air in through the carburettor.',
    },
    {
      id: 'squeeze',
      name: 'Squeeze',
      at: 0.4,
      parts: ['piston', 'inlet-valve', 'exhaust-valve', 'mixture'],
      body: 'Both valves are shut. The rising piston squeezes the fuel and air into a small space.',
    },
    {
      id: 'bang',
      name: 'Bang',
      at: 0.56,
      parts: ['spark-plug', 'mixture', 'piston', 'rod', 'crankshaft'],
      body: 'A spark sets fire to the fuel and air. The hot gas pushes the piston down hard, and the rod turns the crankshaft.',
    },
    {
      id: 'blow',
      name: 'Blow',
      at: 0.875,
      parts: ['piston', 'exhaust-valve', 'exhaust-pipe', 'mixture'],
      body: 'The exhaust valve is open. The piston comes up again and pushes the burnt gas out.',
    },
    {
      id: 'time',
      name: 'Time',
      at: 0.25,
      parts: ['chain', 'cams', 'crankshaft', 'inlet-valve', 'exhaust-valve'],
      body: 'The crankshaft pulls the chain round, and the chain turns the cams. Each cam turns once while the crankshaft turns twice, so each valve opens once in four strokes.',
    },
    {
      id: 'oil',
      name: 'Oil',
      at: 0.75,
      parts: ['oil', 'crankshaft', 'rod'],
      body: 'The crank dips into the oil on every turn and splashes it over the moving parts, so metal slides on oil and not on metal.',
    },
  ],
  settings: [{ property: 'throttle', name: 'throttle', min: 10, max: 100, step: 10, value: 30, unit: '%' }],
  simplifies: [
    'A real engine turns far faster. This one is slowed down so that each stroke can be watched.',
    'The gas is colored. Real fuel, air and exhaust in a cylinder cannot be seen.',
    'The timing chain is open at the back. On a real engine a cover keeps the oil in and fingers out.',
    'The crank has one arm, with the rod on the end of it. Most engines hold the rod between two arms.',
    'The cylinder has fewer and thicker fins than a real one.',
    'The passages that lead gas through the head to and from the valves are not shown.',
    'Wires, the fuel tank, bolts and gaskets are left out.',
  ],
  sources: [
    {
      ...NASA,
      quote:
        'The intake valve is open, and fuel and air are drawn past the valve and into the combustion chamber and cylinder',
    },
    {
      ...NASA,
      quote:
        'With both valves closed, the combination of the cylinder and combustion chamber form a completely closed vessel',
    },
    { ...NASA, quote: 'The force on the piston is transmitted by the piston rod to the crankshaft' },
    {
      ...NASA,
      quote:
        'Because the exhaust valve is open, the exhaust gas is pushed past the valve and exits the engine.',
    },
    {
      ...NASA,
      quote: 'Notice that the crankshaft makes two revolutions for every one revolution of the cams.',
    },
    {
      title: 'University of Windsor, Crankshaft',
      url: `${MANUAL}/Crankshaft.htm`,
      quote: 'converts the linear (reciprocating) motion of the piston into rotary motion.',
    },
    {
      title: 'University of Windsor, Flywheel',
      url: `${MANUAL}/Flywheel.htm`,
      quote:
        'prevent loss of engine speed and possible stoppage of crankshaft rotation between combustion intervals.',
    },
    {
      title: 'University of Windsor, Piston and piston rings',
      url: `${MANUAL}/Piston%20and%20Piston%20Rings.htm`,
      quote:
        'Piston rings seal the combustion chamber, conduct heat from the piston to the cylinder wall, and return oil to the crankcase.',
    },
    {
      title: 'University of Windsor, Engine block',
      url: `${MANUAL}/Engine%20Block.htm`,
      quote:
        'Fins or vanes increase the surface area of the cylinder block contacting ambient air for cooling efficiency.',
    },
    {
      ...BRIGGS,
      quote: 'Device that mixes air and fuel in the proper amount according to the engine speed',
    },
    { ...BRIGGS, quote: 'a gear-driven dipper or slinger in the crankcase distributes oil to components' },
  ],
}

// --- How it moves. Lengths in meters, angles in radians. ---

export const CRANK = 0.035
export const ROD = 0.12
export const VALVE_LIFT = 0.008
const { PI, cos, sin, sqrt, abs, max } = Math

/** A cam's bump, from 0 to 1, when it has turned `angle` past the place where its tip points at the valve. */
export function bump(angle: number): number {
  const wrapped = ((((angle + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI
  return abs(wrapped) < PI / 4 ? cos(2 * wrapped) : 0
}

export interface Pose {
  /** The crank's angle. At 0 the piston is at the top, about to suck. One cycle is two turns. */
  crank: number
  /** The height of the piston's pin above the crankshaft. */
  pin: number
  /** How far the rod leans from upright. */
  lean: number
  cam: number
  inlet: number
  exhaust: number
  /** 0 fresh, 1 burning, 2 burnt. */
  gas: number
  /** How bright the burning is, from 0 to 1. It rises and falls slowly, so nothing flashes. */
  glow: number
}

/** Where every moving part is when the cycle stands at `phase`, from 0 to 1. */
export function pose(phase: number): Pose {
  const crank = phase * 4 * PI
  const cam = crank / 2
  const pin = CRANK * cos(crank) + sqrt(ROD ** 2 - (CRANK * sin(crank)) ** 2)
  // The inlet cam points at its valve halfway down the first stroke, the exhaust cam halfway up the last.
  const inlet = VALVE_LIFT * bump(cam - PI / 4)
  const exhaust = VALVE_LIFT * bump(cam - (7 * PI) / 4)
  const burning = phase >= 0.5 && phase < 0.75
  return {
    crank,
    pin,
    lean: Math.asin((CRANK * sin(crank)) / ROD),
    cam,
    inlet,
    exhaust,
    gas: phase < 0.5 ? 0 : burning ? 1 : 2,
    glow: burning ? max(0, sin((phase - 0.5) * 4 * PI)) : 0,
  }
}

/** Cycles a second at a throttle from 10 to 100. Never more than one burn every two seconds. */
export const speed = (throttle: number) => 0.1 + (throttle / 100) * 0.4
