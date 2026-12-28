// What setup asks and offers. Only words and rules, so tests can read them without a browser.
// The saved ids may never change their meaning. The order is the order on screen.
import type { LearnerBand } from '../../../schema/content.ts'
import type { AvatarId, IconName } from '../../../ui'

export type Grade = 'k' | `${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12}` | 'adult'
export const GRADES: readonly Grade[] = ['k', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']

/** The school year where the engine starts, from kindergarten (0) to 12. For adults, see docs/adaptive/model.md. */
export const schoolYear = (grade: Grade): number =>
  grade === 'adult' ? 8 : grade === 'k' ? 0 : Number(grade)

export function bandOf(grade: Grade): LearnerBand {
  if (grade === 'adult') return 'adult'
  const year = schoolYear(grade)
  return year <= 2 ? 'k-2' : year <= 5 ? '3-5' : year <= 8 ? '6-8' : '9-12'
}

export type Step = 'grade' | 'nickname' | 'goals' | 'interests' | 'space'
export const STEPS: readonly Step[] = ['grade', 'nickname', 'goals', 'interests', 'space']

export const isYoung = (band: LearnerBand) => band === 'k-2' || band === '3-5'

/** Learners up to grade 5 are not asked for a goal. */
export const stepsFor = (band: LearnerBand | undefined): readonly Step[] =>
  band && isYoung(band) ? STEPS.filter((step) => step !== 'goals') : STEPS

export interface Option {
  value: string
  label: string
  icon?: IconName
}

export interface Question {
  title: string
  text?: string
}

/** The words of each step. Grades K-2 get one short sentence that a second grader can read. */
export function questionFor(step: Step, band: LearnerBand): Question {
  const small = band === 'k-2'
  switch (step) {
    case 'grade':
      return {
        title: 'What grade are you in?',
        text: 'This sets how the app looks and where you start.',
      }
    case 'nickname':
      if (small) return { title: 'Pick a friend', text: 'This will be your name here.' }
      return {
        title: isYoung(band) ? 'Pick a picture and a nickname' : 'Choose a nickname',
        text: 'It stays on this device.',
      }
    case 'goals':
      return { title: 'What brings you here?', text: 'Pick any that fit, or none.' }
    case 'interests':
      if (small) return { title: 'What do you like?', text: 'Pick up to 3.' }
      return {
        title: isYoung(band) ? 'What sounds fun?' : 'What would you like to try?',
        text: 'Pick up to five. Not sure? Pick none, and you will see a bit of everything.',
      }
    case 'space':
      if (small)
        return {
          title: 'Where do you want to learn?',
          text: 'The kids in class are pretend. No one can see you.',
        }
      return {
        title: isYoung(band) ? 'Where do you want to learn?' : 'Where do you like to study?',
        text: isYoung(band)
          ? 'Classmates are computer characters. No one can see you.'
          : 'Classmates are computer characters, and no one can see you. This is for book work. Labs have their own rooms.',
      }
  }
}

/** Ready-made friends for learners who do not type. The name is the picture. */
export const FRIENDS: readonly AvatarId[] = ['fox', 'owl', 'frog', 'bear', 'robot', 'rocket']

/** Things, not people, so nobody mistakes one for a real name. */
export const NICKNAMES = [
  'Comet',
  'Pixel',
  'Orbit',
  'Pebble',
  'Lantern',
  'Thunder',
  'Cobalt',
  'Glacier',
  'Quartz',
  'Acorn',
  'Compass',
  'Nimbus',
  'Saturn',
  'Badger',
  'Puffin',
  'Walrus',
  'Cactus',
  'Magnet',
  'Marble',
  'Voyager',
] as const

const same = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' }) === 0
export const isTaken = (name: string, taken: readonly string[]) => taken.some((other) => same(other, name))

/** The name itself, or with the first free number behind it. */
export function freeName(name: string, taken: readonly string[], length: number): string {
  if (!isTaken(name, taken)) return name
  for (let number = 2; ; number++) {
    const end = ` ${number}`
    // Array.from keeps emoji and other long characters whole.
    let start = Array.from(name)
    while ((start.join('') + end).length > length) start = start.slice(0, -1)
    const free = start.join('').trimEnd() + end
    if (!isTaken(free, taken)) return free
  }
}

/** Another ready-made name, starting from the one after `current`. */
export function nextName(current: string, taken: readonly string[], length: number): string {
  const start = NICKNAMES.findIndex((name) => same(name, current)) + 1
  const names = [...NICKNAMES.slice(start), ...NICKNAMES.slice(0, start)]
  return names.find((name) => !isTaken(name, [...taken, current])) ?? freeName(names[0]!, taken, length)
}

export const GOALS: readonly Option[] = [
  { value: 'basics', label: 'Refresh the basics' },
  { value: 'trade', label: 'Prepare for a trade' },
  { value: 'college', label: 'Get ready for college or a test' },
  { value: 'curiosity', label: 'Learn for myself' },
]

// Things to do, never job titles. Every list from grade 3 up covers all six interest types of
// docs/adaptive/model.md, section 6, so the picks can count once the engine reads them.
const YOUNG: readonly Option[] = [
  { value: 'build', label: 'Build', icon: 'tool' },
  { value: 'nature', label: 'Plants', icon: 'leaf' },
  { value: 'draw', label: 'Draw', icon: 'paint' },
  { value: 'machines', label: 'Cars', icon: 'car' },
  { value: 'help', label: 'Help', icon: 'people' },
  { value: 'places', label: 'Maps', icon: 'globe' },
]
const MIDDLE: readonly Option[] = [
  { value: 'build', label: 'Build things', icon: 'tool' },
  { value: 'nature', label: 'Grow plants', icon: 'leaf' },
  { value: 'draw', label: 'Draw and paint', icon: 'paint' },
  { value: 'machines', label: 'See how cars work', icon: 'car' },
  { value: 'help', label: 'Help people', icon: 'people' },
  { value: 'places', label: 'Explore far places', icon: 'globe' },
  { value: 'music', label: 'Make music', icon: 'music' },
  { value: 'experiment', label: 'Do experiments', icon: 'flask' },
  { value: 'lead', label: 'Lead a team', icon: 'star' },
  { value: 'sort', label: 'Sort and count', icon: 'number' },
]
const OLDER: readonly Option[] = [
  { value: 'wire', label: 'Wire a light', icon: 'bolt' },
  { value: 'build', label: 'Build a shelf', icon: 'tool' },
  { value: 'machines', label: 'Fix an engine', icon: 'car' },
  { value: 'nature', label: 'Grow food', icon: 'leaf' },
  { value: 'experiment', label: 'Run an experiment', icon: 'flask' },
  { value: 'places', label: 'Dig up history', icon: 'globe' },
  { value: 'draw', label: 'Design a poster', icon: 'paint' },
  { value: 'music', label: 'Record a song', icon: 'music' },
  { value: 'care', label: 'Care for patients', icon: 'heart' },
  { value: 'help', label: 'Coach a team', icon: 'people' },
  { value: 'lead', label: 'Start a business', icon: 'star' },
  { value: 'sort', label: 'Plan a budget', icon: 'number' },
]

export const interestsFor = (band: LearnerBand) =>
  band === 'k-2' ? YOUNG : band === '3-5' ? MIDDLE : OLDER

/** How many interests a learner can pick. */
export const mostInterests = (band: LearnerBand) => (band === 'k-2' ? 3 : 5)

/** What adults already do, so that existing skill counts. Saved with the interests. */
export const EXPERIENCE: readonly Option[] = [
  { value: 'does-repairs', label: 'Repairs', icon: 'tool' },
  { value: 'does-budgets', label: 'Budgets', icon: 'number' },
  { value: 'does-care', label: 'Care for others', icon: 'people' },
  { value: 'does-driving', label: 'Drive or haul', icon: 'car' },
  { value: 'does-growing', label: 'Grow or cook', icon: 'leaf' },
  { value: 'does-writing', label: 'Read or write', icon: 'book' },
]

export type Space = 'shared' | 'private'
export const spacesFor = (
  band: LearnerBand,
): readonly { value: Space; label: string; detail?: string }[] => {
  if (band === 'k-2')
    return [
      { value: 'shared', label: 'With a class' },
      { value: 'private', label: 'My own spot' },
    ]
  if (band === '3-5')
    return [
      { value: 'shared', label: 'With a class', detail: 'Others work near you.' },
      { value: 'private', label: 'My own spot', detail: 'Quiet, just you.' },
    ]
  return [
    { value: 'shared', label: 'Shared classroom', detail: 'Others work around you.' },
    { value: 'private', label: 'Private study', detail: 'A quiet room of your own.' },
  ]
}
