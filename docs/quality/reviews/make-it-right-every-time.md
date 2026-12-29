# Review of Make it right every time

- Verdict: passed
- Fingerprint: 1c104e4e1b56f41a
- Reviewed: 2026-12-29
- Reviewer: [Reviewer for field and industry courses](https://claude.ai/code/session_012bX6k6N6oe8vCGCFrG5A6s), a Claude session and not a person. Not the author
- Owner sign-off: missing. The [safety list](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/625#issuecomment-8198169576) waits for the owner

## Points

- [x] Every fact was found in its cited source. Read through a tool that sums up pages, see “Not checked”. See the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/625#issuecomment-8186439035)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. O*NET 51-9023.00, 51-9041.00 and 19-4099.01
- [x] Reading level, text length and new words fit the age band. Grade up to 6.0 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Protective clothing comes before the press, and the press has to be off before the lab ends
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Five to seven questions for each of the three skills
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                                     | What was wrong                                                                                                    | Level         | Fixed in                                                                |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------- |
| `gowning.svg`, `review.svg`, `settings.svg`                               | Words were cut off or lay on top of each other                                                                    | Stops release | [#1306](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1306) |
| Test, `check-health`                                                      | A supervisor decided about a person with an open cut. The rule names the corrected condition or medical personnel | Stops release | [#1306](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1306) |
| Lesson items `apparel-why` and `speed-effect`                             | The feedback said that a face mask is enough against dust, and that speed does not change hardness                | Stops release | [#1306](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1306) |
| Lab `a-batch-of-tablets`                                                  | A sample that was never tested could be released, and model steps did not have to hold                            | Fix first     | [#1306](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1306) |
| Two examples on the press and the weighing                                | The method did not give the numbers shown                                                                         | Fix first     | [#1306](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1306) |
| Lesson `release-reject-or-find-out-why`, lab goal, model task of the test | The technician released the batch, and two steps did not have to hold                                             | Fix first     | [#1341](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1341) |

The changed places were checked again. See the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/625#issuecomment-8201141465). An earlier review, made from the author's own session, found and fixed more. It is in the [history of this file](https://github.com/rmcveyhsawaknow/adaptive-educator/commits/develop/docs/quality/reviews/make-it-right-every-time.md).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No link was tried in a browser.
- No person who works in the field and no teacher has read the course, and no learner has tried it yet.

## Later changes

None.
