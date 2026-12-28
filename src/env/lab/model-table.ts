import type { Equipment } from '../equipment/outfit'
import type { Control, NumberControl, Thing, World } from '../interaction/world'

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

/** Works out every model now and after each deed. When the learner changes one, they hear what it does. */
export function runModels(
  world: World,
  kinds: Record<string, Equipment>,
  update: (model: Model) => void,
): void {
  const models = world.things.flatMap(({ id, equipment = '' }): Model[] =>
    Object.hasOwn(kinds, equipment)
      ? [
          {
            id,
            equipment,
            read: (property) => Number(world.value(id, property)),
            show(results) {
              for (const [property, value] of Object.entries(results)) world.setValue(id, property, value)
            },
            say: (note) => world.setNote(id, note),
            on: () => lyingOn(world, id),
          },
        ]
      : [],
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
    // What is laid on a model changes what it shows.
    const changed = action === 'place' && to !== undefined ? to : action === 'set' ? target : undefined
    if (!models.some(({ id }) => id === changed)) return
    const note = world.noteOf(changed!)
    return note ? { message: `${note[0]!.toUpperCase()}${note.slice(1)}.` } : undefined
  })
}
