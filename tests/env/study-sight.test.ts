import { describe, expect, it } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Finishes } from '../../src/env/study/finish'
import { StudyModelView } from '../../src/env/study/view'
import heart from '../../content/models/human-heart.json'
import engine from '../../content/models/petrol-engine.json'
import converter from '../../content/models/catalytic-converter.json'
import type { StudyModel } from '../../src/schema/content'

describe.each([heart, engine, converter] as StudyModel[])(
  'where the labels of the $id point',
  async (model) => {
    const file = gunzipSync(readFileSync(`content/models/media/${model.id}/low.glbz`))
    const { scene, animations } = await new GLTFLoader().parseAsync(new Uint8Array(file).buffer, '')
    scene.animations = animations
    const drawn = new StudyModelView(model)
    drawn.dress(scene, new Finishes('low'))
    const middle = drawn.bounds.getCenter(new Vector3())
    const eye = middle
      .clone()
      .add(new Vector3(0.12, 0.1, 0.5).multiplyScalar(model.kind === 'living' ? 1 : 2))
    const all = model.parts.map(({ id }) => id)

    /** The places when the search is over, and the part that a ray to each of them hits. */
    const seen = (view: string, step: number) => {
      drawn.set(view)
      drawn.step(step)
      drawn.update(1, true, step ? model.steps![step - 1]!.at : 0)
      drawn.update(1, true)
      const pose = `${view} ${step}`
      // Each frame looks for a short time only, so it takes several.
      let places = new Map<string, Vector3>()
      for (let i = 0; i < 300; i++) places = drawn.anchors(all, eye, pose)
      return new Map(
        [...places].map(([part, at]) => {
          const ray = new Raycaster(eye, at.clone().sub(eye).normalize())
          const inStep = (id: string) =>
            !step ||
            model.steps![step - 1]!.parts.includes(id) ||
            model.parts.find((entry) => entry.id === id)!.layer === 'shell'
          const hit = ray
            .intersectObject(drawn.object, true)
            .find(
              ({ object, point }) => drawn.shows(object, point) && inStep(object.userData.part as string),
            )
          return [part, { at, hit: hit?.object.userData.part as string | undefined }]
        }),
      )
    }
    const cases = ['complete', 'transparent', 'cutaway'].flatMap((view) =>
      [0, ...model.steps!.map((_, i) => i + 1)].map((step) => [view, step] as const),
    )

    it('is on the part that is seen there, also while it changes shape', () => {
      let [right, count] = [0, 0]
      for (const [view, step] of cases)
        for (const [part, { hit }] of seen(view, step)) {
          count++
          if (hit === part) right++
        }
      expect(count).toBeGreaterThan(cases.length * 3)
      // A thin part can be missed by a ray to its edge.
      expect(right / count).toBeGreaterThan(0.93)
    })

    it('is on an inside part of a closed model only when that shows through an opening', () => {
      for (const [part, { hit }] of seen('complete', 0))
        if (model.parts.find(({ id }) => id === part)!.layer === 'inside') expect(hit).toBe(part)
    })

    it('finds the part of each close-up in the cut open model', () => {
      model.steps!.forEach(({ id, closeUp }, i) => {
        if (closeUp) expect([...seen('cutaway', i + 1).keys()], id).toContain(closeUp)
      })
    })
  },
)
