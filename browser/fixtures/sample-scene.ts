import { Stage } from '../../src/env/core/stage'
import { loadSampleNook } from '../../src/env/sample'

const stage = new Stage(document.querySelector<HTMLCanvasElement>('#stage')!)
await stage.goTo(loadSampleNook)
document.body.dataset.ready = 'true'
