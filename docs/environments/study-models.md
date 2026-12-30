# Study models

A study model is the thing a course teaches, standing in its 3D room: a petrol engine, a heart, a flower, a welder cut open. It is built from named parts, it can be shown complete, transparent or cut open, and it can run through a process one step at a time. The rooms stay the calm low-poly rooms of the [art direction](../design/art-direction.md). The study model is the real thing, with detail that follows the device.

This page describes the pattern and the proof of it. The backlog is epic #479. The owner asked for it on 2026-12-28 and chose that realistic detail applies to the study model only.

**Status: in use.** The heart is in the course From cells to bodies (#492) and the engine is in Energy moves (#491), each in a lab and in one step of a lesson. Every model needs [a review of its own](../quality/content-review.md#study-models) (#495). Its data has a schema and checks (#481), its shapes and pictures come from a pipeline (#488), and it stands in every room as the equipment `study-model` (#482, #483), with labels, close-ups, turning, a panel of explanations and pictures for the 2D mode (#484 to #490).

|                                                          |                                                              |                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------ |
| ![Complete](reference/study-model/images/complete.jpg)   | ![Transparent](reference/study-model/images/transparent.jpg) | ![Cut open](reference/study-model/images/cutaway.jpg)              |
| Complete                                                 | Transparent                                                  | Cut open                                                           |
| ![The third step](reference/study-model/images/step.jpg) | ![A picked part](reference/study-model/images/pick.jpg)      | ![The low tier](reference/study-model/images/low.jpg)              |
| A step: the other inside parts step back                 | A picked part: everything else steps back                    | The low tier: flat colors and simpler shapes, same parts and views |

To open it, run `npm run dev` and go to `/docs/environments/reference/study-model/`. It loads the real workshop from the room registry and stands the engine on a stand in it. Drag to turn, scroll to zoom, click a part. Arrow keys turn and zoom, and every control is a button. Add `?detail=low` or `high` for another level of detail.

## The parts of the pattern

| File                         | What it holds                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------------- |
| `content/models/<id>.json`   | The model as data: parts, steps, settings, readings, facts, what it simplifies and sources           |
| `content/models/media/<id>/` | Its shapes at three levels of detail, and a picture of every view and step. Made by `npm run assets` |
| `art/study/<id>.ts`          | The script that makes the shapes                                                                     |
| `art/study/kit.ts`           | What the scripts share: joins pieces, bakes shading, stores the motion, writes the file              |
| `src/env/study/model.ts`     | The rules of views, parts and steps. No three.js and no DOM, so the 2D mode and tests use it         |
| `src/env/study/world.ts`     | What the model does in a room: messages, readings and what cannot be looked at. No three.js          |
| `src/env/study/place.ts`     | Puts the model on its stand in a room, and loads the copy for the device                             |
| `src/env/study/view.ts`      | Draws any model: fades the shell, moves the cut, dims parts, finds the part under the pointer        |
| `src/env/study/finish.ts`    | Surfaces by tier: physical materials with an environment made on the device, or flat colors          |
| `src/env/study/orbit.ts`     | Turning and zooming: how far each goes and what its buttons do. No three.js                          |
| `src/env/study/cover.ts`     | What lies over the picture: labels, the close-up and the two bars                                    |
| `src/env/study/lamp.ts`      | Lights the model while the learner is at it, with the nearest lamp of the room                       |
| `src/env/study/labels.ts`    | Where the labels go, so that they do not cover the model and their lines do not cross                |
| `src/env/study/sight.ts`     | Finds a place on each part that the learner can see, for its label                                   |
| `src/env/study/bars.ts`      | The buttons for turning, steps and views in the picture                                              |
| `src/app/study/panel.ts`     | The explanations beside a lesson or lab, for 3D and 2D                                               |
| `src/env/study/still.ts`     | The picture of the 2D mode                                                                           |
| `art/study/solid.ts`         | Round shapes for living things: solids that melt together, are hollowed out and become triangles     |
| `src/env/study/asset.ts`     | Loads and unpacks the shapes                                                                         |

### A model is data

A file in `content/models/` describes a model: its parts with a `layer` each, steps that name their parts, settings, `simplifies`, and `sources` with their quotes. `npm run content:check` refuses a file with something missing. [Content schema](../content/schema.md#study-model) lists the fields.

### It is ordinary equipment

`things(model, id, station)` returns the model as a `Thing` with its controls, and one `Thing` for each part. The action list, the 2D mode and the lab checks use them like any other thing. [Labs](labs.md#study-models) lists what a lab can ask for.

`src/env/study/world.ts` holds what happens after a change: what a view shows, the text of a step, the readings that follow a setting, and the rule that a part inside a closed model cannot be looked at.

### It stands in every room

An activity gives its room a `study`: the id, the model and where its files are. `openWorld` and `loadScene` in `src/env/registry.ts` open the room and then add the model, so no room has code for it.

- The world gets one more station, the stand, with the model and its parts. The learner starts there, unless a lab has other materials.
- A room says where its open floor is (`studyAt`) and what the stand looks like (`stand`: a workbench, a table or a plinth). The stand shows only while the learner is at it, in the same spot as the table of a lab.
- `src/env/study/place.ts` draws it. The camera stands back as far as the size of the model needs, so an engine and a heart both fill about two thirds of the height.
- The light copy loads with the room. The copy for the device's tier loads once the room can be used, and takes its place. When a copy does not load, the one before it stays. Without any there is no stand, and the words still work.
- The code for study models is downloaded only for an activity that shows one.

In a lesson, the model goes by the id of its file. When a loose tool of the room has the same id, such as `pencil` in the workshop, the tool is not set out. An id of something fixed, such as `vise`, would keep the room from opening, so `npm test` opens the room of every lesson, lab and task.

### The three views

- **Complete.** Every part is solid.
- **Transparent.** Shell parts go to 14% and stop writing depth, so they cannot hide what is behind them.
- **Cut open.** One clipping plane on the shell parts. Other parts stay whole, except one that has to be cut with the shell, such as oil in the case (`"cut": true` in the file).
- A cut face is the back of the same shape drawn in one flat color. It needs no stencil buffer, which the stage's renderer does not have. A clear shell, such as glass or water, keeps its own color there. So does a model whose shapes are closed at the cut and says `"faces": "own"` in its `cut`, as `pumped-storage` does. From a steep angle a thick wall shows that the face is not flat, so make walls thin where the cut can be seen from the side.
- A change takes 0.8 seconds, and none with reduced motion. Then the process does not run either, and goes on to the next step every 2.5 seconds.
- A picked part stays solid and all others go pale. During a step only the other parts that are not shell go pale, because the learner chose how the shell is shown.

The renderer needs `localClippingEnabled`, which `Stage` sets. It costs nothing for materials without a plane.

- A part that the learner points at glows a little, and so does the whole model.
- The model has no outline like other things, because an outline would not follow its motion.
- Pale parts can still be picked. Clear shell parts cannot, so a click goes through them.

### Turning and coming closer

The learner stays where they are and the model turns on its stand. A drag, the arrow keys and four buttons in the picture turn it to the sides, and up and down. The wheel, a pinch, the plus and minus keys and two more buttons zoom, and one button brings the first view back. At the limit of the zoom the wheel scrolls the page again. When a part is picked and the view is close, the camera aims at the part. Turning is not an action of the lab, so it changes no score, and no lab step can ask for it.

With `"person": true` in the model's file there is one more button, which changes the [color of the skin](human-body.md#skin-color).

A learner starts a little above the model, at a tilt of 0.2. When what matters lies on top, such as a drawing on a lid, set `"tilt": 0.45` or so in its file. 0 is level with it, and 1.2 almost straight above it.

### Light on the model

While the learner is at the stand, `lamp.ts` moves the lamp of the room that lights the model most in front of it. Where the rooms have it, above the table, it would burn a bright spot into a tall model and leave an upright front in the dark. At another table the lamp is back in its place. What the cut takes away throws no shadow.

### Labels and close-ups

- Labels stand in a column on each side, in the order of the places that they point at, so lines do not cross. A dot has the color of the part's group, and the panel has the legend.
- Only parts that can be seen get a label. `sight.ts` spreads about 6,000 points over the parts and divides the picture into a grid. The nearest point in a square tells which part is seen there. The search takes at most 2 ms of a frame, and a place moves with its part when the part changes shape.
- At a step only the parts of the step have labels. In a narrow picture only the part or the step in question has them.
- A label is a button for the pointer. For the keyboard and a screen reader the same choice is in the action list, so labels are hidden from them.
- A step with `closeUp` shows that part larger in a corner. It is the same model drawn a second time, never a second download.

### The panel

Beside a lesson or lab are the views, the text of the step, the picked part, the legend, the facts, `simplifies` as "How it differs from the real thing", and the sources with their quotes. It can read its text aloud. An assessment has no panel, because it would give answers away. See [the scene of a screen](../app-shell.md#the-scene).

### In 2D mode

The learner sees the picture of the view and step, drawn from the medium copy. The actions, the panel and the lab checks are the same as in 3D. While the process runs, the picture goes on by one step every 2.5 seconds.

### From a script to files

`npm run assets petrol-engine` builds one model, and `npm run assets` builds all. It runs `art/study/petrol-engine.ts` once for each tier and writes `low.glbz`, `medium.glbz` and `high.glbz`. Then it opens a browser and draws the pictures for the 2D mode with the same code as the app.

- **Parts keep their names.** Each part of the model file is an object of that name in the file.
- **Motion is stored.** A script says where each body is at every moment of one cycle. The file holds the cycle as an animation, so the app needs no code for one model.
- **Shading is baked.** Corners and gaps are darker in the colors of the points. There are no textures to download.
- **Files are packed.** They are GLB files packed with gzip, because GitHub Pages sends this kind of file as it is. Every browser that runs the app can unpack them.
- **Offline.** The first visit downloads none of it. A model is kept once it was opened. A saved course brings the light copy and the pictures of its models ([offline use](../offline.md)).

`npm run check:assets` runs in CI. It fails when a tier is over its limit, a part has no shape, a shape belongs to no part, a picture is missing, or the model has no entry with its author and license in `art/manifest/`. `npm run content:check` refuses a course that shows a model without shapes.

### Detail by tier

`Finishes` makes each surface from a short recipe, such as cast metal, brass, oil, muscle, vessel, bone or leaf. With a renderer it uses physical materials, a fine grain worked out by the graphics card and an environment light made on the device. Without one it uses the flat materials of the rooms. The environment is set on the model's materials only, so the room looks as before.

|          | Low            | Medium                                        | High                                                        |
| -------- | -------------- | --------------------------------------------- | ----------------------------------------------------------- |
| Shapes   | The light copy | The medium copy                               | The full copy                                               |
| Surfaces | Flat colors    | Physical materials with grain and reflections | The same, with clear coats and a soft edge on living tissue |

Metal mirrors the environment fully. Other surfaces take only a third of it, or the lamps of the room and the environment together would bleach them.

![Both models on the low, medium and high tier, and the heart in a phone](reference/study-model/images/tiers.jpg)

When frames take too long, the model takes the shapes and surfaces of the next tier down first. Only if that is not enough does the whole room go down a tier.

The two models, against the [limits for a study model](../design/art-direction.md#limits):

|        | Petrol engine                | Human heart                  | Limits                               |
| ------ | ---------------------------- | ---------------------------- | ------------------------------------ |
| Low    | 105 KB, 9,796 triangles, 31  | 148 KB, 9,635 triangles, 21  | 150 KB, 10,000 triangles, 40 calls   |
| Medium | 599 KB, 57,528 triangles, 36 | 825 KB, 59,513 triangles, 21 | 1,500 KB, 60,000 triangles, 60 calls |
| High   | 1,619 KB, 158,436, 36        | 2,853 KB, 213,118, 21        | 6,000 KB, 250,000 triangles, 60      |

The faces of a cut add up to one draw call for each mesh of the shell.

The whole human body, with skin, muscles and bones (`human-body`, grade 6 and up), with bones and organs (`body-and-organs`, grade 6 and up) or with skin and bones only (`body-and-bones`, grades 3 to 5), a woman with skin and bones (`woman-body-and-bones`, grade 3 and up), and one arm that bends (`bending-arm`), have [their own report](human-body.md): where the shapes come from, what was measured and what is missing.

Why study models are drawn with WebGL and not with WebGPU is in [a report with measurements](webgpu.md).

## What is not shown yet

- A frame rate on a real phone. The pictures were drawn by a software renderer.
- A look at the engine by a mechanic, and at the heart by a nurse, a doctor or a teacher. A second agent has reviewed both.

## Adding a model

1. Write `content/models/<id>.json` and run `npm run content:check`.
2. Write `art/study/<id>.ts` with `build(tier)`. It returns `bodies`, each with its `part`, a `name` and `pieces` of geometry with a surface and a color. Lengths are in meters, and the app stands the model on its lowest point.
3. When it moves, add `pose(phase)` with the place of each body, and `frames`, the number of moments that are stored. A body that changes shape, such as a chain or a heart, has `morphs`.
4. For something alive, describe solids with `solid.ts` instead of joining meshes. Make the hollow spaces first, and the flesh as what is left around them. `tint` in a piece gives a color for each point.
5. Choose the cut so that it opens what the steps talk about. A test checks that the part of each close-up can be seen in the cut open model. Make shell parts closed solids, so their cut faces are filled. Two solids that touch need a small gap, or their cut faces flicker.
6. Run `npm run assets <id>`, look at every picture, and open the reference page with `?model=<id>`.
7. Add `art/manifest/study/<id>.json` with `author`, `license`, `source`, `changes` and `scenes`, and run `npm run check:assets`.
8. Add tests for how it moves. A wrong valve timing looks convincing.
