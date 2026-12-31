import type { Consequence, Reading, World } from '../interaction/world'

// What the electrical bench shows for the way a learner has wired it. It is a model of one circuit with household
// voltage, for learning what each mistake looks like on a meter. Nothing here can hurt anyone.

/** Volts between hot and neutral in a US home. */
const VOLTS = 120

const DEVICES = ['outlet', 'light-switch']
const ON_THE_BOARD = ['electrical-cable', ...DEVICES]
const OUTLET_WIRES = ['hot-to', 'neutral-to', 'ground-to']

interface Measured {
  /** Hot to neutral. */
  voltage: number
  toGround: number
  neutralToGround: number
  /** What the learner can take from it. */
  meaning: string
}

export interface Circuit extends Measured {
  /** Hot to neutral where the cable from the breaker comes in. It is live even when a switch keeps the lamp dark. */
  atFeed: number
  lit: boolean
  /** Why the breaker trips when the power comes on. */
  short: string | null
}

const kindOf = (world: World, id: string) => world.things.find((thing) => thing.id === id)?.equipment
const allOf = (world: World, equipment: string) =>
  world.things.filter((thing) => thing.equipment === equipment).map(({ id }) => id)
const isOn = (world: World, id: string) => world.value(id, 'on') === true

/** What is connected to a board, in the order of its places. */
function connected(world: World, board: string): string[] {
  return world.things
    .flatMap(({ id }) => {
      const place = world.placeOf(id)
      return place.at === 'on' && place.id === board ? [{ id, slot: place.slot }] : []
    })
    .sort((a, b) => a.slot - b.slot)
    .map(({ id }) => id)
}

/** Screws only count where the learner has a screwdriver to tighten them with. */
const isTight = (world: World, board: string) =>
  world.value(board, 'tight') === true || !allOf(world, 'screwdriver').length

function outletShort(world: World, outlet: string): string | null {
  const [hot, neutral, ground] = OUTLET_WIRES.map((wire) => world.value(outlet, wire))
  if (hot === 'none') return null
  if (hot === neutral) return 'The black hot wire and the white neutral wire share a screw.'
  if (hot === ground) return 'The black hot wire and the bare ground wire share a screw.'
  return null
}

/** What a meter in the slots of an outlet shows. */
function measureOutlet(world: World, outlet: string, board: string): Measured {
  const [hot, neutral, ground] = OUTLET_WIRES.map((wire) => world.value(outlet, wire))
  const tight = isTight(world, board)
  /** Volts at a screw, or null when nothing holds it at a voltage. */
  const at = (screw: string) => {
    if (hot === screw) return VOLTS
    // Loose screws mean that the way back from the silver screw is open.
    if (neutral === screw && tight) return 0
    return ground === screw && (tight || screw !== 'silver') ? 0 : null
  }
  const between = (a: number | null, b: number | null) => (a === null || b === null ? 0 : Math.abs(a - b))
  const [brass, silver, green] = ['brass', 'silver', 'green'].map(at)
  const seen = {
    voltage: between(brass, silver),
    toGround: between(brass, green),
    neutralToGround: between(silver, green),
  }
  const meaning = () => {
    if (green === VOLTS)
      return 'The green screw is live. The metal of anything plugged in here would be live too.'
    if (silver === VOLTS)
      return 'The black hot wire is on the silver screw, so the side that should be safe is live.'
    if (hot === 'none') return 'No black hot wire is on the outlet yet.'
    if (!tight)
      return 'The white neutral wire is loose, so nothing plugged in would run. The outlet is still live.'
    if (ground === 'silver')
      return 'The bare ground wire is on the silver screw, so it would carry current. Then metal that people touch can become live. Only the white neutral wire belongs there.'
    if (neutral !== 'silver')
      return 'The white neutral wire is not on the silver screw. Nothing plugged in would run, but the outlet is live.'
    if (ground !== 'green')
      return 'The green screw has no ground wire. If a hot wire touches metal, nothing would trip the breaker.'
    return 'This is right for an outlet.'
  }
  return { ...seen, meaning: meaning() }
}

const DEAD = { voltage: 0, toGround: 0, neutralToGround: 0 }
const FULL = { voltage: VOLTS, toGround: VOLTS, neutralToGround: 0 }
/** The white neutral wire is open behind the lamp, so the hot wire makes both sides of the bulb live. */
const OPEN_NEUTRAL = { voltage: 0, toGround: VOLTS, neutralToGround: VOLTS }

/** What a meter at the lamp holder shows. */
function measureLamp(world: World, board: string, lightSwitch: string | undefined): Measured {
  const wire = lightSwitch === undefined ? 'joined' : world.value(lightSwitch, 'wire')
  const closed = lightSwitch !== undefined && isOn(world, lightSwitch)
  if (wire === 'none')
    return { ...DEAD, meaning: 'No wire goes through the switch yet, so none reaches the lamp.' }
  if (wire === 'hot' && !closed)
    return {
      ...DEAD,
      meaning: 'The switch is off and cuts the black hot wire, so there is no voltage at the lamp.',
    }
  if (wire === 'neutral' && !closed)
    return {
      ...OPEN_NEUTRAL,
      meaning:
        'The lamp is dark, but its holder is still live. The switch cuts the white neutral wire. It belongs in the black hot wire.',
    }
  if (!isTight(world, board))
    return {
      ...OPEN_NEUTRAL,
      meaning:
        'The lamp is dark, but its holder is live. The white neutral wire is loose, so the screws have to be tightened.',
    }
  if (wire === 'across')
    return {
      ...FULL,
      meaning:
        'The lamp has power although its switch is off. The switch sits between the black hot wire and the white neutral wire, and would make a short circuit.',
    }
  if (wire === 'neutral')
    return {
      ...FULL,
      meaning:
        'The lamp has power. Measure again with the switch off, to see whether the switch cuts the right wire.',
    }
  return {
    ...FULL,
    meaning:
      wire === 'hot'
        ? 'The lamp has power. Measure again with the switch off, to see whether the switch cuts the right wire.'
        : 'The lamp has power, and no switch can turn it off.',
  }
}

/** Works out one board. Things that are not connected to it have no part in it. */
export function readCircuit(world: World, board: string): Circuit {
  const parts = connected(world, board)
  const of = (kind: string) => parts.filter((id) => kindOf(world, id) === kind)
  const cables = of('electrical-cable')
  const wired = Number(world.value(board, 'wired') ?? 0) > 0
  // The first cable brings the power, unless the board came with it.
  const hasFeed = wired || cables.length > 0
  const toLamp = cables.length > (wired ? 0 : 1)
  const [outlets, [lightSwitch]] = [of('outlet'), of('light-switch')]

  const across =
    of('light-switch').some((id) => world.value(id, 'wire') === 'across' && isOn(world, id)) &&
    'The switch joins the black hot wire to the white neutral wire.'
  const short = hasFeed
    ? across || (outlets.map((id) => outletShort(world, id)).find((reason) => reason !== null) ?? null)
    : null

  const breakers = allOf(world, 'breaker')
  const none = { ...DEAD, atFeed: 0, lit: false, short }
  if (!hasFeed) return { ...none, meaning: 'No cable brings power to the board yet.' }
  if (!breakers.some((id) => isOn(world, id)))
    return { ...none, meaning: 'The breaker is off, and the board is dead.' }
  const lamp = toLamp ? measureLamp(world, board, lightSwitch) : undefined
  const shown =
    lamp ??
    (outlets.length
      ? measureOutlet(world, outlets[0], board)
      : { ...FULL, meaning: 'The ends of the cable are live.' })
  return { ...shown, atFeed: VOLTS, lit: lamp?.voltage === VOLTS, short }
}

/** Adds the rules and the readings of the electrical bench. */
export function simulateWiring(world: World): void {
  const kind = (id?: string) => (id === undefined ? undefined : kindOf(world, id))
  const lockOn = (breaker: string) =>
    allOf(world, 'breaker-lock').find((id) => {
      const place = world.placeOf(id)
      return place.at === 'on' && place.id === breaker
    })
  const boardOf = (id: string) => {
    const place = world.placeOf(id)
    return place.at === 'on' && kind(place.id) === 'practice-board' ? place.id : undefined
  }

  world.addGuard(({ action, target, to }) => {
    if (action === 'switch-on' && kind(target) === 'breaker') {
      const lock = lockOn(target)
      if (lock)
        return `The ${world.thing(lock).name} keeps the breaker off. Only the person who put it on takes it off, when the work is done.`
    }
    if (action === 'place' && to !== undefined && kind(to) === 'breaker' && isOn(world, to))
      return `Switch off the ${world.thing(to).name} first. A lock only holds a breaker that is off.`
    if (action === 'set' && DEVICES.includes(kind(target) ?? '') && !boardOf(target))
      return `Connect the ${world.thing(target).name} to the practice board first.`
    return null
  })

  /** What was on a board before the last deed, to see when a joint was opened. */
  const wasOn = new Map<string, string>()

  world.addEffect(({ action, target, with: tool }): Consequence | undefined => {
    if (action === 'travel') return undefined
    const messages: string[] = []
    const readings: Reading[] = []

    for (const id of ON_THE_BOARD.flatMap((equipment) => allOf(world, equipment))) {
      const [board, before] = [boardOf(id), wasOn.get(id)]
      if (board === before) continue
      for (const changed of [board, before]) if (changed) world.setValue(changed, 'tight', false)
      if (board) wasOn.set(id, board)
      else {
        wasOn.delete(id)
        for (const control of world.thing(id).controls ?? [])
          if (control.type === 'choice') world.setValue(id, control.property, control.value)
      }
    }
    if (action === 'set' && DEVICES.includes(kind(target) ?? ''))
      world.setValue(boardOf(target)!, 'tight', false)
    if (action === 'use' && kind(target) === 'practice-board' && kind(tool) === 'screwdriver') {
      world.setValue(target, 'tight', true)
      messages.push('Every screw is tight, and no wire moves when you pull it.')
    }

    const boards = allOf(world, 'practice-board')
    for (const board of boards) {
      const { short } = readCircuit(world, board)
      const live = allOf(world, 'breaker').filter((id) => isOn(world, id))
      if (!short || !live.length) continue
      for (const id of live) world.setValue(id, 'on', false)
      messages.push(
        `Click! The breaker trips at once and is off again. ${short} So much current flows that the breaker cuts the power before the wires get hot. Leave it off, lock it and prove the board dead. Then find the mistake.`,
      )
    }
    showResult()

    if (action === 'measure' && kind(tool) === 'multimeter') {
      const isBoard = kind(target) === 'practice-board'
      const board = isBoard ? target : boardOf(target)
      const alwaysLive = kind(target) === 'test-point'
      const isOutlet = kind(target) === 'outlet'
      if (isBoard || isOutlet || alwaysLive) {
        const circuit = board === undefined ? undefined : readCircuit(world, board)
        const powered = circuit !== undefined && allOf(world, 'breaker').some((id) => isOn(world, id))
        const measured: Measured = alwaysLive
          ? { ...FULL, meaning: 'Your meter works.' }
          : !circuit
            ? { ...DEAD, meaning: 'The outlet is not connected to anything.' }
            : isOutlet && powered && !circuit.short
              ? measureOutlet(world, target, board!)
              : circuit
        const { name } = world.thing(target)
        const add = (property: string, value: number) =>
          readings.push({ property, of: target, name, value, text: `${value} V` })
        add('voltage', measured.voltage)
        add('voltage-to-ground', measured.toGround)
        add('voltage-neutral-to-ground', measured.neutralToGround)
        const said = [
          `Hot to neutral: ${measured.voltage} V. Hot to ground: ${measured.toGround} V. Neutral to ground: ${measured.neutralToGround} V.`,
          measured.meaning,
        ]
        if (circuit) {
          add('voltage-at-feed', circuit.atFeed)
          if (circuit.atFeed && !measured.voltage)
            said.push(
              `The board is not dead: the cable from the breaker still has ${circuit.atFeed} V. Switch off the breaker, lock it and test again before you touch anything.`,
            )
        }
        messages.push(said.join(' '))
      }
    }
    return { message: messages.join(' ') || undefined, readings }
  })

  /** Keeps what steps can check, and what a person would see on the board. */
  function showResult() {
    // A step can ask in `given` whether the lock was on when the board was tested.
    for (const id of allOf(world, 'breaker')) world.setValue(id, 'locked', lockOn(id) !== undefined)
    for (const board of allOf(world, 'practice-board')) {
      const { lit } = readCircuit(world, board)
      const parts = connected(world, board)
      world.setValue(board, 'lit', lit)
      // A step that switches something on can check the lamp.
      for (const id of [
        ...parts.filter((part) => kind(part) === 'light-switch'),
        ...allOf(world, 'breaker'),
      ])
        world.setValue(id, 'lit', lit)
      const names = parts.map((id) => world.thing(id).name)
      const isWired = Number(world.value(board, 'wired') ?? 0) > 0
      const notes = [
        names.length
          ? `connected: ${names.join(', ')}`
          : isWired
            ? 'a cable from the breaker is in it'
            : 'no wires in it',
        lit ? 'the lamp is lit' : 'the lamp is dark',
      ]
      if (names.length && !isTight(world, board)) notes.push('the screws are loose')
      world.setNote(board, notes.join(', '))
    }
  }
  showResult()
}
