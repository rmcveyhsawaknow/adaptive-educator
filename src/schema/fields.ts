// Fields of study, industries, the need for people in them, and industry examples in courses. docs/content/fields.md
// explains the files. Like content.ts, this is the single source for the types and the JSON Schema files.
import { z } from 'zod'
import {
  cites,
  editorSchema,
  id,
  ids,
  label,
  markdown,
  plainText,
  skills,
  sourceSchema,
  uniqueIds,
  uniqueIdsMessage,
  uniqueValues,
} from './content.ts'
import { FIELD_GROUPS, JOB_LEVELS, type FieldGroup } from './field-names.ts'

const soc = z
  .string()
  .regex(/^\d{2}-\d{4}$/, 'Use a six-digit SOC code such as "17-2051", without the ".00" of O*NET')
const naics = z
  .string()
  .regex(
    /^(\d{2,6}|\d{2}-\d{2})$/,
    'Use a NAICS code such as "3254", or a range of sectors such as "31-33"',
  )

/** The icons of src/ui/icons.ts that can stand for a field or an industry. */
const FIELD_ICONS = [
  'bolt',
  'book',
  'car',
  'clock',
  'file',
  'flask',
  'gear',
  'globe',
  'heart',
  'leaf',
  'music',
  'number',
  'paint',
  'path',
  'people',
  'star',
  'sun',
  'tool',
] as const

const jobSchema = z.strictObject({
  code: soc.describe('SOC code. The need for people is found by it'),
  title: label.describe('The title in the SOC list'),
  level: z.enum(JOB_LEVELS),
})

const daysSchema = z
  .partialRecord(z.enum(JOB_LEVELS), plainText(500))
  .describe('One typical working day for each level that has a job. For any kind of person')

const catalogFields = {
  ...editorSchema,
  id,
  title: label.max(60),
  summary: plainText(400).describe('Plain words, reading grade 6'),
  group: z.enum(Object.keys(FIELD_GROUPS) as [FieldGroup, ...FieldGroup[]]).describe(
    Object.entries(FIELD_GROUPS)
      .map(([group, title]) => `${group}: ${title}`)
      .join('. '),
  ),
  icon: z.enum(FIELD_ICONS).describe('It never stands without the title, so two may share one'),
  jobs: z
    .array(jobSchema)
    .min(1)
    .refine((jobs) => uniqueValues(jobs.map(({ code }) => code)), 'A job is listed twice'),
  days: daysSchema,
}
/** Each level has jobs and a day, or neither. */
const levelsAgree = ({ jobs, days }: { jobs: { level: string }[]; days: Record<string, string> }) =>
  JOB_LEVELS.every((level) => jobs.some((job) => job.level === level) === (days[level] !== undefined))
const levels = { path: ['days'], error: 'Describe a day for each level that has a job, and for no other' }

export const fieldSchema = z
  .strictObject({
    ...catalogFields,
    industries: ids.describe('Ids of the industries it leads to, the main one first'),
    pathways: ids.optional().describe('Ids of the pathways that belong to it'),
    courses: ids
      .optional()
      .describe(
        'Ids of older courses that belong to it. A new course names its fields in fields/courses/<course>.json, so that two courses never change the same file',
      ),
  })
  .refine(levelsAgree, levels)
  .describe('A field of study, with its courses and pathways, and the industries it leads to')

/** Outside the folder of the course, so that a link never resets a review. */
export const courseFieldsSchema = z
  .strictObject({
    ...editorSchema,
    id: id.describe('Id of the course'),
    fields: ids.describe('Ids of the fields it belongs to'),
  })
  .describe('The fields of study of one course')

export const industrySchema = z
  .strictObject({
    ...catalogFields,
    naics: z
      .array(naics)
      .min(1)
      .refine(uniqueValues, 'The same code is listed twice')
      .describe('NAICS codes. The need for people is found by them'),
  })
  .refine(levelsAgree, levels)
  .describe('An industry that people work in. Which fields lead to it is written in the fields')

const EDUCATION = [
  'none',
  'high-school',
  'some-college',
  'certificate',
  'associate',
  'bachelor',
  'master',
  'doctorate',
] as const

const year = z.number().int().min(1990).max(2100)

/** What a number is about. The app finds the numbers of a field or an industry by the codes of its jobs. */
const aboutSchema = z
  .strictObject({
    occupation: soc.optional(),
    naics: naics.optional(),
    field: id.optional().describe('Only when no code fits, such as for quantum computing'),
    industry: id.optional().describe('Only when no code fits'),
    group: id.optional().describe('A total that is none of these, such as "all-work" or "stem"'),
  })
  .refine((about) => Object.keys(about).length === 1, 'Name exactly one thing')
  .meta({ minProperties: 1, maxProperties: 1 })

const EXACTNESS = ['about', 'at-least', 'more-than', 'less-than', 'up-to'] as const

const recordFields = {
  id,
  name: label.describe('What or who is counted, for example "Civil engineers"'),
  about: aboutSchema,
  place: z.enum(['us', 'world']),
  when: z
    .union(
      [
        z.strictObject({ year }),
        z
          .strictObject({ from: year, to: year })
          .refine(({ from, to }) => from < to, { path: ['to'], error: 'It has to be after "from"' }),
      ],
      { error: 'Write { "year": 2025 }, or { "from": 2025, "to": 2035 }' },
    )
    .describe('The year it was counted, or the period it covers'),
  kind: z
    .enum(['count', 'projection', 'estimate', 'survey', 'industry-study', 'scenario'])
    .describe(
      '"count" and "projection" only from a statistical office. "estimate" is what another agency worked out, for a past year or for people missing or needed by a later one. "scenario" holds only if something is done, and is never shown as growth. The app shows the kind',
    ),
  sources: ids.describe('Ids of the sources that give this number'),
  note: plainText(300).optional().describe('What a reader has to know to read it right'),
}

/** The unit follows from the measure, so nobody can write thousands in one record and people in another. */
export const MEASURES = {
  employed: 'people employed',
  'change-percent': 'change in percent over the period',
  'change-count': 'people more, or fewer when below zero, over the period',
  openings: 'openings a year, also those left by people who retire or change jobs',
  pay: 'median pay a year in US dollars',
  hires: 'people to be hired over the whole period, also in place of those who leave',
  shortfall: 'people missing',
  needed: 'people needed by that year, also in place of those who leave',
  'share-percent': 'share in percent, with the whole in `name`',
} as const
export type NeedMeasure = keyof typeof MEASURES

const numberSchema = z.strictObject({
  ...recordFields,
  measure: z.enum(Object.keys(MEASURES) as [NeedMeasure, ...NeedMeasure[]]).describe(
    Object.entries(MEASURES)
      .map(([name, unit]) => `${name}: ${unit}`)
      .join('. '),
  ),
  value: z.number().describe('The full number: 368900, not 368.9 thousand'),
  exactness: z
    .enum(EXACTNESS)
    .optional()
    .describe('How the source limits the number. Left out when it gives it as it is'),
})
const educationSchema = z.strictObject({
  ...recordFields,
  measure: z.literal('education').describe('What people usually have when they start'),
  value: z.enum(EDUCATION),
})

const needRecordSchema = z
  .discriminatedUnion('measure', [numberSchema, educationSchema])
  .superRefine(({ measure, kind, when, value }, context) => {
    const issue = (path: string, message: string) =>
      context.addIssue({ code: 'custom', path: [path], message })
    const isPeriod = 'from' in when
    if (['openings', 'hires', 'change-percent', 'change-count'].includes(measure)) {
      if (!isPeriod && (kind === 'projection' || measure !== 'openings'))
        issue('when', 'This measure needs a period')
    } else if (isPeriod && (measure === 'employed' || measure === 'pay'))
      issue('when', 'Write the one year that this is for')
    if (typeof value !== 'number') return
    if (!measure.startsWith('change-') && value < 0) issue('value', 'This cannot be below zero')
    if (measure === 'change-percent' && value < -100) issue('value', 'Nothing can fall by more than 100%')
    if (measure === 'share-percent' && value > 100) issue('value', 'A share is at most 100%')
    if (
      ['employed', 'change-count', 'openings', 'hires', 'shortfall', 'needed'].includes(measure) &&
      !Number.isInteger(value)
    )
      issue('value', 'People are counted in whole numbers')
  })

/** Statistical offices publish thousands with one decimal, so any other number was copied without its zeros. */
const people = z
  .number()
  .int()
  .min(0)
  .multipleOf(100, 'Write people in full, rounded to hundreds: 368900, not 368.9 or 369')

const rowSchema = z
  .strictObject({
    code: z.string().describe('SOC or NAICS code, as `about` says'),
    name: label,
    employed: people.optional().describe('People employed in the year `from`, as a full number'),
    projected: people.optional().describe('People employed in the year `to`, as a full number'),
    changePercent: z.number().min(-100).optional(),
    openings: people.optional().describe('Openings a year over the period, as a full number'),
    pay: z.number().min(0).optional().describe('Median pay a year in US dollars, in `payYear`'),
    payExactness: z
      .enum(EXACTNESS)
      .optional()
      .describe('"at-least" for the highest pay, which offices cap'),
    education: z.enum(EDUCATION).optional().describe('What people usually have when they start'),
    sources: ids.optional().describe('Only when this row is from elsewhere than the rest of the table'),
    note: plainText(300).optional(),
  })
  .refine(
    (row) =>
      Object.keys(row).some((key) => !['code', 'name', 'payExactness', 'sources', 'note'].includes(key)),
    'The row has no number',
  )

const tableSchema = z
  .strictObject({
    id,
    about: z.enum(['occupation', 'naics']).describe('Which kind of code the rows have'),
    place: z.enum(['us', 'world']),
    from: year,
    to: year,
    payYear: year.optional(),
    sources: ids.describe('Ids of the sources that give all numbers of the table'),
    rows: z
      .array(rowSchema)
      .min(1)
      .refine((rows) => uniqueValues(rows.map(({ code }) => code)), 'A code is listed twice'),
  })
  .superRefine(({ about, from, to, payYear, rows }, context) => {
    const issue = (path: PropertyKey[], message: string) =>
      context.addIssue({ code: 'custom', path, message })
    if (from >= to) issue(['to'], 'It has to be after "from"')
    if (payYear === undefined && rows.some(({ pay }) => pay !== undefined))
      issue(['payYear'], 'Say from which year the pay is')
    rows.forEach(({ code, employed, projected, changePercent }, i) => {
      if (employed && projected !== undefined && changePercent !== undefined) {
        // Offices round people to hundreds and percent to tenths or ones.
        const off = Math.abs((projected / employed - 1) * 100 - changePercent)
        if (off > 0.6 + 10000 / employed)
          issue(['rows', i, 'changePercent'], 'It does not fit "employed" and "projected"')
      }
      const parsed = (about === 'occupation' ? soc : naics).safeParse(code)
      if (!parsed.success) issue(['rows', i, 'code'], parsed.error.issues[0]!.message)
    })
  })
  .describe('An official projection for many occupations or industries over one period')

const driverSchema = z
  .strictObject({
    id,
    title: label.describe('For example "People live longer"'),
    body: plainText(500).describe(
      'Why it changes the need for people. No count for a year nobody projects',
    ),
    direction: z
      .enum(['rising', 'steady', 'falling', 'unknown'])
      .describe('Where the need for people in these fields and industries goes'),
    place: z.enum(['us', 'world']),
    until: year
      .optional()
      .describe(
        'How far the source looks ahead. Within the official ten years it sets no direction for later',
      ),
    fields: ids.optional(),
    industries: ids.optional(),
    sources: ids,
  })
  .refine((driver) => driver.fields !== undefined || driver.industries !== undefined, {
    path: ['fields'],
    error: 'Name the fields or industries it moves',
  })

const needSourceSchema = sourceSchema.refine(
  (source) => source.use === 'reference' || source.license !== undefined,
  { path: ['license'], error: 'Adapted material needs its license' },
)

export const needSchema = z
  .strictObject({
    ...editorSchema,
    id,
    title: label,
    sources: z.array(needSourceSchema).min(1).refine(uniqueIds, uniqueIdsMessage),
    tables: z.array(tableSchema).refine(uniqueIds, uniqueIdsMessage).optional(),
    records: z
      .array(needRecordSchema)
      .refine(uniqueIds, uniqueIdsMessage)
      .optional()
      .describe('Single numbers that are in no table'),
    drivers: z
      .array(driverSchema)
      .refine(uniqueIds, uniqueIdsMessage)
      .optional()
      .describe(
        'What moves the need beyond the official ten years. Shown as a direction, never as a count',
      ),
  })
  .refine(
    ({ tables = [], records = [], drivers = [] }) => tables.length + records.length + drivers.length > 0,
    'The file has no tables, no records and no drivers',
  )
  .describe('How many people work somewhere, how that changes, and what drives it, each with its source')

const methodSchema = z.strictObject({
  name: label.max(60).describe('Short, because it labels a bar'),
  about: plainText(400).describe('How it works, in one or two sentences'),
})

const optionSchema = z.strictObject({
  label: label.max(40).describe('What the learner picks, with its unit, for example "20 patients"'),
  result: z.number().describe('May be below 0, such as degrees to spare when a load is too warm'),
  familiar: z.number(),
  says: plainText(400).describe('What this shows, in words. It is read aloud'),
})

export const exampleSchema = z
  .strictObject({
    ...editorSchema,
    id,
    title: label.describe('The question somebody at work has. One sentence'),
    industry: id.describe('Id of a file in industries/'),
    skills: skills.describe('Skills of the course that it uses'),
    scenario: markdown.describe('Who has the question, and why it matters to them. Two or three sentences'),
    input: z.strictObject({
      ask: label.describe('What the learner changes, for example "How many patients come in an hour?"'),
      options: z
        .array(optionSchema)
        .min(3)
        .max(9)
        .refine(
          (list) => uniqueValues(list.map((option) => option.label)),
          'Two options have the same label',
        )
        .describe('In order, from low to high when they are amounts'),
    }),
    outcome: z.strictObject({
      name: label.max(60).describe('What both numbers count, for example "Minutes of waiting"'),
      unit: label.max(20).optional().describe('Written after the number, for example "min"'),
      better: z.enum(['more', 'less']).optional().describe('Left out when neither is better'),
    }),
    method: methodSchema.describe('The way this course teaches'),
    familiar: methodSchema.describe('What people do without it'),
    leavesOut: z
      .array(plainText(300))
      .min(1)
      .max(5)
      .describe('What a real case has and this does not, so nobody takes it for the whole truth'),
    numbers: z
      .enum(['made-up', 'measured'])
      .describe('The app says it when they are made up. Measured numbers need sources'),
    sources: cites,
  })
  .refine((example) => example.numbers === 'made-up' || example.sources !== undefined, {
    path: ['sources'],
    error: 'Measured numbers need a source',
  })
  .describe('A question from an industry that takes about a minute: change one thing and compare two ways')

export type Field = z.infer<typeof fieldSchema>
export type Industry = z.infer<typeof industrySchema>
export type NeedFile = z.infer<typeof needSchema>
export type NeedRecord = z.infer<typeof needRecordSchema>
export type NeedDriver = NonNullable<NeedFile['drivers']>[number]
export type Example = z.infer<typeof exampleSchema>

/** All numbers of a file in one form, those of its tables too. */
export function needRecords({ tables = [], records = [] }: NeedFile): NeedRecord[] {
  return [
    ...tables.flatMap(({ id: table, about, place, from, to, payYear, sources, rows }) =>
      rows.flatMap((row): NeedRecord[] => {
        const shared = {
          name: row.name,
          about: { [about]: row.code },
          place,
          sources: row.sources ?? sources,
          ...(row.note && { note: row.note }),
        }
        const number = (
          measure: NeedMeasure,
          value: number | undefined,
          when: NeedRecord['when'],
          kind: NeedRecord['kind'],
        ): NeedRecord[] => {
          // Counts for the first and the last year are both "employed", so the year is part of the id.
          const id = `${table}-${row.code}-${measure}${measure === 'employed' && 'year' in when ? `-${when.year}` : ''}`
          const exactness = measure === 'pay' && row.payExactness
          return value === undefined
            ? []
            : [{ ...shared, id, measure, value, when, kind, ...(exactness && { exactness }) }]
        }
        const period = { from, to }
        return [
          ...number('employed', row.employed, { year: from }, 'count'),
          ...number('employed', row.projected, { year: to }, 'projection'),
          ...number('change-percent', row.changePercent, period, 'projection'),
          ...number('openings', row.openings, period, 'projection'),
          ...number('pay', row.pay, { year: payYear ?? from }, 'count'),
          ...(row.education
            ? [
                {
                  ...shared,
                  id: `${table}-${row.code}-education`,
                  measure: 'education' as const,
                  value: row.education,
                  when: { year: from },
                  kind: 'count' as const,
                },
              ]
            : []),
        ]
      }),
    ),
    ...records,
  ]
}
