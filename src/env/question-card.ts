// What the board or the clipboard of a room shows during a lesson or an assessment. The page beside it has the same words and
// all the controls, so nobody has to read this one.

export interface QuestionCard {
  /** Such as "Question 2 of 6". */
  title: string
  /** Plain words. A new line starts a new line on the board. */
  text: string
  /** Address of a picture on this site. */
  image?: string
  /** What the picture shows, for when it does not load and there are no other words. */
  alt?: string
  /** Leaves it out in a room without a board, where a clipboard would cover what the lesson is about. */
  boardOnly?: boolean
}

/** Gets the drawing. `boardOnly` is that of the card. */
type Listener = (card: HTMLCanvasElement | null, boardOnly: boolean) => void

const SIZE = { width: 1024, height: 700 }
const EDGE = 56
const FONT = '"Atkinson Hyperlegible Next", system-ui, sans-serif'

function wrap(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  for (const part of text.split('\n')) {
    let line = ''
    for (const word of part.split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word
      if (line && context.measureText(longer).width > width) {
        lines.push(line)
        line = word
      } else line = longer
    }
    if (line) lines.push(line)
  }
  return lines
}

/** The first sentences of a text, at most as many as fit. One is always left. */
export function beginning(text: string, fits: (part: string) => boolean): string {
  // The number of a list item belongs to the sentence after it.
  const sentences = text.match(/(?:(?<=^|\n)\d{1,2}\. )?[^.!?\n]+(?:[.!?]+(?=\s|$)|\n|$|[.!?])\s*/g) ?? [
    text,
  ]
  let part = sentences[0]!
  for (const sentence of sentences.slice(1)) {
    if (!fits(part + sentence)) break
    part += sentence
  }
  return part.trim()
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

/** Letters of a lesson stay this large, so that they can be read from a seat. Questions are shown whole. */
const SMALLEST = { lesson: 48, question: 28 }

function draw({ title, text, boardOnly }: QuestionCard, image: HTMLImageElement | null): HTMLCanvasElement {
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
  const smallest = boardOnly ? SMALLEST.lesson : SMALLEST.question
  if (boardOnly) {
    context.font = `500 ${smallest}px ${FONT}`
    text = beginning(text, (part) => wrap(context, part, width).length * smallest * 1.3 <= room)
  }
  let size = 60
  let lines: string[]
  do {
    size -= 4
    context.font = `500 ${size}px ${FONT}`
    lines = wrap(context, text, width)
  } while (size > smallest && lines.length * size * 1.3 > room)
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
  #boardOnly = false
  #turn = 0
  readonly #listeners = new Set<Listener>()

  /** Puts up a card, or takes it down. The words do not wait for the picture. */
  async show(card: QuestionCard | null): Promise<void> {
    const turn = ++this.#turn
    this.#boardOnly = card?.boardOnly ?? false
    this.#put(card && draw(card, null))
    if (!card?.image) return
    const image = await load(card.image)
    if (turn !== this.#turn) return
    this.#put(draw(image || card.text ? card : { ...card, text: card.alt ?? '' }, image))
  }

  #put(drawn: HTMLCanvasElement | null) {
    this.#card = drawn
    for (const listener of this.#listeners) listener(drawn, this.#boardOnly)
  }

  /** Calls back at once with the card that is up, and with each new one. */
  follow(listener: Listener): () => void {
    this.#listeners.add(listener)
    if (this.#card) listener(this.#card, this.#boardOnly)
    return () => void this.#listeners.delete(listener)
  }
}
