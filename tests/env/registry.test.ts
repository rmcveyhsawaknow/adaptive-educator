import { describe, expect, it } from 'vitest'
import sample from '../../content/courses/sample-fractions/course.json'
import clock from '../../content/models/wind-up-clock.json'
import { World } from '../../src/env/interaction/world'
import type { PlaceView } from '../../src/env/place-view'
import { EnvironmentGuide, placeFor, type Room, type Setting } from '../../src/env/registry'
import { shownAs } from '../../src/env/study/model'
import type { StudyModel } from '../../src/schema/content'

const inside = (environment: object, place?: Setting['place']) =>
  ({ course: { environment }, place }) as Setting

describe('placeFor', () => {
  it('places a course from its metadata alone', () => {
    expect(placeFor(inside(sample.environment), { space: 'private' }).environment).toBe('study-nook')
    expect(placeFor(inside({ kind: 'trade', bay: 'welding-booth' }), { space: 'shared' })).toEqual({
      environment: 'workshop',
      bay: 'welding-booth',
      variant: undefined,
    })
  })

  it('follows the learner for book work', () => {
    expect(placeFor(inside({ kind: 'book' }), { space: 'shared' }).environment).toBe('classroom')
    expect(placeFor(inside({ kind: 'book' }), { space: 'private' }).environment).toBe('study-nook')
  })

  it('lets a lesson or lab move within the course theme', () => {
    const setting = inside({ kind: 'history', variant: 'egypt', bay: 'entrance' }, { bay: 'tomb' })
    expect(placeFor(setting, { space: 'private' })).toEqual({
      environment: 'museum',
      variant: 'egypt',
      bay: 'tomb',
    })
  })

  it('passes on the grade band, so people in the room can match it', () => {
    const course = { environment: { kind: 'book' as const }, gradeBand: '9-12' as const }
    expect(placeFor({ course }, { space: 'shared' })).toMatchObject({ gradeBand: '9-12' })
  })

  it('goes to a room that is asked for by name', () => {
    const outdoors = inside({ kind: 'science', room: 'field-station', bay: 'meadow' })
    expect(placeFor(outdoors, { space: 'shared' })).toMatchObject({
      environment: 'field-station',
      bay: 'meadow',
    })
    const lab = { ...outdoors, place: { room: 'science-lab' as const } }
    // The meadow is not in the science lab.
    expect(placeFor(lab, { space: 'shared' })).toMatchObject({ environment: 'science-lab', bay: undefined })
    const trip = inside(
      { kind: 'science', bay: 'circuit-bench' },
      { room: 'field-station', bay: 'outcrop' },
    )
    expect(placeFor(trip, { space: 'shared' })).toMatchObject({
      environment: 'field-station',
      bay: 'outcrop',
    })
  })

  it('sends an unknown kind to the study nook', () => {
    expect(placeFor(inside({ kind: 'space-station' }), { space: 'shared' }).environment).toBe('study-nook')
  })
})

describe('EnvironmentGuide', () => {
  const thing = (id: string, station: string) => ({ id, name: id, station, about: `${id}.` })
  const nook: Room = {
    world: async () => ({
      createWorld: () =>
        new World({
          stations: ['desk', 'shelf'].map((id) => ({ id, name: id })),
          things: [thing('lamp', 'desk'), thing('book', 'shelf')],
        }),
    }),
    scene: () => Promise.reject(new Error('not needed here')),
  }
  const start = () => {
    const view = {
      shown: null as { world: World } | null,
      show: async (place: { world: World }) => {
        view.shown = place
        view.showings++
        return true
      },
      showings: 0,
      setCalm: (_: unknown, calm = false) => void (view.calm = calm),
      calm: false,
    }
    const guide = new EnvironmentGuide(
      view as unknown as PlaceView,
      () => ({ space: 'private' }),
      () => {},
      { 'study-nook': nook },
    )
    return { view, guide }
  }

  it('keeps the room for the next activity, but not what the last one had open or hidden', async () => {
    const { view, guide } = start()
    await guide.enter(inside({ kind: 'book' }))
    const { world } = view.shown!
    world.pointAt('book')
    world.setHidden('lamp', true)
    await guide.enter(inside({ kind: 'book' }))
    expect(view.shown!.world).toBe(world)
    expect([world.station, world.focus, world.isHidden('lamp'), world.tidied]).toEqual([
      'desk',
      null,
      false,
      1,
    ])
  })

  it('never touches a lab that is still going on', async () => {
    const { view, guide } = start()
    const lab = { ...inside({ kind: 'book' }), visit: { id: 'one', arrived: () => {} } }
    await guide.enter(lab)
    view.shown!.world.perform('travel:shelf')
    await guide.enter(lab)
    expect(view.shown!.world.station).toBe('shelf')
  })

  it('opens the room anew when the model comes without the names of its steps', async () => {
    const { view, guide } = start()
    const study = (stepNames?: false) => ({
      ...inside({ kind: 'book' }),
      study: {
        id: 'clock',
        model: shownAs(clock as StudyModel, { stepNames }),
        media: (file: string) => file,
      },
    })
    await guide.enter(study())
    const { world } = view.shown!
    await guide.enter(study())
    expect(view.shown!.world).toBe(world)
    await guide.enter(study(false))
    expect(view.shown!.world).not.toBe(world)
  })

  it('turns movement down for an assessment in the same room, without showing it again', async () => {
    const { view, guide } = start()
    await guide.enter(inside({ kind: 'book' }))
    await guide.enter({ ...inside({ kind: 'book' }), calm: true })
    expect([view.calm, view.showings]).toEqual([true, 1])
    await guide.enter(inside({ kind: 'book' }))
    expect([view.calm, view.showings]).toEqual([false, 1])
  })
})
