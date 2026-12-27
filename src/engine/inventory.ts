// The interest inventory: what each statement asks, for each age. All wording is original. Do not copy
// statements from the O*NET Interest Profiler or other instruments (docs/adaptive/model.md, section 6).
import type { GradeBand } from '../schema/content.ts'
import { INTERESTS, type Interest } from './interests.ts'

export interface Statement {
  id: string
  type: Interest
  text: string
}

export interface Inventory {
  /** Asked above every statement. */
  question: string
  /** From least to most, with the rating each one stands for. */
  answers: { rating: number; label: string }[]
  /** Types take turns, so no two statements in a row ask about the same one. */
  statements: Statement[]
}

type Wording = Record<Interest, readonly string[]>

const YOUNG: Wording = {
  realistic: ['Build a tower with blocks', 'Use tools to fix a toy'],
  investigative: ['Look closely at bugs and leaves', 'Find out why things float'],
  artistic: ['Paint a picture', 'Make up a song'],
  social: ['Help a friend who is sad', 'Show someone how to play a game'],
  enterprising: ['Be the leader in a game', 'Run a pretend shop'],
  conventional: ['Sort buttons by color', 'Put books back in the right place'],
}

const CHILD: Wording = {
  realistic: [
    'Build a birdhouse out of wood',
    'Take an old machine apart to see its parts',
    'Grow vegetables in a garden',
  ],
  investigative: ['Do an experiment to test an idea', 'Solve a hard puzzle', 'Learn how the planets move'],
  artistic: ['Draw your own comic', 'Act in a play', 'Make up a dance or a tune'],
  social: [
    'Help a younger child learn to read',
    'Welcome someone who is new at school',
    'Work with others to help your town',
  ],
  enterprising: [
    'Plan a sale to raise money for your class',
    'Talk people into trying your idea',
    'Be the captain of a team',
  ],
  conventional: [
    'Keep a collection in neat order',
    'Make a chart of the weather each day',
    'Count the money after a class sale',
  ],
}

const TEEN: Wording = {
  realistic: [
    'Repair a bike that will not shift',
    'Join two pieces of metal into something strong',
    'Wire a lamp so that it lights up',
    'Build a shelf from a drawing',
    'Look after animals or plants outdoors',
  ],
  investigative: [
    'Test water from a stream to see how clean it is',
    'Work out why an experiment went wrong',
    'Look for patterns in a big set of numbers',
    'Read about how the brain works',
    'Find the cause of a problem nobody can explain',
  ],
  artistic: [
    'Design a poster for a concert',
    'Write a short story',
    'Edit a video so that it tells a story',
    'Sing or play music with others',
    'Come up with a new look for a room',
  ],
  social: [
    'Explain homework to a classmate',
    'Spend time with older people who live alone',
    'Help two friends settle an argument',
    'Coach younger children in a sport',
    'Learn first aid so you can help someone who is hurt',
  ],
  enterprising: [
    'Start a small business with friends',
    'Speak up for an idea in front of a crowd',
    'Lead a group project',
    'Get people to support a cause',
    'Decide what a school shop should sell',
  ],
  conventional: [
    'Keep track of what a club spends',
    'Set up a filing system that anyone can use',
    'Check a list for mistakes',
    'Plan a timetable where everything fits',
    'Enter results in a spreadsheet',
  ],
}

const OLDER: Wording = {
  realistic: [
    'Weld a metal frame',
    'Find out why an engine will not start, and fix it',
    'Wire a new room in a house',
    'Build a deck from a plan',
    'Work outdoors with heavy equipment',
  ],
  investigative: [
    'Plan a study to answer an open question',
    'Track down the cause of an illness',
    'Write a program that finds patterns in data',
    'Work out how a material behaves under stress',
    'Read about new discoveries in science',
  ],
  artistic: [
    'Design how a product looks and feels',
    'Write a script',
    'Take photographs that tell a story',
    'Arrange or record music',
    'Plan the look of a building or a room',
  ],
  social: [
    'Teach someone a skill you have',
    'Care for people who are sick or hurt',
    'Listen to someone who is having a hard time',
    'Help a family find the support it needs',
    'Help newcomers settle into your town',
  ],
  enterprising: [
    'Start your own business',
    'Lead a team through a hard project',
    'Bring two sides to a deal',
    'Win people over to a plan',
    'Run an event and make it pay for itself',
  ],
  conventional: [
    'Keep the accounts of a small company',
    'Check records and put mistakes right',
    'Set up a system to track supplies',
    'Schedule the work of a busy team',
    'Make sure a job follows the rules',
  ],
}

function inventory(name: string, wording: Wording, answers: Inventory['answers']): Inventory {
  const rounds = wording.realistic.map((_, i) =>
    INTERESTS.map((type) => ({ id: `${name}-${type}-${i + 1}`, type, text: wording[type][i]! })),
  )
  return { question: 'How much would you like to do this?', answers, statements: rounds.flat() }
}

const FIVE = [
  { rating: 1, label: 'Not at all' },
  { rating: 2, label: 'Not much' },
  { rating: 3, label: 'Not sure' },
  { rating: 4, label: 'I would like it' },
  { rating: 5, label: 'I would love it' },
]
/** Young children answer with three faces. */
const THREE = [
  { rating: 1, label: 'No' },
  { rating: 3, label: 'Maybe' },
  { rating: 5, label: 'Yes' },
]

const older = inventory('older', OLDER, FIVE)

/** Statements for kindergarten to grade 2 are read aloud and shown with a picture. */
export const INVENTORIES: Record<GradeBand, Inventory> = {
  'k-2': { ...inventory('young', YOUNG, THREE), question: 'Would you like to do this?' },
  '3-5': inventory('child', CHILD, FIVE),
  '6-8': inventory('teen', TEEN, FIVE),
  '9-12': older,
  adult: older,
}
