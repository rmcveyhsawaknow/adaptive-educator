import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  Euler,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Vec3 = readonly [x: number, y: number, z: number]
export type Finish = 'matte' | 'metal' | 'glow' | 'glass'

export interface Placement {
  at?: Vec3
  /** Radians around x, y and z. */
  turn?: Vec3
  finish?: Finish
}

/** A box with its edges cut off, which catches the light and keeps shapes from looking like raw cubes. */
export function chamferBox(width: number, height: number, depth: number, cut?: number): BufferGeometry {
  const smallest = Math.min(width, height, depth)
  const c = Math.min(cut ?? 0.012, smallest * 0.3)
  if (c < 0.002) return new BoxGeometry(width, height, depth)
  const half = [width / 2, height / 2, depth / 2]
  // Each corner of the box becomes three points, one on each face that meets there.
  const point = (signs: number[], face: number) =>
    new Vector3(...signs.map((sign, axis) => sign * (half[axis] - (axis === face ? 0 : c))))
  const triangles: Vector3[] = []
  const add = (...corners: Vector3[]) => {
    const [p, q, r] = corners
    const outward =
      new Vector3()
        .subVectors(q, p)
        .cross(new Vector3().subVectors(r, p))
        .dot(new Vector3().add(p).add(q).add(r)) > 0
    const ordered = outward ? corners : [...corners].reverse()
    for (let i = 1; i + 1 < ordered.length; i++) triangles.push(ordered[0], ordered[i], ordered[i + 1])
  }
  const signs = [-1, 1]
  for (let axis = 0; axis < 3; axis++) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3]
    const corner = (along: number, su: number, sv: number) => {
      const s = [0, 0, 0]
      s[axis] = along
      s[u] = su
      s[v] = sv
      return s
    }
    for (const a of signs) {
      add(
        ...[
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([su, sv]) => point(corner(a, su, sv), axis)),
      )
      // The cut edge that runs along this axis, between the faces of the other two.
      for (const b of signs) {
        add(
          point(corner(-1, a, b), u),
          point(corner(1, a, b), u),
          point(corner(1, a, b), v),
          point(corner(-1, a, b), v),
        )
      }
    }
  }
  for (const x of signs)
    for (const y of signs) for (const z of signs) add(...[0, 1, 2].map((f) => point([x, y, z], f)))
  const geometry = new BufferGeometry().setFromPoints(triangles)
  geometry.computeVertexNormals()
  return geometry
}

const MATERIAL: Record<Finish, () => Material> = {
  matte: () => new MeshLambertMaterial({ vertexColors: true }),
  metal: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 }),
  glow: () => new MeshBasicMaterial({ vertexColors: true }),
  glass: () =>
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.1,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
}

/**
 * Builds an object from simple colored shapes and joins them, so it costs one draw call per finish however many
 * parts it has. Use one kit for everything that never moves, and one more for each thing the learner can move.
 */
export class Kit {
  readonly #parts: Record<Finish, BufferGeometry[]> = { matte: [], metal: [], glow: [], glass: [] }

  /** Adds any geometry. The other methods are shortcuts for this. The kit takes ownership of the geometry. */
  add(
    geometry: BufferGeometry,
    color: number,
    { at = [0, 0, 0], turn = [0, 0, 0], finish = 'matte' }: Placement = {},
  ): this {
    // Split corners give flat facets, which is the look.
    const part = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    geometry.dispose()
    part.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...at),
        new Quaternion().setFromEuler(new Euler(...turn)),
        new Vector3(1, 1, 1),
      ),
    )
    part.computeVertexNormals()
    const { r, g, b } = new Color(color)
    const count = part.getAttribute('position').count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3)
    part.setAttribute('color', new BufferAttribute(colors, 3))
    for (const name of Object.keys(part.attributes)) {
      if (!['position', 'normal', 'color'].includes(name)) part.deleteAttribute(name)
    }
    this.#parts[finish].push(part)
    return this
  }

  box([w, h, d]: Vec3, color: number, placement?: Placement): this {
    return this.add(chamferBox(w, h, d), color, placement)
  }

  /** `radius` can be one number, or the top and bottom radius. */
  cylinder(
    radius: number | readonly [top: number, bottom: number],
    height: number,
    color: number,
    placement?: Placement,
    sides = 14,
  ): this {
    const [top, bottom] = typeof radius === 'number' ? [radius, radius] : radius
    return this.add(new CylinderGeometry(top, bottom, height, sides), color, placement)
  }

  cone(radius: number, height: number, color: number, placement?: Placement, sides = 10): this {
    return this.add(new ConeGeometry(radius, height, sides), color, placement)
  }

  ball(radius: number, color: number, placement?: Placement, detail = 1): this {
    return this.add(new IcosahedronGeometry(radius, detail), color, placement)
  }

  ring(radius: number, thickness: number, color: number, placement?: Placement): this {
    return this.add(new TorusGeometry(radius, thickness, 6, 18), color, placement)
  }

  /** A cable, rope or pipe that curves through the points. */
  tube(points: readonly Vec3[], radius: number, color: number, placement?: Placement): this {
    const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)))
    return this.add(new TubeGeometry(curve, points.length * 5, radius, 6), color, placement)
  }

  /** Spins an outline of [radius, height] points, listed from bottom to top, into a vase, helmet or bottle. */
  spin(
    outline: readonly (readonly [radius: number, height: number])[],
    color: number,
    placement?: Placement,
    sides = 12,
  ): this {
    return this.add(
      new LatheGeometry(
        outline.map(([x, y]) => new Vector2(x, y)),
        sides,
      ),
      color,
      placement,
    )
  }

  /** The finished object. The kit is empty afterwards. */
  build(): Group {
    const group = new Group()
    for (const finish of Object.keys(this.#parts) as Finish[]) {
      const parts = this.#parts[finish]
      if (parts.length === 0) continue
      const mesh = new Mesh(mergeGeometries(parts), MATERIAL[finish]())
      mesh.name = finish
      mesh.castShadow = finish === 'matte' || finish === 'metal'
      mesh.receiveShadow = mesh.castShadow
      group.add(mesh)
      for (const part of parts) part.dispose()
      this.#parts[finish] = []
    }
    return group
  }
}

/**
 * Soft dark patches that seat objects on the floor. Real shadows run only on the high quality tier, so every
 * object that stands on something needs one of these. All patches in one call share a draw call.
 */
export function contactShadows(
  spots: readonly { at: Vec3; size: readonly [width: number, depth: number] }[],
): Mesh {
  const size = 32
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // A rounded square that fades out toward its edge.
      const [dx, dy] = [x, y].map((v) => Math.max(0, Math.abs((v + 0.5) / size - 0.5) * 2 - 0.35) / 0.65)
      const fade = Math.max(0, 1 - Math.hypot(dx, dy))
      pixels[(y * size + x) * 4 + 3] = 255 * 0.42 * fade * fade * (3 - 2 * fade)
    }
  }
  const texture = new DataTexture(pixels, size, size)
  texture.magFilter = texture.minFilter = LinearFilter
  texture.needsUpdate = true
  const planes = spots.map(({ at: [x, y, z], size: [w, d] }) =>
    new PlaneGeometry(w * 1.35, d * 1.35).rotateX(-Math.PI / 2).translate(x, y + 0.004, z),
  )
  const mesh = new Mesh(
    mergeGeometries(planes),
    new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  )
  mesh.name = 'contact-shadows'
  for (const plane of planes) plane.dispose()
  return mesh
}
