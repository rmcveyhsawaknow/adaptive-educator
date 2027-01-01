# Assessments in a room

An assessment opens in the room of its course, or in the room its `place` names. The code is in `src/env/procedure/task.ts`, `src/env/question-card.ts` and `src/app/assessment/task-view.ts`.

## The question in the room

The question and its picture are on the board of the classroom and the study nook. The other rooms have no free wall, so a clipboard is held up at the bottom left. The page beside the room has the same words and all the controls. The board is only a picture of the question, so a screen reader and the flat view lose nothing.

Lessons use the board too. It shows the title of the open step with its words, its picture, or the question of a quick check. The board keeps its letters large, so it shows only the first sentences of a long step. An example shows its problem but not the steps of its answer, and an activity shows its text for when it cannot run. Rooms without a board show no clipboard during a lesson, because it would cover what the lesson is about.

The room is calm during an assessment. Classmates and everything else that moves by itself stand still, in the same way as with reduced motion.

## Practical tasks

A `task` item has a `goal`, `materials`, `stages` and `hazards`, as in a [lab](labs.md). It gets a room of its own with the materials set out, and the same table of materials and checks applies. These things differ from a lab:

- The learner sees the goal and the list of materials, not the steps. Write a goal that says everything they need to know.
- Nothing says right or wrong until the assessment is handed in. The review then lists each step, with its `feedback` where it was missed.
- **The last try counts.** The learner can correct their work until they go on. Taking a second strip off again makes the step right again, and taking the right one off makes it wrong. What was set, put in place, connected, put on or switched on stays right once a later `use`, `measure` or `inspect` step has been done. So a board can come out of the vise after the cut. What another step moves or switches again stays right too. What was [drawn](labs.md#what-has-to-stay-as-it-is), such as a bar or a point, or laid in a row has to be right at the end. When several steps ask for a look at the same row, a last look takes the last step away only if it fits none of them. A look at the empty row is no try then. The step comes back once the row is looked at with a right answer again.
- **Settings** count when the learner does something else, and while they are right. When several steps set the same control, each value counts once the learner has gone on from it, in any order.
- **Looking** at a part of a study model is an answer like any other, so the last look counts. When a task asks for two parts of a model, the last two different ones count, so a learner who changes their mind looks at both again. The page beside the room says so, and names the parts that count at the moment. Someone who looks at every part in turn earns only what comes last, so don't ask for the last part in the model file. Other things, such as a tool to be checked, can be looked at in any number.
- **Measuring** the right thing counts, also when the learner measures something else as well.
- A setting or switch that is right from the start counts, unless another step changes it.
- Give two pieces that go to the same place one step with a `placed` check. Two equal steps with the check `done` are both right after the first piece.
- No order is refused. The order of the stages and steps does not count either. Where the order matters for safety, add a `require-before` hazard. A hazard is explained at once, so do not use one that tells whether a choice was right, such as the wiring of a circuit.
- When a task asks for the same measurement twice, the second one only counts after the learner has done something else that the task asks for. Measuring twice in a row passes one step. Where a test only means something in a certain state, such as with the breaker on, ask for that with [`given`](labs.md#what-must-be-true-first).
- A danger is stopped and explained, as in a lab. The step it belongs to earns nothing, also when the learner does the task again. A safety rule of the room does the same, and the page says so. Taking a part out of a live circuit costs the step that connects the part. An unsafe deed that belongs to no step is explained and costs nothing. Reaching for a tool without the right gear costs nothing.
- The score is the share of steps that are right.

### Critical steps and dangers

Some steps are too important to make up for with other points, such as the lock on the breaker. Mark them with `"critical": true`. When such a step is not right at the end, or was done in a dangerous way, the assessment is not passed, whatever the points. The result names the step by its `instruction`, so write one that makes sense on its own.

- A learner can put a critical step right until the assessment is handed in. Only a danger is final.
- **A danger can decide as well.** Say `"critical": true` on a hazard, such as "Sawing a loose board". When it stops the learner, the assessment is not passed, whatever the points. The learner reads so at once, can still finish, and the result names the hazard by its `name`. It works with every kind of `rule`, and doing the task again does not undo it.
- A hazard also marks the step in its `before` as dangerous. When that step is critical, the assessment is not passed either. Use a critical hazard, and not a critical step, when the step can fail without anybody in danger, such as a board that is cut a little too short.
- A hazard is asked before the safety rules of the room, but only about the deed in its `rule`. The workshop does not let a learner without glasses pick up the saw at all. So nobody can saw without glasses there, a hazard on the sawing never stops anyone, and no danger is counted. Play the unsafe move to see which rule answers.
- A hazard judges the try, also when the deed could not have worked, such as welding with the welder off. Make the hazard critical on the step that brings the danger, such as switching on the welder, and leave it plain on the others.
- A danger that belongs to no step, such as a setting above its limit, costs the first step that is still open and not critical. When there is none, it costs nothing.
- The step also has to be right at the end, which needs [`"stays": true`](labs.md#what-has-to-stay-as-it-is) for a lock or a switch, and [`until`](labs.md#a-proof-that-ends) for a zero test.
- Say in the `goal` that it is needed, and teach it before. Mark only what can hurt somebody.
- Both work in assessments with `fixed` delivery. In a lab every step is needed anyway, and dangers count in its safety score.

A learner who comes back to a task sees that the work is saved and can do it again from the start. The room is new then. When the room cannot open, they can go on and come back.

A check with several skills can ask for a floor in each, so that nobody passes with one skill all wrong. See [a floor for each skill](../adaptive/parts.md#a-floor-for-each-skill).

Placement checks ask no practical tasks. A lesson check of type `task` still shows only its goal.
