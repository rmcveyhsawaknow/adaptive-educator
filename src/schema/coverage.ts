// How much of a state's standards our published courses cover (content/standards/coverage/<code>.json). A script
// writes these files from the course evaluations. docs/content/states.md explains the fields.
import { z } from 'zod'
import { STATE_SUBJECTS, STATES, type StateCode } from './state-names.ts'
import { checked, grades, line, listOnce, name, note, unique, url } from './states.ts'

const codes = z.array(line(80)).refine(unique, 'A code is listed twice')

const entrySchema = z
  .strictObject({
    grades,
    document: z
      .strictObject({ title: name, link: url.optional() })
      .describe('The state document that was compared'),
    older: z.literal(true).optional().describe('The state has a newer version than this document'),
    total: z
      .number()
      .int()
      .positive()
      .max(5000)
      .describe('Different codes in the document for these grades'),
    covered: codes.describe('Taught, practiced and tested by published courses'),
    helper: codes
      .optional()
      .describe('Taught and practiced by published courses, and shown to a helper who checks a list'),
    part: codes.describe('Covered in part'),
    missing: codes.describe('Compared, and no published course teaches it'),
    untaught: z
      .number()
      .int()
      .positive()
      .optional()
      .describe('How many more were read and linked, and no published course names. The ledger lists them'),
    courses: listOnce(z.string()).optional().describe('Published courses behind `covered` and `part`'),
    note: note.optional(),
  })
  .superRefine(({ total, covered, helper = [], part, missing, untaught = 0, courses }, context) => {
    const all = [...covered, ...helper, ...part, ...missing]
    const issue = (path: string, message: string) =>
      context.addIssue({ code: 'custom', path: [path], message })
    if (!unique(all)) issue('covered', 'A code stands in more than one of the lists')
    if (all.length + untaught > total)
      issue('total', `There are ${all.length + untaught} codes in the lists, more than the total`)
    if (covered.length + helper.length + part.length > 0 && !courses)
      issue('courses', 'Name the courses that cover these codes')
    if (covered.length + helper.length + part.length === 0 && courses)
      issue('courses', 'These courses cover nothing here, so leave them out')
  })

export const coverageSchema = z
  .strictObject({
    $schema: z.string().optional(),
    id: z.enum(Object.keys(STATES) as [StateCode, ...StateCode[]]),
    compared: checked.describe('The day of the oldest course evaluation behind these counts'),
    unproven: z
      .literal(true)
      .optional()
      .describe(
        'The list of standards comes from open data, and nobody could compare it with the state’s own documents',
      ),
    subjects: z
      .partialRecord(
        z.enum(STATE_SUBJECTS),
        z
          .array(entrySchema)
          .min(1)
          .refine(
            (list) => unique(list.map((entry) => [...entry.grades].sort().join())),
            'The same grades are listed twice',
          ),
      )
      .refine(
        (subjects) => Object.keys(subjects).length > 0,
        'Leave the file out when nothing was compared',
      )
      .describe('A subject that is not here was not compared'),
  })
  .describe('What published courses cover of the standards of one state')

export type Coverage = z.infer<typeof coverageSchema>
