import { appendFileSync } from 'node:fs'
import { afterAll, expect } from 'vitest'

export interface Limit {
  min?: number
  max?: number
}

/**
 * Starts a report for one test file. The function it returns checks a number against its limits and adds a
 * row. The limits come from docs/adaptive/model.md. Change them there first.
 */
export function report(title: string): (name: string, value: number, limit: Limit) => void {
  const rows: string[] = []

  afterAll(() => {
    const table = [`## ${title}`, '', '| Measure | Result | Threshold | Met |', '| --- | --- | --- | --- |']
    // GitHub shows this file on the run's summary page. SIM_REPORT writes the same report locally.
    const target = process.env.SIM_REPORT ?? process.env.GITHUB_STEP_SUMMARY
    if (target) appendFileSync(target, [...table, ...rows, '', ''].join('\n'))
  })

  return (name, value, { min = -Infinity, max = Infinity }) => {
    const text = [min > -Infinity ? `at least ${min}` : '', max < Infinity ? `at most ${max}` : '']
    const pass = value >= min && value <= max
    rows.push(
      `| ${name} | ${value.toFixed(3)} | ${text.filter(Boolean).join(', ')} | ${pass ? 'yes' : 'NO'} |`,
    )
    expect.soft(value, name).toBeGreaterThanOrEqual(min)
    expect.soft(value, name).toBeLessThanOrEqual(max)
  }
}
