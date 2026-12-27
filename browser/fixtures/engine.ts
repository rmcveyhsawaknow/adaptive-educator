// Test page for the 3D engine core. It is served by the dev server only and never ships in the build.
import { Stage, type EnvironmentLoader, type StageEvent } from '../../src/env/core/stage'
import { loadSampleNook } from '../../src/env/sample'

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const events: StageEvent[] = []
const calls: string[] = []
/** Frames the running loop or `step` asked a recorded scene to update. */
const frames = { count: 0, times: [] as number[] }
const stage = new Stage(canvas, { onEvent: (event) => events.push(event) })

/** The sample scene with its lifecycle recorded. `gate` holds loading until it resolves. */
function recorded(name: string, gate?: Promise<unknown>): EnvironmentLoader {
  return async (context) => {
    const environment = await loadSampleNook(context)
    await gate
    const record = (hook: string) => () => void calls.push(`${name}:${hook}`)
    return {
      ...environment,
      update(frame) {
        frames.count++
        frames.times.push(performance.now())
        environment.update?.(frame)
      },
      enter: record('enter'),
      pause: record('pause'),
      resume: record('resume'),
      contextRestored: record('contextRestored'),
      dispose: record('dispose'),
    }
  }
}

/** Counts the distinct colors on the canvas right after a call that draws. A blank canvas has one. */
function countColors(): number {
  const copy = document.createElement('canvas')
  copy.width = copy.height = 64
  const context = copy.getContext('2d')!
  context.drawImage(canvas, 0, 0, 64, 64)
  const pixels = new Uint32Array(context.getImageData(0, 0, 64, 64).data.buffer)
  return new Set(pixels).size
}

/** Resolves to true once the loop itself has drawn `count` more frames, or to false after three seconds. */
async function loopDraws(count: number): Promise<boolean> {
  const goal = frames.count + count
  const deadline = performance.now() + 3000
  while (frames.count < goal && performance.now() < deadline) await new Promise(requestAnimationFrame)
  return frames.count >= goal
}

const engine = { stage, events, calls, frames, loopDraws, recorded, loadSampleNook, countColors }
export type EngineFixture = typeof engine
declare global {
  interface Window {
    engine: EngineFixture
  }
}
window.engine = engine
