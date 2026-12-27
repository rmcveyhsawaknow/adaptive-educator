import { progressFileSchema, type ProgressFile } from './schema.ts'

/** Why a file could not be read. The screen turns this into words that suit the learner. */
export type ProgressFileProblem = 'not-a-progress-file' | 'newer-version' | 'damaged'

export class ProgressFileError extends Error {
  readonly problem: ProgressFileProblem

  constructor(problem: ProgressFileProblem, options?: ErrorOptions) {
    super(`Cannot read the progress file: ${problem}`, options)
    this.name = 'ProgressFileError'
    this.problem = problem
  }
}

/** Checks a file chosen by the learner. Nothing is saved, so the app can show what is in it first. */
export function readProgressFile(text: string): ProgressFile {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch (cause) {
    throw new ProgressFileError('not-a-progress-file', { cause })
  }
  const { app, version } = (data ?? {}) as Partial<Record<keyof ProgressFile, unknown>>
  if (app !== 'adaptive-educator') throw new ProgressFileError('not-a-progress-file')
  const current = progressFileSchema.shape.version.def.values[0]
  if (typeof version === 'number' && version > current) throw new ProgressFileError('newer-version')
  const result = progressFileSchema.safeParse(data)
  if (!result.success) throw new ProgressFileError('damaged', { cause: result.error })
  return result.data
}
