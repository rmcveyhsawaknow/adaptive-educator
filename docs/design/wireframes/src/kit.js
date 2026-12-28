// Building blocks for the wireframes. Every function returns an HTML string.

const ICONS = {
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
  open: 'M6 9l6 6 6-6',
  down: 'M5 7l14 10M19 9v8.5h-9',
  out: 'M14 4h6v6M20 4l-9 9M10 5H5v14h14v-5',
  full: 'M12 3a9 9 0 100 18 9 9 0 000-18M8 12.5l3 3 5.5-6',
  half: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 3v18M9 5v14M6 7.5v9',
  none: 'M12 3a9 9 0 100 18 9 9 0 000-18M8 12h8',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  up: 'M5 17L19 7M10 6.5h9V15',
  slower: 'M4 14l16-4M14.5 7l5.5 3-3.5 5',
  level: 'M4 12h16M15 7l5 5-5 5',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l3.5 2',
}
export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24"><path d="${ICONS[name]}"/></svg>`

// Simple sketches of each environment. The art direction (issue #30) decides how they really look.
const desk = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0h60l8 12H-8zM-4 12v24M64 12v24"/></g>`
const pupil = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="#d5d9df"><path d="M-16 34q0-22 16-22t16 22z"/><circle r="10"/></g>`
const SCENES = {
  classroom: `<path d="M0 150h360M90 30h180v66H90zM20 30h44v60H20zM42 30v60M20 60h44"/>${pupil(70, 118)}${pupil(300, 120)}${desk(40, 152)}${desk(268, 152)}${desk(150, 172, 1.1)}`,
  nook: `<path d="M0 156h360M36 26h84v80H36zM78 26v80M36 66h84M250 34h84M250 74h84M258 34V14M270 34V10M284 34V16M300 74V50M314 74V46M262 74V54"/><path fill="#d5d9df" d="M218 176v-44q0-16 18-16h40q18 0 18 16v44z"/><path d="M60 146h110v10H60zM70 156v36M160 156v36M140 146v-26M126 120h28l-6-14h-16z"/>`,
  sciencelab: `<path d="M0 128h360M30 20h110v54H30zM220 20h110v54H220zM85 20v54M275 20v54"/><path fill="#d5d9df" d="M20 142h320v14H20z"/><path d="M34 156v44M326 156v44M70 142v-30h34v30zM84 112V98M94 112V98M150 142q0-18 14-18t14 18M164 124v-8M220 142l12-26V98h12v18l12 26z"/><path stroke="#b65a00" d="M104 126h46M178 132h50"/>`,
  weld: `<path d="M0 142h360M26 18v124M334 18v124M26 18h308"/><path stroke-dasharray="5 6" d="M60 18v124M96 18v124M264 18v124M300 18v124"/><path fill="#d5d9df" d="M80 150h200v12H80z"/><path d="M96 162v38M264 162v38M130 150v-10h50v10M180 150v-10h50v10M288 200v-60h44v60zM296 150h28v16h-28zM288 180q-40 10-50-30l-46-24"/><path stroke="#b65a00" stroke-width="3" d="M180 138v-12M172 134l-9-8M189 134l9-8"/>`,
  wood: `<path d="M0 128h360M40 18h280v70H40zM70 32v36M64 32h12M110 32l26 36M160 32v40h20V32zM216 32h40v12h-40zM236 44v28M284 34v32M276 34h16"/><path fill="#d5d9df" d="M24 146h312v14H24z"/><path d="M44 160v40M316 160v40M110 146v-10h130v10M120 146v-5M130 146v-5M140 146v-5M150 146v-5M160 146v-5M170 146v-5"/>`,
  museum: `<path d="M0 158h360M20 158V22M44 158V22M316 158V22M340 158V22M12 22h40M308 22h40M12 14h336"/><path fill="#d5d9df" d="M140 122l40-62 40 62z"/><path d="M124 122h112v36H124zM70 158v-44h36v44M88 114V96M80 96h16M256 158v-44h36v44M266 114q0-18 8-18t8 18"/>`,
  globe: `<circle cx="180" cy="98" r="76" fill="#d5d9df"/><path d="M104 98h152M180 22q-66 76 0 152M180 22q66 76 0 152M116 58h128M116 138h128"/><path stroke="#b65a00" stroke-width="3" d="M150 74q34-40 66 34"/><circle cx="150" cy="74" r="5" fill="#b65a00"/><circle cx="216" cy="108" r="5" fill="#b65a00"/>`,
  blocks: `<path d="M0 142h360"/><path fill="#d5d9df" d="M20 154h320v12H20z"/><path d="M60 130h180v24H60zM60 130l-8-6v24l8 6M76 142h148"/><path stroke="#b65a00" d="M60 104h30v20H60zM90 104h30v20H90zM120 104h30v20h-30z"/><path d="M262 124h30v30h-30zM298 124h30v30h-30zM280 92h30v30h-30z"/>`,
}
export const scene = (name, height, over = '') =>
  `<div class="scene" style="height:${height}px"><svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#5d6470" stroke-width="2">${SCENES[name]}</svg>${over}</div>`
export const over = (html, edge = 'top') => `<div class="over" style="${edge}:10px">${html}</div>`

export const head = (title, { left = 'back', right = [] } = {}) =>
  `<header>${left ? `<span class="icon-btn">${icon(left)}</span>` : ''}<b>${title}</b>${right.map((r) => (r === 'avatar' ? avatar() : `<span class="icon-btn">${icon(r)}</span>`)).join('')}</header>`
export const avatar = (name = 'person') => `<span class="avatar">${icon(name)}</span>`
export const body = (html, cls = '') => `<div class="body ${cls}">${html}</div>`
export const foot = (html) => `<div class="foot">${html}</div>`
export const btn = (label, cls = '') => `<div class="btn ${cls}">${label}</div>`
export const row = (...items) => `<div class="row">${items.join('')}</div>`
export const card = (html, cls = '') => `<div class="card ${cls}">${html}</div>`
export const tag = (text) => `<span class="tag">${text}</span>`
export const grid = (n, items) => `<div class="grid" style="--n:${n}">${items.join('')}</div>`
export const tile = (name, label, cls = '') =>
  `<div class="tile ${cls}">${name ? icon(name) : ''}<span>${label}</span></div>`
/** Text with a listen button. Used wherever reading must not be a barrier. */
export const say = (text) => `<div class="say">${icon('listen')}<h2 class="grow">${text}</h2></div>`
export const note = (text, name = 'alert') => `<div class="note">${icon(name)}<span>${text}</span></div>`
export const bar = (percent, baseline) =>
  `<div class="bar"><i style="width:${percent}%"></i>${baseline ? `<u style="left:${baseline}%"></u>` : ''}</div>`
/** An estimate drawn with its uncertainty, so a weak estimate looks weak. */
export const range = (low, mid, high) =>
  `<div class="range"><i style="left:${low}%;width:${high - low}%"></i><b style="left:${mid}%"></b></div>`
export const bones = (...heights) =>
  heights.map((h) => `<div class="sk" style="height:${h}px"></div>`).join('')
export const dialog = (html) => `<div class="scrim"><div class="dialog">${html}</div></div>`

const TABS = {
  k2: [
    ['sun', 'Today'],
    ['tool', 'Try'],
    ['star', 'Me'],
  ],
  g35: [
    ['sun', 'Today'],
    ['book', 'Courses'],
    ['star', 'Strengths'],
    ['tool', 'Try-outs'],
  ],
}
const DEFAULT_TABS = [
  ['sun', 'Today'],
  ['book', 'Courses'],
  ['star', 'Strengths'],
  ['path', 'Paths'],
]
export const tabs = (band, here) =>
  `<nav>${(TABS[band] ?? DEFAULT_TABS).map(([i, t], n) => `<span class="${n === here ? 'here' : ''}">${icon(i)}${t}</span>`).join('')}</nav>`

/** One captioned phone or wide screen. */
export const frame = (band, title, caption, html, wide = false) =>
  `<figure class="${wide ? 'wide' : ''}"><figcaption><b>${title}</b>${caption}</figcaption><div class="frame ${band}">${html}</div></figure>`
export const sheet = ([id, frames]) => `<section class="sheet" id="${id}">${frames.join('')}</section>`
