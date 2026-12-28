import type { World } from '../interaction/world'

/**
 * Keeps what lies on a holder in an order that the learner can change. A new piece goes to the end. Each piece
 * has a number control `position`, which moves it, and the others make room. Call the result for the ids in order.
 */
export function arrange(world: World, holder: string, what: string): () => string[] {
  let order: string[] = []
  const isOn = (id: string) => {
    const place = world.placeOf(id)
    return place.at === 'on' && place.id === holder
  }
  const refresh = () => {
    const on = world.things.filter(({ id }) => isOn(id)).map(({ id }) => id)
    const before = order
    order = [...order.filter((id) => on.includes(id)), ...on.filter((id) => !order.includes(id))]
    // Beside a holder nothing has a place, so a check on its place can't pass.
    for (const id of before) if (world.placeOf(id).at !== 'on') world.setValue(id, 'position', 0)
    for (const [i, id] of order.entries()) world.setValue(id, 'position', i + 1)
  }
  world.addGuard(({ action, target, property }) => {
    if (action !== 'set' || property !== 'position') return null
    if (!order.includes(target))
      // Another holder can have it.
      return world.placeOf(target).at === 'on'
        ? null
        : `Put the ${world.thing(target).name} in the ${what} first.`
    return null
  })
  world.addEffect(({ action, target, property, value }) => {
    if (action === 'set' && property === 'position' && order.includes(target)) {
      order = order.filter((id) => id !== target)
      order.splice(Number(value) - 1, 0, target)
    }
    refresh()
    return undefined
  })
  refresh()
  return () => order
}
