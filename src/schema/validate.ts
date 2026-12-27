// Validates a whole content folder. Works on file contents, not the disk, so it also runs in tests.
import { z } from 'zod'
import {
  assessmentSchema,
  bankSchema,
  courseSchema,
  labSchema,
  lessonSchema,
  subjectSchema,
  type Assessment,
  type Course,
  type Hazard,
  type Item,
  type ItemBank,
  type Lab,
  type Lesson,
  type Subject,
} from './content.ts'

export interface ContentProblem {
  file: string
  /** Where in the file, for example "steps[2].item.answer". Empty for the whole file. */
  path: string
  message: string
}

export interface CourseContent {
  course: Course
  lessons: Map<string, Lesson>
  labs: Map<string, Lab>
  assessments: Map<string, Assessment>
}

export interface ContentLibrary {
  subjects: Map<string, Subject>
  courses: Map<string, CourseContent>
  banks: Map<string, ItemBank>
}

export interface ContentResult {
  library: ContentLibrary
  problems: ContentProblem[]
}

type Path = readonly PropertyKey[]
type Report = (file: string, path: Path, message: string) => void

const layout =
  'Files belong in subjects/<id>.json, banks/<id>.json, courses/<id>/course.json, courses/<id>/{lessons,labs,assessments}/<id>.json or a media/ folder beside them'

const mediaFile = /^(banks|courses\/[^/]+)\/media\/.+$/

/** Plainer wording for the two most common mistakes. Undefined keeps the message from Zod or the schema. */
const describeIssue: z.core.$ZodErrorMap = (issue) => {
  if (issue.code === 'invalid_union' && issue.discriminator) {
    const known = Array.isArray(issue.options) ? issue.options.join(', ') : ''
    return `Unknown or missing ${issue.discriminator}${known ? `. Use one of: ${known}` : ''}`
  }
  return issue.input === undefined ? 'This field is required' : undefined
}

function formatPath(path: Path): string {
  return path.reduce<string>(
    (out, key) =>
      typeof key === 'number' ? `${out}[${key}]` : out ? `${out}.${String(key)}` : String(key),
    '',
  )
}

/**
 * @param files Every file under the content folder, keyed by its path with forward slashes. JSON files
 * carry their text. Other files only need to be present, so their value is ignored.
 */
export function validateContent(files: ReadonlyMap<string, string>): ContentResult {
  const library: ContentLibrary = { subjects: new Map(), courses: new Map(), banks: new Map() }
  const problems: ContentProblem[] = []
  const report: Report = (file, path, message) => problems.push({ file, path: formatPath(path), message })
  /** Courses with a file that did not parse. Their cross references would only repeat that problem. */
  const broken = new Set<string>()

  const read = <T extends { id: string }>(
    file: string,
    schema: z.ZodType<T>,
    id: string,
  ): T | undefined => {
    let data: unknown
    try {
      data = JSON.parse(files.get(file)!)
    } catch (error) {
      report(file, [], `Not valid JSON: ${(error as Error).message}`)
      return undefined
    }
    const result = schema.safeParse(data, { error: describeIssue })
    if (!result.success) {
      for (const issue of result.error.issues) report(file, issue.path, issue.message)
      return undefined
    }
    if (result.data.id !== id) report(file, ['id'], `The id must match the file or folder name "${id}"`)
    return result.data
  }

  const parts = new Map<string, Omit<CourseContent, 'course'>>()
  const partsOf = (courseId: string) => {
    let entry = parts.get(courseId)
    if (!entry)
      parts.set(courseId, (entry = { lessons: new Map(), labs: new Map(), assessments: new Map() }))
    return entry
  }
  const courses = new Map<string, Course>()

  for (const file of [...files.keys()].sort()) {
    if (mediaFile.test(file)) {
      const courseId = /^courses\/([^/]+)\//.exec(file)?.[1]
      if (courseId) partsOf(courseId)
      continue
    }
    const top = /^(subjects|banks)\/([^/]+)\.json$/.exec(file)
    const part = /^courses\/([^/]+)\/(?:(course)|(lessons|labs|assessments)\/([^/]+))\.json$/.exec(file)
    if (top?.[1] === 'subjects') {
      const subject = read(file, subjectSchema, top[2])
      if (subject) library.subjects.set(top[2], subject)
    } else if (top) {
      const bank = read(file, bankSchema, top[2])
      if (bank) library.banks.set(top[2], bank)
    } else if (part) {
      const [, courseId, isCourse, folder, id] = part
      const entry = partsOf(courseId)
      let found: { id: string } | undefined
      if (isCourse) {
        const course = read(file, courseSchema, courseId)
        if (course) courses.set(courseId, course)
        found = course
      } else if (folder === 'lessons') {
        const lesson = read(file, lessonSchema, id)
        if (lesson) entry.lessons.set(id, lesson)
        found = lesson
      } else if (folder === 'labs') {
        const lab = read(file, labSchema, id)
        if (lab) entry.labs.set(id, lab)
        found = lab
      } else {
        const assessment = read(file, assessmentSchema, id)
        if (assessment) entry.assessments.set(id, assessment)
        found = assessment
      }
      if (!found) broken.add(courseId)
    } else {
      report(file, [], `Unexpected file. ${layout}`)
    }
  }

  const checkSubject = (file: string, id: string) => {
    if (!files.has(`subjects/${id}.json`)) report(file, ['subject'], `There is no subjects/${id}.json`)
  }

  for (const [courseId, entry] of parts) {
    const file = `courses/${courseId}/course.json`
    if (!files.has(file)) report(file, [], 'This course folder has no course.json')
    const course = courses.get(courseId)
    if (!course) continue
    checkSubject(file, course.subject)
    if (broken.has(courseId)) continue
    const content = { course, ...entry }
    library.courses.set(courseId, content)
    checkCourse(content, files, report)
  }

  for (const [bankId, bank] of library.banks) {
    const file = `banks/${bankId}.json`
    checkSubject(file, bank.subject)
    const sources = new Set(bank.sources?.map((source) => source.id))
    checkMedia(bank, file, 'banks', sources, files, report)
    bank.items.forEach((item, i) => checkItem(item, file, ['items', i], report))
  }

  return { library, problems }
}

const folders = { lesson: 'lessons', lab: 'labs', assessment: 'assessments' } as const

function checkCourse(content: CourseContent, files: ReadonlyMap<string, string>, report: Report) {
  const { course } = content
  const root = `courses/${course.id}`
  const courseFile = `${root}/course.json`
  const sources = new Set(course.sources.map((source) => source.id))

  // Every activity exists, and every file is used once.
  const used = new Set<string>()
  course.units.forEach((unit, u) =>
    unit.activities.forEach((activity, a) => {
      const at = ['units', u, 'activities', a, 'id']
      const name = `${folders[activity.type]}/${activity.id}.json`
      if (used.has(name)) report(courseFile, at, `${name} is already used in this course`)
      else if (!content[folders[activity.type]].has(activity.id))
        report(courseFile, at, `There is no ${root}/${name}`)
      used.add(name)
    }),
  )
  for (const folder of Object.values(folders))
    for (const id of content[folder].keys())
      if (!used.has(`${folder}/${id}.json`))
        report(`${root}/${folder}/${id}.json`, [], 'No unit in course.json uses this file')
  for (const type of ['lab', 'assessment'] as const)
    if (!course.units.some((unit) => unit.activities.some((activity) => activity.type === type)))
      report(courseFile, ['units'], `Every course needs at least one ${type}`)

  const activities = [
    ...content.lessons.values(),
    ...content.labs.values(),
    ...content.assessments.values(),
  ]
  const total = activities.reduce((sum, activity) => sum + activity.minutes, 0)
  if (total !== course.minutes)
    report(courseFile, ['minutes'], `The lessons, labs and assessments add up to ${total} minutes`)

  // Skills: the course list, what is taught and what is assessed have to agree.
  const taught = new Set<string>()
  const assessed = new Set<string>()
  const known = new Set([...course.skills, ...(course.prerequisites ?? [])])
  const checkSkills = (file: string, path: Path, skills: readonly string[], allowed: Set<string>) =>
    skills.forEach((skill, i) => {
      if (!allowed.has(skill))
        report(file, [...path, 'skills', i], `"${skill}" is not listed in the skills of course.json`)
    })
  const courseItem = (item: Item, file: string, path: Path) => {
    checkSkills(file, path, item.skills, known)
    checkItem(item, file, path, report)
  }

  for (const [id, lesson] of content.lessons) {
    const file = `${root}/lessons/${id}.json`
    checkSkills(file, [], lesson.skills, new Set(course.skills))
    lesson.skills.forEach((skill) => taught.add(skill))
    lesson.steps.forEach((step, s) => {
      step.sources?.forEach((source, i) => {
        if (!sources.has(source))
          report(
            file,
            ['steps', s, 'sources', i],
            `"${source}" is not listed in the sources of course.json`,
          )
      })
      if (step.type === 'check') courseItem(step.item, file, ['steps', s, 'item'])
    })
    checkMedia(lesson, file, root, sources, files, report)
  }
  for (const [id, lab] of content.labs) {
    const file = `${root}/labs/${id}.json`
    checkSkills(file, [], lab.skills, new Set(course.skills))
    lab.skills.forEach((skill) => taught.add(skill))
    checkProcedure(lab, file, [], report)
    if (course.environment.kind === 'trade' && lab.hazards.length === 0)
      report(file, ['hazards'], 'Trade labs must teach at least one hazard')
  }
  for (const [id, assessment] of content.assessments) {
    const file = `${root}/assessments/${id}.json`
    assessment.items.forEach((item, i) => {
      courseItem(item, file, ['items', i])
      item.skills.forEach((skill) => assessed.add(skill))
    })
    if (assessment.delivery.mode === 'adaptive' && assessment.delivery.maxItems > assessment.items.length)
      report(file, ['delivery', 'maxItems'], `There are only ${assessment.items.length} items`)
    checkMedia(assessment, file, root, sources, files, report)
  }
  course.skills.forEach((skill, i) => {
    if (!taught.has(skill)) report(courseFile, ['skills', i], `No lesson or lab teaches "${skill}"`)
    if (!assessed.has(skill)) report(courseFile, ['skills', i], `No assessment item covers "${skill}"`)
  })
}

function checkItem(item: Item, file: string, path: Path, report: Report) {
  if (item.type === 'task') checkProcedure(item, file, path, report)
}

/** Checks the ids inside a lab or an in-scene task. */
function checkProcedure(
  procedure: Pick<Lab, 'materials' | 'stages' | 'hazards'>,
  file: string,
  path: Path,
  report: Report,
) {
  const materials = new Set(procedure.materials.map((material) => material.id))
  const steps = new Set(procedure.stages.flatMap((stage) => stage.steps.map((step) => step.id)))
  const material = (id: string | undefined, at: Path) => {
    if (id !== undefined && !materials.has(id))
      report(file, [...path, ...at], `"${id}" is not listed in materials`)
  }
  const step = (id: string, at: Path) => {
    if (!steps.has(id)) report(file, [...path, ...at], `There is no step "${id}"`)
  }
  procedure.stages.forEach((stage, s) =>
    stage.steps.forEach((entry, i) => {
      material(entry.target, ['stages', s, 'steps', i, 'target'])
      material(entry.with, ['stages', s, 'steps', i, 'with'])
    }),
  )
  procedure.hazards.forEach((hazard: Hazard, h) => {
    const at = ['hazards', h, 'rule']
    if (hazard.rule.type === 'require-before') {
      step(hazard.rule.step, [...at, 'step'])
      step(hazard.rule.before, [...at, 'before'])
      if (hazard.rule.step === hazard.rule.before)
        report(file, [...path, ...at, 'before'], 'A step cannot come before itself')
    } else {
      material(hazard.rule.target, [...at, 'target'])
    }
  })
}

/** Finds every media file named anywhere in a document, and the source credited for each image. */
function checkMedia(
  document: unknown,
  file: string,
  folder: string,
  sources: ReadonlySet<string>,
  files: ReadonlyMap<string, string>,
  report: Report,
) {
  const visit = (value: unknown, path: Path) => {
    if (Array.isArray(value)) return value.forEach((entry, i) => visit(entry, [...path, i]))
    if (typeof value !== 'object' || value === null) return
    const node = value as Record<string, unknown>
    for (const [key, entry] of Object.entries(node)) {
      const at = [...path, key]
      if ((key === 'src' || key === 'audio' || key === 'narration') && typeof entry === 'string') {
        if (!files.has(`${folder}/${entry}`)) report(file, at, `There is no ${folder}/${entry}`)
      } else visit(entry, at)
    }
    if ('src' in node && typeof node.source === 'string' && !sources.has(node.source))
      report(file, [...path, 'source'], `"${node.source}" is not listed in the sources`)
  }
  visit(document, [])
}
