import type { Equipment } from '../equipment/outfit'
import type { Control, Deed, NumberControl, Thing, World } from '../interaction/world'

// Models with settings, and results that follow from them at once. No three.js here.

export const number = (
  property: string,
  name: string,
  range: Omit<NumberControl, 'type' | 'property' | 'name'>,
): Control => ({ type: 'number', property, name, ...range })
export const choice = (property: string, name: string, options: string[]): Control => ({
  type: 'choice',
  property,
  name,
  options: options.map((option) => ({ value: option.replaceAll(' ', '-'), label: option })),
  value: options[0]!.replaceAll(' ', '-'),
})

export interface Model {
  id: string
  equipment: string
  /** A setting or a result, as a number. */
  read(property: string): number
  show(results: Record<string, number | string | boolean>): void
  /** What a person would see. It starts with a small letter and has no full stop at the end. */
  say(note: string): void
  /** What lies on it. */
  on(): Thing | undefined
}

/** The thing that lies on another one. */
export const lyingOn = (world: World, id: string) =>
  world.things.find((thing) => {
    const place = world.placeOf(thing.id)
    return place.at === 'on' && place.id === id
  })

const modelOf = (world: World, id: string): Model => ({
  id,
  equipment: world.thing(id).equipment ?? '',
  read: (property) => Number(world.value(id, property)),
  show(results) {
    for (const [property, value] of Object.entries(results)) world.setValue(id, property, value)
  },
  say: (note) => world.setNote(id, note),
  on: () => lyingOn(world, id),
})

export interface Tried {
  /** Full sentences */
  message: string
  /** What goes into the notebook. The text has the unit. */
  readings?: { property: string; value: number; text: string }[]
  /** What the readings depend on, such as "at 5 m" */
  setup?: string
}
export interface Use {
  /** Why it cannot be done now */
  refuse?(target: Model, tool: Model): string | undefined
  try(target: Model, tool: Model): Tried
}

/**
 * What happens when a tool is used on a thing or measures it, by "tool > thing" in equipment ids. Call it before
 * `runModels`, so that the models follow what the tools change.
 */
export function useTools(world: World, uses: Record<string, Use>): void {
  const find = ({ action, target, with: tool }: Deed) => {
    if (!tool || !['use', 'measure'].includes(action)) return undefined
    const [on, by] = [modelOf(world, target), modelOf(world, tool)]
    const use = uses[`${by.equipment} > ${on.equipment}`]
    return use && { use, on, by }
  }
  world.addGuard((deed) => {
    const found = find(deed)
    return found?.use.refuse?.(found.on, found.by) ?? null
  })
  world.addEffect((deed) => {
    const found = find(deed)
    if (!found) return undefined
    const { message, readings = [], setup } = found.use.try(found.on, found.by)
    const { id: of, name } = world.thing(found.on.id)
    return { message, readings: readings.map((reading) => ({ ...reading, of, name, setup })) }
  })
}

const TOLD = ['set', 'switch-on', 'switch-off']
/** Works out every model now and after each deed. When the learner changes one, they hear what it does. */
export function runModels(
  world: World,
  kinds: Record<string, Equipment>,
  update: (model: Model) => void,
): void {
  const models = world.things.flatMap(({ id, equipment = '' }): Model[] =>
    Object.hasOwn(kinds, equipment) ? [modelOf(world, id)] : [],
  )
  if (!models.length) return
  models.forEach(update)
  world.subscribe((outcome) => {
    // A lesson can set things out without a deed.
    if (!outcome) models.forEach(update)
  })
  world.addEffect(({ action, target, to }) => {
    if (action === 'travel') return
    models.forEach(update)
    // What is laid on a model changes what it shows, and so does a setting of what already lies there.
    const isPut = action === 'place' || action === 'connect'
    const changed = isPut ? to : TOLD.includes(action) ? target : undefined
    if (changed === undefined) return
    const place = world.placeOf(changed)
    const message = [changed, ...(place.at === 'on' ? [place.id] : [])]
      .filter((id) => models.some((model) => model.id === id))
      .flatMap((id) => world.noteOf(id) || [])
      .map((note) => `${note[0]!.toUpperCase()}${note.slice(1)}.`)
      .join(' ')
    return message ? { message } : undefined
  })
}
