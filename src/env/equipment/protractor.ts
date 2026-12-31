import type { Thing, World } from '../interaction/world'
import { number } from './numbers'
import type { Catalog, Values } from './outfit'

// A sheet with a protractor, for drawing an angle of a given size. The learner turns one ray and reads where it crosses
// the scales. Nothing here ever says how large the angle is, because reading that is the task. No three.js here.

export const PROTRACTOR = 'protractor-board'

/** Where the learner reads a place on a scale, as the eye finds it: from the last number on, by small marks. */
function mark(degrees: number): string {
  const past = degrees % 10
  return past ? `${past} mark${past > 1 ? 's' : ''} past ${degrees - past}` : `at ${degrees}`
}

/** Both scales, as they are printed. The inner one starts on the right, and the outer one on the left. */
export const scalesAt = (angle: number, opens: unknown) => {
  const inner = opens === 'left' ? 180 - angle : angle
  return { inner, outer: 180 - inner }
}

const opensAt = ({ 'opens-left': left }: Values = {}) => (left === 1 ? 'left' : 'right')

export const PROTRACTORS = {
  [PROTRACTOR]: {
    name: 'protractor board',
    about:
      'A sheet with a corner point and two rays that start there, a green and a red one. A half round protractor lies on it, with its middle on the corner. It has a small mark for every degree, and numbers at every ten in two scales. The inner scale goes from 0 on the right over the top to 180 on the left. The outer scale goes from 0 on the left over the top to 180 on the right.',
    controls: (values) => [
      {
        type: 'choice',
        property: 'opens',
        name: 'direction of the green ray',
        options: [
          { value: 'right', label: 'right' },
          { value: 'left', label: 'left' },
        ],
        value: opensAt(values),
      },
      number('angle', 'red ray', {
        min: 0,
        max: 180,
        value: Math.min(180, Math.max(0, Math.round(values?.['start-angle'] ?? 90))),
        moves: ['Turn the red ray away from the green one', 'Turn the red ray toward the green one'],
        // The scales are read, and not the buttons.
        toldByModel: true,
      }),
    ],
  },
} satisfies Catalog as Catalog

/** Where the red ray crosses both scales, or would at another angle. */
export function rayAt(world: World, id: string, angle = Number(world.value(id, 'angle'))): string {
  const { inner, outer } = scalesAt(angle, world.value(id, 'opens'))
  return `${mark(inner)} on the inner scale, ${mark(outer)} on the outer scale`
}

/** Lets the setting of the red ray say where it crosses, whichever way the green one points. */
export function readScales(world: World, { id, controls = [] }: Thing): void {
  for (const control of controls)
    if (control.type === 'number') control.show = (angle) => rayAt(world, id, angle)
}

/** Says where the first ray is. Which of the two scales counts is for the learner to find out. */
export function layProtractor(world: World, { id }: Thing): void {
  const left = world.value(id, 'opens') === 'left'
  // Its place on the inner scale, for the drawing.
  world.setValue(id, 'first-ray', left ? 180 : 0)
  const [side, scale] = left ? ['left', 'outer'] : ['right', 'inner']
  world.setNote(id, `the green ray points ${side}, to 0 on the ${scale} scale`)
}
