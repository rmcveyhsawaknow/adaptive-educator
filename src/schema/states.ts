// What each US state asks for: standards, tests and graduation (content/standards/states/<code>.json).
// docs/content/states.md explains every field. As in content.ts, app code uses `import type` only.
import { z } from 'zod'

/** The 50 states and Washington, D.C., by postal code in lowercase. */
export const STATES = {
  al: 'Alabama',
  ak: 'Alaska',
  az: 'Arizona',
  ar: 'Arkansas',
  ca: 'California',
  co: 'Colorado',
  ct: 'Connecticut',
  de: 'Delaware',
  dc: 'District of Columbia',
  fl: 'Florida',
  ga: 'Georgia',
  hi: 'Hawaii',
  id: 'Idaho',
  il: 'Illinois',
  in: 'Indiana',
  ia: 'Iowa',
  ks: 'Kansas',
  ky: 'Kentucky',
  la: 'Louisiana',
  me: 'Maine',
  md: 'Maryland',
  ma: 'Massachusetts',
  mi: 'Michigan',
  mn: 'Minnesota',
  ms: 'Mississippi',
  mo: 'Missouri',
  mt: 'Montana',
  ne: 'Nebraska',
  nv: 'Nevada',
  nh: 'New Hampshire',
  nj: 'New Jersey',
  nm: 'New Mexico',
  ny: 'New York',
  nc: 'North Carolina',
  nd: 'North Dakota',
  oh: 'Ohio',
  ok: 'Oklahoma',
  or: 'Oregon',
  pa: 'Pennsylvania',
  ri: 'Rhode Island',
  sc: 'South Carolina',
  sd: 'South Dakota',
  tn: 'Tennessee',
  tx: 'Texas',
  ut: 'Utah',
  vt: 'Vermont',
  va: 'Virginia',
  wa: 'Washington',
  wv: 'West Virginia',
  wi: 'Wisconsin',
  wy: 'Wyoming',
} as const
export type StateCode = keyof typeof STATES

/** Our subjects, as far as states write standards for them. Geography is part of social studies there. */
export const STATE_SUBJECTS = [
  'math',
  'ela',
  'science',
  'social-studies',
  'arts',
  'computing',
  'practical',
] as const
export type StateSubject = (typeof STATE_SUBJECTS)[number]

/** What a diploma can ask for: our subjects and the areas we have no courses in. */
export const DIPLOMA_AREAS = [
  ...STATE_SUBJECTS,
  'health-pe',
  'languages',
  'personal-finance',
  'electives',
  'other',
] as const

const line = (max: number) =>
  z
    .string()
    .max(max)
    .regex(/^[^\r\n]*$/, 'Must be a single line')
    .refine((value) => value.trim() !== '', 'Must not be blank')
    .refine((value) => !/<[a-zA-Z/!]/.test(value), 'HTML is not allowed')
const name = line(200)
const note = line(400).describe('In our own words. Never the text of a standard')

const url = z
  .string('Add a full https address')
  .max(500)
  .refine((value) => {
    if (!value.startsWith('https://') || !URL.canParse(value)) return false
    return z.regexes.domain.test(new URL(value).hostname)
  }, 'Use a full https address')
  .meta({ format: 'uri', pattern: '^https://' })
const DAY = 86_400_000
const checked = z.iso
  .date('Use a real date such as "2026-12-27"')
  .refine((day) => day >= '2026-01-01', 'This project did not exist yet on this date')
  // One day more, because it can already be tomorrow where the page was read.
  .refine((day) => Date.parse(day) <= Date.now() + DAY, 'This date is still to come')
  .describe('The day the source was read')
const year = z.number().int().min(1980).max(2050)
const unique = (list: readonly unknown[]) => new Set(list).size === list.length
const listOnce = <T extends z.ZodType>(item: T) =>
  z.array(item).min(1).refine(unique, 'The same value is listed twice')

/** Every fact says where it was read and when. */
const read = {
  source: url.describe("The state's own page that says so"),
  moreSources: listOnce(url).optional(),
  checked,
}

/**
 * An open field has a value, or it is named in one of two lists, so nobody takes a gap for an oversight or fills it
 * with a guess: `missing` when it was looked for and not found, `notSet` when the state has no one answer.
 */
function fact<S extends z.ZodRawShape, const K extends string>(shape: S, open: readonly K[]) {
  const fieldNames = listOnce(z.enum(open)).optional()
  return z
    .strictObject({
      ...shape,
      ...read,
      missing: fieldNames.describe('Fields that were looked for and not found'),
      notSet: fieldNames.describe(
        'Fields without one answer: left open by the state, or not the same throughout',
      ),
    })
    .superRefine((value, context) => {
      const fields = value as Record<string, unknown>
      const missing = (fields.missing ?? []) as string[]
      const notSet = (fields.notSet ?? []) as string[]
      for (const key of open) {
        const places = [fields[key] !== undefined, missing.includes(key), notSet.includes(key)]
        const count = places.filter(Boolean).length
        if (count === 1) continue
        const message =
          count === 0
            ? `Add this field, or list "${key}" in "missing" if it was not found, or in "notSet" if the state has no one answer`
            : `Give "${key}" a value or list it in "missing" or "notSet", only one of these`
        context.addIssue({ code: 'custom', path: [key], message })
      }
    })
}

const notFound = z
  .strictObject({
    status: z.literal('not-found'),
    looked: listOnce(url).describe('The pages that were read'),
    checked,
    note: note.optional(),
  })
  .describe('Looked for and not found. Never a guess')

const none = z
  .strictObject({ status: z.literal('none'), ...read, note: note.optional() })
  .describe('The state says it has none')

const grades = listOnce(z.number().int().min(0).max(12))

const documentSchema = fact(
  {
    title: name,
    link: url.describe('Where to read the standards'),
    grades: grades.optional().describe('Kindergarten is 0'),
    adopted: year.optional().describe('Year the state adopted them'),
    inUse: year.optional().describe('Year schools have to use them, counted from the fall'),
    until: year
      .optional()
      .describe('Year of the spring in which their use ends, when a new version is decided'),
    codeExample: line(80).optional().describe('A code as the state writes it, such as "111.6(b)(3)(A)"'),
    relation: z
      .enum(['adopted', 'adapted', 'own'])
      .optional()
      .describe(
        'To the shared standards: taken over unchanged, changed or extended, or written by the state itself',
      ),
    basedOn: listOnce(z.string()).optional().describe('Ids from content/standards/sources.json'),
    basedOnOther: listOnce(name).optional().describe('Names of shared standards that have no id there'),
    note: note.optional(),
  },
  ['grades', 'adopted', 'inUse', 'codeExample', 'relation'],
)
  .refine(
    ({ relation, basedOn, basedOnOther }) =>
      ['adopted', 'adapted'].includes(relation!) === Boolean(basedOn ?? basedOnOther),
    {
      path: ['basedOn'],
      error: 'Name the shared standards for "adopted" and "adapted", and only for these',
    },
  )
  .refine(({ adopted, inUse }) => !(adopted! > inUse!), {
    path: ['inUse'],
    error: 'Schools cannot start before the standards are adopted',
  })
  .refine(({ inUse, until }) => !(inUse! >= until!), {
    path: ['until'],
    error: 'The spring in which the use ends has to come after the fall in which it starts',
  })

const testSchema = fact(
  {
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase words joined by hyphens'),
    name,
    link: url.describe('The official page about the test'),
    subjects: listOnce(z.enum(STATE_SUBJECTS)),
    grades: grades.optional().describe('Kindergarten is 0'),
    once: z.literal(true).optional().describe('Each student takes it in only one of these grades'),
    courses: listOnce(name).optional().describe('For a test at the end of a course, such as "Algebra I"'),
    schoolYear: z
      .string()
      .regex(/^20\d\d-\d\d$/, 'Use the form "2026-27"')
      .refine((value) => (Number(value.slice(2, 4)) + 1) % 100 === Number(value.slice(5)), {
        error: 'A school year ends one year after it starts',
      })
      .optional()
      .describe('The school year that the page speaks of'),
    until: year.optional().describe('Year of the last spring it is given, when that is decided'),
    note: note.optional(),
  },
  ['schoolYear'],
).refine((test) => test.grades !== undefined || test.courses !== undefined, {
  path: ['grades'],
  error: 'Give the grades, the courses or both',
})

const amount = z.number().positive().max(400)
const diplomaSchema = fact(
  {
    name: name.describe('The diploma, or the rules, as the state calls them'),
    decidedBy: z
      .enum(['state', 'district', 'both'])
      .describe('"both" when the state sets a minimum and districts add to it'),
    classOf: year.optional().describe('The first graduating class these rules are for'),
    enteringGrade9: year
      .optional()
      .describe('Year of the fall in which these students start grade 9, when the state counts so'),
    unit: z.enum(['credits', 'years', 'courses']).optional(),
    total: amount.optional().describe('Counted in `unit`'),
    subjects: z
      .array(
        z
          .strictObject({
            areas: listOnce(z.enum(DIPLOMA_AREAS)).describe(
              'Several when the student may choose between them',
            ),
            amount,
            note: note.optional(),
          })
          .refine((entry) => !entry.areas.includes('other') || entry.note !== undefined, {
            path: ['note'],
            error: 'Say in a note what "other" stands for',
          }),
      )
      .min(1)
      .refine((list) => {
        const named = list.filter(({ areas }) => !areas.includes('other'))
        return unique(named.map(({ areas }) => [...areas].sort().join()))
      }, 'An entry is listed twice')
      .optional(),
    test: z
      .enum(['required', 'one-of-several', 'none'])
      .optional()
      .describe('Whether a test has to be passed: always, as one of several ways, or never'),
    testNote: note.optional(),
    other: listOnce(note).optional().describe('Everything else that is asked, such as a civics course'),
    note: note.optional(),
  },
  ['classOf', 'unit', 'total', 'subjects', 'test'],
).refine(
  (rules) => rules.unit !== undefined || (rules.total === undefined && rules.subjects === undefined),
  {
    path: ['unit'],
    error: 'Say what the amounts are counted in',
  },
)

const found = z.literal('found')

const standardsOf = z.discriminatedUnion('status', [
  z.strictObject({ status: found, documents: z.array(documentSchema).min(1) }),
  none,
  notFound,
])

export const stateSchema = z
  .strictObject({
    $schema: z.string().optional(),
    id: z.enum(Object.keys(STATES) as [StateCode, ...StateCode[]]),
    name,
    agency: z.strictObject({ name, link: url, ...read }).describe('The department of education'),
    standards: z
      .strictObject(
        Object.fromEntries(STATE_SUBJECTS.map((subject) => [subject, standardsOf])) as Record<
          StateSubject,
          typeof standardsOf
        >,
      )
      .describe('Every subject is there, also when nothing was found'),
    tests: z
      .discriminatedUnion('status', [
        z.strictObject({
          status: found,
          tests: z.array(testSchema).min(1),
          notFound: listOnce(z.enum(STATE_SUBJECTS))
            .optional()
            .describe('Subjects where the pages leave unclear whether there is a test'),
        }),
        none,
        notFound,
      ])
      .describe('Every test the state gives to all students of a grade or course'),
    graduation: z
      .discriminatedUnion('status', [
        z.strictObject({ status: found, diplomas: z.array(diplomaSchema).min(1) }),
        none,
        notFound,
      ])
      .describe('What each diploma asks for, the standard one first'),
  })
  .refine((state) => state.name === STATES[state.id], {
    path: ['name'],
    error: 'The name does not match the id',
  })
  .refine((state) => state.tests.status !== 'found' || unique(state.tests.tests.map(({ id }) => id)), {
    path: ['tests', 'tests'],
    error: 'Two tests have the same id',
  })
  .describe('Standards, tests and graduation in one US state, with a source and a date for every fact')

export type StateFacts = z.infer<typeof stateSchema>
