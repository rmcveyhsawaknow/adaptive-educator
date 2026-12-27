import type { ProgressFile } from './storage/schema.ts'

/** Hands the file to the browser's downloads. The name says nothing about the learner. */
export function saveProgressFile(file: ProgressFile): void {
  const day = new Date(file.exported)
  const date = [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
  const address = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = address
  link.download = `adaptive-educator-progress-${date}.json`
  link.click()
  // Some browsers read the address only after the click has been handled.
  setTimeout(() => URL.revokeObjectURL(address), 60_000)
}
