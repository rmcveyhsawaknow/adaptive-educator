import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { publishPreview, totalSize } from '../scripts/publish-preview'

let folder: string
let remote: string
let build: string
const git = (cwd: string, ...options: string[]) =>
  execFileSync('git', options, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim()
const write = (path: string, text: string) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}
const files = () => git(remote, 'ls-tree', '-r', '--name-only', 'gh-pages').split('\n')
const read = (file: string) => git(remote, 'show', `gh-pages:${file}`)

/** As pages.yml does it: a new branch with only the files of the release. */
function release(text: string) {
  const site = mkdtempSync(join(folder, 'site-'))
  write(join(site, 'index.html'), text)
  write(join(site, 'content/a.json'), text)
  write(join(site, '.nojekyll'), '')
  git(site, 'init', '--quiet', '--initial-branch', 'gh-pages')
  git(site, 'add', '--all')
  git(site, '-c', 'user.name=t', '-c', 'user.email=t@localhost', 'commit', '--quiet', '-m', text)
  git(site, 'push', '--quiet', '--force', remote, 'gh-pages')
}

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'publish-preview-'))
  remote = join(folder, 'remote.git')
  build = join(folder, 'build')
  git(folder, 'init', '--quiet', '--bare', remote)
  release('live 1')
  write(join(build, 'index.html'), 'next 1')
  write(join(build, 'content/old.json'), 'next 1')
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

describe('the preview beside the live site', () => {
  it('adds the build and leaves the live files alone', () => {
    publishPreview(remote, build, 'Preview')
    expect(files()).toEqual([
      '.nojekyll',
      'content/a.json',
      'index.html',
      'preview/content/old.json',
      'preview/index.html',
    ])
    expect(read('index.html')).toBe('live 1')
    expect(read('preview/index.html')).toBe('next 1')
  })

  it('replaces the preview before it, with the files that are gone', () => {
    publishPreview(remote, build, 'Preview')
    rmSync(join(build, 'content'), { recursive: true })
    write(join(build, 'index.html'), 'next 2')
    publishPreview(remote, build, 'Preview')
    expect(files()).toEqual(['.nojekyll', 'content/a.json', 'index.html', 'preview/index.html'])
    expect(read('preview/index.html')).toBe('next 2')
  })

  it('goes with the next release', () => {
    publishPreview(remote, build, 'Preview')
    release('live 2')
    expect(files()).toEqual(['.nojekyll', 'content/a.json', 'index.html'])
  })

  it('changes nothing when both would be too large, or without a build', () => {
    const before = git(remote, 'rev-parse', 'gh-pages')
    expect(() => publishPreview(remote, build, 'Preview', 10)).toThrow('GitHub Pages')
    expect(() => publishPreview(remote, folder, 'Preview')).toThrow('no build')
    expect(git(remote, 'rev-parse', 'gh-pages')).toBe(before)
  })

  it('adds up sizes', () =>
    expect(totalSize('100644 blob abc      12\ta b.txt\n100644 blob def 3\tc\n')).toBe(15))
})
