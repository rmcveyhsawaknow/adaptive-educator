// The screens of a lab: the goal, one step at a time, the stop at a hazard, and how it went
// (docs/design/flows.md, 9). What the learner does happens in the room beside it.
import type { Feedback, Guidance, ProcedureSession } from '../../env/procedure/session.ts'
import type { Course, Hazard, Lab } from '../../schema/content.ts'
import { button, choices, el, note, progress, type Child } from '../../ui'
import '../lesson/lesson.css'
import type { Narrator } from '../narrator.ts'
import type { SceneStep } from '../screen.ts'
import { neededThings, thingsToLeave } from '../text/item-words.ts'
import { inlineMarkdown, markdown } from '../text/markdown.ts'
import { speakable } from '../text/speakable.ts'

export interface LabViewOptions {
  lab: Lab
  sources: Course['sources']
  /** Makes the sitting once the learner has chosen how much help they want. */
  start: (guidance: Guidance, onChange: () => void) => ProcedureSession
  /** The level that is chosen at first. */
  guidance?: Guidance
  narrator: Narrator
  /** Read each step aloud when it opens. */
  narrate?: boolean
  nextUp?: { title: string; href: string } | false
  /** What to suggest once the lab is over. The page does not wait for it. */
  after?: (passed: boolean) => Promise<Child[]>
  /** The words on the button that calls `onExit`. */
  exit?: string
  /** Puts the step over the 3D view, or takes it away. */
  onStep?: (step: SceneStep | null) => void
  onAgain: (guidance: Guidance) => void
  onExit: () => void
}

export interface LabView {
  element: HTMLElement
  focus(): void
  /** The room could not be opened, so nothing can be done here. */
  failed(): void
  /** What the screen shows, for a problem report. */
  step(): string | undefined
  destroy(): void
}

const LEVELS: Record<Guidance, { label: string; detail: string }> = {
  guided: { label: 'With help', detail: 'Shows each step and points at what it needs' },
  hinted: { label: 'With hints', detail: 'Shows each step. Hints are there if you want them' },
  independent: { label: 'On my own', detail: 'Shows the goal only' },
}

const percent = (value: number) => `${Math.round(value * 100)}%`

/** Such as "4 minutes". Time is information here and never a score. */
function duration(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  return minutes < 1 ? 'less than a minute' : minutes === 1 ? '1 minute' : `${minutes} minutes`
}

export function createLabView(options: LabViewOptions): LabView {
  const { lab, sources, start, narrator, narrate = false, nextUp, after, onAgain, onExit } = options
  const { exit = 'Back to the course', onStep } = options
  const element = el('section', { class: 'lesson lab', 'aria-label': lab.title })
  let title = el('h2', { tabindex: -1 }, lab.title)
  let session: ProcedureSession | undefined
  let guidance = options.guidance ?? lab.guidance[0]
  let broken = false
  /** The learner listened to the goal before the start. */
  let heardGoal = false
  /** What is on the page now, so that a change of screen moves the focus and a small change does not. */
  let told: Feedback | undefined
  let shown = ''
  let release = () => {}
  /** The feedback and the hint that were on the page at the last look. */
  let lastHelp: { feedback?: object; hint?: string } = {}
  // The list of actions already reads out what happens in the room. This says what it means for the lab.
  const news = el('p', { class: 'only-read', role: 'status' })
  const page = el('div', { class: 'lesson' })
  element.append(news, page)

  const actions = (...buttons: Child[]) => el('div', { class: 'lesson-actions' }, ...buttons)

  /** `heard` runs when the learner listens to the words. */
  const heading = (text: string, words: string, heard?: () => void) => {
    release()
    title = el('h2', { tabindex: -1 }, ...inlineMarkdown(text))
    const listen = narrator.can({ words }) ? narrator.button(() => ({ words }), heard) : undefined
    release = listen?.release ?? (() => {})
    return el('div', { class: 'lesson-title' }, listen?.element, title)
  }

  // With steps, the goal can be opened again, because it often holds numbers that the steps need. It is the same
  // element for the whole lab, so it stays open from step to step.
  const listenToGoal = narrator.can({ words: lab.goal })
    ? narrator.button(
        () => ({ words: speakable(lab.goal) }),
        () => session?.markReadAloud(),
        'Read the goal aloud',
      )
    : undefined
  const goal = el(
    'details',
    { class: 'lab-goal' },
    el('summary', {}, 'Your goal'),
    listenToGoal?.element,
    ...markdown(lab.goal),
  )

  const cited = (ids: readonly string[] = []) => {
    const used = sources.filter(({ id }) => ids.includes(id))
    return (
      used.length > 0 &&
      el(
        'p',
        {},
        el(
          'small',
          {},
          'Source: ',
          ...used.flatMap(({ title: name, publisher, url }, i) => [
            i > 0 && '; ',
            el('a', { href: url, rel: 'noopener noreferrer', target: '_blank' }, name),
            `, ${publisher}`,
          ]),
        ),
      )
    )
  }

  const drawIntro = () => {
    page.replaceChildren(
      ...nodes(
        heading(lab.title, `${lab.title}. ${speakable(lab.goal)}`, () => (heardGoal = true)),
        ...markdown(lab.goal),
        el(
          'p',
          {},
          `You need: ${neededThings(lab)}. `,
          `Take the time you need. It is about ${duration(lab.minutes * 60)}.`,
        ),
        thingsToLeave(lab) && el('p', {}, `Leave alone: ${thingsToLeave(lab)}.`),
        lab.guidance.length > 1 &&
          choices(
            'How much help do you want?',
            lab.guidance.map((value) => ({ value, ...LEVELS[value] })),
            { chosen: [guidance], columns: 1, onChange: ([value]) => (guidance = value) },
          ),
        actions(
          button('Start', {
            kind: 'main',
            onPress() {
              session = start(guidance, () => draw())
              if (heardGoal) session.markReadAloud()
              session.begin()
              draw(true)
            },
          }),
        ),
      ),
    )
  }

  const drawAlarm = ({ name, severity, teaching, sources: cites }: Hazard) => {
    const words = `Stop. ${name}. ${speakable(teaching)}`
    const box = note(
      'stop',
      ...markdown(teaching),
      cited(cites),
      el(
        'p',
        {},
        severity === 'danger'
          ? 'In a real place this could badly hurt someone. Nothing happened here, so you can put it right.'
          : 'Nothing happened here, so you can put it right.',
      ),
    )
    page.replaceChildren(
      heading(`Stop. ${name}`, words),
      box,
      actions(button('I understand', { kind: 'main', onPress: () => session!.goOn() })),
    )
  }

  const drawStep = () => {
    const { stage, step, progress: how, feedback, hint, needsCheck } = session!
    if (!stage || !step) return
    const alone = session!.guidance === 'independent'
    const others = !stage.ordered && stage.steps.filter(({ id }) => id !== step.id && !session!.isDone(id))
    const text = alone ? lab.goal : step.instruction
    const said = feedback && note(noteKind[feedback.kind], ...inlineMarkdown(feedback.text))
    if (said) said.tabIndex = -1
    const hinted = hint && note('info', el('b', {}, 'Hint: '), ...inlineMarkdown(hint))
    if (hinted) {
      hinted.tabIndex = -1
      hinted.classList.add('lab-hint')
    }
    page.replaceChildren(
      ...nodes(
        progress('Lab', how.done / how.of, { text: `${how.done} of ${how.of} steps done. ${stage.title}` }),
        heading(alone ? 'Your goal' : text, [speakable(text), ...helpInWords(session!)].join(' '), () =>
          session!.markReadAloud(alone ? undefined : step),
        ),
        alone && el('div', {}, ...markdown(lab.goal)),
        !alone &&
          others &&
          others.length > 0 &&
          el('p', {}, `You can do this and ${others.length} more in any order.`),
        said,
        hinted,
        actions(
          alone && button('Show the steps', { icon: 'list', onPress: () => session!.showSteps() }),
          !alone &&
            step.hint &&
            !hint &&
            button('Hint', { icon: 'help', onPress: () => session!.takeHint() }),
          !alone && button('Show me where', { onPress: () => session!.showMe() }),
          needsCheck &&
            button(alone ? 'Check my work' : 'Check', { kind: 'main', onPress: () => session!.check() }),
        ),
        !alone && goal,
      ),
    )
  }

  const drawResult = () => {
    const { score, passed, accuracy, order, safety, seconds, missed, misplaced, hazards } = session!.result!
    const { weights } = lab.rubric
    const next = lab.guidance[lab.guidance.indexOf(guidance) + 1]
    const more = el('div', { class: 'lab-more' })
    // The result stands on its own when this fails.
    void after?.(passed).then(
      (parts) => {
        more.append(...nodes(...parts))
        const name = more.querySelector('h3')?.textContent
        if (name && more.isConnected) news.textContent = `${name}: see below the buttons.`
      },
      (error: unknown) => console.warn('There is nothing to suggest after this lab.', error),
    )
    const head = passed ? 'Lab done' : 'Not there yet'
    const lead = passed
      ? `You reached the goal, with a score of ${percent(score)}.`
      : `Your score is ${percent(score)}. You need ${percent(lab.rubric.passScore)}. Try it again with what you know now.`
    page.replaceChildren(
      ...nodes(
        heading(head, `${head}. ${lead}`),
        el('p', {}, lead),
        progress('Right the first time', accuracy),
        weights.order > 0 && progress('In the right order', order),
        (weights.safety > 0 || hazards.length > 0) && progress('Safe', safety),
        el('p', {}, `It took you ${duration(seconds)}. Time does not change the score.`),
        hazards.length > 0 && [
          el('h3', {}, 'Stay safe'),
          el(
            'ul',
            {},
            ...hazards.map(({ name, teaching }) =>
              el('li', {}, el('b', {}, `${name}. `), ...inlineMarkdown(teaching)),
            ),
          ),
        ],
        missed.length + misplaced.length > 0 && [
          el('h3', {}, 'Worth another look'),
          el(
            'ul',
            {},
            ...missed.map(({ step }) =>
              el(
                'li',
                {},
                ...inlineMarkdown(step.instruction),
                ' ',
                ...inlineMarkdown(step.feedback ?? ''),
              ),
            ),
            ...misplaced.map((words) => el('li', {}, words)),
          ),
        ],
        actions(
          button('Do it again', { onPress: () => onAgain(guidance) }),
          passed && next && button('Try it with less help', { onPress: () => onAgain(next) }),
          button(exit, { kind: nextUp && passed ? 'plain' : 'main', onPress: onExit }),
          nextUp && passed && el('a', { class: 'button main', href: nextUp.href }, `Next: ${nextUp.title}`),
        ),
        // It arrives late, so it stands below the buttons and does not move them.
        more,
      ),
    )
  }

  const drawBroken = () => {
    page.replaceChildren(
      heading('The room did not open', 'The room did not open.'),
      el(
        'p',
        {},
        navigator.onLine
          ? 'This lab happens in the room, so it cannot start without it. Your saved progress is safe.'
          : 'You are offline, and this room is not on your device yet. Your saved progress is safe.',
      ),
      actions(
        button('Try again', { kind: 'main', onPress: () => location.reload() }),
        button(exit, { onPress: onExit }),
      ),
    )
  }

  /** Draws what the session is at. With `move`, or when the learner was on this page, the focus follows. */
  const draw = (move = false) => {
    const state = broken
      ? 'broken'
      : !session
        ? 'intro'
        : session.result
          ? 'result'
          : session.alarm
            ? 'alarm'
            : `step ${session.guidance === 'independent' ? '' : session.step?.id}`
    const changed = state !== shown
    const active = document.activeElement
    const wasHere = page.contains(active)
    const pressed = active?.textContent
    if (changed) narrator.stop()
    if (broken) drawBroken()
    else if (!session) drawIntro()
    else if (session.result) drawResult()
    else if (session.alarm) drawAlarm(session.alarm)
    else drawStep()
    onStep?.(sceneStep())
    shown = state
    // Someone who reads the goal stays there.
    const isReading = !changed && active instanceof HTMLElement && goal.contains(active)
    // A stop and the end take the learner to the words, wherever they were working.
    if (move || (changed && !state.startsWith('step') && state !== 'intro')) {
      element.scrollIntoView({ block: 'start' })
      title.focus()
    } else if (isReading) {
      active.focus()
    } else if (wasHere) {
      const same = [...page.querySelectorAll('button')].find(({ textContent }) => textContent === pressed)
      const said = page.querySelector<HTMLElement>(pressed === 'Hint' ? '.lab-hint' : '.note')
      ;(changed ? title : (said ?? same ?? title)).focus()
    }
    // On a phone the list of actions can fill the panel, and the next step has to be seen.
    if (changed && state.startsWith('step')) element.scrollIntoView({ block: 'start' })
    if (!session || session.result || session.alarm || broken) news.textContent = ''
    else {
      const { feedback, step } = session
      const alone = session.guidance === 'independent'
      const said =
        feedback?.kind === 'miss' ||
        // With step by step words, the next step says that the last one was right.
        ((alone || !changed) && feedback?.kind === 'good') ||
        // After Show me where, the focus goes to these words.
        ((!wasHere || isReading) && feedback?.kind === 'find')
      const miss = said ? speakable(feedback.text) : ''
      const next = changed && !alone && step ? `Next: ${speakable(step.instruction)}` : ''
      // What was said about the last try must not stay when that is over.
      if (miss || next || feedback !== told) news.textContent = [miss, next].filter(Boolean).join(' ')
      told = feedback
    }
    const { alarm, result, step, guidance: level, feedback, hint } = session ?? {}
    // What the learner did just now is answered first. Help that was there before is not said again.
    const help =
      session && !alarm && !result
        ? helpInWords({
            feedback: feedback !== lastHelp.feedback ? feedback : undefined,
            hint: !changed && hint !== lastHelp.hint ? hint : undefined,
          })
        : []
    lastHelp = { feedback, hint }
    if (narrate && session && !document.hidden && (changed || help.length > 0)) {
      const heard = () => session!.markReadAloud(level === 'independent' ? undefined : step)
      // "That comes later. First: …" already has the step in it.
      const now = changed && !help.join(' ').endsWith(aloud(state)) && aloud(state)
      const words = [...help, now].filter(Boolean).join(' ')
      narrator.play({ words }, changed && !alarm && !result ? heard : undefined)
    }
  }

  /** The same words as on the page, in short, for over the picture. */
  const sceneStep = (): SceneStep | null => {
    if (!session || broken || session.result) return null
    const { alarm, step, feedback, guidance: level, progress: how } = session
    if (alarm) return { title: 'Stop', isStop: true, words: inlineMarkdown(alarm.name) }
    if (!step) return null
    const alone = level === 'independent'
    return {
      title: alone ? 'Your goal' : `Step ${Math.min(how.done + 1, how.of)} of ${how.of}`,
      words: inlineMarkdown(alone ? lab.goal.split('\n')[0]! : step.instruction),
      ...(feedback && { said: { kind: feedback.kind, words: inlineMarkdown(feedback.text) } }),
    }
  }

  const aloud = (state: string): string => {
    const { alarm, result, step, guidance: level } = session!
    if (alarm) return `Stop. ${alarm.name}. ${speakable(alarm.teaching)}`
    if (result || state === 'result') return result?.passed ? 'Lab done.' : 'Not there yet.'
    return level === 'independent' ? speakable(lab.goal) : speakable(step?.instruction ?? '')
  }

  const onVisibility = () => {
    if (!document.hidden) return session?.resume()
    narrator.stop()
    session?.pause()
  }
  document.addEventListener('visibilitychange', onVisibility)
  draw()
  return {
    element,
    focus: () => title.focus(),
    failed() {
      if (session?.result) return
      broken = true
      draw(true)
    },
    step: () => (session?.open ? `step ${session.step?.id}` : undefined),
    destroy() {
      document.removeEventListener('visibilitychange', onVisibility)
      release()
      listenToGoal?.release()
      narrator.stop()
      session?.leave()
    },
  }
}

/** The feedback and the hint of a step, as someone would say them. */
const helpInWords = ({
  feedback,
  hint,
}: Partial<Pick<ProcedureSession, 'feedback' | 'hint'>>): string[] => [
  ...(feedback ? [speakable(feedback.text)] : []),
  ...(hint ? [`Here is a hint: ${speakable(hint)}`] : []),
]

const noteKind = { good: 'good', miss: 'info', order: 'info', find: 'info', stop: 'stop' } as const

const nodes = (...children: (Child | Child[])[]): Node[] =>
  children.flat().filter((child): child is Node => child instanceof Node)
