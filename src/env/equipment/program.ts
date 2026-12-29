import type { Consequence, World } from '../interaction/world'
import { number, tidyList } from './numbers'
import { arrange } from './order'
import type { Catalog, Values } from './outfit'

// A robot on a grid that follows a program of blocks. No three.js here. `board-models.ts` draws it.

/** The learner sets how often or how much. */
const amount = (name: string, min: number, max: number, value: number) =>
  number('amount', name, { min, max, step: 1, value })
const block = (name: string, about: string, ...controls: ReturnType<typeof number>[]) => ({
  name,
  about,
  movable: true,
  controls: [
    ...controls,
    number('position', 'place in the program', {
      min: 1,
      max: MOST_BLOCKS,
      step: 1,
      value: 0,
      on: ['program-board'],
      among: true,
      moves: ['Move it down', 'Move it up'],
    }),
  ],
})
export const MOST_BLOCKS = 16

export const PROGRAM = {
  'program-board': {
    name: 'program board',
    about: (values) => describe(boardOf(values)),
    holds: {
      action: 'place',
      only: [
        'block-forward',
        'block-left',
        'block-right',
        'block-pick-up',
        'block-repeat',
        'block-repeat-until-goal',
        'block-repeat-number',
        'block-if-wall',
        'block-if-gem',
        'block-else',
        'block-end',
        'block-set-number',
        'block-add-number',
      ],
      capacity: MOST_BLOCKS,
    },
    controls: [{ type: 'switch', property: 'on', name: 'robot', on: false }],
  },
  'block-forward': block('forward block', 'The robot goes one square ahead.'),
  'block-left': block('left turn block', 'The robot turns to its left and stays on its square.'),
  'block-right': block('right turn block', 'The robot turns to its right and stays on its square.'),
  'block-pick-up': block('pick up block', 'The robot picks up the gem on its square, when there is one.'),
  'block-repeat': block(
    'repeat block',
    'The robot does all blocks from here to its end block again and again, as often as it says.',
    amount('number of times', 2, 9, 2),
  ),
  'block-repeat-until-goal': block(
    'repeat until the goal block',
    'The robot does all blocks from here to its end block again and again. Before each round it looks if it is on the goal, and then it goes on after the end block.',
  ),
  'block-repeat-number': block(
    'repeat by the number block',
    'The robot does all blocks from here to its end block as often as the number in its memory says.',
  ),
  'block-if-wall': block(
    'if there is a wall block',
    'The robot looks ahead. It does the blocks from here to its end block, or to its or else block, only if it cannot go on.',
  ),
  'block-if-gem': block(
    'if there is a gem block',
    'The robot looks at its square. It does the blocks from here to its end block, or to its or else block, only if there is a gem.',
  ),
  'block-else': block(
    'or else block',
    'It stands between an if block and its end. The robot does the blocks after it when the answer is no.',
  ),
  'block-end': block('end block', 'It closes the last repeat or if block that is still open.'),
  'block-set-number': block(
    'set the number block',
    'The robot forgets the number in its memory and remembers this one.',
    amount('number', 0, 9, 0),
  ),
  'block-add-number': block(
    'add to the number block',
    'The robot adds this to the number in its memory.',
    amount('number', 1, 9, 1),
  ),
} satisfies Catalog

export type BlockKind = Exclude<keyof typeof PROGRAM, 'program-board'>
export interface Block {
  kind: BlockKind
  amount: number
}

// --- The grid ---

type Square = readonly [column: number, row: number]
const WAYS = ['up', 'right', 'down', 'left'] as const
const STEPS: readonly Square[] = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
]
const MOST_THINGS = 20

export interface Board {
  columns: number
  rows: number
  start: Square
  /** 0 is up, 1 right, 2 down and 3 left. */
  way: number
  goal?: Square
  walls: Square[]
  gems: Square[]
}

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)))
const same = ([a, b]: Square, [c, d]: Square) => a === c && b === d
/** "C2" is the third column from the left and the second row from the bottom. */
export const nameOf = ([column, row]: Square) => `${String.fromCharCode(64 + column)}${row}`

export function boardOf(values: Values = {}): Board {
  const columns = between(values.columns ?? 5, 2, 8)
  const rows = between(values.rows ?? 5, 2, 8)
  const inside = ([column, row]: Square) => column >= 1 && column <= columns && row >= 1 && row <= rows
  const start: Square = [
    between(values['start-column'] ?? 1, 1, columns),
    between(values['start-row'] ?? 1, 1, rows),
  ]
  const list = (name: string) =>
    Array.from({ length: MOST_THINGS }, (_, i): Square => [
      values[`${name}-${i + 1}-column`] ?? 0,
      values[`${name}-${i + 1}-row`] ?? 0,
    ]).filter((square, i, all) => inside(square) && all.findIndex((other) => same(other, square)) === i)
  const goal: Square = [values['goal-column'] ?? 0, values['goal-row'] ?? 0]
  const gems = list('gem')
  // A wall never makes a task impossible.
  const walls = list('wall').filter((wall) => ![start, goal, ...gems].some((square) => same(square, wall)))
  return {
    columns,
    rows,
    start,
    way: between(values['start-way'] ?? 0, 0, 3),
    goal: inside(goal) ? goal : undefined,
    walls,
    gems,
  }
}

function describe({ columns, rows, start, way, goal, walls, gems }: Board): string {
  const all = (squares: Square[]) => tidyList(squares.map(nameOf))
  return [
    `A grid with ${columns} columns, A to ${nameOf([columns, 1])[0]}, and ${rows} rows, 1 to ${rows} from the bottom. A robot stands on ${nameOf(start)} and faces ${WAYS[way]}.`,
    goal && `The goal is ${nameOf(goal)}.`,
    walls.length && `There ${walls.length === 1 ? 'is a wall' : 'are walls'} on ${all(walls)}.`,
    gems.length && `There ${gems.length === 1 ? 'is a gem' : 'are gems'} on ${all(gems)}.`,
    'Its program is the row of blocks beside the grid.',
  ]
    .filter(Boolean)
    .join(' ')
}

// --- Running ---

const OPENS: ReadonlySet<BlockKind> = new Set([
  'block-repeat',
  'block-repeat-until-goal',
  'block-repeat-number',
  'block-if-wall',
  'block-if-gem',
])
const isIf = (kind?: BlockKind) => kind === 'block-if-wall' || kind === 'block-if-gem'

/** How far each block is set in, or why the program cannot run. */
export function layout(blocks: readonly Block[]): { depth: number[]; closes: number[]; problem?: string } {
  const open: { at: number; otherwise?: number }[] = []
  const depth: number[] = []
  /** For a block that opens: where its part ends. For `else`: where the whole ends. */
  const closes: number[] = []
  let problem: string | undefined
  blocks.forEach(({ kind }, i) => {
    const last = open.at(-1)
    if (kind === 'block-end') {
      if (!last) problem ??= `Block ${i + 1} is an end, and there is nothing to close.`
      else {
        if (last.otherwise !== undefined) closes[last.otherwise] = i
        closes[last.at] ??= i
        open.pop()
      }
      depth.push(open.length)
    } else if (kind === 'block-else') {
      if (!open.some(({ at }) => isIf(blocks[at]!.kind)))
        problem ??= `Block ${i + 1} is an or else, and it needs an open if block before it.`
      else if (!isIf(blocks[last!.at]!.kind))
        problem ??= `Block ${i + 1} is an or else, and block ${last!.at + 1} needs its end block before that.`
      else if (last!.otherwise !== undefined)
        problem ??= `Block ${i + 1} is a second or else for block ${last!.at + 1}, and there can be only one.`
      else {
        closes[last!.at] = i
        last!.otherwise = i
      }
      depth.push(Math.max(0, open.length - 1))
    } else {
      depth.push(open.length)
      if (OPENS.has(kind)) open.push({ at: i })
    }
  })
  const left = open.at(-1)
  if (left) problem ??= `Block ${left.at + 1} opens a part, and no end block closes it.`
  return { depth, closes, problem }
}

export interface Place {
  square: Square
  way: number
  gems: number
}
export interface Run {
  /** Where the robot was, from the start on. A turn counts as a place too. */
  trace: Place[]
  number: number
  end: 'done' | 'crashed' | 'too-long'
  /** Gems that were picked up. */
  taken: Square[]
}
/** More than a sensible program on this grid needs, and quick for one that never ends. */
export const MOST_STEPS = 5000

export function run(board: Board, blocks: readonly Block[]): Run {
  const { closes } = layout(blocks)
  const taken: Square[] = []
  let now: Place = { square: board.start, way: board.way, gems: 0 }
  let memory = 0
  let steps = 0
  let end: Run['end'] = 'done'
  const trace = [now]
  const ahead = (): Square => [now.square[0] + STEPS[now.way]![0], now.square[1] + STEPS[now.way]![1]]
  const blocked = ([column, row]: Square) =>
    column < 1 ||
    row < 1 ||
    column > board.columns ||
    row > board.rows ||
    board.walls.some((wall) => same(wall, [column, row]))
  const gemHere = () =>
    board.gems.some((gem) => same(gem, now.square)) && !taken.some((gem) => same(gem, now.square))
  const atGoal = () => board.goal !== undefined && same(board.goal, now.square)
  const go = (next: Partial<Place>) => trace.push((now = { ...now, ...next }))

  /** Does the blocks from one place up to another. Returns false when the robot has to stop. */
  const perform = (from: number, to: number): boolean => {
    for (let i = from; i < to; i++) {
      if (++steps > MOST_STEPS) {
        end = 'too-long'
        return false
      }
      const { kind, amount: many } = blocks[i]!
      const close = closes[i] ?? i
      switch (kind) {
        case 'block-forward':
          if (blocked(ahead())) {
            end = 'crashed'
            return false
          }
          go({ square: ahead() })
          break
        case 'block-left':
          go({ way: (now.way + 3) % 4 })
          break
        case 'block-right':
          go({ way: (now.way + 1) % 4 })
          break
        case 'block-pick-up':
          if (gemHere()) {
            taken.push(now.square)
            go({ gems: now.gems + 1 })
          }
          break
        case 'block-set-number':
          memory = many
          break
        case 'block-add-number':
          memory += many
          break
        case 'block-repeat':
        case 'block-repeat-number': {
          const times = kind === 'block-repeat' ? many : memory
          for (let turn = 0; turn < times; turn++) if (!perform(i + 1, close)) return false
          i = close
          break
        }
        case 'block-repeat-until-goal':
          while (!atGoal()) {
            // An empty part would go on for good.
            if (++steps > MOST_STEPS) {
              end = 'too-long'
              return false
            }
            if (!perform(i + 1, close)) return false
          }
          i = close
          break
        case 'block-if-wall':
        case 'block-if-gem': {
          const yes = kind === 'block-if-wall' ? blocked(ahead()) : gemHere()
          const hasElse = blocks[close]?.kind === 'block-else'
          const last = hasElse ? closes[close]! : close
          if (yes ? !perform(i + 1, close) : hasElse && !perform(close + 1, last)) return false
          i = last
          break
        }
        default:
      }
    }
    return true
  }
  perform(0, blocks.length)
  return { trace, number: memory, end, taken }
}

/** The squares the robot was on, each time it came to one. */
export const squaresOf = ({ trace }: Run): Square[] =>
  trace.filter(({ square }, i) => !i || !same(square, trace[i - 1]!.square)).map(({ square }) => square)

/** The blocks on a board, in the order in which the robot does them. */
export const blocksOn = (world: World, order: readonly string[]): Block[] =>
  order.map((id) => ({
    kind: world.thing(id).equipment as BlockKind,
    amount: Number(world.value(id, 'amount') ?? 0),
  }))

const SAID: Record<BlockKind, (amount: number) => string> = {
  'block-forward': () => 'forward',
  'block-left': () => 'turn left',
  'block-right': () => 'turn right',
  'block-pick-up': () => 'pick up',
  'block-repeat': (many) => `repeat ${many} times`,
  'block-repeat-until-goal': () => 'repeat until the goal',
  'block-repeat-number': () => 'repeat by the number',
  'block-if-wall': () => 'if there is a wall',
  'block-if-gem': () => 'if there is a gem',
  'block-else': () => 'or else',
  'block-end': () => 'end',
  'block-set-number': (many) => `set the number to ${many}`,
  'block-add-number': (many) => `add ${many} to the number`,
}
const said = ({ kind, amount: many }: Block) => SAID[kind](many)
/** For checks, such as "repeat-4-forward-end". */
const written = (blocks: readonly Block[]) =>
  blocks
    .map(({ kind, amount: many }) => `${kind.replace('block-', '')}${many ? `-${many}` : ''}`)
    .join('-') || 'none'

export function simulateProgram(world: World): void {
  const boards = world.things
    .filter(({ equipment }) => equipment === 'program-board')
    .map(({ id, values }) => ({ id, board: boardOf(values), order: arrange(world, id, 'program') }))
  if (!boards.length) return

  const settle = ({ id, board, order }: (typeof boards)[number]) => {
    const blocks = blocksOn(world, order())
    const { problem } = layout(blocks)
    const running = world.value(id, 'on') === true && !problem
    const now = run(board, running ? blocks : [])
    const last = now.trace.at(-1)!
    const atGoal = running && board.goal !== undefined && same(board.goal, last.square)
    const squares = squaresOf(now).map(nameOf)
    const results = {
      blocks: blocks.length,
      program: written(blocks),
      square: nameOf(last.square).toLowerCase(),
      path: squares.join('-').toLowerCase(),
      gems: last.gems,
      number: now.number,
      crashed: now.end === 'crashed',
      'at-goal': atGoal && now.end === 'done',
      'goal-blocks': atGoal && now.end === 'done' ? blocks.length : 'none',
    }
    for (const [property, value] of Object.entries(results)) world.setValue(id, property, value)
    const place = `${nameOf(last.square)}, facing ${WAYS[last.way]}`
    const gems = board.gems.length ? `, with ${last.gems} of ${board.gems.length} gems` : ''
    const ended = {
      done: `it ends on ${place}${gems}`,
      crashed: `it bumps into a wall or the edge and stops on ${place}${gems}`,
      'too-long': `it is still not done after ${MOST_STEPS} steps, so it was stopped on ${place}${gems}`,
    }[now.end]
    const far = squares.length > 24 ? `${squares.slice(0, 24).join(', ')} and further` : squares.join(', ')
    world.setNote(
      id,
      running
        ? `the robot goes ${squares.length > 1 ? `through ${far}` : 'nowhere'}, and ${ended}${atGoal ? (now.end === 'done' ? '. That is the goal' : '. It is on the goal, but the program did not come to its end') : ''}`
        : `${blocks.length === 1 ? '1 block' : `${blocks.length || 'no'} blocks`} in the program, and the robot waits on ${place}`,
    )
  }
  boards.forEach(settle)

  world.addGuard(({ action, target }) => {
    const one = boards.find(({ id }) => id === target)
    if (action !== 'switch-on' || !one) return null
    const blocks = blocksOn(world, one.order())
    if (!blocks.length) return 'The robot does not start. There are no blocks in the program yet.'
    const { problem } = layout(blocks)
    return problem ? `The robot does not start. ${problem}` : null
  })

  world.addEffect(({ action, target, to, property }): Consequence | undefined => {
    if (action === 'travel' || action === 'inspect') return undefined
    const messages: string[] = []
    for (const one of boards) {
      const { id, order } = one
      const started = action === 'switch-on' && target === id
      const before = world.value(id, 'program')
      const blocks = blocksOn(world, order())
      if (!started && world.value(id, 'on') === true && before !== written(blocks)) {
        world.setValue(id, 'on', false)
        messages.push('The robot is back at the start.')
      }
      settle(one)
      if (started) {
        const note = world.noteOf(id)
        messages.push(`${note[0]!.toUpperCase()}${note.slice(1)}.`)
      }
      if (action === 'place' && to === id) messages.push(`It is block ${blocks.length} of the program.`)
      if (property === 'position' && order().includes(target))
        messages.push(`The program is now: ${blocks.map(said).join(', ')}.`)
    }
    return messages.length ? { message: messages.join(' ') } : undefined
  })
}
