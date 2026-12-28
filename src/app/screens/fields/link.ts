import { el } from '../../../ui'
import { hrefTo, type Route } from '../../router.ts'
import type { AppContext } from '../../screen.ts'

/** The way in to fields and industries. Nothing until there is a field to open, or when the list did not load. */
export async function fieldsLink(
  { content }: AppContext,
  label = 'Fields and industries',
  route: Route = { name: 'fields' },
): Promise<HTMLElement | false> {
  const list = await content.fields().catch(() => undefined)
  return !!list?.fields.length && el('a', { class: 'button plain', href: hrefTo(route) }, label)
}
