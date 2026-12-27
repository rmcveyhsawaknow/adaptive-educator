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
- `quantity` is not used yet. It comes with the lab framework (#40).

## Tools

| Bay | `equipment` ids |
| --- | --- |
| Welding | `steel-plate`, `wire-brush`, `welding-gun` |
| Electrical | `electrical-cable`, `light-switch`, `outlet`, `wire-strippers`, `screwdriver`, `multimeter` |
| Woodworking | `pine-board`, `tape-measure`, `pencil`, `combination-square`, `hand-saw`, `hammer`, `clamp` |
| Automotive | `lug-wrench`, `torque-wrench`, `tire-gauge`, `oil-filter`, `drain-pan` |

Settings a step can check: `amperage` on `welder` (30 to 200 A, in steps of 5), `torque` on `torque-wrench` (20 to 200 N·m, in steps of 5), and `on` for `welder`, `fume-hood`, `breaker` and `band-saw`.

## Safety rules

The shop refuses an unsafe action, says why, and says what to do instead. Nothing happens to the learner, and a lab can see that it was tried.

| Equipment | Rule |
| --- | --- |
| `welder`, `welding-gun` | Needs `welding-helmet`, `welding-gloves` and `welding-jacket` |
| `band-saw` | Needs `safety-glasses` and `ear-defenders`. Any gloves (`work-gloves` or `welding-gloves`) must be off |
| `wire-brush`, `hand-saw`, `hammer`, `lug-wrench`, `torque-wrench` | Needs `safety-glasses` |
| `practice-board` | Work on it, or on anything connected to it, only with the `breaker` off. Measuring is allowed at any time |

Gear cannot come off while a tool that needs it is in hand or running. Switching off always works. The gear wall also has a `first-aid-kit`.

The rules follow the US workplace rules in 29 CFR 1910: 133 (eyes and face), 138 (hands), 95 (hearing), 252 (welding), 213 (woodworking machines) and 333 (work on circuits). The workshop is practice. It does not replace training with a qualified person.

## Adding equipment

1. Describe it in `src/env/rooms/workshop.world.ts`: name, what a person would see, what it works with, and its safety rules.
2. Draw it in `src/env/rooms/workshop-tools.ts`. A fixture is drawn in its bay in `src/env/rooms/workshop.ts`.
3. Add its id to this page. A test checks that all three agree.
