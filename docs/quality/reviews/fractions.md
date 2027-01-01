# Review of Fractions

- Verdict: passed
- Fingerprint: f59bdf5208405a10
- Reviewed: 2026-12-31
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again. This includes the lengths of the strips and the 25 wrong typed answers that get their own feedback
- [x] Every standard named is taught and tested, and quoted only where its license allows. 4.NF.A.1, 4.NF.A.2, 4.NF.B.3, 5.NF.A.1 and 5.NF.A.2
- [x] Reading level, text length and new words fit the age band. Grade -0.4 to 2.1 by Flesch-Kincaid, with formulas left out. The limit is 3
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Three to six questions for each of the four skills
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D. In the study nook
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                      | What was wrong                                                       | Level     | Fixed in                                                                                          |
| ------------------------------------------ | -------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------- |
| `lessons/make-parts-match`, Egypt          | Three fourths was the example, but it had a sign of its own. Now 5/8 | Fix first | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/48#issuecomment-8129795099) |
| `lessons/which-is-more` and the assessment | The signs >, = and < were hardly taught and never asked for          | Fix first | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/48#issuecomment-8129795099) |
| `lessons/make-parts-match`, ruler          | Eighths were too small to count                                      | Fix first | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/48#issuecomment-8129795099) |
| `labs/match-the-strips`                    | Could not be finished, because a step had no matching action         | Fix first | [#168](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/168)                             |
| `labs/make-a-border`                       | The strips did not have the color in their name. Now strips A to D   | Fix first | [#180](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/180)                             |

## Not checked

- The classroom, as the other place for this course.
- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-28: `course.json` now gives the reason why the course has no study model, which is right, and names two people who use what the course teaches. Both fit the course.
- 2026-12-29: recheck of the changes made for [#363](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/363). Reviewer: [Review health, energy and economics courses](https://claude.ai/code/session_012bX6k6N6oe8vCGCFrG5A6s), a Claude session and not a person. Not the author.
  - What was checked: the new lessons "Wholes and parts together" and "From the ruler to a sum", the changed steps in the other lessons, the lab "Make a border that fits" and the five new test questions.
  - Every new number, answer, hint and wrong answer with its own feedback was worked out again. The four ruler pictures match their numbers. No fault was found.
  - The whole course was played again in 3D, and in flat view with the keyboard only. Both labs ended with 100 percent. In the border lab a wrong strip and a wrong marker were tried in flat view. The lab does not finish while the wrong strip is on the card.
  - A learner who misses every question on unlike fractions now gets 11 of 17, which is 65 percent and below the pass mark of 70.
  - The two standards pages were opened. The course no longer cites OpenStax.
  - In the lab the ruler still says the length. That is fine now, because the lesson before it has the learner read rulers.
  - Still open, and can wait: three lessons take 11 minutes, and the aim is at most 10.
- 2026-12-29: Rechecked by the [Claude session that reviews courses](https://claude.ai/code/session_012bX6k6N6oe8vCGCFrG5A6s), which is not the author and not a person: the test now needs at least one right answer in each skill, and two “Think about it” questions show a model answer. Their numbers were worked out again. Nothing else changed. The whole course was played again in 3D, and in flat view with the keyboard.
- 2026-12-29: Rechecked after the fixes for [#971](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/971) by the [Claude session that reviews courses](https://claude.ai/code/session_012bX6k6N6oe8vCGCFrG5A6s), which is not the author and not a person: both labs have a new order of steps, and nothing else changed. They were played to the end in 3D, and in flat view with the keyboard. In “Make a border that fits” strip B was laid before strip A, strip D was tried as the last strip, and the border was measured with a strip too many and with one missing. The lab takes A and B in any order, refuses D with a reason, and does not end until the border is 5 inches. In “Match the strips” the two-thirds strip was covered first. The two-thirds strip was also measured against the one-half strip. This reads right and does not end the lab, and the step now says which strip to take in the hand.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. The last story takes away, 2 1/4 minus 1 2/3, and the story that adds is an extra question. The numbers and the wrong answers were worked out again. Every change was read. The changed lessons and tests were played in 3D and in flat view with the keyboard on a desktop, and the pictures of the new steps were looked at.
- 2026-12-31, [#1636](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1636), rechecked by the Quality team, not the author. More of grade 4 math for Delaware and Texas. New steps and questions in three lessons and the test. The changed lessons and the test were played in flat view with the keyboard on a desktop. Every change was read, every new number, answer and reply to a wrong answer was worked out again, and the new pictures were looked at. The summary of the test names the right number of questions now.
- 2026-12-31, [#1636](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1636), second round, rechecked by the Quality team, not the author. New: a picture, two questions in “Add and take away equal parts”, and two questions in the test. The lab “Match the strips” says to look at both strips first. The changed lessons and the test were played in flat view with the keyboard on a desktop, the lab in 3D, too. Every change was read, every new number, answer and reply to a wrong answer was worked out again, and the new pictures were looked at.
