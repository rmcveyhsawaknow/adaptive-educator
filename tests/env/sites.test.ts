import { readFileSync } from 'node:fs'
import { Box3 } from 'three'
import { describe, expect, it } from 'vitest'
import { NAMED_ROOMS } from '../../src/engine/environment'
import type { Site } from '../../src/env/equipment/site'
import type { InteractiveEnvironment } from '../../src/env/interaction/interactive'
import { ROOMS } from '../../src/env/registry'

// What holds for each room that a course asks for by name.

/** Equipment that a room has only when a lab asks for it, and why. */
const ONLY_FOR_LABS: Record<string, string[]> = {}

const still = { delta: 0, elapsed: 0, reducedMotion: true }
describe.each(NAMED_ROOMS)('the room %s', (name) => {
  const load = async (materials?: { id: string; name: string; equipment: string }[]) => {
    const module = (await ROOMS[name]!.world()) as Site
    const world = module.createWorld({ materials })
    const { create } = await ROOMS[name]!.scene()
    const scene = (await create({} as never, { materials }, world)) as InteractiveEnvironment
    return { module, world, scene, objects: scene.interaction.objects }
  }
  const own = (module: Site) => Object.keys(module.own)

  it('has all its equipment, with a model for each, and keeps the tools apart', async () => {
    const { module, world, objects } = await load()
    const kinds = new Set([
      ...world.things.map(({ equipment }) => equipment),
      ...(ONLY_FOR_LABS[name] ?? []),
    ])
    expect(own(module).filter((id) => !kinds.has(id))).toEqual([])
    const all = world.things.map(({ id, movable }) => {
      const object = objects[id]!
      object.updateWorldMatrix(true, true)
      return { id, movable, name: object.name, box: new Box3().setFromObject(object) }
    })
    expect(all.filter(({ name }) => name === 'plain-box')).toEqual([])
    const tools = all.filter(({ movable }) => movable)
    const overlaps = tools.flatMap((one, i) =>
      tools
        .slice(i + 1)
        .filter((other) => one.box.clone().expandByScalar(-0.002).intersectsBox(other.box))
        .map((other) => `${one.id} and ${other.id}`),
    )
    expect(overlaps).toEqual([])
    // What does not fit on its bench would lie on the floor.
    expect(tools.filter(({ box }) => box.min.y < 0.1).map(({ id }) => id)).toEqual([])
  })

  it('opens with two of everything, and follows a change of every setting', async () => {
    const { module } = await load()
    const kinds = own(module)
    const { world, scene } = await load(
      kinds.flatMap((kind) =>
        ['a', 'b'].map((n) => ({ id: `${n}-${kind}`, name: `${n} ${kind}`, equipment: kind })),
      ),
    )
    for (const { id, controls = [] } of world.things)
      for (const control of controls) {
        if (control.type === 'number') world.preset(id, control.property, control.max)
        if (control.type === 'choice') world.preset(id, control.property, control.options.at(-1)!.value)
        if (control.type === 'switch') world.preset(id, control.property, true)
      }
    world.changed()
    expect(() => scene.update!(still)).not.toThrow()
    expect(() => scene.update!({ delta: 0.1, elapsed: 0.1, reducedMotion: false })).not.toThrow()
  })

  it('is in the guide for course authors', async () => {
    const { module, world } = await load()
    const guide = readFileSync(`docs/environments/${name}.md`, 'utf8')
    for (const id of [...own(module), ...world.stations.map((station) => station.id)])
      expect(guide).toContain(`\`${id}\``)
  })
})
