import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { checkMerged, mergeSafely, readArguments, refusal, type Check, type Pull } from '../scripts/merge'
import { REPOSITORY } from '../scripts/wiki-status'

const pull: Pull = {
  state: 'open',
  draft: false,
  base: { ref: 'develop' },
  head: { sha: 'abc', repo: { full_name: REPOSITORY } },
}
const passed: Check[] = ['Check, test and build', 'Browser tests, part 1 of 4', 'Browser tests'].map(
  (name, id) => ({ id, name, conclusion: 'success' }),
)
const but = (name: string, conclusion: string | null) =>
  passed.map((check) => (check.name === name ? { ...check, conclusion } : check))

describe('which pull requests may merge', () => {
  it('lets a green one through', () => expect(refusal(pull, passed)).toBeUndefined())

  it('refuses one that is closed, a draft, for main or from elsewhere', () => {
    expect(refusal({ ...pull, state: 'closed' }, passed)).toMatch('not open')
    expect(refusal({ ...pull, draft: true }, passed)).toMatch('draft')
    expect(refusal({ ...pull, base: { ref: 'main' } }, passed)).toMatch('main')
    const fork = { sha: 'abc', repo: { full_name: 'someone/adaptive-educator' } }
    expect(refusal({ ...pull, head: fork }, passed)).toMatch('another repository')
    expect(refusal({ ...pull, head: { sha: 'abc', repo: null } }, passed)).toMatch('another')
  })

  it('refuses one with a check that failed, runs, was skipped though required, or is missing', () => {
    expect(refusal(pull, but('Browser tests, part 1 of 4', 'failure'))).toMatch('part 1 of 4')
    expect(refusal(pull, but('Browser tests', null))).toMatch('Browser tests')
    expect(refusal(pull, but('Check, test and build', 'skipped'))).toMatch('Check, test and build')
    expect(refusal(pull, passed.slice(0, 1))).toMatch('have not run yet: Browser tests')
  })
})

describe('older runs of a check', () => {
  const old = (conclusion: string) => ({ id: -1, name: 'Browser tests', conclusion })
  it('do not count, whatever their result', () => {
    expect(refusal(pull, [...passed, old('cancelled')])).toBeUndefined()
    expect(refusal(pull, [old('success'), ...but('Browser tests', 'failure')])).toMatch('Browser')
  })
})

describe('the arguments', () => {
  it('know a try, also when npm took the word away', () => {
    expect(readArguments(['12'], {})).toEqual({ number: '12', only: false })
    expect(readArguments(['12', '--try'], {})).toEqual({ number: '12', only: true })
    expect(readArguments(['12'], { npm_config_try: 'true' })).toEqual({ number: '12', only: true })
  })
  it('refuse anything else', () => {
    for (const args of [[], ['x'], ['12', '--dry-run'], ['12', '13']])
      expect(() => readArguments(args, {})).toThrow('Give the number')
  })
})

describe('the order of a merge', () => {
  /** Plays a merge. `develop` gives what develop is at each look, `base` what GitHub merged onto. */
  function play(develop: string[], base: string, broken?: string, refused = 0) {
    const log: string[] = []
    const go = () =>
      mergeSafely({
        develop: () => develop.shift() ?? 'last',
        attempt: async (commit) => {
          log.push(`try ${commit}`)
          if (commit === broken) throw new Error('duplicate')
        },
        merge: () => {
          log.push('merge')
          return refused-- > 0 ? undefined : { commit: 'new', base }
        },
        recheck: async (commit) => void log.push(`recheck ${commit}`),
        say: () => {},
      })
    return { log, go }
  }

  it('merges what it has tried', async () => {
    const { log, go } = play(['a', 'a'], 'a')
    await go()
    expect(log).toEqual(['try a', 'merge'])
  })
  it('starts again when develop moved', async () => {
    const { log, go } = play(['a', 'b', 'b', 'b'], 'b')
    await go()
    expect(log).toEqual(['try a', 'try b', 'merge'])
  })
  it('does not merge what breaks', async () => {
    const { log, go } = play(['a', 'b', 'b', 'b'], 'b', 'b')
    await expect(go()).rejects.toThrow('duplicate')
    expect(log).toEqual(['try a', 'try b'])
  })
  it('checks develop again when another merge slipped in between', async () => {
    const { log, go } = play(['a', 'a'], 'b')
    await go()
    expect(log).toEqual(['try a', 'merge', 'recheck new'])
  })
  it('looks at develop anew when GitHub says to try again', async () => {
    const { log, go } = play(['a', 'a', 'b', 'b'], 'b', undefined, 1)
    await go()
    expect(log).toEqual(['try a', 'merge', 'try b', 'merge'])
  })
  it('gives up when develop never rests', async () => {
    const { log, go } = play(
      Array.from({ length: 40 }, (_, at) => String(at)),
      '',
    )
    await expect(go()).rejects.toThrow('Nothing was merged')
    expect(log).not.toContain('merge')
  })
})

describe('two branches together', () => {
  let root = ''
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@localhost', ...args], {
      cwd: root,
      encoding: 'utf8',
      stdio: 'pipe',
    }).trim()
  /** Each branch adds a file with skill ids, so git sees no conflict. */
  const branch = (name: string, file: string, text: string) => {
    git('checkout', '--quiet', '-b', name, 'develop')
    writeFileSync(join(root, 'skills', file), text)
    git('add', '.')
    git('commit', '--quiet', '-m', name)
    return git('rev-parse', 'HEAD')
  }
  const check = [
    [
      'node',
      '-e',
      `const fs=require('fs');const ids=fs.readdirSync('skills').map(f=>fs.readFileSync('skills/'+f,'utf8'));
       if(new Set(ids).size<ids.length){console.log('defined twice: '+ids);process.exit(1)}`,
    ],
  ]

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'merge-test-'))
    mkdirSync(join(root, 'skills'))
    git('init', '--quiet', '-b', 'develop')
    writeFileSync(join(root, 'skills', 'first'), 'first')
    git('add', '.')
    git('commit', '--quiet', '-m', 'first')
  })
  afterEach(() => rmSync(root, { recursive: true }))

  it('finds that each is fine alone and both together are not', async () => {
    const one = branch('one', 'one', 'same')
    const two = branch('two', 'two', 'same')
    await expect(checkMerged(root, 'develop', one, check)).resolves.toBeUndefined()
    await expect(checkMerged(root, 'develop', two, check)).resolves.toBeUndefined()
    await expect(checkMerged(root, one, two, check)).rejects.toThrow('defined twice: first,same,same')
  })

  it('names everything that fails', async () => {
    const one = branch('one', 'one', 'one')
    const fail = (word: string) => ['node', '-e', `console.log('${word}');process.exit(1)`]
    const both = checkMerged(root, 'develop', one, [fail('red'), ...check, fail('blue')])
    await expect(both).rejects.toThrow(/red[^]*blue/)
  })

  it('names a conflict, and leaves the branches and folders as they were', async () => {
    const one = branch('one', 'new', 'one')
    const two = branch('two', 'new', 'two')
    await expect(checkMerged(root, one, two, check)).rejects.toThrow('conflict')
    expect(git('rev-parse', 'one')).toBe(one)
    expect(git('worktree', 'list').split('\n')).toHaveLength(1)
    expect(existsSync(join(root, 'skills', 'new'))).toBe(true)
    expect(readdirSync(root).sort()).toEqual(['.git', 'skills'])
  })
})
