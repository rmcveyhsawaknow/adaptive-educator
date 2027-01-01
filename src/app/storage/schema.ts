// The shape of everything saved about a learner. docs/privacy.md, P3: no field may hold personal data.
// Checked when data is saved and when a progress file is read, so an export can always be imported again.
// The mini build of Zod is about 7 KB and leaves out code that names other hosts (npm run check:hosts).
import * as z from 'zod/mini'
import type {
  ActivityType,
  Adaptation,
  EventSummary,
  Exploration,
  LearningEvent,
  LearningVerb,
} from '../../engine/events.ts'
import { DIMENSIONS } from '../../engine/skill-graph.ts'
import type {
  EngineRecords,
  InterestRecord,
  MasteryRecord,
  PlacementRecord,
  PlanRecord,
} from '../../engine/records.ts'
import { PATHWAY_DOUBTS, ROUTE_ANSWERS } from '../../engine/records.ts'
import { FAMILIES } from '../../engine/routes.ts'
import { INTERESTS } from '../../engine/interests.ts'
import type { GradeBand, Modality } from '../../schema/content.ts'
import type { AgeGroup } from '../screens/fields/age.ts'
import type { Response } from '../assessment/score.ts'

// The security policy forbids the generated code Zod would otherwise try to use.
z.config({ jitless: true })

const ID = /^[a-zA-Z0-9]+([-._][a-zA-Z0-9]+)*$/
const id = z.string().check(z.regex(ID), z.maxLength(200))
/** In milliseconds, up to the last one a Date can show. */
const time = z.number().check(z.int(), z.nonnegative(), z.maximum(8.64e15))
const band = z.enum(['k-2', '3-5', '6-8', '9-12', 'adult'] as const satisfies readonly GradeBand[])

export const NICKNAME_LENGTH = 24

export const profileSchema = z.strictObject({
  id,
  nickname: z.string().check(z.regex(/^[^\p{Cc}]*\S[^\p{Cc}]*$/u), z.maxLength(NICKNAME_LENGTH)),
  /** One of the built-in avatars. Never a photo or a link. */
  avatar: id,
  /** Where the learning starts. */
  ageBand: band,
  goals: z.array(id).check(z.maxLength(20)),
  interests: z.array(id).check(z.maxLength(50)),
  created: time,
})

export const preferencesSchema = z.strictObject({
  space: z.enum(['shared', 'private']),
  /** Wording and layout. Null follows the age band. */
  look: z.nullable(band),
  /** Null follows the default for the age band. */
  narration: z.nullable(z.boolean()),
  /** 2D mode, chosen by the learner. */
  flatView: z.boolean(),
  /** How loud the rooms are. */
  sound: z._default(z.enum(['off', 'quiet', 'normal', 'loud']), 'off'),
  /** Shows what a voice says, and names sounds. */
  captions: z._default(z.boolean(), true),
  /** Shows the room around the things of a lab. Off leaves a plain wall. */
  background: z._default(z.boolean(), true),
  /** How the page about fields and industries lays them out. */
  fieldsAs: z._default(z.enum(['map', 'list']), 'map'),
  /** Picked by an adult, for their working years. Null is "not given". docs/privacy.md, P13. */
  ageGroup: z._default(
    z.nullable(z.enum(['under-20', '20s', '30s', '40s', '50s', '60-and-up'] satisfies AgeGroup[])),
    null,
  ),
  /** In addition to the setting of the device. */
  reducedMotion: z.boolean(),
  /** `auto` follows the device. */
  theme: z.enum(['auto', 'light', 'dark']),
  contrast: z.enum(['auto', 'normal', 'more']),
  /** How the learner set up their own room (#35). The room decides which names mean something. */
  room: z.record(id, z.union([id, z.boolean()])).check(z.refine((room) => Object.keys(room).length <= 20)),
})

export const masterySchema = z.strictObject({
  skill: id,
  ability: z.number(),
  uncertainty: z.number().check(z.nonnegative()),
  startAbility: z.number(),
  startUncertainty: z.number().check(z.nonnegative()),
  halfLife: z.number().check(z.positive()),
  attempts: z.number().check(z.int(), z.nonnegative()),
  lastSeen: time,
  updated: time,
  successDays: z.number().check(z.int(), z.nonnegative()),
  lastSuccess: time,
  information: z.number().check(z.nonnegative()),
  weighted: z.number(),
}) satisfies z.ZodMiniType<MasteryRecord>

const activityType = z.enum(['lesson', 'lab', 'assessment', 'placement'] satisfies ActivityType[])
const minutes = z.number().check(z.nonnegative())
const planSchema = z.strictObject({
  created: time,
  day: z.number().check(z.int()),
  minutes,
  credit: z.strictObject({ baseline: z.number(), stretch: z.number(), exploration: z.number() }),
  skipped: z.array(id).check(z.maxLength(500)),
  items: z
    .array(
      z.strictObject({
        id,
        day: z.number().check(z.int()),
        kind: z.enum(['baseline', 'stretch', 'exploration', 'check']),
        type: activityType,
        course: z.optional(id),
        activity: id,
        subject: id,
        skill: z.optional(id),
        path: z.optional(id),
        field: z.optional(id),
        route: z.optional(z.enum(FAMILIES)),
        offer: z.optional(
          z
            .array(
              z.strictObject({
                course: id,
                activity: id,
                subject: id,
                type: activityType,
                skill: id,
                minutes,
              }),
            )
            .check(z.maxLength(20)),
        ),
        minutes,
        reason: z.string().check(z.maxLength(500)),
        done: z.boolean(),
      }),
    )
    .check(z.maxLength(500)),
}) satisfies z.ZodMiniType<PlanRecord>

const runningMean = z.optional(
  z.strictObject({
    sum: z.number(),
    weight: z.number().check(z.nonnegative()),
    events: z.number().check(z.int(), z.nonnegative()),
    updated: time,
  }),
)
const behaviorSchema = z.strictObject({
  persistence: runningMean,
  pace: runningMean,
  hintUse: runningMean,
  hintSuccess: runningMean,
  modality: z.optional(
    z.strictObject({
      read: runningMean,
      watch: runningMean,
      listen: runningMean,
      interact: runningMean,
      'hands-on': runningMean,
    } satisfies Record<Modality, unknown>),
  ),
})
const strengthHistorySchema = z
  .array(
    z.strictObject({
      week: z.number().check(z.int(), z.nonnegative()),
      scores: z.record(z.enum(DIMENSIONS), z.number()),
    }),
  )
  .check(z.maxLength(1000))

const estimate = {
  ability: z.number(),
  uncertainty: z.number().check(z.nonnegative()),
}
const placementSchema = z.strictObject({
  running: z.record(
    id,
    z.strictObject({
      subject: id,
      start: z.strictObject({ ...estimate, reading: z.optional(z.number()) }),
      answers: z
        .array(
          z.strictObject({
            item: id,
            domain: id,
            difficulty: z.number(),
            guess: z.number().check(z.minimum(0), z.maximum(1)),
            score: z.number().check(z.minimum(0), z.maximum(1)),
          }),
        )
        .check(z.maxLength(200)),
    }),
  ),
  results: z.record(
    id,
    z.strictObject({
      time,
      ...estimate,
      items: z.number().check(z.int(), z.nonnegative()),
      domains: z.record(id, z.strictObject(estimate)),
    }),
  ),
}) satisfies z.ZodMiniType<PlacementRecord>

/** Course and activity id joined by a dot. */
const finishedKey = z.string().check(z.regex(ID), z.maxLength(401))
const profileWeights = z.partialRecord(z.enum(INTERESTS), z.number().check(z.minimum(0), z.maximum(1)))
const interestSchema = z.strictObject({
  values: z.record(z.enum(INTERESTS), z.number()),
  answersPerType: z.number().check(z.int(), z.nonnegative()),
  choices: z.number().check(z.int(), z.nonnegative()),
  inventoryAt: z.optional(time),
  updated: time,
  stay: z.optional(
    z.strictObject({
      course: id,
      offered: z.array(profileWeights).check(z.maxLength(200)),
      seconds: z.number().check(z.nonnegative()),
    }),
  ),
}) satisfies z.ZodMiniType<InterestRecord>

export const engineRecordsSchema = z.strictObject({
  start: z.optional(
    z.strictObject({
      /** The grade given at setup, or 8 for an adult. It is only where the work starts (P3). */
      grade: z.number().check(z.int(), z.minimum(0), z.maximum(12)),
      minutes: z.optional(minutes),
    }),
  ),
  placement: z.optional(placementSchema),
  behavior: z.optional(behaviorSchema),
  interests: z.optional(interestSchema),
  strengthHistory: z.optional(strengthHistorySchema),
  dismissedStrengths: z.optional(z.array(z.enum(DIMENSIONS))),
  pathways: z.optional(
    z.record(
      id,
      z.strictObject({
        tried: z.optional(time),
        choice: z.optional(z.enum(['followed', 'dismissed'])),
        why: z.optional(z.enum(PATHWAY_DOUBTS)),
      }),
    ),
  ),
  fields: z.optional(z.record(id, z.strictObject({ choice: z.enum(['followed', 'dismissed']) }))),
  routes: z.optional(z.record(id, z.strictObject({ answer: z.enum(ROUTE_ANSWERS), time }))),
  plan: z.optional(planSchema),
  finished: z.optional(z.record(finishedKey, time)),
  leftOut: z.optional(z.array(finishedKey)),
}) satisfies z.ZodMiniType<Partial<EngineRecords>>

const share = z.number().check(z.minimum(0), z.maximum(1))
const count = z.number().check(z.int(), z.nonnegative())
const seconds = z.number().check(z.nonnegative())

const placeFields = {
  course: z.optional(id),
  type: activityType,
  activity: id,
}
const modality = z.enum(['read', 'watch', 'listen', 'interact', 'hands-on'] satisfies Modality[])
const skills = z.array(id).check(z.maxLength(100))
const scoredFields = {
  object: id,
  skills,
  difficulty: z.number(),
  score: share,
  hints: count,
  attempt: count,
  seconds,
  readAloud: z.boolean(),
  modality,
}

/** Only ids, numbers and fixed words, so no free text or personal data can be saved. */
export const eventSchema = z.discriminatedUnion('verb', [
  z.strictObject({ time, verb: z.literal('started'), ...placeFields }),
  z.strictObject({
    time,
    verb: z.literal('completed'),
    ...placeFields,
    seconds,
    score: z.optional(share),
    floorMissed: z.optional(z.literal(true)),
    leftOut: z.optional(z.literal(true)),
    modality: z.optional(modality),
  }),
  z.strictObject({
    time,
    verb: z.literal('left'),
    ...placeFields,
    seconds,
    waiting: z.optional(z.literal(true)),
  }),
  z.strictObject({
    time,
    verb: z.literal('answered'),
    ...placeFields,
    ...scoredFields,
    guess: share,
    notLearned: z.optional(z.boolean()),
    helper: z.optional(z.literal(true)),
  }),
  z.strictObject({ time, verb: z.literal('performed'), ...placeFields, ...scoredFields }),
  z.strictObject({ time, verb: z.literal('skipped'), ...placeFields, object: id, skills, seconds }),
  z.strictObject({
    time,
    verb: z.literal('adapted'),
    ...placeFields,
    change: z.enum(['easier', 'harder', 'hint', 'example', 'prerequisite', 'form'] satisfies Adaptation[]),
    object: id,
    skills,
  }),
  z.strictObject({ time, verb: z.literal('endangered'), ...placeFields, object: id }),
  z.strictObject({
    time,
    verb: z.literal('explored'),
    ...placeFields,
    model: id,
    what: z.enum(['view', 'step', 'part', 'setting'] satisfies Exploration['what'][]),
    object: id,
  }),
  z.strictObject({ time, verb: z.literal('tried'), course: id, example: id, industry: id }),
  z.strictObject({
    time,
    verb: z.literal('chose'),
    among: z.enum(['course', 'plan-item', 'pathway', 'subject', 'space', 'modality', 'widget']),
    object: id,
    offered: z.array(id).check(z.maxLength(200)),
  }),
]) satisfies z.ZodMiniType<LearningEvent>

const orEmpty = z.union([id, z.literal('')])
const verbs = [
  'started',
  'completed',
  'left',
  'answered',
  'performed',
  'skipped',
  'adapted',
  'endangered',
  'explored',
  'tried',
  'chose',
] as const
export const summarySchema = z.strictObject({
  // Can be below zero on a device whose clock was reset.
  week: z.number().check(z.int()),
  verb: z.enum(verbs satisfies readonly LearningVerb[]),
  course: orEmpty,
  skill: orEmpty,
  // Two ids joined by a dot.
  object: z.union([z.string().check(z.regex(ID), z.maxLength(401)), z.literal('')]),
  count,
  scored: count,
  score: seconds,
  best: z.optional(share),
  seconds,
  hints: count,
}) satisfies z.ZodMiniType<EventSummary>

const idList = z.array(id).check(z.maxLength(200))
/** An answer to an item (src/app/assessment/score.ts). Typed answers stay on the device (docs/privacy.md, P4). */
const responseSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('choice'), picked: id }),
  z.strictObject({ type: z.literal('multi'), picked: idList }),
  z.strictObject({ type: z.literal('numeric'), text: z.string().check(z.maxLength(200)) }),
  z.strictObject({ type: z.literal('order'), order: idList }),
  z.strictObject({ type: z.literal('match'), pairs: z.record(id, id) }),
  z.strictObject({ type: z.literal('hotspot'), picked: idList }),
  z.strictObject({
    type: z.literal('task'),
    passed: idList,
    unsafe: z.optional(idList),
    dangers: z.optional(idList),
    missing: z.optional(z.record(id, count)),
    stoppedBy: z.optional(z.record(id, id)),
    undone: z.optional(idList),
  }),
]) satisfies z.ZodMiniType<Response>
const response = z.optional(responseSchema)

/** Where the learner stopped in a lesson or assessment, so it can go on from there. */
export const bookmarkSchema = z.strictObject({
  ...placeFields,
  time,
  state: z.discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('lesson'),
      step: id,
      checks: z.record(
        id,
        z.strictObject({
          item: z.optional(id),
          response,
          misses: count,
          hints: count,
          given: z.optional(count),
          seconds,
          settled: z.boolean(),
          help: z.optional(z.enum(['example', 'review'])),
          review: z.optional(id),
          readAloud: z.optional(z.boolean()),
        }),
      ),
      helper: z.optional(z.strictObject({ step: id, seen: idList, tries: count, seconds })),
      noOffers: z.optional(z.boolean()),
      run: z.optional(z.strictObject({ misses: count, streak: count })),
    }),
    z.strictObject({
      kind: z.literal('assessment'),
      assessment: id,
      seed: z.number(),
      shown: idList,
      position: count,
      answers: z.record(
        id,
        z.strictObject({
          response,
          notLearned: z.optional(z.boolean()),
          hints: count,
          seconds,
          readAloud: z.boolean(),
        }),
      ),
      noOffers: z.optional(z.boolean()),
      done: z.boolean(),
    }),
  ]),
})

export const learnerSchema = z.strictObject({
  profile: profileSchema,
  preferences: preferencesSchema,
  mastery: z.array(masterySchema),
  records: engineRecordsSchema,
  events: z.array(eventSchema),
  /** Totals of events that are too old to keep one by one. */
  summaries: z.array(summarySchema),
  bookmarks: z.array(bookmarkSchema),
})

export const progressFileSchema = z.strictObject({
  app: z.literal('adaptive-educator'),
  version: z.literal(1),
  exported: time,
  learners: z.array(learnerSchema).check(
    z.minLength(1),
    z.maxLength(100),
    z.refine((learners) => new Set(learners.map(({ profile }) => profile.id)).size === learners.length),
  ),
})

export type Profile = z.infer<typeof profileSchema>
export type Preferences = z.infer<typeof preferencesSchema>
export type Bookmark = z.infer<typeof bookmarkSchema>
export type Learner = z.infer<typeof learnerSchema>
export type ProgressFile = z.infer<typeof progressFileSchema>
