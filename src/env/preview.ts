import { Stage } from './core/stage'
import { loadSampleNook } from './sample'

/** Shows the sample environment and returns a function that stops and frees it. */
export function mountPreview(canvas: HTMLCanvasElement): () => void {
  const stage = new Stage(canvas)
  stage.goTo(loadSampleNook).catch(console.error)
  return () => stage.dispose()
}
