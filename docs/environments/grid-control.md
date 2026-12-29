# The grid control center

A power grid to keep in balance, a region to plan, relays that cut off a fault, and a yard with a line to make safe. A course asks for it with `room`, see [Rooms that a course names](rooms.md):

```json
"environment": { "kind": "science", "room": "grid-control", "bay": "control-room" }
```

| `bay`             | What is there                                                                  |
| ----------------- | ------------------------------------------------------------------------------ |
| `control-room`    | `grid-board`, `data-logger`                                                    |
| `planning-desk`   | `region-planner`                                                               |
| `relay-room`      | `relay-panel`                                                                  |
| `yard-door`       | `hard-hat`, `face-shield`, `insulating-gloves`, `first-aid-kit`                |
| `substation-yard` | `line-bay`, `voltage-detector`. A study model stands well in front of the yard |

`measure` the boards with the `data-logger`, and the numbers in the lines "Readings" go into the notebook. In a lab that names materials, add it to them. The learner can carry it from bay to bay.

## Keeping a grid in balance

The `grid-board` shows a small grid at one hour of a day. The north has a hydro plant and a wind farm, the south a steam plant on coal and a sun farm, and the city a gas plant and a battery. The city uses 70% of the power, the south 20% and the north 10%.

The learner sets `hour` from 0 to 23, `hydro` from 0 to 300 MW, `steam` from 0 to 400, `gas` from 0 to 500 and `battery` from -100, which takes, to 100, which gives, all in steps of 10. `line-out` takes a line out of service: `none`, `north-city`, `south-city` or `north-south`. It starts at 4 o'clock with all plants at 0.

- `values`: `peak`, the demand at 18 o'clock (1,000 MW unless set), `sun-farm` (300 MW) and `wind-farm` (200 MW), and how much each line can carry: `north-line` (300), `south-line` (400) and `cross-line` (200).
- Readings: `demand`, `supply`, `frequency` in Hz, `highest-loading`, the fullest line in percent, `if-one-fails`, the fullest line in the worst case when any one of them fails, `cost` in $ an hour and `carbon` in t an hour. A check can also read `imbalance`, `cut-off`, `sun-power`, `wind-power` and `is-overloaded`.
- 400 MW too little slow the grid by 1 Hz, so 20 MW are 0.05 Hz. Below 59.3 Hz, districts are cut off in steps of a tenth.

Demand, sun and wind in MW, unless `values` say otherwise:

| Hour   | 0   | 4   | 8   | 12  | 16  | 18    | 20  | 22  |
| ------ | --- | --- | --- | --- | --- | ----- | --- | --- |
| Demand | 560 | 510 | 800 | 830 | 900 | 1,000 | 920 | 710 |
| Sun    | 0   | 0   | 100 | 240 | 100 | 0     | 0   | 0   |
| Wind   | 100 | 100 | 60  | 70  | 80  | 60    | 80  | 100 |

At the start only the wind gives power, most districts are cut off, and no line is full. So never check the lines alone: ask for the `frequency` too. A frequency from 59.95 to 60.05 Hz means that nothing is cut off. When the battery takes more than the plants give, the grid is dark and these results are `none`.

One answer for 18 o'clock that also holds when any line fails: hydro 240, steam 300 and gas 400.

## Planning a region

The `region-planner` covers a year with one average day. The region has a hydro plant of 100 MW, a coal plant of 500 MW and a gas plant of 900 MW. The learner builds `sun` and `wind`, each 0 to 2,000 MW in steps of 100, and `battery`, 0 to 6,000 MWh in steps of 400, and chooses a `policy`:

| `policy`                   | Its level                                         | What it does                                                                                                            |
| -------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `no-policy`                |                                                   | The cheaper fuel runs first                                                                                             |
| `carbon-price`             | `carbon-price`, 0 to 200 $ a ton in steps of 5    | From 18 $ on, gas is cheaper than coal and runs first. The users of the power pay the charge, and the state takes it in |
| `emission-limit`           | `limit`, 0 to 6,000 thousand tons in steps of 250 | Gas takes the place of coal until the limit is kept. The users pay for the dearer fuel, and the state gets nothing      |
| `support-for-sun-and-wind` | `support`, 0 to 60 $ for each MWh in steps of 5   | The state pays it for sun and wind power that is used, and the users pay less                                           |

- `values`: `peak` (1,000 MW), `coal-cost` and `gas-cost` in $ for each MWh (30 and 41), and `harm-per-ton`, the harm to others in $ for each ton of CO₂. Without it, harm is not shown. Name your source for it in the course, because estimates differ widely.
- Readings: `emissions` in thousand t a year, `yearly-cost` of fuel and new plants in million $, `bill`, what the users pay in $ for each MWh, `state`, its income in million $, below zero when it pays, `clean-share` in percent, `thrown-away` in thousand MWh, and `harm` in million $. A check can also read `limit-met`, which is `none` without a limit and true at once with the highest limit, so check the `limit` as well, and `coal-power` and `gas-power`, the average in MW.

A policy here changes which plant runs and who pays. It does not decide what is built: the learner does. Say so in a course on policy, because real firms answer to a price by building something else.

## Relays

On the `relay-panel`, relay A watches a line at its start and relay B half way. The learner sets `setting-a` and `setting-b`, the current that starts each one, 50 to 1,500 A in steps of 50, `dial-a` and `dial-b`, 0.05 to 1 in steps of 0.05, and the `fault`: `none`, `near` before relay B, or `far` behind it.

- `values`: `load-a` and `load-b`, what the customers draw (400 and 200 A), `near-fault` and `far-fault` (5,000 and 2,000 A), and `b-stuck`, 1 for a breaker that does not open. The page tells about the stuck one once it should have opened. `load-b` is never more than `load-a`, and `far-fault` never more than `near-fault`.
- Readings: `time-a` and `time-b` in s, `margin`, how much longer A waits, and `cleared`, when the current is cut off. A check can also read `opened` (`none`, `a`, `b` or `both`), `dark` (`none`, `half` or `all`), `is-selective`, true when only the right breaker opens, and `trips-by-itself`, true when one opens without a fault.
- A relay waits `dial` × 0.14 ÷ ((current ÷ setting)^0.02 − 1) seconds, and its breaker takes 0.1 s to open. For numerical relays, a margin of 0.3 s is usual.

At the start both relays have the same settings, so both breakers open for a fault behind B. Check `is-selective` with the fault there, because a fault before B needs no coordination. It is false when a relay also starts on a usual day.

## A line that is safe to work on

The `line-bay` has a `breaker` and `isolators` (each `closed` or `open`), `tags` (`off` or `on`) and a `ground` switch (`open` or `closed`). `measure` it with the `voltage-detector` for the `line-voltage`, 138 kV or 0. The learner needs the `hard-hat`, the `face-shield` and the `insulating-gloves` for all of it. Any other order than this one is refused and explained:

1. Open the breaker, and then the isolators.
2. Put on the locks and tags. The breaker cannot be closed any more.
3. Test that the line is dead. Only a test after the tags counts. Testing the live line first shows that the detector works.
4. Close the ground switch. Now `safe-to-work` is true.

The `line-voltage` is `none` again once the breaker or the isolators move, so check it in the `measure` step.

Back into service, it goes the other way: ground switch, tags, isolators, breaker.

## What it leaves out

- The frequency is the one after some seconds, when the turbines have answered. The swing before that, spinning reserve and the slow return to 60 Hz are missing. A real grid also has a limit on how fast a steam plant can go up or down.
- When supply and demand differ, every area makes up for its share, 70% of it in the city.
- The three lines are alike and lose nothing. Voltage and reactive power are not modeled.
- The battery of the grid board does not run empty.
- The region has one average day for the whole year. A dark week without wind is what makes a real grid without CO₂ hard, and it is not in here. Say so in a course.
- The old plants cost only their fuel and upkeep, and can run as little as needed.
- In real work, the system operator gives clearance before anyone opens a line, a crew works by a written order, and training is required by law. The line bay teaches the order of the steps and not the job. A course with it needs the safety sign-off of a trade course.

## Sources

- CO₂ from coal (2.31 lb/kWh) and gas (0.96 lb/kWh): [US Energy Information Administration, 2023](https://www.eia.gov/tools/faqs/faq.php?id=74)
- Prices of new plants, with a yearly share of 8% and their upkeep: 1,448 $/kW for sun, 2,098 for wind and 1,270 for batteries, taken as 4 hours: [EIA, Cost and performance characteristics](https://www.eia.gov/aeo/assumptions/pdf/elec_cost_perf.pdf)
- Limits of 59.3 and 60.7 Hz: [NERC, PRC-006-5](https://www.nerc.com/pa/Stand/Reliability%20Standards/PRC-006-5.pdf)
- Relay curve and margin: [Schneider Electric, Network Protection and Automation Guide, C1](https://www.se.com/ww/en/tools/npag-online-re14y/pdf/C1-Overcurrent_Protection_for_Phase_and_Earthfaults.pdf)
- Order of work on a line: [OSHA, 29 CFR 1926.961](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.961)
- Demand, sun and wind over the day, fuel costs, and the 400 MW for each Hz are round numbers of our own.
