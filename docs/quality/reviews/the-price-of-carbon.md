# Review of Energy, environment and the price of carbon

- Verdict: changes needed
- Fingerprint: 62a900e098e87570
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM). Not the author
- Owner sign-off: not needed. This is not a trades course

This is the second pass. The first pass is in the history of this file. The author's fixes are in `bcae593`, on top of a merge of `develop`. Each point below was checked again against the files as they now stand; nothing was re-reviewed from scratch, but the whole course was read once more for anything the fixes broke.

## Points

- [x] Every fact was found in its cited source, and every link opens. The four statements that went beyond their sources are all gone: the gas rate in `t-harm` is now 0.435 metric tons for each megawatt-hour, which is EIA FAQ 74's 0.96 pounds for each kilowatt-hour (0.96 × 1,000 × 0.4536 ÷ 1,000 = 0.4354); the 3% history and the "more than half" sentence have been replaced; the dividend claim is now arithmetic. `omb-a4` was fetched again: it gives 2.0% for 2023 near term and 2023–2079, then 1.9% down to 1.1% for later year ranges, and nowhere says 3% or names any twenty-year history
- [x] Every answer, wrong option, number and lab range was worked out again. Every figure touched by the fixes was recomputed. One listed wrong answer still does not follow from the mistake its feedback names: `t-breakeven`, in the table below
- [x] Every standard named is taught and tested, and quoted only where its license allows. Unchanged since the first pass. Energy Literacy `EL-5` is taught in all five lessons and tested in all three parts; O\*NET `19-3011.00` names the job; no standard text is copied
- [x] Reading level, text length and new words fit the age band. `npm run content:lint -- the-price-of-carbon` reports nothing to improve. About a dozen sentences still run 25 to 33 words, above the usual 20
- [ ] People, places, jobs and examples are fair and varied, taken together. Nobody is named or pictured, so nothing is unfair. Still no example from outside the United States, which the guide asks of every course
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no hazards and the lab has none to have
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Still five items a skill at 2.7, 3.2, 3.2, 3.7, 3.7. The two items that repeated a lesson item have been replaced and the new ones ask something new: `t-fix-tons` asks what a plant short of allowances has to do, which neither `what-fixed`, `recall-cap` nor `who-sets-price` asks, and `t-rate-effect` asks what a present value means, which is not `what-moves` or `what-rate-does`. No option or prompt gives away another item
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Every wrong option carries feedback, every typed answer has `mistakes`, and no text judges the learner
- [x] The whole course was finished in 3D. Checked in the first pass. No lab or scene file changed since, except one sentence of the lab `goal`, so it was not played again
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. Checked in the first pass. No media file changed since
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. The four pictures are our own. Quotations are short and attributed

## Found and fixed

Nothing was fixed here: the reviewer does not fix, so that somebody has checked the fix.

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| `assessments/the-price-of-carbon-check.json`, `t-harm` | The gas rate was 0.96 tons for each megawatt-hour, 2.2 times too high | Stops release | `bcae593`. Now 0.435 metric tons, 400,000 MWh and \$190: 0.435 × 400,000 = 174,000 tons, × 190 = \$33,060,000, so 33 million. The wrong answer 76 is 1 ton for each megawatt-hour, as its feedback says |
| `lessons/money-later-is-worth-less.json`, step `omb` | "down from the 3% used for twenty years before it", which is not in `omb-a4` | Stops release | `bcae593`. The sentence is gone. What is left, "Its 2023 estimate of the social rate of time preference is 2.0%", is on the first page of `omb-a4` |
| `lessons/money-later-is-worth-less.json`, step `omb` | "That one change raised the published harm of a ton by more than half", in neither source | Stops release | `bcae593`. Replaced by "That is the rate behind the middle figure of \$190 for a ton put out in 2020", which is EPA table ES.1: 2020, 2.0%, \$190 |
| `lessons/who-pays.json`, step `money` | "Most families then get back more than the price took from them", an estimate nobody cited makes | Stops release | `bcae593`. Now "whoever uses less power than the average gets back more than the charge took", which is arithmetic, not a finding, and takes no side. See the note below about the condition it rests on |
| `lessons/who-pays.json`, steps `passed-on` and `share`; `lessons/money-later-is-worth-less.json`, step `omb`; `t-who-sets` | "The budget office" was CBO in one lesson and OMB in another; "the agency" was EIA in one place and EPA elsewhere | Stops release | Mostly `bcae593`: CBO, OMB, EIA and EPA are all named where the first pass asked, and `share`'s "the same office" now follows a named CBO. **Still stands** in two places: the lab `goal` says "the agency estimate at a rate of 2 percent", with no agency named anywhere in the lab, and `recall-three` in `money-later-is-worth-less` asks why "the agency" publishes three numbers, in the one lesson whose named agency is OMB. The hint in `how-sure-is-that-number` reads "the agency" too, but that step names the EPA two lines above |
| `lessons/who-pays.json`, step `worked` | An equal cheque of \$420 against an average payment of \$300 | Stops release | `bcae593`. Now a \$260 cheque, with part of the money kept for programs, so the cheque is below the average payment: 300 − 260 = \$40 behind, 260 − 180 = \$80 ahead, and a much larger user further behind. The three lines, the answer and the problem agree |
| `examples/which-plant-tonight.json` | `familiar` stayed at \$30 while the charge rose, so the familiar way looked cheaper and `better: less` was wrong | Stops release | `bcae593`. All eight numbers check out with coal at \$30 and 1.05 tons and gas at \$45 and 0.435 tons: \$0 → 30 and 30; \$20 → 51 and 51 (gas 53.70, so "within \$3"); \$50 → 66.75 and 82.50 (a gap of 15.75, so "about \$16"); \$80 → 79.80 and 114. The familiar way is never cheaper, so `better: less` is now honest, and \$0 is a setting where both ways tie |
| `examples/which-plant-tonight.json`, `says` at \$50 | "\$17 more", when it was \$17.50 | Stops release | `bcae593`. The numbers changed with it: 82.50 − 66.75 = 15.75, and the text says "about \$16" |
| `the-price-of-carbon-check.json`, `t-fix-tons` and `t-rate-effect` | Both asked again what a lesson item or a recall check asks | Stops release | `bcae593`. `t-fix-tons` now asks what a plant short of allowances does, and its right option states the action, not the reason. `t-rate-effect` now asks what a present value means: 9,000 ÷ 1.02^40 = \$4,076, which is \$4,100 to the nearest hundred, so the figure in the prompt is right. Neither prompt or option names another item's answer |
| `pv-math` (lesson 3), `t-pv` and `t-breakeven` | Three listed wrong answers did not come from the mistake their feedback names | Stops release | Two of three in `bcae593`: `pv-math` now lists 4100 for "it is 20 years, not 10" (5,000 ÷ 1.02^10 = 4,102), and `t-pv` lists 5000 for simple interest (8,000 ÷ 1.6 = 5,000 exactly). **Still stands** for `t-breakeven`: the listed 22 carries "Check the rate: it is 2 percent, not 2.5", but 60 ÷ 1.025^35 = \$25.3 million, so that mistake gives 25. 22 is 2% over 50 years (60 ÷ 1.02^50 = 22.3); 3% over 35 years gives 21 |
| `examples/what-the-fleet-costs.json` | No setting where the familiar way does as well | Can wait | `bcae593`. A \$0 setting was added, where both ways read 38. The other three check out at 120,000 tons: 50, 60.8, 68. "Nearly caught up with the diesel bill" at \$250 is still \$30 million against \$38 million, which is a stretch, and "well over half as large again as the diesel" at \$190 means 22.8 against 38 |
| `examples/how-much-comes-back.json`, `says` at \$150 | Repeated the number the page already shows | Can wait | `bcae593`. Now "still a little down". `which-plant-tonight` still names \$3 and \$16 in `says`, but those are gaps between two readings, not a reading the page prints |
| `examples/which-plant-tonight.json` | Gas at 0.4 tons and \$45, against 0.435 tons and \$41 in the lesson and the region planner | Can wait | Half in `bcae593`: the tons now agree at 0.435. The fuel is still \$45 here against \$41 in the planner, so coal and gas cross at about \$24 a ton in the example and about \$18 in the lab |
| `course.json`, source `omb-a4` | The title given is not the document's | Can wait | **Still stands.** `course.json` was not touched. The file was fetched again: it is "Current and Historical Estimates of the Social Rate of Time Preference", November 9, 2023, listed under Circular No. A-4 but not Circular A-4 itself |
| `lessons/costs-that-fall-on-others.json`, step `price` | "about 1.05 tons" did not say metric | Can wait | `bcae593`. Now "about 1.05 metric tons" |
| `lessons/two-ways-to-put-a-price-on-carbon.json`, step `rggi`; `who-pays`, step `money` | "Ten states in the northeast", two of them usually called mid-Atlantic | Can wait | Half in `bcae593`: `who-pays` now says "the Northeast and mid-Atlantic". **Still stands** in `two-ways-to-put-a-price-on-carbon`, step `rggi`: "Ten states in the northeast" |
| `t-share`, `explanation` | "regressive" is a new word, used once, unexplained | Can wait | **Still stands** |
| `who-pays.json`, item `leakage`, `explanation` | "one of the strongest arguments" is a judgement with no source | Can wait | `bcae593`. Now "a common argument" |
| `labs/two-plans-for-one-region.json`, step `set-harm` | The `goal` did not say where the harm line stands | Can wait | `bcae593`. The `goal` now says the harm line lies on the work table |
| `who-pays.json`, step `money` | The sentence about cutting taxes is CBO's point, and `cbo-tax` is not among the step's sources | Can wait | **Still stands.** The step still cites only `rggi-72` and `crs-compare` |
| Whole course | No example from outside the United States | Can wait | **Still stands** |
| Several lessons | About a dozen sentences of 25 to 33 words | Can wait | **Still stands** |
| Whole course | No agency is named | Can wait | Mostly `bcae593`, with the two places named in the agency row above |
| `lessons/who-pays.json`, step `money`, and `t-design` | "whoever uses less power than the average gets back more than the charge took" holds only when the whole of the money is returned. The worked example on the next step keeps part of it for programs, so there a household paying \$290, below the \$300 average, is behind. "Uses less power" also stands in for the whole charge, which the step before says reaches food and bus tickets too | Can wait | New in this pass. Not yet |
| `t-harm`, wrong answer 174 | The tons are 174,000, and the question wants millions of dollars, so "these are the tons, not the dollars" fits only a learner who also reads the tons in thousands | Can wait | New in this pass. Not yet |
| `lessons/money-later-is-worth-less.json`, step `omb` | Both halves are true, but set side by side they read as cause: the EPA chose its own 1.5%, 2.0% and 2.5% in the 2023 report, and OMB's 2023 estimate is the same 2.0% rather than the source of it | Can wait | New in this pass. Not yet |

What was checked again in this pass, beyond the points above:

- **The merge.** `npm run -s content:check` passes for all 257 courses, and `npm run -s content:lint -- the-price-of-carbon` reports nothing to improve. `develop` moved outbound hosts into `scripts/outbound-hosts/`, and `bcae593` moved this course's two hosts into `scripts/outbound-hosts/the-price-of-carbon.json`. All six source hosts are registered: `www.energy.gov`, `www.whitehouse.gov`, `cbo.gov` and `www.eia.gov` in `scripts/outbound-hosts.json`, `www.congress.gov` and `www.rggi.org` in the new file. No new host.
- **Arithmetic the fixes touched.** 0.435 × 400,000 × 190 = 33.06 million; 9,000 ÷ 1.02^40 = 4,076; 5,000 ÷ 1.02^10 = 4,102 and ÷ 1.02^20 = 3,365; 8,000 ÷ 1.02^30 = 4,417 and 8,000 ÷ 1.6 = 5,000; 60 ÷ 1.02^35 = 30.00; the eight figures of `which-plant-tonight` and the four of `what-the-fleet-costs`; 300 − 260 and 260 − 180 in the worked example of `who-pays`.
- **Nothing else changed.** The diff of `bcae593` touches nine course files, this record and the two host files. No other course text moved, and the three difficulties, the `passScore`, the parts and the item counts of the assessment are as they were.

What was checked in the first pass and not again, because nothing in it changed: the quotations word for word, the EPA table ES.1 figures, the RGGI auction figures, the present values in the lab, the lab played to 100%, the flat view and the keyboard path, the `alt` text of the four pictures, and the balance of the five lessons.

## Not checked

- `omb-a4` was fetched again for this pass, through a tool that fetches and sums up pages, not in a browser. The EPA report was not read again: the \$190 at 2.0% for 2020 rests on the first pass, which read the first 100,000 of its 120,000 characters.
- The lab was not played again. Only one sentence of its `goal` changed, and no scene or rig file changed.
- The course was not opened in 3D or in the flat view again in this pass.
- No economist has read the course.
- No learner has tried the course. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

None since `bcae593`.
