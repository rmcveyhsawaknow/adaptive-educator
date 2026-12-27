// The learner's comfort settings. They live as attributes on <html>, and tokens.css does the rest.

export type Band = 'k-2' | '3-5' | '6-8' | '9-12' | 'adult'

export interface Look {
  /** Sets text size, target size and spacing. It says nothing about the level of the work. */
  band: Band
  /** `auto` follows the device. */
  theme: 'auto' | 'light' | 'dark'
  contrast: 'auto' | 'normal' | 'more'
  motion: 'auto' | 'normal' | 'less'
}

export const DEFAULT_LOOK: Readonly<Look> = { band: '6-8', theme: 'auto', contrast: 'auto', motion: 'auto' }

const moreContrast = () => matchMedia('(prefers-contrast: more)')
const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)')

let stopFollowing: AbortController | undefined

/** Applies the settings to the whole page, and follows the device for each one left on `auto`. */
export function applyLook(look: Partial<Look> = {}): void {
  const { band, theme, contrast, motion } = { ...DEFAULT_LOOK, ...look }
  const { dataset } = document.documentElement
  const update = () => {
    dataset.band = band
    if (theme === 'auto') delete dataset.theme
    else dataset.theme = theme
    dataset.contrast = contrast === 'auto' ? (moreContrast().matches ? 'more' : 'normal') : contrast
    dataset.motion = motion === 'auto' ? (lessMotion().matches ? 'less' : 'normal') : motion
  }
  update()
  stopFollowing?.abort()
  stopFollowing = new AbortController()
  for (const query of [moreContrast(), lessMotion()]) {
    query.addEventListener('change', update, { signal: stopFollowing.signal })
  }
}

/** True when movement should be cut short. Scenes and scripted animation check this. */
export const prefersLessMotion = (): boolean => document.documentElement.dataset.motion === 'less'
