# Adaptive Educator

A static, browser-only adaptive learning app built with Vite, strict TypeScript and three.js, published to GitHub Pages. Plan: `docs/plan.md`. Team rules: `docs/agents.md`. Branching: `CONTRIBUTING.md`.

## Commands

```sh
npm ci
npm run dev      # local server
npm run check    # type check
npm test         # unit tests (Vitest, tests/**/*.test.ts)
npm run content:check   # validate content/ (docs/content/schema.md)
npm run content:new     # start a course from templates (docs/content/authoring.md)
npm run content:lint    # compare courses with the authoring guide
npm run content:coverage # skills that have no course yet
npm run content:states  # what is still missing in the facts about each US state (docs/content/states.md)
npm run content:old     # state facts older than a year, and with -- --links the links that no longer open
npm run standards:gaps  # the ledger: what every state standard still needs, -- de math 4 prints one list, --missing says what each course lacks (docs/quality/closing-gaps.md)
npm run content:schema  # rewrite the JSON Schema files after a schema change
npm run e2e      # browser tests (Playwright, browser/*.spec.ts), see docs/quality/browser-tests.md
npm run build    # type check and production build into dist/
npm run build:preview # build of the next release for testing, see docs/release.md
npm run build:portable # build that opens from a folder, see docs/offline.md
npm run check:assets # model sizes, scene budgets and license entries
npm run check:reviews # which courses and study models have passed their review, see docs/quality/content-review.md
npm run check:hosts  # after a build: no new outbound hosts
npm run check:size   # after a build: download budgets, see docs/quality/performance.md
npm run wiki:pictures # take the pictures of the app for the wiki again (docs/wiki/)
npm run labs:pictures -- <course>.<lab> # take the picture of a lab for the Labs page, after a change of the lab, its model or its room
npm run board    # sort the issues on the community board, needs BOARD_TOKEN, see docs/community-board.md
npm run format   # Prettier
npm run merge -- <number> # merge a green pull request into develop, see CONTRIBUTING.md
```

## Layout

- `src/engine/` adaptive logic. Pure TypeScript. No three.js, no DOM, runs in Node for tests.
- `src/env/` three.js environments, interaction and labs. Loaded on demand.
- `src/app/` shell, routing, storage and players. To add a screen, see `docs/app-shell.md`. `src/ui/` tokens and components.
- `src/schema/` content schema and validator. Import types only, so Zod stays out of the first load.
- `src/app/storage/` learner profiles and progress on the device. Use `openStore()`, and `EventLog.record()` for anything a learner does. Once a release is out, change a table only by adding a step to `migrations`.
- `scripts/` Node scripts behind the npm commands.
- `content/` course data validated against the schema. No code.
- `tests/` unit tests. `browser/` browser tests.
- `docs/` plan, decisions and guides.

## Rules

- Work one issue at a time on `ftr/<issue>-<slug>` from `develop`. Pull requests target `develop` with `Closes #<issue>`. Never push to `main` or `develop` directly.
- Stay inside your team's paths (`docs/agents.md`). File an issue for another team rather than editing its code.
- No server, no accounts, no personal data, no third-party scripts or trackers, and no new outbound network hosts. Learners include children. Follow and cite the rules in `docs/privacy.md`.
- 3D scenes follow `docs/design/art-direction.md` and build from `src/env/look/`. Screens follow `docs/design/flows.md` and use the tokens and components in `src/ui/` (`docs/design/design-system.md`).
- Keep three.js out of the first load. Import it only from `src/env/` behind a dynamic import.
- Every 3D interaction needs a keyboard path and must work in 2D mode. Respect reduced motion.
- Use relative URLs. The build must run from any sub-path.
- Content is original, cites its sources and names standards by code. Record every third-party asset and its license.
- Add tests with each change. Pin dependency versions exactly.
- Plain, concrete writing in docs and learner-facing text.
