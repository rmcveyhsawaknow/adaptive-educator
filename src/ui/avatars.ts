// The pictures a learner can choose from. Never a photo (docs/privacy.md, P3). Saved by id, so keep the ids.
// Like photographs, they keep their colors in every theme. Each is drawn on a 48 by 48 grid.

const eyes = (y: number, apart = 7) =>
  `<g fill="#1d2a2c"><circle cx="${24 - apart}" cy="${y}" r="2.4"/><circle cx="${24 + apart}" cy="${y}" r="2.4"/></g>`
const smile = (y: number) =>
  `<path d="M20 ${y}q4 4 8 0" fill="none" stroke="#1d2a2c" stroke-width="2" stroke-linecap="round"/>`

const AVATARS = {
  fox: {
    name: 'Fox',
    ground: '#cfe6df',
    art: `<path d="M9 9l10 7h10l10-7-1 17q-3 9-14 14Q13 35 10 26z" fill="#d9692b"/><path d="M10 26q7 0 14 9 7-9 14-9-3 9-14 14Q13 35 10 26z" fill="#fff6ea"/>${eyes(23)}<circle cx="24" cy="35" r="2.6" fill="#1d2a2c"/>`,
  },
  owl: {
    name: 'Owl',
    ground: '#f5dfae',
    art: `<path d="M11 9l7 4h12l7-4v18q0 13-13 13T11 27z" fill="#6f5a8c"/><circle cx="18" cy="22" r="6.5" fill="#fff6ea"/><circle cx="30" cy="22" r="6.5" fill="#fff6ea"/>${eyes(22, 6)}<path d="M21.5 27h5L24 32z" fill="#e29a2d"/>`,
  },
  frog: {
    name: 'Frog',
    ground: '#fbd9cb',
    art: `<g fill="#4b9a55"><circle cx="15" cy="16" r="7"/><circle cx="33" cy="16" r="7"/><ellipse cx="24" cy="27" rx="16" ry="12"/></g><circle cx="15" cy="16" r="4.5" fill="#fff6ea"/><circle cx="33" cy="16" r="4.5" fill="#fff6ea"/>${eyes(16, 9)}<path d="M15 29q9 7 18 0" fill="none" stroke="#1d2a2c" stroke-width="2" stroke-linecap="round"/>`,
  },
  bear: {
    name: 'Bear',
    ground: '#cbdff2',
    art: `<g fill="#8a5a3b"><circle cx="13" cy="14" r="5.5"/><circle cx="35" cy="14" r="5.5"/><circle cx="24" cy="25" r="15"/></g><ellipse cx="24" cy="31" rx="7" ry="5.5" fill="#f0d9bd"/>${eyes(22)}<ellipse cx="24" cy="28.5" rx="2.6" ry="1.8" fill="#1d2a2c"/>${smile(32)}`,
  },
  robot: {
    name: 'Robot',
    ground: '#f3d3e2',
    art: `<path d="M24 13V7" stroke="#48595b" stroke-width="2.5"/><circle cx="24" cy="7" r="2.8" fill="#d9692b"/><rect x="9" y="13" width="30" height="25" rx="6" fill="#7d98a1"/><rect x="13" y="18" width="22" height="9" rx="4" fill="#eaf6f5"/>${eyes(22.5, 5)}<path d="M17 32h14" stroke="#1d2a2c" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 4"/>`,
  },
  rocket: {
    name: 'Rocket',
    ground: '#ccd3ee',
    art: `<path d="M16 27l-6 9 8-1zM32 27l6 9-8-1z" fill="#b8402f"/><path d="M24 5q10 9 8 30H16Q14 14 24 5z" fill="#fff6ea"/><path d="M24 5q5 4.5 7 11H17q2-6.5 7-11z" fill="#d9692b"/><circle cx="24" cy="23" r="4" fill="#4a7fa8"/><path d="M20 35h8l-4 9z" fill="#e9b03b"/>`,
  },
  star: {
    name: 'Star',
    ground: '#d6d0ee',
    art: `<path d="M24 6l5.5 11.5 12.5 1.5-9.3 8.600L35.2 40 24 33.8 12.8 40l2.5-12.400L6 19l12.5-1.500z" fill="#e9b03b" stroke="#e9b03b" stroke-width="2" stroke-linejoin="round"/>${eyes(23, 4.5)}${smile(27)}`,
  },
  tree: {
    name: 'Tree',
    ground: '#fbe7b8',
    art: `<rect x="21" y="30" width="6" height="12" rx="1" fill="#8a5a3b"/><g fill="#3f8558"><circle cx="24" cy="15" r="10"/><circle cx="15" cy="24" r="9"/><circle cx="33" cy="24" r="9"/></g>${eyes(20, 5)}${smile(24)}`,
  },
} as const

export type AvatarId = keyof typeof AVATARS
export const AVATAR_IDS = Object.keys(AVATARS) as AvatarId[]
export const avatarName = (id: AvatarId): string => AVATARS[id].name

const isAvatar = (id: string): id is AvatarId => Object.hasOwn(AVATARS, id)

/** A decorative picture, next to the nickname. An id from a newer version shows the star. */
export function avatar(id: string): SVGSVGElement {
  const { ground, art } = AVATARS[isAvatar(id) ? id : 'star']
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'avatar')
  svg.setAttribute('viewBox', '0 0 48 48')
  svg.setAttribute('aria-hidden', 'true')
  // Only the fixed drawings above end up here, never anything a learner or a file supplies.
  svg.innerHTML = `<circle cx="24" cy="24" r="24" fill="${ground}"/>${art}`
  return svg
}
