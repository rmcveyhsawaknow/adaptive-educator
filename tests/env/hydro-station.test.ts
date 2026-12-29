import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { DESIGN, runTest, station, type Design } from '../../src/env/rigs/hydro'
import { createWorld } from '../../src/env/rooms/hydro-station.world'
import * as plan from '../content/engineering-station'

const as = (change: Partial<Design> = {}) => station({ ...DESIGN, ...change })
const tested = (test: string, change: Partial<Design> = {}) =>
  runTest({ ...DESIGN, ...change }, as(change), test).result

describe('the capstone station', () => {
  it('has the numbers of the engineering courses', () => {
    const s = as()
    const pairs: [number, number][] = [
      [s.drop, plan.levelChange],
      [s.hours, 6],
      [s.refill, plan.refillHours],
      [s.speed, plan.generatingSpeed],
      [s.netHead, plan.netHead],
      [s.pumpHead, plan.pumpHead],
      [s.extraHead, plan.hammer],
      [s.pressure, plan.highestPressure / 1e6],
      [s.wallStress, plan.hoopStress / 1e6],
      [s.bendPush, plan.bendForce / 1e6],
      [s.rpm, plan.rpm],
      [s.shaftOut, plan.shaftPowerGenerating / 1e6],
      [s.shaftIn, plan.shaftPowerPumping / 1e6],
      [s.torque, plan.torque / 1e6],
      [s.shaftStress, plan.shaftStress / 1e6],
      [s.suctionThere, plan.suctionHeadAvailable],
      [s.suctionNeeded, plan.suctionHeadNeeded],
      [s.leak, plan.sealLeak],
      [s.currentOut, plan.machineCurrent],
      [s.currentIn, plan.pumpingCurrent],
      [s.heat, plan.machineHeat / 1e6],
      [s.cooling, plan.coolingFlow],
      [s.toGrid, plan.gridOutput / 1e6],
      [s.fromGrid, plan.gridInput / 1e6],
      [s.energyOut, plan.energyOut / 1e6],
      [s.energyIn, plan.energyIn / 1e6],
      [s.roundTrip, 100 * plan.roundTrip],
      [s.waterStart, plan.waterStart],
      [s.machineStart, plan.machineStart],
      [s.overspeed, plan.overspeedAtMost],
      [s.slidingSafety, plan.slideSafety],
      [s.slopeSafety, plan.slopeSafety],
      [s.seepage, plan.seepage * 1000],
      [3 - s.freeboard, plan.spillwayDepth],
    ]
    pairs.forEach(([ours, theirs], i) =>
      expect(Math.abs(ours / theirs - 1), `number ${i}: ${ours}, ${theirs}`).toBeLessThan(0.002),
    )
  })

  it('carries a choice of one discipline to the others', () => {
    const narrow = as({ diameter: 2.2 })
    expect(narrow.toGrid).toBeLessThan(as().toGrid - 2)
    expect(narrow.shaftOut).toBeLessThan(as().shaftOut - 2)
    expect(narrow.extraHead).toBeGreaterThan(100)
    expect(as({ damHeight: 34 }).hours).toBeCloseTo(9, 1)
    expect(as({ poles: 14 }).suctionNeeded).toBeGreaterThan(as().suctionThere)
    expect(as({ rating: 90 }).overspeed).toBeLessThan(as().overspeed)
  })

  it('passes its tests as planned, and fails them with a worse design', () => {
    for (const test of ['lost-grid', 'stuck-sensor', 'storm', 'full-day'])
      expect(tested(test), test).toBe('held')
    // Fast gates burst the pipe, and slow ones let the machine run away.
    expect(as({ gates: 4 }).extraHead).toBeGreaterThan(160)
    expect(tested('lost-grid', { gates: 3 })).toBe('failed')
    expect(tested('lost-grid', { gates: 14 })).toBe('failed')
    expect(tested('lost-grid', { trip: 'overspeed-only' })).toBe('failed')
    expect(tested('stuck-sensor', { sensors: 'one-sensor' })).toBe('failed')
    expect(tested('full-day', { poles: 14 })).toBe('failed')
    expect(tested('full-day', { rating: 50 })).toBe('failed')
    expect(tested('full-day', { seepage: 3 })).toBe('failed')
    expect(tested('full-day', { slope: 1.5 })).toBe('failed')
    expect(tested('full-day', { shaft: 0.45 })).toBe('failed')
    expect(tested('full-day', { flow: 12 })).toBe('failed')
  })

  it('never calls a number too far that its screen shows as within the limit', () => {
    for (let damHeight = 24; damHeight <= 40; damHeight++)
      for (let flow = 10; flow <= 50; flow += 2)
        for (const diameter of [2, 2.1, 2.7, 3, 5]) {
          const d = { ...DESIGN, damHeight, flow, diameter }
          const { note } = runTest(d, station(d), 'full-day')
          expect(note).not.toContain('at 100% of its rating')
          expect(runTest(d, station(d), 'lost-grid').note).not.toMatch(/1\.70 times its speed, over/)
          expect(
            Object.values(station(d)).every((one) => typeof one === 'function' || Number.isFinite(one)),
          ).toBe(true)
        }
  })
})

describe('the room', () => {
  const open = (materials?: Parameters<typeof createWorld>[0]['materials']): World =>
    createWorld({ bay: 'pipe-tunnel', materials })

  it('tells what a change does at the other stations', () => {
    const world = open()
    world.pointAt('pressure-pipe')
    const { message } = world.set('pressure-pipe', 'pipe-width', 2.4)
    expect(message).toMatch(
      /Elsewhere: .*at the station board, power to the grid 49\.\d MW, before 50\.9 MW, which is too far/,
    )
    expect(Number(world.value('motor-generator', 'power'))).toBeLessThan(50.5)
    expect(world.value('station-board', 'grid-power')).toBeLessThan(50.5)
  })

  it('names what goes too far first', () => {
    const world = open()
    world.perform('travel:generator-hall')
    world.pointAt('motor-generator')
    expect(world.set('motor-generator', 'poles', 14).message).toMatch(
      /Elsewhere: at the pump-turbine, suction head needed 55\.\d m, before 34\.3 m, which is too far/,
    )
  })

  it('starts as a lab sets it, and keeps the plan for what the lab leaves out', () => {
    const world = open([
      { id: 'pipe', name: 'Pipe', equipment: 'pressure-pipe', values: { 'pipe-width': 2.4 } },
      { id: 'dam', name: 'Dam', equipment: 'earth-dam', values: { leak: 3 } },
    ])
    expect(world.value('pipe', 'pipe-width')).toBe(2.4)
    expect(world.value('dam', 'alarm')).toBe(true)
    expect(world.value('dam', 'gross-head')).toBe(200)
    const odd = open([
      { id: 'pipe', name: 'Pipe', equipment: 'pressure-pipe', values: { 'pipe-width': 0 } },
      { id: 'machine', name: 'Machine', equipment: 'motor-generator', values: { poles: 15 } },
    ])
    expect(odd.value('pipe', 'pipe-width')).toBe(2)
    expect(odd.value('machine', 'poles')).toBe(16)
  })
})
