import {
  AmbientLight,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  WebGLRenderer,
} from 'three'

// A placeholder study nook built from primitives. The real environments replace this (see docs/plan.md).
function box(w: number, h: number, d: number, color: number, x: number, y: number, z: number) {
  const mesh = new Mesh(new BoxGeometry(w, h, d), new MeshStandardMaterial({ color, roughness: 0.85 }))
  mesh.position.set(x, y, z)
  return mesh
}

function buildNook() {
  const room = new Group()
  const floor = new Mesh(
    new PlaneGeometry(8, 8),
    new MeshStandardMaterial({ color: 0x5b4636, roughness: 1 }),
  )
  floor.rotation.x = -Math.PI / 2
  room.add(floor)
  room.add(box(8, 3.2, 0.1, 0x2f3b52, 0, 1.6, -2.2)) // back wall
  room.add(box(0.1, 3.2, 8, 0x34425c, -2.6, 1.6, 0)) // side wall
  room.add(box(1.8, 0.08, 0.9, 0x8a5a2b, 0, 0.78, -1.5)) // desk top
  for (const [x, z] of [
    [-0.8, -1.85],
    [0.8, -1.85],
    [-0.8, -1.15],
    [0.8, -1.15],
  ]) {
    room.add(box(0.07, 0.78, 0.07, 0x6e4721, x, 0.39, z))
  }
  room.add(box(0.5, 0.04, 0.36, 0xf4efe6, -0.25, 0.84, -1.45)) // open book
  room.add(box(1.4, 1.9, 0.3, 0x6e4721, -1.8, 0.95, -1.95)) // bookshelf
  const colors = [0xd95d39, 0x3a86a8, 0xe0b04a, 0x6a994e, 0x9d6b9e]
  for (let shelf = 0; shelf < 3; shelf++) {
    for (let i = 0; i < 6; i++) {
      room.add(
        box(0.14, 0.4, 0.2, colors[(i + shelf) % colors.length], -2.3 + i * 0.2, 0.45 + shelf * 0.6, -1.85),
      )
    }
  }
  const lampPost = new Mesh(
    new CylinderGeometry(0.02, 0.02, 0.4),
    new MeshStandardMaterial({ color: 0x222222 }),
  )
  lampPost.position.set(0.7, 1.02, -1.7)
  room.add(lampPost)
  const shade = new Mesh(
    new CylinderGeometry(0.08, 0.16, 0.16),
    new MeshStandardMaterial({ color: 0xffb454, emissive: 0xffb454, emissiveIntensity: 0.9 }),
  )
  shade.position.set(0.7, 1.28, -1.7)
  room.add(shade)
  const lamp = new PointLight(0xffc77a, 6, 6)
  lamp.position.set(0.7, 1.25, -1.6)
  room.add(lamp)
  return room
}

/** Mounts the placeholder scene and returns a function that stops and frees it. */
export function mountPreview(canvas: HTMLCanvasElement): () => void {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new Scene()
  scene.background = new Color(0x1d2330)
  scene.fog = new Fog(0x1d2330, 6, 14)
  scene.add(new AmbientLight(0x8fa3c8, 0.7))
  const sun = new DirectionalLight(0xffffff, 0.6)
  sun.position.set(3, 5, 4)
  scene.add(sun)
  const room = buildNook()
  scene.add(room)
  const camera = new PerspectiveCamera(50, 1, 0.1, 50)

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    renderer.setSize(w, h, false)
    camera.aspect = w / Math.max(h, 1)
    camera.updateProjectionMatrix()
  }
  resize()
  addEventListener('resize', resize)

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  renderer.setAnimationLoop((ms) => {
    const sway = still ? 0 : Math.sin(ms / 4000) * 0.35
    camera.position.set(1.6 + sway, 1.7, 2.6)
    camera.lookAt(-0.3, 0.9, -1.5)
    renderer.render(scene, camera)
  })

  return () => {
    removeEventListener('resize', resize)
    renderer.setAnimationLoop(null)
    renderer.dispose()
  }
}
