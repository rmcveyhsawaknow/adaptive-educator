// Validates a whole content folder. Works on file contents, not the disk, so it also runs in tests.
import { z } from 'zod'
import {
  assessmentSchema,
  bankSchema,
  courseSchema,
  journeySchema,
  labSchema,
  lessonSchema,
  MODEL_VIEWS,
  modelSchema,
  labPathSchema,
  pathwaySchema,
  skillsSchema,
  subjectSchema,
  wingSchema,
  type Assessment,
  type Course,
  type Hazard,
  type Item,
  type ItemBank,
  type Journey,
  type Lab,
  type Lesson,
  type LabPath,
  type Pathway,
  type SkillFile,
  type Source,
  type StudyModel,
  type Subject,
  type Wing,
} from './content.ts'
import { coverageSchema, type Coverage } from './coverage.ts'
import {
  exampleSchema,
  courseFieldsSchema,
  fieldSchema,
  industrySchema,
  needSchema,
  type Example,
  type Field,
  type Industry,
  type NeedFile,
  needRecords,
} from './fields.ts'
import { stateSchema, type StateFacts, type StateSubject } from './states.ts'
import { problemsOf, SIMULATION } from '../env/equipment/simulation-names.ts'
import { partOf, pointsNeeded } from '../engine/parts.ts'
import { checkSkills } from '../engine/skill-graph.ts'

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
  /** Questions from an industry. They stand beside the units, so a course is complete without them. */
  examples: Map<string, Example>
}

export interface ContentLibrary {
  subjects: Map<string, Subject>
  /** One file of skills per subject. Together they form the skill graph. */
  skills: Map<string, SkillFile>
  courses: Map<string, CourseContent>
  banks: Map<string, ItemBank>
  /** Wings of the museum, which history courses share. */
  wings: Map<string, Wing>
  /** Places on the globe, which courses share. */
  journeys: Map<string, Journey>
  pathways: Map<string, Pathway>
  /** Themes with one lab for each family of pathways. */
  labPaths: Map<string, LabPath>
  /** Study models, which labs, tasks, lessons and courses name. */
  models: Map<string, StudyModel>
  /** Fields of study, and the industries they lead to. */
  fields: Map<string, Field>
  industries: Map<string, Industry>
  /** Numbers about the need for people. */
  need: Map<string, NeedFile>
  /** What each US state asks for, by postal code. */
  states: Map<string, StateFacts>
  /** How much of it the courses cover, by postal code. */
  coverage: Map<string, Coverage>
}

export interface ContentResult {
  library: ContentLibrary
  problems: ContentProblem[]
}

type Path = readonly PropertyKey[]
type Report = (file: string, path: Path, message: string) => void

const layout =
  'Files belong in subjects/<id>.json, skills/<subject>.json, banks/<id>.json, wings/<id>.json, journeys/<id>.json, pathways/<id>.json, lab-paths/<id>.json, models/<id>.json, fields/<id>.json, fields/courses/<course>.json, industries/<id>.json, need/<id>.json, courses/<id>/course.json, courses/<id>/{lessons,labs,assessments,examples}/<id>.json or a media/ folder beside them'

const mediaFile = /^(banks|wings|journeys|models|courses\/[^/]+)\/media\/.+$/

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
  const library: ContentLibrary = {
    subjects: new Map(),
    skills: new Map(),
    courses: new Map(),
    banks: new Map(),
    wings: new Map(),
    journeys: new Map(),
    pathways: new Map(),
    labPaths: new Map(),
    models: new Map(),
    fields: new Map(),
    industries: new Map(),
    need: new Map(),
    states: new Map(),
    coverage: new Map(),
  }
  const problems: ContentProblem[] = []
  const report: Report = (file, path, message) => problems.push({ file, path: formatPath(path), message })
  /** Courses with a file that did not parse. Their cross references would only repeat that problem. */
  const broken = new Set<string>()
  /** Set when a skills file did not parse, so a missing skill may only be hidden by that problem. */
  let skillsBroken = false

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
      parts.set(
        courseId,
        (entry = {
          lessons: new Map(),
          labs: new Map(),
          assessments: new Map(),
          examples: new Map(),
        }),
      )
    return entry
  }
  const courses = new Map<string, Course>()
  /** The fields that a course names in a file of its own. */
  const courseFields = new Map<string, string[]>()

  for (const file of [...files.keys()].sort()) {
    const state = /^standards\/states\/([^/]+)\.json$/.exec(file)
    if (state) {
      const facts = read(file, stateSchema, state[1])
      if (facts) library.states.set(state[1], facts)
      continue
    }
    const coverage = /^standards\/coverage\/([^/]+)\.json$/.exec(file)
    if (coverage) {
      const counts = read(file, coverageSchema, coverage[1])
      if (counts) library.coverage.set(coverage[1], counts)
      continue
    }
    const linked = /^fields\/courses\/([^/]+)\.json$/.exec(file)
    if (linked) {
      const links = read(file, courseFieldsSchema, linked[1])
      if (links) courseFields.set(linked[1], links.fields)
      continue
    }
    // Reference lists of standards codes. They have their own format and owner (#44).
    if (file.startsWith('standards/')) continue
    if (mediaFile.test(file)) {
      const courseId = /^courses\/([^/]+)\//.exec(file)?.[1]
      if (courseId) partsOf(courseId)
      continue
    }
    const top =
      /^(subjects|skills|banks|wings|journeys|pathways|lab-paths|models|fields|industries|need)\/([^/]+)\.json$/.exec(
        file,
      )
    const part = /^courses\/([^/]+)\/(?:(course)|(lessons|labs|assessments|examples)\/([^/]+))\.json$/.exec(
      file,
    )
    if (top?.[1] === 'subjects') {
      const subject = read(file, subjectSchema, top[2])
      if (subject) library.subjects.set(top[2], subject)
    } else if (top?.[1] === 'skills') {
      const skills = read(file, skillsSchema, top[2])
      if (skills) library.skills.set(top[2], skills)
      else skillsBroken = true
    } else if (top?.[1] === 'wings') {
      const wing = read(file, wingSchema, top[2])
      if (wing) library.wings.set(top[2], wing)
    } else if (top?.[1] === 'journeys') {
      const journey = read(file, journeySchema, top[2])
      if (journey) library.journeys.set(top[2], journey)
    } else if (top?.[1] === 'pathways') {
      const pathway = read(file, pathwaySchema, top[2])
      if (pathway) library.pathways.set(top[2], pathway)
    } else if (top?.[1] === 'lab-paths') {
      const labPath = read(file, labPathSchema, top[2])
      if (labPath) library.labPaths.set(top[2], labPath)
    } else if (top?.[1] === 'models') {
      const model = read(file, modelSchema, top[2])
      if (model) library.models.set(top[2], model)
    } else if (top?.[1] === 'fields') {
      const field = read(file, fieldSchema, top[2])
      if (field) library.fields.set(top[2], field)
    } else if (top?.[1] === 'industries') {
      const industry = read(file, industrySchema, top[2])
      if (industry) library.industries.set(top[2], industry)
    } else if (top?.[1] === 'need') {
      const need = read(file, needSchema, top[2])
      if (need) library.need.set(top[2], need)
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
      } else if (folder === 'examples') {
        const example = read(file, exampleSchema, id)
        if (example) entry.examples.set(id, example)
        found = example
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

  checkStates(library.states, files.get('standards/sources.json'), report)
  checkSkillFiles(library.skills, skillsBroken, checkSubject, report)
  const knownSkills = new Set([...library.skills.values()].flatMap((file) => file.skills.map((s) => s.id)))
  const needs = skillsBroken
    ? undefined
    : new Map(
        [...library.skills.values()].flatMap((file) => file.skills.map((s) => [s.id, s.prerequisites])),
      )
  const checkSkillIds = (file: string, document: unknown) => {
    if (!skillsBroken) checkSkillsExist(document, file, knownSkills, report)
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
    checkCourse(courseId, content, files, needs, report)
    checkWings(courseId, content, library.wings, files, report)
    checkJourneys(courseId, content, library.journeys, files, report)
    checkModels(courseId, content, library.models, files, report)
    checkSkillIds(file, course)
    for (const folder of [...Object.values(folders), 'examples'] as const)
      for (const [id, document] of entry[folder])
        checkSkillIds(`courses/${courseId}/${folder}/${id}.json`, document)
  }

  for (const [bankId, bank] of library.banks) {
    const file = `banks/${bankId}.json`
    checkSubject(file, bank.subject)
    checkReferences(bank, file, 'banks', bank.sources ?? [], files, report)
    checkSkillIds(file, bank)
    bank.items.forEach((item, i) => {
      checkItem(item, file, ['items', i], report)
      checkCritical(item, file, ['items', i], report)
      if (item.type === 'task') checkSimulations(item, file, ['items', i], report)
      if (item.type === 'task' && item.materials.some(({ equipment }) => equipment === STUDY_MODEL))
        report(file, ['items', i, 'materials'], 'A study model belongs to a course, not to an item bank')
    })
  }

  for (const [id, wing] of library.wings)
    checkReferences(wing, `wings/${id}.json`, 'wings', wing.sources, files, report)
  for (const [id, journey] of library.journeys)
    checkReferences(journey, `journeys/${id}.json`, 'journeys', journey.sources, files, report)

  for (const [id, model] of library.models) {
    checkReferences(model, `models/${id}.json`, 'models', model.sources, files, report)
    checkModel(model, `models/${id}.json`, report)
  }

  const skillsById = new Map([...library.skills.values()].flatMap((f) => f.skills).map((s) => [s.id, s]))
  for (const [id, pathway] of library.pathways) {
    const file = `pathways/${id}.json`
    checkReferences(pathway, file, 'pathways', pathway.sources, files, report)
    checkSkillIds(file, pathway)
    if (!skillsBroken) checkStages(pathway, file, skillsById, report)
    pathway.project?.parts.forEach(({ course, lab }, i) => {
      if (broken.has(course)) return
      const found = library.courses.get(course)
      const at = ['project', 'parts', i]
      if (!found) report(file, [...at, 'course'], `There is no courses/${course}/course.json`)
      else if (!found.labs.has(lab)) report(file, [...at, 'lab'], `Course "${course}" has no lab "${lab}"`)
    })
    const { course, activity } = pathway.taster
    if (course === undefined || activity === undefined || broken.has(course)) continue
    const found = library.courses.get(course)
    if (!found) report(file, ['taster', 'course'], `There is no courses/${course}/course.json`)
    else if (!found[folders[activity.type]].has(activity.id))
      report(file, ['taster', 'activity'], `Course "${course}" has no ${activity.type} "${activity.id}"`)
  }

  for (const [id, { routes }] of library.labPaths) {
    const file = `lab-paths/${id}.json`
    for (const [family, { pathway, labs }] of Object.entries(routes)) {
      const path = library.pathways.get(pathway)
      if (!files.has(`pathways/${pathway}.json`))
        report(file, ['routes', family, 'pathway'], `There is no pathways/${pathway}.json`)
      else if (path && path.family !== family)
        report(file, ['routes', family, 'pathway'], `Pathway "${pathway}" belongs to "${path.family}"`)
      labs.forEach(({ course, lab }, i) => {
        if (broken.has(course)) return
        const found = library.courses.get(course)
        const at = ['routes', family, 'labs', i]
        if (!found) report(file, [...at, 'course'], `There is no courses/${course}/course.json`)
        else if (!found.labs.has(lab))
          report(file, [...at, 'lab'], `Course "${course}" has no lab "${lab}"`)
      })
    }
  }

  checkFields(library, files, report)
  linkCourses(library, courseFields, files, report)
  checkCoverage(library, report)
  return { library, problems }
}

/** Adds each course to the fields it names, so that both ways of writing the link read the same. */
function linkCourses(
  { fields }: ContentLibrary,
  links: ReadonlyMap<string, readonly string[]>,
  files: ReadonlyMap<string, string>,
  report: Report,
) {
  for (const [course, named] of links) {
    const file = `fields/courses/${course}.json`
    if (!files.has(`courses/${course}/course.json`)) report(file, ['id'], `There is no course "${course}"`)
    named.forEach((id, i) => {
      if (!files.has(`fields/${id}.json`)) report(file, ['fields', i], `There is no fields/${id}.json`)
      const field = fields.get(id)
      if (field && !field.courses?.includes(course))
        fields.set(id, { ...field, courses: [...(field.courses ?? []), course] })
    })
  }
}

/** Fields, industries, need and examples name each other by id. A file that did not parse still counts as there. */
function checkFields(library: ContentLibrary, files: ReadonlyMap<string, string>, report: Report) {
  const checkIds = (folder: string, ids: readonly string[] = [], file: string, path: Path) =>
    ids.forEach((id, i) => {
      if (!files.has(`${folder}/${id}.json`)) report(file, [...path, i], `There is no ${folder}/${id}.json`)
    })
  const checkLinks = (links: { fields?: string[]; industries?: string[] }, file: string, path: Path) => {
    checkIds('fields', links.fields, file, [...path, 'fields'])
    checkIds('industries', links.industries, file, [...path, 'industries'])
  }
  for (const [id, field] of library.fields) {
    checkLinks(field, `fields/${id}.json`, [])
    checkIds('pathways', field.pathways, `fields/${id}.json`, ['pathways'])
    field.courses?.forEach((course, i) => {
      if (!files.has(`courses/${course}/course.json`))
        report(`fields/${id}.json`, ['courses', i], `There is no course "${course}"`)
    })
  }
  const allRead =
    [...files.keys()].filter((file) => /^fields\/[^/]+$/.test(file)).length === library.fields.size
  for (const id of library.industries.keys()) {
    const from = [...library.fields.values()].filter(({ industries }) => industries.includes(id))
    if (from.length < 2 && allRead)
      report(`industries/${id}.json`, [], 'At least two fields have to name it in their industries')
  }
  for (const [id, { course, examples }] of library.courses) {
    course.people?.forEach(({ industry }, i) => {
      if (!files.has(`industries/${industry}.json`))
        report(
          `courses/${id}/course.json`,
          ['people', i, 'industry'],
          `There is no industries/${industry}.json`,
        )
    })
    for (const [name, { industry }] of examples)
      if (!files.has(`industries/${industry}.json`))
        report(
          `courses/${id}/examples/${name}.json`,
          ['industry'],
          `There is no industries/${industry}.json`,
        )
  }
  /** A number is found by its id, so one id stands for one number in all files. */
  const seen = new Map<string, string>()
  for (const [id, need] of library.need) {
    const file = `need/${id}.json`
    checkReferences(need, file, 'need', need.sources, files, report)
    need.records?.forEach((record, i) => {
      const { field, industry } = record.about
      const at = ['records', i, 'about']
      if (field && !files.has(`fields/${field}.json`))
        report(file, [...at, 'field'], `There is no fields/${field}.json`)
      if (industry && !files.has(`industries/${industry}.json`))
        report(file, [...at, 'industry'], `There is no industries/${industry}.json`)
    })
    for (const { id: number } of needRecords(need)) {
      const other = seen.get(number)
      if (other) report(file, [], `The number "${number}" is already in ${other}`)
      seen.set(number, file)
    }
    need.drivers?.forEach((driver, i) => checkLinks(driver, file, ['drivers', i]))
  }
}

/** A pathway starts from the fundamentals, and never lists a skill before one that it needs. */
function checkStages(
  { stages, taster }: Pathway,
  file: string,
  skillsById: ReadonlyMap<string, SkillFile['skills'][number]>,
  report: Report,
) {
  const order = new Map(stages.flatMap(({ skills }) => skills).map((skill, i) => [skill, i]))
  /** Includes prerequisites that the pathway leaves out, because the learner still needs them in between. */
  const everyNeed = (skill: string) => {
    const needs = new Set<string>()
    const open = [skill]
    for (let next = open.pop(); next !== undefined; next = open.pop())
      for (const need of skillsById.get(next)?.prerequisites ?? [])
        if (!needs.has(need)) {
          needs.add(need)
          open.push(need)
        }
    return needs
  }
  const covered = new Set(order.keys())
  stages.forEach(({ skills }, stage) =>
    skills.forEach((skill, i) => {
      for (const need of everyNeed(skill)) {
        covered.add(need)
        if ((order.get(need) ?? -1) > order.get(skill)!)
          report(file, ['stages', stage, 'skills', i], `Needs "${need}", which comes later`)
      }
    }),
  )
  if (!stages[0].skills.some((skill) => skillsById.get(skill)?.baseline))
    report(file, ['stages', 0], 'Start from at least one baseline skill')
  taster.skills.forEach((skill, i) => {
    if (skillsById.has(skill) && !covered.has(skill))
      report(file, ['taster', 'skills', i], 'This skill is not part of the pathway')
  })
}

/** The shared standards that a state builds on have to be in our own list of sources. */
function checkStates(states: ReadonlyMap<string, StateFacts>, sources: string | undefined, report: Report) {
  if (!states.size) return
  const known = new Set(
    (JSON.parse(sources ?? '{"sources":[]}') as { sources: { id: string }[] }).sources.map(({ id }) => id),
  )
  for (const [code, { standards }] of states)
    for (const [subject, entry] of Object.entries(standards))
      if (entry.status === 'found')
        entry.documents.forEach(({ basedOn }, i) => {
          for (const id of basedOn?.filter((id) => !known.has(id)) ?? [])
            report(
              `standards/states/${code}.json`,
              ['standards', subject, 'documents', i, 'basedOn'],
              `There is no "${id}" in standards/sources.json`,
            )
        })
}

/** The page shows coverage beside the facts, and links to courses that learners can open. */
function checkCoverage({ states, coverage, courses }: ContentLibrary, report: Report) {
  for (const [code, { subjects }] of coverage) {
    const file = `standards/coverage/${code}.json`
    if (!states.has(code)) report(file, ['id'], `There is no standards/states/${code}.json`)
    for (const [subject, entries] of Object.entries(subjects)) {
      const facts = states.get(code)?.standards[subject as StateSubject]
      if (facts && facts.status !== 'found')
        report(
          file,
          ['subjects', subject],
          `standards/states/${code}.json names no standards for this subject`,
        )
      // The page adds the entries up, so a code in two of them would count twice.
      const seen = new Set<string>()
      entries.forEach(({ courses: named = [], covered, helper = [], part, missing }, i) => {
        const all = [...covered, ...helper, ...part, ...missing]
        const twice = all.find((id) => seen.has(id))
        if (twice) report(file, ['subjects', subject, i], `"${twice}" already counts for other grades`)
        for (const id of all) seen.add(id)
        named.forEach((id, j) => {
          if (courses.get(id)?.course.status !== 'published')
            report(file, ['subjects', subject, i, 'courses', j], `There is no published course "${id}"`)
        })
      })
    }
  }
}

function checkSkillFiles(
  library: ReadonlyMap<string, SkillFile>,
  incomplete: boolean,
  checkSubject: (file: string, id: string) => void,
  report: Report,
) {
  const places = new Map<string, { file: string; index: number }>()
  for (const [subject, { skills }] of library) {
    const file = `skills/${subject}.json`
    checkSubject(file, subject)
    skills.forEach(({ id }, index) => {
      places.set(id, { file, index })
      if (!id.startsWith(`${subject}.`))
        report(file, ['skills', index, 'id'], `Skills in this file start with "${subject}."`)
    })
  }
  // With a file missing, its skills would all be reported as unknown.
  if (incomplete) return
  for (const { skill, field, message } of checkSkills([...library.values()].flatMap((f) => f.skills))) {
    const { file, index } = places.get(skill)!
    report(file, ['skills', index, field], message)
  }
}

/** Checks every list of skill ids anywhere in a document. */
function checkSkillsExist(
  document: unknown,
  file: string,
  known: ReadonlySet<string>,
  report: Report,
  path: Path = [],
) {
  if (Array.isArray(document))
    return document.forEach((entry, i) => checkSkillsExist(entry, file, known, report, [...path, i]))
  if (typeof document !== 'object' || document === null) return
  for (const [key, value] of Object.entries(document)) {
    const at = [...path, key]
    // Widget settings have names of their own.
    if (key === 'settings') continue
    if ((key === 'skills' || key === 'prerequisites') && Array.isArray(value))
      value.forEach((id, i) => {
        if (!known.has(id)) report(file, [...at, i], `There is no skill "${id}" in the skills/ folder`)
      })
    else checkSkillsExist(value, file, known, report, at)
  }
}

const folders = { lesson: 'lessons', lab: 'labs', assessment: 'assessments' } as const

function checkCourse(
  courseId: string,
  content: CourseContent,
  files: ReadonlyMap<string, string>,
  /** Direct prerequisites of each skill. Undefined while a skills file is broken. */
  needs: ReadonlyMap<string, readonly string[]> | undefined,
  report: Report,
) {
  const { course } = content
  const root = `courses/${courseId}`
  const courseFile = `${root}/course.json`

  // Every activity exists, and every file is used once.
  const used = new Set<string>()
  const ids = new Set<string>()
  course.units.forEach((unit, u) =>
    unit.activities.forEach((activity, a) => {
      const at = ['units', u, 'activities', a, 'id']
      const name = `${folders[activity.type]}/${activity.id}.json`
      if (used.has(name)) report(courseFile, at, `${name} is already used in this course`)
      else if (!content[folders[activity.type]].has(activity.id))
        report(courseFile, at, `There is no ${root}/${name}`)
      // Progress is saved by course and activity, so a lab and an assessment cannot share an id.
      else if (ids.has(activity.id))
        report(courseFile, at, `Another activity of this course has the id "${activity.id}"`)
      used.add(name)
      ids.add(activity.id)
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
  /** Covered only by a task that a family may leave out. */
  const optional = new Set<string>()
  const known = new Set([...course.skills, ...(course.prerequisites ?? [])])
  const checkSkills = (file: string, path: Path, skills: readonly string[], allowed: Set<string>) =>
    skills.forEach((skill, i) => {
      if (!allowed.has(skill))
        report(file, [...path, 'skills', i], `"${skill}" is not listed in the skills of course.json`)
    })
  /** Item ids are unique in a course, so a saved answer can be traced to its item. */
  const itemFiles = new Map<string, string>()
  const courseItem = (item: Item, file: string, path: Path) => {
    const other = itemFiles.get(item.id)
    if (other) report(file, [...path, 'id'], `Item "${item.id}" is already used in ${other}`)
    itemFiles.set(item.id, file)
    checkSkills(file, path, item.skills, known)
    checkItem(item, file, path, report)
  }

  for (const [id, lesson] of content.lessons) {
    const file = `${root}/lessons/${id}.json`
    checkSkills(file, [], lesson.skills, new Set(course.skills))
    lesson.skills.forEach((skill) => taught.add(skill))
    lesson.steps.forEach((step, s) => {
      if (step.type === 'helper') {
        checkSkills(file, ['steps', s], step.skills, known)
        // What a family may leave out tests nothing for some learners.
        step.skills.forEach((skill) => (step.optional ? optional : assessed).add(skill))
        if (s < lesson.steps.length - 1)
          report(file, ['steps', s], 'A task for a helper is the last step of its lesson')
        step.lookFor.forEach(({ back }, i) => {
          if (!lesson.steps.slice(0, s).some(({ id }) => id === back))
            report(file, ['steps', s, 'lookFor', i, 'back'], `No earlier step has the id "${back}"`)
        })
      }
      if (step.type !== 'check') return
      courseItem(step.item, file, ['steps', s, 'item'])
      checkCritical(step.item, file, ['steps', s, 'item'], report)
      const fitting = new Set(step.item.skills.flatMap((id) => [id, ...(needs?.get(id) ?? [])]))
      step.others?.forEach((item, i) => {
        const at = ['steps', s, 'others', i]
        courseItem(item, file, at)
        if (needs && !item.skills.some((id) => fitting.has(id)))
          report(
            file,
            [...at, 'skills'],
            'Use a skill of the planned item, or one of its direct prerequisites',
          )
      })
    })
    checkReferences(lesson, file, root, course.sources, files, report)
  }
  for (const [id, lab] of content.labs) {
    const file = `${root}/labs/${id}.json`
    checkSkills(file, [], lab.skills, new Set(course.skills))
    lab.skills.forEach((skill) => taught.add(skill))
    checkProcedure(lab, file, [], report)
    checkCritical(lab, file, [], report)
    checkGlobe(course, lab.place, lab.materials, file, [], report)
    checkPowders(lab.materials, file, [], report)
    checkReferences(lab, file, root, course.sources, files, report)
    if (course.environment.kind === 'trade' && lab.hazards.length === 0)
      report(file, ['hazards'], 'Trade labs must teach at least one hazard')
  }
  for (const [id, assessment] of content.assessments) {
    const file = `${root}/assessments/${id}.json`
    assessment.items.forEach((item, i) => {
      courseItem(item, file, ['items', i])
      if (assessment.delivery.mode === 'adaptive') checkCritical(item, file, ['items', i], report)
      if (item.type === 'task') {
        checkGlobe(course, assessment.place, item.materials, file, ['items', i], report)
        checkPowders(item.materials, file, ['items', i], report)
      }
      item.skills.forEach((skill) => assessed.add(skill))
    })
    if (assessment.parts && assessment.delivery.mode === 'adaptive')
      report(file, ['parts'], 'Parts need fixed delivery, so that every learner is asked about each')
    const { parts = [], passScore } = assessment
    if (assessment.delivery.mode === 'fixed')
      parts.forEach((part, i) => {
        const points = assessment.items
          .filter(({ skills }) => partOf(parts, skills) === part)
          .map((item) => item.points ?? 1)
        const all = points.reduce((sum, value) => sum + value, 0)
        const needed = pointsNeeded(part.floor)
        if (all < needed)
          report(
            file,
            ['parts', i],
            `Only ${all} points are about this alone. Ask for at least ${needed}${all === 3 ? ', or set the floor to 0.33 or less' : ''}`,
          )
        else if (all - Math.max(...points) < part.floor * all - 1e-9)
          report(file, ['parts', i], 'One miss alone would decide about this. Add items or lower the floor')
        if (part.floor > passScore) report(file, ['parts', i, 'floor'], 'The floor is above the pass score')
      })
    if (assessment.delivery.mode === 'adaptive' && assessment.delivery.maxItems > assessment.items.length)
      report(file, ['delivery', 'maxItems'], `There are only ${assessment.items.length} items`)
    checkReferences(assessment, file, root, course.sources, files, report)
  }
  for (const [id, example] of content.examples) {
    const file = `${root}/examples/${id}.json`
    checkSkills(file, [], example.skills, new Set(course.skills))
    checkReferences(example, file, root, course.sources, files, report)
  }
  course.skills.forEach((skill, i) => {
    if (!taught.has(skill)) report(courseFile, ['skills', i], `No lesson or lab teaches "${skill}"`)
    if (!assessed.has(skill))
      report(
        courseFile,
        ['skills', i],
        `No assessment item or task for a helper covers "${skill}"${optional.has(skill) ? '. A task that may be left out does not count' : ''}`,
      )
  })
}

/** History courses happen in the museum, so every place they name has to be there. */
function checkWings(
  courseId: string,
  { course, ...parts }: CourseContent,
  wings: ReadonlyMap<string, Wing>,
  files: ReadonlyMap<string, string>,
  report: Report,
) {
  if (course.environment.kind !== 'history') return
  const check = (file: string, path: Path, place: Lesson['place']) => {
    const { variant, bay, journey } = { ...course.environment, ...place }
    // On a journey the learner is not in the museum. checkJourneys looks at the bay.
    if (variant === undefined || journey !== undefined || place?.room !== undefined) return
    // A wing that did not parse has its own problems listed.
    if (!files.has(`wings/${variant}.json`)) {
      // A wing the lesson takes from its course is reported there.
      if (place?.variant !== undefined)
        report(file, [...path, 'variant'], `There is no wings/${variant}.json`)
      return
    }
    const wing = wings.get(variant)
    if (!wing || bay === undefined || wing.rooms.some(({ id }) => id === bay)) return
    if (place?.bay !== undefined)
      report(file, [...path, 'bay'], `There is no room "${bay}" in wings/${variant}.json`)
    else if (variant !== course.environment.variant)
      report(
        file,
        path,
        `Add a bay. The one in course.json, "${bay}", is not a room in wings/${variant}.json`,
      )
  }
  const courseFile = `courses/${courseId}/course.json`
  if (course.environment.variant === undefined)
    report(courseFile, ['environment', 'variant'], 'A history course names its museum wing')
  check(courseFile, ['environment'], course.environment)
  for (const folder of Object.values(folders))
    for (const [id, { place }] of parts[folder])
      if (place) check(`courses/${courseId}/${folder}/${id}.json`, ['place'], place)
}

/** Every journey that is named exists, and the learner starts at a site in it. */
function checkJourneys(
  courseId: string,
  { course, ...parts }: CourseContent,
  journeys: ReadonlyMap<string, Journey>,
  files: ReadonlyMap<string, string>,
  report: Report,
) {
  const check = (file: string, path: Path, place: NonNullable<Lesson['place']>) => {
    if (place.room !== undefined) {
      if (place.journey !== undefined)
        report(file, [...path, 'journey'], 'A journey happens at the globe, so name a room or a journey')
      return
    }
    const id = place.journey ?? course.environment.journey
    if (id === undefined) {
      if (course.environment.kind === 'geography' && place.bay !== undefined)
        report(file, [...path, 'bay'], 'A bay in a geography course is a location, so name its journey too')
      return
    }
    const name = `journeys/${id}.json`
    if (!files.has(name)) {
      // One that the lesson takes from its course is reported there.
      if (place.journey !== undefined) report(file, [...path, 'journey'], `There is no ${name}`)
      return
    }
    // The bay of the course belongs to its own journey, or to the museum. A lesson elsewhere starts at the globe.
    const { bay } = place
    const location = journeys.get(id)?.locations.find((entry) => entry.id === bay)
    if (bay === undefined || !journeys.has(id)) return
    if (!location) report(file, [...path, 'bay'], `There is no location "${bay}" in ${name}`)
    else if (!location.site)
      report(file, [...path, 'bay'], `"${bay}" in ${name} has no site, so nobody can go there`)
  }
  const courseFile = `courses/${courseId}/course.json`
  if (course.environment.kind === 'history' && course.environment.journey !== undefined)
    report(
      courseFile,
      ['environment', 'journey'],
      'A history course happens in its wing. Name the journey in the lessons that leave it',
    )
  check(courseFile, ['environment'], course.environment)
  for (const folder of Object.values(folders))
    for (const [id, { place }] of parts[folder])
      if (place) check(`courses/${courseId}/${folder}/${id}.json`, ['place'], place)
}

/** The ids inside a study model have to agree, and it needs something to open and something to find in it. */
function checkModel(model: StudyModel, file: string, report: Report) {
  const { parts, groups = [], layers = [], steps = [], settings = [], readings = [], speed } = model
  const partIds = new Set(parts.map(({ id }) => id))
  const known = (list: ReadonlySet<string>, id: string | undefined, path: Path, what: string) => {
    if (id !== undefined && !list.has(id)) report(file, path, `This model has no ${what} "${id}"`)
  }
  if (!parts.some(({ layer }) => layer === 'shell'))
    report(file, ['parts'], 'No part is a shell, so there is nothing to see through or cut open')
  if (!parts.some(({ layer }) => layer === 'inside'))
    report(file, ['parts'], 'No part is inside, so opening the shell shows nothing')
  const groupIds = new Set(groups.map(({ id }) => id))
  parts.forEach(({ group }, i) => known(groupIds, group, ['parts', i, 'group'], 'group'))
  const hidden = new Set<string>()
  layers.forEach(({ hides }, i) =>
    hides.forEach((id, h) => {
      const at = ['layers', i, 'hides', h]
      known(partIds, id, at, 'part')
      if (!partIds.has(id)) return
      if (hidden.has(id)) report(file, at, 'An earlier layer already takes this part off')
      hidden.add(id)
    }),
  )
  if (hidden.size === partIds.size) report(file, ['layers'], 'The last layer has no parts left')
  steps.forEach(({ parts, closeUp }, i) => {
    parts.forEach((id, p) => known(partIds, id, ['steps', i, 'parts', p], 'part'))
    known(partIds, closeUp, ['steps', i, 'closeUp'], 'part')
  })
  if (steps.length > 0 && !speed) report(file, ['speed'], 'Say how fast the steps run')
  if (speed && !steps.length) report(file, ['speed'], 'There are no steps to run')
  const settingIds = new Set(settings.map(({ property }) => property))
  known(settingIds, speed?.setting, ['speed', 'setting'], 'setting')
  if (speed && speed.setting === undefined && speed.from !== speed.to)
    report(file, ['speed', 'setting'], 'Name the setting that changes the speed, or give one speed')
  readings.forEach(({ property, setting }, i) => {
    known(settingIds, setting, ['readings', i, 'setting'], 'setting')
    if (settingIds.has(property))
      report(file, ['readings', i, 'property'], `"${property}" is a setting already`)
  })
}

type FindModel = (id: string, file: string, path: Path) => StudyModel | undefined

/** Looks up a model that a course names. One that did not parse has its own problems listed. */
const findModel =
  (
    models: ReadonlyMap<string, StudyModel>,
    files: ReadonlyMap<string, string>,
    report: Report,
  ): FindModel =>
  (id, file, path) => {
    if (!files.has(`models/${id}.json`)) report(file, path, `There is no models/${id}.json`)
    else if (!files.has(`models/media/${id}/low.glbz`))
      report(file, path, `The model "${id}" has no shapes yet. See docs/environments/study-models.md`)
    return models.get(id)
  }

/** What a course says about a simulation board, in a lab or a task. */
function checkSimulations(
  { materials, stages }: Pick<Lab, 'materials' | 'stages'>,
  file: string,
  path: Path,
  report: Report,
) {
  materials.forEach((material, i) => {
    const at = [...path, 'materials', i]
    if (material.equipment !== SIMULATION) {
      if (material.names !== undefined)
        report(file, [...at, 'names'], `Only the equipment "${SIMULATION}" has settings with names`)
      return
    }
    for (const problem of problemsOf(material.values, material.names))
      report(file, [...at, ...problem.at], problem.message)
    const failure = stages
      .flatMap(({ steps }) => steps.flatMap((step) => [step, ...(step.given ?? [])]))
      .some(
        ({ target, check }) =>
          target === material.id && check.type !== 'done' && check.property === 'failed',
      )
    if (failure && material.values?.limit === undefined)
      report(file, [...at, 'values'], 'A step asks for "failed", and without a "limit" no run can fail')
  })
}

/** The study model among the materials of a lab or a task, and the steps that use it or its parts. */
function checkStudyMaterials(
  { materials, stages, hazards }: Pick<Lab, 'materials' | 'stages' | 'hazards'>,
  file: string,
  path: Path,
  find: FindModel,
  report: Report,
) {
  const shown = materials.flatMap((material, i) => {
    const at = [...path, 'materials', i]
    if (material.equipment !== STUDY_MODEL) {
      if (material.model !== undefined)
        report(file, [...at, 'model'], `Only the equipment "${STUDY_MODEL}" has a model`)
      if (material.stepNames !== undefined)
        report(file, [...at, 'stepNames'], `Only the equipment "${STUDY_MODEL}" has steps with names`)
      return []
    }
    if (material.model === undefined) report(file, [...at, 'model'], 'Name a file in models/')
    if ((material.quantity ?? 1) > 1) report(file, [...at, 'quantity'], 'A room has one study model')
    if (material.values) report(file, [...at, 'values'], 'A study model takes its settings from its file')
    return [{ at, id: material.id, name: material.model, stepNames: material.stepNames }]
  })
  if (shown.length > 1) report(file, shown[1].at, 'A room has one study model')
  const [first] = shown
  const model = first?.name === undefined ? undefined : find(first.name, file, [...first.at, 'model'])
  if (!model) return
  if (first.stepNames === false) {
    if (!model.steps) report(file, [...first.at, 'stepNames'], 'This model has no steps')
    // Whole words only, with one kind of apostrophe, so "Click" is not found in "clicks".
    const words = (text: string) =>
      ` ${text
        .toLowerCase()
        .replaceAll('’', "'")
        .match(/[\p{L}\p{N}']+/gu)
        ?.join(' ')} `
    for (const { name } of model.steps ?? [])
      for (const { name: other, body } of model.steps ?? [])
        if (words(body).includes(words(name)))
          report(
            file,
            [...first.at, 'stepNames'],
            `The text of the step "${other}" says the name "${name}"`,
          )
  }
  const parts = new Set(model.parts.map((part) => `${first.id}-${part.id}`))
  materials.forEach(({ id }, i) => {
    if (parts.has(id))
      report(file, [...path, 'materials', i, 'id'], 'A part of the study model has this id in the room')
  })
  const others = new Set(materials.map(({ id }) => id))
  const known = (id: string | undefined, at: Path) => {
    if (id?.startsWith(`${first.id}-`) && !parts.has(id) && !others.has(id))
      report(file, at, `The model "${model.id}" has no part "${id.slice(first.id.length + 1)}"`)
  }
  const check = (
    { target, check }: { target: string; check: ProcedureCheck },
    at: Path,
    action?: string,
  ) => {
    known(target, [...at, 'target'])
    if (parts.has(target)) {
      if (action !== undefined && action !== 'inspect')
        report(file, [...at, 'action'], 'A part of a study model can only be inspected')
      if (check.type !== 'done')
        report(file, [...at, 'check'], 'A part has no settings. Use { "type": "done" }')
      return
    }
    if (target !== first.id) return
    if (action !== undefined && !['inspect', 'set', 'switch-on', 'switch-off'].includes(action))
      report(file, [...at, 'action'], 'A study model can be inspected, set, switched on and switched off')
    if (action?.startsWith('switch') && !model.steps)
      report(file, [...at, 'action'], 'This model has no process to run')
    if (check.type === 'done') return
    const { property } = check
    const value = check.type === 'equals' ? check.value : undefined
    if (action?.startsWith('switch') && property !== 'running')
      report(file, [...at, 'check', 'property'], 'Switching the model on or off only changes "running"')
    else if (action?.startsWith('switch') && value !== (action === 'switch-on'))
      report(file, [...at, 'check', 'value'], `"running" is ${action === 'switch-on'} after this`)
    else if (action === 'set' && property === 'part')
      report(file, [...at, 'check', 'property'], 'A part is picked with an inspect step')
    else if (action === 'set' && property === 'running')
      report(file, [...at, 'action'], 'Use switch-on or switch-off')
    else checkModelValue(model, check, file, [...at, 'check'], report)
  }
  stages.forEach((stage, s) =>
    stage.steps.forEach((step, i) => {
      const at = [...path, 'stages', s, 'steps', i]
      check(step, at, step.action)
      step.given?.forEach((given, g) => check(given, [...at, 'given', g]))
      step.also?.forEach((id, a) => known(id, [...at, 'also', a]))
      for (const field of ['with', 'to'] as const) {
        known(step[field], [...at, field])
        if (step[field] === first.id || parts.has(step[field] ?? ''))
          report(file, [...at, field], 'A study model is no tool and nothing goes on it')
      }
    }),
  )
  hazards.forEach(({ rule }, h) => {
    if (rule.type !== 'require-before') known(rule.target, [...path, 'hazards', h, 'rule', 'target'])
    if (rule.type === 'limit' && parts.has(rule.target))
      report(file, [...path, 'hazards', h, 'rule', 'target'], 'A part has no settings')
    if (rule.type === 'limit' && rule.target === first.id && !numbersOf(model).has(rule.property))
      report(file, [...path, 'hazards', h, 'rule', 'property'], `This model has no "${rule.property}"`)
  })
}

type ProcedureCheck = Lab['stages'][number]['steps'][number]['check']

/** The values that a learner can bring each number of a model to. */
function numbersOf({ steps = [], settings = [], readings = [] }: StudyModel): Map<string, number[]> {
  const values = new Map(
    settings.map(({ property, min, max, step }) => [
      property,
      Array.from({ length: Math.floor((max - min) / step + 1e-9) + 1 }, (_, i) => min + i * step),
    ]),
  )
  for (const { property, setting, from, to } of readings) {
    const { min, max } = settings.find((entry) => entry.property === setting) ?? { min: 0, max: 1 }
    const at = (value: number) => from + ((value - min) / (max - min)) * (to - from)
    values.set(property, (values.get(setting) ?? []).map(at))
  }
  if (steps.length)
    values.set(
      'step',
      Array.from({ length: steps.length + 1 }, (_, i) => i),
    )
  return values
}

const viewsOf = ({ layers = [] }: StudyModel): string[] => [...MODEL_VIEWS, ...layers.map(({ id }) => id)]

/** Whether a learner can bring the model to what a step asks for. */
function checkModelValue(
  model: StudyModel,
  check: Exclude<ProcedureCheck, { type: 'done' }>,
  file: string,
  path: Path,
  report: Report,
) {
  const { property } = check
  const reachable = numbersOf(model).get(property)
  if (reachable) {
    const [low, high] = check.type === 'range' ? [check.min, check.max] : [check.value, check.value]
    if (typeof low !== 'number' || typeof high !== 'number')
      report(file, [...path, 'value'], `"${property}" is a number`)
    else if (!reachable.some((value) => value >= low - 1e-9 && value <= high + 1e-9)) {
      const list = reachable.map((value) => Math.round(value * 100) / 100)
      const some = list.length > 12 ? [...list.slice(0, 6), '...', list.at(-1)] : list
      report(file, path, `No setting brings "${property}" there. It can be ${some.join(', ')}`)
    }
    return
  }
  const words =
    property === 'view'
      ? viewsOf(model)
      : property === 'part'
        ? model.parts.map(({ id }) => id)
        : property === 'running' && model.steps
          ? [true, false]
          : undefined
  if (!words) report(file, [...path, 'property'], `This model has no "${property}"`)
  else if (check.type === 'range' || !(words as unknown[]).includes(check.value))
    report(file, path, `"${property}" is one of: ${words.join(', ')}`)
}

/** The equipment id of every study model. */
const STUDY_MODEL = 'study-model'

/** Every study model that a course names exists, with the parts, views and steps that it asks for. */
function checkModels(
  courseId: string,
  { course, lessons, labs, assessments }: CourseContent,
  models: ReadonlyMap<string, StudyModel>,
  files: ReadonlyMap<string, string>,
  report: Report,
) {
  const root = `courses/${courseId}`
  const find = findModel(models, files, report)
  const used = new Set<string>()
  const materials = (
    procedure: Pick<Lab, 'materials' | 'stages' | 'hazards'>,
    file: string,
    path: Path,
  ) => {
    checkSimulations(procedure, file, path, report)
    checkStudyMaterials(procedure, file, path, find, report)
    for (const { model } of procedure.materials) if (model !== undefined) used.add(model)
  }
  for (const [id, lab] of labs) materials(lab, `${root}/labs/${id}.json`, [])
  for (const [id, { items }] of assessments)
    items.forEach((item, i) => {
      if (item.type === 'task') materials(item, `${root}/assessments/${id}.json`, ['items', i])
    })
  for (const [id, lesson] of lessons) {
    const file = `${root}/lessons/${id}.json`
    const shown = new Set<string>()
    lesson.steps.forEach((step, s) => {
      if (step.type === 'check' && step.item.type === 'task') {
        materials(step.item, file, ['steps', s, 'item'])
        for (const { model } of step.item.materials) if (model !== undefined) shown.add(model)
        if (shown.size > 1)
          report(file, ['steps', s, 'item', 'materials'], 'A lesson shows one study model')
      }
      if (step.type !== 'scene' || step.model === undefined) return
      const at = ['steps', s]
      used.add(step.model)
      shown.add(step.model)
      if (shown.size > 1) report(file, [...at, 'model'], 'A lesson shows one study model')
      const model = find(step.model, file, [...at, 'model'])
      if (!model) return
      if (step.target !== model.id && !model.parts.some((part) => part.id === step.target))
        report(file, [...at, 'target'], `"${step.target}" is not the model or a part of it`)
      if (step.view !== undefined && !viewsOf(model).includes(step.view))
        report(file, [...at, 'view'], `The view is one of: ${viewsOf(model).join(', ')}`)
      if (step.step !== undefined && !model.steps?.some(({ id }) => id === step.step))
        report(file, [...at, 'step'], `The model has no step "${step.step}"`)
    })
  }
  if (course.model === undefined || course.model === 'none') return
  find(course.model, `${root}/course.json`, ['model'])
  if (!used.has(course.model))
    report(`${root}/course.json`, ['model'], 'No lesson, lab or assessment of the course shows this model')
}

/** What the unknown powder of the science lab is. */
function checkPowders(materials: Lab['materials'], file: string, path: Path, report: Report) {
  for (const [i, { equipment, values }] of materials.entries())
    if (equipment === 'white-powder' && ![1, 2, 3].includes(values?.powder ?? NaN))
      report(
        file,
        [...path, 'materials', i, 'values', 'powder'],
        'Say which powder it is: 1 for baking soda, 2 for salt, 3 for cornstarch',
      )
}

/** The globe is in one room only, there is one of it, and pins and routes belong to it. */
function checkGlobe(
  course: Course,
  place: Lab['place'],
  materials: Lab['materials'],
  file: string,
  path: Path,
  report: Report,
) {
  const globes = materials.flatMap(({ equipment, quantity = 1 }, i) =>
    equipment === 'globe' ? [{ i, quantity }] : [],
  )
  const extras = materials.flatMap(({ equipment, quantity = 1, values }, i) =>
    equipment === 'map-pin' || equipment === 'route' ? [{ i, equipment, quantity, values }] : [],
  )
  const last = globes.at(-1) ?? extras[0]
  if (!last) return
  const at = [...path, 'materials', last.i]
  for (const { i, equipment, quantity, values } of extras) {
    const here = [...path, 'materials', i]
    if (quantity > 1) report(file, here, 'Each pin and route needs an entry of its own')
    if (equipment !== 'map-pin') continue
    for (const [property, most] of [
      ['latitude', 90],
      ['longitude', 180],
    ] as const)
      if (!(Math.abs(values?.[property] ?? NaN) <= most))
        report(file, [...here, 'values', property], `A pin needs its ${property}, up to ${most} degrees`)
  }
  const pins = extras.filter(({ equipment }) => equipment === 'map-pin').length
  if (
    pins < 2 &&
    extras.length > pins &&
    (pins || { ...course.environment, ...place }.journey === undefined)
  )
    report(file, at, 'A route needs two pins, or a journey with places and no pins')
  if (globes.length > 1 || globes.some(({ quantity }) => quantity > 1))
    report(file, at, 'The room has only one globe')
  const { kind, journey, room } = { ...course.environment, ...place }
  if (place?.room !== undefined || (journey === undefined && (kind !== 'geography' || room !== undefined)))
    report(file, at, 'Only a geography course and a place with a journey have the globe')
}

function checkItem(item: Item, file: string, path: Path, report: Report) {
  if (item.type === 'task') checkProcedure(item, file, path, report)
}

/** Only an assessment with every item in order can be passed or not, so only its tasks have critical steps. */
function checkCritical(activity: Lab | Item, file: string, path: Path, report: Report) {
  if (!('stages' in activity)) return
  activity.hazards.forEach(({ critical }, h) => {
    if (critical)
      report(
        file,
        [...path, 'hazards', h, 'critical'],
        'Only a practical task in an assessment with fixed delivery has critical dangers',
      )
  })
  activity.stages.forEach(({ steps }, s) =>
    steps.forEach(({ critical }, i) => {
      if (critical)
        report(
          file,
          [...path, 'stages', s, 'steps', i, 'critical'],
          'Only a practical task in an assessment with fixed delivery has critical steps',
        )
    }),
  )
}

type ProcedureStep = Lab['stages'][number]['steps'][number]

const PUTTING: readonly string[] = ['place', 'connect']
const SWITCHING: readonly string[] = ['switch-on', 'switch-off']

/** What an earlier step put the target of this one on, when it is still there. */
const originOf = (steps: readonly ProcedureStep[], i: number): string | undefined => {
  const last = steps
    .slice(0, i)
    .findLast(
      ({ action, target }) =>
        target === steps[i]!.target && ['place', 'connect', 'pick-up', 'disconnect'].includes(action),
    )
  return last?.to
}

/** `from` is what the target was on. The step does something to one of these things, so that what was shown about them before may be wrong now. */
const endsProof = (step: ProcedureStep, from: string | undefined, things: readonly string[]): boolean => {
  const { action, target, to } = step
  const touched =
    action === 'place' || action === 'pick-up'
      ? [(to ?? from) && target]
      : action === 'connect' || action === 'disconnect'
        ? [target, to, from]
        : ['set', ...SWITCHING, 'use', 'mark'].includes(action)
          ? [target]
          : []
  return touched.some((id) => id !== undefined && things.includes(id))
}

/** The step asks for the same deed with the same result. */
const isSameWork = (one: ProcedureStep, other: ProcedureStep): boolean =>
  one.action === other.action &&
  one.target === other.target &&
  one.with === other.with &&
  JSON.stringify(one.check) === JSON.stringify(other.check)

/**
 * Doing the step can show again what the other one showed. One measurement gives several readings, so zero volts at
 * the feed and zero volts at a wire of the same board count as the same.
 */
const canShowAgain = (one: ProcedureStep, proof: ProcedureStep): boolean => {
  const [a, b] = [one, proof].map(({ check }) =>
    check.type === 'done' ? check : { ...check, property: 'reading' },
  ) as [ProcedureStep['check'], ProcedureStep['check']]
  return (
    isSameWork({ ...one, check: proof.check }, proof) &&
    (proof.action !== 'measure' || a.type === 'done' || b.type === 'done' || canBothMeet(a, b))
  )
}

/** Every value that is right for the one is right for the other. */
function isWithin(one: ProcedureStep['check'], other: ProcedureStep['check']): boolean {
  if (!canBothMeet(one, other) || one.type === 'done' || other.type === 'done') return false
  if (other.type !== 'range') return one.type !== 'range' || one.min === one.max
  const [min, max] = one.type === 'range' ? [one.min, one.max] : [Number(one.value), Number(one.value)]
  return min >= other.min && max <= other.max
}

/** Whether one value can be right for both. */
function canBothMeet(one: ProcedureStep['check'], other: ProcedureStep['check']): boolean {
  if (one.type === 'done' || other.type === 'done' || one.property !== other.property) return false
  const [a, b] = [one, other].map((check) =>
    check.type === 'range' ? [check.min, check.max] : [check.value, check.value],
  ) as [[unknown, unknown], [unknown, unknown]]
  const isNumber = [...a, ...b].every((value) => typeof value === 'number')
  return isNumber ? Number(a[0]) <= Number(b[1]) && Number(b[0]) <= Number(a[1]) : a[0] === b[0]
}

/** Checks the ids inside a lab or an in-scene task. */
function checkProcedure(
  procedure: Pick<Lab, 'materials' | 'stages' | 'hazards'>,
  file: string,
  path: Path,
  report: Report,
) {
  const materials = new Set(procedure.materials.map((material) => material.id))
  const studied = procedure.materials.find(({ equipment }) => equipment === STUDY_MODEL)?.id
  const simulations = new Set(
    procedure.materials
      .filter(({ equipment, quantity = 1 }) => equipment === SIMULATION && quantity === 1)
      .map(({ id }) => id),
  )
  const steps = new Set(procedure.stages.flatMap((stage) => stage.steps.map((step) => step.id)))
  const material = (id: string | undefined, at: Path) => {
    if (id === undefined || materials.has(id)) return
    // The parts of a study model are things of the room too. checkStudyMaterials looks at them.
    if (studied !== undefined && id.startsWith(`${studied}-`)) return
    report(file, [...path, ...at], `"${id}" is not listed in materials`)
  }
  const everyStep = procedure.stages.flatMap((stage) => stage.steps)
  /** The step changes one of these things, or shows one of these earlier proofs anew. */
  const ends = (one: ProcedureStep, i: number, until: readonly string[]) =>
    endsProof(one, originAt(i), until) ||
    everyStep.some(
      (proof) =>
        proof.until && until.includes(proof.id) && canShowAgain(one, proof) && !isOtherwise(one, proof),
    )
  /** The step asks for a switch the other way round than it was at the proof, so it reads something else. */
  const isOtherwise = (one: ProcedureStep, proof: ProcedureStep) =>
    one.given?.some(({ target, check }) => {
      if (check.type !== 'equals' || check.property !== 'on') return false
      const isSwitched = (step: ProcedureStep) => step.target === target && SWITCHING.includes(step.action)
      const at = everyStep.indexOf(proof)
      const last = everyStep.slice(0, at).findLast(isSwitched)
      // Never switched before the proof: it was the other way round than the first switching leaves it.
      const next = last ? undefined : everyStep.slice(at).find(isSwitched)
      if (!last && !next) return false
      const wasOn = last ? last.action === 'switch-on' : next!.action === 'switch-off'
      return check.value !== wasOn
    }) ?? false
  const isSingle = (id: string) => (procedure.materials.find((one) => one.id === id)?.quantity ?? 1) === 1
  /** Of several pieces, the one that is fetched is probably a spare. */
  const originAt = (i: number) =>
    everyStep[i]!.action === 'pick-up' && !isSingle(everyStep[i]!.target)
      ? undefined
      : originOf(everyStep, i)
  const step = (id: string, at: Path) => {
    if (!steps.has(id)) report(file, [...path, ...at], `There is no step "${id}"`)
  }
  procedure.stages.forEach((stage, s) =>
    stage.steps.forEach((entry, i) => {
      material(entry.target, ['stages', s, 'steps', i, 'target'])
      material(entry.with, ['stages', s, 'steps', i, 'with'])
      entry.also?.forEach((id, a) => material(id, ['stages', s, 'steps', i, 'also', a]))
      if (entry.also && !(entry.find && entry.action === 'inspect' && entry.check.type === 'done'))
        report(
          file,
          [...path, 'stages', s, 'steps', i, 'also'],
          'Only a step that finds something by looking closely can have other right things',
        )
      material(entry.to, ['stages', s, 'steps', i, 'to'])
      entry.given?.forEach(({ target }, g) =>
        material(target, ['stages', s, 'steps', i, 'given', g, 'target']),
      )
      entry.given?.forEach(({ check }, g) => {
        if (check.property === 'placed')
          report(
            file,
            [...path, 'stages', s, 'steps', i, 'given', g, 'check', 'property'],
            '"placed" needs a step of its own, because it is about two things',
          )
      })
      // One plan for a simulation can have several rules, such as what it costs and how often it fails.
      const isPlan =
        // The review of a task tells what was missing only for a run.
        (entry.action === 'switch-on' || (entry.action === 'set' && !path.length)) &&
        simulations.has(entry.target) &&
        entry.given?.every(({ target }) => target === entry.target)
      if (entry.given && !isPlan && !['use', 'mark', 'measure', 'inspect'].includes(entry.action))
        report(
          file,
          [...path, 'stages', s, 'steps', i, 'given'],
          'Only use, mark, measure and inspect steps can have it, and switch-on steps for other results of the same single simulation board, in a lab also set steps. Ask for the state in a step of its own',
        )
      if (entry.until) {
        const here = [...path, 'stages', s, 'steps', i, 'until']
        const earlier = everyStep.slice(0, everyStep.indexOf(entry))
        entry.until.forEach((id, u) => {
          const at = ['stages', s, 'steps', i, 'until', u]
          if (!earlier.some((one) => one.id === id && one.until)) material(id, at)
          else if (materials.has(id))
            report(file, [...path, ...at], `"${id}" is a step and a material. Give one of them another id`)
        })
        if (!['measure', 'inspect', 'use'].includes(entry.action))
          report(file, here, 'Only measure, inspect and use steps show something that can end')
        else if (
          !entry.stays &&
          !procedure.hazards.some(({ rule }) => rule.type === 'require-before' && rule.step === entry.id)
        )
          report(file, here, 'It needs "stays": true, or a require-before hazard that asks for this step')
      }
      if (!entry.stays) return
      const at = [...path, 'stages', s, 'steps', i, 'stays']
      const { action, target, to, check } = entry
      const canStay =
        action === 'set'
          ? check.type !== 'done'
          : (action === 'place' && to) || ['connect', 'wear', ...SWITCHING].includes(action) || entry.until
      if (!canStay)
        report(
          file,
          at,
          'Only a step that puts something on another thing, wears it, turns a switch, or has a setting with a check, can stay. One that shows something needs "until"',
        )
      const later = procedure.stages.flatMap(({ steps }, l) =>
        l < s ? [] : l > s ? steps : steps.slice(i + 1),
      )
      // A card is right (`matches`) by the number of its `pieces`, and what lies on a thing changes the thing itself.
      const isSame = (one: string, other: string) =>
        one === other || [one, other].every((name) => ['matches', 'pieces'].includes(name))
      const next = later.find((one) => {
        if (entry.until) return ends(one, everyStep.indexOf(one), entry.until)
        if (action === 'wear') return one.target === target && ['place', 'pick-up'].includes(one.action)
        if (SWITCHING.includes(action))
          return (
            one.target === target &&
            SWITCHING.includes(one.action) &&
            // A machine can have several switches.
            (check.type === 'done' || one.check.type === 'done' || one.check.property === check.property)
          )
        // Of several pieces, a later step can move another one.
        if (action !== 'set' && one.target === target && isSingle(target))
          if (
            ['pick-up', 'disconnect'].includes(one.action) ||
            (PUTTING.includes(one.action) && one.to !== to)
          )
            return true
        return (
          one.action === action &&
          one.to === to &&
          one.check.type !== 'done' &&
          check.type !== 'done' &&
          isSame(one.check.property, check.property) &&
          (one.target === target || (action === 'place' && check.property !== 'placed'))
        )
      })
      if (next) report(file, at, `The step "${next.id}" changes it again. Only the last one can stay`)
    }),
  )
  procedure.materials.forEach(({ id, only }, i) => {
    if (only && !procedure.stages.some(({ steps }) => steps.some(({ to }) => to === id)))
      report(file, [...path, 'materials', i, 'only'], 'No step puts anything on it')
  })
  // A learner who follows the instructions must never trigger a hazard.
  const all = procedure.stages.flatMap((stage, s) =>
    stage.steps.map((entry, i) => ({ ...entry, stage: s, place: i, ordered: stage.ordered })),
  )
  procedure.hazards.forEach(({ rule }: Hazard, h) => {
    const at = ['hazards', h, 'rule']
    if (rule.type === 'require-before') {
      step(rule.step, [...at, 'step'])
      step(rule.before, [...at, 'before'])
      const first = all.find((entry) => entry.id === rule.step)
      const then = all.find((entry) => entry.id === rule.before)
      if (!first || !then) return
      const reversed =
        first.stage > then.stage ||
        (first.stage === then.stage && first.ordered && first.place >= then.place)
      if (rule.exact && (then.action !== 'set' || then.check.type === 'done'))
        report(
          file,
          [...path, ...at, 'exact'],
          `The step "${rule.before}" has to be a set step with a check on a value`,
        )
      const tooEarly =
        rule.exact &&
        all
          .slice(0, all.indexOf(first))
          .find(
            (one) =>
              one.action === 'set' && one.target === then.target && canBothMeet(one.check, then.check),
          )
      if (tooEarly)
        report(
          file,
          [...path, ...at],
          `The step "${tooEarly.id}" sets the same as "${rule.before}", and comes before "${rule.step}"`,
        )
      if (rule.apart && !(PUTTING.includes(then.action) && then.to))
        report(
          file,
          [...path, ...at, 'apart'],
          `The step "${rule.before}" has to put something on another thing, so that it can be taken apart`,
        )
      else if (rule.apart) {
        const isOff = (one: ProcedureStep, i: number) =>
          ['pick-up', 'disconnect'].includes(one.action) &&
          one.target === then.target &&
          originAt(i) === then.to
        const isLost = (one: ProcedureStep) => {
          if (one.target !== first.target) return false
          if (first.action === 'set')
            return (
              one.action === 'set' &&
              one.check.type !== 'done' &&
              first.check.type !== 'done' &&
              one.check.property === first.check.property &&
              !isWithin(one.check, first.check)
            )
          if (SWITCHING.includes(first.action))
            return SWITCHING.includes(one.action) && one.action !== first.action
          // Gear that is taken off, or a lock that is taken away. Of several, another one can still be there.
          return (
            ['wear', ...PUTTING].includes(first.action) &&
            isSingle(first.target) &&
            (['pick-up', 'disconnect'].includes(one.action) ||
              (PUTTING.includes(one.action) && (first.action === 'wear' || one.to !== first.to)))
          )
        }
        const start = all.indexOf(first)
        const stopped = all.find((one, i) => {
          if (!isOff(one, i)) return false
          if (i < start) return true
          const last = all.slice(start, i).findLast((other) => isLost(other) || isSameWork(other, first))
          return last !== undefined && isLost(last)
        })
        if (stopped)
          report(
            file,
            [...path, ...at, 'apart'],
            `The step "${stopped.id}" takes it apart while "${rule.step}" does not hold`,
          )
      }
      if (first === then) report(file, [...path, ...at, 'before'], 'A step cannot come before itself')
      else if (reversed)
        report(file, [...path, ...at], `The steps put "${rule.before}" before "${rule.step}"`)
      else if (first.until) {
        const isAgain = (one: ProcedureStep) => isSameWork(one, first)
        // The rule also stops the one who does the work again, or takes it apart.
        const isWork = (one: ProcedureStep, i: number) =>
          one.target === then.target &&
          (!rule.exact || JSON.stringify(one.check) === JSON.stringify(then.check)) &&
          ((one.action === then.action && one.to === then.to) ||
            (PUTTING.includes(then.action) &&
              ['pick-up', 'disconnect'].includes(one.action) &&
              originAt(i) !== undefined))
        const [ending] = all.flatMap((one, i) => {
          if (i <= all.indexOf(first) || !isWork(one, i)) return []
          const last = all
            .slice(0, i)
            .findLast((other, o) => isAgain(other) || ends(other, o, first.until!))
          return last && !isAgain(last) ? [last] : []
        })
        if (ending)
          report(
            file,
            [...path, ...at],
            `The step "${ending.id}" ends what "${first.id}" showed. Before the work, add a step with the same check that shows it again`,
          )
      }
      return
    }
    material(rule.target, [...at, 'target'])
    const clash = all.find((entry) => {
      if (entry.target !== rule.target) return false
      if (rule.type === 'forbid') return entry.action === rule.action
      const { check } = entry
      if (check.type === 'done' || check.property !== rule.property) return false
      const needed = check.type === 'range' ? check.min : check.value
      return typeof needed === 'number' && needed > rule.max
    })
    if (clash) report(file, [...path, ...at], `Step "${clash.id}" asks the learner to do this`)
  })
}

/** Checks the media files and source ids named anywhere in a document. */
function checkReferences(
  document: unknown,
  file: string,
  folder: string,
  sources: readonly Source[],
  files: ReadonlyMap<string, string>,
  report: Report,
) {
  const find = (id: string, at: Path) => {
    const source = sources.find((entry) => entry.id === id)
    if (!source) report(file, at, `"${id}" is not listed in the sources`)
    return source
  }
  const visit = (value: unknown, path: Path) => {
    if (Array.isArray(value)) return value.forEach((entry, i) => visit(entry, [...path, i]))
    if (typeof value !== 'object' || value === null) return
    const node = value as Record<string, unknown>
    for (const [key, entry] of Object.entries(node)) {
      const at = [...path, key]
      // Widget settings have names of their own.
      if (key === 'settings') continue
      if (key === 'sources' && Array.isArray(entry))
        entry.forEach((id, i) => typeof id === 'string' && find(id, [...at, i]))
      else visit(entry, at)
    }
    // Images and audio.
    if (typeof node.src !== 'string') return
    if (!files.has(`${folder}/${node.src}`))
      report(file, [...path, 'src'], `There is no ${folder}/${node.src}`)
    if (typeof node.source === 'string' && find(node.source, [...path, 'source'])?.use === 'reference')
      report(file, [...path, 'source'], `Reused media needs a source marked "adapted", with its license`)
  }
  visit(document, [])
}
