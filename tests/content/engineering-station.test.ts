import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as station from './engineering-station'

// Prettier pads the cells of a table, so runs of spaces count as one.
const page = readFileSync(
  new URL('../../docs/content/engineering-convergence.md', import.meta.url),
  'utf8',
).replace(/ {2,}/g, ' ')
const s = station
const c = station.chosen

/** The row of the second table with this name. */
const row = (name: string) => page.split('\n').find((line) => line.startsWith(`| ${name} |`)) ?? ''
const mega = (value: number, digits = 1) => (value / 1e6).toFixed(digits)
const whole = (value: number) => Math.round(value).toLocaleString('en-US')

const rows: [string, string[]][] = [
  ['Speed of the water in the pipe', [`${s.generatingSpeed.toFixed(2)} m/s`]],
  [
    'Head lost in the pipe',
    [
      `${s.pipeLoss(c.generatingFlow).toFixed(1)} m generating`,
      `${s.pipeLoss(c.pumpingFlow).toFixed(1)} m pumping`,
    ],
  ],
  ['Head at the machine', [`${whole(s.netHead)} m generating`, `${whole(s.pumpHead)} m pumping`]],
  [
    'Power in the water',
    [`${mega(s.waterPowerGenerating)} MW generating`, `${mega(s.waterPowerPumping)} MW pumping`],
  ],
  [
    'Power on the shaft',
    [`${mega(s.shaftPowerGenerating)} MW generating`, `${mega(s.shaftPowerPumping)} MW pumping`],
  ],
  ['Power at the generator', [`${mega(s.generatorOutput)} MW out`, `${mega(s.motorInput)} MW in`]],
  ['Power at the grid', [`${mega(s.gridOutput)} MW out`, `${mega(s.gridInput)} MW in`]],
  ['Water stored', [`${whole(s.volume)} m³`, `${s.levelChange.toFixed(1)} m of level`]],
  ['Time to refill', [`${s.refillHours.toFixed(1)} h`]],
  ['Energy', [`${mega(s.energyOut, 0)} MWh out`, `${mega(s.energyIn, 0)} MWh in`]],
  ['Round trip', [`${whole(s.roundTrip * 100)}%`]],
  ['Turning speed', [`${s.rpm} rpm`, `${s.turnsPerSecond.toFixed(1)} turns`]],
  ['Torque on the shaft', [`${mega(s.torque, 2)} MN·m`]],
  ['Shear stress in the shaft', [`${mega(s.shaftStress, 0)} MPa`]],
  ['Specific speed of the pump', [`| ${whole(s.specificSpeed)} |`]],
  ['Pressure wave in the pipe', [`${whole(s.waveSpeed)} m/s`, `${s.waveReturn.toFixed(2)} s`]],
  [
    'Extra head when the gates close',
    [`${whole(s.hammer)} m in ${c.gateClosing} s`, `${whole(s.hammerIfSudden)} m if sudden`],
  ],
  ['Highest head at the machine', [`${whole(s.highestHead)} m,`, `${mega(s.highestPressure, 2)} MPa`]],
  ['Stress in the pipe wall', [`${mega(s.hoopStress, 0)} MPa`, `${s.pipeSafety.toFixed(1)} below yield`]],
  [
    'Suction head',
    [`${s.suctionHeadAvailable.toFixed(1)} m there`, `${s.suctionHeadNeeded.toFixed(1)} m needed`],
  ],
  ['Water starting time', [`${s.waterStart.toFixed(2)} s`]],
  ['Machine starting time', [`${s.machineStart.toFixed(1)} s`, `${whole(s.inertia / 1000)},000 kg·m²`]],
  [
    'Overspeed when the grid is lost',
    [
      `${s.overspeed.toFixed(2)} to ${s.overspeedAtMost.toFixed(2)} times`,
      `${Math.round((s.overspeed * s.rpm) / 10) * 10} to ${Math.round((s.overspeedAtMost * s.rpm) / 10) * 10} rpm`,
    ],
  ],
  ['Leak past the runner seals', [`${s.sealLeak.toFixed(2)} m³/s`]],
  ['Out-of-balance force', [`${whole(s.balanceForce / 1000)} kN`]],
  [
    'Current',
    [
      `${whole(s.machineCurrent)} A generating`,
      `${whole(s.pumpingCurrent)} A pumping`,
      `${whole(s.gridCurrent)} A to the grid`,
    ],
  ],
  [
    'Relay current',
    [`${s.relayCurrent.toFixed(2)} A generating`, `${s.relayCurrentPumping.toFixed(2)} A pumping`],
  ],
  ['Speed for “too fast”', [`${s.rpm * c.tooFast} rpm`]],
  ['Relay trips at', [`${s.relayTripsAt.toFixed(1)} A`]],
  ['Heat to carry away', [`${mega(s.machineHeat, 2)} MW`, `${s.coolingFlow.toFixed(1)} kg/s`]],
  ['Water against 1 m of dam', [`${mega(s.waterPush, 2)} MN`, `${s.waterPushHeight.toFixed(1)} m above`]],
  ['Weight of 1 m of dam', [`${mega(s.damWeight)} MN`, `${whole(s.damBase)} m |`]],
  ['Uplift under 1 m of dam', [`${mega(s.uplift)} MN`]],
  ['Safety against sliding', [`| ${s.slideSafety.toFixed(1)} |`]],
  ['Safety of the dry downstream slope', [`| ${s.slopeSafety.toFixed(2)} |`]],
  [
    'Seepage through the dam',
    [`${(s.seepage * 1000).toFixed(1)} L/s,`, `alarm at ${(s.seepageAlarm * 1000).toFixed(1)} L/s`],
  ],
  ['Storm flow', [`${s.stormFlow.toFixed(2)} m³/s`, `${s.spillwayDepth.toFixed(2)} m over`]],
  ['Freeboard', [`${s.freeboard.toFixed(1)} m`]],
  ['Push of the pipe bend', [`${mega(s.bendForce)} MN`]],
  ['Moment in each crane girder', [`${mega(s.craneMoment, 2)} MN·m`]],
  ['Wind on one wire', [`${whole(s.windPressure)} Pa`, `${(s.wireWind / 1000).toFixed(1)} kN`]],
  ['Level closing error allowed', [`${whole(s.levelError)} mm`]],
  [
    'Pressure sensor',
    [
      `${(s.signalAt(s.staticHeadAtMachine) * 1000).toFixed(1)} mA at ${whole(s.staticHeadAtMachine)} m`,
      `${(s.signalAt(s.highestHead) * 1000).toFixed(1)} mA at ${whole(s.highestHead)} m`,
    ],
  ],
  ['Smallest step the controller sees', [`${s.smallestStep.toFixed(2)} m`]],
  ['Speed sensor', [`${s.toothRate} pulses`]],
]

describe('the shared station of the engineering courses', () => {
  it.each(rows)('has the calculated numbers on the page: %s', (name, parts) => {
    for (const part of parts) expect(row(name)).toContain(part)
  })

  it('checks every row of the page', () => {
    const table = page.split('### What follows')[1]!.split('### Closing the gates')[0]!
    const names = table
      .split('\n')
      .filter((line) => line.startsWith('| ') && !/^\| (Name|-)/.test(line))
      .map((line) => line.split('|')[1]!.trim())
    expect(names).toEqual(rows.map(([name]) => name))
  })

  it('meets what the town asks for and keeps every limit', () => {
    expect(s.gridOutput).toBeGreaterThanOrEqual(c.homes * c.eveningPowerPerHome * 1000)
    expect(s.refillHours).toBeLessThan(8)
    expect(s.roundTrip).toBeGreaterThan(0.7)
    expect(s.suctionHeadAvailable).toBeGreaterThan(s.suctionHeadNeeded)
    expect(s.overspeedAtMost).toBeLessThan(c.overspeedLimit)
    expect(c.tooFast).toBeLessThan(s.overspeed)
    expect(c.rotorStress * c.overspeedLimit ** 2).toBeLessThan((2 / 3) * c.rotorYield)
    expect(s.shaftStress).toBeLessThan(c.shaftStressAllowed)
    expect(s.machineStart / s.waterStart).toBeGreaterThan(5)
    expect(s.generatorOutput / c.powerFactor).toBeLessThan(c.ratedPower)
    expect(s.motorInput / c.powerFactor).toBeLessThan(c.ratedPower)
    expect(s.spillwayDepth).toBeLessThan(s.freeboard)
    expect(s.highestHead).toBeLessThan(c.pressureRange)
    expect(c.gateClosing).toBeGreaterThan(s.waveReturn)
  })

  it('gives every course something to receive or to hand on, and only links courses', () => {
    const rows = [...page.matchAll(/^\| (#\d+|Every course)[^|]*\| (#\d+|Every course)[^|]*\|/gm)]
    const courses = [...range(645, 661), ...range(663, 669), 672].map((n) => `#${n}`)
    const named = new Set(rows.flatMap(([, from, to]) => [from!, to!]))
    named.delete('Every course')
    expect([...named].sort()).toEqual(courses)
    for (const course of courses.slice(1, -1))
      expect(
        rows.some(([, from]) => from === course),
        `${course} hands nothing on`,
      ).toBe(true)
  })
})

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
