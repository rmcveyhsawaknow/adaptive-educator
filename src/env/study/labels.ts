import type { StudyModel } from '../../schema/content'

// The names of the parts beside a study model, each with a line to its part. They stand in two columns that keep still
// while the model turns. Where there is no room for that, only the part in question has its name on the picture, and all
// of them are in the list below it.

export interface Anchor {
  id: string
  /** Where the line ends on the part, in pixels. */
  x: number
  y: number
}

export interface Area {
  width: number
  /** The first and last pixel for labels, from the top. */
  top: number
  bottom: number
  /** The first pixel in the left column, when the page has words above it. */
  topLeft?: number
  /** The last pixel in the left column, when a close-up takes some of it. */
  bottomLeft?: number
  /** The model reaches from here to there, however it is turned. */
  from: number
  to: number
}

export interface Size {
  width: number
  height: number
}

export interface Spot {
  id: string
  side: 'left' | 'right' | 'top'
  /** The top left corner of the label. */
  x: number
  y: number
}

const GAP = 4
const EDGE = 8
/** Between a label and the model. */
export const CLEAR = 14

/** Whether there is a column for labels on both sides. */
export function hasColumns(area: Area, widest: number): boolean {
  return Math.min(area.from, area.width - area.to) >= widest + EDGE + CLEAR
}

/**
 * Where the labels go. Each stands on the side of its part, as near to its height as the others let it, and no two
 * lines on one side cross. What does not fit is left out, the last ones first, so put the important ones first.
 */
export function layOut(
  anchors: readonly Anchor[],
  area: Area,
  sizeOf: (id: string) => Size,
  sideBefore: (id: string) => 'left' | 'right' | undefined = () => undefined,
): Spot[] {
  const middle = (area.from + area.to) / 2
  const room = {
    left: (area.bottomLeft ?? area.bottom) - (area.topLeft ?? area.top),
    right: area.bottom - area.top,
  }
  const columns: Record<'left' | 'right', Anchor[]> = { left: [], right: [] }
  for (const anchor of anchors) {
    // Near the middle it stays where it was, so that it does not jump to and fro.
    const near = Math.abs(anchor.x - middle) < (area.to - area.from) * 0.12
    const freer = room.left > room.right ? 'left' : 'right'
    const own = near ? (sideBefore(anchor.id) ?? freer) : anchor.x < middle ? 'left' : 'right'
    const other = own === 'left' ? 'right' : 'left'
    const needs = sizeOf(anchor.id).height + GAP
    const side = [own, other].find((one) => room[one as 'left' | 'right'] >= needs) as 'left' | 'right'
    if (!side) continue
    room[side] -= needs
    columns[side].push(anchor)
  }
  return (['left', 'right'] as const).flatMap((side) => {
    const bottom = side === 'left' ? (area.bottomLeft ?? area.bottom) : area.bottom
    const top = side === 'left' ? (area.topLeft ?? area.top) : area.top
    const list = columns[side].sort((a, b) => a.y - b.y)
    let tops = stack(list)
    const start = side === 'left' ? area.from - CLEAR : area.to + CLEAR
    // Two lines that cross trade their places. Each trade makes the lines shorter, so this ends.
    for (let round = 0, isCrossed = true; isCrossed && round < list.length; round++) {
      isCrossed = false
      for (let i = 1; i < list.length; i++) {
        const heightOf = (n: number) => tops[n] + sizeOf(list[n].id).height / 2
        if (!cross(start, heightOf(i - 1), list[i - 1], heightOf(i), list[i])) continue
        ;[list[i - 1], list[i]] = [list[i], list[i - 1]]
        tops = stack(list)
        isCrossed = true
      }
    }
    return list.map(({ id }, i): Spot => {
      const { width } = sizeOf(id)
      return { id, side, x: side === 'left' ? start - width : start, y: tops[i] }
    })

    /** The tops of the labels, each as near to its part as the others let it. */
    function stack(list: readonly Anchor[]): number[] {
      const heights = list.map(({ id }) => sizeOf(id).height)
      const tops: number[] = []
      // Down the column, each below the one before it. Then back up, so that the last one fits.
      list.forEach(({ y }, i) => {
        const above = i ? tops[i - 1] + heights[i - 1] + GAP : top
        tops.push(Math.max(above, y - heights[i] / 2))
      })
      for (let i = list.length - 1, limit = bottom; i >= 0; i--) {
        tops[i] = Math.min(tops[i], limit - heights[i])
        limit = tops[i] - GAP
      }
      return tops
    }
  })
}

/** Whether the lines from two labels in one column, at x and the heights a and b, cross on the way to their parts. */
function cross(x: number, a: number, toA: Anchor, b: number, toB: Anchor): boolean {
  const at = (from: number, to: Anchor, where: number) => from + ((to.y - from) * (where - x)) / (to.x - x)
  // The shorter line ends on one side of the other, and it began on the other side.
  const end = Math.abs(toA.x - x) < Math.abs(toB.x - x) ? toA.x : toB.x
  return a < b !== at(a, toA, end) < at(b, toB, end)
}

/** One color for each group of parts. They differ in brightness too, and the names of the groups are in the panel. */
const GROUP_COLORS = [
  '#e69f00',
  '#56b4e9',
  '#009e73',
  '#f0e442',
  '#cc79a7',
  '#0072b2',
  '#d55e00',
  '#ffffff',
]

export function groupColor({ groups = [] }: Pick<StudyModel, 'groups'>, group: string | undefined) {
  const at = groups.findIndex(({ id }) => id === group)
  return at < 0 ? undefined : GROUP_COLORS[at]
}

const SVG = 'http://www.w3.org/2000/svg'

interface Label {
  button: HTMLButtonElement
  line: SVGLineElement
  end: SVGCircleElement
  size?: Size
  side?: 'left' | 'right'
}

/** What the labels show in this frame. */
export interface Shown {
  /** The parts to name, the most important first. */
  anchors: readonly Anchor[]
  /** The part in question: the one that was picked or that the learner points at. */
  subject?: string
  area: Area
}

/** The labels on the page. The pointer can press them. The keyboard and screen readers have the same in the list. */
export class Labels {
  readonly element = document.createElement('div')
  readonly #svg = document.createElementNS(SVG, 'svg')
  readonly #labels = new Map<string, Label>()
  #widest = 0

  /** The width of the widest label, in pixels. */
  get widest(): number {
    return this.#widest
  }

  constructor(model: StudyModel, onPress: (part: string) => void) {
    this.element.className = 'study-labels'
    this.element.setAttribute('aria-hidden', 'true')
    this.element.append(this.#svg)
    // The keys go on working in the picture after a click.
    this.element.addEventListener('mousedown', (event) => event.preventDefault())
    for (const { id, name, group } of model.parts) {
      const button = document.createElement('button')
      button.type = 'button'
      button.tabIndex = -1
      button.textContent = name
      button.dataset.part = id
      const color = groupColor(model, group)
      if (color) button.style.setProperty('--group', color)
      button.addEventListener('click', () => onPress(id))
      const line = document.createElementNS(SVG, 'line')
      const end = document.createElementNS(SVG, 'circle')
      end.setAttribute('r', '3')
      this.#svg.append(line, end)
      this.element.append(button)
      this.#labels.set(id, { button, line, end })
    }
  }

  /** Has the labels measured again, for example after the size of the text changed. */
  forget(): void {
    this.#widest = 0
  }

  #measure(): void {
    this.#widest = 0
    for (const label of this.#labels.values()) {
      label.button.hidden = false
      label.size = { width: label.button.offsetWidth, height: label.button.offsetHeight }
      this.#widest = Math.max(this.#widest, label.size.width)
    }
  }

  update({ anchors, subject, area }: Shown): void {
    if (!this.#widest) this.#measure()
    const sizeOf = (id: string) => this.#labels.get(id)!.size!
    const wide = hasColumns(area, this.#widest)
    const only = anchors.filter(({ id }) => id === subject)
    const spots: Spot[] = wide
      ? layOut(anchors, area, sizeOf, (id) => this.#labels.get(id)!.side)
      : only.map(({ id }) => ({
          id,
          side: 'top',
          x: Math.max(EDGE, (area.width - sizeOf(id).width) / 2),
          y: area.top,
        }))
    const spotOf = new Map(spots.map((spot) => [spot.id, spot]))
    for (const [id, { button, line, end }] of this.#labels) {
      const spot = spotOf.get(id)
      button.hidden = !spot
      for (const shape of [line, end]) shape.style.display = spot ? '' : 'none'
      if (!spot) continue
      const { x, y } = anchors.find((anchor) => anchor.id === id)!
      const { width, height } = sizeOf(id)
      if (spot.side !== 'top') this.#labels.get(id)!.side = spot.side
      const from =
        spot.side === 'top'
          ? [spot.x + width / 2, spot.y + height]
          : [spot.side === 'left' ? spot.x + width : spot.x, spot.y + height / 2]
      button.style.transform = `translate(${Math.round(spot.x)}px, ${Math.round(spot.y)}px)`
      button.classList.toggle('is-subject', id === subject)
      line.classList.toggle('is-subject', id === subject)
      const set = (shape: Element, values: Record<string, number>) => {
        for (const [name, value] of Object.entries(values)) shape.setAttribute(name, value.toFixed(1))
      }
      set(line, { x1: from[0], y1: from[1], x2: x, y2: y })
      set(end, { cx: x, cy: y })
    }
  }
}
