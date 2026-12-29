import { Object3D } from 'three'
import { collectResources, type Disposable } from './resources'

/** A texture, a geometry, a material, or an object tree such as a loaded model. */
export type Asset = Disposable | Object3D

interface Entry {
  promise: Promise<Asset>
  users: number
  resources: Set<Disposable>
}

/** What a scene uses to load. Everything it loaded is released together when the scene goes away. */
export interface AssetScope {
  /**
   * Returns the shared asset for `key`, and runs `load` only when no live scene holds it. Do not dispose or
   * modify the result. Clone a model before adding it to a scene: clones share its geometry and materials.
   */
  load<T extends Asset>(key: string, load: () => Promise<T> | T): Promise<T>
  release(): void
}

/**
 * Shares assets between scenes and counts who uses them. The next scene loads before the last one is released,
 * so an asset used by both is kept. One that nobody uses is freed. The browser's HTTP cache still has the file.
 */
export class AssetCache {
  #entries = new Map<string, Entry>()

  get size(): number {
    return this.#entries.size
  }

  owns(resource: Disposable): boolean {
    for (const entry of this.#entries.values()) if (entry.resources.has(resource)) return true
    return false
  }

  scope(onProgress: (loaded: number, total: number) => void = () => {}): AssetScope {
    const held = new Map<string, Entry>()
    let loaded = 0
    let released = false
    return {
      load: async <T extends Asset>(key: string, load: () => Promise<T> | T): Promise<T> => {
        if (released) throw new DOMException(`The scene that asked for ${key} is gone`, 'AbortError')
        const entry = this.#entries.get(key) ?? this.#start(key, load)
        const first = held.get(key) !== entry
        if (first) {
          held.set(key, entry)
          entry.users++
          onProgress(loaded, held.size)
        }
        const asset = (await entry.promise) as T
        if (released) throw new DOMException(`The scene that asked for ${key} is gone`, 'AbortError')
        if (first) onProgress(++loaded, held.size)
        return asset
      },
      release: () => {
        if (released) return
        released = true
        for (const [key, entry] of held) this.#release(key, entry)
      },
    }
  }

  #start(key: string, load: () => Promise<Asset> | Asset): Entry {
    const entry: Entry = { promise: Promise.resolve().then(load), users: 0, resources: new Set() }
    this.#entries.set(key, entry)
    entry.promise.then(
      (asset) => {
        entry.resources = asset instanceof Object3D ? collectResources(asset) : new Set([asset])
        if (this.#entries.get(key) !== entry) this.#free(entry) // everyone left while it was loading
      },
      () => {
        if (this.#entries.get(key) === entry) this.#entries.delete(key) // so that a retry loads again
      },
    )
    return entry
  }

  #release(key: string, entry: Entry) {
    if (--entry.users > 0) return
    if (this.#entries.get(key) === entry) this.#entries.delete(key)
    this.#free(entry)
  }

  #free(entry: Entry) {
    for (const resource of entry.resources) resource.dispose()
    entry.resources = new Set()
  }
}
