import assessment from '../../content/courses/sample-fractions/assessments/unit-check.json'
import { partsResult, partsResultInWords } from '../../src/app/assessment/parts-view'
import {
  AssessmentSession,
  type AssessmentResult,
  type SessionState,
} from '../../src/app/assessment/session'
import { createAssessmentView } from '../../src/app/assessment/view'
import { EventLog } from '../../src/app/storage/event-log'
import { openStore } from '../../src/app/storage/store'
import type { Assessment } from '../../src/schema/content'

// The sample assessment, wired to real storage the way a page of the app does it.
const store = await openStore({ name: 'assessment-test' })
const profile =
  (await store.activeProfile()) ??
  (await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '3-5' }))
const log = new EventLog(store)
const params = new URLSearchParams(location.search)
const only = params.get('only')
const prompt = params.get('prompt')
const byPart = params.has('parts')
const saved = sessionStorage.getItem('state')

const session = new AssessmentSession({
  assessment: {
    ...(assessment as Assessment),
    items: (assessment as Assessment).items
      .filter((item) => !only || item.type === only)
      .map((item) => (prompt ? { ...item, prompt } : item))
      // Made-up disciplines: the first question is about one, the rest about the other.
      .map((item, i) => (byPart ? { ...item, skills: [i ? 'math.fluids.pipe' : 'math.civil.dam'] } : item)),
    ...(byPart && {
      passScore: 0,
      parts: [
        { id: 'civil', title: 'Civil', domains: ['math.civil'], floor: 0.6 },
        { id: 'fluids', title: 'Fluids', domains: ['math.fluids'], floor: 0.6 },
      ],
    }),
  },
  course: 'sample-fractions',
  seed: 1,
  state: saved ? (JSON.parse(saved) as SessionState) : undefined,
  record: (...events) => void log.record(profile.id, ...events),
})
const view = createAssessmentView({
  session,
  media: (src) => `/content/courses/sample-fractions/${src}`,
  onProgress: () => sessionStorage.setItem('state', JSON.stringify(session.snapshot())),
  ...(byPart && {
    renderResult: (result: AssessmentResult) =>
      params.has('young')
        ? partsResultInWords(result, result.parts!, 0.7)
        : partsResult(result, result.parts!, (id) =>
            id === 'math.fluids.pipe' ? 'Size a pipe' : undefined,
          ),
  }),
  onExit: () => (document.body.dataset.done = 'true'),
})
document.querySelector('#app')!.append(view.element)
view.focus()
Object.assign(window, { events: () => store.events(profile.id) })
