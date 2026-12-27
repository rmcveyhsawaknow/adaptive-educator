# Course content schema

Courses are JSON files under `content/`. Adding a course needs no code. Check your work with:

```sh
npm run content:check
```

It reads every file under `content/`, prints the file, the place in it and the reason for each problem, and fails CI when there is one. `content/courses/sample-fractions/` is a small complete course that uses every step and item type. Copy from it.

The schema is defined once, in [`src/schema/content.ts`](../../src/schema/content.ts). TypeScript types are inferred from it, and the JSON Schema files in `src/schema/json/` are generated from it. Start a file with a `$schema` line, as the sample does, and an editor such as VS Code will complete and check fields as you type. The check command also applies rules a JSON Schema cannot express, so always run it.

## Where files go

```
content/
  subjects/<subject>.json
  skills/<subject>.json           the skill graph (docs/adaptive/skill-graph.md)
  banks/<bank>.json               items used outside a course, such as placement
  banks/media/
  wings/<wing>.json               a wing of the museum, shared by history courses
  wings/media/
  standards/                      reference lists of standards codes, with their own format (#44)
  courses/<course>/
    course.json                   details, sources, and units that list the activities in order
    lessons/<lesson>.json
    labs/<lab>.json
    assessments/<assessment>.json
    media/                        images and audio, lowercase names
```

The `id` in a file matches its file name, and the id in `course.json` matches the folder. Ids are lowercase words joined by hyphens. Do not change an id once a course is published, because saved progress refers to it.

## Course

| Field                               | Meaning                                                                                                                                                                                                                                                                    |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `subject`, `title`, `summary` | `subject` is the id of a file in `subjects/`                                                                                                                                                                                                                               |
| `status`                            | `draft` or `published`. Learners only see published courses. Drafts are checked just as strictly                                                                                                                                                                           |
| `gradeBand`                         | `k-2`, `3-5`, `6-8`, `9-12` or `adult`                                                                                                                                                                                                                                     |
| `environment`                       | `kind` is `book`, `trade`, `science`, `history` or `geography`, and picks the environment. Optional `variant` (a theme) and `bay` (a station, such as a welding booth). A `history` course must name its museum wing as `variant`, and a `bay` there is a room of the wing |
| `skills`                            | Skill ids the course teaches, such as `math.fractions.unit-fractions`                                                                                                                                                                                                      |
| `prerequisites`                     | Optional skill ids the learner should already have                                                                                                                                                                                                                         |
| `standards`                         | At least one `{ "framework": "ccss-math", "code": "3.NF.A.1" }`. Codes only, never the text of a standard                                                                                                                                                                  |
| `modalities`                        | Any of `read`, `watch`, `listen`, `interact`, `hands-on`                                                                                                                                                                                                                   |
| `minutes`                           | Total of all lessons, labs and assessments                                                                                                                                                                                                                                 |
| `sources`                           | At least one. See below                                                                                                                                                                                                                                                    |
| `units`                             | Each has an ordered list of `activities`, `{ "type": "lesson", "id": "one-part" }`                                                                                                                                                                                         |

A **source** has an `id`, `title`, `publisher`, `https` link in `url`, and the date it was `accessed`. `use` is `reference` when facts were checked against it, or `adapted` when its text or media is reused. Adapted material needs a `license` of `public-domain`, `cc0` or `cc-by`, plus a row in `THIRD-PARTY-NOTICES.md`. See the [licensing policy](../licensing.md).

## Text

Longer text fields, such as `body`, `prompt` and `explanation`, take Markdown (paragraphs, lists, `###` headings, `>` quotes, bold, italics and code), with inline math between dollar signs: `$\\frac{1}{4}$` in JSON. Write a dollar sign for money as `\\$5` in JSON. HTML is refused. Titles, labels and `alt` text are one plain line. Images and audio are files in the `media/` folder. Links and inline images are refused in text. Cite a page in `sources`, where the app can list it for the learner.

Images and recordings that are not original name their `source`, which must be one marked `adapted`. Audio is written as `{ "src": "media/say-it.mp3" }`.

## Lesson

A lesson has `skills`, `modalities`, `minutes`, an optional `place` (`variant` and `bay`), and `steps`. Every step has an `id` and a `type`, and may have a `title` and `sources` (ids from `course.json`).

| Step type  | Fields                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `text`     | `body`                                                                                                                                  |
| `image`    | `image` with `src`, `alt`, and optional `caption` and `source`. Optional `body`                                                         |
| `math`     | `tex`, and `spoken`, which is the formula in words. Optional `body`                                                                     |
| `narrated` | `transcript`. Optional `audio` recording and `image`                                                                                    |
| `example`  | A worked example: `problem`, `work` (revealed one step at a time) and `answer`                                                          |
| `widget`   | `widget` id, `settings`, and a `fallback` that teaches the same idea in text. Available: `fraction-bar` (`parts`, `max-parts` up to 24) |
| `scene`    | `cue` (`focus`, `highlight`, `show`, `hide`, `play`), `target` object id, and a `body` that also makes sense in 2D mode                 |
| `check`    | A quick check holding one `item`                                                                                                        |

## Lab

| Field        | Meaning                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `goal`       | What the learner is trying to do                                                                                                                 |
| `difficulty` | How hard the lab is for its grade, on the same scale as items                                                                                    |
| `materials`  | `id`, `name`, `equipment` id, and `quantity`, which is 1 unless set                                                                              |
| `stages`     | Groups of steps, done one group after another. `ordered` says whether the steps in the group must be done in order                               |
| `hazards`    | `name`, `severity` (`caution` or `danger`), `teaching`, and a `rule` that detects it. Trade labs need at least one. Use `[]` when there are none |
| `guidance`   | Levels offered: `guided`, `hinted`, `independent`                                                                                                |
| `rubric`     | `weights` for `accuracy`, `order`, `safety` and `time` that add up to 1, `targetMinutes`, `passScore`                                            |

Each **step** has an `instruction`, an `action`, a `target` material, and a `check`. Optional are the tool it is done `with` and the material it is placed on or connected `to`. Add a `hint` and `feedback` that explains what to do differently.

| Check                                                                             | Passes when                               |
| --------------------------------------------------------------------------------- | ----------------------------------------- |
| `{ "type": "done" }`                                                              | The action was done                       |
| `{ "type": "equals", "property": "placed", "value": 4 }`                          | The property of the target has this value |
| `{ "type": "range", "property": "amperage", "min": 90, "max": 120, "unit": "A" }` | The property is inside the range          |

| Hazard rule                                                                   | Detects                                           |
| ----------------------------------------------------------------------------- | ------------------------------------------------- |
| `{ "type": "require-before", "step": "helmet-down", "before": "strike-arc" }` | `before` was done without `step` being done first |
| `{ "type": "forbid", "action": "pick-up", "target": "hot-metal" }`            | An action that is never safe                      |
| `{ "type": "limit", "target": "welder", "property": "amperage", "max": 140 }` | A setting above its limit                         |

The steps must never ask for something a hazard rule forbids. Labs and hazards can list `sources`, and safety facts should.

## Assessment and items

An assessment has `minutes`, `passScore` from 0 to 1, `items`, and a `delivery` of `{ "mode": "fixed" }` or `{ "mode": "adaptive", "minItems": 5, "maxItems": 12, "standardError": 0.4 }`.

Every item has an `id`, `skills`, `prompt`, `explanation` and `difficulty`. Difficulty is the author's estimate on the scale in the [learning model](../adaptive/model.md#1-the-common-scale). Take the value for the grade, for example -1.3 for grade 3, then subtract 0.5 for an easier item or add 0.5 for a harder one. Optional fields are `standards`, `sources`, `narration` (audio), `image`, `points` (1 unless set) and `hints`, each with a `cost` as a share of the points.

| Item type | Fields                                                                                                                                                                            |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `choice`  | `options`, and the `answer` option id                                                                                                                                             |
| `multi`   | `options`, and the `answers` option ids                                                                                                                                           |
| `numeric` | `answer` as a number or an exact fraction such as `"1/3"`. Optional `tolerance` and `unit`                                                                                        |
| `order`   | `entries`, listed in the right order. The app shuffles them                                                                                                                       |
| `match`   | `pairs`, each with `left` and `right`                                                                                                                                             |
| `hotspot` | `image`, `regions` and the `answers` region ids. `x`, `y`, `width` and `height` are shares of the image from 0 to 1. Each region has a `label` for keyboard and screen reader use |
| `task`    | A practical task done in the scene, with `goal`, `materials`, `stages` and `hazards` as in a lab                                                                                  |

An option can carry `feedback`, shown when the learner picks it.

An **item bank** in `banks/` has an `id`, `title`, `subject`, `gradeBand`, `items` and optional `sources`.

## Museum wing

A wing is the place of a history course. The museum builds its rooms from this file alone, so a new exhibit needs no code. It has an `id`, `title`, `summary`, `sources` as in a course, and 1 to 6 `rooms`.

| Part    | Fields                                                                                                                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| room    | `id`, `title`, 1 to 8 `exhibits`. Optional `panel`, the text on the wall in Markdown, and `timeline`, a list of `{ "year": -1750, "label": "..." }` with the earliest first and years BCE as negative numbers |
| exhibit | `id`, `name`, `about` (what a visitor sees, in plain text), `story` (Markdown), `form` (a built-in 3D shape such as `jar`), and at least one of the wing's `sources`. Optional `image`, `date` and `origin`   |

Rooms and exhibits share one set of ids, because lessons and labs refer to both. The check covers rooms named as `bay`, but not yet exhibits named as a `target`. A wing goes out with the app, with its pictures, when a published course names it. Images are files in `wings/media/`.

## Rules across files

- A history course names a wing that exists, and every `bay` in it is a room of that wing.
- Every course has at least one lab and one assessment.
- Every activity in `course.json` has a file, and every file is used exactly once.
- Every course skill is taught by a lesson or lab and covered by an assessment item. Items may also use the course prerequisites.
- Item ids are used once per course, across lesson checks and assessments, because saved answers refer to them.
- Every source, material, step and media file that is named exists.
- Every skill id named in a course, lesson, lab, item or bank exists in the [skill graph](../adaptive/skill-graph.md).

## Changing the schema

The platform team owns the schema. Open an issue with `domain:platform` if content needs something new. To change it, edit `src/schema/content.ts`, run `npm run content:schema`, update this page, and list the teams affected in the pull request. The environments team extends the list of lab actions as the interaction system grows.
