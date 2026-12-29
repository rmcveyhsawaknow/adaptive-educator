# Review of Energy, environment and the price of carbon

- Verdict: changes needed
- Fingerprint: 219c358ce4f39332
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [ ] Every fact was found in its cited source, and every link opens. All six sources opened and were read. Five of the six quotations are word for word. Four statements go beyond or against their cited source: the gas emission rate in `t-harm`, the 3% history and the "more than half" sentence in `money-later-is-worth-less`, and the dividend claim in `who-pays`. They are in the table below
- [x] Every answer, wrong option, number and lab range was worked out again. Every present value, every harm figure and every example number was recomputed. The lab was played to 100%, and each expected reading was also recomputed from `planYear` in `src/env/rigs/grid.ts`. Three listed wrong answers do not match the mistake their feedback names, and one example figure is off by \$0.50
- [x] Every standard named is taught and tested, and quoted only where its license allows. Energy Literacy `EL-5` ("Energy decisions are influenced by economic, political, environmental, and social factors", read at the 2017 source) is taught in all five lessons and tested in all three parts. O\*NET `19-3011.00` names the job the course leads to. No standard text is copied
- [x] Reading level, text length and new words fit the age band. Flesch-Kincaid 3.0 to 4.4 by file, far below the limit of 10 for college and career. `npm run content:lint -- the-price-of-carbon` reports nothing to improve. About a dozen sentences run 25 to 33 words, above the usual 20
- [ ] People, places, jobs and examples are fair and varied, taken together. Nobody is named or pictured, so nothing is unfair. But every institution, number and setting is from the United States, and the guide asks each course for at least one example from outside it
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no hazards and the lab has none to have
- [ ] Assessment items cover every skill at three difficulties, and none gives away another. Five items per skill, difficulties 2.7, 3.2, 3.2, 3.7, 3.7, which is right for year 14. No item gives away another. Two items repeat a lesson item rather than ask something new
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Every wrong option carries feedback, every typed answer has `mistakes`, and no text judges the learner
- [x] The whole course was finished in 3D. Every lesson, the assessment and the three examples open with no console error, and the lab was played from the first step to the last in the grid control room
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. The lab works in the flat view by Tab and Enter, and the sliders by the arrow keys. The four tables carry every figure a question needs in their `alt`, their text is 30 units tall in a drawing 640 wide, and nothing is cut off or overlapping
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. The four pictures are our own, built from the same table shape. Quotations are short and attributed

## Found and fixed

Nothing was fixed here: the reviewer does not fix, so that somebody has checked the fix. These go to the author on [#639](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/639).

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| `assessments/the-price-of-carbon-check.json`, `t-harm` | "0.96 tons of carbon dioxide for each megawatt-hour", cited to `eia-kwh`. EIA FAQ 74 gives natural gas 0.96 **pounds** per kilowatthour, which is 0.435 metric tons for each megawatt-hour. The rate is 2.2 times too high, the answer should be about \$33 million rather than \$73 million, and the wrong answer 76 rests on the same rate. The course's own planner and lesson 1 use 0.435 and 1.05 correctly | Stops release | not yet |
| `lessons/money-later-is-worth-less.json`, step `omb` | "down from the 3% used for twenty years before it" is not in `omb-a4`. That page gives only the 2023 update, from 2.0% down to 1.1%, and never mentions 3% or any earlier estimate | Stops release | not yet |
| `lessons/money-later-is-worth-less.json`, step `omb` | "That one change raised the published harm of a ton by more than half" is in neither source. The EPA report publishes no 3% value and compares no old figure with a new one. It lists five things that changed at once: socioeconomics, the climate module, the damage functions, Ramsey discounting and risk aversion. Inside the report the step from 2.5% to 2.0% is \$120 to \$190 | Stops release | not yet |
| `lessons/who-pays.json`, step `money` | "Most families then get back more than the price took from them" is not in `rggi-72` or `crs-compare`. CBO, which is not cited on this step, describes lump-sum payments but estimates no such share. This is one side of the live argument told as a fact | Stops release | not yet |
| `lessons/who-pays.json`, steps `passed-on` and `share`; `lessons/money-later-is-worth-less.json`, step `omb`; `t-who-sets` | "The budget office" means the Congressional Budget Office in one lesson and the Office of Management and Budget in another. A learner reads them as one office. "The agency" is likewise EIA in `costs-that-fall-on-others` and EPA everywhere else | Stops release | not yet |
| `lessons/who-pays.json`, step `worked` | The equal cheque of \$420 is larger than the \$300 that an average household pays, and it is said to come "out of the money" those households pay. An equal share of what households pay cannot be more than the average payment, so "the average household is \$120 ahead" cannot follow | Stops release | not yet |
| `examples/which-plant-tonight.json` | The `familiar` figure stays at \$30 while the charge rises, and `better` is `less`, so the familiar way shows as the cheaper one at \$20, \$50 and \$80. A utility that ran coal and ignored the charge would pay \$51, \$82.50 and \$114 for the megawatt-hour it ran | Stops release | not yet |
| `examples/which-plant-tonight.json`, `says` at \$50 | "Running coal would cost \$17 more for each megawatt-hour". It is \$17.50: \$82.50 against \$65.00 | Stops release | not yet |
| `the-price-of-carbon-check.json`, `t-fix-tons` and `t-rate-effect` | `t-fix-tons` asks again what `what-fixed` (lesson 4) and `recall-cap` (lesson 5) ask, and its right option states the answer. `t-rate-effect` is `what-moves` (lesson 2) with a new cover story: two numbers differ, the rate explains it | Stops release | not yet |
| `pv-math` (lesson 3), `t-pv` and `t-breakeven` | Three listed wrong answers do not come from the mistake their feedback names. 10 years gives \$4,100, not 4000; 50 years gives \$22 million, not 21; and no named mistake gives 5600 for `t-pv` (20 years gives \$5,400, simple interest \$5,000) | Stops release | not yet |
| `examples/what-the-fleet-costs.json` | No setting where the familiar way does as well, which the guide asks for. A \$0 harm figure would tie. At \$250 a ton, "nearly caught up with the diesel bill" is \$30 million against \$38 million | Can wait | not yet |
| `examples/how-much-comes-back.json`, `says` at \$150 | "these households are still \$50 down" repeats the number the page already shows and reads aloud. `which-plant-tonight` likewise puts \$2 and \$17 into `says` | Can wait | not yet |
| `examples/which-plant-tonight.json` | Gas at 0.4 tons and \$45 for each megawatt-hour, where the lesson and the region planner use 0.435 tons and \$41 for the same thing. Made-up numbers are allowed, but not two sets for one technology in one course | Can wait | not yet |
| `course.json`, source `omb-a4` | The title given is not the document's. The file is "Current and Historical Estimates of the Social Rate of Time Preference", November 9, 2023, and it is not Circular A-4 itself | Can wait | not yet |
| `lessons/costs-that-fall-on-others.json`, step `price` | "about 1.05 tons" is metric tons, which the text does not say. A US reader who takes a short ton gets 1.155 and \$219 of harm, not \$200 | Can wait | not yet |
| `lessons/two-ways-to-put-a-price-on-carbon.json`, step `rggi`; `who-pays`, step `money` | "Ten states in the northeast" is right in number, and two of the ten, Maryland and Delaware, are usually called mid-Atlantic | Can wait | not yet |
| `t-share`, `explanation` | "regressive" is a new word, used once, neither explained in the sentence nor bold, in a place a learner reads after answering | Can wait | not yet |
| `who-pays.json`, item `leakage`, `explanation` | "one of the strongest arguments against a price that one country sets alone" is a judgement with no source, in a course that is otherwise careful to let both sides speak | Can wait | not yet |
| `labs/two-plans-for-one-region.json`, step `set-harm` | The harm line stands at the work table, not at the planning desk, and the `goal`, which is all an `independent` learner reads, does not say so | Can wait | not yet |
| `who-pays.json`, step `money` | "Others cut taxes with the money, which does less for the lowest incomes and more for investment" is CBO's point, and `cbo-tax` is not among the sources of that step | Can wait | not yet |
| Whole course | No example from outside the United States, which the guide asks of every course. The EU emissions trading system or Canada's federal price would fit the lesson on the two tools | Can wait | not yet |
| Several lessons | About a dozen sentences of 25 to 33 words, above the usual 20 for this band. The longest are in `who-pays` and `how-sure-is-that-number` | Can wait | not yet |
| Whole course | No agency is named: EPA, EIA, OMB, CBO and RGGI are all "the agency", "the budget office" or "ten states". A learner cannot reach the source from the text | Can wait | not yet |

What was checked and is right, because past reviews found mistakes of this kind:

- **Quotations.** Word for word in their source: "the monetary value of the net harm to society from emitting a metric ton of that GHG" (EPA, executive summary); "are recommended for agency use in regulatory analyses produced during the years specified in the Appendix" (OMB); "is a policy tool that provides a financial incentive to reduce GHG emissions" and "is a policy tool that creates a cap on GHG emissions from selected emission sources" (CRS IF11103); "would consume a greater share of income for low-income households than for higher-income households" and "a carbon tax would tend to increase the cost of producing goods and services" (CBO); "sold for \$35" and "generated \$642 million for states to reinvest in strategic programs" (RGGI, 72nd auction, June 5, 2026).
- **Figures from sources.** EPA table ES.1 in 2020 dollars: \$120, \$190, \$340 for 2020 and \$140, \$230, \$380 for 2030, at 2.5%, 2.0% and 1.5%. EIA FAQ 74: coal 2.31 pounds for each kilowatthour, which is the 1.05 metric tons of the lesson. RGGI: \$35, 18,349,699 allowances, \$642 million, ten participating states. OMB: 2.0%. Every source title and date in `course.json` matches its document except `omb-a4`.
- **Present values.** \$1,000 at 2% and 5%: 820, 614; 372, 87; 138, 8, over 10, 50 and 100 years. 5,000 ÷ 1.02^20 = 3,365, so \$3,400. 8,000 ÷ 1.02^30 = 4,417, so \$4,400. 60 ÷ 1.02^35 = 30.0. 120 ÷ 1.02^50 = 44.6 against a wall of \$40 million, and 27.4 at 3%.
- **The lab.** Played to the end, score 100%, 18 steps. Every expected reading comes out of the region planner: 5,093 thousand tons and \$28.5 for each megawatt-hour with no policy; 2,496 thousand tons and \$125 million to the state at \$50 a ton; \$34.9 and the limit kept at 2,750 thousand tons; 1,019 thousand tons, 65% without CO₂ and \$194 million of harm with 600 MW of sun, 600 MW of wind and the \$50 price. The \$968 million the feedback names is the reading at the start, and the switch at "about \$18 a ton" is where 30 + 1.05r meets 41 + 0.435r. No step is already right at the start: the planner begins at no policy, \$0, 6,000 thousand tons, 0 MW and the marker at 0.
- **Balance.** Both sides are given on all three disputes: whether the published harm is too high or too low, what a price does to households, and whether tons fall or move abroad. No sentence of the five lessons reads as advocacy for or against pricing carbon.
- **Examples.** Three industries, each used once: government, environment and climate, energy and utilities. All arithmetic in all twelve settings checks out.

## Not checked

- The sources were read through a tool that fetches and sums up pages, not in a browser. The EPA report is 120,000 characters and the tool read the first 100,000, so a sentence in the last sixth of it could still bear on the two findings about the 3% history.
- No economist has read the course.
- The course has no museum wing and no shared item bank, so nothing outside the fingerprint needed checking except the four pictures in `media/`, which were checked.
- No learner has tried the course. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

None.
