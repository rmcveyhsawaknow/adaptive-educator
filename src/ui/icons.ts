// One set of line icons, drawn on a 24 by 24 grid. An icon never stands alone: pair it with words.

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  listen: 'M4 10v4h4l5 4V6L8 10zM16 9q3 3 0 6M18.5 6.5q5 5.5 0 11',
  gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  pause: 'M9 6v12M15 6v12',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1 1M17 17l1 1M18 6l-1 1M7 17l-1 1',
  book: 'M12 6q-4-3-9-1v13q5-2 9 1 4-3 9-1V5q-5-2-9 1zM12 6v13',
  star: 'M12 3l2.7 6 6.3.6-4.8 4.2 1.5 6.2L12 16.7 6.3 20l1.5-6.2L3 9.6 9.3 9z',
  path: 'M12 21V11M12 11L5 5M12 11l7-6M5 9V5h4M15 5h4v4',
  tool: 'M14 7a4 4 0 015-3l-2.5 2.5 1 2L20 8a4 4 0 01-6 3L6 20l-2.5-2.5L12 9z',
  flask: 'M9 3h6M10 3v6L4.5 19q-.5 2 1.5 2h12q2 0 1.5-2L14 9V3M7.5 15h9',
  globe: 'M12 3a9 9 0 100 18 9 9 0 000-18M3 12h18M12 3q-8 9 0 18M12 3q8 9 0 18',
  number: 'M5 8l3-2v12M13 8q0-2 2.5-2T18 8.5q0 2-5 9.5h5.5',
  paint: 'M4 20q0-5 4-5 3 0 3 2.5T7 20zM10 14L19 4l2 2-9 10',
  music: 'M9 18V5l10-2v12M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0M19 15a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0',
  people:
    'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7M2.5 20q0-6 6.5-6t6.5 6M16 5q4 0 4 3.2T16 11.5M18 14.5q3.5 1 3.5 5.5',
  person: 'M12 11a4 4 0 100-8 4 4 0 000 8M4 21q0-7 8-7t8 7',
  leaf: 'M5 19Q4 6 20 4q1 15-12 14M5 21Q8 13 14 10',
  bolt: 'M13 3L5 14h6l-1 7 9-12h-6z',
  check: 'M5 12.5l4.5 4.5L19 7',
  alert: 'M12 4L2.5 20h19zM12 10v4.5M12 17.3v.2',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  help: 'M9 9q0-3.5 3-3.5T15 9q0 2-3 3.5V15M12 18.5v.2',
  heart: 'M12 20Q3 14 3 8.5 3 5 6.5 5 10 5 12 8q2-3 5.5-3Q21 5 21 8.5 21 14 12 20',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1',
  car: 'M3 16v-4l3-1 2-4h8l2 4 3 1v4zM7 16a2 2 0 104 0M14 16a2 2 0 104 0',
  half: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 3v18M9 4v16M6 6.5v11',
  picture: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15.5 8.5h.2',
  minus: 'M12 3a9 9 0 100 18 9 9 0 000-18M8 12h8',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l3.5 2',
} as const

export type IconName = keyof typeof PATHS
export const ICON_NAMES = Object.keys(PATHS) as IconName[]

/** A decorative icon. Screen readers skip it, so the control it sits in needs its own label. */
export function icon(name: IconName): SVGSVGElement {
  const space = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(space, 'svg')
  svg.setAttribute('class', 'icon')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(space, 'path')
  path.setAttribute('d', PATHS[name])
  svg.append(path)
  return svg
}
