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
  'ccss-ela':
    /^(RL|RI|RF|W|SL|L|RH|RST|WHST)\.(K|[1-8]|6-8|9-10|11-12)\.\d{1,2}(\.[a-j])?$|^CCRA\.(R|W|SL|L)\.\d{1,2}$/,
  ngss: /^(K|[1-5]|K-2|3-5|MS|HS)-(PS[1-4]|LS[1-4]|ESS[1-3]|ETS1)-\d$/,
  c3: /^D[1-4](\.(Civ|Eco|Geo|His))?\.\d{1,2}\.(K-2|3-5|6-8|9-12)$/,
  csta: /^(E[3-5]|MS|HS)-[A-Z]{3}-[A-Z]{2}-\d{2}$/,
  onet: /^\d{2}-\d{4}\.\d{2}$/,
  'earth-science-literacy': /^BI-[1-9]$/,
  'climate-literacy': /^CL-[1-8]$/,
  'energy-literacy': /^EL-[1-7]$/,
  ncas: /^(VA:(Cr|Pr|Re|Cn)\d{1,2}\.\d\.([258]|I)a|MU:(Cr|Pr)\d\.\d\.8[a-c])$/,
}

/** Codes in each list as read from the source pages. Change a total only after reading the page again. */
const totals: Record<string, number> = {
  'ccss-math': 509,
  'ccss-ela': 1020,
  ngss: 208,
  c3: 283,
  csta: 148,
  ncas: 73,
  'openstax-chemistry-2e': 62,
  'openstax-university-physics-1': 60,
  'openstax-university-physics-2': 61,
  'openstax-university-physics-3': 24,
  'openstax-biology-2e': 46,
  'openstax-microbiology': 13,
  'openstax-anatomy-physiology-2e': 45,
  'openstax-astronomy-2e': 21,
  'openstax-statistics-2e': 19,
  onet: 17,
  'earth-science-literacy': 9,
  'climate-literacy': 8,
  'energy-literacy': 7,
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
    const shape = list.source.startsWith('openstax-') ? /^\d{1,2}\.\d{1,2}$/ : shapes[list.source]
    expect(shape, `add a code shape for ${list.source}`).toBeDefined()
    expect(codes.filter((code) => !shape!.test(code))).toEqual([])
    expect(new Set(codes).size).toBe(codes.length)
    for (const s of list.sets) {
      expect(Object.keys(s).sort()).toEqual(['codes', 'set', 'url'])
      expect(s.codes.length).toBeGreaterThan(0)
      expect(
        s.codes.filter((code) => !/^[.-]/.test(code.slice(s.set.length)) || !code.startsWith(s.set)),
      ).toEqual([])
    }
  })

  it('has the number of codes that was read, and nothing but codes', () => {
    expect(list.sets.flatMap((s) => s.codes)).toHaveLength(totals[list.source] ?? -1)
    expect(Object.keys(list).sort()).toEqual(
      ['checked', 'codePrefix', 'pending', 'sets', 'source', 'textIncluded', 'version'].sort(),
    )
    expect(read(file).textIncluded).toBe(false)
  })

  it('leaves out placeholder codes that have no standard behind them', () => {
    const codes = list.sets.flatMap((s) => s.codes)
    expect(
      codes.filter((code) =>
        /^RL\..+\.8$|^W\.[K12]\.(4|9|10)$|^W\.3\.9$|^L\.[K1]\.3$|^WHST\..+\.3$/.test(code),
      ),
    ).toEqual([])
  })

  it('lists a set once per page it was read on, and never as checked and pending', () => {
    expect(new Set(list.sets.map((s) => `${s.set} ${s.url}`)).size).toBe(list.sets.length)
    expect(list.sets.filter((s) => list.pending.includes(s.set))).toEqual([])
  })
})
