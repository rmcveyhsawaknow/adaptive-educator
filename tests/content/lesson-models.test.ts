import { expect, it } from 'vitest'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { library } from './play'

// A study model with the id of a tool that lies in the room kept the whole room from opening.
it('stands every study model of a lesson in its room', async () => {
  const problems: string[] = []
  for (const [id, { course, lessons }] of library.courses)
    for (const lesson of lessons.values()) {
      const shown = lesson.steps.flatMap((step) =>
        step.type === 'scene' && step.model ? [step.model] : [],
      )[0]
      const model = library.models.get(shown ?? '')
      if (!model) continue
      const { environment, ...request } = placeFor(
        { course, place: lesson.place, study: { id: model.id, model, media: (file) => file } },
        { space: 'private' },
      )
      await openWorld(roomFor(environment).room, request).catch((error: Error) =>
        problems.push(`${id} ${lesson.id}: ${error.message}`),
      )
    }
  expect(problems).toEqual([])
})
