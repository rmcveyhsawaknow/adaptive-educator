// The part of Markdown that content may use (docs/content/schema.md). The result is page elements built
// one by one, so content can never add HTML, links or images of its own.
import { inlineMath } from '../../schema/text.ts'
import { h } from '../dom.ts'
import { mathElement } from './math.ts'

export type Inline =
  | { type: 'text' | 'code' | 'math'; text: string }
  | { type: 'strong' | 'em'; children: Inline[] }
  | { type: 'break' }

export type Block =
  | { type: 'paragraph' | 'quote' | 'heading'; children: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] }

const escapes = /\\([\\$*_`#>.+-])/g
const token = new RegExp(
  [
    // Listed first, so an escaped star or backtick opens nothing.
    '(?<escape>\\\\[\\\\$*_`#>.+-])',
    `(?<math>${inlineMath.source})`,
    '(?<code>`[^`]+`)',
    '\\*\\*(?!\\s)(?<strong>(?:\\\\.|[^\\\\])+?)\\*\\*',
    '\\*(?!\\s)(?<em>(?:\\\\.|[^\\\\*])+)(?<!\\s)\\*',
    '(?<![\\w\\\\])_(?<under>(?:\\\\.|[^\\\\_])+)_(?!\\w)',
    '(?<break> {2,}\\n)',
  ].join('|'),
  'g',
)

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
    if (math) out.push({ type: 'math', text: math.slice(1, -1) })
    else if (code) out.push({ type: 'code', text: code.slice(1, -1) })
    else if (strong) out.push({ type: 'strong', children: parseInline(strong) })
    else if (em ?? under) out.push({ type: 'em', children: parseInline(em ?? under) })
    else out.push({ type: 'break' })
  }
  plain(source.slice(last))
  return out
}

const bullet = /^\s*[-*+]\s+/
const number = /^\s*\d+[.)]\s+/

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = []
  for (const chunk of source.trim().split(/\n\s*\n/)) {
    let paragraph: string[] = []
    const flush = () => {
      if (paragraph.length > 0)
        blocks.push({ type: 'paragraph', children: parseInline(paragraph.join('\n')) })
      paragraph = []
    }
    for (const line of chunk.split('\n')) {
      const marker = bullet.exec(line) ?? number.exec(line)
      const previous = blocks.at(-1)
      if (marker) {
        const ordered = !bullet.test(line)
        const item = parseInline(line.slice(marker[0].length))
        const open = paragraph.length === 0 && previous?.type === 'list' && previous.ordered === ordered
        flush()
        if (open) previous.items.push(item)
        else blocks.push({ type: 'list', ordered, items: [item] })
      } else if (/^#{1,6}\s/.test(line)) {
        flush()
        blocks.push({ type: 'heading', children: parseInline(line.replace(/^#+\s+/, '')) })
      } else if (/^>\s?/.test(line)) {
        flush()
        blocks.push({ type: 'quote', children: parseInline(line.replace(/^>\s?/, '')) })
      } else paragraph.push(line)
    }
    flush()
  }
  return blocks
}

function inlineNodes(inlines: readonly Inline[]): Node[] {
  return inlines.map((inline) => {
    switch (inline.type) {
      case 'text':
        return document.createTextNode(inline.text)
      case 'code':
        return h('code', {}, inline.text)
      case 'math':
        return mathElement(inline.text)
      case 'break':
        return h('br')
      default:
        return h(inline.type, {}, inlineNodes(inline.children))
    }
  })
}

/** Block elements, for a body of text. Headings start at level 3, below the page and step titles. */
export function markdown(source: string): Node[] {
  return parseMarkdown(source).map((block) => {
    if (block.type === 'list')
      return h(
        block.ordered ? 'ol' : 'ul',
        {},
        block.items.map((item) => h('li', {}, inlineNodes(item))),
      )
    const tag = { paragraph: 'p', quote: 'blockquote', heading: 'h3' } as const
    return h(tag[block.type], {}, inlineNodes(block.children))
  })
}

/** Text without blocks, for buttons and labels. */
export function inlineMarkdown(source: string): Node[] {
  return inlineNodes(parseInline(source.trim()))
}
