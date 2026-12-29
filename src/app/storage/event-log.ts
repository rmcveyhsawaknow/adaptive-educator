import type { LearningEvent } from '../../engine/events.ts'
import type { Learn } from '../../engine/records.ts'
import { EVENTS_CEILING, type LearnerStore } from './store.ts'

type WithoutTime<T> = T extends unknown ? Omit<T, 'time'> : never
/** An event as a player reports it. The log adds the time. */
export type NewEvent = WithoutTime<LearningEvent>

export type EventListener = (profile: string, events: readonly LearningEvent[]) => void

/**
 * The one way to record what a learner does. `learn` updates the engine's estimates in the same step as the
 * save. Subscribers are for screens that want to react.
 */
export class EventLog {
  readonly #store: LearnerStore
  readonly #listeners = new Set<EventListener>()

  readonly #learn: Learn | undefined

  constructor(store: LearnerStore, learn?: Learn) {
    this.#store = store
    this.#learn = learn
  }

  /** Saves the events, then tells the listeners. Rejects, and tells no one, if they cannot be saved. */
  async record(profile: string, ...events: readonly NewEvent[]): Promise<void> {
    const time = Date.now()
    const timed = events.map((event) => ({ ...event, time }) as LearningEvent)
    const kept = await this.#store.addEvents(profile, timed, this.#learn)
    for (const listener of this.#listeners) {
      try {
        listener(profile, timed)
      } catch (error) {
        // The events are saved, so a fault in one listener must not look like a failed save.
        console.error(error)
      }
    }
    // Rare and slower than a save, so the learner does not wait for it. A failure is tried again next time.
    if (kept > EVENTS_CEILING) this.#store.compactEvents(profile).catch(console.error)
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
