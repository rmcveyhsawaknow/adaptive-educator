import { z } from 'zod'
import { fileSchemas } from './content.ts'
import { coverageSchema } from './coverage.ts'
import { courseFieldsSchema, exampleSchema, fieldSchema, industrySchema, needSchema } from './fields.ts'
import { stateSchema } from './states.ts'

/** JSON Schema for each kind of content file, for editors and tools outside this repository. */
export function contentJsonSchemas(): Record<string, object> {
  return Object.fromEntries(
    Object.entries({
      ...fileSchemas,
      state: stateSchema,
      coverage: coverageSchema,
      field: fieldSchema,
      'course-fields': courseFieldsSchema,
      industry: industrySchema,
      need: needSchema,
      example: exampleSchema,
    }).map(([name, schema]) => [
      name,
      // Draft 7 is what editors support best. "input" keeps fields with a default optional.
      {
        title: `Adaptive Educator ${name}`,
        ...z.toJSONSchema(schema, { target: 'draft-7', io: 'input', reused: 'ref' }),
      },
    ]),
  )
}
