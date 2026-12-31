// The frame around every screen: header, notices, the scene and the main tabs. It opens the store, follows
// the address, and catches what goes wrong.
import { applyLook, button, el, icon, iconButton, loading, mainNav, note, toast, type NavItem } from '../ui'
import { Content, NotFoundError, OldVersionError } from './content.ts'
import { describePlace, openContribute, openFeedback } from './feedback.ts'
import { isPortable, isPreview, startOffline } from './offline.ts'
import { hrefTo, parseRoute, type Route } from './router.ts'
import { SceneHost } from './scene-host.ts'
import type { AppContext, Screen, ShowScreen, TabId } from './screen.ts'
import { screens } from './screens/index.ts'
import './shell.css'
import { EventLog } from './storage/event-log.ts'
import type { Preferences } from './storage/schema.ts'
import { openStore } from './storage/store.ts'

const NAME = 'Adaptive Educator'
/** A screen that opens faster than this shows no loading state, which would only flicker. */
const PATIENCE_MS = 200

const TABS: Record<TabId, NavItem> = {
  today: { label: 'Today', href: '#plan', icon: 'sun' },
  courses: { label: 'Courses', href: '#course', icon: 'book' },
  labs: { label: 'Labs', href: '#labs', icon: 'flask' },
  strengths: { label: 'Strengths', href: '#strengths', icon: 'star' },
  paths: { label: 'Paths', href: '#pathway', icon: 'path' },
}

/** Which tabs a learner sees, by the look they chose (docs/design/flows.md, Age bands). */
function tabsFor(band: Preferences['look']): Partial<Record<TabId, NavItem>> {
  if (band === 'k-2')
    return {
      today: TABS.today,
      labs: TABS.labs,
      paths: { ...TABS.paths, label: 'Try' },
      strengths: { ...TABS.strengths, label: 'Me' },
    }
  return band === '3-5' ? { ...TABS, paths: { ...TABS.paths, label: 'Try-outs' } } : TABS
}

const WITH_FOOTER: Route['name'][] = [
  'home',
  'plan',
  'course',
  'labs',
  'strengths',
  'pathway',
  'standards',
  'settings',
]
const footer = () =>
  el(
    'footer',
    { class: 'app-footer not-on-paper' },
    el('a', { class: 'button quiet', href: hrefTo({ name: 'standards' }) }, 'For educators'),
    button('Contribute', { kind: 'quiet', onPress: openContribute }),
  )

const TAB_LEARNER = 'learner'
function readTabLearner(): string | undefined {
  try {
    return sessionStorage.getItem(TAB_LEARNER) ?? undefined
  } catch {
    return undefined
  }
}

export async function startApp(root: HTMLElement): Promise<void> {
  const heading = el('h1', { tabindex: -1 })
  const back = iconButton('back', 'Back')
  let shown: Screen | undefined
  const header = el(
    'header',
    { class: 'app-header' },
    back,
    el('a', { class: 'app-name', href: '#home' }, NAME),
    iconButton('help', 'Report a problem', () =>
      openFeedback(
        describePlace(parseRoute(location.hash), shown?.step?.()) + (isPreview ? ', release preview' : ''),
      ),
    ),
    el(
      'a',
      { class: 'icon-button', href: '#settings', 'aria-label': 'Settings', title: 'Settings' },
      icon('gear'),
    ),
  )
  const notices = el('div', { class: 'app-notices', role: 'status' })
  const nav = el('div', { class: 'app-nav' })
  /** The choice of someone without a profile, which lasts until the page closes. */
  let guestFlatView = false
  let guestSound: Preferences['sound'] = 'off'
  let guestBackground = true
  /** Everything that is still being saved. */
  let saving: Promise<unknown> = Promise.resolve()
  /** Apart from the events, which can wait for the engine to download. */
  let choosing: Promise<unknown> = Promise.resolve()
  /** Keeps what a learner chose in or beside the scene. */
  const saveChoice = (id: string, choice: (now: Preferences) => Partial<Preferences>) => {
    // At once, because another screen can open before the choice is saved.
    const { learner } = context
    if (learner?.profile.id === id) {
      const { preferences } = learner
      context.learner = { ...learner, preferences: { ...preferences, ...choice(preferences) } }
    }
    // One after the other, and from what is stored now, so quick changes or a second tab lose nothing.
    choosing = choosing
      .then(async () => {
        await store.setPreferences(id, choice(await store.preferences(id)))
        await context.reloadLearner()
      })
      .catch((error: unknown) => {
        console.error(error)
        toast('This choice could not be saved, so it lasts until you leave.')
      })
  }
  const scene = new SceneHost({
    onExplore: (place, what) => context.record({ verb: 'explored', ...place, ...what }),
    choice: () => ({
      space: context.learner?.preferences.space ?? 'private',
      flatView: context.learner?.preferences.flatView ?? guestFlatView,
      sound: context.learner?.preferences.sound ?? guestSound,
      captions: context.learner?.preferences.captions ?? true,
      background: context.learner?.preferences.background ?? guestBackground,
      learner: context.learner?.profile.id,
      room: context.learner?.preferences.room,
    }),
    onFlat(flatView) {
      const { learner } = context
      if (!learner) guestFlatView = flatView
      else saveChoice(learner.profile.id, () => ({ flatView }))
    },
    onSound(sound) {
      const { learner } = context
      if (!learner) guestSound = sound
      else saveChoice(learner.profile.id, () => ({ sound }))
    },
    onBackground(background) {
      const { learner } = context
      if (!learner) guestBackground = background
      else saveChoice(learner.profile.id, () => ({ background }))
    },
    onRoom: (change, learner) =>
      learner && saveChoice(learner, ({ room }) => ({ room: { ...room, ...change } })),
  })
  const main = el('main', { class: 'app-main' }, scene.element)
  root.className = 'app'
  root.replaceChildren(header, nav, notices, main)

  /** Shows a notice that stays while its reason lasts. Returns a function that takes it away. */
  const notice = (text: string, ...more: Node[]) => {
    const element = note('info', text, ...more)
    notices.append(element)
    return () => element.remove()
  }
  const reload = () => button('Reload', { onPress: () => location.reload() })

  let online = () => {}
  const checkConnection = () => {
    online()
    online =
      navigator.onLine || isPortable
        ? () => {}
        : notice('You are offline. Saved courses and pages you opened before still work.')
  }
  addEventListener('online', checkConnection)
  addEventListener('offline', checkConnection)
  checkConnection()

  let context: AppContext
  /** Whether a screen was on the page before. */
  let drawn = false
  /** What the frame shows now. The room and the tabs stay while the next screen opens, which often has the same. */
  let frame: Pick<Screen, 'tab' | 'scene' | 'sceneIsDecoration'> = {}
  /** Counts the changes of screen, so a slow one can tell that it was replaced. */
  let turn = 0

  /** Ends the current screen, once. A mistake in one screen must not stop the learner from leaving it. */
  const leave = () => {
    const old = shown
    shown = undefined
    try {
      old?.destroy?.()
    } catch (error) {
      console.error('A screen failed while closing.', error)
    }
  }

  const draw = (screen: Screen, route?: Route) => {
    leave()
    shown = screen
    const { tab, scene: place, sceneIsDecoration } = screen
    frame = { tab, scene: place, sceneIsDecoration }
    scene.panel.inert = false
    heading.textContent = screen.title
    heading.classList.toggle('only-read', !!screen.hideTitle)
    document.title = screen.title === NAME ? NAME : `${screen.title} · ${NAME}`
    scene.panel.replaceChildren(
      heading,
      ...screen.content.filter((child) => child instanceof Node),
      // Not while someone learns or answers, where it would only distract.
      ...(route && WITH_FOOTER.includes(route.name) ? [footer()] : []),
    )
    scene.panel.parentElement!.scrollTop = 0
    scrollTo(0, 0) // on very short screens the whole page scrolls
    back.hidden = !screen.back
    back.onclick = () => screen.back && context.go(screen.back)
    const tabs = tabsFor(context.learner?.preferences.look ?? context.learner?.profile.ageBand ?? null)
    nav.replaceChildren(...(screen.tab ? [mainNav(Object.values(tabs), tabs[screen.tab]?.href ?? '')] : []))
    void scene.show(screen.scene, screen.sceneIsDecoration, screen.studies)
    // After a change of screen, a screen reader starts at the new heading. On the first one the browser does.
    if (drawn) {
      if (screen.focus) screen.focus()
      else heading.focus()
    }
    screen.enter?.(scene)
  }

  const open = async () => {
    const mine = ++turn
    // Before the next screen is made, so that it can wait with saved() for what this one records at its end.
    leave()
    // What is still on the page belongs to a screen that has ended.
    scene.panel.inert = drawn
    scene.leave()
    const waiting = setTimeout(() => {
      if (mine !== turn) return
      draw({ title: 'Opening…', hideTitle: true, content: [loading('Opening…')], ...frame })
    }, PATIENCE_MS)
    let screen: Screen
    const route = parseRoute(location.hash)
    try {
      if (!route) throw new NotFoundError(location.hash)
      // The table gives each route a function that takes that route.
      screen = await ((await screens[route.name]()) as ShowScreen)(context, route)
    } catch (error) {
      screen = failure(error)
    }
    clearTimeout(waiting)
    if (mine !== turn) screen.destroy?.()
    else {
      draw(screen, route)
      drawn = true
    }
  }

  let closeUpdate = () => {}
  void startOffline({
    onReady(update) {
      closeUpdate()
      closeUpdate = notice(
        'A new version of the app is ready. ',
        button('Update now', { onPress: update }),
        button('Later', { kind: 'quiet', onPress: () => closeUpdate() }),
      )
    },
    onReplaced: () => notice('The app was updated in another tab. Reload to go on.', reload()),
  })
  if (isPreview) {
    const close = notice(
      `This is a preview of the next release (${import.meta.env.VITE_REVISION ?? 'made on this computer'}). Progress here is separate from the live site. `,
      button('Hide', { kind: 'quiet', onPress: () => close() }),
    )
  }
  const store = await openStore({
    name: isPreview ? 'adaptive-educator-preview' : undefined,
    onClosed: () => notice('The app was updated in another tab. Reload to go on.', reload()),
    onBlocked: () => notice('Close the other tabs that show this app, so it can finish its update.'),
  })
  const content = new Content()
  /** The engine is downloaded with the first event, and not before. */
  const log = new EventLog(store, async () => (await import('./engine.ts')).loadEngine(content))
  if (!store.persistent)
    notice(
      'This browser is not letting us save. You can still learn, but progress ends when you close the page. ',
      el('a', { href: hrefTo({ name: 'settings', id: 'data' }) }, 'Save a progress file before you do.'),
    )

  /** The learner of this tab, also after a reload. */
  let learnerId = readTabLearner()
  const rememberLearner = (id: string | undefined) => {
    learnerId = id
    try {
      if (id) sessionStorage.setItem(TAB_LEARNER, id)
    } catch {
      // Without storage, a reload opens the learner who was used last.
    }
  }

  context = {
    store,
    record: (...events) => {
      const { learner } = context
      if (!learner) return
      const save = log.record(learner.profile.id, ...events).catch((error: unknown) => {
        console.error(error)
        toast('Your last step could not be saved.')
      })
      saving = Promise.all([saving, save])
    },
    saved: () => Promise.all([saving, choosing]),
    cue: (cues) => void scene.cue(cues).catch(console.error),
    content,
    learner: undefined,
    go(route, { replace = false } = {}) {
      const href = hrefTo(route)
      if (href === (location.hash || '#home')) return void open()
      if (replace) location.replace(href)
      else location.hash = href
    },
    async useLearner(id) {
      await store.setActiveProfile(id)
      rememberLearner(id)
      await context.reloadLearner()
    },
    async reloadLearner() {
      // Another tab may have switched to someone else. This tab keeps its own learner, so that one child's
      // answers never count for another.
      const profile = learnerId
        ? (await store.listProfiles()).find(({ id }) => id === learnerId)
        : undefined
      context.learner = profile && { profile, preferences: await store.preferences(profile.id) }
      const { theme, contrast, reducedMotion, look } = context.learner?.preferences ?? {}
      applyLook({
        band: look ?? profile?.ageBand ?? '6-8',
        theme: theme ?? 'auto',
        contrast: contrast ?? 'auto',
        motion: reducedMotion ? 'less' : 'auto',
      })
    },
  }
  if (!learnerId) rememberLearner((await store.activeProfile())?.id)
  await context.reloadLearner()
  saving = Promise.all([saving, log.recover().catch(console.error)])
  // Leaving the page is leaving the screen, so a lesson can record where the learner stopped.
  addEventListener('pagehide', leave)
  addEventListener('pageshow', ({ persisted }) => persisted && void open())
  addEventListener('hashchange', () => {
    // A dialog belongs to the screen it was opened on. "action" says that nothing is left to do for it.
    for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[open]'))
      dialog.close('action')
    void open()
  })
  await open()
}

/** The screen for something that went wrong. The address stays, so reloading tries the same thing again. */
export function failure(error: unknown): Screen {
  if (error instanceof NotFoundError)
    return {
      title: 'There is nothing at this address',
      content: [
        el('p', {}, 'The link may be old, or part of it may be missing. Your saved progress is safe.'),
        el('a', { class: 'button plain', href: hrefTo({ name: 'home' }) }, 'Go to the start'),
      ],
    }
  if (error instanceof OldVersionError)
    return {
      title: 'This needs the new version of the app',
      content: [
        el(
          'p',
          {},
          'The app was updated while it was open. Press Update now at the top of the page when it appears. Your saved progress is safe.',
        ),
        button('Try again', { kind: 'main', onPress: () => location.reload() }),
      ],
    }
  console.error(error)
  return {
    title: 'This page did not open',
    content: [
      el(
        'p',
        {},
        navigator.onLine
          ? 'Something went wrong on our side. Your saved progress is safe.'
          : 'You are offline, and this page is not on your device yet. Your saved progress is safe.',
      ),
      button('Try again', { kind: 'main', onPress: () => location.reload() }),
      // Loads the page again, because the start itself may be what failed.
      button('Go to the start', {
        onPress() {
          location.hash = hrefTo({ name: 'home' })
          location.reload()
        },
      }),
    ],
  }
}

export type { Route }
