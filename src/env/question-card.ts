// What the board or the clipboard of a room shows during an assessment. The page beside it has the same words and
// all the controls, so nobody has to read this one.

export interface QuestionCard {
  /** Such as "Question 2 of 6". */
  title: string
  /** Plain words. */
  text: string
  /** Address of a picture on this site. */
  image?: string
}

const SIZE = { width: 1024, height: 700 }
const EDGE = 56
const FONT = '"Atkinson Hyperlegible Next", system-ui, sans-serif'

function wrap(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word
    if (line && context.measureText(longer).width > width) {
      lines.push(line)
      line = word
    } else line = longer
  }
  return line ? [...lines, line] : lines
}

async function load(src: string): Promise<HTMLImageElement | null> {
  const image = new Image()
  image.src = src
  try {
    await image.decode()
    return image.naturalWidth ? image : null
  } catch {
    return null // the page shows it too, and says when it is missing
  }
}

export async function drawCard({ title, text, image: src }: QuestionCard): Promise<HTMLCanvasElement> {
  const image = src ? await load(src) : null
  const canvas = document.createElement('canvas')
  Object.assign(canvas, SIZE)
  const context = canvas.getContext('2d')!
  context.fillStyle = '#fffdf6'
  context.fillRect(0, 0, SIZE.width, SIZE.height)
  context.fillStyle = '#20575a'
  context.textBaseline = 'top'
  context.font = `700 44px ${FONT}`
  context.fillText(title, EDGE, EDGE)
  context.fillStyle = '#22303c'
  const [top, bottom] = [EDGE + 80, SIZE.height - EDGE]
  const width = SIZE.width - 2 * EDGE
  const room = image ? (bottom - top) / 2 : bottom - top
  let size = 60
  let lines: string[]
  do {
    size -= 4
    context.font = `500 ${size}px ${FONT}`
    lines = wrap(context, text, width)
  } while (size > 28 && lines.length * size * 1.3 > room)
  const fitting = Math.max(1, Math.floor(room / (size * 1.3)))
  if (lines.length > fitting) lines = [...lines.slice(0, fitting - 1), `${lines[fitting - 1]} …`]
  lines.forEach((line, i) => context.fillText(line, EDGE, top + i * size * 1.3))
  if (image) {
    const from = top + lines.length * size * 1.3 + 16
    const scale = Math.min(width / image.naturalWidth, (bottom - from) / image.naturalHeight)
    const [w, h] = [image.naturalWidth * scale, image.naturalHeight * scale]
    context.drawImage(image, (SIZE.width - w) / 2, from + (bottom - from - h) / 2, w, h)
  }
  return canvas
}

/** Holds the card that is up now, for whichever room is on screen. */
export class Board {
  #card: HTMLCanvasElement | null = null
  #turn = 0
  readonly #listeners = new Set<(card: HTMLCanvasElement | null) => void>()

  /** Puts up a card, or takes it down. */
  async show(card: QuestionCard | null): Promise<void> {
    const turn = ++this.#turn
    const drawn = card && (await drawCard(card))
    if (turn !== this.#turn) return
    this.#card = drawn
    for (const listener of this.#listeners) listener(drawn)
  }

  /** Calls back at once with the card that is up, and with each new one. */
  follow(listener: (card: HTMLCanvasElement | null) => void): () => void {
    this.#listeners.add(listener)
    if (this.#card) listener(this.#card)
    return () => void this.#listeners.delete(listener)
  }
}
