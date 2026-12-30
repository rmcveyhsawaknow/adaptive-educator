import { describe, expect, it } from 'vitest'
import { library, play } from './play'

describe('the network at the end of "Send the table"', () => {
  const { course, labs } = library.courses.get('data-networks-and-safety')!
  const lab = labs.get('send-the-table')!
  const slip = (step: string) => play(course, lab, lab.place, 'shared', step)

  it.each(['cut-south', 'lock-it', 'send-it'])('is looked at again when %s is undone', async (step) => {
    const { problems, noticed } = await slip(step)
    expect(noticed).toBe(true)
    expect(problems).toEqual([])
  })

  it.each(['from-laptop', 'repair'])('has to get the message again when %s is undone', async (step) => {
    const { problems, noticed } = await slip(step)
    expect(noticed).toBe(true)
    // Another way starts the message anew, so putting this step right is not enough. It has to be sent again.
    expect(problems).toEqual(['does not end after it was put right'])
  })
})
