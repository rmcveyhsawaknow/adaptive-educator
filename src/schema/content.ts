// The course content schema. This file is the single source: TypeScript types are inferred from it and
// the JSON Schema files in ./json are generated from it with `npm run content:schema`.
// App code should use `import type` from here so the validator stays out of the bundle. For that reason no
// field has a schema default: the types describe the JSON exactly as it is written.
import { z } from 'zod'
import { NAMED_ROOMS, type CourseKind } from '../engine/environment.ts'
import { inlineMath } from './text.ts'
import { INTERESTS, type Interest } from '../engine/interests.ts'
import { DIMENSIONS, type Dimension } from '../engine/skill-graph.ts'

// --- Shared values ---

export const id = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase words joined by hyphens, for example "tape-measure"')
  .max(64)

const skillId = z
  .string()
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*)+$/,
    'Use a dotted skill id, for example "math.fractions.equivalence"',
  )
  .max(120)

const text = (max: number) =>
  z
    .string()
    .max(max)
    .refine((value) => value.trim() !== '', 'Must not be blank')

const html = /<[a-zA-Z/!]/
const htmlMessage = 'HTML is not allowed. For math, put it between dollar signs: "$a < b$"'

/** One line of plain text. The app shows it as is, without Markdown. */
export const label = text(160)
  .regex(/^[^\r\n]*$/, 'Must be a single line')
  .refine((value) => !html.test(value), htmlMessage)

/** Inline links and images, reference links and their definitions, and bare addresses. */
const link = /\]\s?[([]|^\s*\[[^\]]+\]:|:\/\/|\bwww\./im

const linkMessage = 'Links and inline images are not allowed. Cite a source, or use an image field'

/** Markdown with inline math. HTML and links are refused so content can never inject markup or point elsewhere. */
export const markdown = text(6000)
  .refine((value) => !html.test(value.replace(inlineMath, '')), htmlMessage)
  .refine((value) => !link.test(value.replace(inlineMath, '')), linkMessage)

const mediaPath = (extensions: string) =>
  z
    .string()
    .regex(
      new RegExp(`^media/[a-z0-9-]+(/[a-z0-9-]+)*\\.(${extensions})$`),
      `Use a file in this folder's media/ directory with a lowercase name ending in ${extensions.replaceAll('|', ', ')}`,
    )

export const uniqueIds = <T extends { id: string }>(list: readonly T[]) =>
  new Set(list.map((entry) => entry.id)).size === list.length
export const uniqueValues = (list: readonly unknown[]) => new Set(list).size === list.length
export const uniqueIdsMessage = 'Two entries have the same id'

export const ids = z.array(id).min(1).refine(uniqueValues, 'The same id is listed twice')
export const skills = z.array(skillId).min(1).refine(uniqueValues, 'The same skill is listed twice')
const minutes = z.number().int().min(1).max(240)
const share = z.number().min(0).max(1)

export const gradeBandSchema = z.enum(['k-2', '3-5', '6-8', '9-12', 'adult', 'college-career'])

export const modalitySchema = z.enum(['read', 'watch', 'listen', 'interact', 'hands-on'])

/** The own standards of one state, such as "state.tx.math". */
const stateFramework = z
  .string()
  .regex(
    /^state\.[a-z]{2}\.(math|ela|science|social-studies|computing|personal-finance)$/,
    'Write it like "state.tx.math"',
  )

export const standardSchema = z.strictObject({
  framework: z
    .union([id, stateFramework])
    .describe(
      'Standards framework, for example "ccss-math" or "ngss". "target" for our own learning targets, and "state.tx.math" for a standard that only one state asks for',
    ),
  code: label
    .max(80)
    .regex(/^\S(.*\S)?$/, 'Remove the spaces around the code')
    .describe('The published code only. Do not copy the text of the standard (docs/licensing.md)'),
})

const standards = z.array(standardSchema)

export const sourceSchema = z.strictObject({
  id,
  title: label,
  publisher: label,
  url: z.url({ protocol: /^https$/, error: 'Use a full https:// link' }),
  accessed: z.iso.date('Use a date such as 2026-12-27'),
  use: z
    .enum(['reference', 'adapted'])
    .describe('"reference" for facts checked against it, "adapted" when its text or media is reused'),
  license: z
    .enum(['public-domain', 'cc0', 'cc-by'])
    .optional()
    .describe('Required when use is "adapted". Only these licenses are accepted'),
})

const sources = z
  .array(
    sourceSchema.refine((source) => source.use === 'reference' || source.license !== undefined, {
      path: ['license'],
      error: 'Adapted material needs its license',
    }),
  )
  .refine(uniqueIds, uniqueIdsMessage)

export const imageSchema = z.strictObject({
  src: mediaPath('svg|png|jpg|webp|avif'),
  alt: label.describe('What the image shows, for a learner who cannot see it'),
  caption: label.optional(),
  source: id.optional().describe('Source id, when the image is not original work'),
})

export const audioSchema = z.strictObject({
  src: mediaPath('mp3|ogg|m4a'),
  source: id.optional().describe('Source id, when the recording is not original work'),
})

/** Where in the environment an activity happens. The environment registry gives these ids meaning. */
const placeSchema = z.strictObject({
  room: z
    .enum(['workshop', 'science-lab', ...NAMED_ROOMS])
    .optional()
    .describe('A room by name, when the kind of the course does not lead there, such as "field-station"'),
  variant: id.optional().describe('Themed variant. In a history course, the id of a museum wing in wings/'),
  bay: id
    .optional()
    .describe(
      'Station inside the environment, for example "welding-booth", a room of the wing or a location',
    ),
  journey: id
    .optional()
    .describe('Id of a file in journeys/. The activity then happens at the globe and the places in it'),
})

/** Ids of the course or bank sources that back a statement. */
export const cites = ids.optional().describe('Ids of the sources that back this')

const difficulty = z
  .number()
  .min(-6)
  .max(6)
  .describe('In logits, from the grade table in docs/adaptive/model.md, where grade 5 is 0')

// --- Lab procedures, shared by labs and in-scene assessment tasks ---

/** What the learner does. The environments team extends this list with the interaction system. */
export const actionSchema = z.enum([
  'inspect',
  'wear',
  'pick-up',
  'place',
  'use',
  'connect',
  'disconnect',
  'set',
  'switch-on',
  'switch-off',
  'measure',
  'mark',
  'travel',
])

/** Every step and safety rule is about a material. Going to a station is not, so learners walk freely. */
const labActionSchema = actionSchema.exclude(['travel'])

const materialSchema = z.strictObject({
  id,
  name: label,
  equipment: id.describe('Equipment id from the environment registry'),
  quantity: z.number().int().min(1).optional().describe('1 unless set'),
  values: z
    .record(id, z.number())
    .optional()
    .describe(
      'What each piece measures, such as its length. docs/environments/ says which values each kind has',
    ),
  names: z
    .record(id, label)
    .optional()
    .describe(
      'What the settings of a simulation board are called, such as "deer that die on the road". Only for the equipment "simulation-board", see docs/environments/labs.md',
    ),
  only: z
    .boolean()
    .optional()
    .describe('At the end nothing may lie on it but what the steps put there, such as a chart for sorting'),
  model: id
    .optional()
    .describe('Id of a file in models/. Only for the equipment "study-model", which needs it'),
  stepNames: z
    .literal(false)
    .optional()
    .describe(
      'The steps of the study model have only numbers in the room, because their names would give an answer away, such as the time that a clock shows. The learner still gets the text of a step',
    ),
})

const equalsCheck = z
  .strictObject({
    type: z.literal('equals'),
    property: id,
    value: z.union([z.string(), z.number(), z.boolean()]),
  })
  .describe('A property of the target must have this value')
const rangeCheck = z
  .strictObject({
    type: z.literal('range'),
    property: id,
    min: z.number(),
    max: z.number(),
    unit: label.optional(),
  })
  .refine((check) => check.min <= check.max, { path: ['max'], error: 'max is below min' })
  .describe('A property of the target must be inside this range')

const stepCheckSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('done') }).describe('Doing the action is enough'),
  equalsCheck,
  rangeCheck,
])

const givenSchema = z.strictObject({
  target: id.describe('Material id'),
  check: z.discriminatedUnion('type', [equalsCheck, rangeCheck]),
  feedback: markdown.describe('Shown when it is not so. Say what is missing and why it matters'),
})

const procedureStepSchema = z.strictObject({
  id,
  instruction: markdown,
  action: labActionSchema,
  target: id.describe('Material id the action is done to'),
  with: id.optional().describe('Material id of the tool used'),
  to: id.optional().describe('Material id it is placed on or connected to'),
  check: stepCheckSchema,
  given: z
    .array(givenSchema)
    .min(1)
    .optional()
    .describe(
      'What must be true of other things for the step to count, such as a breaker that is on. For use, mark, measure and inspect, and for several results of one simulation',
    ),
  hint: markdown.optional(),
  feedback: markdown.optional().describe('Shown when the check fails. Explain, do not only say wrong'),
  find: z
    .boolean()
    .optional()
    .describe('Finding the right thing is the task, so the room never points at the target'),
  also: z
    .array(id)
    .min(1)
    .refine(uniqueValues, 'The same thing is listed twice')
    .optional()
    .describe(
      'Other things that are right as well when a look finds the target, such as the trees in a park',
    ),
  stays: z
    .boolean()
    .optional()
    .describe(
      'What the step put in place, put on, switched or set has to be so at the end, too, such as the number of counters in a box or a breaker that is off. With until, what it showed has to count at the end. What is set on a bar chart, a graph board, a protractor board, a tile grid, a grid board, a row, a timeline or a gallery wall stays by itself, unless a later step changes it or this is false',
    ),
  until: z
    .array(id)
    .min(1)
    .refine(uniqueValues, 'The same thing is listed twice')
    .optional()
    .describe(
      'What the step showed counts only until one of these things is changed, such as a zero test until the breaker is switched. An earlier step that has until itself can stand here, too: when it is shown for the first time, or again after it had ended, this one has to be shown again. For measure, inspect and use. It works together with stays, or with a require-before hazard that asks for the step',
    ),
  critical: z
    .boolean()
    .optional()
    .describe(
      'Only in a practical task of an assessment. Without this step the assessment is not passed, whatever the points',
    ),
})

const hazardSchema = z.strictObject({
  id,
  name: label,
  severity: z.enum(['caution', 'danger']),
  teaching: markdown.describe('Why it is dangerous and what to do instead'),
  critical: z
    .boolean()
    .optional()
    .describe(
      'Only in a practical task of an assessment. Whom this danger stops does not pass the assessment, whatever the points',
    ),
  sources: cites,
  rule: z.discriminatedUnion('type', [
    z
      .strictObject({
        type: z.literal('require-before'),
        step: id,
        before: id,
        exact: z
          .boolean()
          .optional()
          .describe(
            'Only a value that meets the check of the step in before counts, such as opening a switch and not closing it. For a set step with a check',
          ),
        apart: z
          .boolean()
          .optional()
          .describe(
            'Taking apart what the step in before puts in place is stopped as well, such as taking a wire off a board with no lock on the breaker. For a place or connect step. A step with until does this by itself',
          ),
      })
      .describe('One step must be done before another'),
    z
      .strictObject({ type: z.literal('forbid'), action: labActionSchema, target: id })
      .describe('This action on this material is never safe here'),
    z
      .strictObject({ type: z.literal('limit'), target: id, property: id, max: z.number() })
      .describe('A property of a material must stay at or below a limit'),
  ]),
})

const procedureFields = {
  goal: markdown,
  materials: z.array(materialSchema).min(1).refine(uniqueIds, uniqueIdsMessage),
  stages: z
    .array(
      z.strictObject({
        id,
        title: label,
        ordered: z.boolean().describe('Whether the steps must be done in the order listed'),
        steps: z.array(procedureStepSchema).min(1),
      }),
    )
    .min(1)
    .refine(uniqueIds, uniqueIdsMessage)
    .refine((stages) => uniqueIds(stages.flatMap((stage) => stage.steps)), 'Two steps have the same id'),
  hazards: z.array(hazardSchema).refine(uniqueIds, uniqueIdsMessage),
}

// --- Assessment items ---

const itemFields = {
  id,
  skills,
  standards: standards.optional(),
  sources: cites,
  prompt: markdown,
  narration: audioSchema.optional().describe('Recorded prompt. Without it the app reads the prompt aloud'),
  image: imageSchema.optional(),
  hints: z
    .array(
      z.strictObject({ text: markdown, cost: share.describe('Share of the points this hint takes away') }),
    )
    .optional()
    .refine(
      (hints) => (hints ?? []).reduce((sum, hint) => sum + hint.cost, 0) <= 1 + 1e-9,
      'Hint costs add up to more than 1',
    ),
  explanation: markdown.describe('Shown in review. Say why the answer is right'),
  difficulty,
  points: z.number().int().min(1).max(20).optional().describe('1 unless set'),
}

const optionSchema = z.strictObject({
  id,
  text: markdown,
  image: imageSchema.optional(),
  feedback: markdown.optional().describe('Shown when this option is picked'),
})
const options = z.array(optionSchema).min(2).max(8).refine(uniqueIds, uniqueIdsMessage)

const fraction = z.string().regex(/^-?\d+\/[1-9]\d*$/, 'Write a fraction as "3/4"')

const regionSchema = z
  .strictObject({
    id,
    label: label.describe(
      'Names the region for keyboard and screen reader use, without giving the answer away',
    ),
    x: share,
    y: share,
    width: share,
    height: share,
  })
  .refine((region) => region.width > 0 && region.height > 0, 'The region has no size')
  .refine(
    (region) => region.x + region.width <= 1 + 1e-9 && region.y + region.height <= 1 + 1e-9,
    'The region runs past the edge of the image. Coordinates are shares of its width and height',
  )

const knownAnswers = (list: readonly { id: string }[], answers: readonly string[]) =>
  answers.every((answer) => list.some((entry) => entry.id === answer))

const choiceItem = z
  .strictObject({ ...itemFields, type: z.literal('choice'), options, answer: id })
  .refine((item) => knownAnswers(item.options, [item.answer]), {
    path: ['answer'],
    error: 'The answer is not one of the options',
  })

const multiItem = z
  .strictObject({ ...itemFields, type: z.literal('multi'), options, answers: ids })
  .refine((item) => knownAnswers(item.options, item.answers), {
    path: ['answers'],
    error: 'An answer is not one of the options',
  })

const numericAnswer = z
  .union([z.number(), fraction])
  .describe('A number, or an exact fraction such as "1/3"')
const valueOf = (answer: number | string) => {
  const [top, bottom = 1] = `${answer}`.split('/').map(Number)
  return top / bottom
}

const numericItem = z
  .strictObject({
    ...itemFields,
    type: z.literal('numeric'),
    answer: numericAnswer,
    tolerance: z
      .number()
      .min(0)
      .optional()
      .describe('Largest accepted distance from the answer. 0, an exact answer, unless set'),
    unit: label.optional().describe('Shown beside the input'),
    mistakes: z
      .array(
        z.strictObject({
          answer: numericAnswer.describe('The wrong answer that this mistake leads to'),
          feedback: markdown.describe('Names the mistake. Shown when the learner gives this answer'),
        }),
      )
      .min(1)
      .max(6)
      .refine(
        (mistakes) => uniqueValues(mistakes.map(({ answer }) => `${valueOf(answer)}`)),
        'Two mistakes lead to the same number, so the app could not tell them apart',
      )
      .optional()
      .describe('Wrong answers that show a common mistake. Any way to write the same number matches'),
  })
  .superRefine(({ answer, tolerance = 0, mistakes = [] }, context) => {
    mistakes.forEach((mistake, i) => {
      if (Math.abs(valueOf(mistake.answer) - valueOf(answer)) <= tolerance + 1e-9)
        context.addIssue({
          code: 'custom',
          path: ['mistakes', i, 'answer'],
          message: 'This is accepted as the right answer',
        })
    })
  })

const orderItem = z.strictObject({
  ...itemFields,
  type: z.literal('order'),
  entries: z
    .array(z.strictObject({ id, text: markdown }))
    .min(3)
    .max(8)
    .refine(uniqueIds, uniqueIdsMessage)
    .describe('Listed in the right order. The app shuffles them'),
})

const matchItem = z.strictObject({
  ...itemFields,
  type: z.literal('match'),
  pairs: z
    .array(z.strictObject({ id, left: markdown, right: markdown }))
    .min(2)
    .max(8)
    .refine(uniqueIds, uniqueIdsMessage)
    .refine(
      (pairs) =>
        uniqueValues(pairs.map((pair) => pair.left)) && uniqueValues(pairs.map((pair) => pair.right)),
      'Two pairs share the same text, so the match would be ambiguous',
    ),
})

const hotspotItem = z
  .strictObject({
    ...itemFields,
    type: z.literal('hotspot'),
    image: imageSchema,
    regions: z.array(regionSchema).min(2).max(12).refine(uniqueIds, uniqueIdsMessage),
    answers: ids,
  })
  .refine((item) => knownAnswers(item.regions, item.answers), {
    path: ['answers'],
    error: 'An answer is not one of the regions',
  })

const taskItem = z
  .strictObject({ ...itemFields, ...procedureFields, type: z.literal('task') })
  .describe('A practical task done in the scene and scored from the actions')

export const itemSchema = z.discriminatedUnion('type', [
  choiceItem,
  multiItem,
  numericItem,
  orderItem,
  matchItem,
  hotspotItem,
  taskItem,
])

// --- Lesson steps ---

const stepFields = {
  id,
  title: label.optional(),
  sources: cites,
}

export const lessonStepSchema = z.discriminatedUnion('type', [
  z.strictObject({ ...stepFields, type: z.literal('text'), body: markdown }),
  z.strictObject({
    ...stepFields,
    type: z.literal('image'),
    image: imageSchema,
    body: markdown.optional(),
  }),
  z.strictObject({
    ...stepFields,
    type: z.literal('math'),
    tex: text(1000).describe('KaTeX source, without dollar signs'),
    spoken: label.describe('The formula in words, for screen readers and narration'),
    body: markdown.optional(),
  }),
  z.strictObject({
    ...stepFields,
    type: z.literal('narrated'),
    transcript: markdown,
    audio: audioSchema.optional().describe('Recording. Without it the app reads the transcript aloud'),
    image: imageSchema.optional(),
  }),
  z
    .strictObject({
      ...stepFields,
      type: z.literal('example'),
      problem: markdown,
      work: z.array(markdown).min(1).describe('Steps of the solution, revealed one at a time'),
      answer: markdown,
    })
    .describe('A worked example'),
  z.strictObject({
    ...stepFields,
    type: z.literal('widget'),
    widget: id.describe('Id of a built-in interactive widget'),
    settings: z.record(id, z.union([z.string(), z.number(), z.boolean()])).optional(),
    fallback: markdown.describe('Teaches the same idea in text when the widget cannot run'),
  }),
  z
    .strictObject({
      ...stepFields,
      type: z.literal('scene'),
      cue: z.enum(['focus', 'highlight', 'show', 'hide', 'play']),
      target: id.describe(
        'Object id in the environment. With a model, its id or the id of one of its parts',
      ),
      body: markdown.describe('Describes what the scene shows, so the step works in 2D mode'),
      model: id.optional().describe('Id of a file in models/, which then stands in the room'),
      view: id
        .optional()
        .describe('How the model is shown: complete, transparent, cutaway or a layer of it'),
      step: id.optional().describe('Id of the step of the model that is shown'),
    })
    .refine((step) => step.model !== undefined || (step.view === undefined && step.step === undefined), {
      path: ['model'],
      error: 'Name the model that the view or step belongs to',
    }),
  z
    .strictObject({
      ...stepFields,
      type: z.literal('check'),
      item: itemSchema,
      others: z
        .array(
          itemSchema.refine(
            (item) => item.type !== 'task',
            'A practical task cannot stand in for a question',
          ),
        )
        .min(1)
        .max(20)
        .optional()
        .describe(
          'Items the app may use in place of `item`: on the same skills but easier or harder, or on a prerequisite. See docs/adaptive/lessons.md',
        ),
    })
    .describe('A quick check'),
  z
    .strictObject({
      ...stepFields,
      type: z.literal('helper'),
      skills,
      difficulty,
      body: markdown.describe('What to do, for the learner. Nothing is written or recorded in the app'),
      minutes: z.number().int().min(1).max(60).describe('How long the task takes, with the helper'),
      things: z
        .array(label)
        .min(1)
        .max(8)
        .optional()
        .describe('What it takes, such as "paper and a pencil"'),
      grownUp: z
        .union([z.literal(true), z.literal('home')])
        .optional()
        .describe(
          'Only a grown-up may help, for example because of a tool. For K-2 this is always so. With "home" it is a grown-up at home only',
        ),
      optional: z
        .literal(true)
        .optional()
        .describe('The family may leave it out. The lesson is then finished without it'),
      lookFor: z
        .array(
          z.strictObject({
            id,
            text: label.describe('Something the helper can see or hear, answered with yes or no'),
            must: z.literal(true).optional().describe('The task is not done without it'),
            back: id.describe('Id of the step of this lesson to go back to when it is missing'),
          }),
        )
        .min(3)
        .max(6)
        .refine(uniqueIds, uniqueIdsMessage),
      enough: z
        .number()
        .int()
        .min(1)
        .max(6)
        .optional()
        .describe('How many of them are needed. All of them unless set'),
    })
    .refine(
      ({ lookFor, enough = lookFor.length }) =>
        enough <= lookFor.length && enough >= lookFor.filter(({ must }) => must).length,
      { path: ['enough'], error: 'Ask for no more than there are, and for at least those with "must"' },
    )
    .describe('A task that a person beside the learner checks. The last step of its lesson'),
])

// --- Files ---

export const editorSchema = {
  $schema: z.string().optional().describe('Path to the JSON Schema, for editor help'),
}

const interestsSchema = z
  .strictObject(
    Object.fromEntries(INTERESTS.map((name) => [name, share.optional()])) as Record<
      Interest,
      z.ZodOptional<typeof share>
    >,
  )
  .describe('How much the work appeals to each interest type. See docs/adaptive/interests.md')

export const subjectSchema = z.strictObject({
  ...editorSchema,
  id,
  title: label,
  summary: markdown,
  interests: interestsSchema.optional(),
})

const activitySchema = z.strictObject({ type: z.enum(['lesson', 'lab', 'assessment']), id })

const unitSchema = z.strictObject({
  id,
  title: label,
  summary: markdown,
  activities: z.array(activitySchema).min(1).describe('In the order the learner does them'),
})

/** What a course writes as its `model` when it has none, on purpose. */
const NO_MODEL = 'none'

const courseKind = z.enum([
  'book',
  'trade',
  'science',
  'history',
  'geography',
] as const satisfies readonly CourseKind[])

/** Who uses what a course teaches. For learners who are too young for an industry example. */
const personSchema = z.strictObject({
  industry: id.describe('Id of a file in industries/'),
  who: text(40).describe('For example "A baker"'),
  does: text(140)
    .regex(/[.!?]$/, 'End with a full stop, because it is read aloud')
    .describe('One short sentence, for example "Counts eggs in tens to fill the boxes."'),
})

export const courseSchema = z
  .strictObject({
    ...editorSchema,
    id,
    status: z.enum(['draft', 'published']).describe('Learners only see published courses'),
    subject: id,
    title: label,
    summary: markdown,
    gradeBand: gradeBandSchema,
    environment: placeSchema.extend({
      kind: courseKind.describe('Chooses the environment. Book work follows the learner preference'),
    }),
    interests: interestsSchema.optional().describe('Only when it differs from the subject'),
    people: z
      .array(personSchema)
      .min(1)
      .max(3)
      .refine((people) => uniqueValues(people.map(({ who }) => who)), 'The same person is listed twice')
      .optional()
      .describe('People who use this at work, shown on the page of the course'),
    skills: skills.describe('Skills the course teaches'),
    prerequisites: z.array(skillId).optional().describe('Skills the learner should already have'),
    standards: standards.min(1),
    modalities: z.array(modalitySchema).min(1).refine(uniqueValues, 'The same modality is listed twice'),
    minutes: z.number().int().min(1).describe('Total of all lessons, labs and assessments'),
    sources: sources.min(1),
    units: z.array(unitSchema).min(1).refine(uniqueIds, uniqueIdsMessage),
    model: id
      .optional()
      .describe('The study model of the main subject, a file in models/. "none" when no model would help'),
    modelReason: markdown.optional().describe('Why the course has no study model. Only with "none"'),
  })
  .refine((course) => (course.model === NO_MODEL) === (course.modelReason !== undefined), {
    path: ['modelReason'],
    error: 'Give a reason when the model is "none", and only then',
  })

export const lessonSchema = z.strictObject({
  ...editorSchema,
  id,
  title: label,
  summary: markdown,
  skills,
  standards: standards.optional(),
  modalities: z.array(modalitySchema).min(1).refine(uniqueValues, 'The same modality is listed twice'),
  minutes,
  place: placeSchema.optional(),
  steps: z.array(lessonStepSchema).min(1).refine(uniqueIds, uniqueIdsMessage),
})

export const labSchema = z.strictObject({
  ...editorSchema,
  id,
  title: label,
  summary: markdown,
  skills,
  standards: standards.optional(),
  sources: cites,
  minutes,
  difficulty,
  place: placeSchema.optional(),
  ...procedureFields,
  guidance: z
    .array(z.enum(['guided', 'hinted', 'independent']))
    .min(1)
    .refine(uniqueValues, 'The same guidance level is listed twice')
    .describe('Levels the learner can work through, easiest first'),
  rubric: z.strictObject({
    weights: z
      .strictObject({ accuracy: share, order: share, safety: share, time: share })
      .refine(
        (weights) => Math.abs(weights.accuracy + weights.order + weights.safety + weights.time - 1) < 1e-6,
        'The weights must add up to 1',
      ),
    targetMinutes: minutes.describe('Time a careful learner needs. Slower work only loses the time share'),
    passScore: share,
  }),
})

export const assessmentSchema = z.strictObject({
  ...editorSchema,
  id,
  title: label,
  summary: markdown,
  minutes,
  place: placeSchema.optional(),
  passScore: share,
  delivery: z.discriminatedUnion('mode', [
    z.strictObject({ mode: z.literal('fixed') }).describe('Every item, in order'),
    z
      .strictObject({
        mode: z.literal('adaptive'),
        minItems: z.number().int().min(1),
        maxItems: z.number().int().min(1),
        standardError: z
          .number()
          .positive()
          .describe('Stop once ability is known this precisely, in logits'),
      })
      .refine((delivery) => delivery.minItems <= delivery.maxItems, {
        path: ['maxItems'],
        error: 'maxItems is below minItems',
      })
      .describe('Each next item is picked by information gain'),
  ]),
  parts: z
    .array(
      z.strictObject({
        id,
        title: label,
        domains: z
          .array(
            z
              .string()
              .regex(
                /^[a-z0-9-]+(\.[a-z0-9-]+){1,2}$/,
                'Use a subject and a domain, such as "engineering.fluids", or the id of a skill',
              ),
          )
          .min(1)
          .refine(uniqueValues, 'The same domain is listed twice'),
        floor: share.describe('The least share of its points, from 0 to 1'),
      }),
    )
    .min(2)
    .refine(uniqueIds, uniqueIdsMessage)
    .optional()
    .describe(
      'Disciplines or skills with a result of their own. To pass, the learner reaches the floor of each',
    ),
  items: z.array(itemSchema).min(1).refine(uniqueIds, uniqueIdsMessage),
})

export const bankSchema = z
  .strictObject({
    ...editorSchema,
    id,
    title: label,
    subject: id,
    gradeBand: gradeBandSchema,
    sources: sources.optional(),
    items: z.array(itemSchema).min(1).refine(uniqueIds, uniqueIdsMessage),
  })
  .describe('Items used outside a course, such as the placement assessment')

const exhibitSchema = z.strictObject({
  id,
  name: label,
  about: text(600)
    .refine((value) => !html.test(value), htmlMessage)
    .refine((value) => !link.test(value), linkMessage)
    .describe(
      'What a visitor sees, in plain text. It is also the description for a learner who cannot see it',
    ),
  story: markdown,
  form: id.describe('A built-in 3D shape, for example "jar" or "tablet"'),
  image: imageSchema.optional(),
  date: label.optional().describe('As a museum label puts it, for example "About 1750 BCE"'),
  origin: label.optional().describe('Where it comes from'),
  sources: ids.describe('Ids of the sources that back this exhibit'),
})

const wingRoomSchema = z.strictObject({
  id: id.describe('Lessons name it as "bay"'),
  title: label,
  panel: markdown.optional().describe('Text on the wall'),
  timeline: z
    .array(
      z.strictObject({
        year: z
          .number()
          .int()
          .refine((year) => year !== 0, 'There is no year 0. Use -1 for 1 BCE')
          .describe('Negative for BCE'),
        label,
      }),
    )
    .min(1)
    .refine(
      (events) => events.every(({ year }, i) => i === 0 || events[i - 1].year <= year),
      'List the earliest year first',
    )
    .optional(),
  exhibits: z.array(exhibitSchema).min(1).max(8),
})

const meters = (min: number, max: number) => z.number().min(min).max(max)

/** Matches Site in src/env/places/journey.ts, which draws it. */
const siteSchema = z.strictObject({
  land: z.enum(['desert', 'grass', 'forest', 'rock', 'snow']),
  water: z.enum(['river', 'sea', 'lake']).optional(),
  time: z.enum(['day', 'evening']).optional(),
  period: label.optional().describe('When it is, for example "About 2500 BCE"'),
  scenery: z
    .array(
      z.strictObject({
        form: id.describe('A built-in 3D shape, for example "palm"'),
        x: meters(-80, 80),
        z: meters(-8, 80),
        height: meters(0.1, 45).optional(),
      }),
    )
    .max(30)
    .optional()
    .describe('What stands around, without words of its own'),
  points: z
    .array(
      exhibitSchema.omit({ origin: true }).extend({
        x: meters(-80, 80).describe('Meters to the right of the middle'),
        z: meters(-8, 80).describe('Meters away from the learner, who stands at -8'),
        height: meters(0.1, 45).optional().describe('In meters. Each form has a usual height'),
      }),
    )
    .min(1)
    .max(8)
    .describe('What the learner can look at closely'),
})

const locationSchema = exhibitSchema.omit({ form: true, origin: true }).extend({
  id: id.describe('Lessons name it as "bay"'),
  latitude: z.number().min(-90).max(90).describe('Degrees north. South is negative'),
  longitude: z.number().min(-180).max(180).describe('Degrees east. West is negative'),
  site: siteSchema.optional().describe('Set when the learner can go there'),
})

/** Ids of the globe room itself (docs/environments/places.md). */
const GLOBE_IDS = ['globe', 'globe-room', 'world-map']

export const journeySchema = z
  .strictObject({
    ...editorSchema,
    id,
    title: label,
    summary: markdown,
    sources: sources.min(1),
    locations: z
      .array(locationSchema)
      .min(1)
      .refine(
        (locations) =>
          uniqueValues([
            ...GLOBE_IDS,
            ...locations.flatMap(({ id, site }) => [
              id,
              `${id}-site`,
              ...(site?.points.map((point) => point.id) ?? []),
            ]),
          ]),
        'Two locations or points have the same id, or one is taken by the globe (docs/environments/places.md)',
      ),
  })
  .describe('Places on the globe, with the sites a learner can visit')

export const wingSchema = z
  .strictObject({
    ...editorSchema,
    id,
    title: label,
    summary: markdown,
    sources: sources.min(1),
    rooms: z
      .array(wingRoomSchema)
      .min(1)
      .max(6)
      .refine(
        (rooms) => uniqueValues(rooms.flatMap((room) => [room.id, ...room.exhibits.map(({ id }) => id)])),
        'Two rooms or exhibits have the same id',
      ),
  })
  .describe('A wing of the museum, with its rooms and exhibits')

// --- Study models ---

/** The three views that every study model has. A model can add layers that come off, such as skin. */
export const MODEL_VIEWS = ['complete', 'transparent', 'cutaway'] as const

export const plainText = (max: number) =>
  text(max)
    .regex(/^[^\r\n]*$/, 'Must be a single paragraph')
    .refine((value) => !html.test(value), htmlMessage)
    .refine(
      (value) => !link.test(value) && !value.includes('**'),
      'This is plain text, without Markdown or links',
    )

/** What a thing of the room uses already, so a setting or reading cannot have the name. */
const MODEL_PROPERTIES = ['view', 'step', 'running', 'part', 'turn', 'zoom', 'placed']
const property = id.refine(
  (name) => !MODEL_PROPERTIES.includes(name),
  'Every study model has this property already. Choose another id',
)

const modelPartSchema = z
  .strictObject({
    id,
    name: label.max(40).describe('Short, because it stands beside the model'),
    about: plainText(400).describe(
      'What a person would see and what it does. It is all that a learner without the picture gets',
    ),
    layer: z
      .enum(['shell', 'inside', 'outside'])
      .describe(
        '"shell" is made clear or cut open. "inside" is what that shows. "outside" stands beside the shell and looks the same in every view, unless `cut` is true',
      ),
    cut: z
      .boolean()
      .optional()
      .describe('Cut open together with the shell, though it is no part of it, such as oil in a case'),
    group: id.optional().describe('Id of a group'),
    sources: cites,
  })
  .refine((part) => part.layer !== 'shell' || part.cut === undefined, {
    path: ['cut'],
    error: 'The shell is always cut',
  })

const modelStepSchema = z.strictObject({
  id,
  name: label.max(40),
  body: plainText(500).describe('One to three sentences, shown in the page and read aloud'),
  parts: ids.describe('The parts this step is about. The others step back'),
  at: share.describe('Where the process stands, from 0 to 1 through one full cycle'),
  closeUp: id.optional().describe('Id of the part shown large in a corner of the picture'),
  sources: ids.describe('Ids of the sources that back this'),
})

const modelSettingSchema = z
  .strictObject({
    property,
    name: label.max(40).describe('In lowercase, as in "Set the throttle"'),
    min: z.number(),
    max: z.number(),
    step: z.number().positive(),
    value: z.number().describe('At the start'),
    unit: label.max(20).optional(),
  })
  .refine((setting) => setting.min < setting.max, { path: ['max'], error: 'max is not above min' })
  .refine((setting) => setting.value >= setting.min && setting.value <= setting.max, {
    path: ['value'],
    error: 'The value is outside min and max',
  })
  .refine(
    ({ min, max, value, step }) =>
      [max, value].every((at) => Math.abs((at - min) / step - Math.round((at - min) / step)) < 1e-6),
    { path: ['step'], error: 'Whole steps from min have to reach both value and max' },
  )

const uniqueProperties = (list: readonly { property: string }[]) =>
  uniqueValues(list.map(({ property }) => property))

export const modelSchema = z
  .strictObject({
    ...editorSchema,
    id: id.refine((name) => name !== NO_MODEL, '"none" stands for no model'),
    name: label.max(60),
    summary: plainText(400).describe('What it is and how large'),
    kind: z
      .enum(['machine', 'living', 'other'])
      .describe('Decides the color of cut faces. See docs/design/art-direction.md'),
    cut: z
      .strictObject({
        axis: z.enum(['x', 'y', 'z']).describe('x points right, y up and z to the learner'),
        at: z.number().describe('Where the cut is on that axis, in meters from the origin of the model'),
        keeps: z
          .union([z.literal(1), z.literal(-1)])
          .describe('The side that stays: 1 above the cut, -1 below it'),
        removes: label.max(60).describe('What is cut away, in words, such as "the front half"'),
        faces: z
          .literal('own')
          .optional()
          .describe(
            'Set when the shapes bring closed faces of their own at the cut. Then the view adds none in the color of the kind',
          ),
      })
      .describe('The cut of the cutaway view'),
    tilt: z
      .number()
      .min(0)
      .max(1.2)
      .optional()
      .describe('From how far above the learner looks at it at first, in radians. 0.2 unless set'),
    person: z
      .literal(true)
      .optional()
      .describe('It shows a person or a part of one, so a learner can choose the color of the skin'),
    layers: z
      .array(
        z.strictObject({
          id,
          name: label.max(40).describe('What is then seen, such as "muscles"'),
          hides: ids.describe('Ids of the parts that come off, besides those of the layers before it'),
        }),
      )
      .min(1)
      .max(4)
      .refine(uniqueIds, uniqueIdsMessage)
      .refine(
        (layers) => !layers.some((layer) => (MODEL_VIEWS as readonly string[]).includes(layer.id)),
        'A layer cannot have the name of a view that every model has',
      )
      .optional()
      .describe('More views, from the outside in, for a model with more to take off than one shell'),
    groups: z
      .array(z.strictObject({ id, name: label.max(40) }))
      .min(1)
      .max(8)
      .refine(uniqueIds, uniqueIdsMessage)
      .optional()
      .describe('Parts that do one job together, shown as a legend'),
    parts: z.array(modelPartSchema).min(2).max(40).refine(uniqueIds, uniqueIdsMessage),
    steps: z
      .array(modelStepSchema)
      .min(1)
      .max(10)
      .refine(uniqueIds, uniqueIdsMessage)
      .optional()
      .describe('A process, one step at a time. Left out when nothing in it moves or changes'),
    settings: z
      .array(modelSettingSchema)
      .min(1)
      .max(4)
      .refine(uniqueProperties, 'Two settings have the same property')
      .optional(),
    speed: z
      .strictObject({
        setting: id.optional().describe('The setting that changes it'),
        from: z.number().positive().max(2).describe('Cycles a second at the lowest setting'),
        to: z.number().positive().max(2).describe('Cycles a second at the highest setting'),
      })
      .optional()
      .describe('How fast the process runs on the screen. Needed when there are steps'),
    readings: z
      .array(
        z.strictObject({
          property,
          name: label.max(40),
          setting: id.describe('The setting that changes it'),
          from: z.number().describe('At the lowest setting'),
          to: z.number().describe('At the highest setting'),
          unit: label.max(20).optional(),
        }),
      )
      .min(1)
      .max(4)
      .refine(uniqueProperties, 'Two readings have the same property')
      .optional()
      .describe('Numbers that follow a setting in a straight line, such as the engine speed'),
    facts: z
      .array(z.strictObject({ text: plainText(400), sources: ids }))
      .min(1)
      .max(8)
      .optional()
      .describe('Each needs a source'),
    simplifies: z
      .array(plainText(300))
      .min(1)
      .max(12)
      .describe('Where the model differs from the real thing, so nobody learns a simplification as a fact'),
    sources: z
      .array(
        sourceSchema.extend({
          quotes: z
            .array(plainText(300))
            .min(1)
            .max(8)
            .describe('The words of the source that back the model, exactly as they are there'),
        }),
      )
      .min(1)
      .refine(uniqueIds, uniqueIdsMessage)
      .refine(
        (list) => list.every((source) => source.use === 'reference' || source.license !== undefined),
        'Adapted material needs its license',
      ),
  })
  .describe('A thing that a course teaches, shown in its room as a model that can be opened')

const aptitudesSchema = z
  .strictObject(
    Object.fromEntries(DIMENSIONS.map((name) => [name, share.optional()])) as Record<
      Dimension,
      z.ZodOptional<typeof share>
    >,
  )
  .describe('How much each kind of strength matters here. Adds up to 1. See docs/adaptive/skill-graph.md')

const pathwayStageSchema = z.strictObject({
  id,
  title: label,
  summary: markdown,
  skills: skills.describe('Skills from the graph, learned in this stage'),
})

const tasterSchema = z
  .strictObject({
    title: label,
    minutes: z.number().int().min(1).max(10),
    body: markdown.describe('The whole activity in text, so it works without a scene'),
    skills,
    course: id
      .optional()
      .describe('Course that holds a fuller version. Left out of the app until published'),
    activity: activitySchema.optional().describe('The activity in that course'),
  })
  .refine((taster) => (taster.course === undefined) === (taster.activity === undefined), {
    path: ['activity'],
    error: 'Give the course and the activity together, or neither',
  })

const projectSchema = z
  .strictObject({
    title: label.describe('What gets made, for example "Build a box from a plan"'),
    summary: markdown,
    parts: z
      .array(z.strictObject({ course: id, lab: id }))
      .min(2)
      .max(8)
      .refine((parts) => uniqueValues(parts.map(({ course, lab }) => `${course}.${lab}`)), {
        error: 'The same lab is listed twice',
      })
      .describe('Labs in working order, one for each sitting'),
  })
  .describe('A capstone in several labs. Left out of the app until every course in it is published')

const countries = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' })

const nextStepSchema = z
  .strictObject({
    id,
    kind: z.enum([
      'school-course',
      'training',
      'apprenticeship',
      'certification',
      'license',
      'college',
      'job',
    ]),
    title: label,
    body: markdown,
    region: z
      .string()
      .refine(
        // "UK" is a common slip. The code is "GB".
        (code) => /^[A-Z]{2}$/.test(code) && code !== 'UK' && countries.of(code) !== undefined,
        'Use a two-letter country code such as "US" or "GB"',
      )
      .optional()
      .describe('Country it applies to. Left out when it holds anywhere'),
    sources: cites.describe(
      'Ids of the sources that back this. The app links to them. Needed for every fact',
    ),
  })
  .refine((step) => step.region === undefined || step.sources !== undefined, {
    path: ['sources'],
    error: 'A step for one country needs a source',
  })

/** The recommender compares profiles by their shape, so one with no high or low points matches nobody. */
const isFlat = <T extends string>(weights: Partial<Record<T, number>>, names: readonly T[]) =>
  new Set(names.map((name) => weights[name] ?? 0)).size === 1
const flatMessage = 'Give some a higher weight than others'

export const pathwaySchema = z
  .strictObject({
    ...editorSchema,
    id,
    title: label,
    summary: markdown,
    family: z.enum(['trade', 'technical', 'advanced']),
    aptitudes: aptitudesSchema
      .refine(
        (weights) => Math.abs(Object.values(weights).reduce((sum, weight) => sum + weight, 0) - 1) < 1e-6,
        'The weights must add up to 1',
      )
      .refine((weights) => !isFlat(weights, DIMENSIONS), flatMessage),
    interests: interestsSchema.refine((weights) => !isFlat(weights, INTERESTS), flatMessage),
    stages: z
      .array(pathwayStageSchema)
      .min(1)
      .refine(uniqueIds, uniqueIdsMessage)
      .refine(
        (stages) => uniqueValues(stages.flatMap((stage) => stage.skills)),
        'A skill is listed in two stages',
      )
      .describe('In learning order'),
    taster: tasterSchema,
    project: projectSchema.optional(),
    careers: z
      .array(
        z.strictObject({
          code: z.string().regex(/^\d{2}-\d{4}\.\d{2}$/, 'Use an O*NET-SOC code such as "51-4121.00"'),
          title: label,
        }),
      )
      .min(1)
      .refine((careers) => uniqueValues(careers.map(({ code }) => code)), 'A career is listed twice'),
    nextSteps: z
      .array(nextStepSchema)
      .min(1)
      .refine(uniqueIds, uniqueIdsMessage)
      .refine(
        (steps) => steps.some(({ region }) => region === undefined),
        'Add a step without a region, so learners in any country have somewhere to start',
      ),
    sources: sources.min(1),
  })
  .describe('A route toward a trade, a technical field or advanced study')

const routeSchema = z.strictObject({
  pathway: id.describe('Pathway of this family that goes on from here'),
  labs: z
    .array(z.strictObject({ course: id, lab: id }))
    .min(1)
    .max(8)
    .refine((labs) => uniqueValues(labs.map(({ course, lab }) => `${course}.${lab}`)), {
      error: 'The same lab is listed twice',
    })
    .describe('Easiest first. The app picks the one that is nearest to the level of the learner'),
})

export const labPathSchema = z
  .strictObject({
    ...editorSchema,
    id,
    title: label.describe('The theme, for example "Light and power"'),
    summary: plainText(200),
    routes: z.strictObject({ trade: routeSchema, technical: routeSchema, advanced: routeSchema }),
  })
  .describe('One theme with a lab from a trade, one from technical work and one from advanced study')

const skillSchema = z.strictObject({
  id: skillId.regex(/^[^.]+\.[^.]+\.[^.]+$/, 'Use three parts: subject, domain and skill'),
  name: label.describe('What the learner can do, for example "Compare fractions"'),
  grade: z
    .number()
    .int()
    .min(0)
    .max(16)
    .describe(
      'The school year it is usually learned, from kindergarten (0) to 12. 13 to 16 are the years after school, in college or in training for a career',
    ),
  challenge: z
    .enum(['easier', 'on-grade', 'harder'])
    .optional()
    .describe('Difficulty within its grade. "on-grade" unless set'),
  prerequisites: z.array(skillId).refine(uniqueValues, 'The same skill is listed twice'),
  standards,
  aptitudes: aptitudesSchema,
  baseline: z.boolean().describe('Part of the fundamentals every learner is guaranteed'),
})

export const skillsSchema = z
  .strictObject({ ...editorSchema, id, skills: z.array(skillSchema).min(1) })
  .describe('The skills of one subject')

/** The kinds of content file, by the name used for their JSON Schema. */
export const fileSchemas = {
  subject: subjectSchema,
  skills: skillsSchema,
  course: courseSchema,
  lesson: lessonSchema,
  lab: labSchema,
  assessment: assessmentSchema,
  bank: bankSchema,
  wing: wingSchema,
  journey: journeySchema,
  pathway: pathwaySchema,
  'lab-path': labPathSchema,
  model: modelSchema,
}

export type GradeBand = z.infer<typeof gradeBandSchema>
/** The bands a learner can be in. Work after grade 12 is reached by what a learner can do, not by a setting. */
export type LearnerBand = Exclude<GradeBand, 'college-career'>
export type Modality = z.infer<typeof modalitySchema>
export type Standard = z.infer<typeof standardSchema>
export type Source = z.infer<typeof sourceSchema>
export type ContentImage = z.infer<typeof imageSchema>
export type LabAction = z.infer<typeof actionSchema>
export type Hazard = z.infer<typeof hazardSchema>
export type ProcedureStep = z.infer<typeof procedureStepSchema>
export type Item = z.infer<typeof itemSchema>
export type LessonStep = z.infer<typeof lessonStepSchema>
export type Subject = z.infer<typeof subjectSchema>
export type SkillFile = z.infer<typeof skillsSchema>
export type Unit = z.infer<typeof unitSchema>
export type Course = z.infer<typeof courseSchema>
export type Lesson = z.infer<typeof lessonSchema>
export type Lab = z.infer<typeof labSchema>
export type Assessment = z.infer<typeof assessmentSchema>
export type ItemBank = z.infer<typeof bankSchema>
export type LabPath = z.infer<typeof labPathSchema>
export type Pathway = z.infer<typeof pathwaySchema>
export type Journey = z.infer<typeof journeySchema>
export type Wing = z.infer<typeof wingSchema>
export type WingRoom = z.infer<typeof wingRoomSchema>
export type Exhibit = z.infer<typeof exhibitSchema>
export type StudyModel = z.infer<typeof modelSchema>
export type ModelPart = z.infer<typeof modelPartSchema>
export type ModelStep = z.infer<typeof modelStepSchema>
export type ModelSetting = z.infer<typeof modelSettingSchema>
