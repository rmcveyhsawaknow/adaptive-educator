// Links the shared standards that courses name to the standards of each state, from the open knowledge graph of
// Learning Commons (CC BY 4.0). Run it by hand after a new version of the graph:
//   node scripts/build-crosswalk.ts <folder with nodes.jsonl and relationships.jsonl>
// docs/quality/state-alignment.md explains the levels. The text of standards is only compared here, never stored.
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { format } from 'prettier'
import { STATES, type StateCode } from '../src/schema/state-names.ts'

const ROOT = join(import.meta.dirname, '..')
const OUT = join(ROOT, 'docs/quality/state-alignment/crosswalk')

/** The subjects of the graph, and the shared set that our courses name in each. */
export const SUBJECTS = {
  math: { graph: 'Mathematics', shared: 'ccss-math' },
  ela: { graph: 'English Language Arts', shared: 'ccss-ela' },
  science: { graph: 'Science', shared: 'ngss' },
  'social-studies': { graph: 'Social Studies', shared: 'c3' },
} as const
/**
 * Subjects that the graph has no lists for. Their standards were read from each state's own document
 * (docs/quality/state-alignment.md), so this script keeps them as they are.
 */
export const READ_SUBJECTS = ['computing', 'personal-finance'] as const
type Subject = keyof typeof SUBJECTS | (typeof READ_SUBJECTS)[number]

export interface Standard {
  code: string
  /** Kindergarten is 0. */
  grades: number[]
  text: string
}
/** How much two standards have in common, counted by Learning Commons in small skills. From 0 to 1. */
export interface Overlap {
  skills: number
  /** Of the shared standard. One skill alone is weak evidence that two standards are the same. */
  count: number
}
export type Level = 'same' | 'part'

/** Two texts at least this alike count as the same wording. */
const SAME_WORDS = 0.9
const PART_WORDS = 0.6
/** Less overlap than this says too little either way. */
const PART_SKILLS = 0.2

/** Below this, equal skills are not enough: a state may ask for more than the list of skills shows. */
const SAME_SKILLS_WORDS = 0.2
/** A state text longer than the shared one by more words than this asks for something extra. */
const EXTRA_WORDS = 2

const NUMBERS = ['zero', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth']
/** Leaves out examples, notes and lead-ins that say nothing about what a learner has to do. */
const clean = (text: string) =>
  text
    .toLowerCase()
    .replace(/\bindividually and with others, students(…|\.\.\.)?/g, ' ')
    .replace(/\bsubject_area.*/s, ' ')
    .replace(/\bstudents who demonstrate understanding can:?/g, ' ')
    .replace(/\bthe proficient student .*/s, ' ')
    .replace(/\((sep|p):[^)]*\)/g, ' ')
    .replace(/(?<=\. )\**(emphasize|clarification statement)\b.*/s, ' ')
    .replace(/<[^>]+>|\\[a-z]+/g, ' ')
    .replace(/\(?\be\.g\.[^)]*\)?|\bfor example\b.*/g, ' ')
    // Two misprints in the shared texts of the graph.
    .replace(/\bsituationand\b/g, 'situation and')
    .replace(/\bconsonent/g, 'consonant')
    .replace(/\b([a-z]+) grade\b/g, (all, word) =>
      NUMBERS.includes(word) ? `grade ${NUMBERS.indexOf(word)}` : all,
    )
const wordsOf = (text: string) => clean(text).match(/[a-z]+|\d+/g) ?? []
const pairsOf = (words: string[]) => new Set(words.map((word, i) => `${word} ${words[i + 1] ?? ''}`))
const numbersOf = (words: string[]) => words.filter((word) => /\d/.test(word)).join()

interface Wording {
  pairs: Set<string>
  numbers: string
  length: number
}
interface Prepared extends Standard {
  /** The whole text, and the text without a lead-in in italics such as "*Compare two shapes, such as by* …". */
  wordings: Wording[]
}
export const prepare = (standard: Standard): Prepared => {
  const texts = new Set([standard.text, standard.text.replace(/^\s*\*[^*]+\*(?=\s*\S)/, '')])
  const wordings = [...texts].map((text) => {
    const words = wordsOf(text)
    return { pairs: pairsOf(words), numbers: numbersOf(words), length: words.length }
  })
  return { ...standard, wordings }
}

/** How alike two texts are, from 0 to 1, by the pairs of words they share. */
function likeness(a: Wording, b: Wording): number {
  if (a.pairs.size === 0 || b.pairs.size === 0) return 0
  let common = 0
  for (const pair of a.pairs) if (b.pairs.has(pair)) common++
  return (2 * common) / (a.pairs.size + b.pairs.size)
}

/** The level of one pair, or undefined when nothing speaks for a link. */
export function levelOf(shared: Prepared, state: Prepared, overlap?: Overlap): Level | undefined {
  const near = state.grades.some((grade) => shared.grades.some((other) => Math.abs(grade - other) <= 1))
  if (!near) return undefined
  const compared = shared.wordings.flatMap((a) =>
    state.wordings.map((b) => ({
      words: likeness(a, b),
      extra: b.length - a.length > EXTRA_WORDS || a.numbers !== b.numbers,
    })),
  )
  const words = Math.max(...compared.map((pair) => pair.words))
  const sameGrade = state.grades.some((grade) => shared.grades.includes(grade))
  const sameWords = compared.some((pair) => pair.words >= SAME_WORDS && !pair.extra)
  const sameSkills =
    overlap !== undefined &&
    overlap.skills >= 0.99 &&
    words >= (overlap.count > 1 ? SAME_SKILLS_WORDS : 0.5)
  if (sameGrade && (sameWords || sameSkills)) return 'same'
  if (words >= PART_WORDS || (overlap?.skills ?? 0) >= PART_SKILLS) return 'part'
  return undefined
}

/** One file in docs/quality/state-alignment/crosswalk/. */
export interface Crosswalk {
  id: StateCode
  subjects: Partial<
    Record<
      Subject,
      {
        shared: string
        documents: string[]
        same: Record<string, string[]>
        part: Record<string, string[]>
        /** What the state asks for, by grade. `repeated` lists codes that stand for several standards. */
        standards: Record<string, { total: number; codes: string[]; repeated?: string[] }>
      }
    >
  >
}

/** The result for a code that a course names. Without a link nobody has looked, so it is never "no match". */
export function linkOf(crosswalk: Crosswalk, framework: string, code: string): Level | 'not checked' {
  const subject = Object.values(crosswalk.subjects).find(({ shared }) => shared === framework)
  if (subject && Object.hasOwn(subject.same, code)) return 'same'
  if (subject && Object.hasOwn(subject.part, code)) return 'part'
  return 'not checked'
}

/** `4.NF.A.1` and `HSN.CN.B.5`, however the graph writes them. */
const sharedCode = (code: string) => code.replace(/^(HS[AFGNS])-/, '$1.')

interface Item {
  identifier: string
  statementCode?: string
  description?: string
  gradeLevel?: string
  statementType?: string
  normalizedStatementType?: string
}
interface Framework {
  name: string
  jurisdiction: string
  academicSubject: string
  isCurrent: string
}

/**
 * Standards that the graph marks as headings, by place and subject. Everything here was looked at: these entries say
 * what a learner does and have nothing below them.
 */
const NOT_HEADINGS: Record<string, string[]> = {
  'North Dakota|Social Studies': ['Standard'],
  'Maine|Social Studies': ['Performance Expectation', 'Developmental Expectation'],
  'Georgia|Social Studies': ['Content Standard'],
  // Its course on the United States since 1877 has no kind and its codes in the text.
  'Texas|Social Studies': ['Knowledge and Skills', ''],
  'California|Social Studies': ['Standard'],
  'Michigan|Social Studies': ['Standard'],
  'Mississippi|English Language Arts': ['Sub Strand'],
}
export const isStandard = (item: Item, place: string, subject: string, hasChildren: boolean) =>
  item.normalizedStatementType === 'Standard' ||
  (!hasChildren && !!NOT_HEADINGS[`${place}|${subject}`]?.includes(item.statementType ?? ''))

/** A heading of Wisconsin with no text below it for a grade. The state asks for nothing there. */
const isEmpty = (item: Item, place: string, hasChildren: boolean) =>
  place === 'Wisconsin' && item.statementType === 'Learning Priority' && !hasChildren

/**
 * The code of a standard whose place gives it none, or one that starts again under every heading. `above` holds what it
 * stands below, the nearest first. Made of the state's own headings and numbers, so a person finds it in the document.
 */
export function codeOf(item: Item, above: Item[], place: string, subject: string): string | undefined {
  const text = item.description ?? ''
  if (subject !== 'Social Studies') return item.statementCode
  if (place === 'Maine' && !item.statementCode?.startsWith('Era')) {
    // Such as "6-8 Geography 1 F2", for the second expectation below "Geography 1".
    const title = [item, ...above]
      .map(({ description }) => /^\*\*([^*]+)\*\*/.exec(description ?? '')?.[1]?.trim())
      .find(Boolean)
    const grades = JSON.parse(item.gradeLevel ?? '[]') as string[]
    if (!title || grades.length === 0 || grades.length > 4) return undefined
    const span = grades.length > 1 ? `${grades[0]}-${grades.at(-1)}` : grades[0]
    return [span, title, item.statementCode].filter(Boolean).join(' ')
  }
  if (item.statementCode) return item.statementCode
  if (place === 'Texas') return /^(113\.\d+\.[a-z]\.[\w.]*\w)\s/.exec(text)?.[1]
  if (place === 'Georgia' && item.statementType === 'Standard') {
    const course = above.find(({ statementCode }) => /^45\.\d+$/.test(statementCode ?? ''))?.statementCode
    const number = /^(\d+)\.\s/.exec(text)?.[1]
    return course && number && `${course}.${number}`
  }
  return undefined
}

async function eachLine(path: string, use: (line: string) => void) {
  for await (const line of createInterface({ input: createReadStream(path), crlfDelay: Infinity }))
    use(line)
}

const gradesOf = (value = '[]') =>
  (JSON.parse(value) as string[])
    .map((grade) => (grade === 'K' ? 0 : Number(grade)))
    .filter(Number.isInteger)
/** Some places give one wide span of grades to everything. Then the code tells the grade, or nothing does. */
export function gradesOfItem(code: string, listed: number[], place: string): number[] {
  if (listed.length < 9) return listed
  const start = /^(K|\d+)\./.exec(code)?.[1]
  if (start) return [start === 'K' ? 0 : Number(start)]
  // Tennessee names its high school courses in the code, such as BIO1.LS1.1.
  if (place === 'Tennessee' && /^[A-Z]+\d*\.[A-Z]+\d/.test(code)) return [9, 10, 11, 12]
  return []
}
const standardOf = (item: Item, place: string): Standard => ({
  code: item.statementCode!,
  grades: gradesOfItem(item.statementCode!, gradesOf(item.gradeLevel), place),
  text: item.description ?? '',
})
const byCode = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true })
const sorted = <T>(map: Map<string, T>) => Object.fromEntries([...map].sort(([a], [b]) => byCode(a, b)))

async function build(folder: string) {
  const frameworks = new Map<string, Framework>()
  const items = new Map<string, Item>()
  await eachLine(join(folder, 'nodes.jsonl'), (line) => {
    if (!line.slice(0, 200).includes('"StandardsFramework')) return
    const { identifier, labels, properties } = JSON.parse(line)
    if (labels.includes('StandardsFramework')) frameworks.set(identifier, properties)
    else items.set(identifier, properties)
  })
  const parents = new Map<string, string>()
  const overlaps = new Map<string, Map<string, Overlap>>()
  await eachLine(join(folder, 'relationships.jsonl'), (line) => {
    const start = line.slice(0, 140)
    const child = start.includes('"hasChild"')
    if (!child && !start.includes('"hasStandardAlignment"')) return
    const { source_identifier: from, target_identifier: to, properties } = JSON.parse(line)
    if (child) {
      if (items.has(to)) parents.set(to, from)
      return
    }
    if (!overlaps.has(to)) overlaps.set(to, new Map())
    overlaps
      .get(to)!
      .set(from, { skills: Number(properties.jaccard), count: Number(properties.ccssLCCount) })
  })

  // Standards without a code of their own get one before anything asks for it.
  const hasChildren = new Set(parents.values())
  const placeOf = (id: string) => {
    let at = id
    while (parents.has(at)) at = parents.get(at)!
    return frameworks.get(at)
  }
  const named = [...items.values()].flatMap((item) => {
    const framework = placeOf(item.identifier)
    if (framework?.isCurrent !== 'true' || hasChildren.has(item.identifier)) return []
    const { jurisdiction, academicSubject } = framework
    if (!isStandard(item, jurisdiction, academicSubject, false)) return []
    const above: Item[] = []
    let at = parents.get(item.identifier)
    while (at && items.has(at)) {
      above.push(items.get(at)!)
      at = parents.get(at)
    }
    const code = codeOf(item, above, jurisdiction, academicSubject)
    return code && code !== item.statementCode ? [[item, code] as const] : []
  })
  for (const [item, code] of named) item.statementCode = code

  /** Everything that has a standard with a code below it. */
  const withParts = new Set<string>()
  for (const item of items.values()) {
    if (!item.statementCode) continue
    let at = parents.get(item.identifier)
    while (at && !withParts.has(at)) {
      withParts.add(at)
      at = parents.get(at)
    }
  }

  /** Items with a code by subject and place. Headings are left out of what a state asks for, but may be linked. */
  const groups = new Map<string, { titles: Set<string>; items: Item[] }>()
  for (const item of items.values()) {
    if (!item.statementCode) continue
    const framework = placeOf(item.identifier)
    if (framework?.isCurrent !== 'true') continue
    const key = `${framework.academicSubject}|${framework.jurisdiction}`
    if (!groups.has(key)) groups.set(key, { titles: new Set(), items: [] })
    groups.get(key)!.titles.add(framework.name.trim())
    groups.get(key)!.items.push(item)
  }

  mkdirSync(OUT, { recursive: true })
  for (const [state, name] of Object.entries(STATES) as [StateCode, string][]) {
    const place = state === 'dc' ? 'Washington, D.C.' : name
    const subjects: Crosswalk['subjects'] = {}
    for (const [subject, { graph, shared }] of Object.entries(SUBJECTS) as [
      keyof typeof SUBJECTS,
      (typeof SUBJECTS)[keyof typeof SUBJECTS],
    ][]) {
      const known = JSON.parse(readFileSync(join(ROOT, `content/standards/${shared}.json`), 'utf8')) as {
        sets: { codes: string[] }[]
      }
      const codes = new Set(known.sets.flatMap((set) => set.codes))
      const group = groups.get(`${graph}|${place}`)
      if (!group) continue
      // Learning Commons also links some headings, so they are compared too.
      const own = group.items.map((item) => ({
        id: item.identifier,
        standard: isStandard(item, place, graph, hasChildren.has(item.identifier)),
        whole: !withParts.has(item.identifier) && !isEmpty(item, place, hasChildren.has(item.identifier)),
        ...prepare(standardOf(item, place)),
      }))
      const alone = new Set(own.filter((other) => other.whole).map((other) => other.code))
      // Wisconsin has nearly all of its science standards marked as headings.
      const marked = own.filter((other) => other.standard).length >= 10
      const sharedItems = groups
        .get(`${graph}|Multi-State`)!
        .items.filter((item) => codes.has(sharedCode(item.statementCode!)))

      const same = new Map<string, string[]>()
      const part = new Map<string, string[]>()
      // The graph has some standards once for each grade, such as WHST.6-8.7.
      const byShared = new Map<string, Item[]>()
      for (const item of sharedItems) {
        const code = sharedCode(item.statementCode!)
        byShared.set(code, [...(byShared.get(code) ?? []), item])
      }
      for (const [code, copies] of byShared) {
        const standard = prepare(standardOf(copies[0]!, 'Multi-State'))
        standard.grades = copies.flatMap((item) => standardOf(item, 'Multi-State').grades)
        const skills = new Map(copies.flatMap((item) => [...(overlaps.get(item.identifier) ?? [])]))
        const ownGrade = new Set<string>()
        let sameCode: string | undefined
        const found = { same: new Set<string>(), part: new Set<string>() }
        for (const other of own) {
          const level = levelOf(standard, other, skills?.get(other.id))
          if (level) found[level].add(other.code)
          if (level === 'same' && sharedCode(other.code) === code) sameCode = other.code
          if (level && other.grades.some((grade) => standard.grades.includes(grade)))
            ownGrade.add(other.code)
        }
        // The nearest standards say enough: the one with the same code, then those of the same grade.
        if (sameCode) found.same = new Set([sameCode])
        if (ownGrade.size) found.part = new Set([...found.part].filter((other) => ownGrade.has(other)))
        if (found.same.size) same.set(code, [...found.same].sort(byCode))
        else if (found.part.size) part.set(code, [...found.part].sort(byCode))
      }
      // A standard with parts is only the same when its parts are, unless the state has it without parts.
      for (const code of [...same.keys()]) {
        const parts = [...byShared.keys()].filter((other) => other.startsWith(`${code}.`))
        if (parts.some((other) => !same.has(other)) && !same.get(code)!.some((other) => alone.has(other))) {
          part.set(code, same.get(code)!)
          same.delete(code)
        }
      }
      const grades = new Map<string, { texts: Set<string>; codes: Set<string>; repeated: Set<string> }>()
      for (const { code, grades: list, standard, whole, text } of own) {
        if (list.length === 0 || (marked ? !standard : !whole)) continue
        const grade = list.length > 1 && list.every((one) => one >= 9) ? '9-12' : list.join(',')
        if (!grades.has(grade))
          grades.set(grade, { texts: new Set(), codes: new Set(), repeated: new Set() })
        const { texts, codes, repeated } = grades.get(grade)!
        const full = `${code} ${text}`
        if (codes.has(code) && !texts.has(full)) repeated.add(code)
        texts.add(full)
        codes.add(code)
      }
      subjects[subject] = {
        shared,
        documents: [...group.titles].sort(),
        same: sorted(same),
        part: sorted(part),
        standards: sorted(
          new Map(
            [...grades].map(([grade, { texts, codes, repeated }]) => [
              grade,
              {
                total: texts.size,
                codes: [...codes].sort(byCode),
                ...(repeated.size > 0 && { repeated: [...repeated].sort(byCode) }),
              },
            ]),
          ),
        ),
      }
    }
    const path = join(OUT, `${state}.json`)
    const before = existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Crosswalk).subjects : {}
    for (const subject of READ_SUBJECTS) if (before[subject]) subjects[subject] = before[subject]
    const text = JSON.stringify({ id: state, subjects } satisfies Crosswalk)
    writeFileSync(path, await format(text, { parser: 'json', printWidth: 108 }))
  }
}

if (import.meta.main) {
  const [folder] = process.argv.slice(2)
  if (!folder) throw new Error('Name the folder with nodes.jsonl and relationships.jsonl')
  await build(folder)
}
