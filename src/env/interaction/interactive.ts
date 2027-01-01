import type { EnvironmentContext, EnvironmentLoader, EnvironmentScene } from '../core/stage'
import { mountActionList } from './action-list'
import { mountDescription } from './describe'
import { Clipboard } from '../clipboard'
import type { Board } from '../question-card'
import type { Surface } from '../surface'
import type { Vec3 } from '../look'
import type { PagePart } from './page'
import { InteractionView, type InteractionSetup } from './view'

/** An environment the learner can use. It only builds a scene and names what is in it. */
export interface InteractiveEnvironment extends EnvironmentScene {
  interaction: InteractionSetup
  /** Where the stand of a study model goes, on the open floor of the room. */
  studyAt: Vec3
  /** What the stand looks like. A workbench unless set. */
  stand?: 'table' | 'plinth'
  /** Adds what belongs over the picture, such as the labels of a study model. Returns a function that removes it. */
  cover?(overlay: HTMLElement, page?: PagePart): () => void
  /** Places in the scene that can show a picture from the lesson, by name, such as "wall" and "desk". */
  surfaces?: Record<string, Surface>
}

export type InteractiveLoader = (
  context: EnvironmentContext,
) => Promise<InteractiveEnvironment> | InteractiveEnvironment

export interface InteractionHost extends PagePart {
  canvas: HTMLCanvasElement
  /** An empty element exactly over the canvas, for the label beside the highlighted thing. */
  overlay: HTMLElement
  /** Where the action list goes. Keep it visible: it is the keyboard and screen reader path. */
  panel: HTMLElement
  /** What a board in the room shows. A room without one gets a clipboard. */
  board?: Board
  /** Follows whether the room is shown around the things, and hears it at once. Returns a function that stops it. */
  room?: (follow: (isShown: boolean) => void) => () => void
}

const DESCRIPTION_ID = 'env-scene-description'

/** Adds navigation, input, labels and the action list to an environment. Pass the result to `stage.goTo`. */
export function interactive(load: InteractiveLoader, host: InteractionHost): EnvironmentLoader {
  return async (context) => {
    const environment = await load(context)
    const { canvas, overlay, panel } = host
    let entered = false
    let view: InteractionView | null = null
    let removeList = () => {}
    let removeDescription = () => {}
    let clipboard: Clipboard | undefined
    let leaveBoard = () => {}
    let uncover = () => {}
    let leaveRoom = () => {}

    return {
      scene: environment.scene,
      camera: environment.camera,
      enter() {
        entered = true
        overlay.classList.add('env-overlay')
        canvas.classList.add('env-canvas')
        canvas.tabIndex = 0
        canvas.removeAttribute('aria-hidden')
        canvas.setAttribute('role', 'application')
        canvas.setAttribute(
          'aria-label',
          `3D view. Left and right arrows choose a thing, Enter uses it. The list of actions does the same.${environment.interaction.orbit ? ' At the study model, Shift with an arrow turns it, and plus and minus go closer and back.' : ''}`,
        )
        canvas.style.touchAction = 'none'
        view = new InteractionView(
          environment.interaction,
          environment.scene,
          environment.camera,
          canvas,
          overlay,
          host.taken,
        )
        leaveRoom = host.room?.((isShown) => view?.showRoom(isShown)) ?? leaveRoom
        const description = mountDescription(panel, environment.interaction.world)
        // The picture already shows it, so only screen readers get the words.
        description.element.classList.add('is-unseen')
        description.element.id = DESCRIPTION_ID
        canvas.setAttribute('aria-describedby', DESCRIPTION_ID)
        removeDescription = description.remove
        removeList = mountActionList(panel, environment.interaction.world, (subject) =>
          view?.lookToward(subject),
        )
        leaveBoard =
          host.board?.follow((card, boardOnly) => {
            const { wall } = environment.surfaces ?? {}
            if (wall) return wall.show(card)
            if (!clipboard && (!card || boardOnly)) return
            clipboard ??= new Clipboard(environment.scene)
            clipboard.show(boardOnly ? null : card)
          }) ?? leaveBoard
        uncover = environment.cover?.(overlay, host) ?? uncover
        environment.enter?.()
      },
      update(frame) {
        environment.update?.(frame)
        view?.update(frame)
        clipboard?.update(environment.camera)
      },
      inset: () => environment.inset?.(),
      pause: () => environment.pause?.(),
      resume: () => environment.resume?.(),
      setQuality: (quality) => environment.setQuality?.(quality),
      lighten: () => environment.lighten?.() ?? false,
      contextRestored: () => environment.contextRestored?.(),
      dispose() {
        // A scene that was never entered must not touch the canvas, which belongs to another one.
        if (entered) leave()
        environment.dispose?.()
      },
    }

    function leave() {
      leaveRoom()
      view?.dispose()
      uncover()
      leaveBoard()
      removeList()
      removeDescription()
      canvas.removeAttribute('tabindex')
      canvas.removeAttribute('role')
      canvas.removeAttribute('aria-label')
      canvas.removeAttribute('aria-describedby')
      canvas.setAttribute('aria-hidden', 'true')
      canvas.style.touchAction = ''
    }
  }
}
