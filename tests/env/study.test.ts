import { describe, expect, it } from 'vitest'
import { Matrix4, InstancedMesh, Raycaster, Vector3, type Mesh } from 'three'
import { World } from '../../src/env/interaction/world'
import {
  advance,
  CHANGE_SECONDS,
  controls,
  look,
  problems,
  said,
  SHELL,
  things,
  toward,
  type StudyModel,
} from '../../src/env/study/model'
import { Finishes } from '../../src/env/study/finish'
import { buildPetrolEngine } from '../../src/env/study/models/petrol-engine'
import { StudyModelView } from '../../src/env/study/view'
import {
  bump,
  CRANK,
  PETROL_ENGINE,
  pose,
  ROD,
  speed,
  VALVE_LIFT,
} from '../../src/env/study/models/petrol-engine.data'

const part = (id: string) => PETROL_ENGINE.parts.find((entry) => entry.id === id)!

describe('a study model file', () => {
  it('has nothing wrong with it', () => {
    expect(problems(PETROL_ENGINE)).toEqual([])
  })

  it('names what is wrong', () => {
    const broken: StudyModel = {
      ...PETROL_ENGINE,
      parts: [{ id: 'piston', name: 'Piston', about: ' ', layer: 'inside', group: 'nowhere' }],
      steps: [{ id: 'a', name: 'A', body: 'B', parts: ['wheel'], at: 2 }],
      sources: [],
    }
    expect(problems(broken)).toEqual([
      'Part "piston" has no description',
      'No part is a shell, so there is nothing to see through or cut open',
      'Part "piston" names the group "nowhere", which is not listed',
      'Step "a" names the part "wheel", which is not in the model',
      'Step "a" is not between 0 and 1',
      'No source',
    ])
  })
})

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
      'It is closed. From outside you see the cylinder, cylinder head, valve cover, crankcase, flywheel, timing chain, carburettor and exhaust pipe.',
    )
    expect(said(PETROL_ENGINE, 'cutaway')).toMatch(
      /^One half of the cylinder.* is cut away\. 9 parts are inside/,
    )
    expect(said(PETROL_ENGINE, 'transparent')).toMatch(/are clear like glass/)
  })
})

describe('the three views', () => {
  it('reaches a view in under a second', () => {
    let shell = { ...SHELL.complete }
    for (let t = 0; t < CHANGE_SECONDS + 0.05; t += 0.05) shell = toward(shell, 'cutaway', 0.05, false)
    expect(shell).toEqual(SHELL.cutaway)
    for (let t = 0; t < CHANGE_SECONDS + 0.05; t += 0.05) shell = toward(shell, 'transparent', 0.05, false)
    expect(shell).toEqual(SHELL.transparent)
  })

  it('changes at once with less motion', () => {
    expect(toward({ ...SHELL.complete }, 'cutaway', 0.016, true)).toEqual(SHELL.cutaway)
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
    expect(speed(100)).toBeLessThanOrEqual(0.5)
    expect(pose(0.5).glow).toBe(0)
    expect(pose(0.75).glow).toBe(0)
  })

  it('holds still at a step and moves on when it runs', () => {
    const at = (step: number, running: boolean) =>
      advance(PETROL_ENGINE, 0.9, { step, running, speed: 0.5, delta: 0.5 })
    expect(at(2, false)).toBe(0.4)
    expect(at(0, false)).toBe(0.9)
    expect(at(0, true)).toBeCloseTo(0.15)
  })
})

describe('the drawn petrol engine', () => {
  const built = buildPetrolEngine(new Finishes('low'))
  const drawn = new StudyModelView(PETROL_ENGINE, built)

  it('turns the crank, the chain and both cams the same way', () => {
    const links = built.parts.chain!.children.find(
      (child) => child instanceof InstancedMesh,
    ) as InstancedMesh
    const at = (phase: number) => {
      built.pose!(phase)
      const matrix = new Matrix4()
      const heights = Array.from({ length: links.count }, (_, index) => {
        links.getMatrixAt(index, matrix)
        return new Vector3().setFromMatrixPosition(matrix)
      })
      return {
        crank: built.parts.crankshaft!.rotation.z,
        cams: (built.parts.cams!.children as Mesh[]).map((shaft) => shaft.rotation.z),
        // A link on the left run of the chain, seen from the front
        link: heights.findIndex(({ x, y }) => x < -0.02 && y > 0.1 && y < 0.2),
        heights,
      }
    }
    const [before, after] = [at(0.1), at(0.105)]
    expect(after.crank).toBeLessThan(before.crank)
    before.cams.forEach((angle, index) => expect(after.cams[index]).toBeLessThan(angle))
    // Clockwise from the front, so the left run goes up.
    expect(after.heights[before.link]!.y).toBeGreaterThan(before.heights[before.link]!.y)
  })

  it('finds the part whose cut face is under the pointer', () => {
    drawn.object.updateMatrixWorld(true)
    const from = (x: number, y: number) =>
      drawn.hit(new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)))
    drawn.set('complete')
    drawn.update(1, true)
    expect(from(0.048, 0.15)).toBe('barrel')
    drawn.set('cutaway')
    drawn.update(1, true)
    expect(from(0.048, 0.15)).toBe('barrel')
    expect(from(0.05, 0.25)).toBe('head')
    expect(from(0.06, 0.3)).toBe('cover')
    expect(from(0.083, 0.01)).toBe('crankcase')
    expect(from(0, 0.13)).not.toBe('barrel')
  })
})
