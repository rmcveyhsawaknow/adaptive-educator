import type { Lab } from '../../schema/content.ts'

/**
 * Whether a lab begins at its study model: its first step is about the model or one of its parts, or the lab has
 * nothing else to work with.
 */
export function startsAtModel({ materials, stages }: Pick<Lab, 'materials' | 'stages'>): boolean {
  const id = materials.find(({ model }) => model !== undefined)?.id
  if (id === undefined) return false
  const others = materials.map((material) => material.id).filter((other) => other !== id)
  const { target, to } = stages[0]!.steps[0]!
  return (
    !others.length ||
    [target, to].some((thing) => thing === id || (thing?.startsWith(`${id}-`) && !others.includes(thing)))
  )
}
