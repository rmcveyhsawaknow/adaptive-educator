import type { World } from '../../src/env/interaction/world'
import type { Procedure } from '../../src/env/procedure/session'

/** Does the steps of a lab or a practical task in order, as a learner who knows what to do. */
export function follow(world: World, stages: Procedure['stages']): void {
  for (const { id, action, target, to, with: tool, check } of stages.flatMap(({ steps }) => steps)) {
    const units = world.things
      .filter((thing) => (thing.material ?? thing.id) === target)
      .map((thing) => thing.id)
    const unit = units[0] ?? target
    const go = (thing: string) => {
      const station = world.stationOf(thing)
      if (station && station !== world.station) world.perform(`travel:${station}`)
    }
    if (action === 'place' && to && check.type === 'equals' && check.property === 'placed') {
      const free = units.filter((one) => world.placeOf(one).at === 'home')
      for (const one of free.slice(0, Number(check.value))) {
        if (world.held) world.perform(`put-back:${world.held}`)
        go(one)
        world.perform(`pick-up:${one}`)
        go(to)
        world.perform(`receive:${to}`)
      }
      continue
    }
    const carried = tool ?? (['place', 'connect'].includes(action) && to ? unit : undefined)
    if (world.held && world.held !== carried) world.perform(`put-back:${world.held}`)
    if (action === 'mark' && check.type === 'range') {
      // Where to draw the line is set on the board first.
      go(unit)
      world.set(unit, check.property, (check.min + check.max) / 2)
    }
    if (carried && !world.held) {
      go(carried)
      world.perform(`pick-up:${carried}`)
    }
    go(to ?? unit)
    const value = check.type === 'equals' ? check.value : undefined
    if (action === 'set' && check.type === 'equals' && typeof value === 'number') {
      world.set(target, check.property, value)
      continue
    }
    const doing = world
      .actionsFor(to ?? unit)
      .find(({ deed }) => deed.action === action && (action !== 'set' || deed.value === value))
    if (!doing) throw new Error(`"${id}" cannot be done now`)
    const { done, message } = world.perform(doing.id)
    if (!done) throw new Error(`"${id}" was refused: ${message}`)
  }
}
