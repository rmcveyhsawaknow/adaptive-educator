import { BUILDING, simulateBuilding } from '../equipment/building'
import { CARPENTRY, simulateCarpentry } from '../equipment/carpentry'
import { FIXTURES, simulateFixtures } from '../equipment/fixtures'
import { METAL, simulateMetal } from '../equipment/metal'
import type { Catalog } from '../equipment/outfit'
import { REPAIR, simulateRepair } from '../equipment/repair'
import { simulateWarehouse, WAREHOUSE } from '../equipment/warehouse'
import type { More } from './workshop-room'

// The equipment of the later trades and its rules. A download of its own, because one part of the app may not be
// larger than 60 KB. src/env/registry.ts asks for it together with workshop-room.ts.

export const MORE = {
  catalog: { ...BUILDING, ...METAL, ...CARPENTRY, ...REPAIR, ...FIXTURES, ...WAREHOUSE } satisfies Catalog,
  simulate(world) {
    simulateBuilding(world)
    simulateMetal(world)
    simulateCarpentry(world)
    simulateRepair(world)
    simulateFixtures(world)
    simulateWarehouse(world)
  },
} satisfies More
