// The part of Markdown that content may use (docs/content/schema.md). The result is page elements built
// one by one, so content can never add HTML, links or images of its own.
import { inlineMath } from '../../schema/text.ts'
import { el } from '../../ui'
import { mathElement } from './math.ts'

export type Inline =
  | { type: 'text' | 'code'; text: string }
  /** `display` puts the formula on a line of its own. */
  | { type: 'math'; text: string; display?: true }
  | { type: 'strong' | 'em'; children: Inline[] }
  | { type: 'break' }

export type Block =
  | { type: 'paragraph' | 'quote' | 'heading'; children: Inline[] }
  | {
      type: 'list'
      ordered: boolean
      /** The number of the first item, when it is not 1. */
      start?: number
      items: Inline[][]
    }

const escapes = /\\([\\$*_`#>.+-])/g
const token = new RegExp(
  [
    // Listed first, so an escaped star or backtick opens nothing.
    '(?<escape>\\\\[\\\\$*_`#>.+-])',
    `(?<math>${inlineMath.source})`,
    '(?<code>`[^`]+`)',
    '\\*\\*(?!\\s)(?<strong>(?:\\\\[^]|[^\\\\])+?)\\*\\*',
    '\\*(?!\\s)(?<em>(?:\\\\[^]|[^\\\\*])+)(?<!\\s)\\*',
    '(?<![\\w\\\\])_(?!\\s)(?<under>(?:\\\\[^]|[^\\\\_])+)(?<!\\s)_(?!\\w)',
    // Two spaces or a backslash at the end of a line, as in standard Markdown.
    '(?<break>(?: {2,}|\\\\)\\n)',
  ].join('|'),
  'g',
)

/**
 * Takes the whole number off the end of the text before a fraction, as in "1$\frac{1}{2}$". One formula shows,
 * writes and says it as a mixed number. Two parts would be 11/2 on a board.
 */
function wholeNumber(before: Inline[]): string {
  const last = before.at(-1)
  const whole = last?.type === 'text' && /(?<![\d.,/])\d+$/.exec(last.text)?.[0]
  if (!whole) return ''
  last.text = last.text.slice(0, -whole.length)
  if (!last.text) before.pop()
  return whole
}

export function parseInline(source: string): Inline[] {
  const out: Inline[] = []
  const plain = (text: string) => {
    if (text) out.push({ type: 'text', text: text.replaceAll(escapes, '$1').replaceAll('\n', ' ') })
  }
  let last = 0
  for (const match of source.matchAll(token)) {
    if (match.groups!.escape) continue
    plain(source.slice(last, match.index))
    last = match.index + match[0].length
    const { math, code, strong, em, under } = match.groups!
    if (math?.startsWith('$$')) out.push({ type: 'math', text: math.slice(2, -2), display: true })
    else if (math) {
      const text = math.slice(1, -1)
      out.push({ type: 'math', text: /^\s*\\[dt]?frac/.test(text) ? wholeNumber(out) + text : text })
    } else if (code) out.push({ type: 'code', text: code.slice(1, -1) })
    else if (strong) out.push({ type: 'strong', children: parseInline(strong) })
    else if (em ?? under) out.push({ type: 'em', children: parseInline(em ?? under) })
    else out.push({ type: 'break' })
  }
  plain(source.slice(last))
  return out
}

const bullet = /^\s*[-*+]\s+/
// A sentence can start with a longer number, such as a year: "1970. A man of 19 …"
const number = /^\s*(\d{1,2})[.)]\s+/

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = []
  for (const chunk of source.trim().split(/\n\s*\n/)) {
    // Lines are gathered first, because bold text may run over the end of a line.
    let open: { type: Block['type']; ordered?: boolean; start?: number; texts: string[] } | undefined
    const close = () => {
      if (open?.type === 'list') {
        const { ordered = false, start = 1 } = open
        const items = open.texts.map(parseInline)
        const before = blocks.at(-1)
        // Items with an empty line between them are still one list.
        if (before?.type === 'list' && before.ordered === ordered) before.items.push(...items)
        else blocks.push({ type: 'list', ordered, ...(start !== 1 && { start }), items })
      } else if (open) blocks.push({ type: open.type, children: parseInline(open.texts[0]) })
      open = undefined
    }
    for (const line of chunk.split('\n')) {
      const marker = bullet.exec(line) ?? number.exec(line)
      const heading = /^#{1,6}\s+/.exec(line)
      const quote = /^>\s?/.exec(line)
      if (marker) {
        const ordered = !bullet.test(line)
        if (open?.type !== 'list' || open.ordered !== ordered) {
          close()
          open = { type: 'list', ordered, start: ordered ? Number(marker[1]) : undefined, texts: [] }
        }
        open.texts.push(line.slice(marker[0].length))
      } else if (heading) {
        close()
        open = { type: 'heading', texts: [line.slice(heading[0].length)] }
        close()
      } else if (quote && open?.type !== 'quote') {
        close()
        open = { type: 'quote', texts: [line.slice(quote[0].length)] }
      } else if (open) {
        // Carries on the paragraph, the quote or the last item of the list.
        open.texts.push(`${open.texts.pop()}\n${quote ? line.slice(quote[0].length) : line.trimStart()}`)
      } else open = { type: 'paragraph', texts: [line] }
    }
    close()
  }
  return blocks
}

function inlineNodes(inlines: readonly Inline[]): Node[] {
  return inlines.map((inline) => {
    switch (inline.type) {
      case 'text':
        return document.createTextNode(inline.text)
      case 'code':
        return el('code', {}, inline.text)
      case 'math':
        return mathElement(inline.text, { display: inline.display })
      case 'break':
        return el('br')
      default:
        return el(inline.type, {}, ...inlineNodes(inline.children))
    }
  })
}

/** Block elements, for a body of text. Headings start at level 3, below the page and step titles. */
export function markdown(source: string): HTMLElement[] {
  return parseMarkdown(source).map((block) => {
    if (block.type === 'list')
      return el(
        block.ordered ? 'ol' : 'ul',
        { start: block.start },
        ...block.items.map((item) => el('li', {}, ...inlineNodes(item))),
      )
    const tag = { paragraph: 'p', quote: 'blockquote', heading: 'h3' } as const
    return el(tag[block.type], {}, ...inlineNodes(block.children))
  })
}

/** Text without blocks, for buttons and labels. */
export function inlineMarkdown(source: string): Node[] {
  return inlineNodes(parseInline(source.trim()))
}
