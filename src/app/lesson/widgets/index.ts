import type { LessonStep } from '../../../schema/content.ts'

export type WidgetSettings = NonNullable<Extract<LessonStep, { type: 'widget' }>['settings']>
/** Builds a small tool to try an idea with. It must work by keyboard, and say each change in words. */
export type Widget = (settings: WidgetSettings) => Node

/** Every widget a lesson may name. One that is missing here shows the text of the step instead. */
export const widgets: Record<string, () => Promise<Widget>> = {
  'fraction-bar': async () => (await import('./fraction-bar.ts')).fractionBar,
}

export const wholeNumber = (value: unknown, fallback: number, min: number, max: number): number =>
  typeof value === 'number' ? Math.min(max, Math.max(min, Math.round(value))) : fallback
