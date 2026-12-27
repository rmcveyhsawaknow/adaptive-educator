// Writes the JSON Schema files from the schema source. Run after changing src/schema/content.ts.
import { writeFileSync } from 'node:fs'
import { format, resolveConfig } from 'prettier'
import { contentJsonSchemas } from '../src/schema/json-schema.ts'

for (const [name, schema] of Object.entries(contentJsonSchemas())) {
  const file = new URL(`../src/schema/json/${name}.schema.json`, import.meta.url)
  const config = await resolveConfig(file)
  writeFileSync(file, await format(JSON.stringify(schema), { ...config, parser: 'json' }))
}
