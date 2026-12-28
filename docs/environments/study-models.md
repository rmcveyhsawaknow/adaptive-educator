# Study models

A study model is the thing a course teaches, standing in its 3D room: a petrol engine, a heart, a flower, a welder cut open. It is built from named parts, it can be shown complete, transparent or cut open, and it can run through a process one step at a time. The rooms stay the calm low-poly rooms of the [art direction](../design/art-direction.md). The study model is the real thing, with detail that follows the device.

This page describes the pattern and the proof of it. The backlog is epic #479. The owner asked for it on 2026-12-28 and chose that realistic detail applies to the study model only.

**Status: equipment for every room, not yet in a course.** Its data has a schema and checks (#481), its shapes and pictures come from a pipeline (#488), and it stands in every room as the equipment `study-model` (#482, #483).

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
- The light copy loads with the room. The copy for the device's tier loads once the room can be used, and takes its place. When a copy does not load, the one before it stays. Without any, the stand is empty and the words still work.
- The code for study models is downloaded only for an activity that shows one.

### The three views

- **Complete.** Every part is solid.
- **Transparent.** Shell parts go to 14% and stop writing depth, so they cannot hide what is behind them.
- **Cut open.** One clipping plane on the shell parts. Other parts stay whole, except one that has to be cut with the shell, such as oil in the case (`"cut": true` in the file).
- A cut face is the back of the same shape drawn in one flat color. It needs no stencil buffer, which the stage's renderer does not have. From a steep angle a thick wall shows that the face is not flat, so make walls thin where the cut can be seen from the side.
- A change takes 0.8 seconds, and none with reduced motion. Then the process does not run either, and goes on to the next step every 2.5 seconds.
- A picked part stays solid and all others go pale. During a step only the other parts that are not shell go pale, because the learner chose how the shell is shown.

The renderer needs `localClippingEnabled`, which `Stage` sets. It costs nothing for materials without a plane.

- A part that the learner points at glows a little, and so does the whole model.
- Pale parts can still be picked. Clear shell parts cannot, so a click goes through them. It has no outline, because an outline would not follow its motion.

### From a script to files

`npm run assets petrol-engine` builds one model, and `npm run assets` builds all. It runs `art/study/petrol-engine.ts` once for each tier and writes `low.glbz`, `medium.glbz` and `high.glbz`. Then it opens a browser and draws the pictures for the 2D mode with the same code as the app.

- **Parts keep their names.** Each part of the model file is an object of that name in the file.
- **Motion is stored.** A script says where each body is at every moment of one cycle. The file holds the cycle as an animation, so the app needs no code for one model.
- **Shading is baked.** Corners and gaps are darker in the colors of the points. There are no textures to download.
- **Files are packed.** They are GLB files packed with gzip, because GitHub Pages sends this kind of file as it is. Every browser that runs the app can unpack them.
- **Offline.** The first visit downloads none of it. A model is kept once it was opened. A saved course brings the light copy and the pictures of its models ([offline use](../offline.md)).

`npm run check:assets` runs in CI. It fails when a tier is over its limit, a part has no shape, a shape belongs to no part, a picture is missing, or `art/manifest.json` has no entry with the author and license. `npm run content:check` refuses a course that shows a model without shapes.

### Detail by tier

`Finishes` makes each surface from a short recipe: cast metal, machined steel, brass, ceramic, paint, oil, gas. With a renderer it uses physical materials, a fine grain worked out by the graphics card and an environment light made on the device. Without one it uses the flat materials of the rooms. The environment is set on the model's materials only, so the room looks as before.

The petrol engine, against the [limits for a study model](../design/art-direction.md#limits):

|        | Download | Triangles | Draw calls | Limits                   |
| ------ | -------- | --------- | ---------- | ------------------------ |
| Low    | 105 KB   | 9,796     | 31         | 150 KB, 10,000 and 40    |
| Medium | 599 KB   | 57,528    | 36         | 1,500 KB, 60,000 and 60  |
| High   | 1,619 KB | 158,436   | 36         | 6,000 KB, 250,000 and 60 |

The faces of a cut add up to one draw call for each mesh of the shell.

## The words beside it

Lessons and labs show a panel with the words of the file: views, steps, the picked part, facts, what the model simplifies and the sources with their quotes. See [the scene of a screen](../app-shell.md#the-scene).

## What is not shown yet

- A course using it (#491, #492).
- Labels with leader lines for all parts, and a close-up inset (#485).
- Living things: skin, muscle and vessels (#487, #492).
- A frame rate on a real phone. The pictures were drawn by a software renderer.
- A review of the engine's accuracy by a mechanic or a teacher (#495).

## Adding a model

1. Write `content/models/<id>.json` and run `npm run content:check`.
2. Write `art/study/<id>.ts` with `build(tier)`. It returns `bodies`, each with its `part`, a `name` and `pieces` of geometry with a surface and a color. Lengths are in meters, and the app stands the model on its lowest point.
3. When it moves, add `pose(phase)` with the place of each body, and `frames`, the number of moments that are stored. A body that changes shape, such as a chain or a heart, has `morphs`.
4. Make shell parts closed solids, so their cut faces are filled. Two solids that touch need a small gap, or their cut faces flicker.
5. Run `npm run assets <id>`, look at every picture, and open the reference page with `?model=<id>`.
6. Add `study/<id>` to `art/manifest.json`, and run `npm run check:assets`.
7. Add tests for how it moves. A wrong valve timing looks convincing.
