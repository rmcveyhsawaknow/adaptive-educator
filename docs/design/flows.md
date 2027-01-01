# Learner journey and wireframes

How a learner gets from a first visit to a running plan, and what every screen shows on the way. It covers issue #8 and feeds the design system (#9), the app shell (#10), onboarding (#18) and the dashboard (#19).

The wireframes fix layout, order and wording intent. They do not fix color, type or the look of the 3D rooms. Those come from #9 and #30.

## The journey

```mermaid
flowchart TD
  W[Welcome] --> P[Grade, nickname and avatar]
  W -->|progress file| T
  P --> I[Interests]
  I --> S[Learning space]
  S --> C[Placement: one subject]
  C --> T[Today: the plan]
  C -->|skip| T
  T --> K[Course]
  K --> L[Lesson]
  L --> B[Lab]
  B --> A[Assessment]
  A --> T
  T -->|short checks, first week| C
  A -.every answer.-> G[Strengths]
  G --> H[Pathway]
  H -->|taster or follow| T
```

Setup has five steps: grade, nickname, goals, interests and space. Learners up to grade 5 skip goals, so they have four. It should take under three minutes on a phone. That is a target to test with people, not a measurement.

## Rules for every screen

1. **The look follows the age band. The difficulty follows the evidence.** An adult who reads at a second-grade level gets adult wording, adult pictures and second-grade skills.
2. **One main button per screen**, at the bottom, within reach of a thumb.
3. **Nothing is locked.** The app advises and the learner decides.
4. **Say why.** Every plan item, strength and pathway carries a reason.
5. **Text first, scene second.** Every screen can be used before 3D loads and when it never does.
6. **Anything can be read aloud** in every band. K-2 starts with narration on. When the text of a question may be too hard to read, the app asks "Would you like to hear this question?" with Yes, Always and No. It never says why. No counts until the end of the activity.
7. **No pressure.** No timers, streaks, points, leaderboards or red crosses.
8. **Plain words for errors.** Say what happened, whether progress is safe, and what to press.

## Age bands

|                    | K-2                  | 3-5                                       | 6-8                                    | 9-12                             | Adult                                  |
| ------------------ | -------------------- | ----------------------------------------- | -------------------------------------- | -------------------------------- | -------------------------------------- |
| Narration at start | On                   | Offered on every screen                   | Off, one tap                           | Off, one tap                     | Off, one tap                           |
| Smallest target    | 64 px                | 56 px                                     | 48 px                                  | 48 px                            | 48 px                                  |
| Body text          | 21 px                | 18 px                                     | 16 px                                  | 16 px                            | 16 px                                  |
| Text per screen    | One short sentence   | Two or three short sentences              | A short paragraph                      | A paragraph and a worked example | A paragraph, starting from a real task |
| Typing             | Never needed         | Optional                                  | Yes                                    | Yes                              | Yes                                    |
| Main tabs          | Today, Labs, Try, Me | Today, Courses, Labs, Strengths, Try-outs | Today, Courses, Labs, Strengths, Paths | Same as 6-8                      | Same as 6-8                            |
| Strengths          | Things done          | Three areas, no numbers                   | Ranked with confidence                 | Ranked, with evidence            | Ranked, next to baseline               |
| Pathways           | Try-outs             | Try-outs                                  | Suggestions                            | Suggestions and next steps       | Compare paths                          |

The learner can change the band under Look and wording in Settings without changing the level of the work.

## Choosing a learning space

- Setup shows both spaces as pictures of equal size, with neither picked in advance.
- The shared classroom always says that classmates are computer characters and that no one can see the learner. Children should never think they are with real people, or being watched.
- If the learner skips the question, private study is used because it has the least going on.
- The Space button in a lesson changes rooms without losing the learner's place. The same sheet has fewer classmates and flat view.
- The choice covers book work only. Trades, science, history and geography courses set their own place, as the environment registry (#32) describes.
- Private study can be adjusted for light, time of day and sound (#35).

## States

- **Empty** explains what is missing and gives one useful next step.
- **Loading** shows words and buttons first. Gray blocks stand only where content will appear. A loading scene never blocks reading.
- **Error** says what happened and whether progress is safe, then offers a way on. Losing 3D moves the learner to flat view at the same step.

## Screens

Phone frames are 360 by 640, the smallest size to support. Open an image to see it at full size.

### 1. Welcome

Route: `home`. Says what the app is, that it is free and has no account, and gets out of the way. It has one design for everyone because the age band is not known yet. When the device already holds learners, the same route shows who is learning.

- Start leads to the grade question.
- A progress file is previewed before it is saved. If the same learner is already here, the default keeps both.

![Welcome wireframes by age band](wireframes/01-welcome.png)

![Welcome states: empty, loading, error and others](wireframes/01-welcome-states.png)

### 2. Profile

Route: `onboarding`. Grade comes first, because it decides how every later screen looks and reads. Then a nickname and avatar. Learners from grade 6 up can add goals.

- The grade sets the age band and the starting level. Both are saved on the device, because each subject starts at the grade until its own check is done, which can take a week or more. An age or a birth date is never asked. See [decision 9](#9-whether-to-keep-the-grade).
- Kindergarten to grade 2 pick a friend, and its name becomes their nickname. No typing. A second fox is called Fox 2.
- The answers are kept in this tab until the last step, so a reload or the back button loses nothing. Only then is a learner made.
- Ready-made names come first, so a learner who cannot type can finish and fewer learners enter a real name.
- Goals change the weights in the plan. They never hide a course.

![Profile wireframes by age band](wireframes/02-profile.png)

![Profile states: empty, loading, error and others](wireframes/02-profile-states.png)

### 3. Interests

Route: `onboarding`. A quick pick of things to do, not job titles. It takes under a minute. The full interest inventory (#24) takes up to five minutes, so it arrives later as a plan item for grades 6 and up.

- K-2 picks up to three pictures. Older learners pick up to five activities.
- Picking nothing is accepted and gives a wider mix of try-outs. Next does this, so there is no second button for it.
- Adults are also asked what they already do. Those answers are saved with the interests.
- The options are in `src/app/screens/onboarding/options.ts`. From grade 3 up they cover all six interest types, so the engine can count them once it gives each one a profile.

![Interests wireframes by age band](wireframes/03-interests.png)

![Interests states: empty, loading, error and others](wireframes/03-interests-states.png)

### 4. Learning space

Route: `onboarding`. The learner chooses a shared classroom or a private study space for book work. See [Choosing a learning space](#choosing-a-learning-space).

- This choice does not affect labs, museums or historic places. The course decides those.
- The two pictures are taken from the real rooms. After a room changes, run `node docs/design/reference/rooms.ts`.
- Light, time of day and sound for private study are added with #35.

![Learning space wireframes by age band](wireframes/04-space.png)

![Learning space states: empty, loading, error and others](wireframes/04-space-states.png)

### 5. Placement

Route: `placement`. One subject is checked now and a plan follows straight away. The other subjects become short checks in the first week of the plan. Reasoning items for spatial, mechanical and procedural strength use pictures and narration, so reading level does not hold them down.

- `#placement` lists the subjects that have a check, with the next one on top: one that was begun, or else reading first. `#placement=<subject>` runs it. A subject without a check says so and starts at the grade.
- Skipping is always possible and costs nothing. The plan then starts at the grade and offers the checks one a day.
- Questions are read aloud by themselves unless the learner turns it off. Items that measure reading are not. For first words, only what to do is read.
- Pause is on every question. Kindergarten to grade 2 are offered a break after every five.
- A question whose picture does not load is replaced and does not count. After three in a row the check stops and can be carried on later.
- Without a voice on the device, the check asks whether someone is reading to the learner. Those answers count as read aloud.
- Every item offers a way to say it has not been learned yet, which gives cleaner evidence than a guess.
- No timer, no running score, and no right or wrong marks during the check.
- The result leads with what the learner can do and says how sure it is. The grade it matches is one tap away from grade 6 up, and is not shown to younger learners. The answers cannot be looked over, because the same questions can come again.

![Placement wireframes by age band](wireframes/05-placement.png)

![Placement states: empty, loading, error and others](wireframes/05-placement-states.png)

### 6. Plan

Route: `plan`. The home of a returning learner. It shows a small number of items, each with a reason, and one button that starts the next one.

- Labels from grade 6 up: Core is the baseline, Stretch is harder work in a strength, Try is something new. Grades 3-5 see the reason without the label, and K-2 sees it under the first activity and hears it from the listen button.
- Finishing the plan is a real end. There are no streaks, points or lost progress.
- Adults say how long they have. From grade 6 up, any item can be swapped, and the rest of the week is one tap away.
- Before there is a plan, Today leads to the placement check, or makes a plan from the grade.
- When the plan changes by itself, it says so and offers to put it back. A baseline item that is put back returns later.
- Below the plan stand up to six labs to try, three for K-2, each with its picture and reason (#1512). They are never labs of the plan that is on the page. They arrive a moment later, a lab opened from there leads back to Today, and "See all labs" opens the Labs page. They are there too before the first plan and after the last activity.

![Plan wireframes by age band](wireframes/06-plan.png)

![Plan states: empty, loading, error and others](wireframes/06-plan-states.png)

### 7. Course

Route: `course`. Every course has the same three parts in the same order: lessons, lab, assessment. The page names the place where the course happens. Without a course id, this route lists every course (#1399):

- Grades come first. The list starts at the learner's own grades, and at all grades for a guest or an adult.
- Then it sorts by subject, by industry or by interest. Interests are the fields of study, in the same groups as on Fields and industries.
- Groups are closed at first and say how many courses they hold, so a phone shows the choice and not hundreds of rows.
- The search looks at titles, summaries, activities, subjects, fields and industries.
- Coming back from a course finds the list as it was.

On the page of one course:

- Nothing is locked. Opening something early shows what is missing and lets the learner go on.
- A learner who already knows the material can take the assessment first.
- Trades courses always show that practice here does not replace supervised hands-on training.

![Course wireframes by age band](wireframes/07-course.png)

![Course states: empty, loading, error and others](wireframes/07-course-states.png)

### 8. Lesson

Route: `lesson`. The scene is on top and the reading panel below it on a phone, side by side on a wide screen. Text never floats over the scene.

- The panel works before the scene has loaded, and after it has failed.
- Two misses bring a different way in: build it, hear it, or see a worked example. More misses bring an easier question with a hint, then a worked example, then a lesson to go back to ([rules](../adaptive/lessons.md)).
- A lesson can end with a task that a helper checks, such as giving a talk ([decision 25](#25-where-a-helper-checks-a-task)). First the learner reads what to do and who may help. "My helper is here" opens a list for the helper to tick. When something is missing, the learner sees what, with a way back to the step that teaches it. "Keep it for later" leaves the lesson open. The page of the course says that it is not finished yet. When the family may say no, "Leave it out" finishes the lesson. It is then not among the things the learner did, and the page of the course says that it can be finished without the task.
- Pause, Space and Flat view are always in the same place. K-2 shows only Pause, and the other two are inside it.

![Lesson wireframes by age band](wireframes/08-lesson.png)

![Lesson states: empty, loading, error and others](wireframes/08-lesson-states.png)

### 9. Lab

Route: `lab`. The scene gets the most room. One step is shown at a time, with a tool tray. Moves work in two taps, tool then target, so nothing needs dragging or fast reflexes.

- Actions opens a list of every possible move. It is the keyboard, switch and screen reader route, and it drives the flat view.
- **The words over the scene (#1694).** The step, what just happened and what the lab says about the last try stand in the top left corner of the 3D view, so that nobody has to look away from the model. On a small screen they stand below the picture. While a study model runs, they say which step of its process it is at. The panel has the same words in full, so screen readers skip these.
- **Hide background (#1694)** takes the room away and leaves the things of this station in front of a plain wall. The choice is remembered, and it is in the settings too. It changes only the picture: the list of actions and the lab stay as they are.
- **Your goal (#1729)** stands closed under each step. It opens the goal again, with a button that reads it aloud, and stays open from step to step.
- An unsafe step pauses the scene, says what would happen in real life, and lets the learner fix it.
- Time is shown and stored. It does not lower the score, because rushing is unsafe in a shop.

![Lab wireframes by age band](wireframes/09-lab.png)

![Lab states: empty, loading, error and others](wireframes/09-lab-states.png)

### 10. Assessment

Route: `assessment`. Set in the same place as the course, with movement and sound turned down. From grade 9 up, trades assessments include a practical task scored from what the learner does.

- No timer. The learner can pause, go back and change answers.
- A low result is called not there yet. It names the gap and offers the shortest way to close it.
- Items that depend on pointing, such as hotspots, have a list version.

![Assessment wireframes by age band](wireframes/10-assessment.png)

![Assessment states: empty, loading, error and others](wireframes/10-assessment-states.png)

### 11. Strengths

Route: `strengths`. Ranks strengths and shows how sure the app is. The evidence is one tap away, and the learner can disagree.

- No rank appears until there is enough evidence.
- A wide band means unsure. A rank and its confidence are always shown together.
- K-2 sees things they have done. Grades 3-5 see three areas they are growing in. Ranks and estimates for K-5 are in the grown-ups page.
- Behavior, such as persistence or pace, is described and never ranked.
- From grade 6 up, strengths come in three groups: strong, not sure yet, and room to grow. Only the first is numbered. A subject shows how many of its basics are secure, up to the learner's grade.
- `#strengths=<strength>` shows where one comes from. `#strengths=grown-ups` is the page for grown-ups, linked from the K-2 and grades 3-5 screens.
- `#strengths=report` is a progress report to print or save as a PDF. It is made on the device, opens with what it cannot tell, and gives the reason for each strength, path and plan item. It never compares learners, and it says which basics are only assumed from the grade.
- `#strengths=portfolio` shows work to someone else: finished projects, passed labs and checks, skills and strong points. It prints like the report, holds a nickname and no other personal data, and says that it is not a certificate.

![Strengths wireframes by age band](wireframes/11-strengths.png)

![Strengths states: empty, loading, error and others](wireframes/11-strengths-states.png)

### 12. Pathway

Route: `pathway`. Recommendations toward a trade, a technical field or advanced study. They start in grade 6. Younger learners get try-outs with no matching.

- **Lab paths come first (#1515).** Up to six themes, each with a picture, how many labs are done and what the learner answered. Guests see them too, for grade 8.
- A lab path has a page of its own: a trade lab, a technical lab and a study lab about one thing. Each has the lesson and the course to go deeper, and safety work stands ahead of the lab that needs it. A lab leads back here.
- Once a lab is done, the page asks which kind the learner wants more of: like the trade lab, the technical lab, the study lab, or all the same. The answer can be changed or taken back. Up to grade 5 there are labs and no question.
- **Every choice of a path says what it means before it counts:** an answer here, Follow, Not for me, and Learn toward this. The dialog has four parts: now, the next ten activities, further on, and what stays. It is worked out from the learner's own plan. How it is worked out, and how choices add up, is in the [model](../adaptive/model.md#17-lab-paths-and-what-a-choice-means-1514).
- The first suggestions always include all three kinds, so a trade sits next to advanced study.
- Each path shows why it fits, what is still to build, a ten minute taster and real next steps.
- Not for me asks first, with room for a reason, and can be taken back on the page of the path.
- A path can have a project: a bigger job in several labs, one for each sitting. Each part shows its best result, the next one is suggested and all are open.
- Before there is enough evidence, the page leads to the interest questions and three tasters, one of each kind. The questions come one at a time and can be skipped or stopped.

![Pathway wireframes by age band](wireframes/12-pathway.png)

![Pathway states: empty, loading, error and others](wireframes/12-pathway-states.png)

### 13. Settings

Route: `settings`. Comfort settings first, then data. It opens from the avatar on every main screen. For grown-ups is an ordinary link, because there is nothing behind it that the learner may not see.

- My data lists everything stored, in plain words.
- Erase offers to save a progress file first.

![Settings wireframes by age band](wireframes/13-settings.png)

![Settings states: empty, loading, error and others](wireframes/13-settings-states.png)

### 14. State standards

Route: `settings`, page `states`. For parents and teachers. It shows how the courses fit the standards of one state, what is missing, and what the state tests. It covers issue #357, and #358 builds it.

- **The way in** is a button on the page for grown-ups and a line in Settings, which also works before anyone is set up. Nothing on Today, Courses or Paths leads straight here. The page [Standards and alignment](#17-standards-and-alignment) does.
- **Two lists** at the top: the state, and the grades. Both are native `select` elements with a visible label. The state starts empty and the grades start at All. They are not filled in from the learner.
- **The order below them** is coverage by subject, what the state tests, what it asks to graduate, the links to its department of education, and how we checked.
- **Four words** say how well something is covered: Covered, Partly, Not covered yet, Not checked. Each has its own icon shape. Not checked is never shown as zero. A subject whose standards we did not find on the state's pages says Not found instead. While any standard is not checked, a line above the subjects says that the comparison goes on.
- **A subject opens in place.** It lists the grades, then what is missing, then the courses that cover the rest.
- **A bar** for each subject runs to every standard of the state: solid for covered in full, upright bars for covered with a helper, striped for in part, empty for the rest. The same numbers stand below it in words, never as a percent.
- **What is left** opens below the subjects. It says by subject and grade how many standards need a deeper course, a new course, or something this state alone asks. Its file holds all states and is loaded only when somebody opens it.
- **Counts** are state standards that published courses teach and test, out of all state standards in that subject and grade. If the total is not known, the page gives no count and no word other than Not checked.
- **Every fact** has its official link and the day it was read. A fact that was not found says so. One read more than a year ago says that it may have changed. A test or rule that is about to change names the school year.
- **Words to keep:** no state has approved or endorsed this app, AI reviewers are not licensed teachers, and a result does not show that a child is ready for a state test. The line about teachers changes only once real teachers have checked the results (#359).
- **Screen readers:** choosing a state keeps the focus on the list, and a status line says that the results are ready. Subjects, tests and graduation are headings. On a wide screen the subjects are a table with row and column headings.
- **Printing** gives the chosen state with every subject open, the links written out and the dates.

The choice of a state says where a child may live, so it stays inside the open page (P2, P3):

- It is not in the profile, in progress files, or in any browser storage. Leaving the page forgets it.
- It is not in the address. An address stays in the browser history, and Report a problem copies the page name into a public form (P8, P9). The address is always `#settings=states`.
- All states come in one file. A file for each state would show the choice to the web host in its request (P5).
- The page never asks for the location (P7), and it does not suggest a state.
- Links go only to official pages and open when pressed. They name the state, as any link to it must, and carry nothing about the learner (P8).

![State standards wireframes](wireframes/15-state-standards.png)

![State standards: the way in, empty, missing fact, loading and error](wireframes/15-state-standards-states.png)

![State standards on a wide screen](wireframes/15-state-standards-wide.png)

![The bars, and what is left, on a phone](images/state-standards-what-is-left.webp)

The counts in the pictures are samples. The Texas tests and credits come from the [Texas Education Agency](https://tea.texas.gov/student-readiness-and-high-school/high-school-graduation-requirements), read on 27 December 2026, and so does the [change in 2027-28](https://tea.texas.gov/data-reports/student-assessment-overview/house-bill-8-student-assessment).

### 15. Fields and industries

Route: `fields`, in the Paths tab. `#fields=<field>` and `#fields=industry.<industry>` open one. It shows where learning leads: fields of study, the industries they are used in, how far the learner has come, and where people are needed. It covers issue #574. Platform builds it in #576 and #577.

**The map**

- **Tiles in groups**, such as Science or Build and power. A switch at the top changes between fields and industries. The order never changes, so a learner can find a field again under any overlay.
- **The list holds the same buttons in the same order**, with the reasons in words. The map is a layout of that list and not a drawing, so a keyboard and a screen reader get everything from either one. The choice of map or list is remembered.
- **Three views:** Names, My progress and Need. It opens on My progress, or on Names before anyone is set up. The view is not in the address.
- **Every field is always open.** Nothing is grayed out, locked or sorted to the bottom, in any view.

**Overlay 1: my progress**

- A bar shows the skills secured so far, out of the skills of the field's paths. The count is in the list and on the page of the field.
- **Fits you**, with a star, marks the strongest areas from the engine (#573). It appears only when there is enough evidence, and always with its reason one tap away. There is no mark for a poor fit.
- The fields that fit are also named in one line above the map, always with a trade, a technical field and advanced study when each has one that fits.

**Overlay 2: need**

- Two switches: US or World, and Now, 10 years or Later.
- **Now** shows how many people work in it. **10 years** compares its growth with all jobs: Faster, Average, Slower or Fewer jobs. **Later** gives only a direction: Rising, Steady, Falling or Not known. Each word has its own arrow.
- **No figure** is said in words. It never looks like low need.
- The star of Fits you stays on under Need, so both can be read together. There is no combined score.
- Growth and openings are different things, so the page of a field gives both. A small field can grow fast and still have few jobs.
- **Every number** has its source, its years and a label: official count or projection, estimate by an agency, survey, industry study, what could happen, or direction only. One tap explains the labels.

**My working years**

- A bar runs from this year to age 67. A solid part shows how far the official numbers reach, a line marks age 18, and the rest is an outline, because nobody has counted that far ahead. For most children the outline is nearly the whole bar, and that is the point.
- For a learner in school the age comes from the saved grade and says "about". An adult's saved grade is only where the work starts, so it never stands for an age.
- An adult may pick a ten-year age group on this page. It is asked only when Need is open, and Skip works. Without an age, the page shows the years without ages.

**One field or industry**

- The order is: what it is, how the learner is doing, three ways to work in it (technician, professional, researcher), the need, and then courses and industry examples. The three ways stand side by side with their usual training, and none is called higher.
- An industry has a one-minute example (#578), the fields that lead to it, and the same need card.
- **Learn toward this** says what will change in the plan before it changes. The basics stay, more than one can be followed, and it can be stopped at any time (#579).

**By age**

|                           | K-2                                        | 3-5                     | 6 and up, and after grade 12 |
| ------------------------- | ------------------------------------------ | ----------------------- | ---------------------------- |
| On the learner's page     | Pictures of places people work, inside Try | Names and things to try | Names, My progress and Need  |
| On the page for grown-ups | Both overlays                              | Both overlays           | Not needed                   |

**Words to keep**

- Say what a field is and what people do in it. Never "you should", "best job" or "do not miss".
- Say "faster than average", with the numbers. Never "guaranteed", "safe" or "in demand" alone.
- Need is never a reason given for a star, and pay is never shown without its year and source.
- One line stands under every need view: pick what you care about, because need can change and so can you.

**Screen readers and print:** each tile is one link whose name has every mark in words, for example "Civil engineering, 14 of 40 skills, fits you". Changing a view keeps the focus and a status line says what is shown. The working-years bar has the same facts as a sentence. Printing gives one field with its need, its sources written out and the dates, for a family or a counselor.

![Fields and industries by age band](wireframes/16-fields.png)

![One field, its need, how sure it is, one industry, and adding it to the plan](wireframes/16-fields-detail.png)

![Fields and industries: age for adults, empty, no figure, loading and error](wireframes/16-fields-states.png)

![Fields and industries on a wide screen](wireframes/16-fields-wide.png)

The figures for civil engineers come from the [US Bureau of Labor Statistics](https://www.bls.gov/opub/ted/2026/force-mass-mechanisms-and-vectors-employment-projections-and-wages-in-engineering.htm), and the number of energy workers from the [International Energy Agency](https://www.iea.org/reports/world-energy-employment-2026/executive-summary), both read on 28 December 2026. Every other word, bar and count in the pictures is a sample.

### 16. Labs

Route: `labs`, a tab of its own in every band (#1400). It lets a learner go straight to hands-on work and find out what they like and do well.

- **The order** is the way back to a lab that was hard, then "Labs for you", then all labs.
- **Interests come first** (#1511). The list starts sorted by interest, with one tile for each, its picture and its number of labs. A tile, or the filter "Filter by interest", shows the labs of that interest only. The filter works together with the grades, the sorting and the search, and "All interests" leads back. A lab can belong to several interests.
- **Each lab is a card** with a picture of its room, its title, minutes, grades and what it is about (#1429). Sorted by subject or industry, the groups are open. Each shows six labs, from every grade in turn, and a button shows the rest. The whole card can be pressed, and a screen reader hears the title as the link. `npm run labs:pictures` takes the pictures from the running app, so what is seen is what opens.
- **Labs for you** has three labs, each with its reason. A guest sees all labs and a link to set up.
- **The way back** has up to three steps with reasons. It gets shorter as they are done, and then says that the learner is ready to try again. "Try the lab again" is there from the start, because nothing is locked.
- **At the end of a lab** the result page shows labs to try next, or the way back. They stand below the buttons, because they arrive a moment later and must not move them. A status line tells screen readers. A lab opened from here leads back here.
- **Kindergarten to grade 2** see their three labs and the tiles of their own grades. "Show more" brings the switches and the search. The listen button reads the suggestions aloud.
- **Words to keep:** "not there yet" and "a way to get there". Never "failed" or "weak".

### 17. Standards and alignment

Route: `standards`. For educators, and made to be shared: the owner asked for one page to send to people who work in education (#1457). It says which standards the courses use, how much of the state standards they cover, how that was compared, what it cannot tell, and how to help check it.

- **The way in** is "For educators" in the footer, beside Contribute, and a link on State standards.
- **What it is not** comes before any number: no state has endorsed the app, and AI reviewers made the comparison. The line about teachers changes only once real teachers have checked the results (#359).
- **The main button** opens State standards, where one state is chosen. The table of all states here gives the same numbers for everyone, so it records no choice.
- **Numbers** come from the report (`docs/quality/state-alignment/report.json`) through `content/alignment.json`. Never write one into the page. A share in percent is given only for the state in the middle and never for a single state, because it would look like an official score (decision 15).
- **Bars** in the table of all states show the same numbers as the words below them, and are hidden from screen readers.
- **Offer to review a course** opens the contributor form after the usual warning (P9).

### Wide screens

From 900 px the panel moves beside the scene, in the same reading order. Main tabs move from the bottom to the top.

![Lesson and lab on a wide screen](wireframes/14-wide.png)

## Review against the privacy baseline

Checked against the rules in [privacy.md](../privacy.md).

| Rule                                | How the screens meet it                                                                                                                                                                                                            |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1 No accounts                      | No sign-in anywhere. Setup asks for a grade, not an age or birth date. Fields and industries offers adults ten-year age groups, not a birth date                                                                                   |
| P2 Data stays on the device         | Welcome and My data both say so. My data saves a progress file and erases the learner. Welcome opens a file. The state on State standards is never stored. The age group and followed fields stay on the device and are in My data |
| P3 No personal data fields          | Setup stores a nickname, an avatar from a set, an age band and preferences. The grade is saved only as the level where the engine starts. It suggests made-up names and says not to use a real one                                 |
| P4 Free text is never sent          | The nickname, course search and typed answers are the only text fields. None is added to a link                                                                                                                                    |
| P5 Only this site is contacted      | No screen needs another host. Narration needs care, see below                                                                                                                                                                      |
| P6 No contact between users         | No messages, other users or leaderboards. The classroom says its classmates are computer characters                                                                                                                                |
| P7 No device sensors                | No screen asks for one. Answers are never spoken                                                                                                                                                                                   |
| P8 Links out are deliberate         | Only the real next steps on a pathway and the official pages on State standards link out, and only when pressed. Sources on Fields and industries do the same, and no age, view or strength is in an address                       |
| P9 Feedback warns first             | Report a problem is in the header of every screen, so the report can name the place. It opens a warning first (`src/app/feedback.ts`)                                                                                              |
| P10 No persuasion tricks            | No streaks, points or countdowns. Finishing the plan offers Stop here first. Fields and industries never says a job is safe, best or running out                                                                                   |
| P11 Strengths are the learner's own | Each shows its evidence. My data has Reset my strengths. On a shared device the learner list warns that anyone can open a profile. Fits you gives its reason, and there is no mark for a poor fit                                  |
| P12 The privacy page stays true     | The issue that builds each screen updates `privacy.html`. Setup (#18) added what it saves and how reading aloud works                                                                                                              |

One point for the improvements team: some browsers offer speech voices that run on a server, which would send lesson text off the device. The security policy may not stop that. Use only voices the browser marks as local, or bundled audio. `findSpeaker()` in `src/app/speech.ts` does this, so use it for all reading aloud.

## Decisions

Each was made on the owner's standing instruction to proceed with the best choice. The first option is the one chosen. Any of them can be reopened on its issue.

### 1. What placement covers on day one

1. **One subject, then a plan. Other subjects are checked during the first week.** The learner reaches real learning in about 13 minutes. Until a subject is checked, its plan starts at the chosen grade.
2. Every subject before the plan. The first plan is better, but it means 40 minutes or more of testing first, which is too long for young children.
3. No check, start at grade level. It is the fastest, but it wastes time for anyone far from their grade, and the owner asked for an assessment first.

### 2. How the app learns who it is talking to

1. **Ask the grade, with an adult option.** Learners know the answer and it is not personal by itself.
2. Ask for an age range. This suits home learners, but it maps less directly to standards.
3. Ask for a birth date. It is precise, but it is personal data and the baseline rules it out.

### 3. Whether look and difficulty move together

1. **Separate them.** Adults rebuilding basics are not shown children's screens, and a strong ten-year-old gets hard work in a layout that still fits.
2. One setting for both. It is simpler to build but talks down to adult learners.
3. Change the look automatically as skill grows. It is hard to predict and confusing.

### 4. How strengths and pathways appear to young children

1. **Show K-5 what they have done and offer try-outs. Keep ranks in the grown-ups page. Start pathway suggestions in grade 6.** Evidence is thin at this age, and a rank can sound like a label.
2. Show ranks to everyone. It is consistent, but a six-year-old may read a low rank as being bad at something.
3. Hide strengths until grade 6. It is safe, but families lose something the project is meant to give them.

### 5. The starting learning space

1. **Ask, with neither picked. Use private study if skipped.** It respects the choice the owner asked for and falls back to the calmer room.
2. Start in the classroom. It is livelier, but heavier to load and more distracting.
3. Work it out from behavior. There is nothing to go on at the first visit.

### 6. Main navigation

1. **A bottom bar of four tabs, three for K-2.** It is always visible and easy to reach on a phone. Labs made it five and four, see [decision 22](#22-where-the-labs-live).
2. A menu button. It leaves more room but hides the strengths and pathways that make this app different.
3. A 3D hallway of doors. It is appealing, but slow, and hard to use by keyboard or in flat view. It could be added later as an extra.

### 7. Protecting the grown-ups page

1. **No gate.** It holds the learner's own progress, and there is no payment, contact or outside account to protect.
2. A simple puzzle. Children solve these, and it gets in the way of some adults.
3. A PIN. With no account, a forgotten PIN cannot be reset without erasing progress.

### 8. Time in lab scores

1. **Record and show time without scoring it.** Speed is a poor goal for a beginner around real hazards.
2. Score time as one of four parts, as the lab framework issue first proposed. It rewards rushing.
3. Do not record time. It loses the pace signal that the engine uses.

### 9. Whether to keep the grade

This changes the first version of this page, which said the grade would not be kept.

1. **Save it as the level where the engine starts.** Subjects are checked over the first weeks, and until then each starts at the grade. The baseline also needs to know which grade to reach. It stays on the device, and it is not an age or a name.
2. Save only the middle of the age band. It keeps less, but a kindergartner and a second grader would start with the same work.
3. Use the grade once and forget it. It keeps the least, but every subject that is not checked on day one would start without any level.

### 10. When a device has no voice of its own

1. **Hide the listen button. For kindergarten to grade 2, say that a grown-up can read along.** No text leaves the device, and nothing on the screen fails when pressed.
2. Use a voice that runs on a server. It sounds better, but it sends text away and breaks P5.
3. Record every sentence. It works everywhere, but it adds a large download, and each change of wording needs a new recording. Lessons can still bring recordings.

### 11. How strengths are listed

1. **Three groups by how clear the evidence is, and only real strengths get a number.** A learner never reads "sixth of eight" about something the app hardly knows.
2. All eight in one ranked list. It is complete, but the bottom half reads like a verdict.
3. Only the strengths. It is kind, but it hides what the plan is working on.

### 12. How progress against the baseline is shown

1. **Skills that are secure, out of all that are needed up to the grade.** It is a count the learner can check, and full means done.
2. An estimated score with a line for the baseline, as the wireframe shows. It needs an explanation, and the line moves with the grade.
3. A grade level for each subject. It is familiar, but it sounds more certain than it is and invites comparison.

### 13. How to choose a state

1. **A list.** It works with a keyboard, a screen reader and a small phone, and the browser already knows how to show it.
2. A list and a map. A map is attractive, but small states are hard to press and it adds a download. It could come later as an extra.
3. Find the state from the location. It is quick, but the privacy baseline rules it out.

### 14. Whether the page remembers the state

1. **No, it is forgotten when the page closes, and it is not in the address.** Choosing it again takes one step.
2. Keep it in the address. A teacher could share a link to one state, but it would stay in the browser history and could end up in a public problem report.
3. Save it with the learner. It is handy, but it records where a child lives.

### 15. How coverage is shown

1. **One of four words, with a count of standards.** It can be checked, and gaps stay visible.
2. A percentage or a grade for each state. It is easy to compare, but it looks like an official score and hides which parts are missing.
3. Only a list of matching standards. It is exact, but a parent would have to do the counting.

### 16. Where the page lives

1. **In Settings, with a button on the page for grown-ups.** Parents of any learner can reach it, also before setup, and it stays out of a child's path.
2. Only on the page for grown-ups. That page is linked for kindergarten to grade 5, so parents of older learners would not find it.
3. A page of its own outside the app, like the privacy page. It is easy to link to, but it would repeat the app's look and code.

The owner later asked for a page to share with educators. It is a screen of its own, `#standards`, with the summary for all states. The page about one state stays here.

### 17. What the map of fields looks like

1. **Tiles in groups that never move.** It fits a small phone, and the list is the same thing in another layout.
2. A network with lines between fields and industries. It shows the links at a glance, but about 25 fields and 32 industries make a tangle on a phone, and lines are hard to give to a screen reader. The links are on each field's page instead.
3. A 3D city or hallway of industries. It is appealing, but slow to load and slow to search. It could come later as an extra.

### 18. How the two overlays work together

1. **One overlay at a time, and the star for Fits you stays on under Need.** Each reads clearly, and a learner can still see where both meet.
2. Everything on every tile. Nothing to switch, but it is too much for a tile on a phone.
3. One combined score. It is the easiest to rank by, but it hides its reasons and tells a child what to become.

### 19. How need is shown

1. **A word and an arrow, compared with all jobs, with the numbers one tap away.** It can be read without knowing what a normal rate is.
2. The percentage on every tile. It is exact, but +5% means little alone, and a fast rate can hide a very small field.
3. A heat map in color. It is quick to scan, but color would carry the meaning.

### 20. How the page knows the working years

This differs from the plan in #562, which lets the learner type a birth year. Quality decides the rule in #575.

1. **The saved grade for learners in school, and a ten-year age group that an adult may pick.** The projections cover ten years, so an exact year adds nothing.
2. A birth year that the learner may type. It is a little more exact, but it is close to the birth date that P1 and P3 rule out.
3. No age. It is the most private, but the owner asked to see need against the learner's own working years.

### 21. Where the page lives

1. **In the Paths tab, with a link at the top of Paths.** A path is the way to a job, and this page is the view over all of them. The bar keeps its four tabs.
2. A fifth tab. It is easier to find, but five tabs are cramped on a small phone.
3. In place of Paths. One page fewer, but it would lose the short list of suggestions that a learner sees first.

### 22. Where the labs live

The owner asked for a specific view of the labs (#1400).

1. **A tab of their own.** Learners who would skip a course find hands-on work at once. Five short words fit on a phone of 360 px, which was tried in the app.
2. A switch on Courses. The bar keeps four tabs, but kindergarten to grade 2 have no Courses tab, and others would have to know that it is there.
3. A part of Today. It is seen first, but Today is a short plan and would turn into a long list.

### 23. How long lists are sorted

1. **Grade first, then subject, industry or interest, in closed groups, with a search.** Each choice is one tap, and the page stays short however many courses there are.
2. One list with many filters at once. It is exact, but it is hard to use on a phone and easy to filter down to nothing.
3. A page for each grade. It is simple, but industries and interests cross the grades.

The owner later asked for less at once on the Labs page (#1511). It starts with a tile for each interest and has a filter for one interest. Courses keep choice 1.

### 24. How a choice of a path is confirmed

The owner asked that each choice says in plain words what it means later (#1515).

1. **One dialog for every choice, in four parts, with the learner's own next ten activities.** It is the same each time, so it is learned once. Nothing is saved before the learner agrees.
2. A line of text beside each button. It needs no extra press, but it is easy to miss and has no room for what comes later.
3. Save at once and offer Undo, as Follow and Not for me did before. It is quicker, but the learner finds out afterwards what the choice did.

### 25. Where a helper checks a task

1. **Chosen: the last step of a lesson.** It keeps its place when the learner leaves, and the lesson stays open until the helper is there.
2. A question in an assessment. The result would wait for another person, or have a gap, and a kind tick could decide about passing.
3. A screen of its own beside lesson, lab and assessment. Clear, but one more kind of thing to learn for the same use.

A task that a family may say no to has a button "Leave it out", not only words that say so. Otherwise it would stay open and come back in the plan ([#1836](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1836)).

([#1558](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1558))

## Notes for other teams

- **Platform (#10):** `course` without an id is the course list. The current tab and learner must survive a refresh. Setup is one route with steps.
- **Platform (#11):** the profile needs age band, look band, goals, starting interests, space and comfort settings, beside the nickname and avatar.
- **Adaptive (#21, #25):** setup saves the chosen grade as the engine record `start`. For an adult it is grade 8, as the learning model says. A plan must be possible with only one subject placed, and unplaced subjects need a check item in the plan. Each item needs a short reason in plain words. The learner can undo a plan change.
- **Adaptive (#23, #27):** return a confidence with every estimate and a clear "not enough evidence" answer. The first pathway list includes a trade, a technical field and advanced study.
- **Environments (#33, #40, #41):** tool then target must work without dragging. The action list is always available. Keep time out of the lab score.
- **Content:** lab steps need a one-line instruction that can be read aloud, and a real-life consequence for each hazard.
- **State facts (#345, #350):** the page needs the total number of state standards for each subject and grade, not only the ones our courses match. Without it, nothing can be called covered or missing. A test or rule also needs the school year when it starts or ends.
- **Platform (#358):** build one file with all states for the page to load, and keep the state out of the route.
- **Platform (#569, #576, #577):** a new route `fields`. The need data loads apart from the names, so the map works without it. Each field needs a group and an icon.
- **Content (#567, #568):** each need record needs its region, period, source and label, and the figure for all jobs over the same period. Without that figure there is no Faster or Slower. Each field needs three job examples with their usual training.
- **Adaptive (#571, #573):** return the word, the numbers and the label together. The limits between Faster, Average and Slower should follow the wording of the source. No answer for a poor fit is needed.
- **Quality (#575):** the ten-year age group for adults, and the page without any age, are decision 20 above.

## Changing the wireframes

The images are drawn from `wireframes/src/`. Edit `screens.js`, then run this with Playwright available:

```sh
node docs/design/wireframes/src/render.mjs            # all sheets
node docs/design/wireframes/src/render.mjs 06-plan    # one sheet
```

It fails if any frame's content is cut off. The committed images were reduced to 64 colors to keep the repository small.
