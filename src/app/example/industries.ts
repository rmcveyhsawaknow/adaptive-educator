import type { Content } from '../content.ts'

/** Titles of the industries. Empty when the file cannot be read, such as offline, because they only add detail. */
export async function industryNames(content: Content): Promise<Map<string, string>> {
  try {
    const { industries } = await content.fields()
    return new Map(industries.map(({ id, title }) => [id, title]))
  } catch (error) {
    console.warn('The industries did not load, so their names are left out.', error)
    return new Map()
  }
}
