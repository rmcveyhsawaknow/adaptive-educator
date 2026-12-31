import {
  BoxGeometry,
  Color,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PointLight,
  Raycaster,
  Scene,
} from 'three'
import { describe, expect, it } from 'vitest'
import { Backdrop, keepWithoutRoom } from '../../src/env/interaction/backdrop'
import { World } from '../../src/env/interaction/world'

const box = () => new Mesh(new BoxGeometry(), new MeshBasicMaterial())

function room() {
  const world = new World({
    stations: [
      { id: 'desk', name: 'desk' },
      { id: 'bench', name: 'bench' },
    ],
    things: [
      { id: 'cup', name: 'cup', about: 'A cup.', station: 'desk', movable: true },
      { id: 'saw', name: 'saw', about: 'A saw.', station: 'bench' },
    ],
  })
  const scene = new Scene()
  scene.background = new Color(0x123456)
  scene.fog = new Fog(0x123456)
  const [wall, handle, cup, saw, table, slab] = [box(), box(), new Group(), box(), box(), box()]
  cup.add(handle)
  // The cup stands on something that is part of the room.
  wall.add(cup)
  const lamp = new PointLight()
  scene.add(wall, saw, lamp, keepWithoutRoom(table), keepWithoutRoom(slab, 'desk'))
  const camera = new PerspectiveCamera()
  const ray = new Raycaster()
  const backdrop = new Backdrop(scene, world, { cup, saw }, camera, ray)
  const parts = { wall, handle, saw, table, slab, lamp }
  const seen = () =>
    Object.entries(parts)
      .filter(([, part]) => part.visible && part.layers.test(camera.layers))
      .map(([name]) => name)
  return { world, scene, camera, ray, backdrop, seen, wall }
}

describe('hiding the background', () => {
  it('leaves the things of this station, what belongs to them and the light', () => {
    const { backdrop, seen, camera, ray, scene } = room()
    expect(seen()).toEqual(['wall', 'handle', 'saw', 'table', 'slab', 'lamp'])
    backdrop.show(false)
    expect(seen()).toEqual(['handle', 'table', 'slab', 'lamp'])
    // What cannot be seen cannot be clicked.
    expect(ray.layers.mask).toBe(camera.layers.mask)
    expect(scene.fog).toBeNull()
  })

  it('brings the room back as it was', () => {
    const { backdrop, seen, scene } = room()
    const { background, fog } = scene
    backdrop.show(false)
    backdrop.update()
    expect(scene.background).not.toBe(background)
    backdrop.show(true)
    expect(seen()).toEqual(['wall', 'handle', 'saw', 'table', 'slab', 'lamp'])
    expect([scene.background, scene.fog]).toEqual([background, fog])
  })

  it('follows the learner to another station, and hides what the room builds later', () => {
    const { world, backdrop, seen, wall, camera } = room()
    backdrop.show(false)
    world.perform('travel:bench')
    const late = box()
    wall.add(late)
    backdrop.update()
    expect(seen()).toEqual(['saw', 'table', 'lamp'])
    expect(late.layers.test(camera.layers)).toBe(false)
    world.perform('travel:desk')
    world.perform('pick-up:cup')
    world.perform('travel:bench')
    backdrop.update()
    // In the hand it comes along.
    expect(seen()).toEqual(['handle', 'saw', 'table', 'lamp'])
  })
})
