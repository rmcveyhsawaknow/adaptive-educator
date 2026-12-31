import { Group } from 'three'
import type { World } from '../interaction/world'
import { line, text } from '../lab/drawing'
import { COLOR, Kit } from '../look'
import type { BoardModel } from './board-models'
import { labelsOf, tidy } from './numbers'
import { plate } from './plate'
import { shownOn, stepsOf, told, wordsOf } from './simulation'

// How the simulation board looks: a sloping screen with a line graph, which grows step by step while the model runs.

const [WIDTH, DEPTH] = [0.86, 0.56]
/** The graph on the screen, in meters from its middle. */
const GRAPH = { left: -0.34, right: 0.4, top: -0.145, bottom: 0.2 }
/** How long a run takes to draw, in seconds. */
const LASTS = 2.4
const PALE = '#a3adb3'

/** A round number at or above the highest value, with the steps between the labels. */
export function heightFor(most: number, least = 0): { from: number; to: number; step: number } {
  const span = Math.max(1e-6, most - least)
  const ten = 10 ** Math.floor(Math.log10(span / 4))
  const step = ([1, 2, 5, 10].find((one) => one * ten * 5 >= span) ?? 10) * ten
  const from = Math.floor(least / step + 1e-9) * step
  return {
    from: tidy(from),
    to: tidy(Math.max(from + step, Math.ceil(most / step - 1e-9) * step)),
    step: tidy(step),
  }
}

export function buildSimulation(world: World, id: string): BoardModel {
  const { values = {}, names } = world.thing(id)
  const words = wordsOf(names)
  const steps = stepsOf(values)
  const { limit } = values
  /** How many steps of the run are drawn */
  let reached = steps

  const face = plate(WIDTH, DEPTH, 1280, (context, scale) => {
    const { now, before } = shownOn(world, id)
    const lines = [...(now?.runs.map(({ amounts }) => amounts) ?? []), ...(before ? [before.mean] : [])]
    const all = lines.flat()
    const start = Number(world.value(id, 'start') ?? values.start ?? 100)
    // Whole runs decide about the height, so the axis stays as it is while the line grows.
    const highest = [...all, start, limit ?? start].reduce((a, b) => Math.max(a, b))
    const lowest = [...all, start, limit ?? 0].reduce((a, b) => Math.min(a, b), 0)
    const up = heightFor(highest * (highest > 0 ? 1.02 : 1), lowest)
    const x = (step: number) => (GRAPH.left + (step / steps) * (GRAPH.right - GRAPH.left)) * scale
    const y = (value: number) =>
      (GRAPH.bottom - ((value - up.from) / (up.to - up.from)) * (GRAPH.bottom - GRAPH.top)) * scale
    const write = (said: string, at: [number, number], size: number, color: number | string = COLOR.iron) =>
      text(context, said, at[0], at[1], size * scale, color)

    for (let value = up.from; value <= up.to + up.step / 2; value += up.step) {
      line(
        context,
        [
          [x(0), y(value)],
          [x(steps), y(value)],
        ],
        '#cfd6d8',
        0.001 * scale,
      )
      context.textAlign = 'right'
      write(told(tidy(value)), [x(0) - 0.01 * scale, y(value)], 0.022)
    }
    context.textAlign = 'center'
    for (const step of labelsOf({ from: 0, to: steps, step: 1 }))
      write(String(step), [x(step), (GRAPH.bottom + 0.02) * scale], 0.022)
    write(words.step, [x(steps / 2), (GRAPH.bottom + 0.054) * scale], 0.024)
    line(
      context,
      [
        [x(0), y(up.to)],
        [x(0), y(up.from)],
        [x(steps), y(up.from)],
      ],
      COLOR.iron,
      0.003 * scale,
    )
    context.textAlign = 'left'
    write(
      `${words.amount}${words.unit ? `, in ${words.unit}` : ''}`,
      [(-WIDTH / 2 + 0.03) * scale, -0.25 * scale],
      0.028,
    )

    if (limit !== undefined) {
      context.setLineDash([0.014 * scale, 0.01 * scale])
      line(
        context,
        [
          [x(0), y(limit)],
          [x(steps), y(limit)],
        ],
        COLOR.coral,
        0.003 * scale,
      )
      context.setLineDash([])
    }
    const draw = (amounts: readonly number[], color: number | string, width: number, last = steps) =>
      line(
        context,
        amounts.slice(0, last + 1).map((value, step) => [x(step), y(value)]),
        color,
        width * scale,
      )
    if (before) draw(before.mean, PALE, 0.005)
    if (now) {
      if (now.runs.length > 1) {
        context.globalAlpha = now.runs.length > 10 ? 0.16 : 0.4
        for (const { amounts } of now.runs) draw(amounts, COLOR.teal, 0.002, reached)
        context.globalAlpha = 1
      }
      draw(now.mean, COLOR.spruce, 0.006, reached)
    }

    // What the lines are, in the right order from new to old.
    const failed = (result: NonNullable<typeof now>) =>
      result.failed === undefined
        ? ''
        : result.runs.length > 1
          ? `, ${told(result.failed)} % of the runs failed`
          : result.failed
            ? ', failed'
            : ', did not fail'
    const many = now && now.runs.length > 1 ? `mean of ${now.runs.length} runs` : 'this run'
    if (now && reached >= steps)
      write(
        `${many}: ends at ${told(now.end)}${failed(now)}`,
        [(-WIDTH / 2 + 0.03) * scale, -0.213 * scale],
        0.024,
        COLOR.spruce,
      )
    else if (now)
      write(`${words.step} ${reached}`, [(-WIDTH / 2 + 0.03) * scale, -0.213 * scale], 0.024, COLOR.spruce)
    if (before)
      write(
        `the run before: ended at ${told(before.end)}${failed(before)}`,
        [(-WIDTH / 2 + 0.03) * scale, -0.178 * scale],
        0.024,
        '#6d777d',
      )
  })
  face.position.y = 0.0085
  const board = new Group().add(
    new Kit().box([WIDTH + 0.03, 0.016, DEPTH + 0.03], COLOR.iron, { at: [0, 0, 0] }).build(),
    face,
  )
  // It slopes toward the learner, like the graph board.
  const slope = 0.2
  board.rotation.x = slope
  board.position.y = (Math.sin(slope) * (DEPTH + 0.03)) / 2 + 0.01

  let [seen, made, time] = ['', shownOn(world, id).made, LASTS]
  return {
    object: new Group().add(board),
    update({ delta, reducedMotion }) {
      const shown = shownOn(world, id)
      if (shown.made !== made) {
        made = shown.made
        time = 0
      }
      time = !shown.now || reducedMotion ? LASTS : Math.min(LASTS, time + delta)
      reached = Math.floor((time / LASTS) * steps + 1e-9)
      const state = [
        made,
        Boolean(shown.now),
        Boolean(shown.before),
        reached,
        world.value(id, 'start'),
      ].join()
      if (state === seen) return
      seen = state
      face.write()
    },
  }
}
