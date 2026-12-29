# Review of the need claims

What the fields page says about how much people are needed: the data in `content/need/`, the texts of `content/fields/` and `content/industries/`, and the words of the page. Rules for the data: [need.md](../../content/need.md).

- Verdict: passed. No number is wrong. The findings are filed as issues
- Reviewed: 2026-12-29, for [#584](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/584)
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author

## Points

- [x] Every source was opened, and its number, period and place compared. Read through a tool that sums up pages and answers from stored copies
- [x] Surveys, industry studies and projections are labeled on the page, with their years, place and source. See the first finding for the word "official"
- [x] The page puts no pressure on a learner. It says "Pick what you care about. Need can change, and so can you.", and that a projection can be wrong
- [x] A missing number is said in words, so it does not look like low need
- [x] No promise of a job or of pay. Pay is the middle value, and the page says that half earn less
- [x] The texts about jobs use "you", name no gender, and show a day of work at three levels in each field

## What was compared

| Data                     | Rows | Result                                                                                                                                          |
| ------------------------ | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `us-occupations.json`    | 147  | All match: people in 2025 and 2035, change, pay, openings and usual schooling. From Tables 1.2 and 1.3 and the Occupational Outlook Handbook |
| `us-industries.json`     | 38   | All match. From Tables 2.1, 2.3, 2.5, 2.6 and 2.11                                                                                              |
| `world-and-studies.json` | 15   | All numbers, years and places match                                                                                                             |
| `long-range.json`        | 9    | All numbers match                                                                                                                               |

The rows were typed from the opened pages into a list, and a script compared the list with the files. Some pages give the change only in whole percents or not at all. There it was worked out from the two numbers of people.

## Found

| Place                                                          | What was wrong                                                                                      | Level     | Issue                                                                       |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------- |
| "How sure is this?" and the labels of five world records       | Estimates by agencies, and one scenario, are called a count or projection by a statistics office | Fix first | [#1193](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1193) |
| "Later" for construction and civil engineering in the US       | The view speaks of the time after 2035, but its reason ends in 2033                                 | Fix first | [#1193](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1193) |
| `world-skills-gap` and `more-people`                           | Three sentences differ a little from their source                                                   | Can wait  | [#1194](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1194) |

## Not checked

- No labor economist or career adviser has read the page.
- The page was read as text and code. Its look and its use by keyboard belong to its own tests.
- The numbers change each September. This review covers the projections for 2025 to 2035, as read in December 2026.
