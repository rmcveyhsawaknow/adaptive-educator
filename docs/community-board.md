# Community board

One backlog, sorted for different readers. `scripts/board-rules.ts` decides where each issue belongs. Two things use it:

- **The wiki**: [Community board](wiki/Community-board.md) and a page for each audience. `scripts/build-wiki.ts` fills in the numbers and lists.
- **A GitHub project** ([the board](https://github.com/users/rmcveyhsawaknow/projects/13)) with a tab for each audience. `scripts/project-board.ts` makes it and keeps it current, run by `.github/workflows/board.yml` after each merge into `develop`, after each release and once a day. Feedback does not wait for that: `.github/workflows/feedback.yml` adds an issue as soon as it gets the `feedback` label, whoever wrote it.

## One-time setup by the owner

1. Turn on Discussions: [Settings](https://github.com/rmcveyhsawaknow/adaptive-educator/settings), Features, Discussions. The app, the forms and the wiki link to it.
2. [Make a classic token](https://github.com/settings/tokens/new?scopes=project&description=Adaptive%20Educator%20community%20board) with only the `project` scope. A fine-grained token cannot change the projects of a person. The token can change all projects of the owner and nothing in any repository. Give it an end date and replace it before then.
3. [Save it as a repository secret](https://github.com/rmcveyhsawaknow/adaptive-educator/settings/secrets/actions/new) named `BOARD_TOKEN`. Never put it in an issue, a file or a chat.

The next merge into `develop` makes the board and sets it to public. Without the token the workflow does nothing. To show a new board in the repository, open the [Projects tab](https://github.com/rmcveyhsawaknow/adaptive-educator/projects), choose Link a project and pick it, once. The token cannot do that.

## Fields

| Field | Says | Comes from |
| --- | --- | --- |
| Stage | Planned, being checked, ready for release or done | State and `review:*` labels |
| Kind | Goal, course, or the part of the project it belongs to | `type:epic`, the title of a course and `domain:*` labels |
| Level | Grade band | The course, or the end of its title |
| Subject | What it teaches | The course, its milestone or a list of numbers |
| Industry | The industry it leads to. Empty for fundamentals | Its milestone or a list of numbers |
| Horizon | When someone who learns this now can start work | Level and subject |
| When | Now, next or later | Its milestone, and the exceptions named in the [roadmap](wiki/Roadmap.md) |

**Horizon is a rule and not a forecast.** It counts from the level to work at about age 21: grades K-2 within 20 years, 3-5 within 15, 6-12 within 10. Trades in high school and courses after grade 12 are within 5. What the evidence says about each stretch of time is on [The next 20 years](wiki/The-next-20-years.md), with its limits.

**Stage moves to Done when an issue closes.** Most issues close when their pull request merges. A course issue stays open for the review, and says "Ready for release" once it has `review:passed`. After a release, `scripts/close-released.ts` reads which courses are in the public app and closes their issues. An issue with `review:needed`, `review:changes` or `needs-owner` stays open. To keep a course issue open after a release, replace `review:passed` with one of these.

There are no dates on the board, because the project promises none.

## When something changes

- **A new milestone:** add a line to `MILESTONES`. Until then its issues say Later, and the workflow warns.
- **A new course:** name it `Course: Title (grades 6-8)`, or `(college and career)`. Give it an industry in `INDUSTRIES` if its milestone has none. If the finished course has another title than its issue, add it to `ISSUE_OF` in `scripts/wiki-status.ts`. The [status page](https://github.com/rmcveyhsawaknow/adaptive-educator/wiki/Status) of the wiki lists the courses without an issue.
- **The order of work:** change `docs/wiki/Roadmap.md` and `MILESTONES` together.
- **A view:** add it to `VIEWS`. The script makes missing views, and replaces one that has another grouping than `VIEWS` says. To renew a view after a change of its filter or fields, delete its tab. Tabs with other names are left alone, such as the owner's own Feedback tab.

Fields changed by hand on the board are overwritten. The name, text and visibility of the board are not.
