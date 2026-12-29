import type { Industry } from '../../schema/fields.ts'
import type { Content } from '../content.ts'

/** Industries by id. Empty when the file cannot be read, such as offline, because they only add detail. */
export async function industriesOf(
  content: Content,
): Promise<ReadonlyMap<string, Pick<Industry, 'title' | 'icon'>>> {
  try {
    const { industries } = await content.fields()
    return new Map(industries.map((industry) => [industry.id, industry]))
  } catch (error) {
    console.warn('The industries did not load, so their names are left out.', error)
    return new Map()
  }
}
