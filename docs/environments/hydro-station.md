# The hydropower station

The place of the engineering capstone ([#670](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/670)): a pumped-storage station to design, run and test. Ask for it with `"room": "hydro-station"`, in a course or in the `place` of one lab. See [Rooms that a course names](rooms.md).

**It is one machine.** All six rigs read the same model. When a learner sets the pipe, the readings at the turbine, the generator and the town change at once, and the message names up to four of them with the number before. What goes over a limit comes first. The numbers it starts with are those of [How the disciplines meet](../content/engineering-convergence.md), and a test compares both.

| `bay`            | Discipline | Has                                                                                                      |
| ---------------- | ---------- | -------------------------------------------------------------------------------------------------------- |
| `design-office`  | All        | `station-board` with the station cut open, the `data-logger` and a `first-aid-kit`. The room starts here |
| `dam-crest`      | Civil      | `earth-dam`                                                                                              |
| `pipe-tunnel`    | Fluids     | `pressure-pipe`                                                                                          |
| `turbine-floor`  | Mechanical | `pump-turbine`                                                                                           |
| `generator-hall` | Electrical | `motor-generator`                                                                                        |
| `control-room`   | Computer   | `station-controller`                                                                                     |

A study model of the whole station fits in any of them. `measure` with the `data-logger` reads each rig. **Name every rig that the learner should be able to use** in the materials. One that is missing cannot be read or set by a check, and the station then uses the planned numbers for it. Use each rig once.

## What the learner sets

Every number can start elsewhere: put the same name in the `values` of the material, such as `"values": { "pipe-width": 2.2 }`.

| Rig                  | Setting        | Values                                                          | Planned             |
| -------------------- | -------------- | --------------------------------------------------------------- | ------------------- |
| `earth-dam`          | `dam-height`   | 24 to 40 m                                                      | 30                  |
|                      | `valley-slope` | 1.5 to 4 m out for each meter up, in steps of 0.25              | 2.5                 |
|                      | `core-width`   | 2 to 20 m of clay                                               | 10                  |
| `pressure-pipe`      | `pipe-width`   | 2 to 5 m inside, in steps of 0.1                                | 3                   |
|                      | `pipe-wall`    | 10 to 80 mm, in steps of 2                                      | 32                  |
| `pump-turbine`       | `flow`         | 10 to 50 m³/s when generating. Pumping takes 80% of it          | 30                  |
|                      | `shaft`        | 0.3 to 1 m thick, in steps of 0.05                              | 0.6                 |
| `motor-generator`    | `poles`        | 12 to 32, in steps of 2. The speed is 7,200 rpm divided by them | 20                  |
|                      | `rating`       | 30 to 120 MVA, in steps of 5                                    | 60                  |
| `station-controller` | `mode`         | `generate`, `pump`, `stop`                                      | `generate`          |
|                      | `gate-closing` | 1 to 30 s                                                       | 10                  |
|                      | `trip`         | `grid-or-overspeed`, `overspeed-only`                           | `grid-or-overspeed` |
|                      | `sensors`      | `two-of-three`, `one-sensor`                                    | `two-of-three`      |
|                      | `test`         | `none`, `lost-grid`, `stuck-sensor`, `storm`, `full-day`        | `none`              |

Four more `values` set up a fault or a task:

| `values`                                 | Means                                                                                                                          | Unless set |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| `leak` of the `earth-dam`                | how many times more the core lets through than it should, 1 to 10. The alarm goes off above 2.2 L/s, twice the planned seepage | 1          |
| `seal-gap` of the `pump-turbine`         | gap of a worn seal in mm, 0.5 to 6                                                                                             | 1.5        |
| `slow-trip` of the `station-controller`  | 1 starts the lab with `trip` at `overspeed-only`                                                                               | 0          |
| `one-sensor` of the `station-controller` | 1 starts the lab with `sensors` at `one-sensor`                                                                                | 0          |

## Readings

| Rig                  | Readings                                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `station-board`      | `grid-power` and `power-taken` in MW, `hours` at full power, `refill` in hours, `energy-out` and `energy-in` in MWh, `round-trip` in %    |
| `earth-dam`          | `gross-head` in m, `sliding-safety`, `slope-safety`, `seepage` in L/s, `earth` in million m³                                              |
| `pressure-pipe`      | `water-speed` in m/s, `head-lost` in m, `highest-pressure` in MPa, `wall-stress` in MPa, `bend-push` in MN, `steel` in t                  |
| `pump-turbine`       | `head` in m, `shaft-power` in MW, `torque` in MN·m, `shaft-stress` in MPa, `suction-there` and `suction-needed` in m, `seal-leak` in m³/s |
| `motor-generator`    | `rpm`, `power` in MW, `current` in A, `load` in % of the rating, `heat` in MW, `cooling` in kg/s                                          |
| `station-controller` | `extra-head` in m when the gates close, `overspeed` in times the normal speed, `water-start` and `machine-start` in s                     |

`mode` decides whether speed, power, head and current are those of generating or of pumping. When the station stands still, they are 0, and `head` is the height between the two waters. The `station-board`, the torque and the stresses always tell the whole day, so they do not depend on it.

For `given`, or for an `inspect` step later in the lab, there are also `meets-the-town` of the board (`true` when it gives 50 MW for 6 hours, is full again in under 8 and gives 70% back), `alarm` of the dam, and `test-result` of the controller (`none`, `held` or `failed`).

## What pulls on what

- **A wider pipe** loses less head and has gentler pressure waves, so the town gets more. The wall is under more stress at the same thickness, and `steel` grows. At 2.6 m and below, a lost grid lets the machine run too fast. At 5 m the wall of 32 mm is too thin.
- **A higher dam** stores more hours and adds a little head. `earth` grows fast. Filling takes longer too: from 31 m on, more than 8 hours, unless the flow grows. From 33 m on the motor needs a larger `rating`. The water always ends 3 m below the crest and is drawn down to 19 m above the foot.
- **More flow** gives more power for fewer hours, and loads the generator. The motor has almost no room left as planned, 99.8% when pumping, so 31 m³/s need a larger `rating`. More flow also needs more suction head and raises the pressure when the gates close.
- **Fewer poles** make the machine faster and its torque smaller. A fast pump needs more suction head than the 39.8 m that are there: at 18 poles it is just enough.
- **A thinner shaft** is twisted harder. Below 0.55 m it is too much for this room.
- **A steeper valley slope** saves earth and slides sooner. **A narrower core** lets more water through, and below 5 m the alarm goes off.
- **A larger rating** makes the rotor heavier, so it speeds up less when the grid is lost.
- **Faster gates** stop the machine sooner and push harder on the pipe. This is the choice where all disciplines meet.

## The tests

| `test`         | Is passed when                                                                                                                                                                                                                                      |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lost-grid`    | the machine stays below 1.7 times its speed, and the pipe wall below 175 MPa, half of what its steel can take. As planned, 5 to 11 s work for the gates. With `overspeed-only` 5 to 7 s still work, so check `trip` too when the signal is the task |
| `stuck-sensor` | two of three sensors decide. A single one that is stuck shuts the station down for nothing                                                                                                                                                          |
| `storm`        | 1 m or more is left below the crest. The spillway is not a setting, so it is always passed. It shows that the freeboard is used                                                                                                                     |
| `full-day`     | the pump has enough suction head, the motor-generator stays within its rating, the shaft stays within 50 MPa, the valley slope has a safety of 1.3 or more, the seepage alarm is quiet, and all of it fits in 24 hours                              |

A learner chooses a test with a `set` step. Let them then `measure` the controller with `given` asking for `test-result`, or ask in a question what failed. The board next to the curves and the text say why a test was not passed.

## An example

The lab "a narrow pipe that costs power, and a lost grid" in `tests/content/room-labs.test.ts` starts with a pipe of 2.2 m, reads what the town gets, widens the pipe and follows the power through the turbine and the generator. Then it sets the signal for the gates and passes the test of a lost grid.

## What it leaves out

- Everything that [How the disciplines meet](../content/engineering-convergence.md#what-the-numbers-leave-out) leaves out. The station is made up and is no design to build from.
- `overspeed` is the higher of the two numbers there, 1.65, because a test should be on the safe side.
- The limits of the tests are choices for this room, not rules of the trade: half the yield stress of the pipe, 50 MPa in the shaft, 1.7 times the speed, a slope safety of 1.3, 1 m of freeboard.
- A real turbine stops getting faster at its runaway speed. Here very slow gates give numbers beyond it.
- Suction head for other speeds and flows follows from keeping the suction specific speed the same. Efficiency stays at 90% for every speed, while a real machine would lose some.
- Friction, 0.010, stays the same for every pipe.
- There are no prices. `steel` and `earth` stand for what a choice costs.

No engineer has checked this room yet.
