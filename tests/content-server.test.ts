import { EventEmitter } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ViteDevServer } from 'vite'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contentFiles } from '../scripts/content-files.ts'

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
function serve(watch: object | null = {}) {
  const watcher = new EventEmitter()
  const httpServer = new EventEmitter()
  const send = vi.fn()
  let answer: (request: object, response: object, next: (error?: Error) => void) => void
  const server = {
    config: { server: { watch } },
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

it('reads the content once, and again after a change', () => {
  const file = save('Math')
  const { watcher, httpServer, send, get } = serve()
  httpServer.emit('listening')
  // Nothing has told of this change yet, so it shows that the page did not wait for the files.
  save('Mathematics')
  expect(JSON.stringify(get(INDEX))).toContain('"Math"')
  watcher.emit('change', '/somewhere/else.json')
  expect(JSON.stringify(get(`${INDEX}?t=1`))).toContain('"Math"')
  expect(send).not.toHaveBeenCalled()
  watcher.emit('change', file)
  expect(send).toHaveBeenCalledWith({ type: 'full-reload' })
  expect(JSON.stringify(get(INDEX))).toContain('"Mathematics"')
  expect(get('/content/subjects/math.json')).toBe('next')
})

it('tells of a fault until it is corrected', () => {
  const file = save('')
  const { watcher, httpServer, get } = serve()
  httpServer.emit('listening')
  expect(get(INDEX)).toBeInstanceOf(Error)
  save('Math')
  watcher.emit('change', file)
  expect(JSON.stringify(get(INDEX))).toContain('"Math"')
})

it('reads the content each time when the files are not watched', () => {
  save('Math')
  const { get } = serve(null)
  get(INDEX)
  save('Mathematics')
  expect(JSON.stringify(get(INDEX))).toContain('"Mathematics"')
})
