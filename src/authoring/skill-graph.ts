// The graph viewer for content authors, at /skill-graph.html under `npm run dev`. It is not part of the build.
import { checkSkills, SkillGraph, subjectOf, type SkillNode } from '../engine/skill-graph.ts'
import { skillsSchema } from '../schema/content.ts'
import './skill-graph.css'

const files = import.meta.glob<unknown>('../../content/skills/*.json', {
  eager: true,
  import: 'default',
})
const skills: SkillNode[] = []
const problems: string[] = []
for (const [path, file] of Object.entries(files)) {
  const result = skillsSchema.safeParse(file)
  if (result.success) skills.push(...result.data.skills)
  else
    for (const { path: at, message } of result.error.issues)
      problems.push(`${path.split('/').at(-1)} ${at.join('.')}: ${message}`)
}
// With a file missing, its skills would all be reported as unknown.
if (!problems.length)
  problems.push(...checkSkills(skills).map((problem) => `${problem.skill}: ${problem.message}`))

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!
const subjectBox = find<HTMLSelectElement>('#subject')
const baselineBox = find<HTMLInputElement>('#baseline')
const links = find<SVGSVGElement>('#links')
const grades = find<HTMLElement>('#grades')
const detail = find<HTMLElement>('#detail')

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = className
  return node
}

if (problems.length) {
  const list = element('ul')
  list.append(...problems.map((problem) => element('li', problem)))
  find('#problems').append(element('p', 'Fix these problems to see the graph.'), list)
} else {
  show(new SkillGraph(skills))
}

function show(graph: SkillGraph) {
  const buttons = new Map<string, HTMLButtonElement>()
  let selected: string | undefined

  subjectBox.append(new Option('All', ''))
  for (const subject of [...new Set(skills.map((skill) => subjectOf(skill.id)))].sort())
    subjectBox.append(new Option(subject))

  const draw = () => {
    const shown = graph.skills.filter(
      (skill) =>
        (!subjectBox.value || subjectOf(skill.id) === subjectBox.value) &&
        (!baselineBox.checked || skill.baseline),
    )
    find('#count').textContent = `${shown.length} of ${graph.skills.length} skills`
    buttons.clear()
    grades.replaceChildren()
    for (const grade of new Set(shown.map((skill) => skill.grade).sort((a, b) => a - b))) {
      const column = element('section', '', 'grade')
      column.append(element('h2', grade ? `Grade ${grade}` : 'Kindergarten'))
      for (const skill of shown.filter((entry) => entry.grade === grade)) {
        const button = element('button', skill.name, skill.baseline ? 'baseline' : '')
        button.type = 'button'
        button.addEventListener('click', () => select(skill.id))
        buttons.set(skill.id, button)
        column.append(button)
      }
      grades.append(column)
    }
    select(selected !== undefined && buttons.has(selected) ? selected : shown[0]?.id)
  }

  const select = (id: string | undefined) => {
    selected = id
    detail.replaceChildren()
    if (id === undefined) return drawLinks(new Set())
    const below = graph.prerequisites(id, true)
    const above = graph.unlocks(id, true)
    const related = new Set([id, ...[...below, ...above].map((skill) => skill.id)])
    for (const [key, button] of buttons) {
      button.setAttribute('aria-pressed', String(key === id))
      button.classList.toggle('related', key !== id && related.has(key))
    }
    drawLinks(related)
    describe(graph.get(id), below, above)
  }

  const drawLinks = (related: ReadonlySet<string>) => {
    links.setAttribute('width', String(grades.offsetWidth))
    links.setAttribute('height', String(grades.offsetHeight))
    const paths: SVGPathElement[] = []
    for (const [id, end] of buttons)
      for (const { id: from } of graph.prerequisites(id)) {
        const start = buttons.get(from)
        if (!start) continue
        const x1 = start.offsetLeft + start.offsetWidth
        const y1 = start.offsetTop + start.offsetHeight / 2
        const x2 = end.offsetLeft
        const y2 = end.offsetTop + end.offsetHeight / 2
        // Skills in one column are joined by a curve on the right-hand side.
        const same = start.offsetLeft === end.offsetLeft
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        path.setAttribute(
          'd',
          same
            ? `M${x1} ${y1} C${x1 + 36} ${y1} ${x1 + 36} ${y2} ${x1} ${y2}`
            : `M${x1} ${y1} C${x1 + 28} ${y1} ${x2 - 28} ${y2} ${x2} ${y2}`,
        )
        if (related.has(id) && related.has(from)) path.classList.add('on')
        paths.push(path)
      }
    links.replaceChildren(...paths)
  }

  const describe = (skill: SkillNode, below: SkillNode[], above: SkillNode[]) => {
    const names = (list: SkillNode[]) => list.map((entry) => entry.name)
    detail.append(
      element('h2', skill.name),
      element('p', skill.id),
      element('p', skill.baseline ? 'Baseline: every learner is guaranteed this.' : 'Not in the baseline.'),
      element('p', `Difficulty ${graph.difficulty(skill.id).toFixed(2)} logits`),
    )
    const section = (title: string, entries: string[], empty: string) => {
      const list = element('ul')
      list.append(...entries.map((entry) => element('li', entry)))
      detail.append(element('h3', title), entries.length ? list : element('p', empty))
    }
    section('Needs first', names(below), 'Nothing. This is a starting point.')
    section('Leads to', names(above), 'Nothing yet.')
    section(
      'Standards',
      skill.standards.map(({ framework, code }) => `${framework} ${code}`),
      'None.',
    )
    section(
      'Strengths it shows',
      Object.entries(skill.aptitudes).map(
        ([name, weight]) => `${name} ${Math.round((weight ?? 0) * 100)}%`,
      ),
      'None.',
    )
  }

  subjectBox.addEventListener('change', draw)
  baselineBox.addEventListener('change', draw)
  new ResizeObserver(() => select(selected)).observe(grades)
  draw()
}
