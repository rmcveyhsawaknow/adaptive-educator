// Puts the content folder into the app. A build gets published courses only. The development server also
// shows drafts, so authors can see their work.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import type { Plugin } from 'vite'
import { gradeBandSchema, type Pathway } from '../src/schema/content.ts'
import type {
  ContentIndex,
  CourseCard,
  FieldList,
  LabCards,
  LabPathCard,
  StateCoverage,
  StateList,
} from '../src/schema/content-index.ts'
import type { Coverage } from '../src/schema/coverage.ts'
import { needRecords } from '../src/schema/fields.ts'
import type { StateFacts } from '../src/schema/states.ts'
import { STATES, type StateCode } from '../src/schema/state-names.ts'
import { buildAlignment, buildLeft } from './alignment.ts'
import { validateContent, type ContentLibrary } from '../src/schema/validate.ts'

/** Every file under the folder by its path with forward slashes. Only JSON files carry their text. */
export function readContentFolder(root: string): Map<string, string> {
  const files = new Map<string, string>()
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    files.set(
      relative(root, path).split(sep).join('/'),
      entry.name.endsWith('.json') ? readFileSync(path, 'utf8') : '',
    )
  }
  return files
}

/** Another text after any file under the folder was added, saved or removed. */
function printOf(root: string): string {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const path = join(entry.parentPath, entry.name)
      const { mtimeMs, size } = statSync(path)
      return `${path} ${mtimeMs} ${size}`
    })
    .join('\n')
}

/** Each skill once, the main one first: the skill that most items name first. */
function skillsOf(items: readonly { skills: readonly string[] }[]): string[] {
  const leads = new Map(items.flatMap(({ skills }) => skills).map((skill) => [skill, 0]))
  for (const { skills } of items) leads.set(skills[0], leads.get(skills[0])! + 1)
  return [...leads].sort(([, a], [, b]) => b - a).map(([skill]) => skill)
}

/**
 * What the page about the states needs, in one file, so that its request does not tell which state was chosen. The
 * shared standards go by their names, and pages that only back up a fact stay in the repository.
 */
export function buildStates(library: ContentLibrary, sources = '{"sources":[]}'): StateList {
  const { sources: list } = JSON.parse(sources) as { sources: { id: string; title: string }[] }
  const titles = new Map(list.map(({ id, title }) => [id, title]))
  return Object.fromEntries(
    [...library.states].map(([code, { $schema: _, ...facts }]) => {
      const coverage = library.coverage.get(code)
      const shown = JSON.parse(JSON.stringify(facts), (key, value: unknown) =>
        key === 'moreSources'
          ? undefined
          : key === 'basedOn'
            ? (value as string[]).map((id) => titles.get(id) ?? id)
            : value,
      ) as StateFacts
      return [code, { ...shown, ...(coverage && { coverage: countCoverage(library, coverage) }) }]
    }),
  )
}

/** Puts fields, industries and need in one file. A source is named by the file it is written in and its id. */
export function buildFields({ fields, industries, need }: ContentLibrary): FieldList {
  const files = [...need.values()]
  const cited = <T extends { sources: string[] }>(entries: T[] = [], file: string) =>
    entries.map((entry) => ({ ...entry, sources: entry.sources.map((id) => `${file}/${id}`) }))
  return {
    fields: [...fields.values()].map(({ $schema: _, courses: _c, pathways: _p, ...field }) => field),
    industries: [...industries.values()].map(({ $schema: _, ...industry }) => industry),
    need: files.flatMap((file) => cited(needRecords(file), file.id)),
    drivers: files.flatMap((file) => cited(file.drivers, file.id)),
    sources: Object.fromEntries(
      files.flatMap((file) => file.sources.map((source) => [`${file.id}/${source.id}`, source])),
    ),
  }
}

/** The fields that list a course or a pathway, for its card. */
const fieldsOf = ({ fields }: ContentLibrary, kind: 'courses' | 'pathways', id: string) => {
  const list = [...fields.values()].filter((field) => field[kind]?.includes(id)).map((field) => field.id)
  return list.length > 0 && { fields: list }
}

const countCoverage = (
  { courses }: ContentLibrary,
  { compared, unproven, subjects }: Coverage,
): StateCoverage => ({
  compared,
  ...(unproven && { unproven }),
  subjects: Object.fromEntries(
    Object.entries(subjects).map(([subject, entries]) => [
      subject,
      entries.map(({ covered, helper, part, courses: ids = [], ...entry }) => ({
        ...entry,
        covered: covered.length,
        ...(helper && { helper: helper.length }),
        part: part.length,
        courses: ids.map((id) => ({ id, title: courses.get(id)!.course.title })),
      })),
    ]),
  ),
})

/** Pictures of labs, made by scripts/lab-pictures.ts. They lie outside content/, because no person writes them. */
export const LAB_PICTURES = join(import.meta.dirname, '../public/lab-pictures')

/** What the Labs page says about each lab. It is a file of its own, so that other pages do not wait for it. */
export const buildLabs = (library: ContentLibrary, drafts: boolean, pictures = LAB_PICTURES): LabCards =>
  Object.fromEntries(
    [...library.courses.values()]
      .filter(({ course }) => drafts || course.status === 'published')
      .flatMap(({ course, labs }) =>
        [...labs.values()].map(({ id, summary }) => [
          `${course.id}.${id}`,
          { summary, ...(existsSync(join(pictures, course.id, `${id}.webp`)) && { picture: true }) },
        ]),
      ),
  )

export function buildIndex(library: ContentLibrary, drafts: boolean): ContentIndex {
  const courses = [...library.courses.values()]
    .filter(({ course }) => drafts || course.status === 'published')
    .map(({ course, lessons, labs, assessments, examples }): CourseCard => {
      const { id, status, subject, title, summary, gradeBand, environment, skills, interests, minutes } =
        course
      const parts = { lesson: lessons, lab: labs, assessment: assessments }
      const activities = course.units.flatMap((unit) =>
        unit.activities.map((activity) => {
          const part = parts[activity.type].get(activity.id)!
          const { title, minutes } = part
          // An assessment teaches nothing of its own, so it counts for what its items ask.
          const skills = 'items' in part ? skillsOf(part.items) : part.skills
          const passScore =
            'rubric' in part ? part.rubric.passScore : 'passScore' in part ? part.passScore : undefined
          const last = 'steps' in part ? part.steps.at(-1) : undefined
          return {
            type: activity.type,
            id: activity.id,
            title,
            minutes,
            skills,
            ...(passScore !== undefined && { passScore }),
            ...(last?.type === 'helper' && {
              helper: true as const,
              ...(last.optional && { optional: true as const }),
            }),
          }
        }),
      )
      return {
        id,
        status,
        subject,
        title,
        summary,
        gradeBand,
        environment,
        ...fieldsOf(library, 'courses', id),
        skills,
        ...(interests && { interests }),
        minutes,
        activities,
        ...(course.people && { people: course.people }),
        ...(examples.size > 0 && {
          examples: [...examples.values()].map(({ id, title, industry }) => ({ id, title, industry })),
        }),
      }
    })
  const wings = new Set<string>()
  const journeys = new Set<string>()
  for (const { id } of courses) {
    const { course, lessons, labs, assessments } = library.courses.get(id)!
    const parts = [...lessons.values(), ...labs.values(), ...assessments.values()]
    for (const place of [course.environment, ...parts.map((part) => part.place)]) {
      if (place?.variant && course.environment.kind === 'history') wings.add(place.variant)
      if (place?.journey) journeys.add(place.journey)
    }
  }
  const models = new Set<string>()
  for (const { id } of courses) {
    const { lessons, labs, assessments } = library.courses.get(id)!
    const steps = [...lessons.values()].flatMap((lesson) => lesson.steps)
    for (const step of steps) if (step.type === 'scene' && step.model) models.add(step.model)
    const items = [
      ...[...assessments.values()].flatMap((assessment) => assessment.items),
      ...steps.flatMap((step) => (step.type === 'check' ? [step.item] : [])),
    ]
    for (const procedure of [...labs.values(), ...items])
      if ('materials' in procedure)
        for (const { model } of procedure.materials) if (model) models.add(model)
  }
  return {
    subjects: [...library.subjects.values()],
    placements: placementsOf(library),
    skills: [...library.skills.keys()],
    wings: [...wings].sort(),
    journeys: [...journeys].sort(),
    models: [...models].sort(),
    courses,
    pathways: [...library.pathways.values()].map(
      ({ id, title, summary, family, aptitudes, interests, stages, project }) => ({
        id,
        title,
        summary,
        family,
        ...fieldsOf(library, 'pathways', id),
        aptitudes,
        interests,
        skills: stages.flatMap(({ skills }) => skills),
        ...(project &&
          canDo(project, courses) && {
            project: {
              title: project.title,
              parts: project.parts.map(({ course, lab }) => `${course}.${lab}`),
            },
          }),
      }),
    ),
    labPaths: labPathsOf(library, courses),
  }
}

/** A lab of a draft is left out, and so is a lab path that has no lab left on one of its routes. */
const labPathsOf = ({ labPaths }: ContentLibrary, courses: readonly CourseCard[]): LabPathCard[] =>
  [...labPaths.values()].flatMap(({ id, title, summary, routes }) => {
    const open = ({ pathway, labs }: (typeof routes)['trade']) => ({
      pathway,
      labs: labs
        .filter(({ course }) => courses.some(({ id }) => id === course))
        .map(({ course, lab }) => `${course}.${lab}`),
    })
    const { trade, technical, advanced } = routes
    const card = {
      id,
      title,
      summary,
      routes: { trade: open(trade), technical: open(technical), advanced: open(advanced) },
    }
    return Object.values(card.routes).every(({ labs }) => labs.length) ? [card] : []
  })

const SOURCES = 'standards/sources.json'
const BANDS = Object.values(gradeBandSchema.enum)

/** A bank is part of a placement check when its name starts with "placement-" (docs/content/authoring.md). */
const placementsOf = ({ subjects, banks }: ContentLibrary): ContentIndex['placements'] =>
  [...subjects.keys()].flatMap((subject) => {
    const own = [...banks.values()]
      .filter((bank) => bank.subject === subject && bank.id.startsWith('placement-'))
      .sort((a, b) => BANDS.indexOf(a.gradeBand) - BANDS.indexOf(b.gradeBand))
    return own.length ? [{ subject, banks: own.map(({ id }) => id) }] : []
  })

/** Whether the app needs this file at run time. */
export function isShipped(file: string, index: ContentIndex, library: ContentLibrary): boolean {
  const [top, course] = file.split('/')
  if (top === 'courses') return index.courses.some(({ id }) => id === course)
  // Wings share one folder of pictures, so each picture goes with the wing that shows it.
  if (top === 'wings')
    return index.wings.some(
      (id) =>
        file === `wings/${id}.json` ||
        library.wings
          .get(id)
          ?.rooms.some(({ exhibits }) =>
            exhibits.some(({ image }) => image && file === `wings/${image.src}`),
          ),
    )
  if (top === 'journeys')
    return index.journeys.some(
      (id) =>
        file === `journeys/${id}.json` ||
        library.journeys
          .get(id)
          ?.locations.some(({ image, site }) =>
            [image, ...(site?.points ?? []).map((point) => point.image)].some(
              (picture) => picture && file === `journeys/${picture.src}`,
            ),
          ),
    )
  if (top === 'models')
    return index.models.some((id) => file === `models/${id}.json` || file.startsWith(`models/media/${id}/`))
  return top === 'subjects' || top === 'skills' || top === 'banks' || top === 'pathways'
}

/** Whether every part of a project is in the app. */
const canDo = ({ parts }: NonNullable<Pathway['project']>, courses: readonly { id: string }[]) =>
  parts.every(({ course }) => courses.some(({ id }) => id === course))

/** A pathway without the link from its taster, or without its project, when those courses are not in the app. */
export function shippedPathway(pathway: Pathway, index: ContentIndex): Pathway {
  const { course, activity, ...taster } = pathway.taster
  const open = course !== undefined && index.courses.some(({ id }) => id === course)
  const { project, ...rest } = pathway
  return {
    ...rest,
    taster: open ? { ...taster, course, activity } : taster,
    ...(project && canDo(project, index.courses) && { project }),
  }
}

/** The counts behind the report on state standards, which scripts/build-state-report.ts keeps beside its pages. */
const REPORT = join(import.meta.dirname, '../docs/quality/state-alignment/report.json')
const readAlignment = () => buildAlignment(JSON.parse(readFileSync(REPORT, 'utf8')))
/** What each state still needs, out of the ledger that `npm run standards:gaps` keeps. */
const LEDGER = join(import.meta.dirname, '../docs/quality/state-alignment/gaps')
const readLeft = () =>
  buildLeft(
    (Object.keys(STATES) as StateCode[]).map((state) =>
      JSON.parse(readFileSync(join(LEDGER, `${state}.json`), 'utf8')),
    ),
  )

/** Files that are not in the folder but made from it, by address. */
const MADE: Record<string, (library: ContentLibrary, files: Map<string, string>) => object> = {
  '/content/index.json': (library) => buildIndex(library, true),
  '/content/states.json': (library, files) => buildStates(library, files.get(SOURCES)),
  '/content/alignment.json': readAlignment,
  '/content/standards-left.json': readLeft,
  '/content/fields.json': buildFields,
  '/content/labs.json': (library) => buildLabs(library, true),
}

/** `drafts` puts unpublished courses into a build too, for a private look at them or a test. */
export function contentFiles(root = 'content', drafts = !!process.env.DRAFTS): Plugin {
  const load = () => {
    const files = readContentFolder(root)
    const { library, problems } = validateContent(files)
    if (problems.length > 0) {
      const [{ file, path, message }] = problems
      throw new Error(
        `${root}/${file} ${path}: ${message}\nRun npm run content:check to see all ${problems.length}.`,
      )
    }
    return { files, library }
  }
  return {
    name: 'content-files',
    generateBundle() {
      const { files, library } = load()
      const index = buildIndex(library, drafts)
      this.emitFile({ type: 'asset', fileName: 'content/index.json', source: JSON.stringify(index) })
      const states = JSON.stringify(buildStates(library, files.get(SOURCES)))
      this.emitFile({ type: 'asset', fileName: 'content/states.json', source: states })
      const alignment = JSON.stringify(readAlignment())
      this.emitFile({ type: 'asset', fileName: 'content/alignment.json', source: alignment })
      const left = JSON.stringify(readLeft())
      this.emitFile({ type: 'asset', fileName: 'content/standards-left.json', source: left })
      const fields = JSON.stringify(buildFields(library))
      this.emitFile({ type: 'asset', fileName: 'content/fields.json', source: fields })
      const labs = JSON.stringify(buildLabs(library, drafts))
      this.emitFile({ type: 'asset', fileName: 'content/labs.json', source: labs })
      for (const [file, text] of files) {
        if (!isShipped(file, index, library)) continue
        const pathway = library.pathways.get(/^pathways\/(.+)\.json$/.exec(file)?.[1] ?? '')
        const source = pathway
          ? JSON.stringify(shippedPathway(pathway, index))
          : text
            ? JSON.stringify(JSON.parse(text))
            : readFileSync(join(root, file))
        this.emitFile({ type: 'asset', fileName: `content/${file}`, source })
      }
    },
    // The development server already serves the folder itself, so only the files made here are missing.
    configureServer(server) {
      // Reading and checking all courses takes a second and holds up every other request, so it is done once for each
      // change. Looking for changed files takes a twentieth of that. The watcher would miss what is saved while the
      // server starts.
      let kept: { print: string; from: ReturnType<typeof load>; made: Map<string, string> } | undefined
      const answer = (file: string) => {
        const print = printOf(root)
        if (kept?.print !== print) kept = { print, from: load(), made: new Map() }
        const { from, made } = kept
        if (!made.has(file)) made.set(file, JSON.stringify(MADE[file]!(from.library, from.files)))
        return made.get(file)!
      }
      // Saved content shows up in the open page at once, which keeps its place in the address.
      const reload = (file: string) => {
        if (!relative(resolve(root), file).startsWith('..')) server.ws.send({ type: 'full-reload' })
      }
      // The first page does not have to wait for it either. A fault in the content is told when a page asks.
      server.httpServer?.once('listening', () => {
        try {
          for (const file of Object.keys(MADE)) answer(file)
        } catch {
          // Nothing was kept, so the page reads it again.
        }
      })
      server.watcher.on('change', reload).on('add', reload).on('unlink', reload)
      server.middlewares.use((request, response, next) => {
        const file = request.url?.split('?')[0] ?? ''
        if (!Object.hasOwn(MADE, file)) return next()
        try {
          const text = answer(file)
          response.setHeader('content-type', 'application/json')
          response.end(text)
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
