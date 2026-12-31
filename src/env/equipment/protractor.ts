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
export const scalesAt = (angle: number, left: boolean) => {
  const inner = left ? 180 - angle : angle
  return { inner, outer: 180 - inner }
}

/** The green ray points to the left, so the outer scale counts. */
export const isLeft = ({ 'opens-left': left }: Values = {}) => left === 1

/** Where the red ray crosses both scales. Which of them counts is for the learner to find out. */
export function rayAt(angle: number, values?: Values): string {
  const { inner, outer } = scalesAt(angle, isLeft(values))
  return `${mark(inner)} on the inner scale, ${mark(outer)} on the outer scale`
}

export const PROTRACTORS = {
  [PROTRACTOR]: {
    name: 'protractor board',
    about: (values) =>
      `A sheet with a corner point and two rays that start there, a green and a red one. A half round protractor lies on it, with its middle on the corner. It has a small mark for every degree, and numbers at every ten in two scales. The inner scale goes from 0 on the right over the top to 180 on the left. The outer scale goes from 0 on the left over the top to 180 on the right. The green ray points to the ${isLeft(values) ? 'left' : 'right'} and stays there.`,
    controls: (values) => [
      number('angle', 'red ray', {
        min: 0,
        max: 180,
        value: Math.min(180, Math.max(0, Math.round(values?.['start-angle'] ?? 90))),
        moves: ['Turn the red ray away from the green one', 'Turn the red ray toward the green one'],
        // The scales are read, and not the buttons.
        toldByModel: true,
        show: (angle) => rayAt(angle, values),
      }),
    ],
  },
} satisfies Catalog as Catalog
