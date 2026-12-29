import type { WorldModule } from '../registry'
import { MORE } from './workshop-more'
import { FIRST_EQUIPMENT, workshopWith } from './workshop-room'

// The workshop in one piece, for tests and types. The app downloads its two halves side by side, see
// src/env/registry.ts.

export const WORKSHOP_EQUIPMENT = { ...FIRST_EQUIPMENT, ...MORE.catalog }
export const createWorld: WorldModule['createWorld'] = workshopWith(MORE)
