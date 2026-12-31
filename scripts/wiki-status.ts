// Compares the courses in content/ with their reviews and their issues, for the wiki (build-wiki.ts).
// It uses only Node, because .github/workflows/wiki.yml runs it without installing packages.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { checkCourses, checkModels, courseFiles, modelsOf } from './check-reviews.ts'

export const REPOSITORY = 'rmcveyhsawaknow/adaptive-educator'

/** What we read of an issue. */
export interface Issue {
  number: number
  /** Names the issue in GraphQL, for the community board. */
  nodeId?: string
  title: string
  state: 'open' | 'closed'
  labels: string[]
  milestone?: string
}
export interface CourseRow {
  /** Undefined for a course that is planned and not written. */
  id?: string
  title: string
  subject?: string
  gradeBand: string
  published: boolean
  /** Names of its study models. */
  models: string[]
  review: string
  issue?: number
}
export interface Status {
  courses: CourseRow[]
  models: { id: string; name: string; reviewed: boolean; courses: string[] }[]
  /** Places where the files and the issues do not say the same. */
  differences: string[]
  milestones: { title: string; done: number; all: number }[]
  counts: { lessons: number; labs: number; assessments: number; basics: number; basicsTaught: number }
  openRequests: number
}

/** Issues whose title is not the title of the course. The status page of the wiki lists a course that is missing here. */
export const ISSUE_OF: Record<string, number> = {
  fractions: 48,
  'read-for-meaning': 49,
  'find-your-way': 52,
  'measure-and-build': 53,
  'first-weld': 54,
  'wire-a-light': 55,
  'facts-from-texts': 217,
  'follow-and-explain': 220,
  'acids-and-equilibrium': 591,
  'american-voices': 1090,
  'ask-check-argue': 1256,
  'balance-and-control-in-the-body': 602,
  'beginnings-to-reconstruction': 1099,
  'below-the-surface': 1007,
  'boxes-jobs-and-prices': 1057,
  'build-and-ask-a-database': 1182,
  'build-it-together': 1060,
  'earths-energy-balance': 605,
  'evidence-in-numbers': 637,
  'genes-and-biotechnology': 601,
  'how-long-what-time': 230,
  'industry-to-today': 1100,
  'inside-the-cell-factory': 600,
  'linked-qubits': 682,
  'look-closer-at-facts': 944,
  'look-closer-at-stories': 943,
  'look-listen-and-choose': 1062,
  'maintenance-step-by-step': 714,
  'measure-and-report': 633,
  'move-people-safely': 725,
  'my-first-pages': 903,
  'noise-and-repair': 686,
  'paths-into-care': 728,
  'pumped-storage-station': 672,
  'quantum-algorithms': 684,
  'read-and-share-records': 727,
  'read-it-together': 902,
  'read-like-an-investigator': 1008,
  'read-short-words': 225,
  'read-the-rocks': 604,
  'run-a-job': 716,
  'shape-metal': 1111,
  'shapes-sorting-lengths': 1207,
  'software-engineering': 667,
  starlight: 606,
  statics: 647,
  'stop-the-infection': 724,
  'systems-engineering': 669,
  'take-part': 1056,
  'the-analytical-lab': 594,
  'three-industry-cases': 688,
  'what-makes-a-place': 1058,
  'work-with-large-numbers': 942,
  'write-it-so-it-works': 1009,
}
/** It shows authors and tests what a course looks like. It is not one of the courses. */
const SAMPLE = 'sample-fractions'
const COURSE_TITLE = /^(?:Course|Pilot course|Pilot trade course): (.+?)(?: \(([^()]*)\))?$/

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T
const jsonIn = (folder: string) => readdirSync(folder).filter((name) => name.endsWith('.json'))

/** Labels of the forms that anyone may send. These issues count, whoever wrote them. */
const FROM_ANYONE = ['course-request', 'feedback']

/**
 * All issues that people with write access filed, and the requests and feedback of everyone else. Those come without
 * their title, because anyone can file an issue and its title would end up in the wiki.
 */
export async function loadIssues(token = process.env.GH_TOKEN): Promise<Issue[]> {
  const issues: Issue[] = []
  for (let page = 1; ; page++) {
    const response = await fetch(
      `https://api.github.com/repos/${REPOSITORY}/issues?state=all&per_page=100&page=${page}`,
      {
        headers: {
          accept: 'application/vnd.github+json',
          ...(token && { authorization: `Bearer ${token}` }),
        },
      },
    )
    if (!response.ok) throw new Error(`GitHub answered ${response.status} for the list of issues`)
    const found = (await response.json()) as {
      number: number
      node_id: string
      title: string
      state: 'open' | 'closed'
      labels: { name: string }[]
      milestone: { title: string } | null
      author_association: string
      pull_request?: object
    }[]
    for (const issue of found) {
      const labels = issue.labels.map((label) => label.name)
      const trusted = ['OWNER', 'MEMBER', 'COLLABORATOR'].includes(issue.author_association)
      if (issue.pull_request || (!trusted && !FROM_ANYONE.some((label) => labels.includes(label)))) continue
      issues.push({
        number: issue.number,
        nodeId: issue.node_id,
        title: trusted ? issue.title : '',
        state: issue.state,
        labels,
        milestone: issue.milestone?.title,
      })
    }
    if (found.length < 100) return issues
  }
}

/** The review in the repository counts. The label only says who is next. */
function reviewState(problems: readonly string[], labels: readonly string[]): string {
  if (problems.length === 0) return 'Passed'
  if (labels.includes('review:changes')) return 'Being fixed'
  if (problems.some((problem) => problem.startsWith('changed after'))) return 'Changed, to check again'
  return labels.includes('review:needed') ? 'Waiting for a reviewer' : 'Not passed yet'
}

export function readStatus(issues: readonly Issue[]): Status {
  const courseIssues = issues.filter(
    (issue) => COURSE_TITLE.test(issue.title) && issue.labels.includes('type:content'),
  )
  const differences: string[] = []
  const counts = { lessons: 0, labs: 0, assessments: 0, basics: 0, basicsTaught: 0 }
  const taught = new Set<string>()
  const checkedModels = checkModels()
  const names = new Map(
    checkedModels.map(({ id }) => [id, readJson<{ name: string }>(`content/models/${id}.json`).name]),
  )
  const shownIn = new Map<string, string[]>()
  const matched = new Set<number>()

  const written = checkCourses()
    .filter(({ id }) => id !== SAMPLE)
    .map(({ id, status, problems }): CourseRow => {
      const course = readJson<{ title: string; subject: string; gradeBand: string; skills: string[] }>(
        `content/courses/${id}/course.json`,
      )
      course.skills.forEach((skill) => taught.add(skill))
      for (const part of ['lessons', 'labs', 'assessments'] as const)
        counts[part] += jsonIn(join('content/courses', id, part)).length
      const models = modelsOf(courseFiles(id))
      for (const model of models) shownIn.set(model, [...(shownIn.get(model) ?? []), course.title])

      const issue = courseIssues.find(
        ({ number, title }) => number === ISSUE_OF[id] || title.match(COURSE_TITLE)![1] === course.title,
      )
      const published = status === 'published'
      const labels = issue?.labels ?? []
      const link = issue && ` (#${issue.number})`
      if (!issue) differences.push(`**${course.title}** is written, but has no course issue.`)
      else {
        matched.add(issue.number)
        if (published && issue.state === 'open')
          differences.push(`**${course.title}**${link} is published, but its issue is open.`)
        if (!published && issue.state === 'closed')
          differences.push(`**${course.title}**${link} is a draft, but its issue is closed.`)
        if (labels.includes('review:passed') && problems.length > 0)
          differences.push(
            `**${course.title}**${link} is labelled as passed, but it ${problems.join(' and ')}.`,
          )
        if (!labels.includes('review:passed') && problems.length === 0)
          differences.push(`**${course.title}**${link} passed its review, but its issue does not say so.`)
        if (!labels.some((label) => label.startsWith('review:')))
          differences.push(`**${course.title}**${link} is written, but its issue has no review label.`)
      }
      return {
        id,
        title: course.title,
        subject: course.subject,
        gradeBand: course.gradeBand,
        published,
        models: models.map((model) => names.get(model) ?? model),
        review: reviewState(problems, labels),
        issue: issue?.number,
      }
    })

  const planned = courseIssues
    .filter(({ number, state }) => state === 'open' && !matched.has(number))
    .map(({ number, title }): CourseRow => {
      const [, name, band = ''] = title.match(COURSE_TITLE)!
      return {
        title: name!,
        gradeBand: band.replace(/^grades /, '').toLowerCase(),
        published: false,
        models: [],
        review: '',
        issue: number,
      }
    })

  for (const file of jsonIn('content/skills'))
    for (const skill of readJson<{ skills: { id: string; baseline?: boolean }[] }>(`content/skills/${file}`)
      .skills)
      if (skill.baseline) {
        counts.basics++
        if (taught.has(skill.id)) counts.basicsTaught++
      }

  const milestones = [...new Set(issues.flatMap(({ milestone }) => milestone ?? []))]
    .sort()
    .map((title) => {
      const inside = issues.filter((issue) => issue.milestone === title)
      return { title, done: inside.filter(({ state }) => state === 'closed').length, all: inside.length }
    })
  return {
    courses: [...written, ...planned],
    models: checkedModels.map(({ id, problems }) => ({
      id,
      name: names.get(id)!,
      reviewed: problems.length === 0,
      courses: shownIn.get(id) ?? [],
    })),
    differences,
    milestones,
    counts,
    openRequests: issues.filter(
      ({ state, labels }) => state === 'open' && labels.includes('course-request'),
    ).length,
  }
}
