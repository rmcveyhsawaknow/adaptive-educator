import type { LearningEvent } from '../../engine/events.ts'
import type { Learn } from '../../engine/records.ts'
import { EVENTS_CEILING, type LearnerStore } from './store.ts'

type WithoutTime<T> = T extends unknown ? Omit<T, 'time'> : never
/** An event as a player reports it. The log adds the time. */
export type NewEvent = WithoutTime<LearningEvent>

export type EventListener = (profile: string, events: readonly LearningEvent[]) => void

/**
 * The one way to record what a learner does. Events are saved at once. When the engine has loaded, they count and
 * change its estimates in one step. Subscribers are for screens that want to react.
 */
export class EventLog {
  readonly #store: LearnerStore
  readonly #listeners = new Set<EventListener>()

  readonly #load: (() => Promise<Learn>) | undefined
  #learn: Promise<Learn> | undefined

  /** `load` gets the engine. It is called for the first event, and not before. */
  constructor(store: LearnerStore, load?: () => Promise<Learn>) {
    this.#store = store
    this.#load = load
  }

  /** Saves the events, counts them, then tells the listeners. Rejects, and tells no one, if they cannot be saved. */
  async record(profile: string, ...events: readonly NewEvent[]): Promise<void> {
    const time = Date.now()
    const timed = events.map((event) => ({ ...event, time }) as LearningEvent)
    await this.#store.holdEvents(profile, timed)
    if (!(await this.#settle(profile))) throw new Error(`There is no profile ${profile}`)
  }

  /** Counts what was recorded right before a tab was closed, before the engine had loaded. */
  async recover(): Promise<void> {
    for (const profile of await this.#store.waitingFor()) await this.#settle(profile)
  }

  /** False when the learner was erased. */
  async #settle(profile: string): Promise<boolean> {
    let settled
    try {
      this.#learn ??= this.#load?.()
      settled = await this.#store.settleEvents(profile, await this.#learn)
    } catch (error) {
      // The events are saved. The next event, or the next start of the app, tries again.
      console.error('What the learner did is saved, and will count later.', error)
      this.#learn = undefined
      return true
    }
    if (!settled) return false
    const { events, kept } = settled
    // Counted together with those recorded just before, or by another tab.
    if (events.length === 0) return true
    for (const listener of this.#listeners) {
      try {
        listener(profile, events)
      } catch (error) {
        // The events are saved, so a fault in one listener must not look like a failed save.
        console.error(error)
      }
    }
    // Rare and slower than a save, so the learner does not wait for it. A failure is tried again next time.
    if (kept > EVENTS_CEILING) this.#store.compactEvents(profile).catch(console.error)
    return true
  }

  /**
   * Calls the listener with every new event recorded in this tab, in the order they were saved. By then
   * the estimates are up to date. Returns a function that stops it.
   */
  subscribe(listener: EventListener): () => void {
    this.#listeners.add(listener)
    return () => void this.#listeners.delete(listener)
  }
}
