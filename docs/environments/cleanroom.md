# The cleanroom

A room to dress in, a room with a tablet press, and a bench that tests the tablets. A course asks for it with `room`, see [Rooms that a course names](rooms.md):

```json
"environment": { "kind": "science", "room": "cleanroom", "bay": "gowning-room" }
```

| `bay`             | What is there                                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `gowning-room`    | `shoe-covers`, `hair-net`, `hand-sink`, `face-mask`, `coverall`, `clean-boots`, `goggles`, `clean-gloves` and `first-aid-kit` |
| `production-room` | `tablet-press` and `sample-tray`. A study model stands well here, for example the press cut open                              |
| `quality-bench`   | `tablet-scale`, `hardness-tester`, `dissolution-tester` and `batch-record`                                                    |

A lab that uses the press starts in the `gowning-room`, because the press asks for all seven garments.

## Dressing

The garments go on in this order: shoe covers, hair net, face mask, coverall, boots, goggles, gloves. On the wall and in lists they are mixed. Any other order is refused, and the page says why. After the hair net the learner washes their hands: `set` the `seconds` of the `hand-sink` to at least 20. Nothing clean goes on before that. Whoever touches shoes or hair after that has to wash again. The garments come off in the opposite order. Before the gloves come off, the press has to be switched off and the tray put back, so add a `switch-off` step and a `place` step without `to` for the tray.

Write one `wear` step for each garment, and a `set` step for the sink. In a lab whose steps must be done in order, the steps lead. In an assessment, the room still refuses a wrong order, says what comes first and takes nothing off for it. So ask for the order in a question of its own as well.

## Making tablets

The learner sets on the `tablet-press`:

| Setting | Values                           | What it does                                                                             |
| ------- | -------------------------------- | ---------------------------------------------------------------------------------------- |
| `fill`  | 8 to 12 mm in steps of 0.1       | Weight. 10 mm hold 500 mg, unless `values` say otherwise                                 |
| `force` | 4 to 30 kN in steps of 1         | A harder tablet, which dissolves more slowly                                             |
| `speed` | 20 to 80 turns a minute, by tens | How much the weights differ: up to 50 turns nearly all are within 5%, at 80 many are not |

It starts at 9 mm, 20 kN and 80 turns, which gives a batch that fails. `switch-on` the press, and `use` the `sample-tray` on it to take 20 tablets. The tray keeps the sample as it was taken, also when the press is set again. A new sample in the same tray clears its results on the quality bench and the decision in the batch record.

In a lab that names materials, the tray lies where the lab starts, and the learner carries it along. A lab can have more than one tray, and each tester says which one it tested last.

- `values` of the press: `powder-density`, mg for each mm of depth, 40 to 60 and 50 unless set, so that the learner has to weigh and correct. `seed`, 1 to 1,000, draws other tablets.

## Testing them

`measure` each tester with the `sample-tray`:

| `equipment`          | Readings                                                                                                                                                          |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tablet-scale`       | `average`, `lightest` and `heaviest` in mg, `outside`, how many of 20 are more than 5% from the average, and `furthest`, how far the worst one is off, in percent |
| `hardness-tester`    | `hardness`, the force that breaks a tablet, in N                                                                                                                  |
| `dissolution-tester` | `dissolved`, in percent, of the slowest of 6 tablets after `minutes`, which the learner sets from 5 to 60                                                         |

The `batch-record` shows the limits of the batch, and the learner sets its `decision`: `release`, `reject` or `hold-and-find-out-why`. The room does not judge it. Check it in the lab against what the batch deserves.

- `values` of the record: `weight-target` (500 mg), `hardness-low` and `hardness-high` (70 and 120 N), `dissolved-min` (80%) and `dissolved-after` (30 minutes). They change what the record says. Use the same numbers in the checks. The target can be 400 to 600 mg, the breaking force 10 to 200 N, and the time a multiple of 5 minutes.

With the usual limits and powder, a batch passes at 9.6 to 10.4 mm, 7 to 12 kN and up to 50 turns a minute.

## What it leaves out

- Mixing, granulating, coating and packing.
- How much medicine is in each tablet. A real laboratory measures that as well, and a batch cannot be released without it. Say so in a course.
- A sample is drawn from one moment. Real ones are drawn over the whole run.
- The press is slower in the picture than its number says, so that nothing flickers.
- Real gowning is trained and tested, and differs with the class of the room. Rooms for sterile medicine ask for more.

## Sources

- Order of dressing: [Connect 2 Cleanrooms, Cleanroom gowning and entry procedure](https://connect2cleanrooms.com/resources/knowledge-base/cleanroom-gowning-and-entry-procedure/)
- Weight limits of 5% for tablets above 324 mg, with at most 2 of 20 outside and none beyond twice that: USP chapter 2091
- 80% dissolved in 30 minutes, at 37 °C and with a paddle at 50 turns a minute: [FDA, guidance on dissolution testing of immediate release products](https://www.fda.gov/media/92988/download)
- How weight, breaking force and dissolving follow from the settings is a model of our own with round numbers. It shows the direction of each effect and is not made for a real product.
