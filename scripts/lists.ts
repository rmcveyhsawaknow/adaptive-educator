// Lists that many pull requests add to: hosts that a page may link to, and the licenses of models. A new entry is a
// file of its own, so that two pull requests never change the same lines (#1244). The two older files are still read.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ManifestEntry } from './check-assets.ts'

const root = join(import.meta.dirname, '..')
/** The entries of a file. The error names the file, because there are many. */
function readJson(file: string): object {
  try {
    const value: unknown = JSON.parse(readFileSync(file, 'utf8'))
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`, { cause: error })
  }
  throw new Error(`${file}: it has to hold { … }`)
}
const filesIn = (folder: string): string[] =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: 'utf8' })
        .map((name) => name.replaceAll('\\', '/'))
        .filter((name) => name.endsWith('.json'))
        .sort()
    : []

export interface Hosts {
  links: Record<string, string>
  identifiers: Record<string, string>
}

/** scripts/outbound-hosts.json, and the links in scripts/outbound-hosts/. Two courses may name the same host. */
export function readHosts(scripts = join(root, 'scripts')): Hosts {
  const { links, identifiers } = readJson(join(scripts, 'outbound-hosts.json')) as Hosts
  const folder = join(scripts, 'outbound-hosts')
  const all = { ...links }
  for (const name of filesIn(folder))
    for (const [host, reason] of Object.entries(readJson(join(folder, name)))) {
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) || typeof reason !== 'string' || !reason.trim())
        throw new Error(`scripts/outbound-hosts/${name}: "${host}" needs to be a host name with a reason`)
      all[host] ??= reason
    }
  return { links: all, identifiers }
}

/** art/manifest.json, and one file for each newer model: art/manifest/study/<id>.json holds the entry "study/<id>". */
export function readManifest(art = join(root, 'art')): Record<string, ManifestEntry> {
  const { models } = readJson(join(art, 'manifest.json')) as { models: Record<string, ManifestEntry> }
  const all = { ...models }
  for (const name of filesIn(join(art, 'manifest'))) {
    const model = name.slice(0, -'.json'.length)
    if (all[model])
      throw new Error(`${model} is in art/manifest.json and in art/manifest/${name}. Keep one`)
    all[model] = readJson(join(art, 'manifest', name)) as ManifestEntry
  }
  return all
}
