import { expect, it, vi } from 'vitest'
import type { Content } from '../../src/app/content'
import { modelOf, settingOf, studyOf } from '../../src/app/place'
import { placeFor } from '../../src/env/registry'
import type { Course, Lesson } from '../../src/schema/content'

const content = {
  wing: async (id: string) => ({ id }),
  wingMedia: (src: string) => `wings/${src}`,
  journey: async (id: string) => {
    if (id === 'broken') throw new Error('No connection')
    return { id }
  },
  journeyMedia: (src: string) => `journeys/${src}`,
} as unknown as Content

const at = async (environment: object, place?: Lesson['place']) => {
  const setting = await settingOf(content, { environment } as Course, place)
  const { environment: room, bay, wing, journey, media } = placeFor(setting, { space: 'private' })
  return { room, bay, shows: (journey ?? wing)?.id, picture: media?.('media/a.webp') }
}
const history = { kind: 'history', variant: 'rivers', bay: 'giza' }

it('shows a history course its wing, and lets one lesson leave for a journey', async () => {
  expect(await at(history)).toEqual({
    room: 'museum',
    bay: 'giza',
    shows: 'rivers',
    picture: 'wings/media/a.webp',
  })
  expect(await at(history, { journey: 'nile', bay: 'aswan' })).toEqual({
    room: 'world-location',
    bay: 'aswan',
    shows: 'nile',
    picture: 'journeys/media/a.webp',
  })
})

it('starts at the globe when only the course names a bay, even one with the same id', async () => {
  expect((await at(history, { journey: 'nile' })).bay).toBeUndefined()
  const geography = { kind: 'geography', journey: 'nile', bay: 'giza' }
  expect((await at(geography, { journey: 'amazon' })).bay).toBeUndefined()
  expect((await at(geography)).bay).toBe('giza')
})

it('leaves the wing and the journey behind for a room by name', async () => {
  const meadow = { room: 'field-station', bay: 'meadow' } as const
  for (const environment of [history, { kind: 'geography', journey: 'nile', bay: 'giza' }])
    expect(await at(environment, meadow)).toEqual({
      room: 'field-station',
      bay: 'meadow',
      shows: undefined,
      picture: undefined,
    })
})

it('still gives a place when its file does not load', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(await at({ kind: 'geography', journey: 'broken' })).toMatchObject({ room: 'world-location' })
  // A lab in a history course that turns the globe still gets one.
  expect(await at(history, { journey: 'broken' })).toMatchObject({ room: 'world-location' })
  expect(warn).toHaveBeenCalledTimes(2)
  warn.mockRestore()
})

it('brings the study model of a lab or a lesson, and does without one that does not load', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const models = {
    model: async (id: string) => {
      if (id === 'broken') throw new Error('No connection')
      return { id, steps: [{ id: 'four', name: "Four o'clock" }] }
    },
    modelMedia: (id: string, file: string) => `models/media/${id}/${file}`,
  } as unknown as Content
  const lab = [
    { id: 'ruler', name: 'Ruler', equipment: 'ruler' },
    { id: 'pump', name: 'Pump', equipment: 'study-model', model: 'heart' },
  ]
  const study = await studyOf(models, lab)
  expect(study).toMatchObject({ id: 'pump', name: 'Pump', model: { id: 'heart' } })
  expect(study!.media('low.glbz')).toBe('models/media/heart/low.glbz')
  expect(study!.model.steps![0]!.name).toBe("Four o'clock")
  const quiet = await studyOf(models, [{ ...lab[1]!, stepNames: false }])
  expect(quiet!.model.steps![0]!.name).toBe('')
  const lesson = { steps: [{ type: 'text' }, { type: 'scene', model: 'heart' }] } as unknown as Lesson
  expect(modelOf(lesson)).toBe('heart')
  expect(await studyOf(models, modelOf(lesson))).toMatchObject({ id: 'heart', name: undefined })
  expect(await studyOf(models, 'broken')).toBeUndefined()
  // A lab cannot be done without its model, so it has to know.
  const lost = [{ id: 'pump', name: 'Pump', equipment: 'study-model', model: 'broken' }]
  await expect(studyOf(models, lost)).rejects.toThrow()
  expect(await studyOf(models, [{ id: 'ruler', name: 'Ruler', equipment: 'ruler' }])).toBeUndefined()
  warn.mockRestore()
})
