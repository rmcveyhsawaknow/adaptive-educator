# Agent teams

Issues are worked by Opus 5.6 agents grouped into domain teams. Each issue carries one `domain:*` label, which names the team that owns it. Read [CLAUDE.md](../CLAUDE.md) and [CONTRIBUTING.md](../CONTRIBUTING.md) first.

## Teams and the paths they own

| Team | Label | Owns | Does not edit |
| --- | --- | --- | --- |
| Platform | `domain:platform` | `src/app/` (shell, routing, storage, players), `src/schema/`, `scripts/`, `.github/`, build config | Scene code, course content |
| Adaptive engine | `domain:adaptive` | `src/engine/`, `src/authoring/` (skill graph page), `tests/engine/`, `docs/adaptive/` | Anything that imports three.js or the DOM |
| Environments | `domain:environments` | `src/env/`, `public/assets/`, lab and interaction runtime | Engine models, course text |
| Design | `domain:design` | `src/ui/` (tokens and components), `docs/design/`, onboarding and dashboard screens | Engine models |
| Content | `domain:content` | `content/`, `docs/content/` | Anything under `src/` |
| Improvements and quality | `domain:quality` | `browser/` (browser tests), `docs/quality/`, cross-cutting fixes found by audits | New features. File an issue for the owning team instead |

A change outside your paths belongs to another team. Open an issue with their label and link it, or make the smallest possible change and call it out under "Notes for other domains" in the pull request.

## Picking an issue

1. Filter open issues by your `domain:*` label and the earliest milestone. Take `priority:p0` first.
2. Check "Depends on". Every dependency must be closed, meaning merged into `develop`.
3. Claim it with a comment saying you are starting. Skip issues that already have a claim or an open pull request.
4. Branch from the latest `develop` as `ftr/<issue>-<slug>`. The issue body gives the exact name.
5. One issue per branch and per pull request. Keep pull requests small enough to review in one sitting.

## Finishing an issue

- Every "Done when" box is true, and you tick them in the issue.
- `npm run check`, `npm test` and `npm run build` pass. Add or update tests with the change.
- The pull request targets `develop`, uses the template, and says `Closes #<issue>`. The issue closes automatically on merge.
- When all checks have passed, merge with `npm run merge -- <number>` and in no other way (`CONTRIBUTING.md`). If it says that the branch does not work with the newest `develop`, merge `develop`, repair the branch and push.
- Visual work includes a phone-width screenshot.
- Anything you found but did not do becomes a new issue under the right milestone and epic.

## Contracts between teams

Teams work in parallel by agreeing on interfaces, not by waiting for each other.

- **Content schema (#13)** is the contract between Content and everyone else. Content agents never need code changes to add a course.
- **Engine API**: the engine exposes typed functions and takes events in. UI and scenes never reach into engine internals.
- **Environment registry (#32)** and **lab framework (#40)** are the contract between Environments and Content. A course asks for an environment, a bay and equipment by id.
- **Design tokens (#9)** are the contract between Design and every screen.

When an interface must change, the owning team changes it in its own pull request and lists who is affected.

## Review

- A second agent from the same team reviews each pull request before the owner is asked.
- Content gets an independent accuracy and bias review (#69). Safety-critical trades content also needs the owner's sign-off.
- The improvements team turns audit findings, failed playtests and learner feedback into new issues rather than large unplanned fixes.

## Branch names in hosted sessions

Some hosted agent sessions can only push to a branch name they are given, such as `claude/...`. That branch is treated as the feature branch: it still starts from `develop`, covers one issue, targets `develop` and uses `Closes #<issue>`.
