import { describe, expect, it } from 'vitest'
import { Quaternion, Vector3 } from 'three'
import { build, CHAIN_Y } from '../../art/study/polymer-chain'
import {
  ADDED,
  bondAt,
  electronAt,
  FREE,
  JOINED,
  joins,
  kilograms,
  LEAN,
  PITCH,
  RESET,
  sizeAt,
  START,
  U,
  unitsAt,
  wayAt,
} from '../../art/study/polymer-chain-motion'
import model from '../../content/models/polymer-chain.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moments = Array.from({ length: 201 }, (_, i) => i / 200)

describe('the polymer chain', () => {
  it('has bonds and angles as measured', () => {
    // The repeat of the chain in a crystal of polyethylene is 2.55 ångströms long
    expect(PITCH).toBeCloseTo(2.55, 2)
    for (const { carbons, hydrogens } of [FREE, JOINED])
      hydrogens.forEach((h, i) => {
        const [x, y, z] = carbons[i < 2 ? 0 : 1]
        expect(Math.hypot(h[0] - x, h[1] - y, h[2] - z)).toBeCloseTo(1.09, 6)
      })
  })

  it('adds one unit after the other', () => {
    let units = START
    for (const phase of moments.filter((p) => p < RESET.from)) {
      expect(unitsAt(phase)).toBeGreaterThanOrEqual(units)
      expect(unitsAt(phase) - units).toBeLessThanOrEqual(1)
      units = unitsAt(phase)
      for (let i = 0; i < ADDED; i++) if (bondAt(phase, i) > 0) expect(wayAt(phase, i)).toBe(1)
    }
    expect(units).toBe(START + ADDED)
  })

  it('shows at each step what its text says', () => {
    expect(unitsAt(at('monomer'))).toBe(START)
    expect(wayAt(at('monomer'), 0)).toBe(0)
    expect(bondAt(at('opens'), 0)).toBeGreaterThan(0.1)
    expect(bondAt(at('opens'), 0)).toBeLessThan(0.9)
    expect(electronAt(at('opens'))).toBeGreaterThan(0.5)
    expect(unitsAt(at('grows'))).toBeGreaterThan(START)
    expect(unitsAt(at('chain'))).toBe(START + ADDED)
    expect(sizeAt(at('packed'))).toBe(1)
  })

  it('never lets a molecule fly back, and ends as it began', () => {
    const { pose, frames } = build('low')
    const poses = Array.from({ length: frames! + 1 }, (_, i) => pose!(i / frames!))
    poses.slice(1).forEach((now, i) => {
      for (const name of [...Array(ADDED).keys()].map((k) => `carbon-${k}`).concat('growing-end')) {
        const [a, b] = [poses[i]![name]!, now[name]!]
        const seen = Math.min(a.scale!.x, b.scale!.x)
        if (seen > 0.01) expect(a.position!.distanceTo(b.position!), `${name} ${i}`).toBeLessThan(0.02)
      }
    })
    for (const [name, one] of Object.entries(poses[0]!)) {
      expect(one.position!.distanceTo(poses.at(-1)![name]!.position!), name).toBeLessThan(1e-9)
      expect(one.scale!.x).toBeCloseTo(poses.at(-1)![name]!.scale!.x, 6)
    }
  })

  it('keeps molecules apart that are not bonded', () => {
    const { pose, frames } = build('high')
    const middle = (k: number) => new Vector3((k - (START + ADDED - 1) / 2) * PITCH * U, CHAIN_Y, 0)
    const lean = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), LEAN)
    const atoms = (position: Vector3, rotation: Quaternion, bond: number) =>
      (['carbons', 'hydrogens'] as const).flatMap((kind) =>
        JOINED[kind].map((point, n) => ({
          r: kind === 'carbons' ? 0.42 : 0.3,
          at: new Vector3(...point)
            .lerp(new Vector3(...FREE[kind][n]!), 1 - bond)
            .multiplyScalar(U)
            .applyQuaternion(rotation)
            .add(position),
        })),
      )
    const still = Array.from({ length: START }, (_, k) => atoms(middle(k), lean, 1))
    for (let f = 0; f / frames! < RESET.from; f++) {
      const phase = f / frames!
      const poses = pose!(phase)
      const all = [
        ...still,
        ...Array.from({ length: ADDED }, (_, i) => {
          const { position, rotation } = poses[`carbon-${i}`]!
          return atoms(position!, rotation!, bondAt(phase, i))
        }),
      ]
      all.forEach((one, i) =>
        all.slice(i + 1).forEach((other, k) => {
          for (const a of one)
            for (const b of other)
              expect(a.at.distanceTo(b.at) / U, `${i} and ${i + 1 + k} at ${phase}`).toBeGreaterThan(
                a.r + b.r,
              )
        }),
      )
    }
  })

  it('shows the free electron only between two joins', () => {
    for (let i = 0; i < ADDED; i++) {
      expect(electronAt(joins(i).from)).toBe(1)
      expect(electronAt((joins(i).near + joins(i).to) / 2)).toBe(0)
    }
  })

  it('gives the mass that its reading shows', () => {
    const [setting, reading] = [model.settings[0]!, model.readings[0]!]
    expect(reading.from).toBeCloseTo(kilograms(setting.min), 1)
    expect(reading.to).toBeCloseTo(kilograms(setting.max), 1)
  })
})
