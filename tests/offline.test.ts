import { expect, it } from 'vitest'
import { listFiles } from '../scripts/offline'
import { filesOf } from '../src/offline/files'

const build = (over: Record<string, string> = {}) =>
  new Map(
    Object.entries({
      'index.html': '<p>',
      'assets/index-1.js': 'go()',
      'assets/KaTeX.ttf': 'old font',
      'assets/KaTeX.woff2': 'font',
      'assets/models/saw.glb': 'saw',
      'content/index.json': '{}',
      'content/wings/rivers.json': '{}',
      'content/journeys/nile.json': '{}',
      'content/models/heart.json': '{}',
      'content/models/media/heart/low.glbz': 'light',
      'content/models/media/heart/high.glbz': 'heavy',
      'content/models/media/heart/complete-0.webp': 'picture',
      'content/courses/body/labs/beat.json': '{"materials":[{"model":"heart"}]}',
      'content/courses/parts/course.json': '{}',
      'content/courses/parts/media/a.webp': 'a',
      'lab-pictures/body/beat.webp': 'picture',
      'licenses/font.txt': 'license',
      'sw.js': 'old worker',
      'content/states.json': '{}',
      'content/alignment.json': '{}',
      'offline.json': 'old list',
      ...over,
    }).map(([file, text]) => [file, Buffer.from(text)]),
  )

it('sorts the files into what is kept from the start, places and courses', () => {
  const manifest = listFiles(build())
  expect(manifest.core).toEqual([
    'assets/KaTeX.woff2',
    'assets/index-1.js',
    'content/index.json',
    'index.html',
  ])
  expect(manifest.places).toEqual([
    'assets/models/saw.glb',
    'content/alignment.json',
    'content/journeys/nile.json',
    'content/states.json',
    'content/wings/rivers.json',
  ])
  expect(filesOf(manifest, 'parts')).toEqual([
    'assets/models/saw.glb',
    'content/alignment.json',
    'content/journeys/nile.json',
    'content/states.json',
    'content/wings/rivers.json',
    'content/courses/parts/course.json',
    'content/courses/parts/media/a.webp',
  ])
  expect(manifest.files['content/courses/parts/media/a.webp'][1]).toBe(1)
})

it('has a new version exactly when a file of the app changed', () => {
  const { version } = listFiles(build())
  expect(listFiles(build({ 'sw.js': 'x', 'offline.json': 'x', 'assets/KaTeX.ttf': 'x' })).version).toBe(
    version,
  )
  expect(listFiles(build({ 'index.html': '<b>' })).version).not.toBe(version)
})

it('keeps the light copy of a study model with the courses that show it, and leaves out the large ones', () => {
  const manifest = listFiles(build())
  expect(manifest.courses.body).toEqual([
    'content/courses/body/labs/beat.json',
    'content/models/heart.json',
    'content/models/media/heart/complete-0.webp',
    'content/models/media/heart/low.glbz',
    'lab-pictures/body/beat.webp',
  ])
  expect(manifest.courses.parts.join()).not.toContain('heart')
  expect(manifest.files).toHaveProperty(['content/models/media/heart/high.glbz'])
  expect([...manifest.core, ...manifest.places].join()).not.toMatch(/heart|lab-pictures/)
})
