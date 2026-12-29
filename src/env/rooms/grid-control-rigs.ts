import { remade, type Panel } from '../equipment/rig-parts'
import type { Bring, Rig } from '../equipment/site-scene'
import { arrow, blob, line, screen, text } from '../lab/drawing'
import { COLOR, SAFETY } from '../look'
import {
  balance,
  hourOf,
  LINES,
  planOf,
  planYear,
  type Area,
  type LineId,
  type PlannedHour,
} from '../rigs/grid'
import { OPENING, protect, relaysOf, waits } from '../rigs/protection'
import { graph } from '../rigs/screens'

// What changes in the grid control center: the map of the grid, a day of the region, the relays and the yard line.

const { PI } = Math
type Size = [number, number]

export const BOARD = { at: [0, 1.72, 0], size: [3.1, 1.5] } satisfies Panel
export const PLANNER = { at: [0, 1.75, 0], size: [2.3, 1.15] } satisfies Panel
export const RELAYS = {
  map: { at: [-0.75, 1.72, 0], size: [1.35, 0.95] } as Panel,
  curves: { at: [0.75, 1.72, 0], size: [1.35, 0.95] } as Panel,
}
/** The parts of the line bay, from the line on the left to the substation on the right */
export const YARD = { y: 1.55, isolators: [-0.75, 0.95], breaker: 0.1, ground: -1.4 }

const WHITE = COLOR.daylight
const COLORS = {
  hydro: COLOR.denim,
  sun: SAFETY.caution,
  wind: 0x8fc3e8,
  battery: COLOR.leaf,
  gas: COLOR.oak,
  coal: 0x8a8480,
} as const
const PLACE: Record<Area, Size> = { north: [-1.05, -0.4], south: [-1.05, 0.42], city: [0.95, 0] }

/** A small gauge with its needle, for the frequency */
function gauge(context: CanvasRenderingContext2D, scale: number, [x, y]: Size, frequency: unknown) {
  const radius = 0.2 * scale
  const [cx, cy] = [x * scale, y * scale]
  const angle = (hertz: number) => PI * (1 + (Math.min(61, Math.max(59, hertz)) - 59) / 2)
  const arc = (from: number, to: number, color: string) => {
    context.strokeStyle = color
    context.lineWidth = 0.035 * scale
    context.lineCap = 'butt'
    context.beginPath()
    context.arc(cx, cy, radius, angle(from), angle(to))
    context.stroke()
  }
  arc(59, 61, '#8a5348')
  arc(59.3, 60.7, '#a8904c')
  arc(59.95, 60.05, '#7fd08f')
  if (typeof frequency === 'number') {
    const turn = angle(frequency)
    line(
      context,
      [
        [cx, cy],
        [cx + Math.cos(turn) * radius, cy + Math.sin(turn) * radius],
      ],
      WHITE,
      0.014 * scale,
    )
  }
  const words = typeof frequency === 'number' ? `${frequency.toFixed(3)} Hz` : 'dark'
  text(context, words, cx, cy + 0.075 * scale, 0.085 * scale, WHITE)
}

function drawGrid(context: CanvasRenderingContext2D, scale: number, { world, id, values, read }: Rig) {
  const now = hourOf(world, id)
  const found = balance(now, values)
  const [w, h] = [BOARD.size[0] * scale, BOARD.size[1] * scale]
  context.fillStyle = '#22333c'
  context.fillRect(-w / 2, -h / 2, w, h)
  for (const [line_, { name, from, to }] of Object.entries(LINES) as [LineId, (typeof LINES)[LineId]][]) {
    const [a, b] = [PLACE[from], PLACE[to]]
    const flow = found.flow[line_]
    const loading = found.loadings[line_]
    const isOut = line_ === now.out
    const color = isOut ? '#5d6f78' : loading > 100.5 ? '#ff8f73' : loading > 80 ? '#ffd34d' : '#8fd0b5'
    const along = (share: number): [number, number] => [
      (a[0] + (b[0] - a[0]) * share) * scale,
      (a[1] + (b[1] - a[1]) * share) * scale,
    ]
    if (isOut) context.setLineDash([10, 14])
    line(
      context,
      [along(0), along(1)],
      color,
      (isOut ? 0.008 : 0.012 + Math.min(1.3, loading / 100) * 0.02) * scale,
    )
    context.setLineDash([])
    if (!isOut && Math.abs(flow) >= 1)
      arrow(context, along(flow > 0 ? 0.6 : 0.68), along(flow > 0 ? 0.68 : 0.6), color, 0.03 * scale)
    // The name beside the line, clear of the areas
    const [x, y] = line_ === 'north-south' ? [-1.05, 0.02] : [-0.02, a[1] < 0 ? -0.36 : 0.36]
    if (line_ === 'north-south') {
      context.fillStyle = '#22333c'
      context.fillRect((x - 0.26) * scale, (y - 0.07) * scale, 0.52 * scale, 0.14 * scale)
    }
    text(context, name, x * scale, (y - 0.03) * scale, 0.055 * scale, WHITE)
    const words = isOut ? 'out of service' : `${Math.abs(Math.round(flow))} MW, ${Math.round(loading)}%`
    text(context, words, x * scale, (y + 0.035) * scale, 0.055 * scale, color)
  }
  const area = (name: string, [x, y]: Size, rows: [string, number, number][]) => {
    const [wide, high] = [0.72, 0.1 + rows.length * 0.085]
    context.fillStyle = '#31474f'
    context.fillRect((x - wide / 2) * scale, (y - high / 2) * scale, wide * scale, high * scale)
    text(context, name, x * scale, (y - high / 2 + 0.05) * scale, 0.06 * scale, WHITE)
    rows.forEach(([what, megawatts, color], i) => {
      const at = y - high / 2 + 0.135 + i * 0.082
      blob(context, [(x - wide / 2 + 0.05) * scale, at * scale, 0.022 * scale, 0.022 * scale], color)
      text(context, `${what} ${megawatts} MW`, (x + 0.03) * scale, at * scale, 0.056 * scale, WHITE)
    })
  }
  area('NORTH', PLACE.north, [
    ['hydro', now.hydro, COLORS.hydro],
    ['wind', found['wind-power'], COLORS.wind],
  ])
  area('SOUTH', PLACE.south, [
    ['steam', now.steam, COLORS.coal],
    ['sun', found['sun-power'], COLORS.sun],
  ])
  area('CITY', PLACE.city, [
    ['gas', now.gas, COLORS.gas],
    ['battery', now.battery, COLORS.battery],
  ])
  text(context, `${String(now.hour).padStart(2, '0')}:00`, 0, -0.63 * scale, 0.11 * scale, WHITE)
  gauge(context, scale, [1.2, -0.42], read('frequency'))
  text(context, `demand ${found.demand} MW`, 1.12 * scale, 0.42 * scale, 0.07 * scale, WHITE)
  text(context, `supply ${found.supply} MW`, 1.12 * scale, 0.52 * scale, 0.07 * scale, WHITE)
  if (found['cut-off'] > 0)
    text(
      context,
      `${Math.round(found['cut-off'])} MW cut off`,
      1.12 * scale,
      0.63 * scale,
      0.07 * scale,
      '#ff8f73',
    )
}

/** From bottom to top */
const STACK = ['hydro', 'coal', 'gas', 'wind', 'sun', 'battery'] as const satisfies (keyof PlannedHour)[]
function drawPlan(context: CanvasRenderingContext2D, scale: number, { world, id, values }: Rig) {
  const { hours, ...year } = planYear(planOf(world, id), values)
  const [w, h] = [PLANNER.size[0] * scale, PLANNER.size[1] * scale]
  context.fillStyle = '#22333c'
  context.fillRect(-w / 2, -h / 2, w, h)
  const [left, bottom, wide, high] = [-w * 0.46, h * 0.3, w * 0.92, h * 0.62]
  const top = Math.max(
    ...hours.map((hour) => STACK.reduce((sum, from) => sum + Math.max(0, hour[from]), 0)),
  )
  const bar = wide / 24
  hours.forEach((hour, i) => {
    let from = bottom
    for (const kind of STACK) {
      const tall = (Math.max(0, hour[kind]) / top) * high
      context.fillStyle = `#${COLORS[kind].toString(16).padStart(6, '0')}`
      context.fillRect(left + i * bar + bar * 0.06, from - tall, bar * 0.88, tall)
      from -= tall
    }
  })
  line(
    context,
    hours.map(({ demand }, i) => [left + (i + 0.5) * bar, bottom - (demand / top) * high]),
    WHITE,
    0.014 * scale,
  )
  const size = 0.058 * scale
  STACK.forEach((kind, i) => {
    const x = left + ((i + 0.4) * wide) / 7
    blob(context, [x - 0.12 * scale, h * 0.36, 0.022 * scale, 0.022 * scale], COLORS[kind])
    text(context, kind, x + 0.01 * scale, h * 0.36, size, WHITE)
  })
  text(context, 'line: demand', left + (6.45 * wide) / 7, h * 0.36, size, WHITE)
  text(context, 'one day, from midnight to midnight', 0, -h * 0.44, size, WHITE)
  text(
    context,
    `${Math.round(year['clean-share'])}% without CO₂, $${year.bill.toFixed(1)} for each MWh`,
    0,
    h * 0.455,
    size * 1.15,
    SAFETY.caution,
  )
}

function drawFeeder(context: CanvasRenderingContext2D, scale: number, { world, id, values }: Rig) {
  const relays = relaysOf(world, id)
  const { aOpens, bOpens, ...times } = protect(relays, values)
  const [w, h] = [RELAYS.map.size[0] * scale, RELAYS.map.size[1] * scale]
  context.fillStyle = '#22333c'
  context.fillRect(-w / 2, -h / 2, w, h)
  const at = (x: number, y = 0): [number, number] => [x * scale, y * scale]
  const [live, dead] = ['#ffd34d', '#7b8c94']
  const wire = (from: number, to: number, isLive: boolean) =>
    line(context, [at(from), at(to)], isLive ? live : dead, 0.018 * scale)
  wire(-0.56, -0.38, true)
  wire(-0.26, 0.1, !aOpens)
  wire(0.22, 0.6, !aOpens && !bOpens)
  text(context, 'substation', ...at(-0.5, 0.22), 0.055 * scale, WHITE)
  for (const [x, name, opens, time] of [
    [-0.32, 'A', aOpens, times['time-a']],
    [0.16, 'B', bOpens, times['time-b']],
  ] as const) {
    context.strokeStyle = opens ? '#7fd08f' : '#ff8f73'
    context.lineWidth = 0.012 * scale
    context.strokeRect(...at(x - 0.06, -0.06), 0.12 * scale, 0.12 * scale)
    if (opens) line(context, [at(x - 0.05, 0.04), at(x + 0.04, -0.05)], '#7fd08f', 0.012 * scale)
    else line(context, [at(x - 0.05), at(x + 0.05)], '#ff8f73', 0.012 * scale)
    text(context, `relay ${name}`, ...at(x, -0.25), 0.065 * scale, WHITE)
    text(
      context,
      time === undefined ? 'does not start' : `waits ${time.toFixed(2)} s`,
      ...at(x, -0.16),
      0.055 * scale,
      WHITE,
    )
    text(context, opens ? 'open' : 'closed', ...at(x, 0.12), 0.055 * scale, opens ? '#7fd08f' : '#ff8f73')
  }
  // The homes, half of them behind each relay
  for (const [x, isLive] of [
    [-0.08, !aOpens],
    [0.45, !aOpens && !bOpens],
  ] as const)
    for (let i = 0; i < 3; i++) {
      const [left, top] = [x - 0.13 + i * 0.13, 0.26]
      line(context, [at(left, 0), at(left, top)], isLive ? live : dead, 0.006 * scale)
      context.fillStyle = isLive ? live : '#46575f'
      context.fillRect(...at(left - 0.04, top), 0.08 * scale, 0.07 * scale)
      context.beginPath()
      for (const [dx, dy] of [
        [-0.055, 0],
        [0, -0.05],
        [0.055, 0],
      ] as const)
        context.lineTo(...at(left + dx, top + dy))
      context.fill()
    }
  if (relays.fault !== 'none') {
    const x = relays.fault === 'near' ? 0.02 : 0.56
    line(
      context,
      [at(x + 0.02, -0.1), at(x - 0.025, -0.02), at(x + 0.025, -0.02), at(x - 0.01, 0.07)],
      '#ff8f73',
      0.018 * scale,
    )
  }
  const words =
    relays.fault === 'none' ? 'no fault' : `fault ${relays.fault === 'near' ? 'before' : 'behind'} relay B`
  text(context, words, 0, 0.42 * scale, 0.065 * scale, WHITE)
}

function drawCurves(context: CanvasRenderingContext2D, scale: number, { world, id, values }: Rig) {
  const relays = relaysOf(world, id)
  const { current } = protect(relays, values)
  const [from, to] = [2, 4.3] // powers of ten, in A
  const curve = (setting: number, dial: number) =>
    Array.from({ length: 160 }, (_, i) => from + ((to - from) * i) / 159).flatMap((power) => {
      const time = waits(10 ** power, setting, dial)
      return time === undefined || time > 10 ? [] : [[power, Math.max(-2, Math.log10(time))] as const]
    })
  const fault = relays.fault === 'none' ? undefined : current.a
  graph(context, scale, RELAYS.curves.size, {
    x: [from, to],
    y: [-2, 1],
    across: 'current, 100 A to 20,000 A',
    up: '0.01 to 10 s, A yellow, B blue',
    lines: [
      { points: curve(relays['setting-a'], relays['dial-a']), color: SAFETY.caution },
      { points: curve(relays['setting-b'], relays['dial-b']), color: 0x8fc3e8 },
      ...(fault
        ? [
            {
              points: [
                [Math.min(to, Math.log10(fault)), -2],
                [Math.min(to, Math.log10(fault)), 1],
              ] as const,
              color: 0xff8f73,
              width: 2,
            },
          ]
        : []),
    ],
    marks: [{ y: Math.log10(OPENING), color: COLOR.steel }],
  })
}

const picture =
  (
    draw: (context: CanvasRenderingContext2D, scale: number, rig: Rig) => void,
    { at, size }: Panel,
  ): Bring =>
  (object, rig) => {
    const made = screen(object, size, at, (context, scale) => draw(context, scale, rig))
    return () => made.write()
  }

export const BRING: Record<string, Bring> = {
  'grid-board': picture(drawGrid, BOARD),
  'region-planner': picture(drawPlan, PLANNER),
  'relay-panel'(object, rig) {
    const [map, curves] = [
      picture(drawFeeder, RELAYS.map)(object, rig) as () => void,
      picture(drawCurves, RELAYS.curves)(object, rig) as () => void,
    ]
    return () => {
      map()
      curves()
    }
  },
  'line-bay'(object, { read }) {
    const parts = remade(object)
    return () => {
      const [isOpen, isApart, isTagged, isGrounded] = [
        read('breaker') === 'open',
        read('isolators') === 'open',
        read('tags') === 'on',
        read('ground') === 'closed',
      ]
      parts([isOpen, isApart, isTagged, isGrounded].join(), (kit) => {
        for (const x of YARD.isolators) {
          // The arm turns up around its left end.
          const turn = isApart ? 1.25 : 0
          kit.box([0.44, 0.035, 0.035], COLOR.copper, {
            at: [x - 0.21 + Math.cos(turn) * 0.21, YARD.y + 0.02 + Math.sin(turn) * 0.21, 0],
            turn: [0, 0, turn],
            finish: 'metal',
          })
          if (isTagged)
            kit
              .box([0.13, 0.19, 0.012], SAFETY.caution, { at: [x, 0.82, 0.12] })
              .box([0.09, 0.03, 0.014], SAFETY.stop, { at: [x, 0.86, 0.12] })
              .box([0.07, 0.06, 0.03], SAFETY.stop, { at: [x, 0.97, 0.12] })
              .ring(0.022, 0.006, COLOR.steel, { at: [x, 1.01, 0.12] })
        }
        const turn = isGrounded ? PI / 2 : 0.35
        kit.box([0.5, 0.03, 0.03], COLOR.leaf, {
          at: [YARD.ground + 0.01 + Math.cos(turn) * 0.24, 1.06 + Math.sin(turn) * 0.24, 0.02],
          turn: [0, 0, turn],
        })
        // The sign on the breaker
        kit.box([0.16, 0.1, 0.014], isOpen ? SAFETY.safe : SAFETY.stop, { at: [YARD.breaker, 0.78, 0.2] })
      })
    }
  },
}
