import { randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { askedForBy, loadedWith, measureBuild, type Build } from '../scripts/check-size'

const LIMITS = { firstLoad: 10, part: 5, workshop: 8, three: 20, math: 8, font: 4, image: 4, audio: 4 }
/** Random text that is about this large after compression. */
const filler = (kilobytes: number) => `/*${randomBytes(kilobytes * 1024).toString('base64')}*/`
const build = (files: Record<string, string>): Build =>
  new Map(Object.entries(files).map(([path, text]) => [path, Buffer.from(text)]))

const page =
  '<script type="module" src="./assets/index-a.js"></script><link rel="stylesheet" href="./assets/s.css">'

describe('loadedWith', () => {
  it('follows imports that load at once and leaves out the ones on demand', () => {
    const files = build({
      'assets/a.js': 'import{x as e}from"./b.js";import"./c.js";export{y}from"./d.js";import("./later.js")',
      'assets/b.js': '',
      'assets/c.js': '',
      'assets/d.js': '',
      'assets/later.js': '',
    })
    expect(loadedWith(files, 'assets/a.js')).toEqual(['assets/b.js', 'assets/c.js', 'assets/d.js'])
  })
})

describe('askedForBy', () => {
  it('finds the parts that a script asks for later, in any kind of quotes', () => {
    const files = build({
      'assets/a.js':
        'import"./b.js";t(()=>import(`./c.js`),d([0]));import("./d.js").then(e=>e.t);import(`./c.js`)',
      'assets/b.js': '',
      'assets/c.js': '',
      'assets/d.js': '',
    })
    expect(askedForBy(files, 'assets/a.js')).toEqual(['assets/c.js', 'assets/d.js'])
  })
})

describe('measureBuild', () => {
  it('passes a small build and counts a shared file once', () => {
    const { lines, problems } = measureBuild(
      build({
        'index.html': page,
        'assets/index-a.js': 'import"./shared.js";import("./room.js")',
        'assets/shared.js': filler(4),
        'assets/s.css': 'a{}',
        'assets/room.js': 'import"./shared.js";import"./three-b.js"',
        'assets/three-b.js': filler(15),
      }),
      LIMITS,
    )
    expect(problems).toEqual([])
    expect(lines.find(({ what }) => what === 'assets/room.js')!.kilobytes).toBeLessThan(1)
  })

  it('leaves out what every part that asks for a part already has', () => {
    const files = (hall: string) =>
      build({
        'index.html': page,
        'assets/index-a.js': 'import("./table.js");import("./hall.js")',
        'assets/table.js': 'import"./cards.js";import("./models.js");import("./more.js")',
        'assets/hall.js': hall,
        'assets/cards.js': filler(4),
        'assets/models.js': `import"./cards.js";${filler(2)}`,
        'assets/more.js': 'import"./cards.js";import("./last.js")',
        'assets/last.js': 'import"./cards.js";import("./table.js")',
      })
    const size = (hall: string, part: string) =>
      measureBuild(files(hall), LIMITS).lines.find(({ what }) => what === `assets/${part}.js`)!.kilobytes
    expect(size('', 'models')).toBeLessThan(3)
    expect(size('import"./cards.js";import("./models.js")', 'models')).toBeLessThan(3)
    // The table itself brings the cards, although the last part asks for it, too.
    expect(size('', 'table')).toBeGreaterThan(4)
    // Two steps further, they are still there.
    expect(size('', 'last')).toBeLessThan(1)
    // The hall has no cards, so there the models bring them.
    expect(size('import("./models.js")', 'models')).toBeGreaterThan(5)
    expect(size('import("./more.js")', 'last')).toBeLessThan(1)
    expect(size('import("./last.js")', 'last')).toBeGreaterThan(4)
  })

  it('counts everything for a part that nothing asks for, and for parts that ask only for each other', () => {
    const { lines } = measureBuild(
      build({
        'index.html': page,
        'assets/index-a.js': '',
        'assets/worker.js': 'import"./helper.js"',
        'assets/helper.js': filler(3),
        'assets/one.js': 'import"./helper.js";import("./two.js")',
        'assets/two.js': 'import("./one.js")',
      }),
      LIMITS,
    )
    const size = (part: string) => lines.find(({ what }) => what === `assets/${part}.js`)!.kilobytes
    expect(size('worker')).toBeGreaterThan(3)
    expect(size('one')).toBeGreaterThan(3)
  })

  it('counts the bays that open with the workshop together', () => {
    const problems = (size: number) =>
      measureBuild(
        build({
          'index.html': page,
          'assets/index-a.js': 'import("./workshop-a.js")',
          'assets/workshop-a.js':
            'import"./shared.js";import("./workshop-metal-b.js");import("./workshop-sites-c.js")',
          'assets/workshop-metal-b.js': `import"./shared.js";${filler(size)}`,
          'assets/workshop-sites-c.js': `import"./shared.js";${filler(size)}`,
          'assets/shared.js': filler(1),
        }),
        LIMITS,
      ).problems
    expect(problems(2)).toEqual([])
    expect(problems(4)).toEqual([expect.stringContaining('the whole workshop is')])
  })

  it('names everything that is over its limit', () => {
    const { problems } = measureBuild(
      build({
        'index.html': page,
        'assets/index-a.js': filler(12),
        'assets/room.js': 'import"./helper.js"',
        'assets/helper.js': filler(6),
        'assets/photo.webp': filler(6),
      }),
      LIMITS,
    )
    expect(problems.map((problem) => problem.split(' is ')[0])).toEqual([
      'first load',
      'assets/room.js',
      'assets/helper.js',
      'assets/photo.webp',
    ])
  })

  it('refuses three.js in the first load', () => {
    const { problems } = measureBuild(
      build({ 'index.html': page, 'assets/index-a.js': 'import"./three-b.js"', 'assets/three-b.js': '' }),
      LIMITS,
    )
    expect(problems[0]).toContain('three.js is part of the first load')
  })

  it('gives KaTeX its own limit, and refuses it in the first load', () => {
    const files = (size: number, how: string) =>
      build({ 'index.html': page, 'assets/index-a.js': how, 'assets/katex-b.js': filler(size) })
    expect(measureBuild(files(6, 'import("./katex-b.js")'), LIMITS).problems).toEqual([])
    expect(measureBuild(files(12, 'import("./katex-b.js")'), LIMITS).problems).toHaveLength(1)
    expect(measureBuild(files(1, 'import"./katex-b.js"'), LIMITS).problems[0]).toContain('KaTeX is part of')
  })
})
