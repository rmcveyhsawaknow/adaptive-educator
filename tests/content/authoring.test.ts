import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { TEMPLATE_TEXT } from '../../scripts/advice'
import { readContentFolder } from '../../scripts/content-files'
import { validateContent } from '../../src/schema/validate'

const content = readContentFolder('content')
const templates = readContentFolder('docs/content/templates')
const guide = readFileSync('docs/content/authoring.md', 'utf8')

/** The real content with the templates copied in, the way an author would. */
function withTemplates(change: Record<string, string> = {}): Map<string, string> {
  const files = new Map(content)
  for (const [path, text] of templates) files.set(`courses/template-course/${path}`, text)
  for (const [path, text] of Object.entries(change)) files.set(`courses/template-course/${path}`, text)
  return files
}

describe('authoring templates', () => {
  it('has a template for a course, a lesson, a lab and an assessment', () => {
    expect([...templates.keys()].sort()).toEqual([
      'assessments/unit-check.json',
      'course.json',
      'labs/first-lab.json',
      'lessons/first-lesson.json',
      'media/ruler.svg',
    ])
  })

  it('validates against the schema', () => {
    expect(validateContent(withTemplates()).problems).toEqual([])
  })

  it('has a valid worked example in the guide', () => {
    const examples = [...guide.matchAll(/```json\n([\s\S]*?)```/g)].map(([, text]) => text!)
    expect(examples).toHaveLength(1)
    const files = withTemplates({ 'lessons/first-lesson.json': examples[0]! })
    expect(validateContent(files).problems).toEqual([])
  })
})

describe('courses', () => {
  it('have no template text left in them', () => {
    const left = [...content].filter(
      ([path, text]) => path.startsWith('courses/') && TEMPLATE_TEXT.test(text),
    )
    expect(left.map(([path]) => path)).toEqual([])
  })
})
