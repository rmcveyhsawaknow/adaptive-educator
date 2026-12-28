import { el } from '../../ui'
import { industriesOf } from '../example/industries.ts'
import { createExampleView } from '../example/view.ts'
import { Narrator } from '../narrator.ts'
import { hrefTo, type ExampleRoute } from '../router.ts'
import type { ShowScreen } from '../screen.ts'
import { findSpeaker } from '../speech.ts'

/** Plays a question from an industry, and leads on to the course that teaches its method. */
export const example: ShowScreen<ExampleRoute> = async (context, { course: courseId, id }) => {
  const { content, learner, record } = context
  const [course, example, industries, speaker] = await Promise.all([
    content.course(courseId),
    content.example(courseId, id),
    industriesOf(content),
    findSpeaker(),
  ])
  const back = { name: 'course', course: courseId } as const
  const band = learner?.preferences.look ?? learner?.profile.ageBand
  const view = createExampleView({
    example,
    sources: course.sources,
    narrator: new Narrator(speaker),
    narrate: learner?.preferences.narration ?? band === 'k-2',
    onTry: () => record({ verb: 'tried', course: courseId, example: id, industry: example.industry }),
  })
  const industry = industries.get(example.industry)?.title
  return {
    title: example.title,
    content: [
      el('small', {}, `${industry ? `${industry}. ` : ''}An example that takes about a minute.`),
      ...view.content,
      el(
        'p',
        {},
        'You can learn this way of working in the course ',
        el('a', { href: hrefTo(back) }, course.title),
        '.',
      ),
    ],
    tab: 'courses',
    back,
    enter: view.enter,
    destroy: view.destroy,
  }
}
