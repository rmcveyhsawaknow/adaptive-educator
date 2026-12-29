import { describe, expect, it } from 'vitest'
import model from '../../content/models/wall-section.json'
import {
  arrow,
  coming,
  CRIPPLES,
  HEADER,
  HIGH,
  isSawn,
  KINGS,
  LEVEL,
  OPENING,
  PATHS,
  PER_PATH,
  plateDown,
  STUDS,
  TRIMMERS,
  WALL,
} from '../../art/study/wall-section-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the wall section', () => {
  it('has a stud under each edge of a panel', () => {
    const layout = [...STUDS, ...CRIPPLES]
    for (const x of [16, 32, 48, 64, 80]) expect(layout).toContain(x)
  })

  it('has boards that stand side by side and never in one another', () => {
    const standing = [...STUDS, ...KINGS, ...TRIMMERS].sort((a, b) => a - b)
    for (let i = 1; i < standing.length; i++)
      expect(standing[i]! - standing[i - 1]!).toBeGreaterThanOrEqual(WALL.thick - 1e-9)
    expect(TRIMMERS[0]! + WALL.thick / 2).toBe(OPENING.left)
    expect(TRIMMERS[1]! - WALL.thick / 2).toBe(OPENING.right)
  })

  it('has the sizes that the course works out', () => {
    expect(HIGH).toBe(97.125)
    expect(OPENING.right - OPENING.left).toBe(38)
    expect(OPENING.high - LEVEL.studs).toBe(81)
    expect(OPENING.high + HEADER.high).toBeLessThan(LEVEL.top)
  })

  it('grows from the plates to the closed wall', () => {
    expect(plateDown(at('mark'))).toBe(WALL.stud)
    expect(coming('studs', at('mark')).there).toBe(false)
    expect(plateDown(at('fill'))).toBe(0)
    expect(coming('studs', at('fill'))).toEqual({ there: true, ahead: 0 })
    expect(coming('header', at('fill')).there).toBe(false)
    for (const part of ['kings', 'trimmers', 'header', 'cripples'] as const)
      expect(coming(part, at('open'))).toEqual({ there: true, ahead: 0 })
    expect(coming('tie', at('open')).there).toBe(false)
    expect(coming('back', at('close'))).toEqual({ there: true, ahead: 0 })
    expect(isSawn(at('close'))).toBe(false)
    expect(isSawn(at('carry'))).toBe(true)
  })

  it('is whole before the first step', () => {
    expect(coming('front', 0)).toEqual({ there: true, ahead: 0 })
    expect(arrow(0, 0, 0)).toBeNull()
  })

  it('never lets the load hang in the doorway', () => {
    for (let phase = 0.82; phase < 0.98; phase += 0.005)
      PATHS.forEach((_, path) => {
        for (let i = 0; i < PER_PATH; i++) {
          const { x, y } = arrow(path, i, phase)!
          const inDoorway = x > OPENING.left && x < OPENING.right && y < OPENING.high
          expect(inDoorway).toBe(false)
        }
      })
  })
})
