# Contributing

Work is planned as issues first, then built. The overall plan is in [docs/plan.md](docs/plan.md).

## Branches

```
ftr/<issue>-<slug>  →  develop  →  main  →  GitHub Pages
```

- `main` is what is published. It changes only through a release pull request from `develop`.
- `develop` is the integration branch. All feature work merges here through pull requests.
- `ftr/<issue>-<slug>` is one branch per issue, created from the latest `develop`. Example: `ftr/21-placement`.
- A fix that must go straight to `main` uses `hotfix/<issue>-<slug>` and is merged back into `develop` right after.

## Branch protection

`main` and `develop` are protected by the ruleset in [.github/rulesets/protect-main-and-develop.json](.github/rulesets/protect-main-and-develop.json): changes arrive only through a pull request with the CI check passing, and the branches cannot be force-pushed or deleted. Nobody bypasses it, because agent sessions act under the owner's login and a bypass for the owner would exempt them too.

To apply or update it, the owner opens Settings, Rules, Rulesets, New ruleset, Import a ruleset and picks that file. With the GitHub CLI signed in as the owner, the same is `gh api -X POST repos/rmcveyhsawaknow/adaptive-educator/rulesets --input .github/rulesets/protect-main-and-develop.json`.

## Issues

- Every change starts from an issue. Use the issue forms. Anyone can ask for a course or a study field with the [request form](.github/ISSUE_TEMPLATE/course-request.yml), or offer help with the [contributor form](.github/ISSUE_TEMPLATE/contribute.yml). To talk to the developer first, use [Discussions](https://github.com/rmcveyhsawaknow/adaptive-educator/discussions).
- Each issue has one `domain:*` label, a `type:*` label, a `priority:*` label and a milestone, and is listed in its milestone epic.
- Issues say what they depend on and what they unblock. Do not start one whose dependencies are still open.

## Pull requests

- Target `develop`, and name the issue with `Closes #<issue>`. A workflow closes the issue when the pull request merges, because GitHub only does that by itself for the default branch.
- Run `npm run check`, `npm run content:check`, `npm test`, `npm run build`, `npm run check:hosts` and `npm run e2e` before asking for review. CI runs the same.
- One issue per pull request.
- Merge into `develop` with `npm run merge -- <number>`, not with the button. Two pull requests can each pass their checks and still break `develop` together, for example when both add the same skill. The command tries the branch with the newest `develop` first and merges only if that works. It takes about 15 seconds and refuses a pull request whose checks have not all passed. `npm run merge -- <number> --try` does the same without merging.

## Privacy

The app collects nothing and contacts no other host. Read the [privacy baseline](docs/privacy.md) before storing data, adding a link or adding a dependency that uses the network.

## Licenses

Code is MIT and content is CC BY 4.0. Read the [licensing policy](docs/licensing.md) before adding anything you did not write.

## Releases

See [docs/release.md](docs/release.md).

## Wiki

The wiki is written in [docs/wiki](docs/wiki). A workflow copies it to GitHub after each merge into `develop`, so change it there and not in the wiki. Lists, numbers and pictures of study models are filled in by `scripts/build-wiki.ts`. Pictures of the app are taken with `npm run wiki:pictures`: run it again when a screen or a room changes a lot. When the order of work changes, update `docs/wiki/Roadmap.md` in the same pull request.

## Community board

`scripts/board-rules.ts` sorts every issue for the [community board](docs/community-board.md) and the audience pages of the wiki. Add a line there when you add a milestone.

## Agents

Agent teams follow [docs/agents.md](docs/agents.md) and [CLAUDE.md](CLAUDE.md).
