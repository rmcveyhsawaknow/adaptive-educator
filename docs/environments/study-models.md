# Study models

A study model is the thing a course teaches, standing in its 3D room: a petrol engine, a heart, a flower, a welder cut open. It is built from named parts, it can be shown complete, transparent or cut open, and it can run through a process one step at a time. The rooms stay the calm low-poly rooms of the [art direction](../design/art-direction.md). The study model is the real thing, with detail that follows the device.

This page describes the pattern and the proof of it. The backlog is epic #479. The owner asked for it on 2026-12-28 and chose that realistic detail applies to the study model only.

**Status: proof.** The code runs on a reference page, not yet in a course. Its data has a schema and checks (#481). Issues #482 to #490 turn it into the equipment `study-model`.

|                                                          |                                                              |                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------- |
| ![Complete](reference/study-model/images/complete.jpg)   | ![Transparent](reference/study-model/images/transparent.jpg) | ![Cut open](reference/study-model/images/cutaway.jpg) |
| Complete                                                 | Transparent                                                  | Cut open                                              |
| ![The third step](reference/study-model/images/step.jpg) | ![A picked part](reference/study-model/images/pick.jpg)      | ![The low tier](reference/study-model/images/low.jpg) |
| A step: the other inside parts step back                 | A picked part: everything else steps back                    | The low tier: flat colors, same parts and views       |

To open it, run `npm run dev` and go to `/docs/environments/reference/study-model/`. It loads the real workshop from the room registry and stands the engine on a stand in it. Drag to turn, scroll to zoom, click a part. Arrow keys turn and zoom, and every control is a button. Add `?detail=low` for the low tier.

## The parts of the pattern

| File                                           | What it holds                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src/env/study/model.ts`                       | The data of a model and the rules of the three views. No three.js and no DOM, so the 2D mode and tests use it |
| `src/env/study/view.ts`                        | Draws any model: fades the shell, moves the cut, dims parts, finds the part under the pointer                 |
| `src/env/study/finish.ts`                      | Surfaces by tier: physical materials with an environment made on the device, or flat colors                   |
| `content/models/petrol-engine.json`            | The engine as data: parts, steps, settings, readings, facts, what it simplifies and sources                   |
| `src/env/study/models/petrol-engine.motion.ts` | How the engine moves                                                                                          |
| `src/env/study/models/petrol-engine.ts`        | The engine's shapes, one object for each part id                                                              |

### A model is data

A file in `content/models/` describes a model: its parts with a `layer` each, steps that name their parts, settings, `simplifies`, and `sources` with their quotes. `npm run content:check` refuses a file with something missing. [Content schema](../content/schema.md#study-model) lists the fields.

### It is ordinary equipment

`things(model, id, station)` returns the model as a `Thing` with three controls, and one `Thing` for each part. Nothing in the `World`, the action list, the 2D mode or the lab checks had to change. The test `tests/env/study.test.ts` does this through the real `World`:

- The action list offers "Set the view to cut open". After it, `world.value('engine', 'view')` is `cutaway`, which is what a lab check with `equals` reads.
- Every part can be inspected, so `inspect` steps with `find` work on parts.

| Control                  | Values                                  |
| ------------------------ | --------------------------------------- |
| `view`                   | `complete`, `transparent`, `cutaway`    |
| `step`                   | 0 for none, or 1 to the number of steps |
| `running`                | on or off                               |
| the model's own settings | such as `throttle`                      |

### The three views

- **Complete.** Every part is solid.
- **Transparent.** Shell parts go to 14% and stop writing depth, so they cannot hide what is behind them.
- **Cut open.** One clipping plane on the shell parts. Other parts stay whole, except one that has to be cut with the shell, such as oil in the case (`"cut": true` in the file).
- A cut face is the back of the same shape drawn in one flat color. It needs no stencil buffer, which the stage's renderer does not have. From a steep angle a thick wall shows that the face is not flat. #483 decides whether to ask for a stencil buffer.
- A change takes 0.8 seconds, and none with reduced motion.
- A picked part stays solid and all others go pale. During a step only the other parts that are not shell go pale, because the learner chose how the shell is shown.

The renderer needs `localClippingEnabled`. `Stage` does not set it yet (#483).

### Detail by tier

`Finishes` makes each surface from a short recipe: cast metal, machined steel, brass, ceramic, paint, oil, gas. With a renderer it uses physical materials, a grain texture drawn on the device and an environment light made on the device. Nothing is downloaded. Without one it uses the flat materials of the rooms. The environment is set on the model's materials only, so the room looks as before.

Measured on the reference page, workshop included:

|                                                 | Draw calls | Triangles |
| ----------------------------------------------- | ---------- | --------- |
| Workshop with the engine, full detail, cut open | 82         | 43,590    |
| The same on the low tier                        | 82         | 21,310    |

The engine by itself, against the [limits for a study model](../design/art-direction.md#limits):

|             | Draw calls | Triangles | Limit                           |
| ----------- | ---------- | --------- | ------------------------------- |
| Low tier    | 57         | 15,112    | 40 draw calls, 10,000 triangles |
| Full detail | 57         | 31,496    | 60 draw calls                   |

The faces of the cut add 10 draw calls. **The proof is over the limits of the low tier.** Each part needs a material of its own to fade by itself, but this engine also has several meshes in one part. The model pipeline (#488) joins them and makes a lighter copy for the low tier.

## What the proof does not show

- The level of realism of the owner's reference, Human Lab. The engine is built from measurements with physical materials. Baked shading, scanned or sculpted shapes and skin are #487, #488 and #493.
- A course using it. The place in each room is #482.
- Labels with leader lines for all parts, and a close-up inset (#485).
- 2D mode pictures (#488, #489).
- A frame rate on a real phone. The pictures were drawn by a software renderer.
- A review of the engine's accuracy by a mechanic or a teacher (#495).

## Adding a model, as it works today

1. Write `content/models/<id>.json` and run `npm run content:check`.
2. Write a builder that returns one object for each part id, and a `pose(phase)` that moves them. Each mesh needs a material of its own from `Finishes`.
3. Make shell parts closed solids, so their cut faces are filled.
4. Add tests for how it moves. A wrong valve timing looks convincing.
