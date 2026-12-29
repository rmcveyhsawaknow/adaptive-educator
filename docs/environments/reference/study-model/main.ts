// The proof for study models (epic #479): the petrol engine on a stand in the real workshop, with the three
// views, parts and steps. Open /docs/environments/reference/study-model/ with the development server running.
// Add ?model= for another model, ?detail=low or high for another level of detail, &shadows for real shadows, and &view= &step= &pick= &turn= for a still. &skin= from 0 to 4 for a person.
import { Box3, PCFShadowMap, Raycaster, Vector2, Vector3, WebGLRenderer } from 'three'
import { AssetCache } from '../../../../src/env/core/assets'
import { QUALITY } from '../../../../src/env/core/quality'
import { COLOR, contactShadows, Kit, SIZE } from '../../../../src/env/look'
import { ROOMS } from '../../../../src/env/registry'
import { Finishes } from '../../../../src/env/study/finish'
import { advance, controls, said, speed } from '../../../../src/env/study/model'
import { loadShapes } from '../../../../src/env/study/asset'
import { SKINS } from '../../../../src/env/study/skin'
import { StudyModelView } from '../../../../src/env/study/view'
import type { StudyModel } from '../../../../src/schema/content'

const query = new URLSearchParams(location.search)
const id = query.get('model') ?? 'petrol-engine'
const MODEL = (await (await fetch(`/content/models/${id}.json`)).json()) as StudyModel
const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const panel = document.querySelector<HTMLElement>('#panel')!
const labels = document.querySelector<HTMLElement>('#labels')!
const shadows = query.has('shadows')
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || query.has('still')

const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = shadows
renderer.shadowMap.type = PCFShadowMap
// The one renderer setting that the cutaway needs. `Stage` gets it with issue #483.
renderer.localClippingEnabled = true

// The real workshop, as a course opens it.
const world = (await ROOMS.workshop!.world()).createWorld({})
const room = await (
  await ROOMS.workshop!.scene()
).create(
  {
    assets: new AssetCache().scope(),
    quality: shadows ? QUALITY.high : QUALITY.medium,
    signal: new AbortController().signal,
  },
  {},
  world,
)
const { scene, camera } = room
room.update?.({ delta: 0, elapsed: 0, reducedMotion: true })

// A stand in the middle of the bay, at bench height.
const center = new Vector3(camera.position.x, 0, 0.55)
const stand = new Kit()
  .box([0.46, SIZE.benchHeight - 0.04, 0.46], COLOR.iron, { at: [0, (SIZE.benchHeight - 0.04) / 2, 0] })
  .box([0.56, 0.04, 0.56], COLOR.oak, { at: [0, SIZE.benchHeight - 0.02, 0] })
  .build()
stand.position.copy(center)
scene.add(stand, contactShadows([{ at: [center.x, 0, center.z], size: [0.7, 0.7] }]))

const detail = (query.get('detail') ?? 'medium') as 'low' | 'medium' | 'high'
const finishes = new Finishes(detail, renderer)
const view = new StudyModelView(MODEL)
view.dress(
  await loadShapes(new AssetCache().scope(), `/content/models/media/${id}/${detail}.glbz`),
  finishes,
)
view.object.position.set(center.x, SIZE.benchHeight + 0.095, center.z)
scene.add(view.object)
if (query.has('skin')) view.color(SKINS[Number(query.get('skin'))]!.color)

// --- What the learner has set. The same values a lab check would read. ---
const state = {
  view: query.get('view') ?? 'complete',
  step: Number(query.get('step') ?? 0),
  running: false,
  throttle: 30,
  picked: query.get('pick') ?? undefined,
  phase: 0,
  turn: (Number(query.get('turn') ?? 25) * Math.PI) / 180,
  tilt: 0.22,
  distance: Number(query.get('distance') ?? 0.72),
}

// --- The page beside the scene ---
const element = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', parent: HTMLElement = panel) => {
  const made = document.createElement(tag)
  made.textContent = text
  parent.append(made)
  return made
}
element('h1', MODEL.name)
element('p', MODEL.summary)
const say = element('p')
say.className = 'say'
say.setAttribute('role', 'status')

const group = (title: string) => {
  element('h2', title)
  const set = element('fieldset')
  set.className = 'row'
  element('legend', title, set).hidden = true
  return set
}
const buttons: { button: HTMLButtonElement; on: () => boolean }[] = []
const toggle = (parent: HTMLElement, label: string, on: () => boolean, press: () => void) => {
  const button = element('button', label, parent)
  button.type = 'button'
  button.addEventListener('click', () => {
    press()
    sync()
  })
  buttons.push({ button, on })
}

const [viewControl] = controls(MODEL)
const views = group('View')
if (viewControl?.type === 'choice')
  for (const { value, label } of viewControl.options)
    toggle(
      views,
      label[0]!.toUpperCase() + label.slice(1),
      () => state.view === value,
      () => {
        state.view = value
        say.textContent = said(MODEL, state.view)
      },
    )

const steps = group('How it works, step by step')
MODEL.steps?.forEach((step, index) =>
  toggle(
    steps,
    `${index + 1} ${step.name}`,
    () => state.step === index + 1 && !state.running,
    () => {
      state.running = false
      state.picked = undefined
      state.step = state.step === index + 1 ? 0 : index + 1
      say.textContent = state.step ? step.body : said(MODEL, state.view)
    },
  ),
)
if (!still)
  toggle(
    steps,
    'Run',
    () => state.running,
    () => {
      state.running = !state.running
      state.step = 0
      say.textContent = state.running ? 'The engine is running slowly.' : 'The engine has stopped.'
    },
  )
const throttle = element('label', 'Throttle ')
const slider = element('input', '', throttle)
Object.assign(slider, { type: 'range', min: '10', max: '100', step: '10', value: '30' })
slider.addEventListener('input', () => (state.throttle = Number(slider.value)))

element('h2', 'Parts')
for (const { id, name } of [{ id: '', name: 'Other parts' }, ...(MODEL.groups ?? [])].reverse()) {
  const members = MODEL.parts.filter((part) => (part.group ?? '') === id)
  if (!members.length) continue
  element('p', name).style.fontWeight = '600'
  const row = element('div')
  row.className = 'row'
  for (const part of members)
    toggle(
      row,
      part.name,
      () => state.picked === part.id,
      () => pick(state.picked === part.id ? undefined : part.id),
    )
}

element('h2', 'What this model simplifies')
const simplified = element('ul')
for (const line of MODEL.simplifies) element('li', line, simplified)
element('h2', 'Sources')
for (const source of MODEL.sources) {
  const link = element('a', `${source.publisher}, ${source.title}`)
  link.href = source.url
  link.rel = 'noreferrer'
  for (const quote of source.quotes) element('blockquote', `"${quote}"`)
}

function pick(id: string | undefined) {
  state.picked = id
  const part = MODEL.parts.find((entry) => entry.id === id)
  say.textContent = part ? `${part.name}. ${part.about}` : said(MODEL, state.view)
}

const label = element('span', '', labels)
function sync() {
  for (const { button, on } of buttons) button.setAttribute('aria-pressed', String(on()))
  view.set(state.view)
  view.pick(state.picked)
  view.step(state.running ? 0 : state.step)
}
say.textContent = said(MODEL, state.view)
if (state.picked) pick(state.picked)
else if (state.step) say.textContent = MODEL.steps![state.step - 1]!.body
sync()

// --- Turning and zooming ---
let drag: { x: number; y: number; moved: boolean } | null = null
canvas.addEventListener('pointerdown', (event) => {
  drag = { x: event.clientX, y: event.clientY, moved: false }
  canvas.setPointerCapture(event.pointerId)
})
canvas.addEventListener('pointermove', (event) => {
  if (!drag) return
  const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y]
  if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true
  state.turn -= dx * 0.008
  state.tilt = Math.min(1.2, Math.max(-0.2, state.tilt + dy * 0.006))
  Object.assign(drag, { x: event.clientX, y: event.clientY })
})
const pointer = new Vector2()
const raycaster = new Raycaster()
canvas.addEventListener('pointerup', (event) => {
  const moved = drag?.moved
  drag = null
  if (moved) return
  const box = canvas.getBoundingClientRect()
  pointer.set(((event.clientX - box.x) / box.width) * 2 - 1, 1 - ((event.clientY - box.y) / box.height) * 2)
  raycaster.setFromCamera(pointer, camera)
  const hit = view.hit(raycaster)
  pick(hit === state.picked ? undefined : hit)
  sync()
})
canvas.addEventListener(
  'wheel',
  (event) => {
    event.preventDefault()
    state.distance = Math.min(2.2, Math.max(0.45, state.distance * (1 + event.deltaY * 0.001)))
  },
  { passive: false },
)
canvas.tabIndex = 0
canvas.addEventListener('keydown', (event) => {
  const turn = { ArrowLeft: 0.2, ArrowRight: -0.2 }[event.key]
  const zoom = { ArrowUp: 0.9, ArrowDown: 1.1, '+': 0.9, '-': 1.1 }[event.key]
  if (turn) state.turn += turn
  else if (zoom) state.distance = Math.min(2.2, Math.max(0.45, state.distance * zoom))
  else return
  event.preventDefault()
})

// --- Drawing ---
const target = new Vector3()
const spot = new Vector3()
const bounds = new Box3()
let last = performance.now()
function draw(now: number) {
  const delta = Math.min(0.1, (now - last) / 1000)
  last = now
  const { clientWidth: width, clientHeight: height } = canvas
  if (canvas.width !== Math.round(width * renderer.getPixelRatio())) renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  target.set(center.x, SIZE.benchHeight + 0.22, center.z)
  camera.position.set(
    target.x + state.distance * Math.sin(state.turn) * Math.cos(state.tilt),
    target.y + state.distance * Math.sin(state.tilt),
    target.z + state.distance * Math.cos(state.turn) * Math.cos(state.tilt),
  )
  camera.lookAt(target)
  state.phase = advance(MODEL, state.phase, {
    step: state.step,
    running: state.running,
    speed: speed(MODEL, () => state.throttle),
    delta,
  })
  view.update(delta, still, state.phase)
  renderer.render(scene, camera)

  // The name of the picked part, beside it.
  Object.assign(labels.style, { width: `${width}px`, height: `${height}px` })
  const part = state.picked && view.object.getObjectByName(state.picked)
  label.hidden = !part
  if (part) {
    bounds.setFromObject(part).getCenter(spot)
    spot.y = bounds.max.y
    spot.project(camera)
    label.textContent = MODEL.parts.find(({ id }) => id === state.picked)!.name
    label.style.left = `${((spot.x + 1) / 2) * width}px`
    label.style.top = `${((1 - spot.y) / 2) * height}px`
  }
  document.body.dataset.cost = JSON.stringify({
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    view: state.view,
  })
  document.body.dataset.frames = String(Number(document.body.dataset.frames ?? 0) + 1)
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
