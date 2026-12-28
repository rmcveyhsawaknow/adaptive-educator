// Makes the files of a new course from docs/content/templates/ and the skill graph.
import { bandOf } from '../src/engine/skill-graph.ts'
import { difficultyOf } from '../src/engine/scale.ts'
import type { CourseKind } from '../src/engine/environment.ts'
import type {
  Assessment,
  Course,
  GradeBand,
  Item,
  Lab,
  Lesson,
  SkillFile,
  StudyModel,
} from '../src/schema/content.ts'
import type { ContentLibrary } from '../src/schema/validate.ts'

export interface NewCourse {
  id: string
  /** Skills it teaches, in order. Their subject, grade, standards and prerequisites fill in the rest. */
  skills: readonly string[]
  gradeBand?: GradeBand
  kind?: CourseKind
  /** The museum wing of a history course. */
  wing?: string
  /** The study model of its main subject. Without one, the author has to write why there is none. */
  model?: string
  /** For the date the source was read, as in 2026-12-27. */
  today: string
}

/** How a course in this subject usually looks. Social studies has a museum only when a wing is named. */
const KINDS: Record<string, CourseKind> = { practical: 'trade', science: 'science', geography: 'geography' }

/** Many trade skills meet no school standard of their own, so the author picks one the course supports. */
const CHOOSE_STANDARD = { framework: 'replace-framework', code: 'REPLACE: code of a standard' }

const MINUTES: Record<GradeBand, number> = {
  'k-2': 5,
  '3-5': 10,
  '6-8': 12,
  '9-12': 15,
  adult: 15,
  'college-career': 20,
}

/** Every file by its path in the course folder. `templates` is that folder's content, by path. */
export function newCourse(
  { id, skills, gradeBand, kind, wing, model, today }: NewCourse,
  library: ContentLibrary,
  templates: ReadonlyMap<string, string>,
): Map<string, string> {
  const graph = new Map([...library.skills.values()].flatMap((file) => file.skills).map((s) => [s.id, s]))
  const known = skills.map((skill) => {
    const found = graph.get(skill)
    if (!found) throw new Error(`There is no skill "${skill}" in content/skills/`)
    return found
  })
  if (known.length === 0) throw new Error('Name at least one skill')
  if (library.courses.has(id)) throw new Error(`content/courses/${id}/ is already there`)
  if (wing !== undefined && !library.wings.has(wing))
    throw new Error(`There is no content/wings/${wing}.json`)
  const shown = model === undefined ? undefined : library.models.get(model)
  if (model !== undefined && !shown)
    throw new Error(
      `There is no content/models/${model}.json. There is ${[...library.models.keys()].join(', ')}.`,
    )
  const [subject] = skills[0].split('.')
  const place = kind ?? (wing === undefined ? (KINDS[subject] ?? 'book') : 'history')
  if (place === 'history' && wing === undefined) throw new Error('A history course needs --wing')

  const read = <T>(path: string) => JSON.parse(templates.get(path)!) as T
  const course = read<Course>('course.json')
  const lesson = read<Lesson>('lessons/first-lesson.json')
  const lab = read<Lab>('labs/first-lab.json')
  const assessment = read<Assessment>('assessments/unit-check.json')

  const band = gradeBand ?? bandOf(Math.max(...known.map(({ grade }) => grade)))
  const minutes = MINUTES[band]
  // Young learners do not type answers.
  const choice = assessment.items.find(({ type }) => type === 'choice')!
  const items = assessment.items.map((item) =>
    band === 'k-2' && item.type === 'numeric'
      ? { ...choice, id: item.id, difficulty: item.difficulty }
      : item,
  )
  const own = <T extends Item>(item: T, index: number, id: string): T => ({
    ...item,
    id,
    skills: [skills[index]],
    // The templates have grade 3 items. This keeps how much easier or harder each one is.
    difficulty: round(levelOf(known[index]) + item.difficulty - difficultyOf(3)),
  })
  const names = skills.map((skill, i) => {
    const name = skill.split('.').at(-1)!
    return skills.findIndex((other) => other.split('.').at(-1) === name) === i ? name : `${name}-${i + 1}`
  })
  const files = new Map<string, unknown>()
  names.forEach((name, i) =>
    files.set(`lessons/${name}.json`, {
      ...lesson,
      id: name,
      skills: [skills[i]],
      minutes,
      steps: lesson.steps.flatMap((step) => [
        step.type === 'check' ? { ...step, item: own(step.item, i, `${name}-try`) } : step,
        ...(shown && i === 0 && step.id === 'teach' ? [sceneOf(shown)] : []),
      ]),
    } satisfies Lesson),
  )
  files.set('labs/first-lab.json', {
    ...lab,
    ...(shown && withModel(lab, shown)),
    skills: [...skills],
    minutes,
    difficulty: Math.max(...known.map(levelOf)),
    rubric: { ...lab.rubric, targetMinutes: minutes },
  } satisfies Lab)
  files.set('assessments/unit-check.json', {
    ...assessment,
    minutes,
    items: names.flatMap((name, i) => items.map((item) => own(item, i, item.id.replace('check', name)))),
  } satisfies Assessment)

  const standards = known
    .flatMap(({ standards }) => standards)
    .filter(
      ({ framework, code }, i, all) =>
        all.findIndex((other) => other.framework === framework && other.code === code) === i,
    )
  files.set('course.json', {
    ...course,
    id,
    subject,
    gradeBand: band,
    environment: { kind: place, ...(place === 'history' && { variant: wing }) },
    skills: [...skills],
    prerequisites: [...new Set(known.flatMap(({ prerequisites }) => prerequisites))].filter(
      (skill) => !skills.includes(skill),
    ),
    standards: standards.length > 0 ? standards : [CHOOSE_STANDARD],
    minutes: minutes * (names.length + 2),
    ...(shown ? { model: shown.id } : { model: 'none', modelReason: NO_MODEL_YET }),
    sources: course.sources.map((source) => ({ ...source, accessed: today })),
    units: course.units.map((unit) => ({
      ...unit,
      activities: [
        ...names.map((id) => ({ type: 'lesson' as const, id })),
        { type: 'lab' as const, id: 'first-lab' },
        { type: 'assessment' as const, id: 'unit-check' },
      ],
    })),
  } satisfies Course)
  return new Map([...files].map(([path, file]) => [path, JSON.stringify(file)]))
}

/** Stops the course from passing its checks until the author has decided (docs/content/authoring.md). */
const NO_MODEL_YET =
  'REPLACE: why nothing in this course can be opened and looked into. If something can, give it a study model.'

/** Shows the model cut open in the first lesson. */
const sceneOf = ({ id }: StudyModel): Lesson['steps'][number] => ({
  id: 'look-inside',
  type: 'scene',
  title: 'REPLACE: what the learner sees',
  cue: 'focus',
  target: id,
  model: id,
  view: 'cutaway',
  body: 'REPLACE: what is inside and what it does. It has to make sense without the picture.',
  sources: ['main-source'],
})

/** Puts the model into the lab, with the two steps that most labs start with. */
function withModel(
  { materials, stages }: Lab,
  { id, name, parts }: StudyModel,
): Pick<Lab, 'materials' | 'stages'> {
  const inside = parts.find(({ layer }) => layer === 'inside')!
  return {
    materials: [...materials, { id: 'model', name, equipment: 'study-model', model: id }],
    stages: [
      ...stages,
      {
        id: 'look-inside',
        title: 'REPLACE: look inside',
        ordered: true,
        steps: [
          {
            id: 'cut-open',
            instruction: 'REPLACE: ask for the view that shows the inside.',
            action: 'set',
            target: 'model',
            check: { type: 'equals', property: 'view', value: 'cutaway' },
            feedback: 'REPLACE: where to change the view.',
          },
          {
            id: 'find-part',
            instruction: `REPLACE: describe the ${inside.name} by its job, without its name, so that only one part fits.`,
            action: 'inspect',
            target: `model-${inside.id}`,
            find: true,
            check: { type: 'done' },
            hint: 'REPLACE: where to look.',
            feedback: 'REPLACE: what tells this part from the others.',
          },
        ],
      },
    ],
  }
}

const levelOf = ({ grade, challenge }: SkillFile['skills'][number]) => difficultyOf(grade, challenge)
const round = (value: number) => Math.round(value * 100) / 100
