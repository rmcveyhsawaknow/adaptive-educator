import { describe, expect, it } from 'vitest'
import { GamepadReader, keyCommand, type PadState } from '../../src/env/interaction/input'

function pad(pressed: number[], axes = [0, 0, 0, 0]): PadState {
  return { buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: pressed.includes(i) })), axes }
}

describe('keyCommand', () => {
  it('maps arrows, and looks around with shift', () => {
    expect(keyCommand({ key: 'ArrowRight', shiftKey: false })).toEqual({ type: 'next' })
    expect(keyCommand({ key: 'ArrowRight', shiftKey: true })?.type).toBe('look')
    expect(keyCommand({ key: '+', shiftKey: true })).toMatchObject({ type: 'zoom' })
    expect(keyCommand({ key: 'Tab', shiftKey: false })).toBeNull()
  })
})

describe('GamepadReader', () => {
  it('acts once for each press, however long it is held', () => {
    const reader = new GamepadReader()
    expect(reader.read(pad([0]), 0.016)).toEqual([{ type: 'act' }])
    expect(reader.read(pad([0]), 0.016)).toEqual([])
    expect(reader.read(pad([]), 0.016)).toEqual([])
    expect(reader.read(pad([0]), 0.016)).toEqual([{ type: 'act' }])
  })

  it('looks around with the right stick and ignores drift', () => {
    const reader = new GamepadReader()
    expect(reader.read(pad([], [0, 0, 0.1, -0.1]), 0.5)).toEqual([])
    const [look] = reader.read(pad([], [0, 0, 1, 0]), 0.5)
    expect(look).toMatchObject({ type: 'look', yaw: -0.6 })
  })
})
