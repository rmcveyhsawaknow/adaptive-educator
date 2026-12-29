# Review of The power grid

- Verdict: needs changes
- Fingerprint: c88fc2b1712da532
- Reviewed: 2026-12-29
- Reviewer: [Reviewer for college and career](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM), a Claude session and not a person. Not the author
- Owner sign-off: not needed. This is not a trades course, the lab has no hazards, and it uses the grid board, the relay panel and the study model only, not the yard or the line bay

## Points

- [x] Every fact was found in its cited source, and every link opens. All eight sources were opened and the sentences that carry each claim were read. The NERC balancing document is cited at its current address, because the earlier one answered with an error
- [x] Every answer, wrong option, number and lab range was worked out again. Every item was answered before the key was read, and the lab was played to the end
- [x] Every standard named is taught and tested, and quoted only where its license allows. O*NET 51-8012.00, Power Distributors and Dispatchers, whose tasks include rerouting power around a failed transformer or line, and Energy Literacy EL-4 with its concept 4.4, electricity as a carrier distributed to distant places. Both were read at their source. No standard text is quoted in the course
- [x] Reading level, text length and new words fit the age band. Flesch-Kincaid grade 2.8 to 5.0 by file, against a limit of 10 for college and career
- [x] People, places, jobs and examples are fair and varied, taken together. No person is named or pictured; the work shown is a control desk, a planner, a line crew and a utility; the three industry examples are manufacturing, software and a utility. Nothing takes a side on a policy dispute
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The lab has no hazards: nothing is touched that could hurt a learner, and the live yard is not used
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Six items for grid structure, six for balance, five for protection, each skill at 2.4, 2.9 and 3.4, with a floor of 0.25 for each. The numbers in the assessment differ from those in the lesson items
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Every wrong option and every entry in `mistakes` was worked out to see which slip leads there
- [x] The whole course was finished in 3D. Six lessons and the lab, with the scene showing
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. Six lessons, the lab and the assessment including the task at the model, driven by focus and Enter or Space. All five pictures were rendered and measured: text, `alt` and body agree and nothing is cut off
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. The quotations are short and attributed; the five pictures are our own. No third-party asset is used, so no entry was needed

The fingerprint covers the course folder. This course has no museum wing and uses no shared item bank, so nothing outside the folder had to be checked.

## Found and fixed

Everything below was found by this review and fixed by the author before the verdict.

| Place                                                                                                                         | What was wrong                                                                                                                                                                                                                 | Level         | Fixed in       |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | -------------- |
| lessons/planning-the-day.json `worked`                                                                                        | The example added the whole output of the plants to the lines instead of what each area had to spare, did not meet its own demand, and called a plan unsafe that the grid board treats as safe                                 | Stops release | before release |
| lessons/how-a-blackout-spreads.json `cascade`, media/cascade.svg                                                              | The three lines that sagged into trees were given as 16:05 to 16:09. In the report they tripped between 15:05 and 15:42; 16:05 is the overload trip that began the cascade                                                     | Stops release | before release |
| lessons/how-a-blackout-spreads.json `causes`                                                                                  | The fourth cause was given as the utility ignoring its neighbours. The report names the reliability organizations failing to give real-time diagnostic support                                                                 | Stops release | before release |
| course.json source `nrc-transformer`                                                                                          | Titled "Fire Protection Guide for Transformers". The document is "Aging of Safety Class 1E Transformers in Safety Systems of Nuclear Power Plants", NUREG/CR-5753                                                              | Stops release | before release |
| labs/a-day-at-the-control-desk.json `hold-n1`, `no-overload`                                                                  | Both passed with a dark grid, and the N-1 step was already true when the learner reached it. The lab now pins the hydro plant first, and the end state is held by `stays`                                                      | Stops release | before release |
| media/cascade.svg                                                                                                             | Every line of text ran outside the picture and was cut off at both edges                                                                                                                                                       | Fix first     | before release |
| course.json source `nerc-balance`                                                                                             | The address answered with an error. Replaced by the current one, where all four quotations stand word for word                                                                                                                 | Fix first     | before release |
| lessons/from-plant-to-socket.json `why-high`                                                                                  | The 5% loss was given as the average of 2018 to 2024. The page says 2018 through 2022                                                                                                                                          | Fix first     | before release |
| lessons/how-a-blackout-spreads.json `shedding`                                                                                | 59.3 Hz was called the lowest point for most of the Eastern and Western grids. The standard asks for a steady value between 59.3 and 60.7 Hz, with Quebec at 59.0                                                              | Fix first     | before release |
| lessons/from-plant-to-socket.json `classes`, media/classes.svg                                                                | The first voltage class was given as 34.5 to 115 kV. The energy department's table runs to 138                                                                                                                                 | Fix first     | before release |
| lessons/when-something-fails.json `trip`, item `pressure-relay`                                                               | The relay's place and the claim about the arc were put on a source that says neither. The lesson now follows the guide, which lists a rapid pressure rise relay that "provides alarm/trip in the event of transformer failure" | Fix first     | before release |
| lessons/supply-meets-demand.json `day`                                                                                        | The body spoke of two curves; the picture is a table of rows                                                                                                                                                                   | Fix first     | before release |
| labs/... `a-margin`, lessons/when-something-fails.json `worked`, media/relay.svg                                              | The course asked for 0.3 s of margin while its own source asks for more than 0.35 s                                                                                                                                            | Fix first     | before release |
| labs/... `log-peak`, `log-relays`, goal                                                                                       | Told the learner to "measure" the board; the room offers "Read the board with the data logger"                                                                                                                                 | Fix first     | before release |
| assessments/the-power-grid-check.json `check-cascade`                                                                         | A wrong answer of 900 had feedback about splitting over two lines, which gives 750                                                                                                                                             | Fix first     | before release |
| assessments/the-power-grid-check.json                                                                                         | A learner could pass with no right answer about grid protection. Each of the three skills now has a floor                                                                                                                      | Fix first     | before release |
| lessons/supply-meets-demand.json `freq-make-up`, lessons/inside-a-substation.json `turns-ratio`, examples/shave-the-peak.json | Feedback that did not name the mistake, and a saving of two fifths called a quarter                                                                                                                                            | Can wait      | before release |
| lessons/supply-meets-demand.json `secondary`                                                                                  | "Balancing authority" was used before it was explained                                                                                                                                                                         | Can wait      | before release |

Two points can wait and do not hold up the course. They are on the issue:

- In the lab, a learner who brings the hydro far below what the N-1 step needs reaches part 3 with no line over its limit, so that step passes without work. On the intended path the cross line sits at 109% and the step bites. A pinning step at the start of part 3, like the one part 2 now has, would close it.
- The worked example in "Planning the day" gives its cross line as 400 MW, while the grid board in the lab has 200. The example says its numbers are made up.

## Not checked

- The sources were read through a tool that sums up pages, not in a browser. The long PDFs, the 2003 report, the transformer study and the NRC guide, were read in parts: the sentences behind each claim, not the whole document.
- No person who works on a control desk or in protection has read the course, and no learner has tried it.
- The study model has a review of its own. This review checked only that what the course says about the model matches the model's file.
- The screen reader pass is still open, as issue #42 says.

## Later changes

- 2026-12-29, after the review: `stays` was set on the lab's steps `line-out` and `late-hour`, and `stays: false` on `set-hour`, `set-hydro`, `hold-60` and `hold-n1`, which the board changes again later. This follows the rule in #1040 that a lab must not end while a drawing was changed after its step. Nothing else changed.
- 2026-12-29: A second review by the [Claude session that reviews courses](https://claude.ai/code/session_012bX6k6N6oe8vCGCFrG5A6s), which did not write the course and is not a person. It found two numbers that stop a release (how long the power was out in 2003, and how long a new transformer takes) and six points to fix first. The verdict is back to “needs changes” until they are fixed. See the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/615#issuecomment-8182038963).
