# Accessibility audit

State on 2026-12-27, for issue #66. The aim is WCAG 2.2 level AA. The app has a page for learners about this at `#settings=accessibility` (`src/app/screens/accessibility.ts`). Change both together.

**Result.** The automated checks find no violations on any screen that exists. An agent checked keyboard use, zoom, text spacing and high contrast mode in Chromium, and fixed what it found. **No person with a disability and no real screen reader has tested the app.** Do not claim conformance before that has happened.

## What was checked

| Check | How | Result |
| --- | --- | --- |
| Automated WCAG 2.2 A and AA rules | axe on every screen, lesson step, question and stage of a lab, in light and dark, with normal and more contrast | Passes. Runs in CI |
| Keyboard: everything can be reached, in order, with a visible focus that nothing covers | A script pressed Tab through every screen, in 3D and flat view, and looked at each stop | Passes |
| Zoom to 400% (320 by 256 px), with the largest look and wide text spacing | Script on every screen | Passes after a fix. Runs in CI |
| High contrast mode of the device | Pictures of the lesson, assessment and flat view, looked at one by one | Passes after three fixes. The three run in CI |
| Names and structure for screen readers | The accessibility tree of the lesson and assessment, read line by line | Passes after a fix. The names of formulas run in CI |
| Size of controls | `browser/ui-kit.spec.ts`, at 48 to 64 px. WCAG asks for 24 | Passes. Runs in CI |
| Flat view and the action list | `browser/flat-view.spec.ts` | Passes. Runs in CI |

## What was found

| Problem | Who it affects | State |
| --- | --- | --- |
| An answer such as ⅙ was named by its code, "\frac{1}{6}" | Screen reader users, in every math question | Fixed. School arithmetic is named in words |
| In high contrast mode the line of a fraction, the shaded parts of a bar and all progress were invisible | People who use high contrast mode, often with low vision | Fixed |
| At 320 px with wide text spacing, the page scrolled sideways, because the header, a long word in a heading or the list of paths was too wide | People who zoom in or change text spacing | Fixed |
| Zoomed to 400%, the lab notebook with a measurement in it was wider than the page | People who zoom in | Fixed |
| In flat view on a phone, Show in 3D and the thing in your hand cover parts of other things | People who tap the picture. The list of actions below has everything | Open, #169 |
| Formulas with commands outside school arithmetic, such as sums, keep the reading of the browser | Screen reader users in grades 9 to 12 | Open. A `math` step has `spoken` for this. Text and answers do not |

## What still needs a person

Track these on #1466. Until they are done, this audit is not finished.

1. NVDA with Firefox or Chrome on Windows, and VoiceOver on an iPhone: one lesson, one lab and one assessment.
2. Someone who works by switch or voice control, on the same three.
3. A learner with dyslexia or low vision, with their own settings.

For each, note what they tried, what stopped them and what they would change. Follow the rules for playtest notes in [triage.md](triage.md), and write nothing about the person.

## Keeping it this way

- Add each new screen to the list in `browser/accessibility.spec.ts`. Dashboards, setup and flat view have their own checks, because they need more data.
- Color, shading and shape can carry meaning only together with words. When a fill is the message, give it a system color under `@media (forced-colors: active)`.
- Do this audit again before each release. Read the accessibility tree and look at high contrast mode yourself. The automated rules missed the high contrast and zoom problems above.
