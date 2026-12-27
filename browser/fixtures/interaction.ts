// Test page for the interaction framework: a small bench with a tool, a target, a tray and a power supply.
import {
  AmbientLight,
  Box3,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
  type BufferGeometry,
} from 'three'
import { Stage } from '../../src/env/core/stage'
import { interactive, type InteractiveEnvironment } from '../../src/env/interaction/interactive'
import { World, type Outcome } from '../../src/env/interaction/world'

function part(geometry: BufferGeometry, color: number, x: number, y: number, z: number) {
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ color, roughness: 0.7 }))
  mesh.position.set(x, y, z)
  return mesh
}

const box = (w: number, h: number, d: number, color: number, x: number, y: number, z: number) =>
  part(new BoxGeometry(w, h, d), color, x, y, z)

export const world = new World({
  stations: [
    { id: 'bench', name: 'workbench' },
    { id: 'panel', name: 'wall panel' },
  ],
  things: [
    {
      id: 'glasses',
      name: 'safety glasses',
      station: 'bench',
      about: 'They keep chips and sparks out of your eyes.',
      wearable: true,
    },
    {
      id: 'screwdriver',
      name: 'screwdriver',
      station: 'bench',
      about: 'A flat blade for slotted screws.',
      movable: true,
    },
    {
      id: 'tray',
      name: 'parts tray',
      station: 'bench',
      about: 'A place for tools you are not using.',
      holds: { action: 'place' },
    },
    {
      id: 'outlet',
      name: 'outlet',
      station: 'panel',
      about: 'A wall outlet. The cover screw is loose.',
      accepts: [{ with: 'screwdriver', action: 'use', label: 'Tighten the cover screw' }],
    },
    {
      id: 'supply',
      name: 'power supply',
      station: 'panel',
      about: 'It gives a safe, low voltage for tests.',
      controls: [
        { type: 'switch', property: 'power', on: false },
        {
          type: 'number',
          property: 'voltage',
          name: 'voltage',
          min: 0,
          max: 12,
          step: 1,
          value: 0,
          unit: 'V',
        },
      ],
    },
  ],
})

function build(): InteractiveEnvironment {
  const scene = new Scene()
  scene.background = new Color(0x2b3446)
  scene.add(new AmbientLight(0xffffff, 1.2))
  const sun = new DirectionalLight(0xffffff, 2)
  sun.position.set(2, 4, 3)
  scene.add(sun)
  scene.add(box(8, 0.1, 8, 0x4a4f5a, 0, -0.05, 0), box(8, 3, 0.1, 0x5b6a86, 0, 1.5, -1.6))
  scene.add(box(2, 0.08, 0.8, 0x9a6a3a, 0, 0.86, -1), box(1.4, 0.08, 0.6, 0x9a6a3a, 2.8, 0.86, -1.2))

  const screwdriver = new Group()
  screwdriver.add(
    part(new CylinderGeometry(0.03, 0.035, 0.16, 12), 0xd95d39, 0, 0, 0),
    part(new CylinderGeometry(0.009, 0.009, 0.2, 8), 0xc8ced8, 0, 0.18, 0),
  )
  screwdriver.rotation.z = -Math.PI / 2
  screwdriver.position.set(-0.15, 0.94, -0.85)
  const glasses = new Group()
  glasses.add(
    box(0.1, 0.07, 0.02, 0x9fd3e6, -0.06, 0, 0),
    box(0.1, 0.07, 0.02, 0x9fd3e6, 0.06, 0, 0),
    box(0.24, 0.015, 0.03, 0x222831, 0, 0.04, 0),
  )
  glasses.position.set(-0.6, 0.95, -0.85)
  const tray = box(0.45, 0.05, 0.3, 0x3a86a8, 0.55, 0.925, -0.9)
  const outlet = box(0.16, 0.24, 0.03, 0xf4efe6, 2.5, 1.45, -1.53)
  const supply = box(0.4, 0.26, 0.3, 0x333c4d, 3.05, 1.03, -1.2)
  supply.add(part(new CylinderGeometry(0.05, 0.05, 0.04, 20).rotateX(Math.PI / 2), 0xffb454, 0.08, 0, 0.17))
  scene.add(screwdriver, glasses, tray, outlet, supply)

  return {
    scene,
    camera: new PerspectiveCamera(45, 1, 0.05, 50),
    interaction: {
      world,
      objects: { screwdriver, glasses, tray, outlet, supply },
      views: {
        bench: { eye: new Vector3(0, 1.6, 0.6), target: new Vector3(0, 0.95, -0.9) },
        panel: { eye: new Vector3(2.8, 1.6, 0.5), target: new Vector3(2.8, 1.2, -1.4) },
      },
    },
  }
}

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
let environment: InteractiveEnvironment

/** Where the middle of a thing is on the page. */
function whereIs(id: string): { x: number; y: number } {
  const middle = new Box3().setFromObject(environment.interaction.objects[id]).getCenter(new Vector3())
  const point = middle.project(environment.camera)
  const area = canvas.getBoundingClientRect()
  return { x: area.x + ((point.x + 1) / 2) * area.width, y: area.y + ((1 - point.y) / 2) * area.height }
}

const stage = new Stage(canvas)
const outcomes: Outcome[] = []
world.subscribe((outcome) => void (outcome && outcomes.push(outcome)))
await stage.goTo(
  interactive(() => (environment = build()), {
    canvas,
    overlay: document.querySelector<HTMLElement>('#overlay')!,
    panel: document.querySelector<HTMLElement>('#panel')!,
  }),
)

const interaction = { stage, world, outcomes, whereIs, heading: () => environment.camera.rotation.y }
declare global {
  interface Window {
    interaction: typeof interaction
  }
}
window.interaction = interaction
