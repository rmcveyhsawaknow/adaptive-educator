// Merges a pull request into develop: npm run merge -- <number>. Two pull requests can each be green and still break
// develop together, so this tries the branch with the newest develop first. Add --try to do everything but the merge.
// It needs git and a signed-in gh. CONTRIBUTING.md says when to use it.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { REPOSITORY } from './wiki-status.ts'

/** Both must have passed. "Browser tests" stands for all its parts. */
const REQUIRED = ['Check, test and build', 'Browser tests']
/** Quick checks for what two branches can break together. The full run follows on develop. */
const QUICK = [
  ['npm', 'run', 'check'],
  ['npm', 'run', 'content:check'],
  ['npm', 'run', 'content:lint'],
  [
    ...['npx', 'vitest', 'run'],
    ...['skills', 'fields', 'fields-fit', 'pathways', 'examples', 'standards', 'card-names'].map(
      (name) => `tests/content/${name}.test.ts`,
    ),
    'tests/lists.test.ts',
  ],
]
const TRIES = 10

export interface Pull {
  state: string
  draft: boolean
  base: { ref: string }
  head: { sha: string; repo: { full_name: string } | null }
}
export interface Check {
  name: string
  conclusion: string | null
}

/** Why this pull request must not merge, or nothing. */
export function refusal(pull: Pull, checks: readonly Check[]): string | undefined {
  if (pull.state !== 'open') return 'It is not open.'
  if (pull.draft) return 'It is a draft.'
  if (pull.base.ref !== 'develop') return `It goes into ${pull.base.ref}. This command is for develop only.`
  // The checks below run the code of the branch on this machine.
  if (pull.head.repo?.full_name !== REPOSITORY)
    return 'It comes from another repository. A person has to read it first.'
  const missing = REQUIRED.filter((name) => !checks.some((check) => check.name === name))
  if (missing.length) return `These checks have not run yet: ${missing.join('; ')}.`
  const open = checks.filter(
    ({ conclusion }) => !['success', 'skipped', 'neutral'].includes(conclusion ?? ''),
  )
  const failed = REQUIRED.filter((name) =>
    checks.some((check) => check.name === name && check.conclusion !== 'success'),
  )
  const names = [...new Set([...open.map(({ name }) => name), ...failed])]
  if (names.length) return `These checks have not passed: ${names.join('; ')}.`
}

export interface Steps {
  /** The newest commit of develop. */
  develop(): string
  /** Merges the branch with that commit in a folder of its own and checks the result. Throws what is wrong. */
  attempt(base: string): void
  /** Merges on GitHub and gives the commit of develop that the merge was made on. */
  merge(): { commit: string; base: string }
  /** Checks a commit of develop as it is. Throws what is wrong. */
  recheck(commit: string): void
  say(text: string): void
}

/** Merges only what was checked with the newest develop, and starts again when develop moves meanwhile. */
export function mergeSafely(steps: Steps): void {
  for (let round = 0; round < TRIES; round++) {
    const base = steps.develop()
    steps.say(`Trying the branch with develop at ${base.slice(0, 8)}.`)
    steps.attempt(base)
    if (steps.develop() !== base) {
      steps.say('Another pull request merged in the meantime. Starting again.')
      continue
    }
    const merged = steps.merge()
    steps.say(`Merged as ${merged.commit.slice(0, 8)}.`)
    if (merged.base !== base) {
      steps.say('Another pull request merged in the last second. Checking develop again.')
      steps.recheck(merged.commit)
    }
    return
  }
  throw new Error(`Develop moved ${TRIES} times. Nothing was merged. Try again in a few minutes.`)
}

const run = (command: string, args: readonly string[], cwd?: string) =>
  execFileSync(command, args, { cwd, encoding: 'utf8', stdio: 'pipe', maxBuffer: 1 << 28 }).trim()
const output = (error: unknown) => {
  const { stdout = '', stderr = '' } = error as { stdout?: string; stderr?: string }
  return `${stdout}\n${stderr}`.trim() || String(error)
}

/** Checks a commit, or a commit with a branch merged into it, in a folder of its own. */
export function checkMerged(
  root: string,
  base: string,
  head?: string,
  checks: readonly (readonly string[])[] = QUICK,
): void {
  const parent = mkdtempSync(join(tmpdir(), 'merge-'))
  const folder = join(parent, 'develop')
  const git = (...args: string[]) => run('git', args, folder)
  try {
    run('git', ['worktree', 'add', '--detach', '--quiet', folder, base], root)
    if (head)
      try {
        git(
          ...['-c', 'user.name=merge', '-c', 'user.email=merge@localhost'],
          ...['merge', '--quiet', '--no-edit', head],
        )
      } catch (error) {
        throw new Error(`The branch has a conflict with develop.\n${output(error)}`)
      }
    const lock = 'package-lock.json'
    if (
      existsSync(join(folder, lock)) &&
      readFileSync(join(folder, lock), 'utf8') !== readFileSync(join(root, lock), 'utf8')
    )
      throw new Error('The packages differ from those here. Merge develop here and run npm ci.')
    if (existsSync(join(root, 'node_modules')))
      symlinkSync(realpathSync(join(root, 'node_modules')), join(folder, 'node_modules'))
    for (const [command, ...args] of checks)
      try {
        run(command, args, folder)
      } catch (error) {
        throw new Error(`${[command, ...args].join(' ')} fails.\n${output(error)}`)
      }
  } finally {
    if (existsSync(folder)) run('git', ['worktree', 'remove', '--force', folder], root)
    rmSync(parent, { recursive: true, force: true })
  }
}

function main(): void {
  const args = process.argv.slice(2)
  const number = args.find((arg) => /^\d+$/.test(arg))
  if (!number) throw new Error('Give the number of the pull request: npm run merge -- 123')
  const root = run('git', ['rev-parse', '--show-toplevel'])
  const api = (...rest: string[]) => JSON.parse(run('gh', ['api', ...rest]))
  const path = `repos/${REPOSITORY}`
  const pull: Pull = api(`${path}/pulls/${number}`)
  const head = pull.head.sha
  const checks: Check[] = api(`${path}/commits/${head}/check-runs?per_page=100`).check_runs
  const reason = refusal(pull, checks)
  if (reason) throw new Error(`Pull request ${number} was not merged. ${reason}`)

  const fetch = (ref: string) => {
    run('git', ['fetch', '--quiet', 'origin', ref], root)
    return run('git', ['rev-parse', 'FETCH_HEAD'], root)
  }
  if (fetch(`refs/pull/${number}/head`) !== head)
    throw new Error('Someone pushed to the branch just now. Wait for its checks.')
  mergeSafely({
    say: (text) => console.log(text),
    develop: () => fetch('refs/heads/develop'),
    attempt: (base) => {
      try {
        checkMerged(root, base, head)
      } catch (error) {
        const { message } = error as Error
        throw new Error(
          `Pull request ${number} was not merged, because it does not work with the newest develop. Merge develop into the branch, repair it there and push. If develop itself is broken, wait for its repair.\n\n${message}`,
        )
      }
    },
    merge: () => {
      if (args.includes('--try')) {
        console.log('This was a try, so nothing was merged.')
        process.exit(0)
      }
      const { sha } = api(
        ...['-X', 'PUT', `${path}/pulls/${number}/merge`],
        ...['-f', 'merge_method=merge', '-f', `sha=${head}`],
      )
      return { commit: sha, base: api(`${path}/commits/${sha}`).parents[0].sha }
    },
    recheck: (commit) => {
      fetch('refs/heads/develop')
      try {
        checkMerged(root, commit)
      } catch (error) {
        throw new Error(
          `Pull request ${number} is merged, but develop is broken now. Tell the other teams and repair it.\n\n${(error as Error).message}`,
        )
      }
    },
  })
}

if (import.meta.main)
  try {
    main()
  } catch (error) {
    console.error((error as { stderr?: string }).stderr || (error as Error).message)
    process.exitCode = 1
  }
