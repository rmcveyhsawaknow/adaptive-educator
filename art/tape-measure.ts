// Writes art/models/tape-measure.glb, the sample model for the asset pipeline: node art/tape-measure.ts
// A 25 foot tape with 12 inches of blade pulled out. The blade markings are the only texture.
import { Document, NodeIO, type Material } from '@gltf-transform/core'
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  PlaneGeometry,
  Shape,
  type BufferGeometry,
} from 'three'
import sharp from 'sharp'

const INCH = 0.0254
const BLADE_INCHES = 12
const PIXELS_PER_INCH = 128

function bladeMarkings(): string {
  const [width, height] = [BLADE_INCHES * PIXELS_PER_INCH, PIXELS_PER_INCH]
  const ticks: string[] = []
  for (let i = 1; i <= BLADE_INCHES * 16; i++) {
    // Longer lines for larger fractions, as on a real tape.
    const length = [8, 4, 2, 1].findIndex((step) => i % step === 0)
    const y = i % 16 === 0 ? height : [70, 52, 38, 26][length]
    const x = (i / 16) * PIXELS_PER_INCH
    ticks.push(`<path d="M${x} 0V${y}" stroke-width="${i % 4 === 0 ? 3 : 2}"/>`)
    if (i % 16 === 0) ticks.push(`<text x="${x - 9}" y="${height - 12}">${i / 16}</text>`)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="#f2c94c"/>
    <g stroke="#22262e">${ticks.join('')}</g>
    <style>text { font: bold 50px sans-serif; text-anchor: end; fill: #22262e; stroke: none }</style>
  </svg>`
}

const document = new Document()
const buffer = document.createBuffer()
const scene = document.createScene('tape-measure')

function part(name: string, geometry: BufferGeometry, material: Material, [x, y, z]: number[]) {
  const primitive = document.createPrimitive().setMaterial(material)
  for (const [semantic, attribute] of [
    ['POSITION', 'position'],
    ['NORMAL', 'normal'],
    ['TEXCOORD_0', 'uv'],
  ]) {
    if (semantic === 'TEXCOORD_0' && !material.getBaseColorTexture()) continue
    const { array, itemSize } = geometry.getAttribute(attribute)
    primitive.setAttribute(
      semantic,
      document
        .createAccessor()
        .setType(itemSize === 2 ? 'VEC2' : 'VEC3')
        .setArray(new Float32Array(array))
        .setBuffer(buffer),
    )
  }
  if (geometry.index) {
    primitive.setIndices(
      document.createAccessor().setArray(new Uint16Array(geometry.index.array)).setBuffer(buffer),
    )
  }
  scene.addChild(
    document
      .createNode(name)
      .setMesh(document.createMesh(name).addPrimitive(primitive))
      .setTranslation([x, y, z]),
  )
}

const paint = (name: string, color: number) =>
  document
    .createMaterial(name)
    .setBaseColorFactor([...new Color(color).toArray(), 1] as [number, number, number, number])
    .setRoughnessFactor(0.8)
    .setMetallicFactor(0)
const shell = paint('shell', 0xe0694f)
const grip = paint('grip', 0x2a2c30)
const metal = paint('metal', 0x9aa6ad).setMetallicFactor(0.35).setRoughnessFactor(0.45)
const blade = paint('blade', 0xffffff)
  .setDoubleSided(true)
  .setBaseColorTexture(
    document
      .createTexture('blade-markings')
      .setMimeType('image/png')
      .setImage(await sharp(Buffer.from(bladeMarkings())).png().toBuffer()),
  )

// The case: a rounded profile seen from the side, 3 inches long.
const [length, height, depth] = [3 * INCH, 2.8 * INCH, 1.4 * INCH]
const profile = new Shape()
profile.moveTo(0, 0.1 * INCH)
profile.lineTo(0, height - 1.1 * INCH)
profile.quadraticCurveTo(0, height, 1.1 * INCH, height)
profile.lineTo(length - 0.3 * INCH, height)
profile.quadraticCurveTo(length, height, length, height - 0.3 * INCH)
profile.lineTo(length, 0.1 * INCH)
profile.lineTo(length - 0.1 * INCH, 0)
profile.lineTo(0.1 * INCH, 0)
const cut = 0.08 * INCH
const caseShape = new ExtrudeGeometry(profile, {
  depth: depth - 2 * cut,
  bevelSize: cut,
  bevelThickness: cut,
  bevelSegments: 1,
  curveSegments: 5,
}).translate(0, 0, -depth / 2 + cut)
part('case', caseShape, shell, [0, 0, 0])
for (const side of [-1, 1]) {
  const disc = new CylinderGeometry(0.95 * INCH, 0.95 * INCH, 0.06 * INCH, 24).rotateX(Math.PI / 2)
  part('badge', disc, grip, [length / 2, height / 2, side * (depth / 2 + 0.02 * INCH)])
}
part('lock', new BoxGeometry(0.5 * INCH, 0.35 * INCH, 0.6 * INCH), grip, [-0.05 * INCH, 1.1 * INCH, 0])

// The blade leaves the front of the case, near the bottom, and the hook hangs from its end.
// Inches count from the hook, so the markings start there.
const reach = BLADE_INCHES * INCH
const strip = new PlaneGeometry(reach, INCH).rotateX(-Math.PI / 2)
// glTF measures textures from the top, and three.js from the bottom.
const uv = strip.getAttribute('uv')
for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
part('blade', strip, blade, [-reach / 2, 0.22 * INCH, 0])
part('hook', new BoxGeometry(0.05 * INCH, 0.45 * INCH, 0.8 * INCH), metal, [
  -reach - 0.02 * INCH,
  0.05 * INCH,
  0,
])

await new NodeIO().write(new URL('models/tape-measure.glb', import.meta.url).pathname, document)
