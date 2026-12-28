import { shown, type Thing, type World } from './world'

function join(parts: string[]): string {
  return parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
}

/** What a thing is set to and what is on it, such as "on", "voltage 3 V" and "holding the screwdriver". */
export function stateOf(world: World, { id, controls = [] }: Thing): string[] {
  const inUse = controls.filter((control) => world.isInUse(id, control))
  const settings = inUse.map((control) => {
    const value = world.value(id, control.property)
    if (control.type === 'number') return `${control.name} ${shown(control, value as number)}`
    if (control.type === 'choice') {
      return `${control.name} ${control.options.find((option) => option.value === value)!.label}`
    }
    const state = value ? 'on' : 'off'
    return control.name ? `${control.name} ${state}` : state
  })
  if (world.noteOf(id)) settings.push(world.noteOf(id))
  const carried = world.things.filter((thing) => {
    const place = world.placeOf(thing.id)
    return place.at === 'on' && place.id === id && !world.isHidden(thing.id)
  })
  // Things in a row are read in their order.
  const position = (thing: Thing) =>
    (thing.controls ?? []).reduce((sum, one) => {
      if (one.type !== 'number' || !one.on || !world.isInUse(thing.id, one)) return sum
      // On a wall and on a map it is read row by row.
      return (
        sum +
        Number(world.value(thing.id, one.property)) * (['level', 'down'].includes(one.property) ? 100 : 1)
      )
    }, 0)
  carried.sort((a, b) => position(a) - position(b))
  if (carried.length) settings.push(`holding the ${join(carried.map(({ name }) => name))}`)
  return settings
}

/** The scene in plain sentences, for anyone who cannot see it. It changes with every action. */
export function describePlace(world: World): string {
  const at = (where: 'hand' | 'worn') =>
    world.things.filter(({ id }) => world.placeOf(id).at === where).map(({ name }) => `the ${name}`)
  const station = world.stations.find(({ id }) => id === world.station)!
  const here = world.reachable.map((thing) => {
    const state = stateOf(world, thing)
    return `${thing.name}${state.length ? ` (${state.join(', ')})` : ''}`
  })
  const elsewhere = world.stations.filter(({ id }) => id !== world.station).map(({ name }) => `the ${name}`)
  const [worn, held] = [at('worn'), at('hand')]
  return [
    `You are at the ${station.name}.`,
    station.about,
    worn.length && `You are wearing ${join(worn)}.`,
    held.length && `You are holding ${join(held)}.`,
    here.length && `Here: ${here.join(', ')}.`,
    elsewhere.length && `You can go to ${join(elsewhere)}.`,
  ]
    .filter(Boolean)
    .join(' ')
}

/** Keeps a paragraph that describes the scene. Returns the paragraph and a function that removes it. */
export function mountDescription(
  root: HTMLElement,
  world: World,
): { element: HTMLElement; remove: () => void } {
  const element = document.createElement('p')
  element.className = 'env-description'
  const refresh = () => (element.textContent = describePlace(world))
  refresh()
  const unsubscribe = world.subscribe(refresh)
  root.append(element)
  return {
    element,
    remove() {
      unsubscribe()
      element.remove()
    },
  }
}
