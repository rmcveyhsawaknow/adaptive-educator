import { describe, expect, it } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { readdirSync, readFileSync } from 'node:fs'
import {
  Box3,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
  type BufferGeometry,
  type Material,
  type MeshLambertMaterial,
  type Object3D,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { World } from '../../src/env/interaction/world'
import {
  advance,
  CHANGE_SECONDS,
  controls,
  look,
  said,
  shellOf,
  speed,
  things,
  toward,
  viewsOf,
} from '../../src/env/study/model'
import { Finishes } from '../../src/env/study/finish'
import { SKINS } from '../../src/env/study/skin'
import { StudyModelView } from '../../src/env/study/view'
import { build } from '../../art/study/petrol-engine'
import { bump, CRANK, pose, ROD, VALVE_LIFT } from '../../art/study/petrol-engine-motion'
import { beat } from '../../art/study/human-heart-motion'
import heart from '../../content/models/human-heart.json'
import router from '../../content/models/wifi-router.json'
import petrolEngine from '../../content/models/petrol-engine.json'
import type { StudyModel } from '../../src/schema/content'

const PETROL_ENGINE = petrolEngine as StudyModel

const SHELL = {
  complete: shellOf(PETROL_ENGINE, 'complete'),
  transparent: shellOf(PETROL_ENGINE, 'transparent'),
  cutaway: shellOf(PETROL_ENGINE, 'cutaway'),
}

const part = (id: string) => PETROL_ENGINE.parts.find((entry) => entry.id === id)!

describe('a study model in a room', () => {
  it('is a thing with a view, a step and its own settings, and a thing for each part', () => {
    const made = things(PETROL_ENGINE, 'engine', 'bench')
    expect(made).toHaveLength(PETROL_ENGINE.parts.length + 1)
    expect(made[0]!.controls!.map(({ property }) => property)).toEqual([
      'view',
      'step',
      'running',
      'throttle',
    ])
    expect(made.find(({ id }) => id === 'engine-piston')!.about).toMatch(/slides up and down/)
  })

  it('says "the" once, also for a model whose name starts with it', () => {
    const sun = { ...PETROL_ENGINE, name: 'The Sun' }
    const [thing] = things(sun, 'sun', 'bench')
    // The panel writes "About the ..." with this name.
    expect(thing).toMatchObject({ name: 'Sun', label: 'The Sun' })
    const world = new World({
      stations: [{ id: 'bench', name: 'bench' }],
      things: things(sun, 'sun', 'bench'),
    })
    const labels = world.actionsFor('sun').map(({ label }) => label)
    expect(labels).toContain('Switch on the motion of the Sun')
    expect(labels.join()).not.toMatch(/the the/i)
  })

  it('works through the same world as every other thing, so a lab can check its view', () => {
    const world = new World({
      stations: [{ id: 'bench', name: 'bench' }],
      things: things(PETROL_ENGINE, 'engine', 'bench'),
    })
    const actions = world.actionsFor('engine')
    const cut = actions.find(({ deed }) => deed.property === 'view' && deed.value === 'cutaway')!
    expect(cut.label).toBe('Set the view to cut open')
    expect(world.perform(cut.id).done).toBe(true)
    expect(world.value('engine', 'view')).toBe('cutaway')
    const inspect = world.actionsFor('engine-piston').find(({ deed }) => deed.action === 'inspect')!
    expect(world.perform(inspect.id).message).toMatch(/slides up and down/)
  })

  it('offers three views', () => {
    const [view] = controls(PETROL_ENGINE)
    expect(view).toMatchObject({ type: 'choice', value: 'complete' })
    expect(view!.type === 'choice' && view!.options.map(({ value }) => value)).toEqual([
      'complete',
      'transparent',
      'cutaway',
    ])
  })

  it('says what each view shows without the picture', () => {
    expect(said(PETROL_ENGINE, 'complete')).toBe(
      'It is closed. From outside you see the cylinder, cylinder head, valve cover, crankcase, flywheel, timing chain, carburetor and exhaust pipe.',
    )
    expect(said(PETROL_ENGINE, 'cutaway')).toMatch(
      /^Cut away: the front half of the cylinder.*\. 9 parts are inside/,
    )
    // A model that already says of what is not told twice.
    expect(said(router as StudyModel, 'cutaway')).toMatch(/^Cut away: the front of the case\. /)
    expect(said(heart as StudyModel, 'complete')).not.toMatch(/septum/)
    expect(said(PETROL_ENGINE, 'transparent')).toMatch(/are clear like glass/)
  })
})

describe('the three views', () => {
  it('reaches a view in under a second', () => {
    let shell = { ...SHELL.complete }
    for (let t = 0; t < CHANGE_SECONDS + 0.05; t += 0.05) shell = toward(shell, SHELL.cutaway, 0.05, false)
    expect(shell).toEqual(SHELL.cutaway)
    for (let t = 0; t < CHANGE_SECONDS + 0.05; t += 0.05)
      shell = toward(shell, SHELL.transparent, 0.05, false)
    expect(shell).toEqual(SHELL.transparent)
  })

  it('changes at once with less motion', () => {
    expect(toward({ ...SHELL.complete }, SHELL.cutaway, 0.016, true)).toEqual(SHELL.cutaway)
  })

  it('never cuts an inside part', () => {
    expect(look(PETROL_ENGINE, part('piston'), SHELL.cutaway)).toEqual({ opacity: 1, cut: 0, pale: false })
    expect(look(PETROL_ENGINE, part('barrel'), SHELL.cutaway)).toEqual({ opacity: 1, cut: 1, pale: false })
  })

  it('makes the other parts step back for a picked part, and shows a picked shell part solid', () => {
    expect(look(PETROL_ENGINE, part('rod'), SHELL.complete, { picked: 'piston' }).pale).toBe(true)
    expect(look(PETROL_ENGINE, part('barrel'), SHELL.transparent, { picked: 'barrel' }).opacity).toBe(1)
  })

  it('keeps the shell as the learner set it during a step', () => {
    expect(look(PETROL_ENGINE, part('barrel'), SHELL.cutaway, { step: 3 })).toEqual({
      opacity: 1,
      cut: 1,
      pale: false,
    })
    expect(look(PETROL_ENGINE, part('oil'), SHELL.cutaway, { step: 3 }).pale).toBe(true)
    expect(look(PETROL_ENGINE, part('carburettor'), SHELL.cutaway, { step: 3 }).pale).toBe(true)
    expect(look(PETROL_ENGINE, part('spark-plug'), SHELL.cutaway, { step: 3 }).pale).toBe(false)
  })
})

describe('the petrol engine', () => {
  it('has the piston at the top at the start and at the bottom after one stroke', () => {
    expect(pose(0).pin).toBeCloseTo(ROD + CRANK)
    expect(pose(0.25).pin).toBeCloseTo(ROD - CRANK)
    expect(pose(0.5).pin).toBeCloseTo(ROD + CRANK)
  })

  it('opens each valve once in four strokes, and never both far at once', () => {
    let [inlet, exhaust] = [0, 0]
    for (let i = 0; i < 400; i++) {
      const now = pose(i / 400)
      if (now.inlet > 0) inlet++
      if (now.exhaust > 0) exhaust++
      expect(Math.min(now.inlet, now.exhaust)).toBeLessThan(VALVE_LIFT * 0.1)
    }
    // Each is open for about one stroke of the four.
    expect(inlet).toBeGreaterThan(95)
    expect(inlet).toBeLessThan(105)
    expect(exhaust).toBeGreaterThan(95)
    expect(exhaust).toBeLessThan(105)
  })

  it('has both valves shut while the gas is squeezed and while it burns', () => {
    for (const phase of [0.3, 0.4, 0.5, 0.6, 0.7]) {
      expect(pose(phase).inlet).toBe(0)
      expect(pose(phase).exhaust).toBe(0)
    }
    expect(pose(0.125).inlet).toBeCloseTo(VALVE_LIFT)
    expect(pose(0.875).exhaust).toBeCloseTo(VALVE_LIFT)
  })

  it('turns the cams once for two turns of the crank', () => {
    expect(pose(1).cam).toBeCloseTo(pose(1).crank / 2)
    expect(bump(0)).toBe(1)
    expect(bump(Math.PI)).toBe(0)
  })

  it('burns at most once in two seconds, so nothing flashes', () => {
    expect(speed(PETROL_ENGINE, () => 100)).toBeLessThanOrEqual(0.5)
    expect(speed(PETROL_ENGINE, () => 10)).toBeCloseTo(0.14)
    expect(pose(0.47).spark).toBe(0)
    expect(pose(0.52).spark).toBeCloseTo(1)
    expect(pose(0.57).spark).toBe(0)
  })

  it('has its chain behind the fins and in front of the flywheel', () => {
    const { bodies } = build('medium')
    const reach = (name: string) => {
      const box = new Box3()
      for (const { geometry } of bodies.find((body) => body.name === name)!.pieces) {
        geometry.computeBoundingBox()
        box.union(geometry.boundingBox!)
      }
      return box
    }
    const chain = reach('chain')
    for (const shell of ['barrel', 'head', 'crankcase'])
      expect(reach(shell).min.z, shell).toBeGreaterThan(chain.max.z)
    expect(reach('flywheel').max.z).toBeLessThan(chain.min.z)
  })

  it('holds still at a step and moves on when it runs', () => {
    const at = (step: number, running: boolean) =>
      advance(PETROL_ENGINE, 0.9, { step, running, speed: 0.5, delta: 0.5 })
    expect(at(2, false)).toBe(0.46)
    expect(at(0, false)).toBe(0.9)
    expect(at(0, true)).toBeCloseTo(0.15)
  })
})

describe('the beat of the human heart', () => {
  const { steps } = heart as StudyModel
  const at = (id: string) => beat(steps!.find((step) => step.id === id)!.at)

  it('never has the way in and the way out open at once', () => {
    for (let i = 0; i <= 400; i++) {
      const { inlets, outlets } = beat(i / 400)
      expect(Math.min(inlets, outlets), `at ${i / 400}`).toBeLessThan(0.02)
    }
  })

  it('squeezes the atria first, then the ventricles', () => {
    const peak = (which: 'atria' | 'ventricles') => {
      const values = Array.from({ length: 400 }, (_, i) => beat(i / 400)[which])
      return values.indexOf(Math.max(...values)) / 400
    }
    expect(peak('atria')).toBeLessThan(peak('ventricles'))
  })

  it('does at each step what the text of the step says', () => {
    expect(at('fill')).toEqual({ atria: 0, ventricles: 0, inlets: 1, outlets: 0 })
    expect(at('top-up')).toMatchObject({ inlets: 1, outlets: 0 })
    expect(at('top-up').atria).toBeGreaterThan(0.9)
    expect(at('lub').inlets).toBe(0)
    expect(at('lub').ventricles).toBeGreaterThan(0)
    expect(at('out')).toMatchObject({ inlets: 0, outlets: 1 })
    expect(at('out').ventricles).toBeGreaterThan(0.9)
    expect(at('dub')).toMatchObject({ inlets: 0, outlets: 0 })
  })

  it('ends as it began, so the beat has no jump', () => {
    const [start, end] = [beat(0), beat(0.99999)]
    for (const key of ['atria', 'ventricles', 'inlets', 'outlets'] as const)
      expect(end[key]).toBeCloseTo(start[key], 3)
  })
})

describe('the drawn human heart', async () => {
  const file = gunzipSync(readFileSync('content/models/media/human-heart/low.glbz'))
  const { scene, animations } = await new GLTFLoader().parseAsync(new Uint8Array(file).buffer, '')
  scene.animations = animations
  const drawn = new StudyModelView(heart as StudyModel)
  drawn.dress(scene, new Finishes('low'))
  const box = (id: string, phase: number) => {
    drawn.update(1, true, phase)
    drawn.object.updateMatrixWorld(true)
    return new Box3().setFromObject(drawn.object.getObjectByName(id)!, true)
  }
  const width = (id: string, phase: number) => box(id, phase).getSize(new Vector3()).x

  it('has its left side on the right of the picture, and the atria above the ventricles', () => {
    const middle = (id: string) => box(id, 0).getCenter(new Vector3())
    expect(middle('left-ventricle').x).toBeGreaterThan(middle('right-ventricle').x)
    expect(middle('left-atrium').x).toBeGreaterThan(middle('right-atrium').x)
    expect(middle('left-atrium').y).toBeGreaterThan(middle('left-ventricle').y)
    // The left atrium lies at the back.
    expect(middle('left-atrium').z).toBeLessThan(middle('right-atrium').z)
  })

  it('gets smaller where it squeezes', () => {
    // The tip of the heart comes up toward the valves.
    expect(box('left-ventricle', 0.82).min.y - box('left-ventricle', 0.3).min.y).toBeGreaterThan(0.003)
    expect(width('left-ventricle', 0.82)).toBeLessThan(width('left-ventricle', 0.3))
    expect(width('right-atrium', 0.565)).toBeLessThan(width('right-atrium', 0.3) * 0.95)
  })
})

describe.each(readdirSync('content/models/media'))('the model %s', (id) => {
  const model = JSON.parse(readFileSync(`content/models/${id}.json`, 'utf8')) as StudyModel

  it.each(['low', 'medium', 'high'])(
    'opens in every view and at every step on the %s tier',
    async (tier) => {
      const file = gunzipSync(readFileSync(`content/models/media/${id}/${tier}.glbz`))
      const { scene, animations } = await new GLTFLoader().parseAsync(new Uint8Array(file).buffer, '')
      scene.animations = animations
      const drawn = new StudyModelView(model)
      drawn.dress(scene, new Finishes('low'))
      const shell = model.parts.filter(({ layer }) => layer === 'shell')
      for (const { value } of viewsOf(model)) {
        drawn.set(value)
        for (const [i, step] of [undefined, ...(model.steps ?? [])].entries()) {
          drawn.step(i)
          drawn.update(1, true, step?.at ?? 0)
          for (const part of model.parts)
            expect(new Box3().setFromObject(drawn.parts[part.id]!).isEmpty(), part.id).toBe(false)
          if (value === 'complete') for (const { id } of shell) expect(drawn.isOpen(id), id).toBe(true)
          // What a step is about can be seen once the model is open.
          if (value === 'cutaway')
            for (const part of step?.parts ?? []) expect(drawn.isOpen(part), part).toBe(true)
        }
      }
      drawn.dispose()
    },
  )
})

describe('a model with layers', () => {
  const layered: StudyModel = {
    ...PETROL_ENGINE,
    layers: [
      { id: 'no-cover', name: 'without its cover', hides: ['cover'] },
      { id: 'no-head', name: 'without its head', hides: ['head'] },
    ],
  }

  it('offers each layer as a view and says what is off', () => {
    const [view] = controls(layered)
    expect(view!.type === 'choice' && view!.options.map(({ value }) => value)).toEqual([
      'complete',
      'transparent',
      'cutaway',
      'no-cover',
      'no-head',
    ])
    expect(said(layered, 'no-cover')).toMatch(/^The valve cover is taken off/)
    expect(said(layered, 'no-head')).toMatch(/^The cylinder head and valve cover are taken off/)
  })

  it('takes off the layers up to the chosen one', () => {
    const opacity = (id: string, view: string) =>
      look(
        layered,
        layered.parts.find((entry) => entry.id === id)!,
        shellOf(layered, view),
      ).opacity
    expect([opacity('cover', 'no-cover'), opacity('head', 'no-cover')]).toEqual([0, 1])
    expect([opacity('cover', 'no-head'), opacity('head', 'no-head')]).toEqual([0, 0])
  })
})

describe('the drawn petrol engine', async () => {
  const file = gunzipSync(readFileSync('content/models/media/petrol-engine/low.glbz'))
  const { scene, animations } = await new GLTFLoader().parseAsync(new Uint8Array(file).buffer, '')
  scene.animations = animations
  const fresh = scene.clone()
  const finishes = new Finishes('low')
  const drawn = new StudyModelView(PETROL_ENGINE)
  drawn.dress(scene, finishes)
  const at = (phase: number) => {
    drawn.update(1, true, phase)
    drawn.object.updateMatrixWorld(true)
  }

  it('has no shadow of what is cut away', () => {
    const { material } = (drawn.object.getObjectByName('barrel') as Object3D).children
      .flatMap((child) => [child, ...child.children])
      .find((child) => child instanceof Mesh) as Mesh<BufferGeometry, Material>
    expect(material.clippingPlanes).toHaveLength(1)
    expect(material.clipShadows).toBe(true)
  })

  it('fills the cut in the color of its kind, unless it has faces of its own there', () => {
    const fills = (cut: Partial<typeof PETROL_ENGINE.cut>) => {
      const view = new StudyModelView({ ...PETROL_ENGINE, cut: { ...PETROL_ENGINE.cut, ...cut } })
      view.dress(fresh.clone(), finishes)
      const caps: boolean[] = []
      view.parts.barrel!.traverse((node) => {
        const { material } = node as Mesh<BufferGeometry, MeshBasicMaterial>
        if (material instanceof MeshBasicMaterial) caps.push(material.vertexColors)
      })
      return caps
    }
    expect(fills({})).toContain(false)
    expect(fills({ faces: 'own' })).not.toContain(false)
  })

  it('moves as its rules say', () => {
    const piston = drawn.object.getObjectByName('piston-body')!
    const height = (phase: number) => {
      at(phase)
      return piston.getWorldPosition(new Vector3()).y
    }
    const top = height(0)
    expect(top - height(0.25)).toBeCloseTo(2 * CRANK, 3)
    expect(height(0.5)).toBeCloseTo(top, 3)
  })

  it('pushes each valve open with the tip of its cam', () => {
    const [cam, valve] = [
      drawn.object.getObjectByName('inlet-cam-body')!,
      drawn.object.getObjectByName('inlet-valve-body')!,
    ]
    for (const phase of [0, 0.125, 0.5]) {
      at(phase)
      const top = new Box3().setFromObject(valve, true).max.y
      // Straight up from the valve, the first thing is the lobe.
      const above = valve.getWorldPosition(new Vector3()).setY(top - 0.002)
      const [hit] = new Raycaster(above, new Vector3(0, 1, 0)).intersectObject(cam, true)
      expect(hit!.point.y - top, `at ${phase}`).toBeCloseTo(0, 3)
    }
  })

  it('leaves room for the piston and the rod', () => {
    for (const phase of [0, 0.25]) {
      at(phase)
      const [piston, head] = ['piston', 'head'].map((id) =>
        new Box3().setFromObject(drawn.object.getObjectByName(id)!, true),
      )
      expect(piston!.max.y).toBeLessThanOrEqual(head!.min.y)
    }
    // Nothing of the case is in the way below the cylinder.
    const down = new Raycaster(new Vector3(0, 0.1, 0.01), new Vector3(0, -1, 0), 0, 0.1)
    expect(down.intersectObject(drawn.object.getObjectByName('crankcase')!, true)).toEqual([])
  })

  it('turns clockwise, seen from the front', () => {
    const turning: Object3D[] = []
    drawn.object.getObjectByName('crankshaft')!.traverse((node) => turning.push(node))
    const pointsRight = (phase: number) => {
      at(phase)
      return turning.map((node) => new Vector3(0, 1, 0).transformDirection(node.matrixWorld).x)
    }
    const [before, after] = [pointsRight(0), pointsRight(0.01)]
    expect(after.some((x, i) => x > before[i]! + 0.05)).toBe(true)
    expect(after.some((x, i) => x < before[i]! - 0.05)).toBe(false)
  })

  it('finds the part whose cut face is under the pointer', () => {
    const from = (x: number, y: number) =>
      drawn.hit(new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)))
    drawn.set('complete')
    at(0.1)
    expect(from(0.048, 0.15)).toBe('barrel')
    drawn.set('cutaway')
    at(0.1)
    expect(from(0.048, 0.15)).toBe('barrel')
    expect(from(0.083, 0.01)).toBe('crankcase')
    expect(from(0, 0.13)).not.toBe('barrel')
  })

  it('refuses shapes that lack a part', () => {
    const more = { ...PETROL_ENGINE, parts: [...PETROL_ENGINE.parts, { ...part('piston'), id: 'turbo' }] }
    expect(() => new StudyModelView(more).dress(fresh, finishes)).toThrow(/no object for its part "turbo"/)
  })
})

describe('the skin of a person', async () => {
  const model = JSON.parse(readFileSync('content/models/human-body.json', 'utf8')) as StudyModel
  const drawn = new StudyModelView(model)
  const file = gunzipSync(readFileSync('content/models/media/human-body/low.glbz'))
  const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(file).buffer, '')
  drawn.dress(scene, new Finishes('low'))
  const materialOf = (part: string) => {
    let found: MeshLambertMaterial | undefined
    drawn.parts[part].traverse((node) => {
      if (node instanceof Mesh && node.geometry.getAttribute('color')) found ??= node.material
    })
    return found!
  }

  it('takes each color that is offered, and gets its own back', () => {
    const colors = SKINS.map(({ color }) => {
      drawn.color(color)
      return materialOf('skin').color.toArray().join()
    })
    expect(new Set(colors).size).toBe(SKINS.length)
    drawn.color(undefined)
    expect(materialOf('skin').color.getHex()).toBe(0xffffff)
  })

  it.each(['human-body', 'body-and-bones', 'body-and-organs', 'woman-body-and-bones', 'bending-arm'])(
    'of %s hardly changes with the color that it was made with',
    async (id) => {
      const file = gunzipSync(readFileSync(`content/models/media/${id}/low.glbz`))
      const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(file).buffer, '')
      const model = JSON.parse(readFileSync(`content/models/${id}.json`, 'utf8')) as StudyModel
      expect(model.person).toBe(true)
      const view = new StudyModelView(model)
      view.dress(scene, new Finishes('low'))
      view.color(SKINS.find(({ made }) => made)!.color)
      const tints: number[] = []
      view.object.traverse((node) => {
        if (node instanceof Mesh && (node.material as Material).name === 'skin')
          tints.push(...(node.material as MeshLambertMaterial).color.toArray())
      })
      expect(tints.length).toBeGreaterThan(0)
      for (const tint of tints) expect(Math.abs(tint - 1)).toBeLessThan(0.03)
    },
  )

  it('keeps the color when it gets a better copy of its shapes', async () => {
    drawn.color(SKINS[0].color)
    const before = materialOf('skin')
    const better = gunzipSync(readFileSync('content/models/media/human-body/medium.glbz'))
    drawn.dress(
      (await new GLTFLoader().parseAsync(new Uint8Array(better).buffer, '')).scene,
      new Finishes('low'),
    )
    const after = materialOf('skin')
    expect(after).not.toBe(before)
    for (const [i, share] of after.color.toArray().entries())
      expect(share).toBeCloseTo(before.color.toArray()[i], 1)
  })

  it('leaves everything else as it is', () => {
    drawn.color(SKINS[4].color)
    for (const part of ['clothes', 'hair', 'eyes']) expect(materialOf(part).color.getHex()).toBe(0xffffff)
  })
})
