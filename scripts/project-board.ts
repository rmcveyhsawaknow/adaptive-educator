// Makes the community board, a GitHub project with a view for each audience, and keeps it current:
// node scripts/project-board.ts. It can run again at any time and changes only what differs. docs/community-board.md
// says how it is set up. It uses only Node, because .github/workflows/board.yml runs it without installing packages.
import { FIELDS, newMilestones, sortIssue, VIEWS, type Sorted, type View } from './board-rules.ts'
import { loadIssues, readStatus, REPOSITORY, type Issue } from './wiki-status.ts'

export const TITLE = 'Adaptive Educator: community board'
const ABOUT = 'What is being built, for learners, parents, educators, employers and funders.'
const README = `A free learning app for all ages, planned in the open. Pick the tab that fits you.

- **Horizon** says when someone who learns this now can start work. It is not a delivery date.
- **When** gives the order of the work: now, next, later. There are no promised dates.
- **Industry** is empty for fundamentals, because every industry needs them.

[The same views in words](https://github.com/${REPOSITORY}/wiki/Community-board) · [Talk to the developer](https://github.com/${REPOSITORY}/discussions)

A workflow sorts the issues, so changes made by hand to these fields are overwritten.`

const COLORS = ['BLUE', 'GREEN', 'YELLOW', 'ORANGE', 'PINK', 'PURPLE', 'RED', 'GRAY'] as const
/** GitHub's own field, kept in step because its built-in workflows and other tools read it. */
const STATUS: Record<NonNullable<Sorted['Stage']>, string> = {
  Planned: 'Todo',
  'Being checked': 'In Progress',
  'Ready for release': 'In Progress',
  Done: 'Done',
}
const BATCH = 20

export interface BoardField {
  id: string
  databaseId: number
  name: string
  options?: { id: string; name: string }[]
}
export interface BoardItem {
  id: string
  issue?: number
  values: Record<string, string>
}

/** The changes that bring one item in line with the rules. */
export function changesFor(
  projectId: string,
  item: BoardItem,
  sorted: Sorted,
  fields: ReadonlyMap<string, BoardField>,
): string[] {
  const wanted: Record<string, string | undefined> = { ...sorted, Status: STATUS[sorted.Stage!] }
  return Object.entries(wanted).flatMap(([name, value]) => {
    const field = fields.get(name)
    if (!field || item.values[name] === value) return []
    const target = `projectId: ${text(projectId)}, itemId: ${text(item.id)}, fieldId: ${text(field.id)}`
    if (value === undefined)
      return [`clearProjectV2ItemFieldValue(input: { ${target} }) { clientMutationId }`]
    const option = field.options?.find((each) => each.name === value)
    // Someone may have renamed the options of Status, which is not ours.
    if (!option) return []
    return [
      `updateProjectV2ItemFieldValue(input: { ${target}, value: { singleSelectOptionId: ${text(option.id)} } }) { clientMutationId }`,
    ]
  })
}

/**
 * Issues by other people have no title here. Their feedback is on the board from the start. Their other requests join
 * when someone with write access files the work.
 */
export const belongsOnBoard = ({ title, labels }: Pick<Issue, 'title' | 'labels'>) =>
  title !== '' || labels.includes('feedback')

/** Whether a tab on the board is this view, grouped as planned. */
export function hasGroups(
  view: View,
  seen: { name: string; rows: { nodes: { name: string }[] }; columns: { nodes: { name: string }[] } },
): boolean {
  const { nodes } = view.layout === 'board' ? seen.columns : seen.rows
  return seen.name === view.name && nodes.some(({ name }) => name === view.group)
}

/** A string as GraphQL writes it, which is how JSON writes it. */
const text = (value: string) => JSON.stringify(value)
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

export async function request<T>(token: string, path: string, body: object): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(`https://api.github.com${path}`, {
      method: 'POST',
      headers: {
        accept: 'application/vnd.github+json',
        authorization: `Bearer ${token}`,
        'x-github-api-version': '2026-03-10',
      },
      body: JSON.stringify(body),
    })
    const answer = (await response.json()) as T & { errors?: { message: string }[]; message?: string }
    const problem = answer.errors?.map(({ message }) => message).join('; ') ?? answer.message ?? ''
    if (response.ok && !answer.errors) return answer
    if (attempt < 4 && (response.status >= 500 || /rate limit/i.test(problem))) {
      await wait(1000 * Number(response.headers.get('retry-after') ?? 60))
      continue
    }
    throw new Error(`GitHub answered ${response.status}: ${problem}`)
  }
}

async function syncBoard(token: string): Promise<string> {
  const ask = async <T>(query: string, variables: object = {}) =>
    (await request<{ data: T }>(token, '/graphql', { query, variables })).data
  /** Runs many small changes in a few requests, with a pause between them as GitHub asks. */
  const change = async (mutations: string[]) => {
    for (let i = 0; i < mutations.length; i += BATCH) {
      const batch = mutations.slice(i, i + BATCH).map((mutation, n) => `m${n}: ${mutation}`)
      await ask(`mutation { ${batch.join('\n')} }`)
      await wait(1000)
    }
  }

  const [login, name] = REPOSITORY.split('/') as [string, string]
  const { user, repository } = await ask<{
    user: {
      id: string
      projectsV2: { nodes: { id: string; title: string; number: number; url: string }[] }
    }
    repository: { id: string }
  }>(
    `query ($login: String!, $name: String!) {
      user(login: $login) { id projectsV2(first: 100) { nodes { id title number url } } }
      repository(owner: $login, name: $name) { id }
    }`,
    { login, name },
  )

  let project = user.projectsV2.nodes.find(({ title }) => title === TITLE)
  const isNew = !project
  project ??= (
    await ask<{ createProjectV2: { projectV2: NonNullable<typeof project> } }>(
      `mutation ($input: CreateProjectV2Input!) {
        createProjectV2(input: $input) { projectV2 { id title number url } }
      }`,
      { input: { ownerId: user.id, title: TITLE } },
    )
  ).createProjectV2.projectV2
  const { id: projectId, number, url } = project
  // Only once, so that the owner can make the board private or write another text.
  if (isNew)
    await ask(
      `mutation ($input: UpdateProjectV2Input!) { updateProjectV2(input: $input) { clientMutationId } }`,
      { input: { projectId, public: true, shortDescription: ABOUT, readme: README } },
    )
  // The token may change projects and not the repository, so linking is one click for the owner.
  const { node: linked } = await ask<{ node: { repositories: { nodes: { id: string }[] } } }>(
    `query ($id: ID!) { node(id: $id) { ... on ProjectV2 { repositories(first: 20) { nodes { id } } } } }`,
    { id: projectId },
  )
  if (!linked.repositories.nodes.some(({ id }) => id === repository.id))
    console.log(
      `::notice::The board is not linked to the repository. Open https://github.com/${REPOSITORY}/projects and choose Link a project.`,
    )

  const readFields = async () => {
    const { node } = await ask<{ node: { fields: { nodes: BoardField[] } } }>(
      `query ($id: ID!) { node(id: $id) { ... on ProjectV2 { fields(first: 50) { nodes {
        ... on ProjectV2FieldCommon { id databaseId name }
        ... on ProjectV2SingleSelectField { options { id name } }
      } } } } }`,
      { id: projectId },
    )
    return new Map(node.fields.nodes.map((field) => [field.name, field]))
  }
  let fields = await readFields()
  for (const [fieldName, options] of Object.entries(FIELDS)) {
    const old = fields.get(fieldName)
    if (Object.keys(options).every((option) => old?.options?.some((each) => each.name === option))) continue
    const singleSelectOptions = Object.entries(options).map(([option, description], i) => ({
      // The id keeps the value on the items that have it.
      id: old?.options?.find((each) => each.name === option)?.id,
      name: option,
      description,
      color: COLORS[i % COLORS.length],
    }))
    await (old
      ? ask(
          `mutation ($input: UpdateProjectV2FieldInput!) { updateProjectV2Field(input: $input) { clientMutationId } }`,
          { input: { fieldId: old.id, singleSelectOptions } },
        )
      : ask(
          `mutation ($input: CreateProjectV2FieldInput!) { createProjectV2Field(input: $input) { clientMutationId } }`,
          { input: { projectId, dataType: 'SINGLE_SELECT', name: fieldName, singleSelectOptions } },
        ))
  }
  fields = await readFields()

  const readItems = async () => {
    const items: BoardItem[] = []
    for (let after: string | null = null; ;) {
      const { node }: { node: { items: ItemPage } } = await ask(
        `query ($id: ID!, $after: String) { node(id: $id) { ... on ProjectV2 { items(first: 100, after: $after) {
          pageInfo { hasNextPage endCursor }
          nodes {
            id
            content { ... on Issue { number repository { nameWithOwner } } }
            fieldValues(first: 30) { nodes { ... on ProjectV2ItemFieldSingleSelectValue {
              name field { ... on ProjectV2FieldCommon { name } }
            } } }
          }
        } } } }`,
        { id: projectId, after },
      )
      for (const { id, content, fieldValues } of node.items.nodes)
        items.push({
          id,
          issue: content?.repository?.nameWithOwner === REPOSITORY ? content.number : undefined,
          values: Object.fromEntries(
            fieldValues.nodes.flatMap((value) => (value.field ? [[value.field.name, value.name]] : [])),
          ),
        })
      if (!node.items.pageInfo.hasNextPage) return items
      after = node.items.pageInfo.endCursor
    }
  }

  const all = await loadIssues()
  const courses = new Map(readStatus(all).courses.map((course) => [course.issue, course]))
  const issues = new Map(all.filter(belongsOnBoard).map((issue) => [issue.number, issue]))
  const present = new Set((await readItems()).map(({ issue }) => issue))
  const missing = [...issues.values()].filter((issue) => !present.has(issue.number))
  await change(
    missing.map(
      ({ nodeId }) =>
        `addProjectV2ItemById(input: { projectId: ${text(projectId)}, contentId: ${text(nodeId!)} }) { clientMutationId }`,
    ),
  )
  const changes = (await readItems()).flatMap((item) => {
    const issue = issues.get(item.issue ?? 0)
    return issue ? changesFor(projectId, item, sortIssue(issue, courses.get(issue.number)), fields) : []
  })
  await change(changes)

  // Last, so that a problem with a view never leaves the board without its issues.
  interface SeenView {
    id: string
    name: string
    rows: { nodes: { name: string }[] }
    columns: { nodes: { name: string }[] }
  }
  const { node: seen } = await ask<{ node: { views: { nodes: SeenView[] } } }>(
    `query ($id: ID!) { node(id: $id) { ... on ProjectV2 { views(first: 50) { nodes {
      id name
      rows: groupByFields(first: 5) { nodes { ... on ProjectV2FieldCommon { name } } }
      columns: verticalGroupByFields(first: 5) { nodes { ... on ProjectV2FieldCommon { name } } }
    } } } } }`,
    { id: projectId },
  )
  const missingViews = VIEWS.filter((view) => !seen.views.nodes.some((each) => hasGroups(view, each)))
  for (const view of missingViews) {
    const group = [fields.get(view.group)!.databaseId]
    // GitHub documents the number of the user here, and answers 404 to it. The name works.
    await request(token, `/users/${login}/projectsV2/${number}/views`, {
      name: view.name,
      layout: view.layout,
      filter: view.filter,
      visible_fields: view.show.flatMap((field) => fields.get(field)?.databaseId ?? []),
      ...(view.layout === 'board' ? { vertical_group_by: group } : { group_by: group }),
    })
  }
  // The tabs that were replaced, because the groups of a view cannot be changed from here. In a new board also the
  // empty tab that GitHub puts first. Later it could be one that the owner made.
  const old = seen.views.nodes.filter(
    ({ name }) =>
      missingViews.some((view) => view.name === name) ||
      (name === 'View 1' && missingViews.length === VIEWS.length),
  )
  await change(
    old.map(({ id }) => `deleteProjectV2View(input: { viewId: ${text(id)} }) { clientMutationId }`),
  )
  for (const milestone of newMilestones(all))
    console.log(
      `::warning::Milestone "${milestone}" is not in scripts/board-rules.ts, so its issues say Later.`,
    )
  return `${url}: ${issues.size} issues, ${missing.length} added, ${changes.length} values changed, ${missingViews.length} tabs made.`
}

interface ItemPage {
  pageInfo: { hasNextPage: boolean; endCursor: string | null }
  nodes: {
    id: string
    content?: { number?: number; repository?: { nameWithOwner: string } }
    fieldValues: { nodes: { name: string; field?: { name: string } }[] }
  }[]
}

if (import.meta.main) {
  const token = process.env.BOARD_TOKEN
  if (!token) {
    console.log(
      '::notice::There is no BOARD_TOKEN yet, so the board is not made. See docs/community-board.md.',
    )
  } else console.log(`::notice::${await syncBoard(token)}`)
}
