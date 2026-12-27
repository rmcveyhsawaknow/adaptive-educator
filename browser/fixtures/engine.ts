// Test page for the 3D engine core. It is served by the dev server only and never ships in the build.
import { Stage, type EnvironmentLoader, type StageEvent } from '../../src/env/core/stage'
import { loadSampleNook } from '../../src/env/sample'

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const events: StageEvent[] = []
const calls: string[] = []
const stage = new Stage(canvas, { onEvent: (event) => events.push(event) })

/** The sample scene with its lifecycle recorded. `gate` holds loading until it resolves. */
function recorded(name: string, gate?: Promise<unknown>): EnvironmentLoader {
  return async (context) => {
    const environment = await loadSampleNook(context)
    await gate
    const record = (hook: string) => () => void calls.push(`${name}:${hook}`)
    return {
      ...environment,
      enter: record('enter'),
      pause: record('pause'),
      resume: record('resume'),
      contextRestored: record('contextRestored'),
      dispose: record('dispose'),
    }
  }
}

/** Counts the distinct colors in one frame. A blank canvas has one. */
function countColors(): number {
  stage.step(16)
  const copy = document.createElement('canvas')
  copy.width = copy.height = 64
  const context = copy.getContext('2d')!
  context.drawImage(canvas, 0, 0, 64, 64)
  const pixels = new Uint32Array(context.getImageData(0, 0, 64, 64).data.buffer)
  return new Set(pixels).size
}

const engine = { stage, events, calls, recorded, loadSampleNook, countColors }
export type EngineFixture = typeof engine
declare global {
  interface Window {
    engine: EngineFixture
  }
}
window.engine = engine
