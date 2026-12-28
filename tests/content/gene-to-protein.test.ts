import { describe, expect, it } from 'vitest'
import model from '../../content/models/gene-to-protein.json'
import {
  AMINO,
  aminoAt,
  antiOf,
  carrierAt,
  closedAt,
  codonAt,
  CODONS,
  copiedAt,
  enzymeAt,
  codonX,
  joinsAt,
  MESSAGE,
  messageAt,
  NUCLEUS,
  openAt,
  PITCH,
  PORE,
  TEMPLATE,
} from '../../art/study/gene-to-protein-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const chainAt = (phase: number) => [0, 1, 2].filter((i) => aminoAt(i, phase).size > 0.9).length

describe('the cell that builds a protein', () => {
  it('copies the template with U in the place of T, and reads it in threes', () => {
    expect(TEMPLATE.slice(4, 16)).toBe('TACCTTGGAATT')
    expect(MESSAGE).toBe('AUGGAACCUUAA')
    expect(CODONS.map((codon) => AMINO[codon])).toEqual(['Met', 'Glu', 'Pro', 'stop'])
    expect(antiOf('AUG')).toBe('UAC')
  })

  it('ends a cycle where it began', () => {
    for (const phase of [0, 1]) {
      expect(openAt(phase)).toBe(0)
      expect(closedAt(phase)).toBe(0)
      expect(codonAt(phase)).toBeCloseTo(0, 6)
      expect(enzymeAt(phase).size).toBe(0)
      expect(chainAt(phase)).toBe(0)
    }
    expect(copiedAt(0)).toBe(0)
    expect(messageAt(1).size).toBe(0)
  })

  it('opens the gene before it copies it, and closes it before the copy leaves', () => {
    expect(openAt(at('open'))).toBeCloseTo(1, 2)
    expect(copiedAt(at('open'))).toBe(0)
    expect(copiedAt(at('copy'))).toBeGreaterThan(5)
    expect(copiedAt(at('copy'))).toBeLessThan(11)
    expect(openAt(at('leave'))).toBe(0)
  })

  it('shows the copy in the pore, and past it when the ribosome closes', () => {
    const first = messageAt(at('leave')).x
    expect(first).toBeLessThan(PORE[0])
    expect(first + 11 * PITCH).toBeGreaterThan(PORE[0])
    expect(messageAt(at('read')).x).toBeGreaterThan(PORE[0])
  })

  it('keeps the ribosome outside the nucleus', () => {
    // The widest point of the ribosome is 21 mm from its middle
    expect(codonX(0) - 0.021).toBeGreaterThan(NUCLEUS.x + NUCLEUS.r)
  })

  it('holds the chain on a carrier until the next one has it', () => {
    for (const i of [1, 2]) {
      const taken = joinsAt(i) + 0.014
      expect(carrierAt(i - 1, taken).size).toBe(1)
      expect(carrierAt(i - 1, taken).at).toEqual(carrierAt(i - 1, joinsAt(i)).at)
    }
  })

  it('adds one amino acid for each codon, and none for stop', () => {
    expect(codonAt(at('read'))).toBe(0)
    expect(carrierAt(0, at('read')).size).toBe(1)
    expect(chainAt(at('read'))).toBe(1)
    expect(codonAt(at('grow'))).toBeCloseTo(2, 1)
    expect(chainAt(at('grow'))).toBe(3)
    expect(chainAt(at('stop'))).toBe(3)
    expect(closedAt(at('stop'))).toBeLessThan(0.5)
  })
})
