# Simulated learners

Adaptive logic cannot be judged by eye. `tests/engine/sim` runs made-up learners, whose true abilities we know, through placement, weeks of learning and planning. It then measures how close the engine came. It runs with `npm test`, in about 20 seconds.

The thresholds are in the [model specification](model.md#thresholds-enforced-by-28). Change them there first, then in the test files.

| File | What it holds |
| --- | --- |
| `world.ts` | A synthetic curriculum: subjects, skills, items and pathways |
| `learner.ts` | The simulated learner. The engine never sees its true values |
| `reference.ts` | The specification written in the plainest way that runs |
| `run.ts` | The simulation loop, the measurements and the harsher conditions |
| `simulation.test.ts` | The thresholds in normal conditions |
| `conditions.test.ts` | The thresholds in harder conditions |
| `report.ts` | The checks and the report |

## Reading the report

In CI the report is on the summary page of the run. To write it locally:

```sh
SIM_REPORT=sim-report.md npx vitest run tests/engine/sim
```

Every run uses fixed seeds, so a result changes only when the code or the thresholds change.

## Replacing the reference engine

`reference.ts` stands in for the engine until #27 is built. That issue replaces the last part with a call to the module in `src/engine` and keeps the thresholds passing. Then the file is deleted.

| Part | Runs on |
| --- | --- |
| Skill graph, placement, mastery and review, strengths, interests, plan, in-session adaptation | `src/engine/skill-graph.ts`, `placement.ts`, `mastery.ts`, `strengths.ts`, `interests.ts`, `plan.ts`, `coach.ts` |
| Pathways | `reference.ts` |

## Comparing an alternative

`population(count, weeks, conditions)` takes switches for the options we rejected (`plainRasch`, `naiveAptitude`, `ignoreReading`) and for a harsher world (`subjectBias`, `weightError`, `learning`, `randomInventory`), and for fixed items as in lessons (`itemsPerCheck`). To propose a change to the specification, add a switch, run both on at least 400 learners, and put both results in the pull request.

## What it cannot tell us

Simulated learners behave as we assumed. Passing shows that the logic holds together, not that children learn from it. See [Risks and limits](model.md#12-risks-and-limits).
