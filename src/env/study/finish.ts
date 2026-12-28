import {
  CanvasTexture,
  Color,
  MeshLambertMaterial,
  MeshPhysicalMaterial,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  Vector2,
  type Material,
  type Texture,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// The surfaces of study models. A room is a calm wooden model of a place, and the study model in it is the real
// thing (docs/design/art-direction.md), so these are physical materials, lit by an environment that is made on
// the device. On the low tier they are the flat colors of the rest of the room.

export type Detail = 'low' | 'full'

export type Surface =
  | 'cast' // rough cast aluminum
  | 'machined' // turned or ground steel
  | 'dark-steel'
  | 'brass'
  | 'ceramic'
  | 'rubber'
  | 'paint'
  | 'oil'
  | 'gas'

interface Recipe {
  roughness: number
  metalness: number
  clearcoat?: number
  opacity?: number
  /** Fine grain, as on a casting. */
  grain?: number
  glow?: boolean
}

const RECIPES: Record<Surface, Recipe> = {
  cast: { roughness: 0.62, metalness: 0.85, grain: 0.55 },
  machined: { roughness: 0.24, metalness: 1 },
  'dark-steel': { roughness: 0.42, metalness: 0.9, grain: 0.15 },
  brass: { roughness: 0.3, metalness: 1 },
  ceramic: { roughness: 0.18, metalness: 0, clearcoat: 1 },
  rubber: { roughness: 0.9, metalness: 0 },
  paint: { roughness: 0.45, metalness: 0.1, clearcoat: 0.6 },
  oil: { roughness: 0.05, metalness: 0, clearcoat: 1, opacity: 0.72 },
  gas: { roughness: 1, metalness: 0, opacity: 0.4, glow: true },
}

/** A small tile of bumps, drawn on the device. Nothing is downloaded. */
function grainTexture(): Texture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  const image = context.createImageData(size, size)
  // A height field from a fixed sequence, so the picture is the same on every device.
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const height = new Float32Array(size * size)
  for (let i = 0; i < height.length; i++) height[i] = next()
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)]!
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      image.data[i] = 128 + (at(x + 1, y) - at(x - 1, y)) * 90
      image.data[i + 1] = 128 + (at(x, y + 1) - at(x, y - 1)) * 90
      image.data[i + 2] = 255
      image.data[i + 3] = 255
    }
  context.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(6, 6)
  return texture
}

export class Finishes {
  readonly #detail: Detail
  readonly #environment: WebGLRenderTarget | null
  readonly #grain: Texture | null
  readonly #made: Material[] = []

  constructor(detail: Detail, renderer?: WebGLRenderer) {
    this.#detail = detail
    const full = detail === 'full' && renderer
    if (full) {
      const generator = new PMREMGenerator(renderer)
      const room = new RoomEnvironment()
      this.#environment = generator.fromScene(room as unknown as Scene, 0.04)
      room.dispose()
      generator.dispose()
      this.#grain = grainTexture()
    } else {
      this.#environment = null
      this.#grain = null
    }
  }

  get detail(): Detail {
    return this.#detail
  }

  /** A new material each time, because the view fades each part by itself. */
  make(surface: Surface, color: number): Material {
    const recipe = RECIPES[surface]
    const transparent = recipe.opacity !== undefined
    let material: Material
    if (!this.#environment) {
      material = new MeshLambertMaterial({
        color,
        transparent,
        opacity: recipe.opacity ?? 1,
        emissive: recipe.glow ? color : 0,
        emissiveIntensity: recipe.glow ? 0.6 : 0,
      })
    } else {
      material = new MeshPhysicalMaterial({
        color,
        roughness: recipe.roughness,
        metalness: recipe.metalness,
        clearcoat: recipe.clearcoat ?? 0,
        clearcoatRoughness: 0.15,
        envMap: this.#environment.texture,
        envMapIntensity: 0.9,
        normalMap: recipe.grain ? this.#grain : null,
        normalScale: new Vector2(recipe.grain ?? 0, recipe.grain ?? 0),
        transparent,
        opacity: recipe.opacity ?? 1,
        emissive: new Color(recipe.glow ? color : 0),
        emissiveIntensity: recipe.glow ? 0.6 : 0,
      })
    }
    this.#made.push(material)
    return material
  }

  dispose(): void {
    for (const material of this.#made) material.dispose()
    this.#environment?.dispose()
    this.#grain?.dispose()
  }
}
