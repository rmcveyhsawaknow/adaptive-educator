import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const dir = new URL('../../content/standards/', import.meta.url)
const read = (file: string) => JSON.parse(readFileSync(new URL(file, dir), 'utf8'))

interface Source {
  id: string
  version: string
  reuse: string
}
interface CodeSet {
  set: string
  url: string
  codes: string[]
}

const sources: Source[] = read('sources.json').sources
const lists = readdirSync(dir).filter((file) => file.endsWith('.json') && file !== 'sources.json')

const shapes: Record<string, RegExp> = {
  'ccss-math':
    /^(K|[1-8])\.[A-Z]{1,3}\.[A-D]\.\d{1,2}(\.[a-d])?$|^HS[NAFGS]\.[A-Z]{1,3}\.[A-D]\.\d{1,2}(\.[a-f])?$/,
  c3: /^D[1-4](\.(Civ|Eco|Geo|His))?\.\d{1,2}\.(K-2|3-5|6-8|9-12)$/,
}

describe('standards sources', () => {
  it('has unique ids and a known reuse rule', () => {
    expect(new Set(sources.map((s) => s.id)).size).toBe(sources.length)
    for (const s of sources) expect(['codes-only', 'text-with-credit', 'reference-only']).toContain(s.reuse)
  })
})

describe.each(lists)('code list %s', (file) => {
  const list = read(file) as { source: string; version: string; sets: CodeSet[]; pending: string[] }

  it('belongs to a source that allows a code list', () => {
    const source = sources.find((s) => s.id === list.source)
    expect(source?.version).toBe(list.version)
    expect(source?.reuse).not.toBe('reference-only')
  })

  it('holds unique, well formed codes and no statement text', () => {
    const codes = list.sets.flatMap((s) => s.codes)
    const shape = shapes[list.source]
    expect(shape, `add a code shape for ${list.source}`).toBeDefined()
    expect(codes.filter((code) => !shape!.test(code))).toEqual([])
    expect(new Set(codes).size).toBe(codes.length)
    for (const s of list.sets) {
      expect(Object.keys(s).sort()).toEqual(['codes', 'set', 'url'])
      expect(s.codes.length).toBeGreaterThan(0)
      expect(s.codes.filter((code) => !code.startsWith(`${s.set}.`))).toEqual([])
    }
  })

  it('does not list a set as both checked and pending', () => {
    expect(list.sets.filter((s) => list.pending.includes(s.set))).toEqual([])
  })
})
