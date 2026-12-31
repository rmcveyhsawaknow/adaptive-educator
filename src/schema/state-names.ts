// Names the app needs while it runs. The format of the state files is in states.ts, which brings Zod with it.

/** The 50 states and Washington, D.C., by postal code in lowercase. */
export const STATES = {
  al: 'Alabama',
  ak: 'Alaska',
  az: 'Arizona',
  ar: 'Arkansas',
  ca: 'California',
  co: 'Colorado',
  ct: 'Connecticut',
  de: 'Delaware',
  dc: 'District of Columbia',
  fl: 'Florida',
  ga: 'Georgia',
  hi: 'Hawaii',
  id: 'Idaho',
  il: 'Illinois',
  in: 'Indiana',
  ia: 'Iowa',
  ks: 'Kansas',
  ky: 'Kentucky',
  la: 'Louisiana',
  me: 'Maine',
  md: 'Maryland',
  ma: 'Massachusetts',
  mi: 'Michigan',
  mn: 'Minnesota',
  ms: 'Mississippi',
  mo: 'Missouri',
  mt: 'Montana',
  ne: 'Nebraska',
  nv: 'Nevada',
  nh: 'New Hampshire',
  nj: 'New Jersey',
  nm: 'New Mexico',
  ny: 'New York',
  nc: 'North Carolina',
  nd: 'North Dakota',
  oh: 'Ohio',
  ok: 'Oklahoma',
  or: 'Oregon',
  pa: 'Pennsylvania',
  ri: 'Rhode Island',
  sc: 'South Carolina',
  sd: 'South Dakota',
  tn: 'Tennessee',
  tx: 'Texas',
  ut: 'Utah',
  vt: 'Vermont',
  va: 'Virginia',
  wa: 'Washington',
  wv: 'West Virginia',
  wi: 'Wisconsin',
  wy: 'Wyoming',
} as const
export type StateCode = keyof typeof STATES

/** Our subjects, as far as states write standards for them. Geography is part of social studies there. */
export const STATE_SUBJECTS = [
  'math',
  'ela',
  'science',
  'social-studies',
  'arts',
  'computing',
  'personal-finance',
  'practical',
] as const
export type StateSubject = (typeof STATE_SUBJECTS)[number]

/** What a diploma can ask for: our subjects and the areas we have no courses in. */
export const DIPLOMA_AREAS = [
  ...STATE_SUBJECTS,
  'health-pe',
  'languages',
  'electives',
  'other',
] as const
export type DiplomaArea = (typeof DIPLOMA_AREAS)[number]
