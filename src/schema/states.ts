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
  .url({ protocol: /^https$/, hostname: z.regexes.domain, error: 'Use a full https address' })
  .max(500)
const checked = z.iso.date('Use a real date such as "2026-12-27"').describe('The day the source was read')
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
 * A field that was looked for and not found is named in `missing`, so nobody takes a gap for an oversight or fills
 * it with a guess.
 */
function fact<S extends z.ZodRawShape, const K extends string>(shape: S, open: readonly K[]) {
  return z
    .strictObject({
      ...shape,
      ...read,
      missing: listOnce(z.enum(open)).optional().describe('Fields that were looked for and not found'),
    })
    .superRefine((value, context) => {
      const fields = value as Record<string, unknown>
      const missing = (fields.missing ?? []) as string[]
      const notSet = (fields.notSet ?? []) as string[]
      for (const key of open) {
        const known = fields[key] !== undefined
        if (notSet.includes(key)) {
          if (known || missing.includes(key))
            context.addIssue({
              code: 'custom',
              path: ['notSet'],
              message: `"${key}" cannot be here or in "missing" as well`,
            })
          continue
        }
        if (known && missing.includes(key))
          context.addIssue({ code: 'custom', path: [key], message: 'Listed as missing, but it is here' })
        if (!known && !missing.includes(key))
          context.addIssue({
            code: 'custom',
            path: [key],
            message: `Add this field, or list "${key}" in "missing" if it was not found`,
          })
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

const documentSchema = fact(
  {
    title: name,
    link: url.describe('Where to read the standards'),
    adopted: year.optional().describe('Year the state adopted them'),
    inUse: year.optional().describe('Year schools have to use them, counted from the fall'),
    until: year.optional().describe('Last school year they are used, when a new version is decided'),
    codeExample: line(80).optional().describe('A code as the state writes it, such as "111.6(b)(3)(A)"'),
    relation: z
      .enum(['adopted', 'adapted', 'own'])
      .describe(
        'To the shared standards: taken over unchanged, changed or extended, or written by the state itself',
      ),
    basedOn: z.string().optional().describe('Id from content/standards/sources.json'),
    note: note.optional(),
  },
  ['adopted', 'inUse', 'codeExample'],
).refine((entry) => (entry.relation === 'own') === (entry.basedOn === undefined), {
  path: ['basedOn'],
  error: 'Name the shared standards for "adopted" and "adapted", and leave this out for "own"',
})

const testSchema = fact(
  {
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase words joined by hyphens'),
    name,
    link: url.describe('The official page about the test'),
    subjects: listOnce(z.enum(STATE_SUBJECTS)),
    grades: listOnce(z.number().int().min(0).max(12)).optional().describe('Kindergarten is 0'),
    courses: listOnce(name).optional().describe('For a test at the end of a course, such as "Algebra I"'),
    schoolYear: z
      .string()
      .regex(/^20\d\d-\d\d$/, 'Use the form "2026-27"')
      .refine((value) => (Number(value.slice(2, 4)) + 1) % 100 === Number(value.slice(5)), {
        error: 'A school year ends one year after it starts',
      })
      .optional()
      .describe('The school year that the page speaks of'),
    note: note.optional(),
  },
  ['schoolYear'],
).refine((test) => test.grades !== undefined || test.courses !== undefined, {
  path: ['grades'],
  error: 'Give the grades, the courses or both',
})

const amount = z.number().positive().max(400)
const graduationSchema = fact(
  {
    status: z.literal('found'),
    decidedBy: z
      .enum(['state', 'district', 'both'])
      .describe('"both" when the state sets a minimum and districts add to it'),
    classOf: year.optional().describe('The graduating class these rules are for'),
    unit: z.enum(['credits', 'years', 'courses']).optional(),
    total: amount.optional(),
    subjects: z
      .array(z.strictObject({ subject: z.enum(STATE_SUBJECTS), amount, note: note.optional() }))
      .refine((list) => unique(list.map(({ subject }) => subject)), 'A subject is listed twice')
      .optional(),
    test: z
      .enum(['required', 'one-of-several', 'none'])
      .optional()
      .describe('Whether a test has to be passed: always, as one of several ways, or never'),
    testNote: note.optional(),
    notSet: listOnce(z.enum(['classOf', 'unit', 'total', 'subjects']))
      .optional()
      .describe('Fields the state itself leaves open, for example because districts decide'),
    other: listOnce(note).optional().describe('Everything else that is asked, such as a civics course'),
  },
  ['classOf', 'unit', 'total', 'subjects', 'test'],
)

const found = <K extends string, T extends z.ZodType>(key: K, item: T) =>
  z.strictObject({ status: z.literal('found'), [key]: z.array(item).min(1) } as {
    status: z.ZodLiteral<'found'>
  } & Record<K, z.ZodArray<T>>)

const standardsOf = z.discriminatedUnion('status', [found('documents', documentSchema), none, notFound])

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
      .discriminatedUnion('status', [found('tests', testSchema), none, notFound])
      .describe('Every test the state gives to all students of a grade or course'),
    graduation: z.discriminatedUnion('status', [graduationSchema, none, notFound]),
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
