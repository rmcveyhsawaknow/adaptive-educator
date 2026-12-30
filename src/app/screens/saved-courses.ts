import { button, el, note } from '../../ui'
import { ChangedFileError, isFull } from '../../offline/files.ts'
import {
  canWorkOffline,
  isPreview,
  portableDownload,
  SavedCourses,
  type OfflineCourse,
} from '../offline.ts'
import { hrefTo, type Route } from '../router.ts'
import type { ShowScreen } from '../screen.ts'

const size = (bytes: number) =>
  bytes < 100_000 ? 'less than 0.1 MB' : `about ${(bytes / 1_000_000).toFixed(1)} MB`

/** Which courses work without a connection (docs/offline.md). */
export const savedCourses: ShowScreen = async ({ content }) => {
  const back: Route = { name: 'settings' }
  const title = 'Use it offline'
  const [portable, saved] = await Promise.all([
    portableDownload(),
    canWorkOffline() ? SavedCourses.open().catch(() => undefined) : undefined,
  ])
  const drive = portable
    ? [
        el('h2', {}, 'Take it on a USB drive'),
        el(
          'p',
          {},
          'This edition has every course and never needs a connection. Unpack the file and open index.html.',
        ),
        el(
          'a',
          { class: 'button plain', href: portable.href, download: '' },
          `Download the portable edition, ${size(portable.bytes)}`,
        ),
      ]
    : []
  if (!saved)
    return {
      title,
      content: canWorkOffline()
        ? [
            el('p', {}, 'The list of courses did not open. Check your connection, then try again.'),
            button('Try again', { onPress: () => location.reload() }),
            ...drive,
          ]
        : [
            el(
              'p',
              {},
              isPreview
                ? 'The preview of a release does not work offline. The live site does.'
                : 'This browser cannot save courses at this address.',
            ),
            ...drive,
          ],
      back,
    }
  const { courses } = await content.index()
  const status = el('div', { role: 'status' })

  const row = async ({ id, title }: (typeof courses)[number]) => {
    const words = el('p')
    const action = el('div')
    const show = ({ saved: isSaved, missing, some }: OfflineCourse) => {
      const complete = isSaved && missing === 0
      words.textContent = complete
        ? 'Saved on this device.'
        : `${isSaved ? 'Some of it is missing.' : some ? 'Only partly on this device.' : 'Not saved.'} To download: ${size(missing)}.`
      const buttons = [
        !complete && button(`Save ${title}`, { onPress: () => void save(missing) }),
        (isSaved || some) &&
          button(`Remove ${title}`, { kind: 'quiet', onPress: () => void change(() => saved.remove(id)) }),
      ]
      action.replaceChildren(...buttons.filter((child) => child !== false))
    }
    const refresh = async () => show(await saved.check(id))
    /** Runs one change at a time. The button comes back in its new state with the focus. */
    const change = async (work: () => Promise<void>) => {
      for (const pressed of action.querySelectorAll('button')) pressed.disabled = true
      const hadFocus = action.contains(document.activeElement) || document.activeElement === document.body
      status.replaceChildren()
      try {
        await work()
      } catch (error) {
        console.error(error)
        const reason = isFull(error)
          ? 'There is not enough space on this device. Remove another course and try again.'
          : error instanceof ChangedFileError
            ? 'The course was not saved, because there is a newer version of the app. Press Update now at the top of the page when it appears, then try again.'
            : 'The course was not saved. Check your connection and try again.'
        status.replaceChildren(note('stop', reason))
      }
      await refresh()
      if (hadFocus && action.isConnected) action.querySelector('button')!.focus()
    }
    const save = (total: number) => {
      let kept = 0
      return change(async () => {
        await saved.save(id, (bytes) => {
          kept = Math.min(kept + bytes, total)
          words.textContent = `Saving, ${total ? Math.round((kept / total) * 100) : 100}%`
        })
        status.replaceChildren(note('good', `${title} works without a connection now.`))
      })
    }
    await refresh()
    return el('li', { class: 'saved-course' }, el('h2', {}, title), words, action)
  }

  return {
    title,
    content: [
      el(
        'p',
        {},
        'The app itself is on this device after your first visit. Save a course to use it without a connection.',
      ),
      status,
      courses.length === 0
        ? el('p', {}, 'There are no courses yet. The first ones are being written.')
        : el('ul', { class: 'saved-courses' }, ...(await Promise.all(courses.map(row)))),
      el('small', {}, 'Removing a course only removes its files. Your answers and progress stay.'),
      ...drive,
      el('a', { class: 'button quiet', href: hrefTo({ name: 'course' }) }, 'All courses'),
    ],
    back,
  }
}
