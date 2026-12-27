import assessment from '../../content/courses/sample-fractions/assessments/unit-check.json'
import { AssessmentSession, type SessionState } from '../../src/app/assessment/session'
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
const saved = sessionStorage.getItem('state')

const session = new AssessmentSession({
  assessment: {
    ...(assessment as Assessment),
    items: (assessment as Assessment).items.filter((item) => !only || item.type === only),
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
  onExit: () => (document.body.dataset.done = 'true'),
})
document.querySelector('#app')!.append(view.element)
view.focus()
Object.assign(window, { events: () => store.events(profile.id) })
