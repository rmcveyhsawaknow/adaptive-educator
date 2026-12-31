import type { Lab } from '../../schema/content'
import { midSentence, pieceName } from './names'
import {
  World,
  type Control,
  type Deed,
  type Refusal,
  type Station,
  type Thing,
} from '../interaction/world'

// Equipment is described as data, so a course can ask for it by id and no room needs code for a course.
// No three.js here. The room's scene file has a model for each equipment id.

/** What a lab says about one of its materials, such as its length. */
export type Values = NonNullable<Thing['values']>
/** What a lab calls the settings of a simulation. */
export type Names = NonNullable<Thing['names']>

/** One kind of tool, machine or safety gear. Where it names other equipment, it uses equipment ids. */
export interface Equipment extends Pick<Thing, 'name' | 'movable' | 'wearable'> {
  /** It can depend on the `values` a lab gives, such as the number of sides of a shape. */
  about: string | ((values?: Values, names?: Names) => string)
  controls?: Thing['controls'] | ((values?: Values, names?: Names) => Control[])
  /** In a label, {thing} and {tool} stand for the names, which a lab can change. */
  accepts?: Thing['accepts']
  holds?: Thing['holds']
  /** Safety gear the learner must have on to pick this up, use it or switch it on. */
  needs?: { gear: string[]; why: string }
  /** For gear that hangs where it is used, and not with the rest: the name of that station. */
  kept?: string
  /** Gear that must be off first, such as gloves near a spinning blade. */
  bars?: { gear: string[]; why: string }
  /** A switch that must be off before anyone works on this. Measuring is allowed. */
  isolatedBy?: { source: string; why: string }
  /** A machine that must be on for this tool to work. */
  runsOn?: string
}

export type Catalog = Record<string, Equipment>

export interface OutfitPlan {
  catalog: Catalog
  stations: Station[]
  /** Read after "They are at the", when safety gear is missing. */
  gearStation: string
  /** Equipment that is always there, by station. */
  fixed: Record<string, string[]>
  /** The tools each station has when no lab asks for others, by station. */
  tools: Record<string, string[]>
  start?: string
  /** What belongs to the room itself. A material must not have the id of one of these. */
  room?: Thing[]
  /** The station with room for this material of a lab. It is the one the learner starts at, unless set. */
  materialsAt?: (equipment?: string) => string | undefined
  materials?: Lab['materials']
}

function list(names: string[]): string {
  const items = names.map((name) => `the ${name}`)
  return items.length < 2 ? items.join() : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

/**
 * Sets out a room. A lab's materials take over fixed equipment of the same kind, so the lab's own id and name
 * for the welder refer to the welder in the booth. The other materials replace the usual tools. Equipment the
 * catalog does not know still appears, as a plain part that can be picked up. A material must not have the id of
 * a station. A test sets out every lab in content/ to catch that.
 */
export function outfit(plan: OutfitPlan): World {
  const { catalog, stations, fixed, tools, gearStation } = plan
  const start = (stations.find(({ id }) => id === plan.start) ?? stations[0]).id
  const materials = plan.materials ?? []
  const taken = new Set(materials.map(({ id }) => id))
  /** Each piece is a thing of its own. The first keeps the id of the material. */
  const open = materials.flatMap(({ id, name, equipment, quantity = 1, values, names }) =>
    Array.from({ length: quantity }, (_, i) => {
      const called = pieceName(name, equipment, quantity > 1 ? i + 1 : undefined, Boolean(values?.block))
      if (i === 0) return { id, equipment, label: name, material: id, values, names, name: called }
      let own = `${id}-${i + 1}`
      while (taken.has(own)) own = `${own}-more`
      taken.add(own)
      return { id: own, equipment, label: name, material: id, values, names, name: called }
    }),
  )

  const items: {
    id: string
    equipment: string
    station: string
    name?: string
    label?: string
    material?: string
    values?: Record<string, number>
    names?: Record<string, string>
  }[] = []
  for (const [station, kinds] of Object.entries(fixed)) {
    for (const equipment of kinds) {
      const at = open.findIndex((material) => material.equipment === equipment)
      const [material] = at === -1 ? [] : open.splice(at, 1)
      let id = material?.id ?? equipment
      while (!material && taken.has(id)) id = `room-${id}`
      items.push({ ...material, id, equipment, station })
    }
  }
  if (plan.materials)
    items.push(
      ...open.map((piece) => ({ ...piece, station: plan.materialsAt?.(piece.equipment) ?? start })),
    )
  else {
    for (const [station, kinds] of Object.entries(tools))
      items.push(
        ...kinds.map((equipment, i) => {
          // A kind can be listed more than once, such as the studs of a wall.
          const [many, nth] = [kinds, kinds.slice(0, i + 1)].map(
            (list) => list.filter((kind) => kind === equipment).length,
          )
          return {
            id: nth === 1 ? equipment : `${equipment}-${nth}`,
            equipment,
            station,
            ...(many! > 1 ? { name: `${catalog[equipment]!.name} ${nth}` } : {}),
          }
        }),
      )
  }

  const nameOf = ({ equipment, name }: (typeof items)[number]) =>
    name ? midSentence(name) : catalog[equipment].name
  const allOf = (equipment: string) => items.filter((item) => item.equipment === equipment)
  const things = items.map((item): Thing => {
    const { id, equipment, station, material, label, values, names } = item
    const name = nameOf(item)
    const kind = Object.hasOwn(catalog, equipment) ? catalog[equipment] : null
    if (!kind) {
      return {
        id,
        equipment,
        material,
        label,
        values,
        station,
        name,
        about: `${item.name}.`,
        movable: true,
      }
    }
    return {
      id,
      equipment,
      material,
      label,
      values,
      names,
      station,
      name,
      about: typeof kind.about === 'function' ? kind.about(values, names) : kind.about,
      movable: kind.movable,
      wearable: kind.wearable,
      controls: typeof kind.controls === 'function' ? kind.controls(values, names) : kind.controls,
      accepts: kind.accepts?.flatMap(({ with: needed, action, label, undoes }) =>
        allOf(needed).map((tool) => ({
          with: tool.id,
          action,
          undoes,
          label: label?.replace('{thing}', name).replace('{tool}', nameOf(tool)),
        })),
      ),
      holds: kind.holds && {
        ...kind.holds,
        only: kind.holds.only?.flatMap((only) => allOf(only).map((other) => other.id)),
      },
    }
  })
  const world = new World({ stations, things: [...(plan.room ?? []), ...things], start })
  world.addGuard(safetyRules(world, catalog, gearStation))
  return world
}

/** Refuses what would hurt someone in a real shop, and says why. */
function safetyRules(world: World, catalog: Catalog, gearStation: string) {
  const kindOf = (id: string): Equipment | undefined => {
    const { equipment } = world.thing(id)
    return equipment !== undefined && Object.hasOwn(catalog, equipment) ? catalog[equipment] : undefined
  }
  const named = (equipment: string) => world.things.filter((thing) => thing.equipment === equipment)
  const worn = (equipment: string) => named(equipment).find(({ id }) => world.placeOf(id).at === 'worn')
  const isOn = ({ id, controls = [] }: Thing) =>
    controls.some(({ type, property }) => type === 'switch' && world.value(id, property) === true)

  const unsafe = (message: string): Refusal => ({ message, unsafe: true })

  return ({ action, target, with: tool, to }: Deed): string | Refusal | null => {
    if (action === 'travel' || action === 'inspect') return null
    const thing = world.thing(target)

    // Putting gear on or taking it off, while something that depends on it is in use
    const takingOff = action === 'place' && world.placeOf(target).at === 'worn'
    if (action === 'wear' || takingOff) {
      for (const other of world.things) {
        if (world.isHidden(other.id)) continue // nobody could put it back or switch it off
        const held = world.held === other.id
        if (!held && !isOn(other)) continue
        const rule = kindOf(other.id)?.[takingOff ? 'needs' : 'bars']
        if (!rule?.gear.includes(thing.equipment!)) continue
        const stop = held ? `Put the ${other.name} back` : `Switch off the ${other.name}`
        return unsafe(
          `${stop} before you ${takingOff ? 'take off' : 'put on'} the ${thing.name}. ${rule.why}`,
        )
      }
      return null
    }

    if (['pick-up', 'switch-on', 'use'].includes(action)) {
      for (const id of tool ? [tool, target] : [target]) {
        const { needs, bars } = kindOf(id) ?? {}
        const extra = (bars?.gear ?? []).flatMap((gear) => worn(gear) ?? [])
        if (extra.length)
          return unsafe(`Take off ${list(extra.map(({ name }) => name))} first. ${bars!.why}`)
        const missing = (needs?.gear ?? []).flatMap((gear) => (worn(gear) ? [] : named(gear).slice(0, 1)))
        if (missing.length) {
          const names = list(missing.map(({ name }) => name))
          const places = [...new Set(missing.map(({ id }) => kindOf(id)?.kept ?? gearStation))]
          return unsafe(`Put on ${names} first. ${needs!.why} Safety gear is at ${list(places)}.`)
        }
      }
    }

    const source = action === 'use' && tool ? kindOf(tool)?.runsOn : undefined
    const machines = source ? named(source) : []
    if (machines.length && !machines.some(isOn)) return `Switch on the ${machines[0].name} first.`

    if (['use', 'connect', 'disconnect', 'set'].includes(action)) {
      // A cable on the practice board is as live as the board.
      const place = world.placeOf(target)
      for (const id of [target, to, place.at === 'on' ? place.id : undefined]) {
        const rule = id === undefined ? undefined : kindOf(id)?.isolatedBy
        const live = rule && named(rule.source).find((source) => isOn(source) && !world.isHidden(source.id))
        if (live) return unsafe(`Switch off the ${live.name} first. ${rule.why}`)
      }
    }
    return null
  }
}
