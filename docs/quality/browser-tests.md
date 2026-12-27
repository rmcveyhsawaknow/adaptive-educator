# Browser tests

`npm run e2e` runs every `browser/*.spec.ts` in Chromium, once as a desktop (1280 by 800) and once as a phone (Pixel 7). CI runs it on every pull request, split over several machines (`browser-part` in `.github/workflows/ci.yml`). The check "Browser tests" passes when every part has passed. On your own computer, run `npx playwright install chromium` once first.

The command starts two servers itself:

- The **production build** on port 4173, with its content security policy. `page.goto('/')` opens it.
- The **development server** on port 5183. `openFixture(page, 'name.html')` opens a test page from `browser/fixtures/`. These pages can import from `src/` and never ship.

## Writing a test

Import `test` and `expect` from `./helpers`, not from Playwright. That version also fails a test when the page throws an error or asks another host for anything (rule P5 in [privacy.md](../privacy.md)).

| Helper | Use |
| --- | --- |
| `keepFrames(page)`, `countColors(canvas)` | Check that a scene draws something. Call `keepFrames` before opening the page. A blank scene has one color, and a real one has many |
| `controlClock(page)` | Make animation repeatable. Call it before opening the page, call the function it returns once the page is ready, then advance time with `page.clock.runFor(ms)`. The clock belongs to the browser context, so use a new context to compare two runs |
| `disableWebGL(page)` | Act as a device without WebGL |

Use the clock instead of waiting for a fixed time. Tests are not retried, so a test that fails sometimes is a bug to fix.

Every new scene needs a test that it draws, and a test that its content is reachable without WebGL.

## Versions

`@playwright/test` is pinned to 1.63.0 because hosted agent sessions have the matching browser installed and cannot download another. Check that before raising it.

Tests use software WebGL. They show that a scene works, not how fast it is. See [performance budgets](performance.md).
