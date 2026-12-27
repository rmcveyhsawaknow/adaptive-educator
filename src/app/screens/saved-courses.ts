import { button, el, note } from '../../ui'
import { ChangedFileError } from '../../offline/files.ts'
import { canWorkOffline, SavedCourses, type OfflineCourse } from '../offline.ts'
import { hrefTo, type Route } from '../router.ts'
import type { ShowScreen } from '../screen.ts'

const size = (bytes: number) =>
  bytes < 100_000 ? 'less than 0.1 MB' : `about ${(bytes / 1_000_000).toFixed(1)} MB`

/** Which courses work without a connection (docs/offline.md). */
export const savedCourses: ShowScreen = async ({ content }) => {
  const back: Route = { name: 'settings' }
  const title = 'Use it offline'
  const saved = canWorkOffline() ? await SavedCourses.open().catch(() => undefined) : undefined
  if (!saved)
    return {
      title,
      content: [
        el('p', {}, 'This browser cannot save courses right now. Check your connection, then try again.'),
        button('Try again', { onPress: () => location.reload() }),
      ],
      back,
    }
  const { courses } = await content.index()
  const status = el('div', { role: 'status' })

  const row = async ({ id, title }: (typeof courses)[number]) => {
    const words = el('p')
    const action = el('div')
    const show = ({ state, missing }: OfflineCourse) => {
      words.textContent =
        state === 'saved'
          ? 'Saved on this device.'
          : state === 'part'
            ? `Some of it is missing. To download: ${size(missing)}.`
            : `Not saved. To download: ${size(missing)}.`
      action.replaceChildren(
        state === 'saved'
          ? button(`Remove ${title}`, { kind: 'quiet', onPress: () => void change(() => saved.remove(id)) })
          : button(`Save ${title}`, { onPress: () => void save(missing) }),
      )
    }
    const refresh = async () => show(await saved.check(id))
    /** Runs one change at a time. The button comes back in its new state with the focus. */
    const change = async (work: () => Promise<void>) => {
      const pressed = action.querySelector('button')!
      pressed.disabled = true
      const hadFocus = action.contains(document.activeElement) || document.activeElement === document.body
      status.replaceChildren()
      try {
        await work()
      } catch (error) {
        console.error(error)
        const full = error instanceof DOMException && error.name === 'QuotaExceededError'
        const reason = full
          ? 'There is not enough space on this device. Remove another course and try again.'
          : error instanceof ChangedFileError
            ? 'The course was not saved, because there is a newer version of the app. Reload this page, then try again.'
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
      el('a', { class: 'button quiet', href: hrefTo({ name: 'course' }) }, 'All courses'),
    ],
    back,
  }
}
