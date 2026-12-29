// Merges a pull request into develop: npm run merge -- <number>. Two pull requests can each be green and still break
// develop together, so this tries the branch with the newest develop first. Add --try to do everything but the merge.
// It needs git and a signed-in gh. CONTRIBUTING.md says when to use it.
import { execFile, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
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
const TRIES = 20

export interface Pull {
  state: string
  draft: boolean
  base: { ref: string }
  head: { sha: string; repo: { full_name: string } | null }
}
export interface Check {
  id: number
  name: string
  conclusion: string | null
}

/** Why this pull request must not merge, or nothing. */
export function refusal(pull: Pull, all: readonly Check[]): string | undefined {
  // A pull request that was closed and opened again keeps its old runs. Only the newest of each name counts.
  const checks = all.filter(({ name, id }) => !all.some((other) => other.name === name && other.id > id))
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
  attempt(base: string): Promise<void>
  /** Merges on GitHub. Gives the commit that develop had before, if known, or nothing when GitHub says to try again. */
  merge(): { commit: string; base?: string } | undefined
  /** Checks a commit of develop as it is. Throws what is wrong. */
  recheck(commit: string): Promise<void>
  say(text: string): void
}

/** Merges only what was checked with the newest develop, and starts again when develop moves meanwhile. */
export async function mergeSafely(steps: Steps): Promise<void> {
  for (let round = 0; round < TRIES; round++) {
    const base = steps.develop()
    steps.say(`Trying the branch with develop at ${base.slice(0, 8)}.`)
    await steps.attempt(base)
    if (steps.develop() !== base) {
      steps.say('Another pull request merged in the meantime. Starting again.')
      continue
    }
    const merged = steps.merge()
    if (!merged) continue
    steps.say(`Merged as ${merged.commit.slice(0, 8)}.`)
    if (merged.base !== base) {
      steps.say('Another pull request may have merged in the last second. Checking develop again.')
      await steps.recheck(merged.commit)
    }
    return
  }
  throw new Error(`Nothing was merged after ${TRIES} tries. Try again in a few minutes.`)
}

/** Something about this machine, not about the branch. */
export class SetupError extends Error {}

const run = (command: string, args: readonly string[], cwd?: string) =>
  execFileSync(command, args, { cwd, encoding: 'utf8', stdio: 'pipe', maxBuffer: 1 << 28 }).trim()
const output = (error: unknown) => {
  const { stdout = '', stderr = '' } = error as { stdout?: string; stderr?: string }
  return `${stdout}\n${stderr}`.trim() || String(error)
}

/** Checks a commit, or a commit with a branch merged into it, in a folder of its own. */
export async function checkMerged(
  root: string,
  base: string,
  head?: string,
  checks: readonly (readonly string[])[] = QUICK,
): Promise<void> {
  const modules = join(root, 'node_modules')
  if (checks === QUICK && !existsSync(modules))
    throw new SetupError('The packages are not installed here. Run npm ci.')
  if (run('git', ['rev-parse', '--is-shallow-repository'], root) === 'true')
    throw new SetupError('This copy lacks the history. Run git fetch --unshallow.')
  const parent = mkdtempSync(join(tmpdir(), 'merge-'))
  const folder = join(parent, 'develop')
  const git = (...args: string[]) => run('git', args, folder)
  try {
    run('git', ['worktree', 'add', '--detach', '--quiet', folder, base], root)
    if (head)
      try {
        git(
          ...['-c', 'user.name=merge', '-c', 'user.email=merge@localhost', '-c', 'commit.gpgsign=false'],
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
      throw new SetupError(
        'The merged branch needs other packages than those installed here. Check out the branch, merge develop, run npm ci and start this command there.',
      )
    if (existsSync(modules)) symlinkSync(realpathSync(modules), join(folder, 'node_modules'))
    // Side by side, because a short round is less often overtaken by another merge.
    const results = await Promise.allSettled(
      checks.map(async ([command, ...args]) => {
        try {
          await promisify(execFile)(command!, args, { cwd: folder, maxBuffer: 1 << 28 })
        } catch (error) {
          throw new Error(`${[command, ...args].join(' ')} fails.\n${output(error)}`)
        }
      }),
    )
    const wrong = results.flatMap((result) =>
      result.status === 'rejected' ? [(result.reason as Error).message] : [],
    )
    if (wrong.length) throw new Error(wrong.join('\n\n'))
  } finally {
    if (existsSync(folder)) run('git', ['worktree', 'remove', '--force', folder], root)
    rmSync(parent, { recursive: true, force: true })
  }
}

/** Without the two dashes npm keeps --try for itself and hands it over in the environment. */
export function readArguments(
  args: readonly string[],
  env: Record<string, string | undefined>,
): { number: string; only: boolean } {
  const [number, ...more] = args.filter((arg) => arg !== '--try')
  if (!number || !/^\d+$/.test(number) || more.length)
    throw new Error('Give the number of one pull request: npm run merge -- 123, or 123 --try')
  return { number, only: args.includes('--try') || env['npm_config_try'] !== undefined }
}

async function main(): Promise<void> {
  const { number, only } = readArguments(process.argv.slice(2), process.env)
  const root = run('git', ['rev-parse', '--show-toplevel'])
  const api = (...rest: string[]) => JSON.parse(run('gh', ['api', ...rest]))
  const path = `repos/${REPOSITORY}`
  const pull: Pull = api(`${path}/pulls/${number}`)
  const head = pull.head.sha
  const checks: Check[] = api(`${path}/commits/${head}/check-runs?per_page=100`).check_runs
  const reason = refusal(pull, checks)
  if (reason) throw new Error(`Pull request ${number} was not merged. ${reason}`)

  const fetch = (ref: string) => {
    // Without --refmap, worktrees of one copy that fetch at the same time lock each other out.
    run('git', ['fetch', '--quiet', '--refmap=', 'origin', ref], root)
    return run('git', ['rev-parse', 'FETCH_HEAD'], root)
  }
  if (fetch(`refs/pull/${number}/head`) !== head)
    throw new Error('Someone pushed to the branch just now. Wait for its checks.')
  await mergeSafely({
    say: (text) => console.log(text),
    develop: () => fetch('refs/heads/develop'),
    attempt: async (base) => {
      try {
        await checkMerged(root, base, head)
      } catch (error) {
        if (error instanceof SetupError) throw error
        const { message } = error as Error
        throw new Error(
          `Pull request ${number} was not merged, because it does not work with the newest develop. Merge develop into the branch, repair it there and push. If develop itself is broken, wait for its repair.\n\n${message}`,
        )
      }
    },
    merge: () => {
      if (only) {
        console.log('This was a try, so nothing was merged.')
        process.exit(0)
      }
      let commit: string
      try {
        commit = api(
          ...['-X', 'PUT', `${path}/pulls/${number}/merge`],
          ...['-f', 'merge_method=merge', '-f', `sha=${head}`],
        ).sha
      } catch (error) {
        // GitHub answers 405 while another merge is under way.
        if (!output(error).includes('HTTP 405')) throw error
        console.log(`GitHub did not merge: ${output(error)}\nTrying again.`)
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000)
        return
      }
      try {
        fetch('refs/heads/develop')
        return { commit, base: run('git', ['rev-parse', `${commit}^1`], root) }
      } catch {
        return { commit }
      }
    },
    recheck: async (commit) => {
      const unknown = `Pull request ${number} is merged, but develop could not be checked. Look at its checks on GitHub.`
      try {
        fetch('refs/heads/develop')
      } catch (error) {
        throw new Error(`${unknown}\n\n${output(error)}`)
      }
      try {
        await checkMerged(root, commit)
      } catch (error) {
        if (error instanceof SetupError) throw new Error(`${unknown}\n\n${error.message}`)
        throw new Error(
          `Pull request ${number} is merged, but develop is broken now. Tell the other teams and repair it.\n\n${(error as Error).message}`,
        )
      }
    },
  })
}

if (import.meta.main)
  try {
    await main()
  } catch (error) {
    console.error((error as { stderr?: string }).stderr || (error as Error).message)
    process.exitCode = 1
  }
