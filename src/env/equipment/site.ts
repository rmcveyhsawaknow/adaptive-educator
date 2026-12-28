import type { Lab } from '../../schema/content'
import type { Station, World } from '../interaction/world'
import type { WorldModule } from '../registry'
import { WORK_TABLE } from './order'
import { outfit, type Catalog } from './outfit'
import { simulateTable, TABLETOP } from './tabletop'

// What rooms with rigs and instruments have in common: benches, tools, and a table for the cards and charts that a
// lab brings. No three.js here. `site-scene.ts` draws such a room.

/** Things that are measured in inches. Rooms that measure in centimeters do without them. */
const IN_INCHES = ['fraction-strip', 'paper-strip', 'paper-card']

/** What goes on the work table of a room, and never on its benches, so that a chart never covers an experiment. */
export function tableFor(equipment: Catalog, alsoOnTray: readonly string[] = []) {
  const kinds = Object.entries(TABLETOP).filter(
    ([id]) => !Object.hasOwn(equipment, id) && !IN_INCHES.includes(id),
  )
  const catalog: Catalog = {
    ...Object.fromEntries(kinds),
    tray: {
      ...TABLETOP.tray!,
      holds: {
        action: 'place',
        // Long tools and bottles have no place on it.
        only: [
          ...kinds.flatMap(([id, { movable }]) => (movable && id !== 'tray' ? [id] : [])),
          ...alsoOnTray,
        ],
        capacity: 24,
      },
    },
  }
  const isForTable = (kind = '') => Object.hasOwn(catalog, kind)
  return {
    catalog,
    needsTable: (materials: Lab['materials'] = []) =>
      materials.some(({ equipment: kind }) => isForTable(kind)),
    materialsAt: (kind?: string) => (isForTable(kind) ? WORK_TABLE : undefined),
  }
}

export interface SitePlan {
  equipment: Catalog
  /** The learner starts at the first one, unless a course says otherwise. */
  stations: Station[]
  /** Where the safety gear is, as it is read after "Safety gear is at the". */
  gearStation: string
  /** Rigs and gear that stay where they are, by station. */
  fixed: Record<string, string[]>
  /** The tools each station has when no lab asks for others, by station. */
  tools: Record<string, string[]>
  simulate(world: World): void
}

export interface Site extends WorldModule {
  /** All that a course can ask for in this room */
  equipment: Catalog
  /** What only this room has */
  own: Catalog
  needsTable(materials?: Lab['materials']): boolean
}

export function site({ equipment, stations, gearStation, fixed, tools, simulate }: SitePlan): Site {
  const table = tableFor(equipment)
  return {
    equipment: { ...table.catalog, ...equipment },
    own: equipment,
    needsTable: table.needsTable,
    createWorld({ bay, materials }) {
      const hasTable = table.needsTable(materials)
      const world = outfit({
        catalog: { ...table.catalog, ...equipment },
        gearStation,
        stations: [...stations, ...(hasTable ? [{ id: WORK_TABLE, name: 'work table' }] : [])],
        fixed,
        tools,
        start: bay,
        materials,
        materialsAt: table.materialsAt,
      })
      simulate(world)
      if (hasTable) simulateTable(world)
      return world
    },
  }
}
