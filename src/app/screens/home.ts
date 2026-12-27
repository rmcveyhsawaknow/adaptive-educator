import { button, el } from '../../ui'
import type { ShowScreen } from '../screen.ts'

/** The first visit, or the learners on this device (docs/design/flows.md, 1). */
export const home: ShowScreen = async ({ store, learner, go, useLearner }) => {
  const profiles = await store.listProfiles()
  const links = el(
    'p',
    {},
    el('a', { href: './privacy.html' }, 'Privacy'),
    ' · ',
    el('a', { href: 'https://github.com/rmcveyhsawaknow/adaptive-educator' }, 'About this project'),
  )
  const start = () => go({ name: 'onboarding' })
  const look = button('Look at the courses', { onPress: () => go({ name: 'course' }) })
  const room = { scene: { course: { environment: { kind: 'book' as const } } }, sceneIsDecoration: true }
  if (profiles.length === 0)
    return {
      title: 'Learn in a way that fits you',
      content: [
        el('p', {}, 'Free. No account. Your progress stays on this device.'),
        button('Start', { kind: 'main', onPress: start }),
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
      links,
    ],
    ...room,
  }
}
