// Names that both the content check and the app use. No Zod here, so the app does not download it.

/** Groups of tiles on the page about fields, in the order they are shown, with their titles. */
export const FIELD_GROUPS = {
  science: 'Science',
  health: 'Health and care',
  build: 'Build and power',
  computing: 'Computers and data',
  land: 'Food, land and sea',
  people: 'People and money',
  arts: 'Arts and ideas',
} as const
export type FieldGroup = keyof typeof FIELD_GROUPS

/** How far a job is from the bench to the open question. About half of technical work needs no bachelor's degree. */
export const JOB_LEVELS = ['technician', 'professional', 'researcher'] as const
export type JobLevel = (typeof JOB_LEVELS)[number]
