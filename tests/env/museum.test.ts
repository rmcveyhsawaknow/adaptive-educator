import { readFileSync } from 'node:fs'
import { Box3, Raycaster, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { WING } from '../../browser/fixtures/wing'
import { wingSchema } from '../../src/schema/content'
import { buildForm, FORM_IDS } from '../../src/env/museum/forms'
import { yearName, type Wing } from '../../src/env/museum/wing'
import { create, places } from '../../src/env/rooms/museum'
import { createWorld } from '../../src/env/rooms/museum.world'

describe('the museum', () => {
  it('is made from the wing alone', () => {
    const world = createWorld({ wing: WING, bay: 'room-2' })
    expect(world.station).toBe('room-2')
    expect(world.stations.map(({ id }) => id)).toEqual(WING.rooms.map(({ id }) => id))
    const exhibits = WING.rooms.flatMap((room) => room.exhibits.map(({ id }) => id))
    expect(world.things.map(({ id }) => id)).toEqual(expect.arrayContaining(exhibits))
  })

  it('is tested with a wing that the content check accepts', () => {
    expect(wingSchema.safeParse(WING).error?.issues).toBeUndefined()
  })

  it('opens without a wing', () => {
    expect(createWorld({}).things).toEqual([])
  })

  it('tells the timeline in words', () => {
    const world = createWorld({ wing: WING })
    expect(world.perform('inspect:room-1-timeline').message).toBe(
      '3100 BCE: First event. 79 CE: Second event. 1969: Third event.',
    )
    expect([-1, 1, 999, 1000].map(yearName)).toEqual(['1 BCE', '1 CE', '999 CE', '1000'])
  })

  it('lets an exhibit have the id of something on the wall', () => {
    const [room] = WING.rooms
    const exhibits = [{ ...room.exhibits[0], id: 'room-1-panel' }]
    const wing: Wing = { ...WING, rooms: [{ ...room, exhibits }] }
    const world = createWorld({ wing })
    expect(world.thing('room-1-panel').name).toBe(exhibits[0].name)
    expect(world.thing('wall-room-1-panel').name).toBe('wall panel')
  })

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('keeps %i plinths apart and in view', (count) => {
    const spots = places(count)
    expect(spots).toHaveLength(count)
    for (const [i, { x, z }] of spots.entries()) {
      expect(Math.abs(x)).toBeLessThan(1.8)
      for (const other of spots.slice(i + 1))
        expect(Math.max(Math.abs(x - other.x), Math.abs(z - other.z))).toBeGreaterThan(0.6)
    }
  })
})

it('has walls on both sides of every room', async () => {
  for (const bay of ['room-1', 'room-2', 'room-3']) {
    const request = { wing: WING, bay }
    const world = createWorld(request)
    const { scene, update, interaction } = await create({} as Parameters<typeof create>[0], request, world)
    const { eye } = interaction.views[bay]
    scene.updateMatrixWorld(true)
    update!({ delta: 0, elapsed: 0, reducedMotion: true })
    for (const side of [-1, 1]) {
      const toWall = new Vector3(side * 3.2, 0.5, -3).normalize()
      const hits = new Raycaster(eye, toWall).intersectObjects(
        scene.children.filter(({ visible }) => visible),
      )
      expect(hits[0]?.distance, `${bay} ${side}`).toBeLessThan(5)
    }
  }
})

describe('the shapes of exhibits', () => {
  it.each([...FORM_IDS, 'not-built-yet'])('%s stands on its plinth and fits it', (form) => {
    const { min, max } = new Box3().setFromObject(buildForm(form))
    expect(min.y).toBeGreaterThan(-0.01)
    expect(min.y).toBeLessThan(0.02)
    expect(max.y).toBeLessThan(0.6)
    expect(Math.max(max.x, -min.x)).toBeLessThan(0.3)
  })

  it('are in the guide for authors', () => {
    const guide = readFileSync('docs/environments/museum.md', 'utf8')
    for (const id of FORM_IDS) expect(guide).toContain(`\`${id}\``)
  })
})
