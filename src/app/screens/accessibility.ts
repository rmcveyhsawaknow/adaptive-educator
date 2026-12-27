import { el } from '../../ui'
import { hrefTo } from '../router.ts'
import type { ShowScreen } from '../screen.ts'

const list = (...items: string[]) => el('ul', {}, ...items.map((item) => el('li', {}, item)))

/** What works, what does not yet, and how to tell us. Keep it true: docs/quality/accessibility.md. */
export const accessibility: ShowScreen = () => ({
  title: 'Accessibility',
  content: [
    el(
      'p',
      {},
      'Everyone should be able to learn here. This page says what helps, and what is not good enough yet.',
    ),
    el('h2', {}, 'What you can do'),
    list(
      'Use a keyboard for everything. Tab moves, and Enter or Space presses.',
      'Use a list of actions instead of pointing at things in a room.',
      'Turn on flat view to learn without 3D.',
      'Make text bigger, choose dark colors or more contrast, and turn movement down.',
      'Listen to lessons, if your device has a voice of its own.',
      'Take your time. Nothing has a countdown.',
    ),
    el('p', {}, 'Most of these are in ', el('a', { href: hrefTo({ name: 'settings' }) }, 'Settings'), '.'),
    el('h2', {}, 'What is not good enough yet'),
    list(
      'Nobody who uses a screen reader every day has tested the app. We checked it with tools that read pages the same way.',
      'Long formulas may be read out badly by a screen reader. Fractions and simple sums are read as words.',
      'The app is only in English.',
    ),
    el(
      'p',
      {},
      'We aim for level AA of the Web Content Accessibility Guidelines (WCAG) 2.2. We do not claim to meet all of it until people have tested it.',
    ),
    el('h2', {}, 'If something gets in your way'),
    el(
      'p',
      {},
      'Press Report a problem at the top of the page. Say what you tried, and what you use, such as a screen reader or a switch. You do not have to say why you use it.',
    ),
  ],
  back: { name: 'settings' },
})
