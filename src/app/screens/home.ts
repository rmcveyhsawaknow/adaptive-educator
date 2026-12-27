import { button, el } from '../../ui'
import { hrefTo } from '../router.ts'
import type { ShowScreen } from '../screen.ts'

/** The first visit, or the learners on this device (docs/design/flows.md, 1). */
export const home: ShowScreen = async (context, route) => {
  if (route.name === 'home' && route.id === 'file')
    return (await import('./open-file.ts')).openFile(context, route)
  const { store, learner, go, useLearner } = context
  const profiles = await store.listProfiles()
  const links = el(
    'p',
    {},
    el('a', { href: './privacy.html' }, 'Privacy'),
    ' · ',
    el('a', { href: hrefTo({ name: 'settings', id: 'accessibility' }) }, 'Accessibility'),
    ' · ',
    el('a', { href: 'https://github.com/rmcveyhsawaknow/adaptive-educator' }, 'About this project'),
  )
  const start = () => go({ name: 'onboarding' })
  const openFile = () => go({ name: 'home', id: 'file' })
  const look = button('Look at the courses', { onPress: () => go({ name: 'course' }) })
  const room = { scene: { course: { environment: { kind: 'book' as const } } }, sceneIsDecoration: true }
  if (profiles.length === 0)
    return {
      title: 'Learn in a way that fits you',
      content: [
        el('p', {}, 'Free. No account. Your progress stays on this device.'),
        button('Start', { kind: 'main', onPress: start }),
        button('I have a progress file', { onPress: openFile }),
        look,
        links,
      ],
      ...room,
    }
  return {
    title: 'Who is learning?',
    content: [
      ...profiles.map(({ id, nickname }) =>
        button(nickname, {
          kind: id === learner?.profile.id ? 'main' : 'plain',
          async onPress() {
            await useLearner(id)
            go({ name: 'plan' })
          },
        }),
      ),
      el('p', {}, 'Anyone who uses this device can open these.'),
      button('Someone new', { kind: 'quiet', onPress: start }),
      button('Open a progress file', { kind: 'quiet', onPress: openFile }),
      links,
    ],
    ...room,
  }
}
