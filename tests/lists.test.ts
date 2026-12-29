import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { checkEntry } from '../scripts/check-assets'
import { readHosts, readManifest } from '../scripts/lists'

let folder = ''
beforeEach(() => void (folder = mkdtempSync(join(tmpdir(), 'lists-'))))
afterEach(() => rmSync(folder, { recursive: true }))
const write = (name: string, value: unknown) => {
  mkdirSync(dirname(join(folder, name)), { recursive: true })
  writeFileSync(join(folder, name), JSON.stringify(value))
}
const entry = { author: 'A', license: 'MIT', source: 's', changes: 'None.', scenes: ['any room'] }

describe('the hosts that a page may link to', () => {
  beforeEach(() =>
    write('outbound-hosts.json', { links: { 'a.org': 'A.' }, identifiers: { 'x.org': 'X.' } }),
  )

  it('come from the old list and from a file for each course', () => {
    expect(readHosts(folder).links).toEqual({ 'a.org': 'A.' })
    write('outbound-hosts/one.json', { 'b.org': 'B.', 'a.org': 'Again.' })
    write('outbound-hosts/two.json', { 'b.org': 'B too.' })
    expect(readHosts(folder)).toEqual({
      links: { 'a.org': 'A.', 'b.org': 'B.' },
      identifiers: { 'x.org': 'X.' },
    })
  })

  it.each([
    ['an address', { 'https://b.org/x': 'B.' }],
    ['no reason', { 'b.org': ' ' }],
    ['a list', ['b.org']],
    ['the form of the old list', { links: { 'b.org': 'B.' } }],
  ])('refuse %s', (_, value) => {
    write('outbound-hosts/one.json', value)
    expect(() => readHosts(folder)).toThrow('outbound-hosts/one.json')
  })
})

it('names a file that does not parse', () => {
  write('outbound-hosts.json', { links: {}, identifiers: {} })
  write('outbound-hosts/one.json', {})
  writeFileSync(join(folder, 'outbound-hosts/one.json'), '{"b.org": "B.",}')
  expect(() => readHosts(folder)).toThrow('one.json')
})

describe('the licenses of models', () => {
  beforeEach(() => write('manifest.json', { models: { 'study/old': entry } }))

  it('come from the old list and from a file for each model', () => {
    write('manifest/study/new.json', entry)
    write('manifest/hammer.json', entry)
    expect(Object.keys(readManifest(folder))).toEqual(['study/old', 'hammer', 'study/new'])
  })

  it('are written once', () => {
    write('manifest/study/old.json', entry)
    expect(() => readManifest(folder)).toThrow('Keep one')
  })
})

it('reads the real lists, and every entry has what it needs', () => {
  expect(Object.keys(readHosts().links).length).toBeGreaterThan(1000)
  expect(Object.entries(readManifest()).flatMap(([name, one]) => checkEntry(name, one))).toEqual([])
})
