import type { EnvironmentContext, EnvironmentLoader, EnvironmentScene } from '../core/stage'
import { mountActionList } from './action-list'
import { InteractionView, type InteractionSetup } from './view'

/** An environment the learner can use. It only builds a scene and names what is in it. */
export interface InteractiveEnvironment extends EnvironmentScene {
  interaction: InteractionSetup
}

export type InteractiveLoader = (
  context: EnvironmentContext,
) => Promise<InteractiveEnvironment> | InteractiveEnvironment

export interface InteractionHost {
  canvas: HTMLCanvasElement
  /** An empty element exactly over the canvas, for the label beside the highlighted thing. */
  overlay: HTMLElement
  /** Where the action list goes. Keep it visible: it is the keyboard and screen reader path. */
  panel: HTMLElement
}

/** Adds navigation, input, labels and the action list to an environment. Pass the result to `stage.goTo`. */
export function interactive(load: InteractiveLoader, host: InteractionHost): EnvironmentLoader {
  return async (context) => {
    const environment = await load(context)
    const { canvas, overlay, panel } = host
    let view: InteractionView | null = null
    let removeList = () => {}

    return {
      scene: environment.scene,
      camera: environment.camera,
      enter() {
        overlay.classList.add('env-overlay')
        canvas.classList.add('env-canvas')
        canvas.tabIndex = 0
        canvas.removeAttribute('aria-hidden')
        canvas.setAttribute('role', 'application')
        canvas.setAttribute(
          'aria-label',
          '3D view. Left and right arrows choose a thing, Enter uses it. The list of actions does the same.',
        )
        canvas.style.touchAction = 'none'
        view = new InteractionView(
          environment.interaction,
          environment.scene,
          environment.camera,
          canvas,
          overlay,
        )
        removeList = mountActionList(panel, environment.interaction.world)
        environment.enter?.()
      },
      update(frame) {
        environment.update?.(frame)
        view?.update(frame)
      },
      pause: () => environment.pause?.(),
      resume: () => environment.resume?.(),
      setQuality: (quality) => environment.setQuality?.(quality),
      contextRestored: () => environment.contextRestored?.(),
      dispose() {
        environment.dispose?.()
        if (!view) return // never entered, so the canvas belongs to another environment
        view.dispose()
        removeList()
        canvas.removeAttribute('tabindex')
        canvas.removeAttribute('role')
        canvas.removeAttribute('aria-label')
        canvas.setAttribute('aria-hidden', 'true')
        canvas.style.touchAction = ''
      },
    }
  }
}
