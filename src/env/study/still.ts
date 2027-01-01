import { STUDY_STAND } from '../equipment/order'
import type { World } from '../interaction/world'
import { stepCaption } from './model'
import type { StudyRequest } from './world'

/** How long each step stays while the model runs, in milliseconds. Slow enough to look at, and nothing flashes. */
const STEP_MS = 2500

/**
 * The picture of a study model for the 2D mode, in the view and at the step that are chosen. What it shows is also in
 * the words beside it. While the model runs, it goes from step to step.
 */
export function mountStill(
  world: World,
  { id, model, media }: StudyRequest,
): { element: HTMLElement; remove: () => void } {
  const element = document.createElement('div')
  element.className = 'flat-study'
  const picture = document.createElement('img')
  picture.alt = ''
  const caption = document.createElement('span')
  element.append(picture, caption)
  // Without a connection there may be none. The cards and the words are still there.
  picture.addEventListener('error', () => (picture.hidden = true))
  picture.addEventListener('load', () => (picture.hidden = false))

  const { steps = [] } = model
  let passing = 0
  let timer: ReturnType<typeof setInterval> | undefined
  let shown = ''
  const render = () => {
    element.hidden = world.station !== STUDY_STAND
    const running = world.value(id, 'running') === true && !element.hidden
    if (running && timer === undefined) {
      passing = 1
      timer = setInterval(() => {
        passing = (passing % steps.length) + 1
        render()
      }, STEP_MS)
    } else if (!running && timer !== undefined) {
      clearInterval(timer)
      timer = undefined
    }
    const step = running ? passing : Number(world.value(id, 'step') ?? 0)
    const file = `${world.value(id, 'view')}-${step}.webp`
    if (file === shown) return
    shown = file
    picture.src = media(file)
    caption.textContent = step ? stepCaption(model, step) : ''
  }
  render()
  const unsubscribe = world.subscribe(render)
  return {
    element,
    remove() {
      clearInterval(timer)
      unsubscribe()
      element.remove()
    },
  }
}
