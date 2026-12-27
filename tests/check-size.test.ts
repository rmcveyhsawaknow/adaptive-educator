import { randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { loadedWith, measureBuild, type Build } from '../scripts/check-size'

const LIMITS = { firstLoad: 10, part: 5, three: 20, math: 8, font: 4, image: 4, audio: 4 }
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
