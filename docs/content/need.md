# The need data

How many people work in a job or an industry, how that is expected to change, and what moves it later. The format is in [fields.md](fields.md). The page and the engine show these numbers, and children may choose by them, so each one is read at its source.

| File                                  | What it holds                              | Refresh                                           |
| ------------------------------------- | ------------------------------------------ | ------------------------------------------------- |
| `content/need/us-occupations.json`    | US jobs by SOC code, 2025 to 2035          | Each year, when BLS publishes (27 August in 2026) |
| `content/need/us-industries.json`     | US industries by NAICS code, 2025 to 2035  | Same                                              |
| `content/need/world-and-studies.json` | World figures, surveys and studies         | Each year, with the file above                    |
| `content/need/long-range.json`        | Drivers after the ten years, as directions | Each year, with the file above                    |

## Refresh it

1. Open [the BLS tables](https://www.bls.gov/emp/tables.htm). Table 1.2 has every occupation, and tables 2.1 and 2.11 have the industries. The sheet behind them is easiest to work with.
2. Replace all rows of a table together, and change `from`, `to`, `payYear` and the `accessed` dates. Never mix two releases in one table, because growth is compared with all jobs over the same years.
3. BLS gives people in thousands. Write them in full.
4. Table 1.2 is cut off for tools that read only part of a page. Rows for health support, construction, repair, production and transport were read from the Occupational Outlook Handbook, one page for each job. Such a row names its own source.
5. Handbook pages round the change to a full percent. Work out the decimal from the two counts and say so in `note`.
6. Where BLS gives openings only for a group of jobs, leave `openings` out and say so in `note`.
7. Open every link in the other two files again. Look for a newer edition, and check that the sentence behind the number is still there.
8. Run `npm run content:check` and `npm test`. The check compares each percentage with its two counts. It fails on a number without a source or period.
9. Ask for a review by an agent who did not enter the numbers.

## Rules

- **Count and projection** are only for statistical offices. What an international agency worked out is an `estimate`. A number that holds only if countries take extra steps is a `scenario`. A survey is an opinion. A study by an industry says so, because the industry wants workers.
- **No number for a year that nobody projects.** Such a reason becomes a driver with a direction.
- **Growth and openings are different things.** Give both, or say why one is missing.
- **Pay** is the US median of employees, without people who work for themselves.
- SOC codes in the [O\*NET](https://www.onetonline.org/) system lead to the knowledge and skills of each job. Those are for course authors and are not copied here.

## What the sources allow

Only facts and numbers are taken, in our own words.

| Source                                                                                                                                                                                                                              | Terms                                                                        | How it is used                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------- |
| US Bureau of Labor Statistics                                                                                                                                                                                                       | [Public domain](https://www.bls.gov/opub/copyright-information.htm)          | Tables of numbers                                             |
| US Census Bureau                                                                                                                                                                                                                    | Work of the US federal government                                            | Facts                                                         |
| International Energy Agency                                                                                                                                                                                                         | [CC BY 4.0 for reports](https://www.iea.org/terms), without the data annexes | Facts, with credit                                            |
| International Labour Organization                                                                                                                                                                                                   | CC BY 4.0, as printed in its 2026 brief                                      | Facts, with credit                                            |
| World Health Organization, UNESCO, United Nations, World Economic Forum, World Resources Institute, National Science Board, American Society of Civil Engineers, The Manufacturing Institute, Massachusetts Institute of Technology | Not checked, so treated as all rights reserved                               | Single facts with a link. No text, table or picture is copied |

## Known gaps

- World figures exist only for energy, health, teaching and farming. No agency counts engineers, technicians or scientists worldwide in one way.
- BLS has no projection for quantum work. The only figure is a share of job ads.
- Three industries have no figure of their own: defense, environment and climate, and media. Repair shops (8111) are missing under automotive, and insurance shows only the figure for banks and insurers together. The BLS industry sheet has them, but the page is cut off before those rows.
- Industry figures count employees. People who work for themselves are a separate line at BLS, 9.8 million in 2025.
- Public water works, public schools and public hospitals are inside the figure for state and local government.
