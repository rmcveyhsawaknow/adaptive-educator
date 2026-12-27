// The shape of everything saved about a learner. docs/privacy.md, P3: no field may hold personal data.
// Checked when data is saved and when a progress file is read, so an export can always be imported again.
// The mini build of Zod is about 7 KB and leaves out code that names other hosts (npm run check:hosts).
import * as z from 'zod/mini'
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

/** The envelope of a learning event. The event log (#15) defines the verbs and results. */
export const eventSchema = z.strictObject({
  time,
  verb: id,
  object: id,
  value: z.optional(z.number()),
})

export const learnerSchema = z.strictObject({
  profile: profileSchema,
  preferences: preferencesSchema,
  mastery: z.array(masterySchema),
  records: engineRecordsSchema,
  events: z.array(eventSchema),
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
export type LearningEvent = z.infer<typeof eventSchema>
export type Learner = z.infer<typeof learnerSchema>
export type ProgressFile = z.infer<typeof progressFileSchema>
