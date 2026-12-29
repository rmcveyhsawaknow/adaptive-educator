import type { Equipment } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { useTools, type Model } from '../lab/model-table'

// Rigs and instruments show their own numbers. The data logger writes them into the notebook. No three.js here.

/** A number from a content file, kept to what a rig can show */
export const within = (value: number | undefined, usual: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value ?? usual))

export interface Channel {
  name: string
  unit: string
  digits: number
}
export interface Logged {
  /** What the rig shows, by the property that a check can use */
  channels: Record<string, Channel>
  /** The settings that the numbers belong to, such as "at 20 m/s" */
  setup(rig: Model, world: World): string
  /** Why there is nothing to read now */
  refuse?(rig: Model, world: World): string | undefined
}

export const DATA_LOGGER = {
  'data-logger': {
    name: 'data logger',
    about: 'A small tablet with a plug. It writes down what the rigs and instruments in this room show.',
    movable: true,
  },
} satisfies Record<string, Equipment>

/** For a rig that can be read */
export const TO_LOG = {
  with: 'data-logger',
  action: 'measure' as const,
  label: 'Read the {thing} with the {tool}',
}

/** As a check sees it and as the rig shows it. Never minus zero. */
export const rounded = (value: number, digits: number) => Number(value.toFixed(digits)) + 0

/** The number with its unit */
export const asText = ({ unit, digits }: Channel, value: number) =>
  `${value.toFixed(digits)}${unit && ` ${unit}`}`

/** Rounds results as the rig shows them, so that a check, the notebook and the screen agree. */
export function rounding<Name extends string>(channels: Record<Name, Channel>) {
  return (results: Record<Name, number>) =>
    Object.fromEntries(
      (Object.entries(results) as [Name, number][])
        // A model can know more than the rig shows.
        .filter(([property]) => Object.hasOwn(channels, property))
        .map(([property, value]) => [property, rounded(value, channels[property].digits)]),
    ) as Record<Name, number>
}

/** For a rig that has nothing to show now */
export const nothing = (channels: Record<string, Channel>) =>
  Object.fromEntries(Object.keys(channels).map((property) => [property, 'none']))

export const isWorn = (world: World, gear: string) =>
  world.things.some(({ id, equipment }) => equipment === gear && world.placeOf(id).at === 'worn')

/**
 * Gear is asked for when a thing is picked up, and can come off again later. This looks at it once more before a
 * setting of a rig goes up.
 */
export function guardSettings(
  world: World,
  kinds: Record<string, Equipment>,
  properties: readonly string[],
  { gear, why }: { gear: { id: string; name: string }; why: string },
): void {
  world.addGuard(({ action, target, property = '', value }) => {
    if (action !== 'set' || !properties.includes(property)) return null
    if (!Object.hasOwn(kinds, world.thing(target).equipment ?? '')) return null
    if (Number(value) <= Number(world.value(target, property)) || isWorn(world, gear.id)) return null
    return { message: `Put on the ${gear.name} first. ${why}`, unsafe: true }
  })
}

export function logRigs(world: World, rigs: Record<string, Logged>): void {
  useTools(
    world,
    Object.fromEntries(
      Object.entries(rigs).map(([equipment, { channels, setup, refuse }]) => [
        `data-logger > ${equipment}`,
        {
          refuse: (rig: Model) => refuse?.(rig, world),
          try(rig: Model) {
            const readings = Object.entries(channels).flatMap(([property, channel]) => {
              const value = world.value(rig.id, property)
              if (typeof value !== 'number') return []
              return [{ property, value, text: `${channel.name} ${asText(channel, value)}` }]
            })
            return {
              message: `The data logger writes down: ${readings.map(({ text }) => text).join(', ')}.`,
              readings,
              setup: setup(rig, world),
            }
          },
        },
      ]),
    ),
  )
}
