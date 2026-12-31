// What a screen is. docs/app-shell.md shows how to add one.
import type { QuestionCard } from '../env/question-card.ts'
import type { Cue } from './lesson/cues.ts'
import type { Feedback } from '../env/procedure/session.ts'
import type { Setting } from '../env/registry.ts'
import type { Child } from '../ui'
import type { Content } from './content.ts'
import type { Route } from './router.ts'
import type { EventPlace } from '../engine/events.ts'
import type { EventLog } from './storage/event-log.ts'
import type { Preferences, Profile } from './storage/schema.ts'
import type { LearnerStore } from './storage/store.ts'

export interface Learner {
  profile: Profile
  preferences: Preferences
}

export interface AppContext {
  store: LearnerStore
  /** Records what the learner does. Does nothing until there is a learner. */
  record: (...events: Parameters<EventLog['record']>[1][]) => void
  /** Resolves once everything recorded so far is saved, or has failed. Read the engine's records after it. */
  saved(): Promise<unknown>
  /** Points at things in the place on screen, or shows and hides them, as steps of a lesson ask. */
  cue(cues: readonly Cue[]): void
  content: Content
  /** Undefined until setup is done. Every screen must still open from a pasted link. */
  learner: Learner | undefined
  /** Moves to another screen. With `replace`, the back button skips the one the learner leaves. */
  go(route: Route, options?: { replace?: boolean }): void
  /** Makes this the learner of this tab, and the one the app opens with next time. */
  useLearner(id: string): Promise<void>
  /** Reads the learner again after a change to the profile or the preferences, and applies the look. */
  reloadLearner(): Promise<void>
}

/** What the learner reads without looking away from the 3D view. */
export interface SceneStep {
  /** Such as "Step 2 of 7". */
  title: string
  /** The work has stopped for safety. Nothing else counts then. */
  isStop?: boolean
  words: Child[]
  /** What the lab says about the last try. */
  said?: { kind: Feedback['kind']; words: Child[] }
}

/** The place beside the screen, for one that changes it while it is open. */
export interface ScreenScene {
  /** Takes the learner somewhere else. */
  show(setting: Setting | Promise<Setting>): Promise<void>
  /** Puts a question or a step of a lesson on the board of the room, or takes it down. The page has the same words. */
  present(card: QuestionCard | null): void
  /** Shows the step of a lab over the picture, or takes it away. The page has the same words, so screen readers skip it. */
  tell(step: SceneStep | null): void
}

export type TabId = 'today' | 'courses' | 'labs' | 'strengths' | 'paths'

export interface Screen {
  /** The heading, and the name of the browser tab. */
  title: string
  /** Leaves the heading to screen readers, for a screen that shows its own. */
  hideTitle?: boolean
  content: Child[]
  /** The main tab this belongs to. Without one, the tabs are hidden so nothing distracts. */
  tab?: TabId
  /** Where the back arrow leads. */
  back?: Route
  /** The place shown beside the text, which does not wait for it. Without one there is no 3D, and three.js is not downloaded. */
  scene?: Setting | Promise<Setting>
  /** The scene is only a picture here, so the keyboard skips it. */
  sceneIsDecoration?: boolean
  /**
   * Shows the words about the study model of the scene, and records what the learner looks at under this activity.
   * An assessment leaves it out, because the facts could give an answer away.
   */
  studies?: EventPlace
  /** The step or question on screen, by its id in content/. A problem report names it, so say nothing about the learner. */
  step?(): string | undefined
  /** Replaces moving the focus to the heading after a change of screen. */
  focus?(): void
  /** Called once the screen is on the page, after the last one has closed. Start clocks and sound here. */
  enter?(scene: ScreenScene): void
  /** Called when the learner leaves, also when `enter` never ran because they moved on too fast. */
  destroy?(): void
}

/** One per route, in src/app/screens/. `route` is only as wide as the names the screen is listed under. */
export type ShowScreen<R extends Route = Route> = (
  context: AppContext,
  route: R,
) => Screen | Promise<Screen>
