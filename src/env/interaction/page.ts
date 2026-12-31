import type { MotionWords } from '../study/motion'

/** What the page covers of the picture, in pixels. */
export interface Taken {
  /** From the top left corner. */
  width: number
  height: number
  /** The strip at the top with the buttons. */
  strip: number
}
export const NOTHING_TAKEN: Taken = { width: 0, height: 0, strip: 0 }

/** What the page has over the picture, and what it wants to know. */
export interface PagePart {
  taken?: () => Taken
  /** What the study model is doing while it runs, for the words over the picture. Nothing when it stands still. */
  onMotion?: (words: MotionWords | undefined) => void
}
