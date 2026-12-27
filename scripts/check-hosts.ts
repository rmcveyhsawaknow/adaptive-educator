// Fails when the production build names a network host that is not in outbound-hosts.json, or when
// a page is missing the content security policy that stops the browser from contacting other hosts.
// Rules: docs/privacy.md. Run it after a build with `npm run check:hosts`.
import { readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import allowed from './outbound-hosts.json' with { type: 'json' }

const BINARY = new Set(
  '.png .jpg .jpeg .webp .avif .gif .ico .ktx2 .hdr .woff .woff2 .mp3 .ogg .wav .mp4 .webm .wasm'.split(
    ' ',
  ),
)
const POLICY_SOURCES = new Set([
  "'self'",
  "'none'",
  "'unsafe-inline'",
  "'wasm-unsafe-eval'",
  'data:',
  'blob:',
])

// Slashes may be escaped inside JSON and JavaScript strings. The second form is a protocol-relative URL.
const ABSOLUTE = /\b(?:https?|wss?):\\?\/\\?\/[^\s"'`<>()\\]+/gi
const PROTOCOL_RELATIVE = /(?<=["'`(=]\s*)\\?\/\\?\/(?:[a-z0-9-]+\.)+[a-z]{2,}(?=[/:?#"'`)\\\s])/gi

/** Every host named in the text. A host computed at run time is returned as written, so it never matches the list. */
export function findHosts(text: string): string[] {
  const urls = [...(text.match(ABSOLUTE) ?? []), ...(text.match(PROTOCOL_RELATIVE) ?? [])]
  const hosts = urls.map((found) => {
    const url = found.replaceAll('\\', '')
    try {
      return new URL(url, 'https://relative.invalid').hostname
    } catch {
      return url
    }
  })
  return [...new Set(hosts)]
}

/** Problems with the content security policy of one HTML page. */
export function checkPolicy(html: string): string[] {
  const policy = html
    .match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1]
    .replaceAll('&#39;', "'")
  if (!policy) return ['has no content security policy']
  const directives = policy.split(';').map((part) => part.trim().split(/\s+/))
  const problems = directives.flatMap(([name, ...sources]) =>
    sources
      .filter((source) => !POLICY_SOURCES.has(source))
      .map((source) => `lets ${name} use ${source}, which is not a local source`),
  )
  if (!directives.some(([name]) => name === 'default-src')) problems.push('has no default-src')
  return problems
}

/** Problems in one built file. */
export function checkFile(name: string, text: string, hosts: ReadonlySet<string>): string[] {
  const problems = findHosts(text)
    .filter((host) => !hosts.has(host))
    .map((host) => `names the host ${host}, which is not in scripts/outbound-hosts.json`)
  // Peer connections are not covered by the content security policy.
  if (/\bRTCPeerConnection\b/.test(text)) problems.push('uses RTCPeerConnection')
  if (extname(name) === '.html') problems.push(...checkPolicy(text))
  return problems.map((problem) => `${name} ${problem}`)
}

if (import.meta.main) {
  const dist = join(import.meta.dirname, '../dist')
  const hosts = new Set([...Object.keys(allowed.links), ...Object.keys(allowed.identifiers)])
  const files = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !BINARY.has(extname(entry.name).toLowerCase()))
    .map((entry) => join(entry.parentPath, entry.name))
  const problems = files.flatMap((file) =>
    checkFile(relative(dist, file), readFileSync(file, 'utf8'), hosts),
  )
  if (!files.some((file) => file.endsWith('.html'))) problems.push('dist has no HTML page')
  if (problems.length > 0) {
    console.error(`${problems.join('\n')}\n\nSee "Adding a host" in docs/privacy.md.`)
    process.exit(1)
  }
  console.log(`Checked ${files.length} files. No new outbound hosts.`)
}
