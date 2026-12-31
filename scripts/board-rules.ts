// Sorts every issue for the community board (project-board.ts) and for the audience pages of the wiki (build-wiki.ts).
// Milestones, labels and titles decide, so nobody has to sort a new issue by hand. docs/community-board.md explains
// each field and says what to change here when a milestone is added.
import type { CourseRow, Issue } from './wiki-status.ts'

export const FIELDS = {
  Stage: {
    Planned: 'Not written or built yet. Someone may be working on it',
    'Being checked': 'Written. A second reviewer checks it, or its findings are being fixed',
    'Ready for release': 'Passed its review. It waits for the release',
    Done: 'Finished',
  },
  Kind: {
    Goal: 'A group of issues with one outcome',
    Course: 'Something to learn, with lessons, a lab and an assessment',
    'Learning content': 'What courses are built from: skills, sources, standards and examples',
    'Places and equipment': '3D rooms, tools and models that courses use',
    'App and learning engine': 'The app, and how it adapts to a learner',
    'Checks and trust': 'Safety, privacy, accessibility, reviews and standards',
  },
  Level: {
    'Grades K-2': 'Ages 5 to 8',
    'Grades 3-5': 'Ages 8 to 11',
    'Grades 6-8': 'Ages 11 to 14',
    'Grades 9-12': 'Ages 14 to 18',
    'After grade 12': 'College and career, at any age',
  },
  Subject: {
    Math: '',
    English: '',
    Science: '',
    Geography: '',
    'Social studies': '',
    Computing: '',
    Arts: '',
    'Practical skills': 'Trades, tools and technical work',
    Energy: '',
    'Health and pharma': '',
    Ecology: '',
    Economics: '',
    Engineering: '',
    Quantum: '',
  },
  Industry: {
    'Construction and infrastructure': '',
    'Manufacturing, engineering and repair': '',
    'Energy and utilities': '',
    'Health and life sciences': '',
    'Environment, land and water': '',
    'Computing, data and quantum': '',
    'Business and finance': '',
  },
  Horizon: {
    'Within 5 years': 'Who learns this now can start work by about 2031',
    'Within 10 years': 'Who learns this now can start work by about 2036',
    'Within 15 years': 'Who learns this now can start work by about 2041',
    'Within 20 years': 'Who learns this now can start work by about 2046',
  },
  When: {
    Now: 'In work, or first in line',
    Next: 'Follows from what is in work now',
    Later: 'Wanted, not started',
  },
} as const

type Fields = typeof FIELDS
export type FieldName = keyof Fields
export type Sorted = { [F in FieldName]?: keyof Fields[F] }

/** What a milestone says about its issues. Add a line here for each new milestone. */
const MILESTONES: Record<string, Pick<Sorted, 'When' | 'Subject' | 'Industry'>> = {
  M0: { When: 'Now' },
  M1: { When: 'Now' },
  M2: { When: 'Now' },
  M3: { When: 'Now' },
  M4: { When: 'Now' },
  M5: { When: 'Now' },
  M6: { When: 'Now' },
  M7: { When: 'Next' },
  M8: { When: 'Now' },
  M9: { When: 'Next' },
  M10: { When: 'Next', Subject: 'Science' },
  M11: { When: 'Next' },
  M12: { When: 'Next', Subject: 'Engineering', Industry: 'Manufacturing, engineering and repair' },
  M13: { When: 'Next', Subject: 'Quantum', Industry: 'Computing, data and quantum' },
  M14: { When: 'Next', Subject: 'Practical skills', Industry: 'Construction and infrastructure' },
  M15: { When: 'Next', Subject: 'Health and pharma', Industry: 'Health and life sciences' },
  M16: { When: 'Next', Subject: 'Computing', Industry: 'Computing, data and quantum' },
  M17: { When: 'Next', Subject: 'Practical skills', Industry: 'Business and finance' },
  M18: { When: 'Now' },
  M19: { When: 'Next' },
  M20: { When: 'Next' },
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const byNumber = <T>(groups: [T, number[]][]) =>
  new Map(groups.flatMap(([value, numbers]) => numbers.map((number) => [number, value] as const)))

/** Where the milestone does not say it. A written course outside M10 to M13 names its own subject in course.json. */
const SUBJECTS = byNumber<Sorted['Subject']>([
  ['Math', [222, ...range(227, 231)]],
  ['English', range(223, 226)],
  ['Science', range(232, 235)],
  ['Geography', [236]],
  ['Social studies', [237, 238]],
  ['Practical skills', range(312, 322)],
  ['Energy', [612, ...range(614, 621)]],
  ['Health and pharma', [613, ...range(622, 627)]],
  ['Ecology', range(628, 633)],
  ['Economics', range(634, 639)],
])
/** Only courses and places that lead to work in one industry. Fundamentals serve all of them and stay empty. */
const INDUSTRIES = byNumber<Sorted['Industry']>([
  ['Construction and infrastructure', [53, 55, 212, 286, 313, 317, 318, 321, 322, 660, 661, 663, 664]],
  ['Manufacturing, engineering and repair', [54, 312, 314, 315, 316, 319, 320, 711, 714]],
  ['Energy and utilities', [612, ...range(614, 621), 670, 672, 715]],
  ['Health and life sciences', [...range(600, 603), 613, ...range(622, 627)]],
  ['Environment, land and water', [588, 604, 605, 607, ...range(628, 633)]],
  ['Computing, data and quantum', [...range(280, 283), 309, 310, 608, ...range(665, 668)]],
  ['Business and finance', [279, 307, ...range(634, 639)]],
])
/** Issues that wait longer than the rest of their milestone (docs/wiki/Roadmap.md, Later). */
const LATER = new Set([64, 359, 360, 493, 494, 586])
/** Issues that follow the rest of their milestone (docs/wiki/Roadmap.md, Next). */
const NEXT = new Set([498, 499])

/** Names of the subjects in content/subjects/, by id. */
const SUBJECT_IDS: Record<string, Sorted['Subject']> = {
  math: 'Math',
  ela: 'English',
  science: 'Science',
  geography: 'Geography',
  'social-studies': 'Social studies',
  computing: 'Computing',
  arts: 'Arts',
  practical: 'Practical skills',
}

export function levelOf(band: string): Sorted['Level'] {
  if (/college|career|adult/.test(band)) return 'After grade 12'
  return (Object.keys(FIELDS.Level) as Sorted['Level'][]).find((level) =>
    level!.toLowerCase().endsWith(` ${band}`),
  )
}

/** Counts from the last year of the level to work at about 21. Trades and courses after grade 12 lead there sooner. */
function horizonOf(level: Sorted['Level'], subject: Sorted['Subject']): Sorted['Horizon'] {
  switch (level) {
    case 'Grades K-2':
      return 'Within 20 years'
    case 'Grades 3-5':
      return 'Within 15 years'
    case 'Grades 6-8':
      return 'Within 10 years'
    case 'Grades 9-12':
      return subject === 'Practical skills' ? 'Within 5 years' : 'Within 10 years'
    case 'After grade 12':
      return 'Within 5 years'
    default:
      return undefined
  }
}

function kindOf({ labels }: Issue, isCourse: boolean): Sorted['Kind'] {
  if (labels.includes('type:epic')) return 'Goal'
  if (isCourse) return 'Course'
  if (labels.includes('domain:quality')) return 'Checks and trust'
  if (labels.includes('domain:content')) return 'Learning content'
  if (labels.includes('domain:environments')) return 'Places and equipment'
  return 'App and learning engine'
}

function stageOf({ state, labels }: Issue): Sorted['Stage'] {
  if (state === 'closed') return 'Done'
  if (labels.includes('review:passed')) return 'Ready for release'
  return labels.some((label) => label.startsWith('review:')) ? 'Being checked' : 'Planned'
}

/** The place of one issue on the board. `course` is what is known about it if the issue is a course. */
export function sortIssue(issue: Issue, course?: CourseRow): Sorted {
  const { number, state } = issue
  const milestone = MILESTONES[issue.milestone?.match(/^M\d+/)?.[0] ?? '']
  const Kind = kindOf(issue, !!course)
  const Level = course && levelOf(course.gradeBand)
  const Subject =
    Kind === 'Goal'
      ? undefined
      : (SUBJECTS.get(number) ?? milestone?.Subject ?? SUBJECT_IDS[course?.subject ?? ''])
  return {
    Stage: stageOf(issue),
    Kind,
    Level,
    Subject,
    Industry: INDUSTRIES.get(number) ?? (Kind === 'Course' ? milestone?.Industry : undefined),
    Horizon: horizonOf(Level, Subject),
    When:
      state === 'closed'
        ? undefined
        : LATER.has(number)
          ? 'Later'
          : NEXT.has(number)
            ? 'Next'
            : (milestone?.When ?? (issue.labels.includes('type:bug') ? 'Now' : 'Later')),
  }
}

/** Milestones that MILESTONES does not know yet. */
export const newMilestones = (issues: readonly Issue[]) =>
  [...new Set(issues.flatMap(({ milestone }) => milestone ?? []))].filter(
    (title) => !MILESTONES[title.match(/^M\d+/)?.[0] ?? ''],
  )

export interface View {
  name: string
  layout: 'table' | 'board'
  filter: string
  /** Rows of a table, or columns of a board. */
  group: FieldName
  /** Columns of a table, or what a card shows. */
  show: (FieldName | 'Title' | 'Sub-issues progress' | 'Labels')[]
}

/** The tabs of the board, from left to right. */
export const VIEWS: View[] = [
  {
    name: 'Roadmap',
    layout: 'board',
    filter: 'kind:Goal -stage:Done',
    group: 'When',
    show: ['Title', 'Sub-issues progress'],
  },
  {
    name: 'Learners: what can I learn?',
    layout: 'table',
    filter: 'kind:Course',
    group: 'Subject',
    show: ['Title', 'Level', 'Stage'],
  },
  {
    name: 'Parents: K to 8',
    layout: 'table',
    filter: 'kind:Course level:"Grades K-2","Grades 3-5","Grades 6-8"',
    group: 'Level',
    show: ['Title', 'Subject', 'Stage'],
  },
  {
    name: 'Educators: review of courses',
    layout: 'board',
    filter: 'kind:Course',
    group: 'Stage',
    show: ['Title', 'Level', 'Subject'],
  },
  {
    name: 'Trust: safety, privacy, standards',
    layout: 'table',
    filter: 'kind:"Checks and trust"',
    group: 'Stage',
    show: ['Title', 'When'],
  },
  {
    name: 'The next 20 years',
    layout: 'board',
    filter: 'kind:Course',
    group: 'Horizon',
    show: ['Title', 'Subject', 'Level'],
  },
  {
    name: 'Employers and funders',
    layout: 'table',
    filter: '-no:industry',
    group: 'Industry',
    show: ['Title', 'Horizon', 'Level', 'Stage'],
  },
  {
    name: 'Help wanted',
    layout: 'table',
    filter: 'is:open label:"help wanted"',
    group: 'Kind',
    show: ['Title', 'When', 'Labels'],
  },
]
