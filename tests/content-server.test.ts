import { EventEmitter } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ViteDevServer } from 'vite'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contentFiles } from '../scripts/content-files.ts'
import type { ContentIndex } from '../src/schema/content-index.ts'

let root: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'content-'))
  mkdirSync(join(root, 'subjects'))
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

const save = (title: string) => {
  const file = join(root, 'subjects/math.json')
  writeFileSync(file, JSON.stringify({ id: 'math', title, summary: 'Numbers and shapes.', interests: {} }))
  return file
}

/** The part of the development server that the plugin uses. */
function serve() {
  const watcher = new EventEmitter()
  const httpServer = new EventEmitter()
  const send = vi.fn()
  let answer: (request: object, response: object, next: (error?: Error) => void) => void
  const server = {
    watcher,
    httpServer,
    ws: { send },
    middlewares: { use: (handler: typeof answer) => (answer = handler) },
  }
  ;(contentFiles(root).configureServer as (server: ViteDevServer) => void)(
    server as unknown as ViteDevServer,
  )
  const get = (url: string) => {
    let result: unknown = 'next'
    answer(
      { url },
      { setHeader() {}, end: (text: string) => (result = JSON.parse(text)) },
      (error) => (result = error ?? 'next'),
    )
    return result
  }
  return { watcher, httpServer, send, get }
}
const INDEX = '/content/index.json'
const titles = (index: unknown) => (index as ContentIndex).subjects.map(({ title }) => title)

it('reads the content once, and again after a change', () => {
  const file = save('Math')
  const read = vi.spyOn(JSON, 'parse')
  const { httpServer, get } = serve()
  httpServer.emit('listening')
  const readings = () => read.mock.calls.filter(([text]) => text.startsWith('{"id":"math"')).length
  const first = readings()
  expect(first).toBeGreaterThan(0)
  // The page gets what was read when the server started.
  expect(titles(get(INDEX))).toEqual(['Math'])
  expect(titles(get(`${INDEX}?t=1`))).toEqual(['Math'])
  expect(readings()).toBe(first)
  read.mockRestore()
  // Also when nothing tells of the change, as for a file saved while the server starts.
  save('Mathematics')
  expect(titles(get(INDEX))).toEqual(['Mathematics'])
  rmSync(file)
  expect(titles(get(INDEX))).toEqual([])
  expect(get('/content/subjects/math.json')).toBe('next')
})

it('reloads the open page after a change in the content only', () => {
  const file = save('Math')
  const { watcher, send } = serve()
  watcher.emit('change', '/somewhere/else.json')
  expect(send).not.toHaveBeenCalled()
  watcher.emit('change', file)
  expect(send).toHaveBeenCalledWith({ type: 'full-reload' })
})

it('tells of a fault until it is corrected', () => {
  save('')
  const { httpServer, get } = serve()
  httpServer.emit('listening')
  expect(get(INDEX)).toBeInstanceOf(Error)
  expect(get(INDEX)).toBeInstanceOf(Error)
  save('Math')
  expect(titles(get(INDEX))).toEqual(['Math'])
})
