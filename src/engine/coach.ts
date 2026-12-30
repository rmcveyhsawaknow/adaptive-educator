// Keeps a learner challenged but not stuck within one activity. See docs/adaptive/model.md, section 8.
import type { Modality } from '../schema/content.ts'
import { describeBehavior, type Behavior } from './behavior.ts'
import type { LearningEvent } from './events.ts'
import { MASTERY, Mastery } from './mastery.ts'
import { weigh } from './evidence.ts'
import type { EngineState, Track } from './records.ts'
import type { SkillGraph } from './skill-graph.ts'

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const COACH = {
  target: 0.78,
  stretchTarget: 0.72,
  /** How far the wanted difficulty may sit from that of the skill, before a step easier or harder. */
  reach: 1.5,
  /** Misses in a row before the next item is easier, and by how much. */
  easierAfter: 2,
  easier: 0.7,
  /** Right answers in a row, without help, before the next item is harder, and by how much. */
  harderAfter: 4,
  harder: 0.5,
  /** How much easier an item gets when the app opens its hint unasked. */
  givenHint: 0.5,
  /** Misses in a row before each kind of help. */
  hintAfter: 2,
  exampleAfter: 3,
  reviewAfter: 4,
  /** Below this share of misses tried again, help comes one miss sooner. */
  lowPersistence: 0.5,
  /** Below this share of right answers after a hint, a worked example takes the place of hints. */
  lowHintSuccess: 0.4,
} as const

/** What the last answers looked like. Saved with the learner's place in the activity. */
export interface Run {
  /** Misses in a row. A second try that misses counts too. */
  misses: number
  /** Right first tries in a row, without a hint. */
  streak: number
}

/** Help to offer now. Each kind comes after more misses than the one before. */
export type Help = 'hint' | 'example' | 'review'

export interface CoachItem {
  skills: readonly string[]
  /** In logits. */
  difficulty: number
  hints?: readonly unknown[] | undefined
}

export interface CoachChoice<I> {
  item: I
  /** How it differs from the item the author planned. */
  change?: 'easier' | 'harder' | 'prerequisite'
  /** Open the first hint from the start. */
  hint: boolean
}

type Answered = Extract<LearningEvent, { verb: 'answered' | 'performed' }>

export interface CoachOptions<I> {
  graph: SkillGraph
  state: EngineState
  /** Why the activity is in the plan. Stretch work may be harder. */
  track?: Track
  /** Chance of getting an item right by guessing. */
  guessOf: (item: I) => number
  /** From an earlier sitting. */
  run?: Run
  /** Shared with the caller, who then sees every answer in it. Made from the state unless given. */
  mastery?: Mastery
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

/** Follows one sitting of one activity. It keeps its own copy of the estimates, so it never waits for a save. */
export class Coach<I extends CoachItem = CoachItem> {
  readonly #options: CoachOptions<I>
  readonly #mastery: Mastery
  readonly #behavior: Behavior
  #run: Run

  constructor(options: CoachOptions<I>) {
    this.#options = options
    this.#mastery = options.mastery ?? new Mastery(options.graph, options.state)
    this.#behavior = describeBehavior(options.state.records.behavior ?? {})
    this.#run = options.run ?? { misses: 0, streak: 0 }
  }

  get run(): Readonly<Run> {
    return this.#run
  }

  /** The form of presentation that has worked best so far, when that is clear. Offer it first. */
  get form(): Modality | undefined {
    return this.#behavior.modality
  }

  /** Whether to offer to read a question about these skills aloud. */
  offersReading(skills: readonly string[]): boolean {
    return this.#mastery.offersReading(skills)
  }

  /**
   * The difficulty that gives the wanted chance of success now, for an item that can be guessed with chance
   * `guess`. At least one of the skills must be in the graph.
   */
  difficultyFor(skills: readonly string[], guess: number): number {
    const { graph, track } = this.#options
    const known = skills.filter((id) => graph.has(id))
    const wanted = track === 'stretch' ? COACH.stretchTarget : COACH.target
    // The part of the success that must come from knowing. Kept above zero for items that are easy to guess.
    const share = Math.max(0.05, (wanted - guess) / (1 - guess))
    const { misses, streak } = this.#run
    const shift =
      misses >= COACH.easierAfter ? -COACH.easier : streak >= COACH.harderAfter ? COACH.harder : 0
    const ability = mean(known.map((id) => this.#mastery.get(id).ability))
    const middle = mean(known.map((id) => graph.difficulty(id)))
    const base = clamp(ability - Math.log(share / (1 - share)), middle - COACH.reach, middle + COACH.reach)
    // After the limit, so a learner who is already at the easy end still gets an easier item when stuck.
    return base + shift
  }

  /**
   * Picks the item that fits the learner now.
   * @param planned The item the author put here. It wins when others fit no better.
   * @param others Items the author offers in its place. One on a prerequisite is used only after many misses.
   */
  choose(planned: I, others: readonly I[]): CoachChoice<I> {
    const { graph, guessOf } = this.#options
    const hintFor = (item: I) => this.#helpAfter() !== undefined && this.#hintsWork && !!item.hints?.length
    const skills = planned.skills.filter((id) => graph.has(id))
    if (skills.length === 0) return { item: planned, hint: hintFor(planned) }
    const needs = new Set(skills.flatMap((id) => graph.prerequisites(id)).map(({ id }) => id))
    const same = others.filter((item) => item.skills.some((id) => skills.includes(id)))
    const before = others.filter((item) => !same.includes(item) && item.skills.some((id) => needs.has(id)))
    const goBack = this.#helpAfter() === 'review' && before.length > 0
    const chance = (item: I) =>
      mean(
        item.skills
          .filter((id) => graph.has(id))
          .map((id) => weigh(this.#mastery.get(id).ability, item.difficulty, guessOf(item), 0).expected),
      )
    const distance = (item: I) => Math.abs(item.difficulty - this.difficultyFor(item.skills, guessOf(item)))
    const [first, ...rest] = goBack ? before : [planned, ...same]
    const item = rest.reduce((best, next) => (distance(next) < distance(best) ? next : best), first!)
    const change = goBack
      ? 'prerequisite'
      : item === planned
        ? undefined
        : chance(item) >= chance(planned) // counts guessing, so formats can be compared
          ? 'easier'
          : 'harder'
    return { item, ...(change && { change }), hint: hintFor(item) }
  }

  /** Counts an answer, and says which help to offer now. */
  observe(event: Answered): Help | undefined {
    this.#mastery.answer(event)
    const missed = event.score < MASTERY.success || (event.verb === 'answered' && event.notLearned)
    if (missed) {
      this.#run = { misses: this.#run.misses + 1, streak: 0 }
      return this.#helpAfter()
    }
    const { streak } = this.#run
    // A second try says nothing new about the row. A miss before it has already ended the row.
    this.#run = { misses: 0, streak: event.attempt > 1 ? streak : event.hints > 0 ? 0 : streak + 1 }
    return undefined
  }

  /** The direct prerequisites, the one the learner is least sure of first. */
  prerequisites(skills: readonly string[], time: number): string[] {
    const { graph } = this.#options
    const needs = new Set(
      skills
        .filter((id) => graph.has(id))
        .flatMap((id) => graph.prerequisites(id).map((skill) => skill.id)),
    )
    const sure = (id: string) => this.#mastery.confidence(id, MASTERY.proficient, time)
    return [...needs].sort((a, b) => sure(a) - sure(b))
  }

  get #hintsWork(): boolean {
    return (this.#behavior.hintSuccess ?? 1) >= COACH.lowHintSuccess
  }

  #helpAfter(): Help | undefined {
    const sooner = (this.#behavior.persistence ?? 1) < COACH.lowPersistence ? 1 : 0
    const misses = this.#run.misses && this.#run.misses + sooner
    if (misses >= COACH.reviewAfter) return 'review'
    if (misses >= COACH.exampleAfter) return 'example'
    if (misses >= COACH.hintAfter) return this.#hintsWork ? 'hint' : 'example'
    return undefined
  }
}
