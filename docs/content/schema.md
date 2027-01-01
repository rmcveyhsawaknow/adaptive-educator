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
  journeys/<journey>.json         places on the globe, shared by courses
  journeys/media/
  models/<model>.json             a study model, shared by courses
  models/media/<model>/           its shapes and pictures, made by `npm run assets`
  pathways/<pathway>.json         a route toward a trade, technical field or advanced study
  lab-paths/<theme>.json          a theme with labs for each route
  fields/<field>.json             fields of study (docs/content/fields.md)
  fields/courses/<course>.json    the fields of one course
  industries/<industry>.json      industries that fields lead to
  need/<id>.json                  numbers about the need for people, with sources
  standards/                      reference lists of standards codes, with their own format (#44)
  courses/<course>/
    course.json                   details, sources, and units that list the activities in order
    lessons/<lesson>.json
    labs/<lab>.json
    assessments/<assessment>.json
    examples/<example>.json       questions from an industry (docs/content/fields.md)
    media/                        images and audio, lowercase names
```

The `id` in a file matches its file name, and the id in `course.json` matches the folder. Ids are lowercase words joined by hyphens. Do not change an id once a course is published, because saved progress refers to it.

A subject has an `id`, `title`, `summary` and `interests`, which says what kind of interests its work appeals to. See [Interests](../adaptive/interests.md#interest-profiles).

## Course

| Field | Meaning |
| --- | --- |
| `id`, `subject`, `title`, `summary` | `subject` is the id of a file in `subjects/` |
| `status` | `draft` or `published`. Learners only see published courses. Drafts are checked just as strictly |
| `gradeBand` | `k-2`, `3-5`, `6-8`, `9-12`, `college-career` (work after grade 12) or `adult` (earlier work, for adults) |
| `environment` | `kind` is `book`, `trade`, `science`, `history` or `geography`, and picks the environment. Optional `room` (a room by name, see [Rooms that a course names](../environments/rooms.md)), `variant` (a theme), `bay` (a station, such as a welding booth) and `journey` (see [Journey](#journey)). A `history` course must name its museum wing as `variant`, and a `bay` there is a room of the wing |
| `interests` | Optional. Only when the course appeals to other interests than its subject. See [Interests](../adaptive/interests.md#interest-profiles) |
| `skills` | Skill ids the course teaches, such as `math.fractions.unit-fractions` |
| `prerequisites` | Optional skill ids the learner should already have |
| `standards` | At least one `{ "framework": "ccss-math", "code": "3.NF.A.1" }`. Codes only, never the text of a standard |
| `modalities` | Any of `read`, `watch`, `listen`, `interact`, `hands-on` |
| `minutes` | Total of all lessons, labs and assessments |
| `sources` | At least one. See below |
| `model` | Optional. The [study model](#study-model) of the main subject, which a lesson, lab or assessment of the course has to show. Write `"none"` when a model would not help, with the reason in `modelReason` |
| `units` | Each has an ordered list of `activities`, `{ "type": "lesson", "id": "one-part" }` |

A **source** has an `id`, `title`, `publisher`, `https` link in `url`, and the date it was `accessed`. `use` is `reference` when facts were checked against it, or `adapted` when its text or media is reused. Adapted material needs a `license` of `public-domain`, `cc0` or `cc-by`, plus a row in `THIRD-PARTY-NOTICES.md`. See the [licensing policy](../licensing.md).

## Text

Longer text fields, such as `body`, `prompt` and `explanation`, take Markdown (paragraphs, lists, `###` headings, `>` quotes, bold, italics and code), with inline math between dollar signs: `$\\frac{1}{4}$` in JSON. A formula between two dollar signs on each side, in a paragraph of its own, is drawn large: `$$\\frac{1}{4}$$`. For a new line within a paragraph, as in a poem, end the line with a backslash: `\\\n` in JSON. Write a dollar sign for money as `\\$5` in JSON. HTML is refused. Titles, labels and `alt` text are one plain line. Images and audio are files in the `media/` folder. Links and inline images are refused in text. Cite a page in `sources`, where the app can list it for the learner.

Images and recordings that are not original name their `source`, which must be one marked `adapted`. Audio is written as `{ "src": "media/say-it.mp3" }`.

## Lesson

A lesson has `skills`, `modalities`, `minutes`, an optional `place` (`room`, `variant`, `bay` and `journey`), and `steps`. Every step has an `id` and a `type`, and may have a `title` and `sources` (ids from `course.json`).

| Step type | Fields |
| --- | --- |
| `text` | `body` |
| `image` | `image` with `src`, `alt`, and optional `caption` and `source`. Optional `body` |
| `math` | `tex`, and `spoken`, which is the formula in words. Optional `body` |
| `narrated` | `transcript`. Optional `audio` recording and `image` |
| `example` | A worked example: `problem`, `work` (revealed one step at a time) and `answer` |
| `widget` | `widget` id, `settings`, and a `fallback` that teaches the same idea in text. Available: `fraction-bar` (`parts`, `max-parts` up to 24) |
| `scene` | `cue` (`focus`, `highlight`, `show`, `hide`, `play`), `target` object id, and a `body` that also makes sense in 2D mode. Optional `model` with `view` and `step`, to show a [study model](#study-model). The target is then the model or one of its parts. The view stays for later steps with the model until one names another. The step does not. `play` without a `step` sets the model in motion |
| `check` | A quick check holding one `item`, and optional `others` the app may use in its place. See [Lessons that adapt](../adaptive/lessons.md#writing-quick-checks) |
| `helper` | A task that a person beside the learner checks, for what the app cannot judge: speaking, reading aloud, a long text, building something. Only as the last step of a lesson. See below |

A `helper` step has:

| Field | Meaning |
| --- | --- |
| `body` | What to do, in steps. Texts are written on paper. The app has no field for them and records nothing |
| `minutes`, `things` | How long it takes, and what it takes, such as `["paper", "a pencil"]` |
| `skills`, `difficulty` | As in an item. The skills count as tested |
| `lookFor` | Three to six points that a helper can see or hear, each with an `id`, a `text` and `back`, the step of this lesson to go back to when it is missing. `"must": true` when the task is not done without it |
| `enough` | How many points are needed. All of them unless set |
| `grownUp` | `true` when only a grown-up may help. In K-2 that is always so. `"home"` when it must be a grown-up at home and nobody else |
| `optional` | `true` when the family may say no. The learner can then leave the task out, and the lesson is finished without it. A try that a helper checked before still counts. Its skills do not count as tested |

The app adds who can help, in words for the age, so do not write that. `lessons/tell-a-helper.json` in the sample course shows one.

## Lab

| Field | Meaning |
| --- | --- |
| `goal` | What the learner is trying to do |
| `difficulty` | How hard the lab is for its grade, on the same scale as items |
| `materials` | `id`, `name`, `equipment` id, and `quantity`, which is 1 unless set. Optional `values`, such as `{ "length": 2.375 }`, say how large each piece is. `"only": true` on a chart or a tray says that [nothing else may lie on it](../environments/labs.md#only-the-right-things) at the end. [Labs](../environments/labs.md) lists them |
| `materials` with a model | `"equipment": "study-model"` with `"model": "petrol-engine"` puts a [study model](#study-model) in the room, one for each lab. `"stepNames": false` keeps [the names of its steps](../environments/labs.md#study-models) out of the room |
| `stages` | Groups of steps, done one group after another. `ordered` says whether the steps in the group must be done in order |
| `hazards` | `name`, `severity` (`caution` or `danger`), `teaching`, and a `rule` that detects it. Trade labs need at least one. Use `[]` when there are none |
| `guidance` | Levels offered: `guided`, `hinted`, `independent` |
| `rubric` | `weights` for `accuracy`, `order`, `safety` and `time` that add up to 1, `targetMinutes`, `passScore` |

Each **step** has an `instruction`, an `action`, a `target` material, and a `check`. Optional are the tool it is done `with` and the material it is placed on or connected `to`. Add a `hint` and `feedback` that explains what to do differently. A `use`, `mark`, `measure` or `inspect` step can also say what must be true of other things, in [`given`](../environments/labs.md#what-must-be-true-first). A `switch-on` step, and in a lab a `set` step, can do so for other results of the same single [simulation](../environments/labs.md#simulations). With `"find": true`, finding the right thing is the task, so the room does not point at the target. `also` lists other things that are right too in such an `inspect` step. With `"stays": true`, what the step put in place, put on, switched or set is [looked at again at the end](../environments/labs.md#what-has-to-stay-as-it-is). What is set on a drawing, such as a bar chart, or on a row of cards is so without it. `until` lists the things that [end what the step showed](../environments/labs.md#a-proof-that-ends) when they are changed, such as the breaker after a zero test. In a practical task, `"critical": true` marks a step [without which the assessment is not passed](../environments/assessments.md#critical-steps-and-dangers). See [How steps are checked](../environments/labs.md#how-steps-are-checked).

| Check | Passes when |
| --- | --- |
| `{ "type": "done" }` | The action was done |
| `{ "type": "equals", "property": "placed", "value": 4 }` | The property of the target has this value |
| `{ "type": "range", "property": "amperage", "min": 90, "max": 120, "unit": "A" }` | The property is inside the range |

| Hazard rule | Detects |
| --- | --- |
| `{ "type": "require-before", "step": "helmet-down", "before": "strike-arc" }` | `before` was done without `step` being done first. With `"exact": true`, only [a value that meets the check](../environments/labs.md#hazards) of `before` counts. With `"apart": true`, taking apart what `before` puts in place is stopped as well |
| `{ "type": "forbid", "action": "pick-up", "target": "hot-metal" }` | An action that is never safe |
| `{ "type": "limit", "target": "welder", "property": "amperage", "max": 140 }` | A setting above its limit |

The start screen lists the materials under "You need". A material that a `forbid` rule names and no step uses, such as a machine for trained people, is not in that list. A lab names it under "Leave alone", and a test task does not name it. The steps must never ask for something a hazard rule forbids. In a practical task, `"critical": true` on a hazard means that [whom it stops does not pass](../environments/assessments.md#critical-steps-and-dangers). Labs and hazards can list `sources`, and safety facts should.

## Assessment and items

An assessment has `minutes`, `passScore` from 0 to 1, `items`, and a `delivery` of `{ "mode": "fixed" }` or `{ "mode": "adaptive", "minItems": 5, "maxItems": 12, "standardError": 0.4 }`.

An assessment across several disciplines, such as the engineering capstone, or with a floor for each skill, also has `parts`. Each is `{ "id": "fluids", "title": "Fluids", "domains": ["engineering.fluids"], "floor": 0.6 }`. An item counts for a part when its skills need that part and no other. To pass, the learner needs `passScore` in all and the `floor` in each part. A whole skill id works in `domains` too. Parts need `fixed` delivery and at least 4 points each that are about them alone, or 3 with a floor up to 0.33. See [how it is scored](../adaptive/parts.md).

Every item has an `id`, `skills`, `prompt`, `explanation` and `difficulty`. Difficulty is the author's estimate on the scale in the [learning model](../adaptive/model.md#1-the-common-scale). Take the value for the grade, for example -1.3 for grade 3, then subtract 0.5 for an easier item or add 0.5 for a harder one. Optional fields are `standards`, `sources`, `narration` (audio), `image`, `points` (1 unless set) and `hints`, each with a `cost` as a share of the points.

| Item type | Fields |
| --- | --- |
| `choice` | `options`, and the `answer` option id |
| `multi` | `options`, and the `answers` option ids |
| `numeric` | `answer` as a number or an exact fraction such as `"1/3"`. Optional `tolerance`, `unit` and `mistakes` |
| `order` | `entries`, listed in the right order. The app shuffles them |
| `match` | `pairs`, each with `left` and `right` |
| `hotspot` | `image`, `regions` and the `answers` region ids. `x`, `y`, `width` and `height` are shares of the image from 0 to 1. Each region has a `label` for keyboard and screen reader use |
| `task` | A practical task done in the scene, with `goal`, `materials`, `stages` and `hazards` as in a lab. See [assessments in a room](../environments/assessments.md) |

An option can carry `feedback`, shown when the learner picks it. A `numeric` item does the same with `mistakes`, a list of wrong answers with the feedback for each:

```json
"mistakes": [{ "answer": "2/8", "feedback": "You added the bottom numbers too. The size of the parts stays the same." }]
```

The feedback is shown for any way to write that number, so also for 1/4 and 0.25. It has to be that number exactly, also when the item has a `tolerance`. An entry that would count as right, or two entries with the same number, are refused.

An **item bank** in `banks/` has an `id`, `title`, `subject`, `gradeBand`, `items` and optional `sources`.

## Museum wing

A wing is the place of a history course. The museum builds its rooms from this file alone, so a new exhibit needs no code. It has an `id`, `title`, `summary`, `sources` as in a course, and 1 to 6 `rooms`.

| Part | Fields |
| --- | --- |
| room | `id`, `title`, 1 to 8 `exhibits`. Optional `panel`, the text on the wall in Markdown, and `timeline`, a list of `{ "year": -1750, "label": "..." }` with the earliest first and years BCE as negative numbers |
| exhibit | `id`, `name`, `about` (what a visitor sees, in plain text), `story` (Markdown), `form` (a built-in 3D shape such as `jar`), and at least one of the wing's `sources`. Optional `image`, `date` and `origin` |

Rooms and exhibits share one set of ids, because lessons and labs refer to both. The check covers rooms named as `bay`, but not yet exhibits named as a `target`. A wing goes out with the app, with its pictures, when a published course names it. Images are files in `wings/media/`.

## Journey

A journey is a set of places on the globe. A geography course happens there, and a lesson of any other course can go there by naming it in `place`: `{ "journey": "rivers", "bay": "giza" }`. The learner starts at the globe, or at the site that `bay` names. A journey has an `id`, `title`, `summary`, `sources` as in a course, and `locations`. [The globe and places to visit](../environments/places.md) explains each field and lists the shapes. A journey goes out with the app, with its pictures, when a published course names it. Images are files in `journeys/media/`.

## Study model

A study model is the thing a course teaches, such as an engine or a heart. It stands in the room of the course, whichever room that is, and the learner can see it complete, transparent or cut open. This file holds its words and rules. Its shapes are made by a script in `art/`. [Study models](../environments/study-models.md) explains both. `models/petrol-engine.json` and `models/human-heart.json` are complete examples.

| Field | Meaning |
| --- | --- |
| `id`, `name`, `summary` | `summary` says what it is and how large |
| `kind` | `machine`, `living` or `other`. It decides the color of the cut faces |
| `cut` | Where the cut runs: the `axis`, the place `at` in meters, the side that it `keeps` (1 or -1), and what it `removes` in words, such as "the front half" |
| `tilt` | Optional. From how far above the learner looks at it at first, in radians: 0 is level, 1.2 almost straight down, 0.2 unless set. A learner can still turn it |
| `parts` | `id`, `name`, `about` (what a person would see and what it does), a `layer`, and optional `group` and `sources`. `shell` is what the views open, `inside` is what they show, and `outside` stands beside the shell, such as a pipe. `"cut": true` cuts an inside or outside part together with the shell, such as oil in a case. Give `sources` when `about` says more than what can be seen |
| `groups` | Optional. Parts that do one job together, shown as a legend |
| `layers` | Optional. More views for a model with more than one shell, from the outside in. Each has a `name`, such as "muscles", and lists the parts it `hides` |
| `steps` | Optional. A process, step by step: `name`, `body`, the `parts` it is about, where the process stands (`at`, from 0 to 1 through one cycle), optional `closeUp` (a part shown large), and `sources` |
| `speed` | Needed with steps. Cycles a second on the screen, `from` the lowest `to` the highest value of a `setting`. At most 2 |
| `settings` | Optional. What the learner can change, such as the throttle: `property`, `name`, `min`, `max`, `step`, `value` and `unit` |
| `readings` | Optional. Numbers that follow a setting in a straight line, such as the engine speed |
| `facts` | Optional. Each has a `text` and `sources` |
| `simplifies` | Where the model differs from the real thing. At least one entry |
| `sources` | As in a course, each with `quotes`: the words of the source that back the model, exactly as they are there |

A lab uses the model as a material and its parts as `<material>-<part>`:

```json
"materials": [{ "id": "engine", "name": "Petrol engine", "equipment": "study-model", "model": "petrol-engine" }]
```

```json
{ "id": "open", "instruction": "Cut the engine open.", "action": "set", "target": "engine", "check": { "type": "equals", "property": "view", "value": "cutaway" } },
{ "id": "find-piston", "instruction": "Find the part that slides up and down.", "action": "inspect", "target": "engine-piston", "find": true, "check": { "type": "done" } }
```

A check can read `view`, `step` (counted from 1, and 0 for none), `running`, `part` (the picked part), and every setting and reading. A part can only be inspected.

A model goes out with the app when a published course shows it. An item bank cannot use one. Any change to a model is a change to every course that shows it.

## Pathway

A pathway leads from the baseline to a kind of work or study. The [recommender](../adaptive/model.md#9-pathways-27) ranks pathways by `aptitudes` and `interests`. Both are our own estimates, informed by the interest codes on O*NET.

| Field | Meaning |
| --- | --- |
| `id`, `title`, `summary` | As in a subject |
| `family` | `trade`, `technical` or `advanced` |
| `aptitudes` | How much each kind of strength matters. Adds up to 1, as in a skill |
| `interests` | As in a subject, but required |
| `stages` | In learning order. Each has an `id`, `title`, `summary` and `skills` from the graph |
| `taster` | A first try of at most 10 minutes: `title`, `minutes`, `body` and `skills`. The `body` holds the whole activity, needs only things found at home and must be safe alone. Optional `course` and `activity`, given together, link to a fuller version. The link is left out of the app until that course is published |
| `project` | Optional capstone: `title`, `summary` and 2 to 8 `parts` in working order, each `{ "course": "...", "lab": "..." }`. Each part is a lab for one sitting, and it is done when the learner reaches its `passScore` once. What one part makes should be used in the next. Left out of the app until every course in it is published |
| `careers` | `{ "code": "51-4121.00", "title": "..." }` with the code and title from O*NET. List O*NET in the sources. Its license also asks for the credit line in `public/licenses/onet.txt`, which the pathway screen has to show or link to |
| `nextSteps` | Real steps such as an apprenticeship: `id`, `kind`, `title`, `body`, and `sources` for every fact. `region` is a two-letter country code, left out when the step holds anywhere |
| `sources` | As in a course. The app links to them, so add each new host to a file in `scripts/outbound-hosts/` |

`kind` is `school-course`, `training`, `apprenticeship`, `certification`, `license`, `college` or `job`. Give every pathway at least one step without a `region`, so a learner outside the US has somewhere to start.

## Lab path

A lab path is a theme that a learner tries by doing, with labs of existing courses for each kind of path. The Path page shows up to six, and the [engine](../adaptive/model.md#17-lab-paths-and-what-a-choice-means-1514) picks one lab for each route at the learner's level. Afterwards the learner says which kind they want more of.

| Field | Meaning |
| --- | --- |
| `id`, `title` | The theme in a few words, such as "Light and power" |
| `summary` | One plain sentence, without formatting, on what the learner gets to do |
| `routes` | `trade`, `technical` and `advanced`, each with a `pathway` of that family that goes on from here, and 1 to 8 `labs` as `{ "course": "...", "lab": "..." }`, easiest first |

Choose labs that are fun to start with and need no reading beforehand. Cover the levels from grade 4 to college, because a theme is only shown when each route has a lab near the learner. A lab of a draft is left out until its course is published.

## Rules across files


- A pathway has a baseline skill in its first stage, lists no skill twice, and never lists a skill before something it needs. Its taster only uses skills of the pathway, or skills they build on.

- A history course names a wing that exists, and every `bay` in it is a room of that wing.
- A journey that is named exists, and a `bay` beside it is a location with a site. A history course names its wing, and only its lessons, labs and assessments name a journey.
- A model that is named exists, with the parts, views, steps and settings that are asked for, and a check only asks for a value the model can reach.
- Every field, industry and source that is named exists, and at least two fields lead to every industry.
- Every course has at least one lab and one assessment.
- Every activity in `course.json` has a file, and every file is used exactly once.
- Every course skill is taught by a lesson or lab and covered by an assessment item or a task for a helper. Items may also use the course prerequisites.
- Item ids are used once per course, across lesson checks and assessments, because saved answers refer to them.
- Every source, material, step and media file that is named exists.
- Every skill id named in a course, lesson, lab, item or bank exists in the [skill graph](../adaptive/skill-graph.md).

## Changing the schema

The platform team owns the schema. Open an issue with `domain:platform` if content needs something new. To change it, edit `src/schema/content.ts`, run `npm run content:schema`, update this page, and list the teams affected in the pull request. The environments team extends the list of lab actions as the interaction system grows.
