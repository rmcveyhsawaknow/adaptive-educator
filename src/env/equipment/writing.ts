import { text } from '../lab/drawing'
import { COLOR } from '../look'

/** Words around the middle on as many lines as they need, as large as they fit. Only very long ones are cut. */
export function writing(
  context: CanvasRenderingContext2D,
  words: string,
  [width, depth]: [number, number],
  scale: number,
  largest = 0.026,
): void {
  const smallest = 0.0075
  for (let size = largest; ; size = Math.max(smallest, size * 0.92)) {
    context.font = `600 ${size * scale}px sans-serif`
    const wide = (line: string) => context.measureText(line).width > width * scale
    const lines: string[] = []
    for (const word of words.split(/[ \n]+/)) {
      const longer = lines.length ? `${lines.at(-1)} ${word}` : word
      if (lines.length && !wide(longer)) lines[lines.length - 1] = longer
      else lines.push(word)
    }
    const most = Math.max(1, Math.floor(depth / (size * 1.18)))
    if (size > smallest && (lines.length > most || lines.some(wide))) continue
    const shown = lines.slice(0, most)
    if (lines.length > most) shown[most - 1] += ' …'
    for (const [i, one] of shown.entries())
      text(context, one, 0, (i - (shown.length - 1) / 2) * size * 1.18 * scale, size * scale, COLOR.iron)
    return
  }
}
