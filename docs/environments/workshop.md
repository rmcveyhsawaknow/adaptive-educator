# The workshop

Where trade courses happen. It is one long shop with a gear wall in the middle and two bays on each side. The learner can walk to any of them.

## Asking for a bay and tools

A course names its bay, and a lesson or lab can name another one:

```json
"environment": { "kind": "trade", "bay": "welding-booth" }
```

| `bay` | Has |
| --- | --- |
| `gear-wall` | All safety gear and the first aid kit. The workshop starts here when no bay is named |
| `welding-booth` | Steel table, `welder`, `fume-hood`, `fire-extinguisher`, amber curtain |
| `electrical-bench` | Bench, `practice-board`, `breaker` |
| `woodworking-bench` | Bench, `vise`, `band-saw` |
| `automotive-bay` | Bench, `car` on a lift, `car-wheel` |

A lab's `materials` are its tool set. They replace the tools that usually lie there:

```json
"materials": [
  { "id": "machine", "name": "MIG welder", "equipment": "welder" },
  { "id": "coupon", "name": "Practice plates", "equipment": "steel-plate" }
]
```

- When the equipment is a fixture, such as `welder`, the lab's id and name refer to the one that is already there.
- Everything else is set out in the bay, on the tool board or on the bench.
- Safety gear always hangs at the gear wall. List it in the materials only when a step needs to name it.
- Equipment that is not in this list appears as a cardboard box with the material's name. Ask the Environments team for a model.
- A material must not have the id of a bay. A test sets out every lab in `content/` and fails if one does.
- A lab must not hide safety gear that its tools need. The tools stay locked without it.
- With a `quantity`, each piece is a tool of its own. `values` say how large each one is. See [Labs](labs.md).

## Tools

| Bay | `equipment` ids |
| --- | --- |
| Welding | `steel-plate`, `wire-brush`, `welding-gun` |
| Electrical | `electrical-cable`, `light-switch`, `outlet`, `wire-strippers`, `screwdriver`, `multimeter` |
| Woodworking | `pine-board`, `box-base`, `tape-measure`, `pencil`, `combination-square`, `hand-saw`, `hammer`, `clamp` |
| Automotive | `lug-wrench`, `torque-wrench`, `tire-gauge`, `oil-filter`, `drain-pan` |

Settings a step can check: `amperage` on `welder` (30 to 200 A, in steps of 5), `torque` on `torque-wrench` (20 to 200 N·m, in steps of 5), and `on` for `welder`, `fume-hood`, `breaker` and `band-saw`.

## Wood

A small box takes a `box-base` and four boards. The base is only there when a lab brings it. A board that is cut too short stays short, so give a material that is to be cut a `quantity` with one or two spare pieces. A spare that is a material of its own does not count for the step.

The bench has room for about six boards of 24 inches. With several longer ones, some things end up on the floor.

| Work | How | What a step can check |
| --- | --- | --- |
| Measure | `measure` a `pine-board` with the `tape-measure` | `length` in inches. Give each board its own with `values`, up to 48. It is 24 unless set |
| Mark | The learner sets the place of the pencil line, in sixteenths of an inch from the left end. Then `mark` with the `pencil` | `mark-at` in inches, and `marked`. It starts at 12, so ask for another place |
| Cut | `use` the `hand-saw`. The board must be in the `vise` and have a line | `length` of the board, which is now where the line was |
| Assemble | `place` four boards on the `box-base`. The two longest become the front and the back | `placed` |
| Check | `measure` a board or the `box-base` with the `combination-square` | `angle` in degrees. A box is at 90 when sides across from each other are the same length |
| Nail | `use` the `hammer` on the `box-base` | `nailed` |

## Welds

`use` the `welding-gun` on a `steel-plate`. The bead shows how it was made, and the message names the one thing to change first. The same settings always give the same bead.

| What the learner sets | Property | Good for a full score | No points at |
| --- | --- | --- | --- |
| Current of the `welder` | `amperage` | Within 15% of 1 A for each 0.001 inch of steel. That is 125 A for 1/8 inch | 50% too low or too high |
| Speed of the gun | `travel-speed` | 10 to 16 in/min | 4 and 24 |
| Lean of the gun | `travel-angle` | 10° to 20° | 45° |
| Wire past the copper tip | `stick-out` | 3/8 to 1/2 inch | 0 and 1 inch |
| Plates brushed first | `clean` | Yes | Rusty plates get half |

- `bead-score` on the plates is the lowest of the five, from 0 to 1. A weld is as good as its weakest part. Ask for 0.7 or more in a first lab.
- `bead-width` is in inches. More heat makes it wider.
- `thickness` in `values` is that of each plate, 0.125 inch unless set. The `tape-measure` shows it. Stay at 3/16 inch or less, because the welder ends at 200 A.
- The gun and the welder start with wrong settings, so that a good bead is the learner's own work.
- A step that sets the gun needs the gun in hand or in the same bay. Check `travel-speed`, `travel-angle` or `stick-out` with `set` steps on it.

This is a simple model for learning which way each setting pushes a bead. It is not a procedure for real welding. Current and the effect of speed follow [Miller, setting the correct parameters](https://www.millerwelds.com/resources/article-library/mig-welding-setting-the-correct-parameters). The lean and the wire length follow [Miller, tips for beginners](https://www.millerwelds.com/resources/article-library/mig-welding-tips-and-techniques-for-beginners), and [Lincoln Electric's GMAW guide](https://static.gasandsupply.com/docs/LIN_c4200.pdf) gives the same wire length for short-circuit welding. The range for speed follows [Lincoln Electric's VRTEX Engage procedures](https://ch-delivery.lincolnelectric.com/api/public/content/68e374fa4a174795a8880b11c6f67516?v=6c3ccb1b). Its flat and horizontal MIG passes at 18 to 20 volts, on steel from 10 gauge to 3/8 inch, run at about 10 to 16 in/min, and 15 is the most common. Passes at a higher voltage run faster, and vertical ones can run much slower. The booth does not teach those. For steel thinner than 10 gauge, using the same range is our own choice. A person who welds should still confirm the range.

When the learner looks closely at something or works on it, the view steps up to it. Going on to something else, Escape, or a tap beside it steps back. In flat view and for screen readers, the state of the work is read with each thing, such as "7 in long" or "nailed together".

## Safety rules

The shop refuses an unsafe action, says why, and says what to do instead. Nothing happens to the learner, and a lab can see that it was tried.

| Equipment | Rule |
| --- | --- |
| `welder`, `welding-gun` | Needs `welding-helmet`, `welding-gloves` and `welding-jacket` |
| `band-saw` | Needs `safety-glasses` and `ear-defenders`. Any gloves (`work-gloves` or `welding-gloves`) must be off |
| `wire-brush`, `hand-saw`, `hammer`, `lug-wrench`, `torque-wrench` | Needs `safety-glasses` |
| `hand-saw` on a `pine-board` | The board must be in the `vise`. Trying to saw a loose one counts against the safety score |
| `practice-board` | Work on it, or on anything connected to it, only with the `breaker` off. Measuring is allowed at any time |

Gear cannot come off while a tool that needs it is in hand or running. Switching off always works. The gear wall also has a `first-aid-kit`.

The rules follow the US workplace rules in 29 CFR 1910: 133 (eyes and face), 138 (hands), 95 (hearing), 252 (welding), 213 (woodworking machines) and 333 (work on circuits). The workshop is practice. It does not replace training with a qualified person.

## Adding equipment

1. Describe it in `src/env/rooms/workshop.world.ts`: name, what a person would see, what it works with, and its safety rules.
2. Draw it in `src/env/rooms/workshop-tools.ts`. A fixture is drawn in its bay in `src/env/rooms/workshop.ts`.
3. Add its id to this page. A test checks that all three agree.
