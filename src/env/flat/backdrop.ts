import type { EnvironmentId } from '../../engine/environment'
import { COLOR, SAFETY } from '../look/palette'

// Flat drawings of each kind of place, in the colors of the 3D rooms. No three.js here.

type Shape = readonly [color: number, path: string]

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`
const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`

/** A row of upright things of different heights, such as books or tools, standing on `bottom`. */
function row(x: number, bottom: number, colors: readonly number[]): Shape[] {
  return colors.map((color, i) => {
    const height = 20 + ((i * 7) % 11)
    return [color, rect(x + i * 11, bottom - height, 9, height)]
  })
}

const books = [COLOR.coral, COLOR.teal, COLOR.brass, COLOR.denim, COLOR.plum, COLOR.cream, COLOR.leaf]

/** The floor and the bench or desk that things stand on. */
const room = (floor: number, top: number): Shape[] => [
  [floor, rect(0, 192, 400, 48)],
  [top, rect(20, 150, 360, 12)],
  [top, rect(34, 162, 12, 56)],
  [top, rect(354, 162, 12, 56)],
]

const PLACES: Record<EnvironmentId, { wall: number; shapes: Shape[] }> = {
  'study-nook': {
    wall: COLOR.spruce,
    shapes: [
      [COLOR.walnut, rect(28, 22, 100, 100)],
      ...row(38, 66, books),
      ...row(38, 112, [...books].reverse()),
      [COLOR.cream, rect(238, 20, 116, 88)],
      [COLOR.daylight, rect(245, 27, 48, 74) + rect(299, 27, 48, 74)],
      ...room(COLOR.walnut, COLOR.oak),
      [COLOR.brass, `M196 150v-46h4v46zM180 104l8-22h20l8 22z`],
    ],
  },
  classroom: {
    wall: COLOR.sky,
    shapes: [
      [COLOR.oak, rect(84, 18, 232, 98)],
      [COLOR.spruce, rect(91, 25, 218, 84)],
      [COLOR.paper, rect(110, 46, 90, 3) + rect(110, 62, 130, 3) + rect(110, 78, 70, 3)],
      [COLOR.paper, circle(354, 42, 18)],
      [COLOR.iron, `M352 30h4v13h9v3h-13z`],
      ...room(COLOR.pine, COLOR.oak),
    ],
  },
  workshop: {
    wall: COLOR.brick,
    shapes: [
      [COLOR.pine, rect(70, 18, 236, 98)],
      [COLOR.steel, `M96 32h44v14h-16v54h-12V46H96z`],
      [COLOR.steel, `M168 34h12v44h-12zM246 32l40 12-40 12z`],
      [COLOR.coral, rect(166, 78, 16, 26) + rect(232, 32, 14, 24)],
      [COLOR.iron, circle(252, 86, 17)],
      [COLOR.pine, circle(252, 86, 9)],
      [SAFETY.stop, rect(338, 66, 20, 48)],
      [COLOR.iron, `M342 56h16v4h-6v6h-6v-6h-4z`],
      ...room(COLOR.concrete, COLOR.oak),
    ],
  },
  'science-lab': {
    wall: COLOR.mint,
    shapes: [
      [COLOR.oak, rect(40, 84, 210, 8)],
      [COLOR.teal, `M66 40h16v16l14 28H52l14-28zM196 34h20v50h-20z`],
      [COLOR.coral, `M130 54h22v30h-22z`],
      [COLOR.paper, rect(290, 24, 76, 90)],
      [SAFETY.safe, `M320 40h16v14h14v16h-14v14h-16V70h-14V54h14z`],
      ...room(COLOR.concrete, COLOR.slate),
    ],
  },
  'field-station': {
    wall: COLOR.sky,
    shapes: [
      [COLOR.leaf, `M0 150c60-50 120-46 190-14s140 20 210-18v74H0z`],
      [COLOR.spruce, `M312 62l24 44h-12l18 36h-60l18-36h-12z`],
      [COLOR.oak, rect(52, 70, 8, 80) + rect(170, 70, 8, 80)],
      [COLOR.brick, `M36 72l79-38 79 38z`],
      [COLOR.lamplight, circle(262, 40, 16)],
      ...room(COLOR.leaf, COLOR.oak),
    ],
  },
  'test-hall': {
    wall: COLOR.concrete,
    shapes: [
      [
        COLOR.slate,
        rect(0, 0, 400, 14) + rect(40, 14, 6, 100) + rect(200, 14, 6, 100) + rect(354, 14, 6, 100),
      ],
      [COLOR.teal, rect(66, 40, 12, 110) + rect(118, 40, 12, 110) + rect(60, 34, 76, 12)],
      [COLOR.steel, rect(92, 46, 12, 34) + rect(92, 104, 12, 46) + rect(96, 80, 4, 24)],
      [COLOR.daylight, rect(230, 76, 110, 36)],
      [COLOR.denim, `M222 70h126v8h-126zM222 110h126v8h-126zM240 118h8v32h-8zM322 118h8v32h-8z`],
      ...room(COLOR.slate, COLOR.concrete),
    ],
  },
  'research-lab': {
    wall: COLOR.paper,
    shapes: [
      [COLOR.denim, rect(40, 26, 210, 34) + rect(40, 112, 210, 38)],
      [COLOR.daylight, rect(48, 32, 60, 22) + rect(115, 32, 60, 22) + rect(182, 32, 60, 22)],
      [COLOR.slate, rect(34, 104, 222, 8) + rect(64, 74, 52, 30)],
      [COLOR.leaf, rect(70, 80, 26, 14)],
      [COLOR.coral, `M206 66h8v20l12 18h-32l12-18z`],
      [COLOR.steel, rect(290, 30, 80, 120)],
      [COLOR.daylight, rect(298, 40, 64, 62)],
      ...room(COLOR.concrete, COLOR.slate),
    ],
  },
  'hydro-station': {
    wall: COLOR.sky,
    shapes: [
      [COLOR.leaf, `M0 130V70h110l130 60z`],
      [COLOR.denim, `M0 70V42h78l-22 28z`],
      [COLOR.oak, `M56 70l24-34h10l34 34z`],
      [COLOR.steel, `M104 74l128 50h40v8h-42L100 82z`],
      [COLOR.concrete, rect(262, 78, 84, 54)],
      [COLOR.copper, rect(286, 88, 36, 18)],
      [COLOR.teal, rect(290, 114, 28, 12)],
      [COLOR.steel, rect(302, 104, 4, 12)],
      ...room(COLOR.concrete, COLOR.iron),
    ],
  },
  clinic: {
    wall: COLOR.mint,
    shapes: [
      [COLOR.daylight, rect(28, 34, 60, 52)],
      [COLOR.steel, rect(120, 104, 8, 40) + rect(222, 104, 8, 40) + rect(116, 84, 6, 34)],
      [COLOR.paper, rect(120, 98, 112, 14) + rect(122, 90, 26, 10)],
      [COLOR.sky, rect(150, 92, 82, 10)],
      [COLOR.slate, rect(290, 44, 72, 46)],
      [COLOR.oak, rect(280, 108, 92, 8)],
      ...room(COLOR.concrete, COLOR.steel),
    ],
  },
  cleanroom: {
    wall: COLOR.paper,
    shapes: [
      [COLOR.steel, rect(130, 22, 2, 120) + rect(262, 22, 2, 120) + rect(290, 62, 78, 88)],
      [COLOR.daylight, rect(24, 36, 84, 54) + rect(300, 76, 58, 34)],
      [COLOR.denim, rect(40, 104, 30, 46) + rect(78, 104, 30, 46)],
      [COLOR.concrete, `M182 40h36l22 16-8 16-8-4v66h-20v-30h-8v30h-20v-66l-8 4-8-16z`],
      ...room(COLOR.concrete, COLOR.steel),
    ],
  },
  'grid-control': {
    wall: COLOR.slate,
    shapes: [
      [COLOR.spruce, rect(70, 22, 260, 84)],
      [COLOR.daylight, `M112 42h4l172 24-172 24h-4l160-24z` + rect(110, 42, 4, 48)],
      [COLOR.brass, rect(98, 32, 30, 18) + rect(98, 82, 30, 18) + rect(272, 56, 34, 20)],
      [COLOR.oak, rect(60, 122, 120, 6) + rect(220, 122, 120, 6)],
      [
        COLOR.rubber,
        rect(80, 100, 34, 20) + rect(124, 100, 34, 20) + rect(240, 100, 34, 20) + rect(284, 100, 34, 20),
      ],
      ...room(COLOR.concrete, COLOR.iron),
    ],
  },
  museum: {
    wall: COLOR.aubergine,
    shapes: [
      [COLOR.sandstone, rect(24, 14, 44, 10) + rect(30, 24, 32, 168)],
      [COLOR.sandstone, rect(332, 14, 44, 10) + rect(338, 24, 32, 168)],
      [COLOR.brass, rect(126, 22, 148, 92)],
      [COLOR.sky, rect(134, 30, 132, 76)],
      [COLOR.sandstone, `M134 106l44-52 30 34 18-20 40 38z`],
      ...room(COLOR.walnut, COLOR.oak),
    ],
  },
  'world-location': {
    wall: COLOR.sky,
    shapes: [
      [COLOR.walnut, rect(34, 24, 156, 88)],
      [COLOR.denim, rect(41, 31, 142, 74)],
      [COLOR.leaf, `M52 42h34l-8 20-14 6zM70 70l14 6-10 24zM104 44h62l-12 24-20 2-8 22-14-22z`],
      [COLOR.walnut, rect(293, 124, 14, 26)],
      [COLOR.denim, circle(300, 76, 50)],
      [COLOR.leaf, `M272 44l34-10 22 14-12 18 8 14-22 32-12-34-20-10z`],
      ...room(COLOR.oak, COLOR.walnut),
    ],
  },
}

const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`

/** Draws a place. It is decoration: the words beside it say everything it shows. */
export function drawBackdrop(environment: EnvironmentId): SVGSVGElement {
  const space = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(space, 'svg')
  svg.setAttribute('viewBox', '0 0 400 240')
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice')
  const { wall, shapes } = PLACES[environment]
  for (const [color, d] of [[wall, rect(0, 0, 400, 240)] as Shape, ...shapes]) {
    const path = document.createElementNS(space, 'path')
    path.setAttribute('fill', hex(color))
    path.setAttribute('d', d)
    svg.append(path)
  }
  return svg
}
