// Draws one reference scene once. Open /docs/design/reference/?scene=nook with the development server running.
// Add &shadows to see the high quality tier.
import { PCFShadowMap, WebGLRenderer } from 'three'
import { REFERENCES, type ReferenceName } from './scenes'

const query = new URLSearchParams(location.search)
const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const shadows = query.has('shadows')
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(devicePixelRatio)
renderer.shadowMap.enabled = shadows
renderer.shadowMap.type = PCFShadowMap

const { scene, camera } = await REFERENCES[(query.get('scene') ?? 'nook') as ReferenceName](shadows)

function draw() {
  camera.aspect = innerWidth / innerHeight
  // Keep the same width of room in view on a tall phone screen.
  camera.zoom = Math.min(1, camera.aspect / 1.5)
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight, false)
  renderer.render(scene, camera)
  document.body.dataset.cost = JSON.stringify({
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  })
}
addEventListener('resize', draw)
draw()
