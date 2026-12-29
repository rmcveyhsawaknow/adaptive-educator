import { PointLight, Scene, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { StudyLamp } from '../../src/env/study/lamp'

const make = () => {
  const scene = new Scene()
  const [weak, strong] = [new PointLight(0xffffff, 3, 6), new PointLight(0xffffff, 9, 6)]
  weak.position.set(-2, 2, -2)
  strong.position.set(0, 2.4, -0.6)
  scene.add(weak, strong)
  return { weak, strong, lamp: new StudyLamp(scene) }
}

/** The light of a lamp at a place, without the angle. */
const lightAt = (lamp: PointLight, at: Vector3) => lamp.intensity / lamp.position.distanceToSquared(at)

describe('the light on a study model', () => {
  it('comes from the front and is about the same at the top and at the bottom of a tall one', () => {
    const { strong, lamp } = make()
    const center = new Vector3(3, 1.6, 1)
    lamp.come(center, 1.2)
    expect(strong.position.z).toBeGreaterThan(center.z + 1.2)
    const [top, bottom] = [1.2, -1.2].map((y) => lightAt(strong, center.clone().setY(center.y + y)))
    expect(top / bottom).toBeLessThan(2.2)
    expect(lightAt(strong, center)).toBeCloseTo(1.3)
  })

  it('goes back to where the room had it, also when the room moved it in between', () => {
    const { weak, strong, lamp } = make()
    const before = () => [strong, weak].map((l) => [...l.position.toArray(), l.intensity, l.distance])
    const home = before()
    lamp.come(new Vector3(), 0.2)
    lamp.come(new Vector3(), 0.2)
    lamp.leave()
    lamp.leave()
    expect(before()).toEqual(home)
    strong.position.x = 5
    lamp.come(new Vector3(), 0.2)
    lamp.leave()
    expect(strong.position.toArray()).toEqual([5, 2.4, -0.6])
  })

  it('is the one above the model, and a new one when the room has made its lights again', () => {
    const { weak, strong, lamp } = make()
    lamp.come(new Vector3(-2, 1, -2), 0.2)
    expect([weak.position.x > -2, strong.position.x]).toEqual([true, 0])
    lamp.leave()
    const scene = weak.parent!
    scene.clear()
    const made = new PointLight(0xffffff, 5, 6)
    scene.add(made)
    lamp.come(new Vector3(0, 1, 0), 0.2)
    expect(made.position.z).toBeGreaterThan(1)
  })

  it('stays off in a room without lamps', () => {
    const lamp = new StudyLamp(new Scene())
    expect(() => {
      lamp.come(new Vector3(), 0.2)
      lamp.leave()
    }).not.toThrow()
  })
})
