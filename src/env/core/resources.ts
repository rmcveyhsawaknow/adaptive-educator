import { Material, Object3D, Scene, Texture } from 'three'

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

const LEAK_SWITCHES = 5

/**
 * Spots scenes that leave graphics memory behind. A few leftovers are normal, because shared assets and the
 * renderer's own buffers stay. Leftovers that grow on every switch are a leak.
 */
export class LeakWatch {
  #last = Infinity
  #growing = 0

  /** Takes the number of buffers left after a scene was freed. Returns true once they keep growing. */
  left(count: number): boolean {
    this.#growing = count > this.#last ? this.#growing + 1 : 0
    this.#last = count
    return this.#growing >= LEAK_SWITCHES
  }
}
