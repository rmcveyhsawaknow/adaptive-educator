import { describe, expect, it } from 'vitest'
import { cuesAt } from '../../src/app/lesson/cues'
import type { LessonStep } from '../../src/schema/content'

const scene = (cue: string, target: string) =>
  ({ id: 'x', type: 'scene', cue, target, body: '' }) as LessonStep
const text: LessonStep = { id: 'x', type: 'text', body: '' }

describe('what a step asks of the room', () => {
  const steps = [text, scene('hide', 'jar'), scene('focus', 'map'), scene('show', 'jar'), text]
  const at = (position: number) => cuesAt(steps, position).map(({ cue, target }) => `${cue} ${target}`)

  it('points only while the step is open', () => {
    expect(at(2)).toEqual(['hide jar', 'focus map'])
    expect(at(3)).toEqual(['show jar'])
  })

  it('fits the room to the step after going back or opening a bookmark', () => {
    expect(at(0)).toEqual(['show jar'])
    expect(at(1)).toEqual(['hide jar'])
    expect(at(4)).toEqual(['show jar'])
  })

  it('names the parts of a study model as the room does, with the view and the step', () => {
    const show = (target: string, more: object) => ({ ...scene('focus', target), model: 'heart', ...more })
    const list = [show('heart', { view: 'cutaway' }), show('aorta', { step: 'lub' })] as LessonStep[]
    expect(cuesAt(list, 0)).toEqual([{ cue: 'focus', target: 'heart', view: 'cutaway', step: undefined }])
    // The view that an earlier step chose is still there, also from a bookmark.
    expect(cuesAt(list, 1)).toEqual([{ cue: 'focus', target: 'heart-aorta', view: 'cutaway', step: 'lub' }])
    expect(cuesAt([show('heart', {}), ...list], 0)[0]).toMatchObject({ view: 'complete', step: undefined })
    const hidden = [{ ...show('atria', { view: 'transparent' }), cue: 'hide' }] as LessonStep[]
    expect(cuesAt(hidden, 0)).toEqual([
      { cue: 'hide', target: 'heart-atria', view: 'transparent', step: undefined },
    ])
  })

  it('leaves the room alone when no step asks for anything', () => {
    expect(cuesAt([text, scene('focus', 'map')], 0)).toEqual([])
  })
})
