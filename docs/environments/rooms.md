# Rooms that a course names

The `kind` of a course leads to its usual place: a science course to the science lab, a trade course to the workshop. Some courses need another place. They name it with `room`:

```json
"environment": { "kind": "science", "room": "field-station", "bay": "meadow" }
```

A lesson, lab or assessment can go somewhere else than its course, with the same word in its `place`. The `bay` of the course does not go along, so name one:

```json
"place": { "room": "field-station", "bay": "stream-bank" }
```

| `room`          | What it is                                                       | Guide                                      |
| --------------- | ---------------------------------------------------------------- | ------------------------------------------ |
| `workshop`      | The shop of the trades                                           | [The workshop](workshop.md)                |
| `science-lab`   | Benches for chemistry, circuits, motion and more                 | [The science lab](science-lab.md)          |
| `field-station` | Outdoors: a meadow, a stream, soil, a rock face and a survey     | [The field station](field-station.md)      |
| `test-hall`     | Rigs for materials, structures, water, air, machines and control | [The engineering test hall](test-hall.md)  |
| `research-lab`  | Instruments for chemistry, light, motion, DNA and microbes       | [The research lab](research-lab.md)        |
| `grid-control`  | A power grid to balance, a region to plan, relays and a yard     | [The grid control center](grid-control.md) |
| `clinic`        | Clean hands, gloves, two beds with manikins, and a chart         | [The clinic room](clinic.md)               |
| `cleanroom`     | Dressing in order, a tablet press and a bench that tests tablets | [The cleanroom](cleanroom.md)              |
| `hydro-station` | A pumped-storage power station to design, run and test           | [The hydropower station](hydro-station.md) |

Keep the `kind` that fits the work. It still decides which rules and reviews a course needs, such as the safety sign-off of a trade course.

All rooms work the same way. A lab's `materials` take over a rig of the same kind, with the lab's own id, name and `values`, and the other materials replace the tools that usually lie there. Cards, charts, boards and the other things in [Labs](labs.md) are set out on a work table. Every measurement goes into the lab notebook beside the room.

The check of a `measure` step looks at the numbers that the tool just showed, such as `clay`. For anything else that follows from it, such as `horizon` or `samples`, add it to the step as `given`, or check it in a later `inspect` step on the same thing.

## Adding a room

A room of this kind is mostly data, and most of the code is shared:

1. Add its id to `NAMED_ROOMS` in `src/engine/environment.ts`, and to `src/env/registry.ts`, `src/env/flat/backdrop.ts`, `src/env/sound/recipes.ts` and `src/app/screens/course.ts`. The type check names each place. Run `npm run content:schema`.
2. Write `src/env/rooms/<room>.world.ts` with `site()`: the stations, the equipment, and which rigs and tools each station has. `runModels` and `useTools` in `src/env/lab/model-table.ts` say what they do. No three.js there.
3. Write `src/env/rooms/<room>.ts` with `siteScene()`: a bay for each station, models for the tools, and `bring` for what changes.
4. Write a guide with every id. `tests/env/sites.test.ts` checks this and the rest that holds for each room. Add a small lab for each rig to `tests/content/room-labs.test.ts`.

## Hiding the background

In a lab, the learner can hide the room (#1694). `src/env/interaction/backdrop.ts` then shows only the things of the station where the learner is, in front of a plain wall. Everything else moves to a layer that the camera leaves out. Nothing is removed, so the room can go on as if it were there.

- What is no thing of the lab but has to stay, such as a table, sparks or foam, gets `keepWithoutRoom()`. With the name of a station, it stays only while the learner is there.
- In rooms built with `buildShop`, that is all that `build` of the bay draws. The floor, the walls and the other bays go.
- What a step names, such as a hedge, has to stay. Look at a new room both ways.
