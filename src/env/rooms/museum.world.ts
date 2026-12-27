import type { Thing } from '../interaction/world'
import { World } from '../interaction/world'
import { EMPTY_WING, wallIds, yearName } from '../museum/wing'
import type { WorldModule } from '../registry'

/** A gallery for each room of the wing, with its exhibits. Everything comes from the wing's content file. */
export const createWorld: WorldModule['createWorld'] = ({ bay, wing = EMPTY_WING }) =>
  new World({
    start: bay,
    stations: wing.rooms.map(({ id, title }) => ({ id, name: `room “${title}”` })),
    things: wing.rooms.flatMap((room): Thing[] => {
      const ids = wallIds(wing, room)
      const { panel, timeline = [], exhibits } = room
      return [
        ...(panel
          ? [
              {
                id: ids.panel,
                name: 'wall panel',
                station: room.id,
                about: `It introduces “${room.title}”. Its words are on the label.`,
              },
            ]
          : []),
        ...(timeline.length
          ? [
              {
                id: ids.timeline,
                name: 'timeline',
                station: room.id,
                about: `${[...timeline]
                  .sort((a, b) => a.year - b.year)
                  .map(({ year, label }) => `${yearName(year)}: ${label}`)
                  .join('. ')}.`,
              },
            ]
          : []),
        ...exhibits.map(({ id, name, about }) => ({ id, name, about, station: room.id })),
      ]
    }),
  })
