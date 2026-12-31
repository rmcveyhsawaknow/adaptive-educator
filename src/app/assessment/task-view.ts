// A practical task inside an assessment. The learner works in the room beside the question. The page shows the goal
// and stops at a danger, and says nothing about right or wrong until the assessment is handed in.
import type { World } from '../../env/interaction/world.ts'
import { TaskSession } from '../../env/procedure/task.ts'
import type { Item } from '../../schema/content.ts'
import { button, el, note, type Child } from '../../ui'
import { neededThings } from '../text/item-words.ts'
import { inlineMarkdown, markdown } from '../text/markdown.ts'
import type { TaskAnswer, TaskView } from './item-view.ts'

type TaskItem = Extract<Item, { type: 'task' }>

/**
 * Opens a room of its own for the task, with its materials. `arrived` comes when the room is set out, `shown` when
 * the learner sees it. Returns a function that goes back to the usual room.
 */
export type OpenRoom = (
  item: TaskItem,
  room: { arrived: (world: World) => void; shown: () => void; failed: () => void },
) => () => void

export interface TaskViewOptions {
  item: TaskItem
  /** The answer of an earlier visit to the task. */
  before: TaskAnswer | undefined
  openRoom: OpenRoom
  onChange: (answer: TaskAnswer) => void
}

export function createTaskView({ item, before, openRoom, onChange }: TaskViewOptions): TaskView {
  const body = el('div')
  /** Stays in the page, so that a screen reader says what changes in it. */
  const status = el('p', { role: 'status' })
  const element = el('div', { class: 'item-task' }, body, status)
  let session: TaskSession | undefined
  let closeRoom = () => {}
  let gone = false
  let ready = false
  let alarmed = false

  const drawGoal = (...more: Child[]) => {
    const goal = el('div', { class: 'item-goal', tabindex: -1 }, ...markdown(item.goal))
    body.replaceChildren(goal, el('p', {}, `You need: ${neededThings(item)}.`), ...more.filter(isNode))
    return goal
  }

  /** Which parts of a study model the learner has looked at, as far as they count. */
  const looked = () => {
    const { names = [], count = 0 } = session?.looked ?? {}
    if (!names.length) return undefined
    const parts = names.map((name) => `“${name}”`).join(' and ')
    if (count === 1)
      return `The part you looked at last counts as your answer: ${parts}. You can still look at another one.`
    if (names.length < count)
      return `The last ${count} parts you look at count as your answer. So far: ${parts}.`
    return `The last ${count} parts you looked at count as your answer: ${parts}. To change it, look at ${count === 2 ? 'both' : `all ${count}`} again.`
  }

  const words = () => {
    if (alarmed) return ''
    if (session?.warning)
      return `${session.warning} That was not safe${session.warningCosts ? ', so this part of the task does not count any more' : ''}.`
    if (session && ready)
      return (
        looked() ??
        'Work in the room. You can correct what you did until you go on. How you did is shown at the end.'
      )
    return 'Getting the room ready…'
  }

  const say = () => {
    const text = words()
    // Writing the same words again could make a screen reader say them again.
    if (status.textContent !== text) status.textContent = text
  }

  const drawAlarm = ({ name, teaching, critical }: NonNullable<TaskSession['alarm']>) => {
    const box = note('stop', el('b', {}, `Stop. ${name}. `), ...inlineMarkdown(teaching))
    box.tabIndex = -1
    body.replaceChildren(
      box,
      el(
        'p',
        {},
        critical
          ? 'Nothing happened here, but nobody passes with this danger. You can still go on and practice.'
          : 'Nothing happened here, but this part of the task does not count any more.',
      ),
      button('I understand', { kind: 'main', onPress: () => session!.goOn() }),
    )
    box.focus()
  }

  const begin = () => {
    session = undefined
    ready = false
    const goal = drawGoal()
    say()
    closeRoom = openRoom(item, {
      arrived(world) {
        if (gone) return
        const work = new TaskSession(world, {
          procedure: item,
          unsafe: before?.unsafe,
          stoppedBy: before?.stoppedBy,
          dangers: before?.dangers,
          onChange() {
            const { alarm, passed, unsafe, dangers, missing, stoppedBy, undone } = work
            if (work.touched)
              onChange({
                type: 'task',
                passed,
                ...(unsafe.length && { unsafe }),
                ...(dangers.length && { dangers }),
                ...(Object.keys(missing).length && { missing }),
                ...(Object.keys(stoppedBy).length && { stoppedBy }),
                ...(undone.length && { undone }),
              })
            if (!!alarm !== alarmed) {
              alarmed = !!alarm
              if (alarm) drawAlarm(alarm)
              else drawGoal().focus()
            }
            say()
          },
        })
        session = work
      },
      shown() {
        ready = true
        if (!gone && session) say()
      },
      failed() {
        if (gone) return
        session?.leave()
        const again = button('Try again', {
          onPress() {
            closeRoom()
            begin().focus()
          },
        })
        drawGoal(again)
        status.textContent = `${
          navigator.onLine
            ? 'The room did not open.'
            : 'You are offline, and this room is not on your device yet.'
        } You can go on and come back to this task.`
      },
    })
    return goal
  }

  if (before) {
    drawGoal(button('Do the task again', { onPress: () => begin().focus() }))
    status.textContent = `Your work on this task is saved. You can go on.${
      before.unsafe?.length || before.dangers?.length
        ? ' What was not safe does not count, also when you do the task again.'
        : ''
    }`
  } else begin()

  return {
    element,
    destroy() {
      gone = true
      session?.leave()
      closeRoom()
    },
  }
}

const isNode = (child: Child): child is Node => child instanceof Node
