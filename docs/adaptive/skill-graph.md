# Skill graph

The skill graph lists what can be learned, what each skill builds on, and the public standards it matches. The adaptive engine plans with it. Content names its skills.

## Skill files

One JSON file per subject, `content/skills/<subject>.json`. The subject needs a file in `content/subjects/`.

```json
{
  "$schema": "../../src/schema/json/skills.schema.json",
  "id": "math",
  "skills": [
    {
      "id": "math.fractions.unit-fractions",
      "name": "Read and build unit fractions",
      "grade": 3,
      "prerequisites": ["math.fractions.equal-shares"],
      "standards": [{ "framework": "ccss-math", "code": "3.NF.A.1" }],
      "aptitudes": { "quantitative": 0.7, "spatial": 0.3 },
      "baseline": true
    }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `id` | Subject, domain and skill joined by dots. It starts with the file's subject. Do not change it once published, because saved progress refers to it |
| `name` | What the learner can do, starting with a verb |
| `grade` | The school year it is usually learned, 0 for kindergarten to 12. 13 to 16 are the years after school, in college or in a trade or technician program. Use 13 when unsure. For a skill schools do not teach, the year a learner could first manage it |
| `challenge` | Optional. `easier`, `on-grade` or `harder` within the grade. Difficulty comes from the grade and this field. See [the scale](model.md#1-the-common-scale) |
| `prerequisites` | Skills to have first. List the direct ones only |
| `standards` | Framework and code, never the text of the standard |
| `aptitudes` | How much each kind of strength matters, adding up to 1: `verbal`, `quantitative`, `spatial`, `mechanical`, `procedural`, `scientific`, `creative`, `social` |
| `baseline` | `true` when every learner is guaranteed this skill |

**Choosing aptitude weights.** Ask what a learner who is good at this skill must be good at, not which subject it is in. One to three strengths is usual. Reading a tape measure leans on spatial and quantitative work, even in a carpentry course.

## Rules checked in CI

`npm run content:check` refuses:

- an id used twice, or a prerequisite that does not exist
- skills that need each other in a loop. The message names one loop at a time
- a prerequisite from a later grade
- a baseline skill with a prerequisite outside the baseline, because the plan could never reach it
- a baseline skill with no standard
- a skill after grade 12 that is in the baseline or has no prerequisite
- aptitude weights that do not add up to 1
- a course, lesson, lab, item or bank that names a skill not in the graph

## Looking at the graph

Run `npm run dev` and open `/skill-graph.html`. Pick a skill to see what it needs, what it leads to, its standards and its weights. The page is for authors and is not part of the published app.

## In code

`SkillGraph` in `src/engine/skill-graph.ts` answers the questions the engine asks:

| Call | Answer |
| --- | --- |
| `skills` | Every skill, prerequisites first |
| `prerequisites(id, all?)`, `unlocks(id, all?)` | One step, or everything below or above |
| `frontier(isSecure)` | Skills not yet secure whose prerequisites all are |
| `difficulty(id)` | Logits |
| `forStandard(framework, code)`, `crosswalk()` | The standards crosswalk, built from the codes on each skill |
