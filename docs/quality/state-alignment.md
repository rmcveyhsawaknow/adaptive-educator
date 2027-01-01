# Evaluating courses against state standards

How a course is evaluated for the state alignment report (#344). This comes after the [content review](content-review.md). The content review decides whether a course may be published. The evaluation says how well it teaches, and what it covers of the standards and tests of each state.

## Who evaluates

Four roles, each in its own agent session. None of them wrote, edited or reviewed the course.

**These are AI reviewers working in a role. They are not licensed teachers, professors or state officials.** Every result and every page built from it says so. A check by real teachers and academics comes on top (#360), and is recorded separately.

| Role                                 | Id          | Asks                                                 |
| ------------------------------------ | ----------- | ---------------------------------------------------- |
| Subject expert                       | `subject`   | Is it correct and deep enough?                       |
| Classroom teacher for the age band   | `teacher`   | Would it work with real learners?                    |
| Reviewer of curriculum and standards | `standards` | Is each named standard taught, practiced and tested? |
| Test specialist                      | `tests`     | Does it prepare for what state tests ask?            |

A reviewer gets the course folder, this page and, for the last two roles, the state files. They do not get the author's notes, the content review, the issues or the ratings of the other roles. Each role writes to its own folder.

Everyone may read the docs and code that decide what a lab does, such as `docs/environments/labs.md`, and may run a lab. The course folder alone does not show when a lab refuses a right move.

## Questions

| Id   | Role      | Question                                                                                                                                                                     |
| ---- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `S1` | subject   | Are the statements, answers, pictures and examples correct?                                                                                                                  |
| `S2` | subject   | Does it explain why something works, and not only how to do it?                                                                                                              |
| `S3` | subject   | Is it deep enough for the grade, with nothing important left out? Its skills and standards say what it promises. For a trade, compare with a public trade source and name it |
| `S4` | subject   | Do its words and methods hold up in later grades, or in the trade?                                                                                                           |
| `T1` | teacher   | Can a learner of this age follow it, given the listed prerequisites?                                                                                                         |
| `T2` | teacher   | Are the steps small enough, with practice before the assessment?                                                                                                             |
| `T3` | teacher   | Does feedback deal with the mistakes learners really make?                                                                                                                   |
| `T4` | teacher   | Do the labs teach something that only doing can teach? With several labs, the weakest decides                                                                                |
| `T5` | teacher   | Does the time fit? Work through each activity and compare with its `minutes`                                                                                                 |
| `C1` | standards | Is each named standard taught, practiced and tested? The rating follows from [the coverage](#coverage-of-a-standard)                                                         |
| `C2` | standards | Do the grade and the order fit where the standard sits? Using a standard from an earlier grade in a trade is fine when the course treats it as known                         |
| `C3` | standards | Is a standard taught that the course does not name? Look at the same framework, up to two grades below and one above. No rating, only a list                                 |
| `X1` | tests     | Do the tasks ask for the same thinking as the public blueprint or sample questions of the tests?                                                                             |
| `X2` | tests     | Do the kinds of answers prepare for the test, such as typed answers, several right answers or explaining?                                                                    |
| `X3` | tests     | Does the course's own assessment show who has learned each skill? Work out whether someone can pass while missing every question on one skill                                |

## The scale

One scale for all rated questions. The examples are for `T3`, feedback, and `S3`, depth.

| Rating   | Meaning                                                   | Example `T3`                                                                       | Example `S3`                                                  |
| -------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 3 Strong | Does it well. Only small ideas for improvement            | Each common mistake has its own answer, which says what went wrong and what to try | Everything the skills name is there, with a hard case of each |
| 2 Sound  | Does it, with a gap that a teacher could fill             | Most common mistakes are named, some only get "not quite"                          | One case is missing, such as mixed numbers                    |
| 1 Weak   | Does it in part. A learner would miss something important | The first miss never says what went wrong                                          | A named skill is only shown, never worked through             |
| 0 Fails  | Does not do it, or mostly teaches something wrong         | Feedback is missing or teaches a mistake                                           | A named skill is absent                                       |
| `null`   | Cannot be judged, with the reason                         | There are no answers to give feedback on                                           |                                                               |

Rules for ratings:

- **Evidence for every rating.** Name the place in the course, such as `lessons/same-amount`, step `why-it-works`, and say what is there. For a gap, say where you looked.
- Start at 2. Go up or down only for a reason that the evidence shows.
- One wrong statement or answer key makes `S1` at most 1. A lab that refuses a right move or accepts a wrong one does the same for `S1` and `T4`. Say in the evidence whether the text or the lab is wrong. An unclear or misleading sentence that is not wrong makes `S1` 2.
- When a learner starts an ordered lab with a later part, the lab may ask for an earlier step first. That binds nothing and can wait, as long as it names the step to do first and does not count a miss. A counted miss, untrue words, or refusing a right end result is a lab that refuses a right move.
- Every learner has to meet it. Steps that only some learners see, such as the `others` of a practice step, count as a bonus and never as the only teaching or practice.
- When only a part of a course has a state test, rate `X1` and `X2` for that part and name it. Use `null` when no part has one.
- `X1` and `X2` rest on the tests listed in the result. Compare at least three states that do not share a test. For `X2`, look at typed answers, several right answers and written reasons. One missing kind is a 2, two are a 1.
- Never rate from the title, the summary or the list of skills.
- Ratings of different questions are never added up or averaged into a score for a course.

## Coverage of a standard

The reviewer of curriculum reads each named standard at its source, splits it into the things it asks for, and answers three questions for each code: is it taught, practiced and tested?

- **Taught**: a lesson explains or shows it. An explanation that appears only after an answer does not count.
- **Practiced**: the learner does it and gets feedback, in a lesson or a lab. An open question without feedback does not count.
- **Tested**: an assessment item asks for it. Where a standard says "explain" or "justify", an item counts when the learner has to choose or find the reason, not only the result.
- Parts of a standard with their own code, such as 4.NF.B.3.a to d, get their own line. Examples in a standard ("e.g.") are not required.
- A heading above such parts, such as `L.4.1` above `L.4.1.a` to `g`, is `full` in a course where every part is `full` and where the learner does what the heading itself adds, such as using the part in sentences of their own. It falls when one part falls. When the parts are spread over several courses, the heading is `part` in each of them.

| Coverage | Rule                                                                                                |
| -------- | --------------------------------------------------------------------------------------------------- |
| `full`   | Everything the standard asks for is taught, practiced and tested                                    |
| `part`   | At least one thing it asks for is taught, practiced or tested. Say in our own words what is missing |
| `none`   | It is only mentioned, or the course is only near the topic. The code should come off the course     |

`C1` is 3 when every named standard is `full`, 2 when each one is `full` or lacks a detail, 1 when a coded part or a main idea of a standard is absent, and 0 when a named standard has `none`.

A standard is judged for this course alone. Several courses can cover it together, and the report adds that up.

Do not copy the text of a standard into a result. [The standards map](../content/standards.md) says what may be quoted.

### The range of reading

`RL.*.10` and `RI.*.10` ask that a learner reads and understands whole texts of the grade alone. The app can test that, so they use no helper. From grade 3 on, a course covers one in full when all of this is true:

- **Every kind is there.** For `RL` stories, plays and poems. For `RI` texts on history, science and technical matters, such as how to do something.
- **The texts are whole and hard enough.** Each is complete, or a long one in parts that the learner reads to the end. Most lie in the upper half of the range for the grade: a Flesch-Kincaid grade of 2.0 to 5.3 for grades 2 and 3, 4.5 to 7.7 for grades 4 and 5, 6.5 to 10.3 for grades 6 to 8, 8.3 to 12.1 for grades 9 and 10 and 10.3 to 14.2 for grades 11 and 12 ([the ranges in a guide of Maine](https://www.maine.gov/doe/sites/maine.gov.doe/files/inline-files/rubric-info-text.doc)). The number does not fit poems and plays, so say there what makes the text hard. The author writes the number of each text in the pull request, and the reviewer measures it again.
- **The learner reads more than once.** At least two texts of each kind before the test.
- **The learner reads alone.** Hints may be open while learning. In the last practice and in the test nothing explains the text beforehand. A learner who needs the voice may always use it, but the course does not lead to it.
- **The questions are about the whole text,** such as how a person changed, what holds the parts together or what the writer wants to show. Somebody who read only one paragraph cannot answer them.
- **The test has new texts,** at least one of each kind.

Each grade is rated by itself, with texts of its own. In grade 4 help along the way is allowed for the hardest texts, because the standard allows it. Reading a whole book with a helper is a good end, but it cannot replace any of this.

### Standards that need another person

Some standards ask for something a browser cannot judge, such as speaking to a group or writing a long text. The app has no server and keeps no recordings ([privacy](../privacy.md)). Such a standard can be covered **with a helper**: the course teaches and practices it, and ends in a task that a person near the learner checks against a list.

Only these kinds may use a helper task:

| Kind                                                                                   | Examples in the shared standards             |
| -------------------------------------------------------------------------------------- | -------------------------------------------- |
| Speaking and listening to other people                                                 | `SL.*.1`, `SL.*.4`, `SL.*.6`, `SL.3.5`       |
| A text of the learner's own that is longer than an answer, with planning and revising  | `W.*.1` to `W.*.6`, `W.*.10`                 |
| A short research project of the learner's own, with notes from two or more sources     | `W.*.7`, `W.*.8`, from grade 3               |
| Reading aloud                                                                          | `RF.*.4`                                     |
| Making or trying something with real materials, where the doing itself is the standard | `NGSS` engineering design with a built model |
| Working or deciding together, or acting in a community                                 | `D4.6` to `D4.8`                             |

A standard that the app can test itself may not use one. "It would be easier" is no reason. When only a part of a standard needs a person, the app tests the rest, and the helper task holds only that part.

In a research project the app tests what it can: finding facts in a source, sorting notes, judging whether a source can be trusted, naming the source, and telling the learner's own words from copied ones. The helper sees only the finished project: it answers the question, it uses facts from as many sources as the standard asks for, and each source is named. Finding the sources is part of these standards, so the learner may do it, for example in a library or in books at home. The task has to work without the web. It says to search the web only together with a grown-up.

A helper task must have:

1. **What to do**, in steps the learner can follow, with the time and the things it takes.
2. **What the helper looks for:** three to six things that can be seen or heard, each a yes or no. "Good job" or "speaks well" is not one. Together they hold everything the standard asks for that the app has not tested.
3. **What counts as done:** all points, or which ones. A point that is missing leads back to a named step of the course.
4. **Who can help**, in words for the age: "Ask a grown-up you know well, a teacher or someone in your class." For young children it is a grown-up they already know. The task never asks for a stranger, a message, a recording or a name. Only for `SL.3.5`, a grown-up at home may record the learner on the family's own device ([the rules](../content/authoring.md#a-task-for-a-helper)).

The reviewer of curriculum records such a standard as `full` with `"helper": true` and names the task under `tested`. The count shows it in its own column, next to what is covered in the app alone.

A task that a family may leave out (`"optional": true`) cannot make a standard `full`, because some learners never do it. There is one exception, `SL.3.5`, which asks for a recording of the learner's own voice. A family has a right to refuse that, and the owner allowed the lesson on January 1, 2027. It is `full` with a helper when all of this is true:

- Only the recording itself is in the task that may be left out. Everything else the standard asks for is taught, practiced and tested in steps that every learner does.
- The helper's list checks the recording for all that the standard says about it.
- The result says in its evidence that a family may leave the recording out.

No other standard may use this. A new case needs a new decision of the owner.

Two examples:

- **Speaking, `SL.4.4`** (telling about a topic in an order that makes sense, with facts and details that fit, clearly and at a pace others can follow). The lesson shows two talks and asks which order works. The learner puts cards for their own talk in order, and the app checks that each fact belongs to the topic. Then the helper task: give the talk in two minutes. The helper ticks: said what the talk is about at the start; gave at least three facts; every fact was about the topic; the helper could follow every sentence without asking to repeat. Three of four, with the last one among them, is done. An app question alone, such as "Which talk is in a good order?", would be `part`.
- **Writing, `W.4.1`** (an opinion with reasons, grouped and linked, and an ending). The app tests what can be chosen: which reason supports the opinion, which linking word fits, which ending belongs. The learner then writes a text on paper. The helper ticks: the first sentences say the opinion; there are at least two reasons; each reason has a fact or an example; a word such as "because" or "for example" links them; the ending comes back to the opinion. All five are needed, because each is named in the standard.

In a course, such a task is a [`helper` step](../content/schema.md#lesson) at the end of a lesson.

## From a course to a state

Ratings are not repeated for 51 places. A script joins the coverage of each code with the link between that code and the state's own standard (#350):

| Coverage in the course | Link to the state's standard | Result for the state |
| ---------------------- | ---------------------------- | -------------------- |
| `full`                 | Same                         | Covered              |
| `full`                 | Partly the same              | Partly covered       |
| `part`                 | Same or partly the same      | Partly covered       |
| `none`                 | Any                          | Not covered          |
| Any                    | No match                     | Not covered          |
| Any                    | Not checked                  | Not checked          |

"Not checked" is never counted as covered or as missing. A link by topic between two courses of study does not show that a learner will pass a test, and the report does not say that it does.

A practical course often names few coded standards. Compare it with the state's career and technical education standards where they exist. A state without a matching standard is a fact about the state, and no fault of the course.

### Where the links come from

`docs/quality/state-alignment/crosswalk/<state>.json` holds the links for math, English, science and social studies, and for [computing](#computing) and [money skills](#money-skills), which were read by hand. `scripts/build-crosswalk.ts` builds all 51 files from the open knowledge graph of [Learning Commons](https://docs.learningcommons.org/knowledge-graph/datasets/standards-crosswalks.md) (version 1.18.0, December 2026, CC BY 4.0). It compares the texts of the standards and stores only their codes.

| Level       | Rule                                                                                                                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Same        | The grades overlap, and either nine tenths of the wording agree with nothing added, or Learning Commons lists the same small skills for both. When a standard has coded parts, they must agree too |
| Partly      | The grades are at most one apart, and six tenths of the wording or a fifth of the skills agree                                                                                                     |
| Not checked | Everything else. The script never says "no match", because two texts can ask for the same in other words. Only a reader can say that                                                               |

- Every link rests on the document named under `documents` and on that rule. Learning Commons lists skills for math in 48 places and for English in kindergarten to grade 2 in 12 places. All other links rest on the wording alone.
- Many English, science and social studies standards of states with their own wording are still "not checked". The reviewer of curriculum reads those that a course names, together with the course.
- Computer science, arts and practical skills have no open data, so they are "not checked" everywhere until a reviewer reads them.
- `standards` counts what the state asks for in each grade. `total` is higher than the number of codes where a state uses one code for several standards. `repeated` lists those codes.
- The open data marks some standards as headings, gives some no code, or uses one code again below every heading. `NOT_HEADINGS` and `codeOf` in the script put that right for California, Georgia, Maine, Michigan, Mississippi, North Dakota and Texas. A code of Maine such as `6-8 Geography 1 F2` is made of the state's own headings and numbers, so a person finds it in the document.
- Practices that a state lists once for all grades, such as "make sense of problems", are not counted, in any state. The indicators of West Virginia for social studies are practices of this kind.
- Wyoming science has 87 standards. That is the whole list: we compared it with the state's document in December 2026.
- Two reviewers who did not write the script judged 566 links from all 51 places in December 2026. 12 claimed too much and 158 claimed too little. The script was corrected for the patterns they found, and links after the correction have not been judged again. The five that were left are corrected in the readings for the ledger.
- The reviewers found 84 of 88 standards in the official documents of 40 places. Arizona, Kentucky, Maine, Michigan, New York, Virginia and Nevada could not be compared, because their sites could not be read. Their pages in the app say so (`UNPROVEN` in `scripts/build-coverage.ts`). The science document of Arizona was not found on a page we may read, so the page counts none, while the ledger holds the 173 standards of the open data.

#### Documents that start later

The count uses the document that a state teaches from this school year. In four subjects the state has moved on and the open data has not: Idaho, Indiana and Oklahoma social studies, and the added science courses of Virginia. Their pages say so (`OLDER` in `scripts/build-coverage.ts`, with the reason).

These start later. Whoever writes for one of these states works from the new document, because the old one will be gone when the course is done. [#1637](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1637) changes the count over.

| Starts in | Already in the open data (1.18.0)                                                                                                                               | Not there yet                           |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| 2027-28   | Louisiana math and English, Montana English, North Carolina English, Ohio English and social studies to grade 8, South Dakota math, Washington math and English | Indiana math, Tennessee social studies  |
| 2028-29   | Oregon English                                                                                                                                                  | North Carolina math, Washington science |
| 2029-30   |                                                                                                                                                                 | Florida science, Tennessee English      |
| Not set   |                                                                                                                                                                 | Utah math                               |

Maryland and Minnesota math and Kentucky English already link to the document that starts later, because the open data has made the change.

### What a reviewer reads

For the standards that a group of courses names, a reviewer reads the links the script left open. The results are in `docs/quality/state-alignment/read/<group>.json`: for each state, set and code a level and the state's codes. Here `none` is allowed, because somebody read the state's list and found nothing that fits. A pair that is in neither place is "not checked". For math and English the reader got the likeliest standards and not the whole list, so a `none` there is weaker. The script wins where both have a link.

### Reading for the ledger

The way to 100 percent needs an answer for every standard, and not only for those a course names ([#1516](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1516)). These answers are kept by the state's own code in `docs/quality/state-alignment/read/states/<state>.json`:

| Answer                                  | Meaning                                                                                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `{ "same": ["4.NF.A.1", "4.NF.A.2"] }`  | These together ask for everything the state asks here. All of them have to be covered. A state that asks for less than the shared standard counts as the same |
| `{ "part": ["4.NF.A.1"], "adds": "…" }` | These ask for some of it. `adds` says what the state wants besides                                                                                            |
| `{ "only": "…" }`                       | Nothing of ours fits. The text says what the state asks for                                                                                                   |

- The names are codes of the shared sets, of any subject, or [targets](#our-own-targets) such as `math/double-in-the-head`.
- `adds` and `only` are in our own words, never the text of the standard.
- Where a standard has an answer here, only that counts, over the script and over the older readings. For a code that stands for several standards, the answer is about all of them, so it is not `repeated` any more.

How a round of reading goes:

1. Two readers judge every standard on its own, without seeing each other's answers. Different texts are read once, also when several states use them.
2. Where they disagree about the level, a lead who has read neither decides. When the lead cannot tell, the weaker answer stands. Where both see the same level but name other codes, all codes of both count for `same`, and the shorter list for `part`.
3. [The sample](#the-sample-of-each-round) is judged before the answers are merged.

In December 2026 the two readers disagreed about the level in 7 of 100 cases in math, 10 in English, 12 in science and 13 in social studies. The sample held 4,901 links. By at least one of the two reviewers, 93 claimed too much (1.9 in 100). A second round read 947 texts: standards of seven states that had never been counted, and Wisconsin science, which had been read by its headings only. Of a first sample of 164 links, 5 claimed too much, so two reviewers judged all 773 of them: 14 did (1.8 in 100), and they are corrected. All readers were AI agents. No teacher has checked the answers yet ([#359](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/359)).

### The sample of each round

A link that claims too much makes a state look more covered than it is. So two reviewers who took no part in the round judge a random sample: at least 30 links (`same` or `part`) for each state and subject, or all of them where there are fewer.

- **Too much:** a learner who passes a fair test on the linked standards, plus what `adds` says, would still lack something the state clearly asks. One of the two reviewers is enough for a link to count here, and it is corrected.
- **Too little:** the state asks for no more than the linked standards. It is corrected when both say so, and does not stop the round.
- At most 2 in 100 links of the round may claim too much. Above that, the round is read again for the pattern that was found, and sampled again.

The results are in `docs/quality/state-alignment/read/checks.json`, one entry for each round with the date that the readings carry in `read`. `npm test` fails when a round has no sample or too many wrong links.

### Our own targets

When at least two states ask for the same thing and no shared standard holds it, it gets a target in `content/standards/targets/<subject>.json`: an id, a sentence in our own words and the grades. The readings of the states point to it, so one lesson on the target closes it in all of them. Search the list before you add one.

A course names a target as `{ "framework": "target", "code": "math/double-in-the-head" }`. What only one state asks for is named by the state's code: `{ "framework": "state.tx.math", "code": "111.6.b.2.A" }`. The evaluation uses the same names. `npm run content:check` refuses a code that does not exist.

### The numbers for each state

`node scripts/build-coverage.ts` joins the evaluations with the links and writes `content/standards/coverage/<state>.json` for the page about the states ([fields](../content/states.md)). Run it after an evaluation is added and after a course is published. It uses only published courses whose evaluation fits the course as it is now, and no results of the trial. A code that a state uses for several standards counts as partly covered at most.

To add a new version, download `nodes.jsonl` and `relationships.jsonl` from Learning Commons and run `node scripts/build-crosswalk.ts <folder>`.

## What counts toward 100 percent

The goal is that every state reaches 100 percent. The number means something only when nobody can move it by leaving things out.

- **Counted:** every standard for math, English, science and social studies, kindergarten to grade 12, in the document that the state uses this school year. Electives in the same document count too.
- **Counted by themselves:** computing ([#1639](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1639)) and money skills ([#1640](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1640)), since December 31, 2026. Each has its own line on the page of a state, in the ledger and in the report, and is not in the sums of the four subjects above, so their numbers did not change. [Computing](#computing) and [Money skills](#money-skills) say which lists count.
- **Not counted:** arts, health, languages and career programs have courses without a count. The owner chose this on December 31, 2026 ([#1535](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1535)).
- **Leaving the count:** a standard leaves only with a written reason in `docs/quality/state-alignment/out.json`, by state, subject and code. The page of the state shows the reason. "The state withdrew it" is one. "It is hard to teach in an app" is not.
- **Covered** is the sum of covered in the app alone and covered [with a helper](#standards-that-need-another-person). Both are always shown.
- 100 percent is our own count, made by AI reviewers. No state has approved it.

### Computing

The open data has no computing standards, so these lists come from the documents of the states themselves. `build-crosswalk.ts` leaves them alone.

- **The shared set** is the national list of the Computer Science Teachers Association from 2017, with codes such as `1B-AP-10` ([`csta-2017.json`](../../content/standards/csta-2017.json)). Most states adopted it or built on it, and its text stands in the documents of Pennsylvania, Washington and Iowa. We could not read the text of the newer list of 2026, which our courses name. When a state changes to it, its list has to be read again.
- **28 states have a list here.** Connecticut, Hawaii, Iowa, Michigan, Pennsylvania and Washington use the national list itself. For Hawaii and Michigan that is what [the state facts](../content/states.md) say, because we did not open a document of their own. Connecticut's document leaves out level 3B, for students who choose more computing. The other 22 are Alabama, Alaska, California, Idaho, Illinois, Indiana, Kansas, Louisiana, Maryland, Massachusetts, Montana, Nebraska, New Jersey, North Dakota, Ohio, Oklahoma, South Carolina, South Dakota, Texas, Utah, Wisconsin and Wyoming.
- **23 have none here.** Minnesota and Oregon say they have no such standards. For Maine and Washington, D.C. we found none. Vermont uses a list about technology for learning only. New Mexico uses the national list of 2026. Our tools could not open the document of Arizona, Arkansas, Colorado, Delaware, Florida, Georgia, Kentucky, Mississippi, Missouri, Nevada, New Hampshire, New York, North Carolina, Rhode Island, Tennessee, Virginia and West Virginia.
- **What counts:** all standards of the computing document from kindergarten to grade 12, also those for students who choose more. Standards about using technology in every subject have documents of their own and do not count. The computing courses of Texas high schools belong to its career programs and do not count, so Texas has kindergarten to grade 8. Kansas counts from kindergarten, not from preschool. Alabama's standards have no codes. Ours give the grade and the number, such as `4.12`.
- **How they were read:** as [below](#reading-for-the-ledger). 4,195 standards of the 22 states gave 3,970 different texts for a grade band, and 368 of them say the same as the national list nearly word for word. Two readers judged the other 3,602 and disagreed about the level in about 11 of 100. The sample held 657 links. By at least one of two reviewers 7 claimed too much (1.1 in 100), and they are corrected.
- **What the courses cover:** two reviewers compared the eleven computing courses for grades 3 to 12 with the national list of 2017 and with our targets, and the stricter one stands. The results are under `alsoTeaches`. No course teaches computing in kindergarten to grade 2 yet.

### Money skills

The page of a state calls them personal finance. Some states have a list of money standards of their own, others put them into social studies or math. A standard counts once, in the document where it stands. Like computing, the lists were read in the documents of the states, and `build-crosswalk.ts` leaves them alone.

- **The shared set** is the National Standards for Personal Financial Education of 2021, from the Council for Economic Education and the Jump$tart Coalition ([`npfe-2021.json`](../../content/standards/npfe-2021.json)). They say what a learner knows at the end of grades 4, 8 and 12. The document numbers the standards within a topic and a grade, so the codes are our short form: `EI` earning income, `SP` spending, `SV` saving, `IV` investing, `CR` credit and `RM` managing risk, then the grade and the number, such as `SP.8-3`.
- **19 states have a list here.** Kansas and Rhode Island use the national list itself. The other 17 are Alabama, Connecticut, Delaware, Maryland, Missouri, New Jersey, North Dakota, Ohio, Oklahoma, Oregon, Pennsylvania, South Carolina, South Dakota, Utah, Washington, Wisconsin and Washington, D.C. In Alabama, Connecticut, Missouri, Oregon, South Carolina, South Dakota, Utah and Washington, D.C. the list is for high school only.
- **32 have none here.** Arkansas has a document, but the open data lists it with social studies, so it counts there. Many others put money skills into social studies. For Indiana, Kentucky, Tennessee and Vermont our tools could not open the document. For the rest we found none of their own. The facts of each state say which.
- **What counts:** each numbered standard with its lettered points, as one. Washington's standards of 2016 count until schools change to the new ones, which were published in December 2026.
- **How they were read:** as [below](#reading-for-the-ledger). The 1,781 standards of the 17 states gave 1,673 different texts for a grade band. The first sample held 450 links. By at least one of two reviewers 17 claimed too much (3.8 in 100), nearly all of them long standards with several points. Two reviewers then judged all other long ones. A second sample, judged point by point, still found 34 of 450. So all 367 linked standards with several points were read again, each point by itself, and a third sample found 5 of 450 (1.1 in 100). Everything that was found is corrected. [`checks.json`](state-alignment/read/checks.json) holds the third sample.
- **What the courses cover:** two reviewers compared fourteen courses with the national list and with our targets, and the stricter one stands. Two of the courses, The whole economy and Work, wages and choosing a field, have no evaluation yet, so their results wait for it.

### The ledger

`npm run standards:gaps` writes [one page for all states](state-alignment/gaps.md) and a list for each state in `docs/quality/state-alignment/gaps/`. It uses the same evaluations and links as the counts on the page. Every standard has exactly one status:

| Status        | Meaning                                                                   | What closes it                         |
| ------------- | ------------------------------------------------------------------------- | -------------------------------------- |
| `full`        | Covered in the app alone                                                  | Nothing. Keep it                       |
| `full-helper` | Covered with a helper task                                                | Nothing. Keep it                       |
| `deepen`      | A course names the shared standard behind it and covers it in part        | Deepen that course                     |
| `state-adds`  | The course is complete, but the state asks for more                       | Teach what the state adds              |
| `both`        | The course covers a part, and the state asks for more                     | Both                                   |
| `no-course`   | Linked to a shared standard that no published course teaches              | A new lesson or course                 |
| `unlinked`    | Nobody has read and linked it yet                                         | Two readers                            |
| `state-only`  | Read, and only this state asks for it                                     | Content for this state                 |
| `repeated`    | The state uses the code for several standards, and one of them is covered | A reader who says what all of them ask |
| `waiting`     | Was covered, and the course was changed since                             | A new evaluation of the course         |
| `written`     | A new or changed course names what it needs, and has no evaluation yet    | The evaluation of the course           |
| `out`         | Left the count                                                            | The reason stands beside it            |

- Of several links, the one with the least work left decides.
- `npm run standards:gaps -- tx math 4` prints the open standards of Texas for grade 4 math, with the courses behind them. Leave out the grade or the subject for more. Add `--missing` to see what each course lacks. [Closing a standards gap](closing-gaps.md) says how a line gets closed.
- `docs/quality/state-alignment/gaps/work.json` turns the list around: for each shared standard, how many state standards it would cover at once and in how many states. Take the top of that list first.

### A count may not drop unnoticed

`docs/quality/state-alignment/history.json` keeps the counts of every state for each day on which one changed, and [the report](state-alignment/report.md#the-way-so-far) shows them. The scripts compare the new counts with the last line:

- When a course was changed and lost its evaluation, its standards are `waiting`, and the script writes the name of the course as the reason.
- A standard is `written` when no course covered it before, and the courses that name it now wait for their evaluation. It explains no drop, because the evaluation may still say no.
- For any other drop, such as a link that claimed too much or a state with new standards, the script stops and asks. Give the reason in one sentence with the issue: `npm run standards:gaps -- --why "…"`, then run `node scripts/build-state-report.ts` again.
- `npm test` fails when a drop has no reason, or when the last line is not the ledger.

## When roles disagree

1. Every role finishes its ratings before anyone compares them.
2. A lead who did not write the course compares them. It is a disagreement when one role calls something correct, taught or tested and another says it is not, or when two ratings that rest on the same place are two or more steps apart.
3. Each of the two roles reads the other's evidence and the place in the course again, and keeps or changes its rating with a reason.
4. If they still disagree, both views go in the result and the lower rating stands. The lead does not average or pick a winner by taste.
5. A question of fact is settled by a source. If no source settles it, it becomes an issue.

## Mistakes

Use the levels of the [content review](content-review.md#how-serious): "stops release", "fix first" and "can wait". When two roles give the same mistake different levels, the more serious one stands. Mistakes and gaps become issues for the team that owns the place, usually Content, and Environments when the lab equipment is at fault. The reviewers do not edit the course.

Check a serious mistake a second time, in the code or by playing the lab, before filing it.

## After a correction

A result is out of date as soon as its course changes. When the corrections have passed the content review, each role judges the course again. The reviewer gets the first result of their own role and the full list of changes, reads in full every file that changed, and looks for new mistakes that came with the corrections. A rating goes up only for a reason in the course as it is now. Do this once, after all planned corrections of a group, and then run `node scripts/build-coverage.ts` again.

## Sources

- Subject experts open the sources of facts that carry safety or that they doubt. The content review has opened all of them.
- A page read through a tool that sums it up may be old or shortened. Check exact numbers twice, and say when a page could not be opened. Name it under `notCompared`, and never fill the gap from memory.
- Use the test for the current school year and standards. An older sample may be used when it says which standards it follows and these are still in force.

## The result

One file for each course in `docs/quality/state-alignment/courses/<course-id>.json`. `npm test` checks its form, that every question has an answer and evidence, that each place named exists, and that every standard of the course has a coverage.

A place is written `<folder>/<file>#<id>`, such as `lessons/same-amount#two-strips`. Leave out `#<id>` for a whole file, and write `course` for `course.json`. A picture is `media/<file name>`, and an interactive example `examples/<file name>`.

| Field                   | Meaning                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `course`, `fingerprint` | From `npm run check:reviews`. When the course changes later, its result is out of date. The report says so, and the course needs a new evaluation |
| `guide`                 | The date of this page. `trial` stood for the two results made with its first draft                                                                |
| `reviewers`             | For each role, `ai` or `person`, and the date                                                                                                     |
| `ratings`               | Question, rating, evidence with places, and what to improve                                                                                       |
| `coverage`              | Code, `full`, `part` or `none`, where it is taught, practiced and tested, and what is missing. `helper` when a person has to check it             |
| `alsoTeaches`           | The answer to `C3`                                                                                                                                |
| `tests`, `notCompared`  | The state tests that were compared, and those that could not be, each with an official link                                                       |
| `mistakes`              | Place, what is wrong, how it shows, and the level                                                                                                 |
| `disagreements`         | Both views, and how it ended                                                                                                                      |
| `issues`                | Links to the issues that were filed                                                                                                               |

## The report

[How our courses fit the standards of each state](state-alignment/report.md) sums up all results and has a page for each state. A script writes it. Run it again after an evaluation, after courses were published, and after a change to the state facts:

```sh
node scripts/build-coverage.ts
node scripts/build-state-report.ts
```

The second one also writes [the ledger](#the-ledger).

`npm test` fails when the pages do not say what the data says.

## The yearly check

States change standards, tests and rules for graduation every year, most of them before the school year starts. Do this every December, or when somebody reports a change.

1. Run `npm run content:old -- --links`. It lists the facts that are older than a year or will be in two months, and opens every link once. That takes a few minutes. Without `-- --links` it only looks at the dates.
2. Links it calls **gone** need a new address. Links it **could not check** answered with an error or refused a script. Open them by hand.
3. Read the official page of each old fact again, by the rules in [Facts about each state](../content/states.md). Correct what changed, and set `checked` to the day you read it, also when nothing changed. Never change a date without reading the page.
4. When a state has new standards, list both versions, with `until` on the old one. The courses are still compared with the old one until step 5 is done. When its school year has begun and step 5 cannot be done yet, add the state and subject with the reason to `OLDER` in `scripts/build-coverage.ts`, so that the page says so.
5. In the summer before a new document starts ([list](#documents-that-start-later)), get the new version of the open data and run `node scripts/build-crosswalk.ts <folder>` ([where the links come from](#where-the-links-come-from)).
6. Run `node scripts/build-coverage.ts` and `node scripts/build-state-report.ts`, also when only dates changed. Then run `npm run content:check` and `npm test`, and open State standards for one state that changed.

State standards shows a notice for each state with facts older than a year. It goes away when they have been read again.

## Results by group

| Group                   | Results                                     | Courses           |
| ----------------------- | ------------------------------------------- | ----------------- |
| Kindergarten to grade 2 | [What was found](state-alignment/k-2.md)    | 26, December 2026 |
| Grades 3 to 5           | [What was found](state-alignment/3-5.md)    | 44, December 2026 |
| Grades 6 to 8           | [What was found](state-alignment/6-8.md)    | 52, December 2026 |
| Grades 9 to 12          | [What was found](state-alignment/9-12.md)   | 68, January 2027  |
| Trades                  | [What was found](state-alignment/trades.md) | 31, December 2026 |

## What the trial changed

On 2026-12-27 four agent sessions tried a first draft on [Fractions](state-alignment/courses/fractions.json) and [Measurement and hand tools](state-alignment/courses/measure-and-build.json). Both courses had passed their content review. The panel still found a lab that refuses a correct mark, and assessments that can be passed without one of the skills (#362, #363).

The draft did not say what counts as practiced or tested, how a wrong lab check is rated, or how `C1` follows from the coverage. `T4` asked two questions at once. These rules came out of that. Both courses were evaluated again with their wave by the rules of this page.
