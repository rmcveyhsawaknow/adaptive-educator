import type { StudyModel } from '../../schema/content'
import { STUDY_STAND } from '../equipment/order'
import { isOrAre, isPlural } from '../interaction/words'
import type { World } from '../interaction/world'
import { hiddenIn, said, STUDY_MODEL, things } from './model'

// What a study model does in a room: which views show which parts, and what is said after a change. No three.js here,
// so the 3D view, the 2D mode and lab checks share it. `place.ts` draws it.

/** A study model that an activity puts in its room. */
export interface StudyRequest {
  /** What the activity calls it. Its parts are `<id>-<part>`. */
  id: string
  /** The name that a lab gave it. The model has one of its own. */
  name?: string
  model: StudyModel
  /** The address of a file with its shapes, such as "low.glbz", or of a picture. */
  media: (file: string) => string
}

/** What the room itself gets: everything but the model, which stands in it in the same way everywhere. */
export function withoutModel<T extends { materials?: { equipment?: string }[] }>(request: T): T {
  const { materials } = request
  if (!materials) return request
  return { ...request, materials: materials.filter(({ equipment }) => equipment !== STUDY_MODEL) }
}

/** Sets the model on a stand of its own in a room. */
export function standIn(world: World, { id, name, model }: StudyRequest, first: boolean): void {
  const all = things(model, id, STUDY_STAND, name)
  const [thing, ...parts] = all
  world.extend({ station: { id: STUDY_STAND, name: `stand with the ${thing.name}` }, things: all, first })
  const partOf = new Map(parts.map((part, i) => [part.id, model.parts[i]]))
  const view = () => String(world.value(id, 'view'))
  world.setValue(id, 'part', 'none')
  /** Works out the readings that follow a setting, and says them. */
  const read = (property?: string) => {
    const { settings = [], readings = [] } = model
    const now = readings.map(({ property, name, setting, from, to, unit }) => {
      const { min, max } = settings.find((entry) => entry.property === setting)!
      const share = (Number(world.value(id, setting)) - min) / (max - min)
      const value = Number((from + share * (to - from)).toFixed(6))
      world.setValue(id, property, value)
      const shown = `${value.toLocaleString('en-US', { maximumFractionDigits: value < 100 ? 1 : 0 })} ${unit}`
      return { name, setting, shown }
    })
    // It is there to read at any time, in the description too, and not only right after a change.
    const step = model.steps?.[Number(world.value(id, 'step')) - 1]
    const seen = step && !step.name ? [step.body.replace(/\.$/, '')] : []
    world.setNote(id, [...now.map(({ name, shown }) => `${name} ${shown}`), ...seen].join(', '))
    return now
      .filter(({ setting }) => setting === property)
      .map(({ name, shown }) => `${name[0].toUpperCase()}${name.slice(1)}: ${shown}.`)
      .join(' ')
  }
  read()

  world.addGuard(({ action, target }) => {
    const part = partOf.get(target)
    if (action !== 'inspect' || !part) return null
    const { name } = world.thing(target)
    if (hiddenIn(model, view()).includes(part.id))
      return `The ${name} ${isOrAre(name)} taken off in this view. Choose another view to see ${isPlural(name) ? 'them' : 'it'}.`
    return part.layer === 'inside' && view() === 'complete'
      ? `The ${name} ${isOrAre(name)} inside. Make the ${thing.name} transparent or cut it open first.`
      : null
  })
  let last = world.focus
  world.subscribe(() => {
    // Turning away from everything brings all parts back.
    if (last !== null && world.focus === null) world.setValue(id, 'part', 'none')
    last = world.focus
  })
  world.addEffect(({ action, target, property }) => {
    const part = partOf.get(target)
    if (part) {
      world.setValue(id, 'part', part.id)
      return
    }
    if (target !== id) return
    // Looking at the whole again, or at another side of it
    world.setValue(id, 'part', 'none')
    if (action === 'inspect' || property === 'view') return { message: said(model, view()) }
    if (property === 'step') {
      world.setValue(id, 'running', false)
      read()
      const step = model.steps?.[Number(world.value(id, 'step')) - 1]
      return step && { message: step.body }
    }
    if (property === 'running') world.setValue(id, 'step', 0)
    return { message: read(property) }
  })
}
