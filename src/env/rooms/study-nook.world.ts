import { World } from '../interaction/world'
import type { WorldModule } from '../registry'

export const createWorld: WorldModule['createWorld'] = () =>
  new World({ stations: [{ id: 'desk', name: 'desk' }], things: [] })
