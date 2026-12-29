import { readdirSync, readFileSync } from 'node:fs'
import { BufferAttribute, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { buildSiteForm, clearOf, TALLEST, usualHeight } from '../../src/env/places/forms.ts'
import { footprint, GRID, levelGround, SURFACE } from '../../src/env/places/ground.ts'
import { isOpen, type Journey, type Site } from '../../src/env/places/journey.ts'

/** Builds the ground as a room draws it. */
function draw(land: ReturnType<typeof levelGround>): Mesh {
  const ground = new PlaneGeometry(GRID.size, GRID.size, GRID.parts, GRID.parts).rotateX(-Math.PI / 2)
  const position = ground.getAttribute('position') as BufferAttribute
  for (let i = 0; i < position.count; i++) position.setY(i, land.height(position.getX(i), position.getZ(i)))
  const mesh = new Mesh(ground, new MeshBasicMaterial())
  mesh.updateMatrixWorld()
  return mesh
}

/** How far each thing of a site is above and below the ground at its corners, sides and middle. */
function gaps(site: Site, seed: number) {
  const things = [...(site.scenery ?? []), ...site.points].map(({ form, x, z, height }) => {
    const tall = Math.min(height ?? usualHeight(form), TALLEST)
    const object = buildSiteForm(form, tall)
    object.position.set(x, 0, -Math.min(clearOf(z, tall), 80))
    new Group().add(object).updateMatrixWorld()
    return { form, tall, object }
  })
  const land = levelGround(
    seed,
    site.water,
    things.map(({ object }) => footprint(object)),
  )
  const mesh = draw(land)
  /** What carries a thing: the ground, or the surface of a sea or a lake where that is higher. */
  const carrier = ({ x, y, z }: Vector3) =>
    isOpen(site.water) && -z >= SURFACE.near ? Math.max(y, SURFACE.height) : y
  return things.flatMap(({ form, tall, object }) => {
    const at = footprint(object)
    const bottom = land.under(at)
    const sides = [-0.5, 0, 0.5]
    return sides.flatMap((sx) =>
      sides.map((sz) => {
        const from = new Vector3(at.x + sx * at.wide, 200, at.z + sz * at.deep)
        const [hit] = new Raycaster(from, new Vector3(0, -1, 0)).intersectObject(mesh)
        return { form, tall, above: hit ? bottom - carrier(hit.point) : 0 }
      }),
    )
  })
}

const folder = new URL('../../content/journeys/', import.meta.url)
const sites = readdirSync(folder)
  .filter((file) => file.endsWith('.json'))
  .flatMap((file) => {
    const journey = JSON.parse(readFileSync(new URL(file, folder), 'utf8')) as Journey
    // The room uses the place of a location in its journey for the shape of the hills.
    return journey.locations.flatMap(({ id, site }, i) => (site ? [{ id, site, seed: i + 1 }] : []))
  })

describe('the ground of a site', () => {
  it('has sites to look at', () => expect(sites.length).toBeGreaterThan(1))

  it.each(sites)('carries everything at $id', ({ site, seed }) => {
    for (const { form, above } of gaps(site, seed))
      expect(above, `${form} hangs in the air`).toBeLessThan(0.01)
  })

  it.each([1, 2, 3, 4, 5])('carries the largest forms far away, with hills %i', (seed) => {
    const site = {
      land: 'desert',
      points: [
        { id: 'a', form: 'pyramid', x: 16, z: 76, height: 30 },
        { id: 'b', form: 'pyramid', x: -40, z: 80, height: 45 },
        { id: 'c', form: 'mountain', x: 60, z: 70 },
        { id: 'd', form: 'temple', x: -10, z: 60 },
      ],
    } as unknown as Site
    for (const { form, tall, above } of gaps(site, seed)) {
      expect(above, `${form} hangs in the air`).toBeLessThan(0.01)
      expect(above, `${form} is buried`).toBeGreaterThan(-tall / 8)
    }
  })

  it.each([1, 2, 3, 4, 5, 6])('levels hollows and the flat ground beside a hill, with hills %i', (seed) => {
    const points = [
      { id: 'a', form: 'pyramid', x: 45, z: 60, height: 30 },
      { id: 'b', form: 'house', x: 30, z: 30, height: 4 },
      { id: 'c', form: 'temple', x: -50, z: 65 },
    ]
    for (const water of [undefined, 'river'])
      for (const { form, tall, above } of gaps({ land: 'grass', water, points } as unknown as Site, seed)) {
        expect(above, `${form} hangs in the air`).toBeLessThan(0.01)
        expect(above, `${form} is buried`).toBeGreaterThan(-tall / 8)
      }
  })

  it.each([1, 2, 3, 4, 5, 6])('keeps the land below the water, with hills %i', (seed) => {
    const near = [
      { x: 45, z: -40, wide: 30, deep: 30 },
      { x: 55, z: -30, wide: 6, deep: 5 },
      { x: -60, z: -26, wide: 20, deep: 8 },
    ]
    const [river, sea] = (['river', 'sea'] as const).map((water) => levelGround(seed, water, near))
    for (let x = -120; x <= 120; x += 5) {
      for (const z of [-15, -20]) expect(river!.height(x, z)).toBeLessThan(0.03)
      for (const z of [-46, -50, -80]) expect(sea!.height(x, z)).toBeLessThan(-0.3)
    }
  })

  it.each([1, 2, 3, 4, 5, 6])('carries homes in the water and at its edge, with hills %i', (seed) => {
    // One at a time, because neighbors share their level.
    for (const water of ['sea', 'lake'])
      for (const x of [-75, -45, -10, 20, 60, 75])
        for (const z of [28, 34, 38, 42, 60])
          for (const form of ['stilt-house', 'canoe']) {
            const points = [{ id: 'a', form, x, z }]
            for (const { above } of gaps({ land: 'grass', water, points } as unknown as Site, seed)) {
              expect(above, `${form} at ${x}, ${z} hangs in the air`).toBeLessThan(0.01)
              expect(above, `${form} at ${x}, ${z} is buried`).toBeGreaterThan(-0.5)
            }
          }
  })

  it.each([1, 2, 3, 4, 5, 6])('never sinks a canoe near the shore, with hills %i', (seed) => {
    for (const water of ['sea', 'lake'] as const)
      for (let z = 30; z <= 60; z++)
        for (const x of [-30, 5, 20]) {
          const canoe = { x, z: -z, wide: 5.6, deep: 0.9 }
          expect(levelGround(seed, water, [canoe]).under(canoe)).toBeGreaterThanOrEqual(-0.3)
        }
  })

  it('lets a boat float on the sea', () => {
    const boat = { x: 55, z: -50, wide: 4, deep: 2 }
    expect(levelGround(1, 'sea', [boat, { x: 55, z: -30, wide: 6, deep: 5 }]).under(boat)).toBe(-0.3)
  })
})
