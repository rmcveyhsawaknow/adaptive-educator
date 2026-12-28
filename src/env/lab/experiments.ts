import type { Consequence, Deed, Reading, Thing, World } from '../interaction/world'
import {
  addSoda,
  COVERS,
  contentsMass,
  displacement,
  EMPTY,
  gasReleased,
  heatLoss,
  ph,
  pour,
  slideTime,
  solveCircuit,
  swingTime,
  warm,
  type Cover,
  type Layout,
  type Mixture,
} from './physics'

// Connects the science lab's equipment to the physics. It works by equipment and not by id, so a lab can bring
// two beakers or name them as it likes. No three.js here, so every experiment also runs in flat view.
//
// The values below are kept up to date on each thing, for lab checks and for the 3D view:
//   beaker: volume (mL), temperature (°C), ph, mass (g, with what is on it), color, cloudy, fizz (how often it
//     has foamed), foaming (whether the last thing added made it foam), cover-mass (g), heat-loss (W for each degree)
//   rods and pebble: mass (g); rods: length, diameter (cm)
//   measuring-cylinder: volume (mL)      balance: mass (g)
//   circuit-board and its parts: voltage (V), current (mA)
//   ramp and pendulum: time (s), runs (how often it was timed)
//   cart, and ramp for the cart on it: load (how many weights lie on it)

/** Grams, and milliliters. The rods are 2 cm thick and 6.4 cm long. */
const SAMPLES: Record<string, { mass: number; volume: number; rod: boolean }> = {
  'aluminum-rod': { mass: 54, volume: 20, rod: true },
  'brass-rod': { mass: 170, volume: 20, rod: true },
  'oak-rod': { mass: 14, volume: 20, rod: true },
  pebble: { mass: 47.7, volume: 18, rod: false },
}
const OHMS: Record<string, number> = { 'resistor-100': 100, 'resistor-200': 200, bulb: 150 }

const GLASS = 100
const BEAKER_ROOM = 250
const SPOON = 4.2
/** A level spoon of each white powder, in grams, by its `powder` value. */
const POWDERS: Record<number, { of: 'soda' | 'salt' | 'starch'; grams: number }> = {
  1: { of: 'soda', grams: SPOON },
  2: { of: 'salt', grams: 6 },
  3: { of: 'starch', grams: 2.6 },
}
const powderOf = (thing: Thing) => POWDERS[thing.values?.powder ?? 1] ?? POWDERS[1]!
const isCover = (equipment = ''): equipment is Cover => Object.hasOwn(COVERS, equipment)
const CYLINDER_FILL = 50
const TRACK = 1
/** Hotter than this, glass burns bare hands. */
const HOT = 50

/** Red cabbage juice, from acid to base. */
function juiceColor(value: number): string {
  if (value < 3.5) return 'red'
  if (value < 6) return 'pink'
  if (value < 7.6) return 'purple'
  if (value < 9) return 'blue'
  return value < 11 ? 'green' : 'yellow'
}

/** How a bulb looks with this voltage across it. The power supply gives 12 V at most. */
function brightness(volts: number): string | undefined {
  if (volts <= 0) return undefined
  if (volts < 3) return 'glows faintly'
  if (volts < 6) return 'glows dimly'
  return volts < 9 ? 'shines brightly' : 'shines very brightly'
}

export function simulate(world: World): void {
  const all = (equipment: string) => world.things.filter((thing) => thing.equipment === equipment)
  const kind = (id: string | undefined) => (id === undefined ? undefined : world.thing(id).equipment)
  const on = (holder: string) =>
    world.things.filter(({ id }) => {
      if (world.isHidden(id)) return false
      const place = world.placeOf(id)
      return place.at === 'on' && place.id === holder
    })
  const read = (thing: Thing, property: string, text: string, setup?: string): Reading => ({
    property,
    of: thing.id,
    name: thing.name,
    value: world.value(thing.id, property) as number,
    text,
    setup,
  })
  const show = (id: string, values: Record<string, number | string | boolean>) => {
    for (const [property, value] of Object.entries(values)) world.setValue(id, property, value)
  }

  // --- Mixing and heating ---

  interface Contents {
    mixture: Mixture
    juice: boolean
    fizz: number
  }
  const clean = (): Contents => ({ mixture: EMPTY, juice: false, fizz: 0 })
  const beakers = new Map(all('beaker').map(({ id }) => [id, clean()]))
  /** Also those that a lesson hides for a moment, which are still there. */
  const coversOn = (id: string) =>
    world.things.flatMap(({ id: cover, equipment }) => {
      const place = world.placeOf(cover)
      return isCover(equipment) && place.at === 'on' && place.id === id ? [equipment] : []
    })
  const showBeaker = (id: string) => {
    const { mixture, juice, fizz } = beakers.get(id)!
    const filled = mixture.volume > 0
    const covers = coversOn(id)
    const extra = covers.reduce((sum, cover) => sum + COVERS[cover].mass, 0)
    show(id, {
      volume: mixture.volume,
      temperature: mixture.temperature,
      ph: filled ? ph(mixture) : 7,
      mass: GLASS + contentsMass(mixture) + extra,
      'cover-mass': extra,
      'heat-loss': Number(heatLoss(covers).toFixed(3)),
      cloudy: mixture.starch > 0,
      color: juice && filled ? juiceColor(ph(mixture)) : 'clear',
      fizz,
    })
  }
  const describe = (id: string) => {
    const { mixture, juice } = beakers.get(id)!
    if (!mixture.volume) return 'It is empty.'
    const color = juice ? `${world.value(id, 'color')}` : mixture.starch ? 'white' : 'clear'
    if (mixture.starch)
      return `It holds ${mixture.volume} mL of cloudy ${color} liquid. You cannot see through it.`
    return `It holds ${mixture.volume} mL of ${color} liquid.`
  }

  const mix = ({ action, target, with: tool }: Deed): Consequence | undefined => {
    if (action === 'use' && kind(target) === 'sink' && kind(tool) === 'beaker') {
      beakers.set(tool!, clean())
      showBeaker(tool!)
      return { message: 'It is clean and empty.' }
    }
    const beaker = beakers.get(target)
    if (!beaker) return
    const thing = world.thing(target)
    if (action === 'inspect') return { message: describe(target) }
    if (action === 'measure') {
      if (kind(tool) === 'ph-meter') {
        const reading = read(thing, 'ph', `pH ${(world.value(target, 'ph') as number).toFixed(1)}`)
        return { message: `It shows ${reading.text}.`, readings: [reading] }
      }
      const reading = read(thing, 'temperature', `${beaker.mixture.temperature.toFixed(1)} °C`)
      return { message: `It shows ${reading.text}.`, readings: [reading] }
    }
    if (action !== 'use') return

    if (kind(tool) === 'timer') {
      // A minute passes for everything on the bench.
      for (const [id, other] of beakers) {
        if (!other.mixture.volume) continue
        const place = world.placeOf(id)
        const heated =
          place.at === 'on' && kind(place.id) === 'hot-plate' && world.value(place.id, 'on') === true
        other.mixture = {
          ...other.mixture,
          temperature: warm(other.mixture, 60, heated, heatLoss(coversOn(id))),
        }
        showBeaker(id)
      }
      const { temperature } = beaker.mixture
      if (temperature >= 100) return { message: 'One minute has passed. The liquid is boiling.' }
      return {
        message: `One minute has passed. ${temperature > HOT ? 'Steam rises from the liquid.' : ''}`.trim(),
      }
    }

    const gas = gasReleased(beaker.mixture)
    if (kind(tool) === 'water') beaker.mixture = pour(beaker.mixture, 50)
    if (kind(tool) === 'vinegar') beaker.mixture = pour(beaker.mixture, 50, { vinegar: true })
    if (kind(tool) === 'baking-soda') beaker.mixture = addSoda(beaker.mixture, SPOON)
    if (kind(tool) === 'white-powder') {
      const { of, grams } = powderOf(world.thing(tool!))
      if (of === 'soda') beaker.mixture = addSoda(beaker.mixture, grams)
      else beaker.mixture = { ...beaker.mixture, [of]: beaker.mixture[of] + grams }
    }
    if (kind(tool) === 'cabbage-juice') beaker.juice = true
    const foams = gasReleased(beaker.mixture) - gas > 0.01
    if (foams) beaker.fizz++
    world.setValue(target, 'foaming', foams)
    showBeaker(target)
    return { message: `${foams ? 'It foams up as gas bubbles away. ' : ''}${describe(target)}` }
  }

  world.addGuard(({ action, target, with: tool, to }) => {
    const beaker = beakers.get(target)
    // Covers go on glass that can be hot, and must not meet the hot plate.
    if (action !== 'travel' && isCover(kind(target))) {
      const place = world.placeOf(target)
      const under =
        action === 'place' ? to : action === 'pick-up' && place.at === 'on' ? place.id : undefined
      const { name } = world.thing(target)
      if (under && beakers.has(under)) {
        if (beakers.get(under)!.mixture.temperature > HOT && !glovesOn())
          return `The ${world.thing(under).name} is hot enough to burn you. Put on the heat gloves from the safety station first.`
        const stand = world.placeOf(under)
        if (action === 'place' && stand.at === 'on' && kind(stand.id) === 'hot-plate')
          return `Take the ${world.thing(under).name} off the hot plate first. The ${name} could melt or burn there.`
        if (action === 'place' && coversOn(under).includes(kind(target) as Cover))
          return `There is already one like it on the ${world.thing(under).name}.`
      }
    }
    if (action === 'place' && beaker && to && kind(to) === 'hot-plate' && coversOn(target).length)
      return 'Take off the lid and the wraps first. They could melt or burn on the hot plate.'
    // Who has no goggles on hears about those first.
    const heated =
      action === 'switch-on' && kind(target) === 'hot-plate' && !noGoggles()
        ? on(target).map(({ id }) => id)
        : action === 'place' && to && kind(to) === 'hot-plate' && world.value(to, 'on') === true
          ? [target]
          : []
    const empty = heated.find((id) => beakers.get(id)?.mixture.volume === 0)
    if (empty)
      return `Pour some water into the ${world.thing(empty).name} first. Cold water can crack a hot, empty beaker.`
    if (action === 'use' && kind(target) === 'sink' && tool && beakers.has(tool) && coversOn(tool).length)
      return `Put the ${world.thing(tool).name} down and take off the lid and the wraps first.`
    if (action === 'use' && beaker && kind(tool) !== 'timer' && coversOn(target).includes('beaker-lid'))
      return 'Take off the lid first.'
    if (beaker) {
      const { name } = world.thing(target)
      const { volume, temperature } = beaker.mixture
      if (
        (action === 'measure' ||
          (action === 'use' && kind(tool) !== 'water' && kind(tool) !== 'vinegar')) &&
        !volume
      )
        return `Pour some liquid into the ${name} first.`
      if (action === 'use' && ['water', 'vinegar'].includes(kind(tool)!) && volume + 50 > BEAKER_ROOM)
        return `The ${name} is full. Empty it into the sink first.`
      if (action === 'pick-up' && temperature > HOT && !glovesOn())
        return `The ${name} is hot enough to burn you. Put on the heat gloves from the safety station, or let it cool.`
    }
    if (action === 'place' && !to && kind(target) === 'heat-gloves' && world.held !== null) {
      const { name } = world.thing(world.held)
      if ((beakers.get(world.held)?.mixture.temperature ?? 0) > HOT)
        return `Put the hot ${name} down before you take off the heat gloves.`
    }
    return null
  })
  const worn = ({ id }: { id: string }) => world.placeOf(id).at === 'worn'
  const glovesOn = () => all('heat-gloves').some(worn)
  const noGoggles = () => all('safety-goggles').length > 0 && !all('safety-goggles').some(worn)

  // --- Mass, length and volume ---

  const weigh = (): Consequence | undefined => {
    const readings: Reading[] = []
    for (const balance of all('balance')) {
      const [load] = on(balance.id)
      const mass = load ? (world.value(load.id, 'mass') as number) : 0
      const before = world.value(balance.id, 'mass') as number
      world.setValue(balance.id, 'mass', mass)
      if (load && Math.abs(mass - before) > 0.005) readings.push(read(load, 'mass', `${mass.toFixed(1)} g`))
    }
    if (readings.length) return { message: `The balance shows ${readings[0].text}.`, readings }
  }

  const measureSample = ({ action, target, with: tool, to }: Deed): Consequence | undefined => {
    for (const cylinder of all('measuring-cylinder')) {
      const pushed = on(cylinder.id).reduce((sum, { equipment }) => {
        const { mass, volume } = SAMPLES[equipment!]
        return sum + displacement(mass, volume)
      }, 0)
      world.setValue(cylinder.id, 'volume', CYLINDER_FILL + pushed)
    }
    const sample = SAMPLES[kind(target)!]
    const thing = world.thing(target)
    if (sample && action === 'place' && to && kind(to) === 'measuring-cylinder') {
      const cylinder = world.thing(to)
      const reading = read(cylinder, 'volume', `${world.value(to, 'volume')} mL`, `with the ${thing.name}`)
      const floats = sample.mass < sample.volume ? ` The ${thing.name} floats.` : ''
      return { message: `The water rises to ${reading.text}.${floats}`, readings: [reading] }
    }
    if (kind(target) === 'measuring-cylinder' && action === 'inspect')
      return { message: `The water is at ${world.value(target, 'volume')} mL.` }
    if (sample && action === 'measure' && kind(tool) === 'ruler') {
      const readings = ['length', 'diameter'].map((property) =>
        read(thing, property, `${(world.value(target, property) as number).toFixed(1)} cm`),
      )
      return { message: `It is ${readings[0].text} long and ${readings[1].text} thick.`, readings }
    }
  }

  // --- Circuits ---

  const wire = () => {
    const supply = all('power-supply').find(({ id }) => !world.isHidden(id))
    const voltage =
      supply && world.value(supply.id, 'on') ? (world.value(supply.id, 'voltage') as number) : 0
    for (const board of all('circuit-board')) {
      const parts = on(board.id)
      const layout = world.value(board.id, 'layout') as Layout
      const circuit = solveCircuit(
        voltage,
        parts.map(({ equipment }) => OHMS[equipment!]),
        layout,
      )
      show(board.id, { voltage, current: circuit.current * 1000 })
      for (const id of Object.keys(OHMS).flatMap((name) => all(name).map((thing) => thing.id))) {
        const place = world.placeOf(id)
        if (place.at === 'on' && place.id !== board.id) continue // It belongs to another board.
        const { voltage = 0, current = 0 } =
          circuit.parts[parts.findIndex((other) => other.id === id)] ?? {}
        show(id, { voltage, current: current * 1000 })
      }
    }
  }

  /** How bright each bulb is now, and how bright it was when it was last lit. In volts, at the bulb. */
  const glows = new Map(all('bulb').map(({ id }) => [id, { now: 0, lit: 0 }]))
  /** Says in words what the 3D view shows as a color, and returns what changed. */
  const glow = (): string[] =>
    [...glows].flatMap(([id, bulb]) => {
      const { name } = world.thing(id)
      const { now: before, lit } = bulb
      const now = world.value(id, 'voltage') as number
      const isSame = (volts: number) => Math.abs(now - volts) < 0.01
      const words = brightness(now)
      world.setNote(id, words ? `it ${words}` : 'it is dark')
      if (isSame(before)) return []
      bulb.now = now
      if (!words) return [`The ${name} goes dark.`]
      bulb.lit = now
      const than = isSame(lit) ? 'as bright as before' : `${now > lit ? 'brighter' : 'dimmer'} than before`
      return [`The ${name} ${words}${lit ? `, ${than}` : ''}.`]
    })

  const light = (): Consequence | undefined => {
    wire()
    const changes = glow()
    return changes.length ? { message: changes.join(' ') } : undefined
  }

  const probe = ({ action, target, with: tool }: Deed): Consequence | undefined => {
    const thing = world.thing(target)
    if (action !== 'measure' || (kind(tool) !== 'voltmeter' && kind(tool) !== 'ammeter')) return
    const place = world.placeOf(target)
    const board = place.at === 'on' ? world.thing(place.id) : thing
    const { length } = on(board.id)
    const setup = `${length} ${length === 1 ? 'part' : 'parts'} in ${world.value(board.id, 'layout')}, ${world.value(board.id, 'voltage')} V`
    const reading =
      kind(tool) === 'voltmeter'
        ? read(thing, 'voltage', `${(world.value(target, 'voltage') as number).toFixed(2)} V`, setup)
        : read(thing, 'current', `${(world.value(target, 'current') as number).toFixed(1)} mA`, setup)
    return { message: `It shows ${reading.text}.`, readings: [reading] }
  }

  world.addGuard(({ action, target, with: tool }) => {
    if (action !== 'measure' || !(kind(target)! in OHMS)) return null
    if (kind(tool) !== 'voltmeter' && kind(tool) !== 'ammeter') return null
    if (world.placeOf(target).at === 'on') return null
    return `Connect the ${world.thing(target).name} to the circuit board first.`
  })

  // --- Motion ---

  const time = () => {
    for (const ramp of all('ramp'))
      world.setValue(ramp.id, 'time', slideTime(TRACK, world.value(ramp.id, 'angle') as number))
    for (const pendulum of all('pendulum'))
      world.setValue(
        pendulum.id,
        'time',
        10 * swingTime((world.value(pendulum.id, 'length') as number) / 100),
      )
  }
  const cartOn = (ramp: string) => on(ramp).find(({ equipment }) => equipment === 'cart')

  const run = ({ action, target, with: tool }: Deed): Consequence | undefined => {
    time()
    if (action !== 'measure' || kind(tool) !== 'stopwatch') return
    const thing = world.thing(target)
    world.setValue(target, 'runs', ((world.value(target, 'runs') as number) ?? 0) + 1)
    const seconds = `${(world.value(target, 'time') as number).toFixed(2)} s`
    if (kind(target) === 'pendulum') {
      const reading = read(
        thing,
        'time',
        seconds,
        `ten swings, string of ${world.value(target, 'length')} cm`,
      )
      return { message: `Ten swings take ${reading.text}.`, readings: [reading] }
    }
    const cart = cartOn(target)!
    const load = on(cart.id).length ? `${cart.name} with a weight` : `empty ${cart.name}`
    const reading = read(thing, 'time', seconds, `${world.value(target, 'angle')} degrees, ${load}`)
    return { message: `The ${cart.name} reaches the end after ${reading.text}.`, readings: [reading] }
  }

  const loads = () => {
    for (const { id } of all('cart')) world.setValue(id, 'load', on(id).length)
    for (const { id } of all('ramp')) {
      const cart = cartOn(id)
      world.setValue(id, 'load', cart ? on(cart.id).length : 0)
    }
  }

  world.addGuard(({ action, target }) =>
    action === 'measure' && kind(target) === 'ramp' && !cartOn(target)
      ? 'Place a cart on the ramp first.'
      : null,
  )

  // Everything has its values from the start.
  for (const id of beakers.keys()) showBeaker(id)
  for (const [equipment, { mass, volume, rod }] of Object.entries(SAMPLES)) {
    for (const { id } of all(equipment)) {
      show(id, { mass, ...(rod && { length: volume / Math.PI, diameter: 2 }) })
    }
  }
  for (const [equipment, { mass }] of Object.entries(COVERS))
    for (const { id } of all(equipment)) world.setValue(id, 'mass', mass)
  for (const { id } of all('balance')) world.setValue(id, 'mass', 0)
  for (const { id } of all('measuring-cylinder')) world.setValue(id, 'volume', CYLINDER_FILL)
  for (const { id } of [...all('ramp'), ...all('pendulum')]) world.setValue(id, 'runs', 0)
  loads()
  wire()
  glow()
  time()

  // A lesson can hide or show a part without a deed.
  world.subscribe((outcome) => {
    if (outcome) return
    wire()
    glow()
    loads()
    for (const id of beakers.keys()) showBeaker(id)
  })
  world.addEffect((deed) => {
    if (deed.action === 'travel') return
    loads()
    const mixed = mix(deed)
    // A lid or a wrap can have come or gone.
    for (const id of beakers.keys()) showBeaker(id)
    const parts = [mixed, measureSample(deed), light(), probe(deed), run(deed), weigh()]
    const said = parts.filter((part) => part !== undefined)
    return {
      message: said.map(({ message }) => message).join(' '),
      readings: said.flatMap(({ readings = [] }) => readings),
    }
  })
}
