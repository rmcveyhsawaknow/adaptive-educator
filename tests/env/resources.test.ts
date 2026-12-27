import {
  BoxGeometry,
  DirectionalLight,
  SpotLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  Scene,
  ShaderMaterial,
  Texture,
  type EventDispatcher,
} from 'three'
import { describe, expect, it } from 'vitest'
import { AssetCache } from '../../src/env/core/assets'
import { disposeTree, LeakWatch } from '../../src/env/core/resources'

function watch(resource: object) {
  const state = { disposed: 0 }
  ;(resource as EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => state.disposed++)
  return state
}

describe('disposeTree', () => {
  it('frees geometry, materials and every kind of texture once', () => {
    const scene = new Scene()
    const geometry = new BoxGeometry()
    const map = new Texture()
    const uniform = new Texture()
    const material = new MeshBasicMaterial({ map })
    const shader = new ShaderMaterial({ uniforms: { image: { value: uniform } } })
    scene.background = new Texture()
    scene.add(new Mesh(geometry, material), new Mesh(geometry, [material, shader]))
    const states = [geometry, map, uniform, material, shader, scene.background].map(watch)
    disposeTree(scene)
    expect(states.map((state) => state.disposed)).toEqual([1, 1, 1, 1, 1, 1])
  })

  it('frees the shadow map of a light', () => {
    const light = new DirectionalLight()
    let freed = false
    light.shadow.dispose = () => void (freed = true)
    disposeTree(new Group().add(light))
    expect(freed).toBe(true)
  })

  it('frees the picture a spotlight projects', () => {
    const light = new SpotLight()
    light.map = new Texture()
    const state = watch(light.map)
    disposeTree(light)
    expect(state.disposed).toBe(1)
  })

  it('leaves what the caller keeps', () => {
    const geometry = new BoxGeometry()
    const material = new MeshBasicMaterial()
    const [kept, freed] = [watch(geometry), watch(material)]
    disposeTree(new Mesh(geometry, material), (resource) => resource === geometry)
    expect([kept.disposed, freed.disposed]).toEqual([0, 1])
  })
})

describe('LeakWatch', () => {
  const warns = (counts: number[]) => {
    const watch = new LeakWatch()
    return counts.map((count) => watch.left(count)).includes(true)
  }
  const switches = Array.from({ length: 60 }, (_, i) => i)

  it('accepts leftovers that vary but do not build up', () => {
    expect(warns(switches.map((i) => [3, 5, 9][i % 3]))).toBe(false)
  })

  it('reports leftovers that build up, even when only one of two scenes leaks', () => {
    expect(warns(switches)).toBe(true)
    expect(warns(switches.map((i) => 10 * Math.floor(i / 2)))).toBe(true)
  })
})

describe('AssetCache', () => {
  it('loads a shared asset once and frees it after the last scene lets go', async () => {
    const cache = new AssetCache()
    const texture = new Texture()
    const state = watch(texture)
    let loads = 0
    const load = () => (loads++, texture)
    const [first, second] = [cache.scope(), cache.scope()]
    await first.load('wood', load)
    await first.load('wood', load)
    await second.load('wood', load)
    expect(loads).toBe(1)

    first.release()
    first.release()
    expect(cache.owns(texture)).toBe(true)
    expect(state.disposed).toBe(0)
    second.release()
    expect(state.disposed).toBe(1)
    expect(cache.size).toBe(0)
  })

  it('owns the parts of a model, so clones do not free them', async () => {
    const cache = new AssetCache()
    const model = new Group().add(new Mesh(new BoxGeometry(), new MeshBasicMaterial()))
    const scope = cache.scope()
    const loaded = await scope.load('chair', () => model)
    const { geometry } = loaded.clone().children[0] as Mesh
    expect(cache.owns(geometry)).toBe(true)
  })

  it('reports progress for each distinct asset', async () => {
    const seen: string[] = []
    const scope = new AssetCache().scope((loaded, total) => seen.push(`${loaded}/${total}`))
    await Promise.all(['a', 'b', 'a'].map((key) => scope.load(key, () => new Texture())))
    expect(seen).toEqual(['0/1', '0/2', '1/2', '2/2'])
  })

  it('frees an asset that arrives after everyone left', async () => {
    const cache = new AssetCache()
    const texture = new Texture()
    const state = watch(texture)
    const scope = cache.scope()
    const pending = scope.load('late', () => texture)
    scope.release()
    await expect(pending).rejects.toThrow('gone')
    expect(state.disposed).toBe(1)
    await expect(scope.load('late', () => texture)).rejects.toThrow('gone')
  })

  it('can retry after a failure without miscounting users', async () => {
    const cache = new AssetCache()
    const texture = new Texture()
    const state = watch(texture)
    const [failed, retried] = [cache.scope(), cache.scope()]
    await expect(failed.load('x', () => Promise.reject(new Error('offline')))).rejects.toThrow('offline')
    await retried.load('x', () => texture)
    failed.release()
    expect(state.disposed).toBe(0)
    retried.release()
    expect(state.disposed).toBe(1)
  })
})
