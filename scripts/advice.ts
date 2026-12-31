// Compares courses with the parts of docs/content/authoring.md that a program can judge.
import { partOf, type Part } from '../src/engine/parts.ts'
import { difficultyOf } from '../src/engine/scale.ts'
import type { Assessment, GradeBand, Item, Lab, Lesson } from '../src/schema/content.ts'
import type { ContentLibrary, CourseContent } from '../src/schema/validate.ts'
import { readingGrade, sentencesOf } from './reading.ts'

export interface Advice {
  file: string
  message: string
  /** Must be put right before the course is published. The rest is for the author to judge. */
  required: boolean
}

/** The table "Reading level by age band" of the guide. */
const BANDS: Record<GradeBand, { grade: number; sentence: number; newWords: number; minutes: number }> = {
  'k-2': { grade: 1, sentence: 8, newWords: 2, minutes: 5 },
  '3-5': { grade: 3, sentence: 12, newWords: 4, minutes: 10 },
  '6-8': { grade: 6, sentence: 16, newWords: 6, minutes: 15 },
  '9-12': { grade: 8, sentence: 20, newWords: 8, minutes: 20 },
  adult: { grade: 8, sentence: 20, newWords: 8, minutes: 20 },
  'college-career': { grade: 10, sentence: 20, newWords: 10, minutes: 25 },
}
/** Bold is for new words, and for a "not" that must be seen. */
const STRESSED = new Set(['not', 'no', 'never', 'only'])
const WITHOUT_TYPING = new Set(['choice', 'match', 'order', 'hotspot'])
const ITEMS_PER_SKILL = 3
const TRADE_SAFETY_WEIGHT = 0.3
const DISCLAIMER = 'It does not replace hands-on training with a qualified teacher.'

/** Fields a learner reads as sentences. Titles, names and picture descriptions are left out. */
const PROSE = new Set([
  'summary',
  'body',
  'transcript',
  'fallback',
  'problem',
  'work',
  'answer',
  'prompt',
  'explanation',
  'feedback',
  'text',
  'goal',
  'instruction',
  'hint',
  'teaching',
  'does',
])

/** What is still from docs/content/templates/. A course may have a step called "replace-filter". */
export const TEMPLATE_TEXT = /\bREPLACE\b|example\.org|"replace-(tool|object|framework)"/

type Value = { key: string; text: string }

function* stringsIn(value: unknown, key = ''): Generator<Value> {
  if (typeof value === 'string') yield { key, text: value }
  else if (Array.isArray(value)) for (const entry of value) yield* stringsIn(entry, key)
  else if (typeof value === 'object' && value !== null)
    for (const [name, entry] of Object.entries(value)) yield* stringsIn(entry, name)
}

/** An item's `answer` is an id or a number. Only a worked example has one to read. */
const isProse = ({ key, text }: Value) => PROSE.has(key) && (key !== 'answer' || /\s/.test(text))

const boldIn = (text: string) =>
  [...text.matchAll(/\*\*(.+?)\*\*/g)]
    .map(([, term]) => term.toLowerCase())
    .filter((term) => !STRESSED.has(term))

const quote = (words: readonly string[]) =>
  `"${words.slice(0, 8).join(' ')}${words.length > 8 ? '...' : ''}"`

/** The skills of a check that a learner can get all wrong and still pass. */
function skillsToMiss({ items, parts = [], passScore, delivery }: Assessment): string[] {
  const skills = [...new Set(items.flatMap((item) => item.skills))]
  if (delivery.mode !== 'fixed' || skills.length < 2) return []
  const earned = (without: string | undefined, part?: Part) =>
    items
      .filter((item) => !part || partOf(parts, item.skills) === part)
      .filter((item) => !item.skills.includes(without ?? ''))
      .reduce((sum, { points = 1 }) => sum + points, 0)
  const reaches = (skill: string, share: number, part?: Part) =>
    earned(skill, part) >= share * earned(undefined, part) - 1e-9
  return skills.filter(
    (skill) => reaches(skill, passScore) && parts.every((part) => reaches(skill, part.floor, part)),
  )
}

export function adviseOn(id: string, content: CourseContent, library: ContentLibrary): Advice[] {
  const { course, lessons, labs, assessments } = content
  const root = `courses/${id}`
  const advice: Advice[] = []
  const suggest = (file: string, message: string) =>
    advice.push({ file: `${root}/${file}`, message, required: false })
  const require = (file: string, message: string) =>
    advice.push({ file: `${root}/${file}`, message, required: true })

  const band = BANDS[course.gradeBand]
  const isTrade = course.environment.kind === 'trade'
  const graph = new Map([...library.skills.values()].flatMap(({ skills }) => skills).map((s) => [s.id, s]))
  const parts: [string, Lesson | Lab | Assessment][] = [
    ...[...lessons].map(([id, lesson]) => [`lessons/${id}.json`, lesson] as [string, Lesson]),
    ...[...labs].map(([id, lab]) => [`labs/${id}.json`, lab] as [string, Lab]),
    ...[...assessments].map(([id, check]) => [`assessments/${id}.json`, check] as [string, Assessment]),
  ]

  // Words the course teaches, and the names of its tools, do not count as hard reading.
  const taught = new Set(
    parts
      .flatMap(([, part]) => [...stringsIn(part)])
      .flatMap(({ text }) => boldIn(text))
      .concat([...labs.values()].flatMap(({ materials }) => materials.map(({ name }) => name)))
      .flatMap((term) => term.toLowerCase().split(/[^\p{L}]+/u)),
  )

  for (const [file, part] of [['course.json', course], ...parts] as [string, unknown][]) {
    if (TEMPLATE_TEXT.test(JSON.stringify(part))) require(file, 'Template text is left in this file')
    const sentences = [...stringsIn(part)].filter(isProse).flatMap(({ text }) => sentencesOf(text))
    // Short options such as "4 inches" would make a hard question look easy.
    const whole = sentences.filter((words) => words.length > 3)
    const grade = readingGrade(
      whole.map((words) => words.filter((word) => !taught.has(word.toLowerCase()))),
    )
    if (grade !== undefined && grade > band.grade + 0.5)
      suggest(
        file,
        `Reads at about grade ${grade.toFixed(1)}. The aim for ${course.gradeBand} is ${band.grade}`,
      )
    // "Usually under" leaves room for a longer sentence now and then.
    const long = sentences.filter((words) => words.length > band.sentence * 1.5)
    if (long.length)
      suggest(
        file,
        `${count(long.length, 'sentence')} far over ${band.sentence} words, such as ${quote(long[0])}`,
      )
  }

  for (const [id, lesson] of lessons) adviseOnLesson(`lessons/${id}.json`, lesson)
  for (const [id, lab] of labs) adviseOnLab(`labs/${id}.json`, lab)
  for (const [id, check] of assessments) {
    for (const item of check.items) adviseOnItem(`assessments/${id}.json`, item)
    const missed = skillsToMiss(check)
    if (missed.length > 0)
      suggest(
        `assessments/${id}.json`,
        `A learner can pass with no right answer about ${missed.join(', ')}. Give each skill a floor (docs/adaptive/parts.md)`,
      )
  }
  adviseOnCourse()
  return advice

  function adviseOnLesson(file: string, { steps, minutes, modalities }: Lesson) {
    if (minutes > band.minutes)
      suggest(file, `Takes ${minutes} minutes. The aim for ${course.gradeBand} is at most ${band.minutes}`)
    const terms = new Set([...stringsIn(steps)].flatMap(({ text }) => boldIn(text)))
    if (terms.size > band.newWords)
      suggest(file, `Has ${terms.size} words in bold. The aim is at most ${band.newWords} new words`)
    if (modalities.length < 2) suggest(file, 'Teach it in at least two forms, such as read and interact')
    const example = steps.findIndex(({ type }) => type === 'example')
    if (example < 0) suggest(file, 'Has no worked example')
    const tries = ({ type }: Lesson['steps'][number]) => type === 'check' || type === 'widget'
    if (!steps.some(tries)) suggest(file, 'Has nothing for the learner to try')
    else if (example >= 0 && !steps.slice(example).some(tries))
      suggest(file, 'Has nothing to try after the worked example')
    if (![...stringsIn(steps)].some(({ key }) => key === 'sources' || key === 'source'))
      suggest(file, 'No step names a source. Every step that states a fact needs one')
    if (!JSON.stringify(steps).includes('?')) suggest(file, 'Asks no question')
    for (const step of steps) if (step.type === 'check') adviseOnItem(file, step.item)
  }

  function adviseOnLab(file: string, { rubric, sources, ...procedure }: Lab) {
    adviseOnProcedure(file, procedure, sources)
    if (!sources && !procedure.hazards.some(({ sources }) => sources)) suggest(file, 'Names no source')
    if (rubric.weights.time > 0)
      require(file, 'The rubric weight for time must be 0, so hurrying never pays')
    if (isTrade && rubric.weights.safety < TRADE_SAFETY_WEIGHT)
      require(file, `The rubric weight for safety must be at least ${TRADE_SAFETY_WEIGHT} in a trade lab`)
  }

  /** A lab, or a practical task in an assessment. `cited` backs the hazards that name no source of their own. */
  function adviseOnProcedure(
    file: string,
    { hazards, stages }: Pick<Lab, 'hazards' | 'stages'>,
    cited: readonly string[] | undefined,
  ) {
    for (const { id, sources } of hazards)
      if (!sources && !cited)
        require(file, `Hazard "${id}" names no source, and neither does what it is in`)
    for (const { id, check, feedback } of stages.flatMap(({ steps }) => steps))
      if (check.type !== 'done' && !feedback)
        suggest(file, `Step "${id}" has no feedback for a wrong result`)
  }

  function adviseOnItem(file: string, item: Item) {
    if (course.gradeBand === 'k-2' && !WITHOUT_TYPING.has(item.type))
      suggest(file, `Item "${item.id}" is a ${item.type}. For K-2 use ${[...WITHOUT_TYPING].join(', ')}`)
    if (item.type === 'choice' || item.type === 'multi') {
      const right = item.type === 'choice' ? [item.answer] : item.answers
      const silent = item.options.filter(({ id, feedback }) => !right.includes(id) && !feedback)
      if (silent.length)
        require(file, `Item "${item.id}" has no feedback for wrong option ${silent.map(({ id }) => id).join(', ')}`)
      if (item.options.some(({ text }) => /\b(all|none) of (the above|these)\b/i.test(text)))
        suggest(file, `Item "${item.id}" uses "all of the above" or "none of the above"`)
    }
    if (item.type === 'task') adviseOnProcedure(file, item, item.sources)
    const praise = [...stringsIn(item)].find(({ key, text }) => key === 'feedback' && text.includes('!'))
    if (praise) suggest(file, `Item "${item.id}" has an exclamation mark in its feedback`)
  }

  function adviseOnCourse() {
    const file = 'course.json'
    if (course.model === undefined)
      require(file, 'Name the study model of the main subject. If there is nothing to open, write "none" and a modelReason')
    else if (course.model !== 'none') {
      const shows = (part: unknown) => JSON.stringify(part).includes(`"model":"${course.model}"`)
      if (![...lessons.values()].some(shows)) suggest(file, 'No lesson shows the study model')
      if (![...labs.values()].some(shows)) suggest(file, 'No lab uses the study model')
      if (![...assessments.values()].some(shows))
        suggest(file, 'No task of an assessment uses the study model')
    }
    const cited = new Set(
      parts
        .flatMap(([, part]) => [...stringsIn(part)])
        .flatMap(({ key, text }) => (key === 'sources' || key === 'source' ? [text] : [])),
    )
    for (const { id } of course.sources)
      if (!cited.has(id)) suggest(file, `Nothing in the course uses the source "${id}"`)

    const codes = (list: readonly { framework: string; code: string }[]) =>
      list.map(({ framework, code }) => `${framework} ${code}`)
    const ofSkills = new Set(course.skills.flatMap((id) => codes(graph.get(id)?.standards ?? [])))
    const listed = new Set(codes(course.standards))
    const missing = [...ofSkills].filter((code) => !listed.has(code))
    if (missing.length)
      suggest(file, `Its skills also meet ${missing.join(', ')}. Add what the course covers`)
    // Skills name only shared standards, so our own targets and the codes of one state never stand there.
    const other = [...listed].filter((code) => !ofSkills.has(code) && !/^(target |state\.)/.test(code))
    // Skills of our own, such as most trade skills, name no standard to compare with.
    if (ofSkills.size && other.length) suggest(file, `No skill of the course meets ${other.join(', ')}`)

    const items = [...assessments.values()].flatMap(({ items }) => items)
    if (
      isTrade &&
      ['9-12', 'adult', 'college-career'].includes(course.gradeBand) &&
      !items.some(({ type }) => type === 'task')
    )
      suggest(file, 'A trade course for grade 9 and up assesses at least one practical task')
    for (const skill of course.skills) {
      const own = items.filter(({ skills }) => skills.includes(skill)).map(({ difficulty }) => difficulty)
      if (own.length < ITEMS_PER_SKILL)
        require(file, `${count(own.length, 'assessment item')} for ${skill}. Write at least ${ITEMS_PER_SKILL}`)
      // Easier and harder are half a logit either side of the grade.
      else if (Math.max(...own) - Math.min(...own) < 0.9)
        suggest(file, `The items for ${skill} are all about as hard. Add an easier and a harder one`)
      adviseOnDifficulty(skill, own)
    }
    const opening = course.units
      .flatMap(({ activities }) => activities)
      .find(({ type }) => type === 'lesson')
    const lesson = opening && lessons.get(opening.id)
    if (isTrade && !(lesson && JSON.stringify(lesson).includes(DISCLAIMER)))
      require(lesson
        ? `lessons/${opening.id}.json`
        : file, `The first lesson of a trade course says "${DISCLAIMER}"`)
  }

  function adviseOnDifficulty(skill: string, difficulties: readonly number[]) {
    const known = graph.get(skill)
    if (!known) return
    const usual = difficultyOf(known.grade, known.challenge)
    const far = difficulties.filter((value) => Math.abs(value - usual) > 1)
    if (far.length)
      suggest(
        'course.json',
        `Items for ${skill} have difficulty ${far.join(', ')}. The skill itself is ${usual}`,
      )
  }
}

const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`
