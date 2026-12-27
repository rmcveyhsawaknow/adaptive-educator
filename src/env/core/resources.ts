import { Material, Object3D, Scene, SpotLight, Texture } from 'three'

export interface Disposable {
  dispose(): void
}

function isDisposable(value: unknown): value is Disposable {
  return typeof (value as Partial<Disposable> | null)?.dispose === 'function'
}

function addMaterial(material: Material, found: Set<Disposable>) {
  found.add(material)
  const values: unknown[] = Object.values(material)
  const uniforms = (material as { uniforms?: Record<string, { value: unknown }> }).uniforms
  if (uniforms) values.push(...Object.values(uniforms).flatMap(({ value }) => value))
  for (const value of values) if (value instanceof Texture) found.add(value)
}

/** Everything under `root` that holds graphics memory: geometry, materials, textures, shadow maps, skeletons. */
export function collectResources(root: Object3D): Set<Disposable> {
  const found = new Set<Disposable>()
  root.traverse((node) => {
    // Lights and instanced, batched and skinned meshes hold buffers of their own.
    if (isDisposable(node)) found.add(node)
    const { geometry, material, skeleton, customDepthMaterial, customDistanceMaterial } =
      node as Object3D & {
        geometry?: unknown
        material?: Material | Material[]
        skeleton?: unknown
      }
    if (isDisposable(geometry)) found.add(geometry)
    if (isDisposable(skeleton)) found.add(skeleton)
    for (const item of [material, customDepthMaterial, customDistanceMaterial].flat()) {
      if (item instanceof Material) addMaterial(item, found)
    }
    if (node instanceof SpotLight && node.map) found.add(node.map)
    if (node instanceof Scene) {
      if (node.background instanceof Texture) found.add(node.background)
      if (node.environment) found.add(node.environment)
      if (node.overrideMaterial) addMaterial(node.overrideMaterial, found)
    }
  })
  return found
}

/** Frees everything under `root` except what `keep` claims, which is how shared assets survive a scene. */
export function disposeTree(root: Object3D, keep: (resource: Disposable) => boolean = () => false): void {
  for (const resource of collectResources(root)) if (!keep(resource)) resource.dispose()
}

const LEAK_WINDOW = 10
const LEAK_WINDOWS = 3

/**
 * Spots scenes that leave graphics memory behind. Some leftovers are normal and vary from scene to scene,
 * because shared assets and the renderer's own buffers stay. When even the lowest count in each window of
 * switches keeps rising, something is never freed.
 */
export class LeakWatch {
  #counts: number[] = []
  #floor = Infinity
  #rising = 0

  /** Takes the number of buffers left after a scene was freed. Returns true once the floor keeps rising. */
  left(count: number): boolean {
    this.#counts.push(count)
    if (this.#counts.length < LEAK_WINDOW) return false
    const floor = Math.min(...this.#counts)
    this.#rising = floor > this.#floor ? this.#rising + 1 : 0
    this.#floor = floor
    this.#counts = []
    return this.#rising >= LEAK_WINDOWS
  }

  reset(): void {
    this.#counts = []
    this.#floor = Infinity
    this.#rising = 0
  }
}
