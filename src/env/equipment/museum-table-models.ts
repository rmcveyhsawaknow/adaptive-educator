import { Group, Object3D } from 'three'
import type { World } from '../interaction/world'
import { arrow, blob, line, text } from '../lab/drawing'
import { COLOR, Kit } from '../look'
import { yearName } from '../museum/wing'
import { buildForm } from '../museum/forms'
import { ART_SIZE, card, EVENT, flow } from './arranging-models'
import { wordOf } from './arranging'
import type { BoardModel } from './board-models'
import { artOf, formOf, MUSEUM_TABLE, ON_LINE, type Art } from './museum-table'
import { ON_WALL, WALL } from './order'
import { hex, plate } from './plate'

// How the timeline, the gallery wall and what goes on them look.

type Context = CanvasRenderingContext2D
const { PI, sin } = Math

/** The museum's own objects are about this much larger. */
const SMALL = 0.28
const LINE = { width: 1.14, depth: 0.23 }
const HANGING = { width: 0.98, depth: 0.42 }

/** Colors from dark to light. */
const TONES = {
  warm: ['#6b2f2a', '#b5523c', '#dd8a4a', '#eec36b', '#f7e6bd'],
  cool: ['#22374f', '#3c6a86', '#5f9c96', '#a6cdb8', '#e4f0e4'],
} as const

/** Each fills a square from −1 to 1, stretched to the frame. */
const PAINT: Record<Art, (context: Context, tones: readonly string[]) => void> = {
  landscape(c, [dark, deep, mid, light, pale]) {
    fill(c, pale!)
    blob(c, [0.45, -0.5, 0.18, 0.22], light!)
    blob(c, [-0.5, 0.35, 0.9, 0.6], mid!)
    blob(c, [0.65, 0.5, 0.9, 0.62], deep!)
    shape(
      c,
      [
        [-1, 0.55],
        [0.2, 0.3],
        [1, 0.6],
        [1, 1],
        [-1, 1],
      ],
      dark!,
    )
    shape(
      c,
      [
        [-0.55, 1],
        [0.05, 0.36],
        [0.1, 0.36],
        [0.15, 1],
      ],
      light!,
    )
  },
  'still-life'(c, [dark, deep, mid, light, pale]) {
    fill(c, mid!)
    shape(
      c,
      [
        [-1, 0.35],
        [1, 0.35],
        [1, 1],
        [-1, 1],
      ],
      dark!,
    )
    blob(c, [-0.35, 0.2, 0.3, 0.42], pale!)
    shape(
      c,
      [
        [-0.48, -0.6],
        [-0.2, -0.6],
        [-0.18, 0],
        [-0.52, 0],
      ],
      pale!,
    )
    c.strokeStyle = pale!
    c.lineWidth = 0.08
    c.beginPath()
    c.ellipse(-0.68, -0.1, 0.16, 0.28, 0, PI / 2, PI * 1.6)
    c.stroke()
    for (const [x, y] of [
      [0.18, 0.42],
      [0.62, 0.4],
      [0.4, 0.62],
    ] as const)
      blob(c, [x, y, 0.2, 0.24], x > 0.5 ? light! : deep!)
  },
  city(c, [dark, deep, mid, light, pale]) {
    fill(c, light!)
    blob(c, [0.1, 0.1, 0.42, 0.55], pale!)
    for (const [i, height] of [0.9, 1.3, 0.7, 1.5, 1, 1.2].entries()) {
      const x = -0.95 + i * 0.33
      c.fillStyle = [deep!, dark!, mid!][i % 3]!
      c.fillRect(x, 1 - height, 0.28, height)
      c.fillStyle = pale!
      for (let row = 0; row < 4; row++)
        c.fillRect(x + (row % 2 ? 0.05 : 0.16), 1.1 - height + row * 0.2, 0.06, 0.08)
    }
  },
  waves(c, [dark, deep, mid, light, pale]) {
    fill(c, pale!)
    for (const [i, color] of [light!, mid!, deep!, dark!].entries()) {
      const top = -0.4 + i * 0.36
      const points = Array.from({ length: 41 }, (_, k) => [-1 + k / 20, top + sin(k / 3 + i * 1.7) * 0.16])
      shape(c, [...points, [1, 1], [-1, 1]], color)
      line(
        c,
        points.map(([x, y]) => [x!, y! + 0.03]),
        pale!,
        0.03,
      )
    }
  },
  shapes(c, [dark, deep, mid, light, pale]) {
    fill(c, pale!)
    c.fillStyle = mid!
    c.fillRect(-0.85, -0.7, 0.8, 0.9)
    blob(c, [0.35, 0.1, 0.42, 0.55], deep!)
    blob(c, [0.35, 0.1, 0.2, 0.26], light!)
    line(
      c,
      [
        [-0.9, 0.85],
        [0.9, -0.85],
      ],
      dark!,
      0.09,
    )
    line(
      c,
      [
        [-0.6, 0.5],
        [0.85, 0.8],
      ],
      dark!,
      0.05,
    )
    c.fillStyle = dark!
    c.fillRect(-0.55, -0.4, 0.28, 0.32)
  },
  pattern(c, [dark, deep, , light]) {
    fill(c, light!)
    for (let row = 0; row < 4; row++)
      for (let column = 0; column < 5; column++) {
        const [x, y] = [-0.8 + column * 0.4, -0.75 + row * 0.5]
        blob(c, [x, y, 0.08, 0.2, 0.6], (row + column) % 2 ? dark! : deep!)
        line(
          c,
          [
            [x - 0.12, y + 0.17],
            [x + 0.08, y - 0.12],
          ],
          light!,
          0.02,
        )
      }
  },
}
const fill = (context: Context, color: string) => {
  context.fillStyle = color
  context.fillRect(-1, -1, 2, 2)
}
const shape = (context: Context, points: number[][], color: string) => {
  context.fillStyle = color
  context.beginPath()
  for (const [x, y] of points) context.lineTo(x!, y!)
  context.fill()
}

function artwork(art: Art, warm: boolean): Group {
  const { width, depth } = ART_SIZE
  return card([width, depth, 0.008], COLOR.brass, 320, (context, scale) => {
    context.beginPath()
    const [w, h] = [(width / 2 - 0.014) * scale, (depth / 2 - 0.014) * scale]
    context.rect(-w, -h, 2 * w, 2 * h)
    context.clip()
    context.scale(w, h)
    PAINT[art](context, TONES[warm ? 'warm' : 'cool'])
  })
}

/** The words on up to three lines, as large as they fit. */
function eventCard(words: string): Group {
  const { width, depth } = EVENT
  return card([width, depth, 0.004], COLOR.plum, 320, (context, scale) => {
    for (let size = 0.026; size > 0.01; size -= 0.002) {
      context.font = `600 ${size * scale}px sans-serif`
      const lines: string[] = []
      for (const word of words.split(/\s+/)) {
        const longer = lines.length ? `${lines.at(-1)} ${word}` : word
        if (lines.length && context.measureText(longer).width <= (width - 0.02) * scale)
          lines[lines.length - 1] = longer
        else lines.push(word)
      }
      const fits =
        lines.length * size * 1.2 < depth - 0.014 &&
        lines.every((one) => context.measureText(one).width <= (width - 0.02) * scale)
      if (!fits && size > 0.013) continue
      for (const [i, one] of lines.entries())
        text(context, one, 0, (i - (lines.length - 1) / 2) * size * 1.2 * scale, size * scale, COLOR.iron)
      return
    }
  })
}

function timeline(world: World, id: string): BoardModel {
  const slots = Array.from({ length: ON_LINE }, () => new Object3D())
  let marks: { x: number; year: string }[] = []
  const face = plate(LINE.width - 0.02, LINE.depth - 0.02, 1200, (context, scale) => {
    const [y, end] = [0.05 * scale, (LINE.width / 2 - 0.035) * scale]
    arrow(context, [-end, y], [end, y], COLOR.plum, 0.006 * scale)
    text(context, 'earliest', -end + 0.035 * scale, y + 0.032 * scale, 0.02 * scale, COLOR.plum)
    text(context, 'latest', end - 0.03 * scale, y + 0.032 * scale, 0.02 * scale, COLOR.plum)
    for (const { x, year } of marks) {
      blob(context, [x * scale, y, 0.008 * scale, 0.008 * scale], COLOR.plum)
      if (!year) continue
      context.fillStyle = hex(COLOR.paper)
      context.fillRect((x - 0.045) * scale, y + 0.014 * scale, 0.09 * scale, 0.034 * scale)
      text(context, year, x * scale, y + 0.032 * scale, 0.022 * scale, COLOR.iron)
    }
  })
  face.position.y = 0.0105
  const layOut = flow(world, id, slots, LINE.width - 0.03, [0.0112, -0.035])
  let seen = ''
  return {
    object: new Group().add(
      new Kit().box([LINE.width, 0.01, LINE.depth], COLOR.walnut, { at: [0, 0.005, 0] }).build(),
      face,
      ...slots,
    ),
    slots,
    update() {
      const on = layOut()
      const shown = world.value(id, 'dates') === 'shown'
      const now = JSON.stringify([on, shown])
      if (now === seen) return
      seen = now
      marks = on.map(({ id: one, slot }) => {
        const year = world.thing(one).values?.year
        return { x: slots[slot]!.position.x, year: shown && year !== undefined ? yearName(year) : '' }
      })
      face.write()
    },
  }
}

function wall(world: World, id: string): BoardModel {
  const slots = Array.from({ length: ON_WALL }, () => new Object3D())
  const kit = new Kit()
    .box([HANGING.width, 0.012, HANGING.depth], COLOR.aubergine, { at: [0, 0.006, 0] })
    .box([HANGING.width, 0.02, 0.014], COLOR.walnut, { at: [0, 0.01, HANGING.depth / 2] })
  const at = (column: number, level: number) =>
    [(column - (WALL.columns + 1) / 2) * 0.235, (level - (WALL.rows + 1) / 2) * 0.19] as const
  // A nail for each place
  for (let column = 1; column <= WALL.columns; column++)
    for (let level = 1; level <= WALL.rows; level++) {
      const [x, z] = at(column, level)
      kit.box([0.012, 0.004, 0.012], COLOR.brass, { at: [x, 0.013, z] })
    }
  return {
    object: new Group().add(kit.build(), ...slots),
    slots,
    update() {
      for (const thing of world.things) {
        const place = world.placeOf(thing.id)
        if (place.at !== 'on' || place.id !== id) continue
        const [x, z] = at(
          Number(world.value(thing.id, 'column')) || 1,
          Number(world.value(thing.id, 'level')) || 1,
        )
        slots[place.slot]!.position.set(x, 0.0155, z)
      }
    },
  }
}

export const isMuseumPiece = (equipment = ''): boolean => Object.hasOwn(MUSEUM_TABLE, equipment)

export function buildMuseumPiece(world: World, id: string, equipment: string): BoardModel {
  if (equipment === 'timeline') return timeline(world, id)
  if (equipment === 'gallery-wall') return wall(world, id)
  const thing = world.thing(id)
  const [form, art] = [formOf(equipment), artOf(equipment)]
  if (!form)
    return { object: art ? artwork(art, !!thing.values?.warm) : eventCard(wordOf(thing)), update() {} }
  const model = buildForm(form)
  model.scale.setScalar(SMALL)
  return { object: new Group().add(model), update() {} }
}
