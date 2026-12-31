# Review of Forces at work

- Verdict: passed
- Fingerprint: e65fdad56c9fb3ab
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/218#issuecomment-8159861928

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. See the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/218#issuecomment-8134626689)
- [x] Every answer, wrong option, number and lab range was worked out again. Including the pulls and times on the ramp and the steps of the helmet
- [x] Every standard named is taught and tested, and quoted only where its license allows. MS-PS2-1, MS-PS2-2 and MS-PS2-5
- [x] Reading level, text length and new words fit the age band. Grade 1 to 3 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Nothing in the labs can hurt. The advice on magnets and helmets matches its sources
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                              | What was wrong                                                   | Level     | Fixed in                                                              |
| ---------------------------------- | ---------------------------------------------------------------- | --------- | --------------------------------------------------------------------- |
| Lab "More pull, more mass"         | Run 3 and the design counted without the weight on the cart      | Fix first | [#400](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/400) |
| Same lab, names                    | "Cart, 0.5 kg" and "Weight, 0.5 kg" read badly and could mislead | Fix first | [#400](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/400) |
| Same lab, step 'slow-angle'        | The result of the lab was hidden in a long instruction           | Can wait  | [#400](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/400) |
| Lesson "It pushes back"            | The source never named the soft zone of a car                    | Can wait  | [#400](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/400) |
| Sample answer in "Uneven pressure" | It stated facts without a source                                 | Fix first | [#993](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/993) |

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No teacher has read the course.
- No person who tests helmets has looked at the helmet model.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- The study model of a bike helmet came in with [#537](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/537), before the recheck. The verdict is in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/218#issuecomment-8161030811).
- 2026-12-28: two industry examples. Nothing else has changed. Every number was worked out again, and each was tried with the keyboard on a phone screen.
- 2026-12-29, [#993](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/993), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd): floors in the check and a new open question ([#987](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/987), [#988](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/988)). The lessons and the check were played in 3D and flat. No safety text changed, so the sign-off stays. The OpenStax pages were replaced, and each new page was opened. Two right facts go beyond the pages that they name. The new pages do not name iron. A page of the [University of Iowa](https://pressbooks.uiowa.edu/science-methods-iii/chapter/magnetism/) says that iron becomes magnetic near a magnet, which is why it is pulled. What a newton is was checked in [Wikipedia](<https://en.wikipedia.org/wiki/Newton_(unit)>). Naming these pages can wait.
- 2026-12-29, [#1041](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1041), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd): the task on the helmet counts 1 point instead of 3, and the floor of "Pairs of forces" is 0.18 of 4 points. Nothing else changed. The scoring code was run for this part. Two of the three helmet steps alone (0.67) no longer reach the floor. The whole task does, and so does one right answer, also with a hint (0.75). The check was played to the end in 3D and flat, and so was the task. No safety text changed, so the sign-off stays.
- 2026-12-31, [#1705](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1705), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd), not the author. Two new labs, "Design a bumper" and "Investigate a field", new questions on a net force and on a poor test, and one new question in the check. Every change was read, each number and answer was worked out again, and each reply was tested against its wrong answer. The changed lessons and the check were played with the keyboard in 3D and in flat view, and the lessons also on a screen 390 pixels wide. The changed labs were played in 3D and in flat view, and in code with wrong cards, in another order and with settings undone. The goal of a lab now names the order of its parts. Corrected before the merge: one answer was hard to read.
