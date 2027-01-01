# Privacy and child-safety baseline

Learners include children, so the app collects nothing. There are no accounts and no server. What a learner does stays in their browser. The owner set this direction on 2026-12-27, and the options that were weighed are recorded in [issue #12](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/12).

Every feature must follow the rules below. Cite them by number in issues and pull requests, for example "stores the plan on the device (P2)".

## Rules

| Rule | Requirement | How it is checked |
| --- | --- | --- |
| **P1** | **No accounts.** No sign-in, email address, password or age check that asks for a birth date. | Review |
| **P2** | **Learner data stays on the device.** Answers, scores, timing, strengths, interests, plans and preferences are stored only in the browser. The learner can export them to a file, import them and delete them. | Security policy, review |
| **P3** | **No personal data fields.** The app keeps a nickname, an avatar chosen from a set, an age band, goals, interests and learning preferences. An adult may add a ten-year age group (P13). It keeps the school grade given at setup only as the level where the work starts. There is no field for a real name, birth date, birth year, contact details, school, location or photo. The nickname prompt says not to use a real name. | Schema tests (#11) |
| **P4** | **Free text is never sent anywhere.** Written answers, notes and reflections are stored under P2 and are never added to a link or a feedback form. | Security policy, review |
| **P5** | **The app contacts only the site it was loaded from.** No third-party scripts, fonts, media, analytics, counters, error reporting or AI services. | Security policy, `npm run check:hosts` |
| **P6** | **No contact between users.** No chat, comments, shared rooms, leaderboards or public profiles. Classmates are simulated and are described as simulated. | `npm run check:hosts` rejects peer connections, review |
| **P7** | **No device sensors.** The app does not ask for the camera, microphone, location, contacts, Bluetooth or notifications. | Review |
| **P8** | **Links out are deliberate and carry no learner data.** A link opens only when the learner chooses it. It may carry the course, lesson and step, and nothing about the learner. Pages send no referrer. | Host list, review |
| **P9** | **Feedback warns first.** Feedback opens a public GitHub form. The app says it is public, shows everything the link carries, asks the learner to leave out personal details, and asks children to get an adult's help. | Review |
| **P10** | **No persuasion tricks.** No ads, purchases, streak penalties or nudges to keep a child in the app. | Review |
| **P11** | **Strengths are the learner's own.** Rankings and recommendations are shown only to the person using the device, are explained in plain language and can be reset. | Review |
| **P12** | **The privacy page stays true.** A change to what is stored or linked updates `privacy.html` in the same pull request. | Review |
| **P13** | **Age is a range, and nobody has to give it.** The app never asks for a birth date, a birth year or an exact age. See [Age and working years](#age-and-working-years). | `browser/age.spec.ts`, schema tests, review |

A recording at home is not part of the app, so P7 still holds. One lesson (`record-it-at-home` in `listen-ask-answer`) asks a grown-up at home to record a child reading aloud, on the family's own device. The app never gets the recording. Ryan allowed this on 2027-01-01, and [the writing guide](content/authoring.md#a-task-for-a-helper) says what such a lesson must tell the family.

## Age and working years

The fields and industries page sets the need for workers against the years in which a learner will work. It needs only a rough age for that, because the official projections cover ten years. These rules apply to that page and to any later feature that needs an age.

1. **Learners in school are not asked.** The age is worked out as a range of two years from the grade given at setup and the date of setup, both already saved. It is worked out each time it is shown, and it is not saved. Without the date, a grade saved two years ago would give the wrong age.
2. **An adult may pick a ten-year age group,** such as "30s". The question appears only on the page that uses it, and it has a Skip button. An adult's saved grade is 8 because work starts there, so it is never used as an age.
3. **The page works without an age.** It then shows the calendar years alone, and says nothing that a learner with an age would not also see.
4. **The age group is learner data (P2).** It is stored as one of the fixed groups, in the learner's preferences. It never appears in an address, a link, a print view's file name or a feedback form.
5. **It can be removed.** My data lists it, and the learner can change it to "Not given" there or on the page. Erasing the learner erases it too.
6. **It changes nothing else.** The age group is not used to rank strengths, to choose courses or to hide a field. Nobody is told that they are too old or too young for a kind of work.

The options that were weighed are on [issue #575](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/575).

## How the rules are enforced

1. **In the browser.** The build adds a content security policy to every page (`vite.config.ts`). The browser then refuses any script, request, image, font, frame or form that points to another host, even if code tries it. The policy does not cover links the learner follows.
2. **In CI.** `npm run check:hosts` reads the production build. It fails if a file names a host missing from [the lists](#adding-a-host), if a page has no security policy, if the policy allows anything but local sources, or if the code uses peer connections. CI and the release workflow both run it.
3. **In review.** The rules marked "review" cannot be tested by a script. The reviewer checks them.

The CI check does not inspect images, audio, fonts or WebAssembly files, and it cannot see a host name assembled from pieces at run time. The security policy covers both, because the browser blocks the request itself.

## Adding a host

Each entry gives the exact host name and the reason for it.

- **Links** are sites a learner can open by following a link, such as the source cited in a lesson. They are in `scripts/outbound-hosts/`, one file for each course or topic, such as `<course-id>.json` with `{ "www.example.org": "What it is, and what it is for." }`. The same host may be in two files. Older ones are under `links` in `scripts/outbound-hosts.json`. Do not add to that file, because every course would conflict there. Add these in the pull request that adds the link. Check that the page is suitable for children and does not require an account to read.
- **Identifiers**, under `identifiers` in `scripts/outbound-hosts.json`, are names that look like addresses but are never requested, such as XML namespaces.

There is no list for hosts the app itself may contact, because P5 allows none. Changing that needs the owner's decision on an issue.

## What the host sees

The app is served by GitHub Pages. GitHub [logs the IP address of every visitor](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) for security, whether or not they are signed in. The project does not receive those logs. The privacy page says this. A school that does not want even that can serve the build from its own network, because it runs from any path.

## COPPA

The [Children's Online Privacy Protection Rule](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule) covers commercial sites and online services that collect personal information from children under 13. It was amended in 2025, and most of the amendments had to be met by April 22, 2026. Personal information includes names, contact details, photos, voice, location, and persistent identifiers such as IP addresses. The amendments added biometric and government identifiers.

The [FTC's guidance](https://ftc.gov/tips-advice/business-center/guidance/complying-coppa-frequently-asked-questions) says that information an app keeps on the device and never transmits is not collected. That is why P2, P4 and P5 matter most: they keep the project from collecting anything that would call for parental consent. The FTC still recommends that sites for children post a privacy policy, which `privacy.html` does.

These would change the position, so each needs the owner's decision first:

- accounts, cloud sync or shared rooms (#65)
- analytics, a page counter or error reporting
- sending learner writing or speech to any service, including an AI service
- a feedback form that posts from inside the app

## FERPA

[FERPA](https://tech.ed.gov/files/2014/09/Student-Privacy-and-Online-Educational-Services-February-2014.pdf) protects education records, which are records about a student kept by a school or by someone acting for it. The project keeps no records and acts for no school, so it holds none.

A school can still create one. If a teacher collects exported progress files or printed reports, those may become education records that the school must protect. For that reason an export holds only what P3 allows, and the app never sends one itself.

## Limits of this document

This is a design baseline, not legal advice. It looks at US federal law only. State student-privacy laws and the rules of other countries have not been reviewed. A school that wants to require the app should do its own review.
