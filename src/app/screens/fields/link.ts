import { el } from '../../../ui'
import { hrefTo, type Route } from '../../router.ts'
import type { AppContext } from '../../screen.ts'

/** The way in to fields and industries. Nothing until a course or path belongs to one. The index says so, so Paths never waits for the list. */
export async function fieldsLink(
  { content }: AppContext,
  label = 'Fields and industries',
  route: Route = { name: 'fields' },
): Promise<HTMLElement | false> {
  const { courses, pathways } = await content.index()
  return (
    [...courses, ...pathways].some(({ fields }) => fields) &&
    el('a', { class: 'button plain', href: hrefTo(route) }, label)
  )
}
