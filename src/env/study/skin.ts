import { SKIN } from '../look/palette'

// The colors of skin that a learner can give a study model of a person. The choice lasts for this visit and goes for
// every such model. It is not stored, because it could tell something about the learner (docs/privacy.md).

export interface SkinColor {
  name: string
  color: number
  /** The model has it already, as it was made. */
  made?: true
}

/** From light to dark. The middle one is the one in the files from art/study/human-body.ts. */
export const SKINS: readonly SkinColor[] = [
  { name: 'light', color: SKIN[0] },
  { name: 'light brown', color: SKIN[1] },
  { name: 'medium brown', color: 0xc98d6b, made: true },
  { name: 'brown', color: SKIN[3] },
  { name: 'dark brown', color: SKIN[4] },
]

let chosen = SKINS.findIndex(({ made }) => made)

export const skin = (): SkinColor => SKINS[chosen]

export function nextSkin(): void {
  chosen = (chosen + 1) % SKINS.length
}
