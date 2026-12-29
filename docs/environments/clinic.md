# The clinic room

A place to wash, two beds with training manikins, and a desk with a chart. A course asks for it with `room`, see [Rooms that a course names](rooms.md):

```json
"environment": { "kind": "science", "room": "clinic", "bay": "wash-station" }
```

| `bay`          | What is there                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `wash-station` | `hand-sink`, `hand-rub`, `isolation-gown`, `surgical-mask`, `eye-shield`, `exam-gloves`, `waste-bin`, `glow-lamp` and `first-aid-kit` |
| `bed-one`      | `care-bed` and `training-manikin`, and a cabinet for what a lab brings                                                                |
| `bed-two`      | `second-bed` and `second-manikin`, and a cabinet as well                                                                              |
| `chart-desk`   | `patient-chart`                                                                                                                       |

The patients are manikins of plastic with seams, because the app shows no real person. A lesson can call one "the patient", as in a training center. Everything here is practice. It is no medical advice, and it does not replace training with a qualified person.

## Clean hands

The room keeps track of what is on the learner's hands and gloves. Hands that come in from outside are not clean.

| Work                    | How                                              | What a step can check                                                                |
| ----------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Wash                    | `set` `seconds` of the `hand-sink` to 15 or more | `hands-clean`                                                                        |
| Use the hand rub        | `set` `seconds` of the `hand-rub` to 20 or more  | `hands-clean`                                                                        |
| See what cannot be seen | `switch-on` the `glow-lamp`                      | `marks`: `none`, `on-hands`, `on-gloves` or `on-both`, and `unknown` while it is off |

- Nobody touches a bed or a manikin with hands that are not clean, or with gloves that touched the other patient. The room refuses, says why, and counts it as unsafe. Looking at them is always possible.
- Whoever touches a patient or a bed has to clean their hands before the other one. The time at the sink and the rub goes back to 0 whenever hands stop being clean.
- A gown that touched one patient is refused at the other.
- The `patient-chart` is refused with used gloves, and with hands that touched a patient or took off gloves and are not clean. Someone who only comes to read the chart need not wash first.
- The powder that glows stands for germs. At the start it is on the learner's hands, because they come in from outside. Training centers use one to show where hands were not washed.
- The times follow the [CDC on hand hygiene in health care](https://www.cdc.gov/clean-hands/hcp/clinical-safety/index.html): at least 15 seconds with soap, and about 20 with the rub. It says that others ask for 20 seconds with soap and that both are fine, so a lesson can ask for 20. The rub is not enough for dirt that can be seen, and after some germs. The room does not simulate that.

## Gloves, gown, mask and shield

They go on in this order: gown, mask, face shield, gloves. A lab can leave some out. They come off in another order: gloves, face shield, gown, mask, and clean hands at the end. Anything else is refused.

Gloves go on only over clean hands. Taking them off is work of its own:

| Step | How                                                          | Right choice                                                                                      |
| ---- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| 1    | `set` `first-glove` of the `waste-bin`                       | `outside-at-wrist`. `fingertips` and `inside-the-cuff` bring what is on it to the skin            |
| 2    | `set` `second-glove`                                         | `inside-the-cuff`. `outside-at-wrist` brings what is on it to the bare fingers                    |
| 3    | `place` the `exam-gloves` without `to`, which takes them off | `removed` of the `waste-bin` is `cleanly` or `not-cleanly`, and `mistakes` counts the wrong holds |

- A wrong hold is not refused. The learner reads what happened, and the glow lamp shows it. It cannot be done again with the same pair: the learner takes off the gloves, washes, puts on a new pair and tries again. A step that checks a hold needs a hint that says so.
- After gloves, and after anything else that was worn at a patient, hands have to be cleaned in any case.
- With `"values": { "precautions": 1 }` on a manikin, a sign at its bed asks for a gown and gloves before anyone touches the patient or the bed. With `2` it asks for a mask.
- The order is the first of two that the [CDC shows](https://www.cdc.gov/infection-control/media/pdfs/Toolkits-PPE-Sequence-P.pdf). In the other one, gown and gloves come off together. In real life each place has its own rules, and a respirator comes off only outside the room.

## Beds

| Setting  | Values                                         |
| -------- | ---------------------------------------------- |
| `height` | 16 to 34 inches, in steps of 2                 |
| `head`   | slope of the head end, 0 to 60° in steps of 15 |
| `brakes` | `on` or `off`                                  |
| `rails`  | `up` or `down`                                 |

The `arm` of a manikin is `hanging-down` or `on-a-pillow`.

## The chart

The `patient-chart` shows one day of a patient who is made up, measured every two hours from 8:00 to 22:00. `sign` is `temperature`, `pulse`, `breathing`, `systolic`, `diastolic` or `oxygen`. The learner sets `marked` to the time when a change starts, such as `at-14-00`, or to `none`.

The usual numbers lie within what [MedlinePlus](https://medlineplus.gov/ency/article/002341.htm) gives for a healthy adult at rest. For oxygen, 95 to 100 % is usual ([MedlinePlus on pulse oximetry](https://medlineplus.gov/lab-tests/pulse-oximetry/)).

Without `values`, nothing changes but the small differences that are always there. A lab makes a change with:

- the first value of a sign, such as `"pulse": 70`, and the last one, such as `"pulse-late": 112`
- `change-at`, from 1 for 8:00 to 8 for 22:00, the first time at which the numbers have moved. Those signs with a `-late` value then go to it in even steps
- `seed`, for other small differences

Nobody who works in care has checked this room yet.
