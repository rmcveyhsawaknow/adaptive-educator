import { describe, expect, it } from 'vitest'
import { library, play } from './play'

describe('the clock at the end of "A guide that works"', () => {
  const { course, labs } = library.courses.get('write-for-a-reader')!
  const lab = labs.get('a-guide-that-works')!

  it.each(['set-hour', 'set-minute'])(
    'is looked at again when %s is changed before the end',
    async (step) => {
      const { problems, noticed } = await play(course, lab, lab.place, 'shared', step)
      expect(noticed).toBe(true)
      expect(problems.filter((text) => text.startsWith('does not end'))).toEqual([])
    },
  )
})
