// Validates a whole content folder. Works on file contents, not the disk, so it also runs in tests.
import { z } from 'zod'
import {
  assessmentSchema,
  bankSchema,
  courseSchema,
  journeySchema,
  labSchema,
  lessonSchema,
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
  type Pathway,
  type SkillFile,
  type Source,
  type Subject,
  type Wing,
} from './content.ts'
import { stateSchema, type StateFacts } from './states.ts'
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
  /** What each US state asks for, by postal code. */
  states: Map<string, StateFacts>
}

export interface ContentResult {
  library: ContentLibrary
  problems: ContentProblem[]
}

type Path = readonly PropertyKey[]
type Report = (file: string, path: Path, message: string) => void

const layout =
  'Files belong in subjects/<id>.json, skills/<subject>.json, banks/<id>.json, wings/<id>.json, journeys/<id>.json, pathways/<id>.json, courses/<id>/course.json, courses/<id>/{lessons,labs,assessments}/<id>.json or a media/ folder beside them'

const mediaFile = /^(banks|wings|journeys|courses\/[^/]+)\/media\/.+$/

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
    states: new Map(),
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
      parts.set(courseId, (entry = { lessons: new Map(), labs: new Map(), assessments: new Map() }))
    return entry
  }
  const courses = new Map<string, Course>()

  for (const file of [...files.keys()].sort()) {
    const state = /^standards\/states\/([^/]+)\.json$/.exec(file)
    if (state) {
      const facts = read(file, stateSchema, state[1])
      if (facts) library.states.set(state[1], facts)
      continue
    }
    // Reference lists of standards codes. They have their own format and owner (#44).
    if (file.startsWith('standards/')) continue
    if (mediaFile.test(file)) {
      const courseId = /^courses\/([^/]+)\//.exec(file)?.[1]
      if (courseId) partsOf(courseId)
      continue
    }
    const top = /^(subjects|skills|banks|wings|journeys|pathways)\/([^/]+)\.json$/.exec(file)
    const part = /^courses\/([^/]+)\/(?:(course)|(lessons|labs|assessments)\/([^/]+))\.json$/.exec(file)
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
    checkSkillIds(file, course)
    for (const folder of Object.values(folders))
      for (const [id, document] of entry[folder])
        checkSkillIds(`courses/${courseId}/${folder}/${id}.json`, document)
  }

  for (const [bankId, bank] of library.banks) {
    const file = `banks/${bankId}.json`
    checkSubject(file, bank.subject)
    checkReferences(bank, file, 'banks', bank.sources ?? [], files, report)
    checkSkillIds(file, bank)
    bank.items.forEach((item, i) => checkItem(item, file, ['items', i], report))
  }

  for (const [id, wing] of library.wings)
    checkReferences(wing, `wings/${id}.json`, 'wings', wing.sources, files, report)
  for (const [id, journey] of library.journeys)
    checkReferences(journey, `journeys/${id}.json`, 'journeys', journey.sources, files, report)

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

  return { library, problems }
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
      if (step.type !== 'check') return
      courseItem(step.item, file, ['steps', s, 'item'])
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
      if (item.type === 'task') {
        checkGlobe(course, assessment.place, item.materials, file, ['items', i], report)
        checkPowders(item.materials, file, ['items', i], report)
      }
      item.skills.forEach((skill) => assessed.add(skill))
    })
    if (assessment.delivery.mode === 'adaptive' && assessment.delivery.maxItems > assessment.items.length)
      report(file, ['delivery', 'maxItems'], `There are only ${assessment.items.length} items`)
    checkReferences(assessment, file, root, course.sources, files, report)
  }
  course.skills.forEach((skill, i) => {
    if (!taught.has(skill)) report(courseFile, ['skills', i], `No lesson or lab teaches "${skill}"`)
    if (!assessed.has(skill)) report(courseFile, ['skills', i], `No assessment item covers "${skill}"`)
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
    if (variant === undefined || journey !== undefined) return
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
  const { kind, journey } = { ...course.environment, ...place }
  if (kind !== 'geography' && journey === undefined)
    report(file, at, 'Only a geography course and a place with a journey have the globe')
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
      if (entry.given && !['use', 'mark', 'measure', 'inspect'].includes(entry.action))
        report(
          file,
          [...path, 'stages', s, 'steps', i, 'given'],
          'Only use, mark, measure and inspect steps can have it. Ask for the state in a step of its own',
        )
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
      if (first === then) report(file, [...path, ...at, 'before'], 'A step cannot come before itself')
      else if (reversed)
        report(file, [...path, ...at], `The steps put "${rule.before}" before "${rule.step}"`)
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
