import type { Equipment } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { useTools, type Model } from '../lab/model-table'

// The rigs of the test hall show their own numbers. The data logger writes them into the notebook. No three.js here.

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
    about:
      'A small tablet with a plug. Every rig in the hall has a socket for it. It writes down what the rig shows.',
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
      (Object.entries(results) as [Name, number][]).map(([property, value]) => [
        property,
        rounded(value, channels[property].digits),
      ]),
    ) as Record<Name, number>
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
