// The shape of everything saved about a learner. docs/privacy.md, P3: no field may hold personal data.
// Checked when data is saved and when a progress file is read, so an export can always be imported again.
// The mini build of Zod is about 7 KB and leaves out code that names other hosts (npm run check:hosts).
import * as z from 'zod/mini'
import type { ActivityType, EventSummary, LearningEvent, LearningVerb } from '../../engine/events.ts'
import type { EngineRecords, MasteryRecord, PlanRecord } from '../../engine/records.ts'
import type { GradeBand } from '../../schema/content.ts'

// The security policy forbids the generated code Zod would otherwise try to use.
z.config({ jitless: true })

const id = z.string().check(z.regex(/^[a-zA-Z0-9]+([-._][a-zA-Z0-9]+)*$/), z.maxLength(200))
const time = z.number().check(z.int(), z.nonnegative())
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
  /** In addition to the setting of the device. */
  reducedMotion: z.boolean(),
})

export const masterySchema = z.strictObject({
  skill: id,
  ability: z.number(),
  uncertainty: z.number().check(z.nonnegative()),
  halfLife: z.number().check(z.positive()),
  attempts: z.number().check(z.int(), z.nonnegative()),
  lastSeen: time,
}) satisfies z.ZodMiniType<MasteryRecord>

const planSchema = z.strictObject({
  created: time,
  items: z
    .array(
      z.strictObject({
        id,
        kind: z.enum(['baseline', 'stretch', 'exploration', 'check']),
        course: z.optional(id),
        activity: z.optional(id),
        subject: z.optional(id),
        reason: z.string().check(z.maxLength(500)),
        done: z.boolean(),
      }),
    )
    .check(z.maxLength(500)),
}) satisfies z.ZodMiniType<PlanRecord>

export const engineRecordsSchema = z.strictObject({
  plan: z.optional(planSchema),
}) satisfies z.ZodMiniType<Partial<EngineRecords>>

const share = z.number().check(z.minimum(0), z.maximum(1))
const count = z.number().check(z.int(), z.nonnegative())
const seconds = z.number().check(z.nonnegative())

const placeFields = {
  course: z.optional(id),
  type: z.enum(['lesson', 'lab', 'assessment', 'placement'] satisfies ActivityType[]),
  activity: id,
}
const scoredFields = {
  object: id,
  skills: z.array(id).check(z.maxLength(20)),
  score: share,
  seconds,
  hints: count,
  attempt: count,
}

/** Only ids, numbers and fixed words, so no free text or personal data can be saved. */
export const eventSchema = z.discriminatedUnion('verb', [
  z.strictObject({ time, verb: z.literal('started'), ...placeFields }),
  z.strictObject({ time, verb: z.literal('completed'), ...placeFields, seconds, score: z.optional(share) }),
  z.strictObject({ time, verb: z.literal('left'), ...placeFields, seconds }),
  z.strictObject({
    time,
    verb: z.literal('answered'),
    ...placeFields,
    ...scoredFields,
    difficulty: z.number(),
    notLearned: z.optional(z.boolean()),
  }),
  z.strictObject({ time, verb: z.literal('performed'), ...placeFields, ...scoredFields }),
  z.strictObject({ time, verb: z.literal('endangered'), ...placeFields, object: id }),
  z.strictObject({
    time,
    verb: z.literal('chose'),
    among: z.enum(['course', 'plan-item', 'pathway', 'subject', 'space', 'modality', 'widget']),
    object: id,
  }),
]) satisfies z.ZodMiniType<LearningEvent>

const orEmpty = z.union([id, z.literal('')])
const verbs = ['started', 'completed', 'left', 'answered', 'performed', 'endangered', 'chose'] as const
export const summarySchema = z.strictObject({
  day: count,
  verb: z.enum(verbs satisfies readonly LearningVerb[]),
  course: orEmpty,
  skill: orEmpty,
  count,
  score: seconds,
  seconds,
  hints: count,
}) satisfies z.ZodMiniType<EventSummary>

export const learnerSchema = z.strictObject({
  profile: profileSchema,
  preferences: preferencesSchema,
  mastery: z.array(masterySchema),
  records: engineRecordsSchema,
  events: z.array(eventSchema),
  /** Totals of events that are too old to keep one by one. */
  summaries: z.array(summarySchema),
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
export type Learner = z.infer<typeof learnerSchema>
export type ProgressFile = z.infer<typeof progressFileSchema>
