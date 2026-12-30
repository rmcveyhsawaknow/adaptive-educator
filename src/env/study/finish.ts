import {
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhysicalMaterial,
  PMREMGenerator,
  Scene,
  type Material,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three'
import type { QualityTier } from '../core/quality'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// The surfaces of study models. A room is a calm wooden model of a place, and the study model in it is the real
// thing (docs/design/art-direction.md), so these are physical materials, lit by an environment that is made on
// the device. On the low tier they are the flat colors of the rest of the room.

// The costly effects, clear coats and light that passes through tissue, are only on the high tier.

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
  | 'flame'
  | 'spark'
  | 'plastic'
  | 'glass'
  | 'wood'
  | 'muscle' // wet, with fine fibers
  | 'vessel' // the smooth wall of a blood vessel or another tube of the body
  | 'membrane' // thin and pale, such as the flap of a valve
  | 'blood'
  | 'fat'
  | 'bone'
  | 'skin'
  | 'leaf'

interface Grain {
  /** How wide one bump is, in meters. */
  size: number
  depth: number
}

interface Recipe {
  roughness: number
  metalness: number
  clearcoat?: number
  opacity?: number
  /** Fine bumps, as on a casting. */
  grain?: Grain
  glow?: boolean
  /** The color of light that has passed through the edge of it, as in an ear held against the sun. */
  soft?: number
}

export const RECIPES: Record<Surface, Recipe> = {
  cast: { roughness: 0.55, metalness: 0.85, grain: { size: 0.0012, depth: 0.1 } },
  machined: { roughness: 0.24, metalness: 1 },
  'dark-steel': { roughness: 0.42, metalness: 0.9, grain: { size: 0.0009, depth: 0.05 } },
  brass: { roughness: 0.3, metalness: 1 },
  ceramic: { roughness: 0.18, metalness: 0, clearcoat: 1 },
  rubber: { roughness: 0.9, metalness: 0, grain: { size: 0.0006, depth: 0.15 } },
  paint: { roughness: 0.5, metalness: 0.1, clearcoat: 0.7 },
  oil: { roughness: 0.05, metalness: 0, clearcoat: 1, opacity: 0.72 },
  gas: { roughness: 1, metalness: 0, opacity: 0.3, glow: true },
  flame: { roughness: 1, metalness: 0, opacity: 0.75, glow: true },
  spark: { roughness: 1, metalness: 0, glow: true },
  plastic: { roughness: 0.38, metalness: 0, clearcoat: 0.3 },
  glass: { roughness: 0.04, metalness: 0, clearcoat: 1, opacity: 0.35 },
  wood: { roughness: 0.7, metalness: 0, grain: { size: 0.0009, depth: 0.12 } },
  muscle: {
    roughness: 0.46,
    metalness: 0,
    clearcoat: 0.45,
    soft: 0xff5a3c,
    grain: { size: 0.0007, depth: 0.06 },
  },
  vessel: { roughness: 0.4, metalness: 0, clearcoat: 0.4, soft: 0xff8a70 },
  membrane: { roughness: 0.36, metalness: 0, clearcoat: 0.5, soft: 0xffd9b8 },
  blood: { roughness: 0.16, metalness: 0, clearcoat: 1 },
  fat: {
    roughness: 0.42,
    metalness: 0,
    clearcoat: 0.35,
    soft: 0xffd070,
    grain: { size: 0.0022, depth: 0.12 },
  },
  bone: { roughness: 0.62, metalness: 0, grain: { size: 0.0007, depth: 0.08 } },
  skin: { roughness: 0.52, metalness: 0, soft: 0xff7a5c, grain: { size: 0.0006, depth: 0.07 } },
  leaf: { roughness: 0.5, metalness: 0, soft: 0xc6f060, grain: { size: 0.0011, depth: 0.06 } },
}

/**
 * Fine bumps on a surface. They are worked out from the place on the model, so there is no picture to download and none
 * to stretch. Far away, where a bump is smaller than a pixel, they fade out, so the surface does not glitter.
 */
function roughen(material: Material, { size, depth }: Grain): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grainSize = { value: 1 / size }
    shader.uniforms.grainDepth = { value: depth }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGrain;\nuniform float grainSize;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        // The points are stored as short integers and scaled by the node, so this brings them back to meters.
        vGrain = position * grainSize *
          vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vGrain;
        uniform float grainDepth;
        uniform mat3 normalMatrix;
        float grainAt(vec3 cell) {
          cell = fract(cell * 0.1031);
          cell += dot(cell, cell.zyx + 31.32);
          return fract((cell.x + cell.y) * cell.z);
        }
        // Turned, so that no row of bumps runs along an edge
        const mat3 grainTurn = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);
        float grainHeight(vec3 at) {
          at = grainTurn * at;
          vec3 cell = floor(at);
          vec3 inside = at - cell;
          inside = inside * inside * (3.0 - 2.0 * inside);
          vec2 step = vec2(0.0, 1.0);
          return mix(
            mix(mix(grainAt(cell), grainAt(cell + step.yxx), inside.x),
              mix(grainAt(cell + step.xyx), grainAt(cell + step.yyx), inside.x), inside.y),
            mix(mix(grainAt(cell + step.xxy), grainAt(cell + step.yxy), inside.x),
              mix(grainAt(cell + step.xyy), grainAt(cell + step.yyy), inside.x), inside.y),
            inside.z);
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float grainSeen = grainDepth * (1.0 - smoothstep(0.35, 1.2, length(fwidth(vGrain))));
        if (grainSeen > 0.001) {
          vec2 grainStep = vec2(0.35, 0.0);
          float grainHere = grainHeight(vGrain);
          vec3 grainSlope = vec3(
            grainHeight(vGrain + grainStep.xyy),
            grainHeight(vGrain + grainStep.yxy),
            grainHeight(vGrain + grainStep.yyx)) - grainHere;
          normal = normalize(normal - normalMatrix * grainSlope * grainSeen);
        }`,
      )
  }
}

export class Finishes {
  readonly #detail: QualityTier
  readonly #environment: WebGLRenderTarget | null
  readonly #made: Material[] = []

  constructor(detail: QualityTier, renderer?: WebGLRenderer) {
    this.#detail = detail
    const full = detail !== 'low' && renderer
    if (full) {
      const generator = new PMREMGenerator(renderer)
      const room = new RoomEnvironment()
      this.#environment = generator.fromScene(room as unknown as Scene, 0.04)
      room.dispose()
      generator.dispose()
    } else {
      this.#environment = null
    }
  }

  get detail(): QualityTier {
    return this.#detail
  }

  /**
   * Whether the surface takes shadows. Gas and flames do not. Neither do clear ones, such as glass, because the shadow of
   * a thing inside would look like a second thing.
   */
  solid(surface: Surface): boolean {
    return !RECIPES[surface].glow && RECIPES[surface].opacity === undefined
  }

  /** A new material each time, because the view fades each part by itself. Its colors are in the model. */
  make(surface: Surface): Material {
    const recipe = RECIPES[surface]
    if (!recipe) throw new Error(`There is no surface "${surface}"`)
    const common = {
      name: surface,
      vertexColors: true,
      transparent: recipe.opacity !== undefined,
      opacity: recipe.opacity ?? 1,
    }
    let material: Material
    if (recipe.glow) material = new MeshBasicMaterial(common)
    else if (!this.#environment) material = new MeshLambertMaterial(common)
    else
      material = new MeshPhysicalMaterial({
        ...common,
        roughness: recipe.roughness,
        metalness: recipe.metalness,
        clearcoat: this.#detail === 'high' ? (recipe.clearcoat ?? 0) : 0,
        clearcoatRoughness: 0.15,
        sheen: this.#detail === 'high' && recipe.soft !== undefined ? 0.3 : 0,
        sheenColor: recipe.soft ?? 0,
        sheenRoughness: 0.45,
        envMap: this.#environment.texture,
        // Metal lives from what it mirrors. Other surfaces have their light from the lamps of the room already.
        envMapIntensity: recipe.metalness > 0.5 ? 0.9 : 0.32,
      })
    if (recipe.grain && this.#environment) roughen(material, recipe.grain)
    this.#made.push(material)
    return material
  }

  /** Frees the materials that were made, for when the model gets others. */
  clear(): void {
    for (const material of this.#made.splice(0)) material.dispose()
  }

  dispose(): void {
    this.clear()
    this.#environment?.dispose()
  }
}
