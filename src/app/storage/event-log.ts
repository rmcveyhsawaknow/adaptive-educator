import type { LearningEvent } from '../../engine/events.ts'
import type { LearnerStore } from './store.ts'

type WithoutTime<T> = T extends unknown ? Omit<T, 'time'> : never
/** An event as a player reports it. The log adds the time. */
export type NewEvent = WithoutTime<LearningEvent>

export type EventListener = (profile: string, events: readonly LearningEvent[]) => void

/** The one way to record what a learner does. The adaptive engine subscribes to it. */
export class EventLog {
  readonly #store: LearnerStore
  readonly #listeners = new Set<EventListener>()

  constructor(store: LearnerStore) {
    this.#store = store
  }

  /** Saves the events, then tells the listeners. Rejects, and tells no one, if they cannot be saved. */
  async record(profile: string, ...events: readonly NewEvent[]): Promise<void> {
    const time = Date.now()
    const timed = events.map((event) => ({ ...event, time }) as LearningEvent)
    await this.#store.addEvents(profile, timed)
    for (const listener of this.#listeners) {
      try {
        listener(profile, timed)
      } catch (error) {
        // The events are saved, so a fault in one listener must not look like a failed save.
        console.error(error)
      }
    }
  }

  /**
   * Calls the listener with every new event recorded in this tab, in the order they were saved. Other tabs
   * have their own log, so no event is counted twice. Returns a function that stops it.
   */
  subscribe(listener: EventListener): () => void {
    this.#listeners.add(listener)
    return () => void this.#listeners.delete(listener)
  }
}
