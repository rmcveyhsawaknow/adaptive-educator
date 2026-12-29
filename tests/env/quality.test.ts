import { describe, expect, it } from 'vitest'
import { FrameGovernor, pickTier, type DeviceCapability } from '../../src/env/core/quality'

const laptop: DeviceCapability = { cores: 8, memoryGB: 8, touch: false, maxTextureSize: 16384 }

function run(governor: FrameGovernor, frameMs: number, seconds: number) {
  for (let t = 0; t < seconds * 1000; t += frameMs) governor.sample(frameMs)
  return governor.tier
}

describe('pickTier', () => {
  it('starts high only on a capable computer', () => {
    expect(pickTier(laptop)).toBe('high')
    expect(pickTier({ ...laptop, cores: 4 })).toBe('medium')
    expect(pickTier({ ...laptop, touch: true })).toBe('medium')
  })

  it('starts low on a weak device', () => {
    expect(pickTier({ ...laptop, cores: 2 })).toBe('low')
    expect(pickTier({ ...laptop, memoryGB: 2, touch: true })).toBe('low')
    expect(pickTier({ ...laptop, maxTextureSize: 2048 })).toBe('low')
  })

  it('starts in the middle when the browser hides the hardware', () => {
    expect(pickTier({ touch: false, maxTextureSize: 16384 })).toBe('medium')
  })
})

describe('FrameGovernor', () => {
  it('steps down one tier at a time when frames are slow, and stops at low', () => {
    const governor = new FrameGovernor('high')
    expect(run(governor, 50, 2)).toBe('medium')
    expect(run(governor, 50, 2.1)).toBe('low')
    expect(run(governor, 50, 20)).toBe('low')
  })

  it('accepts a steady 30 frames per second', () => {
    expect(run(new FrameGovernor('high'), 1000 / 30, 30)).toBe('high')
  })

  it('ignores a single long frame', () => {
    const governor = new FrameGovernor('high')
    governor.sample(900)
    expect(run(governor, 16.7, 10)).toBe('high')
  })

  it('raises the tier after a sustained fast spell', () => {
    const governor = new FrameGovernor('medium')
    expect(run(governor, 16.7, 4)).toBe('medium')
    expect(run(governor, 16.7, 6)).toBe('high')
  })

  it('does not return to a tier that was too slow', () => {
    const governor = new FrameGovernor('high')
    run(governor, 50, 2)
    expect(run(governor, 16.7, 60)).toBe('medium')
  })
})

it('makes the study model lighter before the whole picture gets worse', () => {
  const governor = new FrameGovernor('high')
  let spare = 2
  const lighten = () => spare-- > 0
  const run = (seconds: number) => {
    for (let t = 0; t < seconds * 1000; t += 50) governor.sample(50, lighten)
  }
  run(4)
  expect([spare, governor.tier]).toEqual([0, 'high'])
  run(2.1)
  expect(governor.tier).toBe('medium')
})
