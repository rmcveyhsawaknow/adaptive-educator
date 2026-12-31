import { describe, expect, it } from 'vitest'
import { hrefTo, parseRoute, wayBack } from '../../src/app/router.ts'
import {
  aheadIn,
  furtherOnRoute,
  furtherWithout,
  nowIn,
  orderIn,
} from '../../src/app/screens/paths/meaning-words.ts'
import type { Outlook } from '../../src/engine/outlook.ts'
import type { PlanItem } from '../../src/engine/records.ts'

const item = (kind: PlanItem['kind'], activity: string) => ({ kind, course: 'c', activity }) as PlanItem
const ahead = (added: PlanItem[], today = false): Outlook => ({ steps: 10, today, added })
const titleOf = ({ activity }: PlanItem) => activity

describe('what a choice means, in words', () => {
  it('says what happens today', () => {
    expect(nowIn(ahead([], true), true)).toBe('Some of the work that is still open today changes.')
    expect(nowIn(ahead([]), true)).toBe('Today stays as it is.')
    expect(nowIn(ahead([], true), false)).toMatch(/^You have no plan for today yet/)
  })

  it('counts what is new and names it, without the basics', () => {
    const added = [
      item('stretch', 'A'),
      item('baseline', 'B'),
      item('exploration', 'C'),
      item('stretch', 'D'),
      item('stretch', 'E'),
    ]
    expect(aheadIn(ahead(added), titleOf)).toEqual({
      text: '5 of them would be different, such as:',
      names: ['A', 'C', 'D'],
    })
    expect(aheadIn(ahead([item('baseline', 'B')]), titleOf)).toEqual({
      text: 'One of them would be different.',
      names: [],
    })
    expect(aheadIn(ahead([]), titleOf)).toEqual({ text: 'They stay the same for now.', names: [] })
  })

  it('says how the answers add up', () => {
    const time = Date.now()
    const answers = (...given: ('trade' | 'technical' | 'advanced' | 'equal')[]) =>
      Object.fromEntries(given.map((answer, i) => [`p${i}`, { answer, time }]))
    expect(orderIn(answers('trade'), time)).toBeUndefined()
    expect(orderIn(answers('trade', 'trade', 'technical'), time)).toBe(
      'Your answers add up. With this one they are: trade 2 and technical 1. Trade leads.',
    )
    expect(orderIn(answers('trade', 'technical'), time)).toBe(
      'Your answers add up. With this one they are: trade 1 and technical 1. Trade and technical lead together.',
    )
    expect(orderIn(answers('trade', 'technical', 'advanced'), time)).toMatch(/study 1\. No kind leads\.$/)
    expect(orderIn(answers('advanced', 'equal'), time)).toMatch(
      /study 1 and all the same 1\. Study leads\.$/,
    )
  })
})

describe('further on', () => {
  const time = Date.now()
  const answers = (...given: ('trade' | 'equal')[]) =>
    Object.fromEntries(given.map((answer, i) => [`p${i}`, { answer, time }]))

  it('says which path comes first with the answer', () => {
    const words = (before?: string, after?: string) =>
      furtherOnRoute('trade', answers('trade'), { before, after }, time)[1]
    expect(words('Welding', 'Welding')).toBe('The first path we suggest stays Welding.')
    expect(words('Law', 'Welding')).toBe('The first path we suggest would be Welding, not Law.')
    expect(words()).toBe('When we know enough to suggest paths, trade paths move up.')
  })

  it('does not promise a mix while another kind leads', () => {
    const words = (...given: ('trade' | 'equal')[]) =>
      furtherOnRoute('equal', answers(...given), {}, time)[0]
    expect(words('equal')).toBe('You keep getting a mix of all three.')
    expect(words('trade', 'trade', 'equal')).toBe(
      'This answer favors no kind. Trade still leads, from your other answers.',
    )
  })

  it('promises another path only when there is one', () => {
    const [first] = furtherWithout('Welding', ['Welding', 'Law'], ['Law', 'Plumbing'], false)
    expect(first).toBe('We suggest Plumbing in its place.')
    expect(furtherWithout('Art', ['Law'], ['Law'], false)[0]).toBe(
      'We do not suggest it now, and will not later.',
    )
    expect(furtherWithout('Welding', ['Law'], ['Law'], true)[0]).toMatch(/^You also stop following it/)
  })
})

describe('the way back from an activity', () => {
  it('leads to the lab path it was opened from', () => {
    const route = { name: 'lab', course: 'wires', id: 'light', from: 'path.light-and-power' } as const
    expect(parseRoute(hrefTo(route))).toEqual(route)
    expect(wayBack('wires', route.from)).toEqual({
      back: { name: 'pathway', id: 'path.light-and-power' },
      exit: 'Back to the lab path',
    })
    expect(wayBack('wires', undefined)).toEqual({ back: { name: 'course', course: 'wires' } })
    expect(parseRoute('#course=wires&lab=light&from=elsewhere')).not.toHaveProperty('from')
  })
})
