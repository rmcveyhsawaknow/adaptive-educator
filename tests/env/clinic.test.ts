import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { charted, SIGNS, TIMES } from '../../src/env/rigs/care'
import { CLINIC_EQUIPMENT, createWorld } from '../../src/env/rooms/clinic.world'

const at = (world: World, station: string) => {
  if (world.station !== station) world.perform(`travel:${station}`)
}
const choose = (world: World, id: string, property: string, value: string) =>
  world.perform(`choose.${property}.${value}:${id}`)
const wash = (world: World) => {
  at(world, 'wash-station')
  world.set('hand-sink', 'seconds', 0)
  return world.set('hand-sink', 'seconds', 20)
}
const wear = (world: World, cover: string) => {
  at(world, 'wash-station')
  return world.perform(`wear:${cover}`)
}
const touch = (world: World, which: 1 | 2, value = 'on-a-pillow') => {
  at(world, which === 1 ? 'bed-one' : 'bed-two')
  return choose(world, which === 1 ? 'training-manikin' : 'second-manikin', 'arm', value)
}
const takeOff = (world: World, first: string, second: string) => {
  at(world, 'wash-station')
  choose(world, 'waste-bin', 'first-glove', first)
  choose(world, 'waste-bin', 'second-glove', second)
  return world.perform('take-off:exam-gloves')
}
const refused = { done: false, unsafe: true }

describe('clean hands', () => {
  it('come before a patient, between two patients, and after gloves', () => {
    const world = createWorld({ bay: 'bed-one' })
    expect(touch(world, 1)).toMatchObject(refused)
    wash(world)
    expect(world.value('hand-sink', 'hands-clean')).toBe(true)
    expect(touch(world, 1).done).toBe(true)
    expect(touch(world, 1, 'hanging-down').done).toBe(true)
    expect(touch(world, 2).message).toContain('between two patients')
    expect(world.value('hand-sink', 'seconds')).toBe(0)
    wash(world)
    expect(touch(world, 2).done).toBe(true)
  })

  it('take long enough, also in steps of five seconds', () => {
    const world = createWorld({})
    expect(world.set('hand-sink', 'seconds', 10).message).toContain('too short')
    expect(world.value('hand-sink', 'hands-clean')).toBe(false)
    for (const step of [1, 2, 3, 4]) {
      expect(world.value('hand-rub', 'hands-clean')).toBe(false)
      const { message } = world.perform('raise.seconds:hand-rub')
      expect(world.value('hand-rub', 'seconds')).toBe(5 * step)
      if (step < 4) expect(message).toContain('too short')
      else expect(message.match(/hands are clean/g)).toHaveLength(1)
    }
    expect(world.set('hand-sink', 'seconds', 5).message).not.toContain('too short')
    // What was left on the sink does not count for the next wash.
    touch(world, 1)
    expect(world.value('hand-sink', 'seconds')).toBe(0)
  })

  it('come before the chart after a patient', () => {
    const world = createWorld({ bay: 'chart-desk' })
    expect(choose(world, 'patient-chart', 'sign', 'pulse').done).toBe(true)
    wash(world)
    touch(world, 1)
    at(world, 'chart-desk')
    expect(choose(world, 'patient-chart', 'sign', 'oxygen')).toMatchObject(refused)
  })
})

describe('gloves', () => {
  const used = () => {
    const world = createWorld({})
    expect(wear(world, 'exam-gloves')).toMatchObject(refused)
    wash(world)
    wear(world, 'exam-gloves')
    touch(world, 1)
    at(world, 'wash-station')
    world.perform('switch.on:glow-lamp')
    return world
  }

  it('come off without a mark on the skin only with the right holds', () => {
    for (const [first, second, removed, marks] of [
      ['outside-at-wrist', 'inside-the-cuff', 'cleanly', 'none'],
      ['fingertips', 'inside-the-cuff', 'not-cleanly', 'on-hands'],
      ['inside-the-cuff', 'inside-the-cuff', 'not-cleanly', 'on-hands'],
      ['outside-at-wrist', 'outside-at-wrist', 'not-cleanly', 'on-hands'],
    ] as const) {
      const world = used()
      expect(world.value('glow-lamp', 'marks')).toBe('on-gloves')
      expect(world.perform('take-off:exam-gloves').done).toBe(false)
      expect(takeOff(world, first, second).done).toBe(true)
      expect(world.value('waste-bin', 'removed')).toBe(removed)
      expect(world.value('glow-lamp', 'marks')).toBe(marks)
      // Clean in any case before the next patient
      expect(touch(world, 1, 'hanging-down')).toMatchObject(refused)
    }
  })

  it('are changed between two patients, and a new pair is clean', () => {
    const world = used()
    expect(touch(world, 2)).toMatchObject(refused)
    takeOff(world, 'outside-at-wrist', 'inside-the-cuff')
    expect(wear(world, 'exam-gloves')).toMatchObject(refused)
    wash(world)
    expect(wear(world, 'exam-gloves').done).toBe(true)
    expect(world.value('waste-bin', 'first-glove')).toBe('not-yet')
    expect(touch(world, 2).done).toBe(true)
  })

  it('show the marks on both the skin and the other glove after a wrong hold', () => {
    const world = used()
    choose(world, 'waste-bin', 'first-glove', 'fingertips')
    expect(world.value('glow-lamp', 'marks')).toBe('on-both')
    expect(choose(world, 'waste-bin', 'first-glove', 'outside-at-wrist').message).toContain('new pair')
    choose(world, 'waste-bin', 'second-glove', 'inside-the-cuff')
    expect(world.value('glow-lamp', 'marks')).toBe('on-hands')
    expect(world.perform('take-off:exam-gloves').message).toBe(
      'You drop both gloves in the bin. Their outside touched your skin. Clean your hands at once.',
    )
  })

  it('that touched nothing leave nothing on the skin', () => {
    const world = createWorld({})
    wash(world)
    wear(world, 'exam-gloves')
    expect(choose(world, 'waste-bin', 'first-glove', 'fingertips').message).toContain('this time')
    choose(world, 'waste-bin', 'second-glove', 'inside-the-cuff')
    world.perform('take-off:exam-gloves')
    world.perform('switch.on:glow-lamp')
    expect(world.value('glow-lamp', 'marks')).toBe('none')
    expect(world.value('waste-bin', 'removed')).toBe('not-cleanly')
    expect(world.value('hand-sink', 'hands-clean')).toBe(false)
  })

  it('are worn one pair at a time', () => {
    const world = createWorld({
      materials: [{ id: 'pair', name: 'gloves', equipment: 'exam-gloves', quantity: 2 }],
    })
    wash(world)
    const pairs = world.things.filter(({ equipment }) => equipment === 'exam-gloves')
    expect(pairs).toHaveLength(2)
    expect(world.perform(`wear:${pairs[0]!.id}`).done).toBe(true)
    expect(world.perform(`wear:${pairs[1]!.id}`).done).toBe(false)
  })

  it('are gone when a lesson hides them, and the hands need a wash', () => {
    const world = used()
    choose(world, 'waste-bin', 'first-glove', 'outside-at-wrist')
    world.setHidden('exam-gloves', true)
    expect(world.value('hand-sink', 'hands-clean')).toBe(false)
    expect(world.value('waste-bin', 'removed')).toBe('none')
    expect(world.noteOf('waste-bin')).toBe('it is closed')
  })

  it('stay off the chart, and nobody works with one glove', () => {
    const world = used()
    at(world, 'chart-desk')
    expect(choose(world, 'patient-chart', 'sign', 'pulse')).toMatchObject(refused)
    at(world, 'wash-station')
    choose(world, 'waste-bin', 'first-glove', 'outside-at-wrist')
    expect(touch(world, 1, 'hanging-down').message).toContain('One glove is off')
  })
})

describe('protective clothing', () => {
  it('goes on from the gown to the gloves, and comes off with the gloves first and the mask last', () => {
    const world = createWorld({})
    wear(world, 'surgical-mask')
    expect(wear(world, 'isolation-gown').done).toBe(false)
    world.perform('take-off:surgical-mask')
    wear(world, 'isolation-gown')
    wear(world, 'surgical-mask')
    wear(world, 'eye-shield')
    wash(world)
    expect(wear(world, 'exam-gloves').done).toBe(true)
    for (const cover of ['surgical-mask', 'isolation-gown', 'eye-shield'])
      expect(world.perform(`take-off:${cover}`)).toMatchObject(refused)
    takeOff(world, 'outside-at-wrist', 'inside-the-cuff')
    for (const cover of ['eye-shield', 'isolation-gown', 'surgical-mask'])
      expect(world.perform(`take-off:${cover}`).done).toBe(true)
  })

  it('stays with one patient, and hands are cleaned after it', () => {
    const world = createWorld({})
    wear(world, 'isolation-gown')
    wash(world)
    touch(world, 1)
    wash(world)
    expect(touch(world, 2).message).toContain('gown touched another patient')
    at(world, 'wash-station')
    expect(world.perform('take-off:isolation-gown').message).toMatch(/^You take off the gown/)
    expect(world.value('hand-sink', 'hands-clean')).toBe(false)
    wash(world)
    wear(world, 'isolation-gown')
    expect(touch(world, 2).done).toBe(true)
  })

  it('is asked for by a sign at the bed', () => {
    const material = (equipment: string, values?: Record<string, number>) => ({
      id: equipment,
      name: equipment,
      equipment,
      quantity: 1,
      values,
    })
    const world = createWorld({ materials: [material('training-manikin', { precautions: 1 })] })
    wash(world)
    expect(touch(world, 1).message).toContain('a gown and gloves')
    expect(touch(world, 2).done).toBe(true)
    wear(world, 'isolation-gown')
    wash(world)
    wear(world, 'exam-gloves')
    expect(touch(world, 1).done).toBe(true)

    const other = createWorld({ materials: [material('training-manikin', { precautions: 2 })] })
    wash(other)
    expect(touch(other, 1).message).toContain('a mask')
    wear(other, 'surgical-mask')
    expect(touch(other, 1).done).toBe(true)
  })
})

describe('the chart', () => {
  it('moves only within the usual differences unless a lab makes a change', () => {
    for (const [sign, { usual, spread }] of Object.entries(SIGNS))
      for (let seed = 1; seed < 50; seed++) {
        const row = charted(sign, { seed })
        expect(row).toHaveLength(TIMES.length)
        for (const value of row) expect(Math.abs(value - usual)).toBeLessThanOrEqual(spread)
      }
  })

  it('starts to change at the time that the lab names, and ends where it says', () => {
    const row = charted('pulse', { pulse: 70, 'pulse-late': 112, 'change-at': 5 })
    for (const value of row.slice(0, 4)) expect(Math.abs(value - 70)).toBeLessThanOrEqual(2)
    expect(row[4]).toBeGreaterThan(76)
    expect(Math.abs(row[7]! - 112)).toBeLessThanOrEqual(2)
  })
})

it('is in the guide', () => {
  const guide = readFileSync('docs/environments/clinic.md', 'utf8')
  const world = createWorld({})
  for (const id of [...Object.keys(CLINIC_EQUIPMENT), ...world.stations.map(({ id }) => id)])
    expect(guide).toContain(`\`${id}\``)
})
