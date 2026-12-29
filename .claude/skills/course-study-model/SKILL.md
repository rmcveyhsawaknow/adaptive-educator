---
name: course-study-model
description: Gives a course its study model, the realistic 3D subject that a learner sees complete, transparent or cut open. Use it when writing a new course with a physical focus point (a body, plant, animal, machine, tool, material, place or object), when updating a written course with a model (issue #498), or when deciding that a course needs none.
argument-hint: '[course-id]'
model: claude-opus-5-6
---

# Give a course its study model

Course: $ARGUMENTS

The owner's rule: every course with a physical focus point shows it as a study model with the views complete, transparent and cut open, in its 3D room. A course without one records why. Realism is for the study model only. Rooms and tools keep their look.

This skill is meant for Opus 5.6. The `model` line above works when a person types `/course-study-model`. When you start it yourself, your session keeps its model, so run the session on Opus 5.6.

Read first: `docs/environments/study-models.md`, "Study model" in `docs/content/schema.md`, "Study models" in `docs/environments/labs.md`, and `docs/content/authoring.md`.

## 1. Read the course and choose

Read the whole course: every lesson, lab and assessment, and its issue. For a new course, read the skills and standards it will teach. Then decide:

1. **What is the one thing the learner should understand from the inside?** It is the thing that the skills are about, not a thing that is only mentioned.
2. **Does a model exist?** Look in `content/models/`. Use it when its parts and steps teach what this course teaches, at a reading level that fits. Its words are shared, so a change for one course is a change for all. Do not stretch a model to a subject it does not show.
3. **Would a new model serve other courses too?** Look at the list in #498 before you choose its scope.

Then take one of three ways:

| What you found                                                        | Do                                                                                                                                                         |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A model fits                                                          | Go to step 3                                                                                                                                               |
| A physical focus point, and no model fits                             | Go to step 2                                                                                                                                               |
| No physical focus point, such as reading, writing or pure number work | Write `"model": "none"` and a `modelReason` that says what the course is about and why nothing in it can be opened. Run the checks in step 5. You are done |

"It would take long" and "the course is already good" are not reasons for none.

When a model says how to stay safe, such as when to replace a helmet, a course that uses it needs the owner's sign-off on those sentences before it is published. List them with their sources in one comment on the course issue, as `docs/quality/content-review.md` says. This does not hold up a draft.

**Stop and ask** before you edit when the course is `published`, or when the change would touch a safety text, a hazard or a safe setting of a trades course. Those need the owner's sign-off again. An added model in a trades course that leaves those texts as they are does not need it, but any edit does reset the review of the course.

## 2. Make a model

1. **Sources first.** Read them today and copy short quotes word for word. Prefer agencies, universities and open textbooks. Find one named drawing or description for the shapes. When a page can only be read through a tool that summarizes, quote only what it gives as an exact quote.
2. **Words**, in `content/models/<id>.json`. Copy the layout from a model that is like yours: `human-heart` for something alive, `petrol-engine` or `crank-generator` for a machine, `the-sun` for something without a hand-sized original.
   - 8 to 15 parts. At least one `shell` and one `inside`. The `about` of a part says what a person would see and what it does, because it is all that a learner without the picture gets.
   - 4 to 6 steps, each with one thing that happens. At its moment `at`, the picture shows all of what the text says, and nothing that the text says is over.
   - Settings and readings only when they teach something and their numbers can be defended.
   - `simplifies` lists every difference that could mislead: sizes, colors, speed, what is left out.
   - Write for the youngest course that uses it.
   - Run `npm run content:check`. It will say that the shapes are missing, and nothing else, once a course names the model.
3. **Motion**, in `art/study/<id>-motion.ts`, without three.js, so that a test can read it. The end of a cycle is its start.
4. **Shapes**, in `art/study/<id>.ts`. Start from the script of the model you copied. Use `solid.ts` for round, living shapes.
   - A part of the `inside` layer that crosses the cut, such as a pad or a root, needs `"cut": true`, or its front half hangs in the air.
   - Lengths are in meters. The cut plane is the one in the JSON. Put what the steps talk about on the side that stays, in front of the wall behind it.
   - Shell parts are closed solids with thin walls. Solids that touch need a gap of about 0.3 mm.
   - A part that is too thin to see may be made thicker. Say so in `simplifies`.
   - Limits for each tier are in `scripts/asset-budgets.json`.
5. Add `art/manifest/study/<id>.json`, and copy the fields from the entry of another model. Do not add to `art/manifest.json`. Run `npm run assets <id>`, and edit no file while it runs.
6. **Look.** Run `node .claude/skills/course-study-model/look.ts <id>` and open the four sheets that it writes in `test-results/look/`: every view and step on each tier, and the model turned round. Check each step against its text, and ask of every part: is it in its place, does it touch what it should, does anything pass through anything else, does it end in the air? Follow the path that the steps talk about from end to end. Fix and repeat. Expect a few rounds.
7. **Test the motion** in `tests/content/<id>.test.ts`: at the moment of each step, the numbers do what its text says, and the cycle closes.
8. `npm run check:assets`.

## 3. Put it into the course

Set `"model": "<id>"` in `course.json`. Then add three things, where they carry the teaching and do not decorate it:

- **A lesson `scene` step** in the lesson that explains the subject: `cue`, `target`, `model`, `view`, and `step` when the text is about one moment. The `body` makes sense without the picture. Put it where a flat picture or a paragraph did the job before, and take out what it now repeats. One model for each lesson.
- **Lab steps**, in a lab that exists or a short new one. The usual set: change the view, find a part by its job (`"find": true`), stop at a step, set a number. Say in the goal that the model is on its own stand, when the lab has other things too. The material id must not make a part id that is in use.
- **An assessment `task`** that asks for another part, step and number than the lab did. Keep the count of items in the summary right, and three difficulties for each skill.

Rules that reviews have caught before:

- A setting that is already right at the start does not count as work. Ask for another value.
- Numbers in the lab differ from those in the lesson, and those in the task from both.
- A step's text is read out when the learner chooses it. The instruction must not give it away, and must not repeat it.
- The hint says where to look, and does not name the part.
- An inside part cannot be looked at while the model is closed. Ask for the view first.
- The instruction can be followed with the names alone, without color or side.
- Only one part may fit a "find" step. Read all names and `about` texts with that question in mind. If a whole and its piece both fit, such as a leaf and its holes, say which you mean. The goal has to be as clear, because at the level `independent` it is all that a learner reads.
- The task asks only for what a lesson or lab has taught. A part that appears nowhere but in the panel does not count.
- The task tests the skill it is counted for. A step that only moves a slider to a given number does not.
- Who pushes, feeds or moves what is said the same way in the model, the lesson and the explanation.
- Add sources to `course.json`, and cite them where they are used.
- Update `minutes` in the activity and the course, the summaries, and "What comes next".

## 4. A new course

Do step 1 before writing. Start with `npm run content:new -- <course-id> --skills <skills> --model <id>`, which puts the model into the first lesson and the lab. A model has to exist for that, so make it first. With no focus point, leave `--model` out and write the reason. Write the assessment first, as the authoring guide says, and plan the model's task with it.

## 5. Check

1. `npm run content:check`, `npm run content:lint -- <course-id>`, `npm run check:assets`, `npm run check`, `npm test`. After a failure, run only what failed until it passes.
2. **Play it.** `npm run dev`, then `node .claude/skills/course-study-model/look.ts <id> --course <course-id> --lab <lab-id>` for the lab in 3D and in 2D. Look at the pictures. Do the lab once by its actions, and once do a step wrong and read what it says.
3. `npm run format`, and look at the diff. Only your files should have changed.

## 6. Review

The maker never reviews. A course with a model that has not passed cannot be published, and `npm run check:reviews` says where each one stands.

1. Start **one** agent that did not make the model. Give it the paths of the model and the course, `docs/quality/content-review.md` and the template `docs/quality/reviews/models/TEMPLATE.md`. Do not give it your notes or your opinion. It writes findings, and does not fix.
2. Fix what it found, build again, look again. Let the same agent check the fixes.
3. Save its review as `docs/quality/reviews/models/<id>.md` with the fingerprint from `npm run check:reviews`. The fingerprint covers words and shapes, so take it after the last build. Under "Not checked", say that no person who knows the subject has looked, unless one has.
4. An existing model that has no review yet needs one too, even when you only used it.
5. The course stays `draft`. Add `review:needed` to its issue. A course that had passed its review needs a new look at what changed.

## 7. Hand over

One pull request for each course into `develop`, with `Refs #<course issue>` and `Refs #498` for an update. List the model, where it appears, what the review found and what nobody has checked. Tick the course in #498 once it is merged.

Do not count these as done: a frame rate on a real phone, a look by a person who knows the subject, a screen reader used by a person.
