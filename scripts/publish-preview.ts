// Puts a build of the next release in the folder preview/ of the gh-pages branch, beside the live site:
// node scripts/publish-preview.ts <remote> <build folder> <message>. Used by .github/workflows/preview.yml.
// Everything outside preview/ stays exactly as the last release left it. docs/release.md says how it is used.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const FOLDER = 'preview'
/** GitHub Pages allows a site of 1 GB. More would also stop the next release, so this leaves some room. */
const MOST_BYTES = 950_000_000
const TRIES = 3

/** The size of every file in the output of git ls-tree -r -l. */
export const totalSize = (list: string) =>
  list
    .split('\n')
    .filter(Boolean)
    .reduce((sum, line) => sum + Number(line.split(/\s+/)[3]), 0)

export function publishPreview(remote: string, build: string, message: string, most = MOST_BYTES): void {
  if (!existsSync(join(build, 'index.html'))) throw new Error(`There is no build in ${build}.`)
  const folder = mkdtempSync(join(tmpdir(), 'preview-'))
  const git = (...options: string[]) =>
    execFileSync('git', options, {
      cwd: folder,
      encoding: 'utf8',
      maxBuffer: 1e8,
      env: { ...process.env, GIT_DIR: join(folder, '.git'), GIT_WORK_TREE: resolve(build) },
    }).trim()
  try {
    git('init', '--quiet')
    git('config', 'user.name', 'github-actions[bot]')
    git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com')
    git('-C', resolve(build), 'add', '--all', '--force', '.')
    const preview = git('write-tree')
    for (let attempt = 1; ; attempt++) {
      git('fetch', '--quiet', '--depth', '1', remote, 'gh-pages')
      const live = git('rev-parse', 'FETCH_HEAD')
      git('read-tree', live)
      git('rm', '-r', '--quiet', '--cached', '--force', '--ignore-unmatch', FOLDER)
      git('read-tree', `--prefix=${FOLDER}/`, preview)
      const tree = git('write-tree')
      const size = totalSize(git('ls-tree', '-r', '-l', tree))
      if (size > most)
        throw new Error(
          `The live site and the preview are ${Math.round(size / 1e6)} MB together, more than the ${Math.round(most / 1e6)} MB that are safe on GitHub Pages.`,
        )
      const commit = git('commit-tree', tree, '-p', live, '-m', message)
      try {
        // Without --force, so a release that was published in the meantime is never undone.
        git('push', '--quiet', remote, `${commit}:refs/heads/gh-pages`)
        return
      } catch (error) {
        if (attempt === TRIES) throw error
      }
    }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  const [remote, build, message] = process.argv.slice(2)
  if (!message) throw new Error('Usage: node scripts/publish-preview.ts <remote> <build folder> <message>')
  publishPreview(remote, build, message)
}
