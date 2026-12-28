import type { GradeBand } from '../../schema/content.ts'

export const GRADE_BANDS: Record<GradeBand, string> = {
  'k-2': 'Grades K-2',
  '3-5': 'Grades 3-5',
  '6-8': 'Grades 6-8',
  '9-12': 'Grades 9-12',
  adult: 'Adults',
  'college-career': 'College and career',
}
