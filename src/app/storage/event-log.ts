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
  #learn: Promise<Learn | undefined> | undefined

  /** `load` gets the engine. It is called for the first event, and not before. */
  constructor(store: LearnerStore, load?: () => Promise<Learn>) {
    this.#store = store
    this.#load = load
  }

  /** Saves the events, then tells the listeners. Rejects, and tells no one, if they cannot be saved. */
  async record(profile: string, ...events: readonly NewEvent[]): Promise<void> {
    const time = Date.now()
    const timed = events.map((event) => ({ ...event, time }) as LearningEvent)
    await this.#store.holdEvents(profile, timed)
    await this.#settle(profile)
  }

  /** Counts what was recorded right before a tab was closed, before the engine had loaded. */
  async recover(): Promise<void> {
    const known = new Set((await this.#store.listProfiles()).map(({ id }) => id))
    for (const profile of await this.#store.waitingFor()) {
      // Of a learner who was erased in another tab. This removes what is left of them.
      if (!known.has(profile)) await this.#store.settleEvents(profile).catch(() => {})
      else await this.#settle(profile)
    }
  }

  async #settle(profile: string): Promise<void> {
    const { events, kept } = await this.#store.settleEvents(profile, await this.#engine())
    // Counted together with those recorded just before, or by another tab.
    if (events.length === 0) return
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
  }

  #engine(): Promise<Learn | undefined> {
    return (this.#learn ??= Promise.resolve(this.#load?.()).catch((error: unknown) => {
      // What the learner did matters more than what the engine makes of it. The next event tries again.
      console.error('The engine did not load, so this is saved without it.', error)
      this.#learn = undefined
      return undefined
    }))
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
