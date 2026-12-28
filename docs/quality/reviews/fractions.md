# Review of Fractions

- Verdict: passed
- Fingerprint: adad6c214b06e9a3
- Reviewed: 2026-12-27
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again. This includes the lengths of the strips and the 25 wrong typed answers that get their own feedback
- [x] Every standard named is taught and tested, and quoted only where its license allows. 4.NF.A.1, 4.NF.A.2, 4.NF.B.3, 5.NF.A.1 and 5.NF.A.2
- [x] Reading level, text length and new words fit the age band. Grade 0 to 1.4 by Flesch-Kincaid, with formulas left out. The limit is 3
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Three questions for each of the four skills
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D. In the study nook
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| `lessons/make-parts-match`, Egypt | Three fourths was the example, but it had a sign of its own. Now 5/8 | Fix first | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/48#issuecomment-8129795099) |
| `lessons/which-is-more` and the assessment | The signs >, = and < were hardly taught and never asked for | Fix first | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/48#issuecomment-8129795099) |
| `lessons/make-parts-match`, ruler | Eighths were too small to count | Fix first | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/48#issuecomment-8129795099) |
| `labs/match-the-strips` | Could not be finished, because a step had no matching action | Fix first | [#168](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/168) |
| `labs/make-a-border` | The strips did not have the color in their name. Now strips A to D | Fix first | [#180](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/180) |

## Not checked

- The classroom, as the other place for this course.
- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- The last part of the long OpenStax page was not read.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-28: `course.json` now gives the reason why the course has no study model, which is right, and names two people who use what the course teaches. Both fit the course.
