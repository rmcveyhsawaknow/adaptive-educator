// More than any lab needs, so tests see a full table.
import type { Lab } from '../../src/schema/content'

const material = (equipment: string, quantity = 1, values = {}, id = equipment) => ({
  id: `my-${id}`,
  name: `Lab ${id.replace('-', ' ')}`,
  equipment,
  quantity,
  values,
})

export const MATERIALS: Lab['materials'] = [
  material('fraction-strip'),
  material('fraction-strip', 2, { share: 1 / 2 }, 'half-strip'),
  material('fraction-strip', 4, { share: 1 / 4 }, 'fourth-strip'),
  material('paper-card', 1, { length: 5 }),
  material('paper-strip', 2, { length: 2.375 }),
  material('ruler'),
  material('card', 3),
  material('chart'),
  material('tray'),
  material('counter', 6),
  material('pencil'),
  material('highlighter'),
  material('mystery'),
]
