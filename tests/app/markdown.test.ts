import { describe, expect, it } from 'vitest'
import { boardText } from '../../src/app/text/board-text'
import { speakable } from '../../src/app/text/speakable'
import { parseInline, parseMarkdown } from '../../src/app/text/markdown'

const text = (value: string) => ({ type: 'text', text: value })
const em = (value: string) => ({ type: 'em', children: [text(value)] })

describe('inline text', () => {
  it.each<[string, unknown[]]>([
    ['plain', [text('plain')]],
    ['a **b** c', [text('a '), { type: 'strong', children: [text('b')] }, text(' c')]],
    ['*b* and _c_', [em('b'), text(' and '), em('c')]],
    ['snake_case_name', [text('snake_case_name')]],
    ['a _ b _ c', [text('a _ b _ c')]],
    ['3 * 4 * 5', [text('3 * 4 * 5')]],
    ['`a*b*`', [{ type: 'code', text: 'a*b*' }]],
    ['is $\\frac{1}{4}$ of', [text('is '), { type: 'math', text: '\\frac{1}{4}' }, text(' of')]],
    ['is 1$\\frac{1}{2}$ m', [text('is '), { type: 'math', text: '1\\frac{1}{2}' }, text(' m')]],
    ['12$\\frac{1}{2}$', [{ type: 'math', text: '12\\frac{1}{2}' }]],
    ['take 2 $\\frac{1}{2}$', [text('take 2 '), { type: 'math', text: '\\frac{1}{2}' }]],
    ['2$x$', [text('2'), { type: 'math', text: 'x' }]],
    ['$$a = b$$', [{ type: 'math', text: 'a = b', display: true }]],
    [
      'so $$a$$ and $b$',
      [text('so '), { type: 'math', text: 'a', display: true }, text(' and '), { type: 'math', text: 'b' }],
    ],
    ['from \\$\\$ to $a$', [text('from $$ to '), { type: 'math', text: 'a' }]],
    ['$a*b*c$', [{ type: 'math', text: 'a*b*c' }]],
    ['costs \\$5 or \\$6', [text('costs $5 or $6')]],
    ['\\*not\\*', [text('*not*')]],
    ['\\*not\\* but *this*', [text('*not* but '), em('this')]],
    [
      '**half $\\frac{1}{2}$**',
      [{ type: 'strong', children: [text('half '), { type: 'math', text: '\\frac{1}{2}' }] }],
    ],
    ['one\ntwo', [text('one two')]],
    ['one  \ntwo', [text('one'), { type: 'break' }, text('two')]],
    ['one\\\ntwo', [text('one'), { type: 'break' }, text('two')]],
    ['*one\\\ntwo*', [{ type: 'em', children: [text('one'), { type: 'break' }, text('two')] }]],
    ['one\\\\\ntwo', [text('one\\ two')]],
    ['<b>x</b>', [text('<b>x</b>')]],
  ])('%s', (source, expected) => {
    expect(parseInline(source)).toEqual(expected)
  })
})

it('reads paragraphs, lists, headings and quotes', () => {
  const source = '# Title\nFirst\nline\n\n- one\n  more\n- two\n\nThen:\n1. a\n2. b\n\n> said'
  expect(parseMarkdown(source)).toEqual([
    { type: 'heading', children: [text('Title')] },
    { type: 'paragraph', children: [text('First line')] },
    { type: 'list', ordered: false, items: [[text('one more')], [text('two')]] },
    { type: 'paragraph', children: [text('Then:')] },
    { type: 'list', ordered: true, items: [[text('a')], [text('b')]] },
    { type: 'quote', children: [text('said')] },
  ])
})

describe('lists with empty lines between their items', () => {
  const list = (ordered: boolean, ...items: string[]) => ({
    type: 'list',
    ordered,
    items: items.map((item) => [text(item)]),
  })
  it.each<[string, unknown[]]>([
    ['1. a\n\n2. b\n\n3. c', [list(true, 'a', 'b', 'c')]],
    ['- a\n\n- b', [list(false, 'a', 'b')]],
    ['1. a\n\n- b', [list(true, 'a'), list(false, 'b')]],
    [
      '1. a\n\nWait.\n\n2. b\n3. c',
      [
        list(true, 'a'),
        { type: 'paragraph', children: [text('Wait.')] },
        { ...list(true, 'b', 'c'), start: 2 },
      ],
    ],
    ['1970. a', [{ type: 'paragraph', children: [text('1970. a')] }]],
  ])('%j', (source, expected) => {
    expect(parseMarkdown(source)).toEqual(expected)
  })
})

it('writes and says a formula on a line of its own without dollar signs', () => {
  const source = 'It is so:\n\n$$a = \\frac{1}{2}$$\n\nHere, $a$ is a half.'
  expect(boardText(source)).toBe('It is so:\na = 1/2\nHere, a is a half.')
  expect(speakable(source)).toBe('It is so: a equals 1 over 2. Here, a is a half.')
})

it('gives each line of a poem a line of its own, on the page, on the board and read aloud', () => {
  for (const end of ['\\', '  ']) {
    const poem = `We wear the mask that grins and lies,${end}\nIt hides our cheeks and shades our eyes.`
    const lines = ['We wear the mask that grins and lies,', 'It hides our cheeks and shades our eyes.']
    const [block] = parseMarkdown(poem)
    expect(block).toEqual({
      type: 'paragraph',
      children: [text(lines[0]!), { type: 'break' }, text(lines[1]!)],
    })
    expect(boardText(poem)).toBe(lines.join('\n'))
    expect(speakable(poem)).toBe(lines.join(' '))
  }
})
