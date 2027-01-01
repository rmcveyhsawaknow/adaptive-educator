# Authoring guide

How to write lessons, labs and assessments so that many authors sound like one good teacher. Read it with:

- [schema.md](schema.md) for fields and file layout
- [standards.md](standards.md) for what may be cited or quoted
- [skill-graph.md](../adaptive/skill-graph.md) for skills

## Start a course

1. Pick the skills from `content/skills/`. A course teaches a few skills well. Two to six is usual. `npm run content:coverage` shows what has no course yet. Add `-- --subject math --band 3-5` or `-- --pathway welding` for a list. `-- --table` prints every subject and domain.
2. Make the course from the [templates](templates/):

   ```sh
   npm run content:new -- read-a-ruler --skills math.fractions.number-line,math.measurement.fraction-ruler
   ```

   It fills in what the skill graph knows: subject, grade band, prerequisites, standards and difficulty. There is one lesson for each skill, a lab, and three assessment items for each skill. Add `--band adult` or `--kind trade` to choose those yourself. A history course needs `--wing` with the id of a museum wing. Most trade skills meet no school standard of their own, so there you choose the code of one that the course supports, such as a measurement standard.
   Add `--model human-heart` to start with a [study model](#study-model) in the first lesson and the lab. Without it, the course asks you to write why it has none.

3. Read the sources before writing. Note each one in `course.json`.
4. Write the assessment first, then the lab, then the lessons that prepare for both.
5. Replace every text that starts with `REPLACE`, the `example.org` link, the `replace-tool` and `replace-object` equipment ids, the ruler picture, and every number and answer. A test fails while a `REPLACE` text, link or id is left in a course.
6. Check your work:
   - `npm run content:check` finds mistakes in the format. Fix all of them.
   - `npm run labs:pictures -- <course>` takes the pictures of its labs for the Labs page. Take them again when a lab, its model or its room changes. A test names the labs that have none.
   - `npm run content:lint -- <course-id>` compares the course with this guide: reading level, sources, standards, feedback and more. Its first list must be empty before the course is published, or the checks on the pull request fail. Drafts are never held back. The second list is advice, and you may have a good reason to differ. It estimates reading level from spelling, so read the text aloud too.
   - `npm test` passes once all template text is replaced
7. See it: run `npm run dev` and open `http://localhost:5173/#course=<course-id>`. Drafts are listed there. The page reloads when you save a file, so keep one activity open while you write it: `#course=<course-id>&lesson=<id>`, `&lab=<id>` or `&assessment=<id>`. When a file has a mistake, the page shows which file, where and why. Fix it and the page comes back. Take the whole course yourself, in 3D and in the flat view. In a lab, also do a step wrong on purpose and break each safety rule once, to see what the learner is told.
8. Keep `status` at `draft` until the course has been reviewed (see [Review](#review)).

### Files of your own

Several teams merge at the same time. Put what is new into a file of its own, so that two pull requests never change the same lines:

- Hosts of your sources: `scripts/outbound-hosts/<course-id>.json` ([how](../privacy.md#adding-a-host)).
- The fields of study it belongs to: `content/fields/courses/<course-id>.json` ([how](fields.md#how-they-are-joined)).
- The license of a study model: `art/manifest/study/<id>.json`.
- Tests that play one course: `tests/content/<course-id>.test.ts`, with the helpers of `tests/content/play.ts`. `courses.test.ts` is for rules that hold for every course.

## Voice

Write like a patient person at the next bench who is good at this.

- Talk to the learner as "you". Use "we" only for something done together.
- Say the point first, then the reason, then an example.
- One idea in each step. Short sentences, common words, active verbs.
- Explain a new word the first time, in the same sentence, and put it in bold: "The **kerf** is the slot the saw cuts."
- Use the real name of a tool, part or idea. Do not swap it for a cute one.
- Praise what was done, not the person: "You checked the blade first" and not "You are so smart".
- A wrong answer is information. Say what happened and what to try. Never "Oops", "Wrong!" or "Easy, right?".
- No jokes at anyone's expense, no hype, no exclamation marks in feedback.
- Do not say what the learner feels, and never compare them with other learners.

## Reading level by age band

These limits are our own targets, set below the grade so that reading does not hide what a learner can do in math or a workshop. Grade level means the Flesch-Kincaid grade of the text without formulas and required technical words.

|                                    | K-2                          | 3-5                    | 6-8                      | 9-12                     | Adult                 | College and career                   |
| ---------------------------------- | ---------------------------- | ---------------------- | ------------------------ | ------------------------ | --------------------- | ------------------------------------ |
| Reading grade, at most             | 1                            | 3                      | 6                        | 8                        | 8                     | 10                                   |
| Words in a sentence, usually under | 8                            | 12                     | 16                       | 20                       | 20                    | 20                                   |
| Text in one step                   | One sentence                 | Two or three sentences | A short paragraph        | One or two paragraphs    | One or two paragraphs | One or two paragraphs                |
| New words in a lesson, at most     | 2                            | 4                      | 6                        | 8                        | 8                     | 10                                   |
| Minutes in a lesson                | 5                            | 5 to 10                | 10 to 15                 | 10 to 20                 | 10 to 20              | 10 to 25                             |
| Starts from                        | Things they can see or touch | Home, play and school  | How things work, and why | Real tasks and decisions | A job to get done     | A task from the work or study itself |

- **K-2:** everything works by listening. Use `narrated` steps, pictures, and item types without typing: `choice`, `match`, `order` and `hotspot`.
- **Adults** may need early skills. Give them adult situations and pictures, whatever the skill's grade.
- In a reading course, the passages themselves follow the grade being taught. The instructions around them follow this table.

## The lesson pattern

Every lesson has five parts in this order. A part can take more than one step.

| Part      | What it does                                                                             | Step types                                                 |
| --------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| **Hook**  | A real question or problem that needs today's idea. No definitions yet                   | `text`, `image`, `scene`                                   |
| **Teach** | One idea, in words and a picture together, then a worked example that shows the thinking | `text`, `image`, `math`, `narrated`, `example`             |
| **Try**   | The learner does it, close to the example, with feedback for the usual mistakes          | `widget`, `check`                                          |
| **Lab**   | Uses the idea on something real. The lesson ends by saying what the lab is for           | `scene` or `text` as a bridge. The lab is its own file     |
| **Check** | Shows what stayed, with less help and new examples                                       | The assessment, and a short `check` from an earlier lesson |

Why this order: the US Department of Education's practice guide [Organizing Instruction and Study to Improve Student Learning](https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/20072004.pdf) recommends mixing worked examples with problems, joining pictures with words, linking concrete and abstract forms, spacing practice, using quizzes to bring content back, and asking questions that need an explanation. It rates the evidence for quizzes and for deep questions as strong, and for the first four as moderate.

- Follow each worked example with a similar problem before showing another example.
- Ask at least one "why" or "what would happen if" question in each lesson.
- From the second lesson on, open or close with one `check` on an earlier lesson.
- Teach each new skill in at least two forms, such as `read` and `interact`, and list in `modalities` only the forms the lesson really offers. The engine switches form when a learner is stuck, so there must be another one.
- A stretch lesson goes deeper into the same idea. It is not more of the same exercises.

### A task for a helper

Some things need a person to judge: giving a talk, taking part in a discussion, reading aloud, a long text, a thing built by hand. Put them in a `helper` step at the end of a lesson of their own, at the end of the course ([fields](schema.md#lesson)). [The rule](../quality/state-alignment.md#standards-that-need-another-person) says which standards may use one.

- Teach and practice it first in the app. The helper only checks.
- Write points that anyone can see or hear, with yes or no: "Gave at least three facts", not "Spoke well". The helper is no teacher.
- Begin each point with what the learner did, in the past: "Said that the parts are equal".
- Lead each point back to the step that teaches it.
- Never ask for a stranger, a message or a name.
- Never ask for a recording, with one exception: where the standard itself asks for one (`SL.3.5`), a grown-up at home may record the learner **on the family's own device, outside the app**. Ryan allowed this on 2027-01-01 ([#1553](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1553)). The lesson must say that the app does not record and never gets the recording, that the family may say no, that no name, school or address is spoken, that nothing is put online or sent, and that it can be deleted afterward. It tells the child that it is all right if the course then stays unfinished. The task itself says that **only a grown-up at home** records, not a teacher or a friend, and repeats the rules in one line, because the grown-up may see only that page. Give it a lesson of its own, marked `grownUp`. `record-it-at-home` in the course `listen-ask-answer` is the example.
- The course is not finished before the helper has checked it, so give it a lesson of its own. The plan of the day prefers other lessons on the same skill. A learner without a helper can do everything else first.
- When a family may well say no, set `"optional": true`. The app then says that the task may be left out, and the course can be finished without it. Every skill of the course still needs a question or a task that is not optional.

## Labs

A lab is done, not read about. It must give the learner something to decide, measure or make.

- The `goal` describes a finished result that anyone could check.
- One action in each step, starting with a verb. Put steps in an `ordered` stage only when the order matters.
- Use a `range` check for real measurements, with the tolerance a careful beginner can reach.
- `feedback` says what to do differently. `hint` says where to look.
- Every step must work from the action list, without a mouse and without 3D.
- Set the rubric weight for `time` to 0, so that hurrying never pays. `targetMinutes` only helps with planning.
- Write units on every quantity. In US trades content use the units on the real tool, and give metric as well when it helps.

**Safety, for trades and science**

- Teach the hazard before the step where it matters. Say what can happen, why, and what a careful worker does.
- State it plainly and calmly. No gore and no scare stories.
- Every safety fact cites a source, such as an OSHA page. Settings such as voltage, amperage or speed come from a source, never from memory.
- Never show an unsafe act as a shortcut that works. Breaking a hazard rule stops the step and explains why.
- Do not write instructions for a child to do dangerous work at home. Say that real work needs training, protective equipment and a trained adult.
- The first lesson of each trade course says: "This simulation teaches ideas, steps and safety. It does not replace hands-on training with a qualified teacher."
- Give safety a rubric weight of at least 0.3 in a trades lab.
- List every tool skill that an activity uses in its `skills`. The planner reads that list to hold tool work back until the safety skills beneath it are shown (#122).

## Study model

Every course with a physical focus point shows it as a [study model](../environments/study-models.md): the learner sees it complete, transparent and cut open, in the room of the course. The skill in `.claude/skills/course-study-model/` leads an agent through the work step by step, for a new course and for one that is already written.

**Choose the subject.** Ask what the learner should understand from the inside. It is a body, a plant, an animal, a machine, a tool, a material, a place or an object that the skills are about, and not one that is only mentioned. When there is none, as in reading, writing or pure number work, write `"model": "none"` and the reason in `modelReason`.

**Use one model for several courses** when its parts and steps teach what each of them teaches, at a reading level that fits the youngest. Its words are shared, so a change for one course changes all of them, and the model needs a new review. A second model is better than one that says too much for one course and too little for another.

**Write the text of a part** for someone who cannot see it. Say what it looks like, then what it does. One to three short sentences are enough.

- Good: "Fine white hairs near the ends of the side roots. They help the roots to take in more water."
- Too little: "Root hairs."
- Needs the picture: "The thin things on the left."

**Say what is different** from the real thing in `simplifies`: sizes, colors, speed and what was left out.

**Use it three times**: in a `scene` step of the lesson that explains the subject, in steps of a lab, and in a `task` of the assessment.

- What the task asks for is taught in a lesson or lab, but it is not the same part, step or number.
- Only one part may fit the question. When "stem" and "tubes in the stem" are both parts, say which kind of thing you mean, also in the goal. At the level `independent`, the goal is all that a learner reads.
- With steps, the goal is closed under "Your goal". Put a number that a step needs into the step too, so that nobody has to look for it.
- The task tests the skill it is counted for. Finding a part and moving a slider is not enough by itself.
- Do not ask for a value that is set at the start.

[Labs](../environments/labs.md#study-models) lists every control and value that a check can use.

## Industry examples

An industry example shows somebody at work who needs what the course teaches. It takes about a minute: read a question, change one thing, and compare the way this course teaches with a familiar one. It never counts toward progress. The course page lists its examples under "Where people use this". The format is in [fields.md](fields.md#example).

1. Start from a real question of the industry, one that a person in that job would ask out loud: "Two teams need the same scanner. Can we avoid double booking?"
2. Choose one thing to change, with 3 to 9 settings. Include one where the familiar way does as well or better, if there is one. That is honest, and it shows when the method is worth the effort.
3. Work out both numbers for every setting. Write down how in the pull request, so that the reviewer can do it again.
4. In `says`, tell what this setting shows. Do not repeat the numbers, because the page has them and reads them aloud.
5. In `leavesOut`, name what would change the answer in a real case.
6. Write `made-up` for numbers you chose yourself. The page says so. For real ones, name the sources.
7. Open it at `#course=<course-id>&example=<id>`, listen to it once, and try it with the keyboard.

The reading level of the course applies. Show people of any kind in any job, and do not promise a job or a wage.

## Facts and sources

1. Read the source yourself, on the day you write. Do not write a fact from memory and look for a link later.
2. Prefer, in this order: the original document or data; a public agency, museum or university; a respected reference work. Do not cite a wiki, a content farm or another AI's text. Use them to find a better source.
3. Use two independent sources for anything disputed, surprising, or tied to safety, dates, numbers or a quotation.
4. Put the source id on the lesson step, lab, hazard or item that relies on it. Lab steps have no `sources` field, so cite at the lab or hazard.
5. When experts disagree, say so in one sentence and say what most evidence supports.
6. Work out every number again, including those in wrong options. Check that lab ranges match the lesson.
7. All wording is our own. Cite standards by code only. See [standards.md](standards.md).
8. Never invent a quotation, person, statistic or study. A made-up character in an exercise must be clearly made up.
9. If a fact cannot be confirmed, leave it out.

## Fair and worldwide

Learners come from everywhere, and many are children.

- Use names, homes, foods, jobs and families from many places, as a normal part of the exercise and not as decoration.
- Show people of every gender, age, skin color and body, including disabled people, in every kind of work. A welder, a nurse and an engineer can each be anyone.
- Do not assume a car, a garden, a parent of each gender, a holiday, money to spend, or an internet connection.
- Name peoples as they name themselves, and be specific: "the Haudenosaunee", not "ancient tribes". Living cultures are written about in the present tense.
- In history, say whose view a source gives, include the people it leaves out, and do not soften slavery, conquest or genocide. Match the detail to the age band.
- Credit discoveries to the places they came from, with a source. Many ideas in math and science have more than one origin.
- Give at least one example from outside the United States in each course, more in history and geography. Mark what is only true in the US, such as the National Electrical Code, inches or 120 V outlets.
- Treat trades and academic paths as equals. Never write that one is for people who could not do the other.
- An item must not depend on sport, religion, brands or local customs that a learner might not know.

## Assessment items

Rules 1 to 7 follow the [review of item-writing guidelines by Haladyna, Downing and Rodriguez (2002)](https://cpl.health.unm.edu/AssetListing/Writing-Questions-for-Learning-and-Assessment-2573/Rules-for-Multiple-Choice-Items-Haladyna-et-al-2002-5943).

1. One item tests one important thing. List one skill unless the item truly needs two.
2. Put the whole question in the prompt, so that it could be answered without seeing the options. A prompt may hold a text of several paragraphs. End it with the question in a paragraph of its own: the app sets that one in bold.
3. Three options are usually enough. Add a fourth only if it is a mistake people really make.
4. Wrong options come from real mistakes, and each has `feedback` that names the mistake. For a typed number, list the usual wrong answers in `mistakes`, each with its feedback.
5. Keep options alike in length, grammar and detail. Vary which one is right.
6. No trick questions, no "all of the above" or "none of the above", no double negatives. Avoid "not". If it is needed, make it **bold**.
7. No item gives away the answer to another.
8. Keep reading easy when the skill is not reading. Items for spatial, mechanical and procedural skills use a picture and make sense when read aloud.
9. Prefer items that apply an idea over items that repeat a definition. Use `task` for hands-on skills. A trades assessment for grade 9 and up has at least one.
10. `explanation` teaches: it says why the right answer is right, for learners who got it wrong and those who guessed.
11. A `hint` points at the next thought and does not cross out options. A `cost` of 0.25 is usual.
12. Write at least three items per skill in a course assessment: one easier, one on grade and one harder.

### Tagging difficulty

Difficulty is a number on one scale for all subjects. Start from the skill's grade:

| Grade    | K    | 1    | 2    | 3    | 4    | 5   | 6   | 7    | 8    | 9   | 10  | 11  | 12  |
| -------- | ---- | ---- | ---- | ---- | ---- | --- | --- | ---- | ---- | --- | --- | --- | --- |
| On grade | -4.3 | -3.1 | -2.1 | -1.3 | -0.6 | 0   | 0.5 | 0.95 | 1.35 | 1.7 | 2.0 | 2.3 | 2.6 |

| Level    | Number          | Choose it when                                                      |
| -------- | --------------- | ------------------------------------------------------------------- |
| Easier   | Subtract 0.5    | One step, close to the worked example, or with a picture that helps |
| On grade | As in the table | What a learner should do alone after the lesson                     |
| Harder   | Add 0.5         | Several steps, a new situation, or choosing which idea to use       |

The grade is where the skill is usually taught, not the learner's age. The table is copied from the [learning model](../adaptive/model.md#1-the-common-scale), which wins if the two ever differ.

### Placement items

The banks `content/banks/placement-<subject>-<band>.json` find a learner's starting level ([how](../adaptive/placement.md)). The rules above hold, with these changes:

- An item measures its first skill, and its bank covers every skill of the grade band.
- Write no `feedback` and no `hints`. A placement never says right or wrong. `explanation` is for reviewers and for later practice.
- From grade 3 up, give four options where a fourth honest mistake exists. Fewer guesses mean a surer result from 15 questions. Three are enough before grade 3, because the learner has to hold them in mind while listening.
- Keep the right answer from being the longest. A test checks this.
- Prompts for kindergarten to grade 2 are read aloud by the app, so they need no recording. Say what a picture shows in words, and never rely on spelling or punctuation that cannot be heard. The exceptions measure reading itself and must not be read aloud: the skills `ela.foundations.decode-short`, `decode-long`, `spelling`, `multisyllable` and `fluency`, and items that say "Look at".
- A child can fail an item of `decode-short` or `decode-long` because the question is harder to read than the word. So the app says what to do and leaves out the words to read. For this, begin the prompt with "Read this word:", "Read “rope”.", "Read the words." or "Read this:", and end it with one question. "Read this word: rope. Which one has the same middle sound?" is heard as "Read this word. Which one has the same middle sound?" If the question holds a word of the text or of an option, the child hears "Then read the question." in its place. A single word in quotation marks is heard as "the word in the question". Hearing this does not count as read aloud.
- Write a gap as `___` and a number to find as □. They are heard as "blank" and "an empty box".
- Cite a source for every date, number, quotation, law and safety rule, and for claims about the past or a place that a reader could doubt. An item that is answered by reasoning or by a plain definition needs none.
- Practical items ask with a picture and one or two short sentences. Their options are the letters in the picture. Put what a learner needs to answer into `alt`, in 160 characters.

## A worked example

A whole lesson for grade 3, on the skill `math.fractions.number-line`. It bridges to the woodshop: a ruler is a number line.

```json
{
  "id": "first-lesson",
  "title": "Read a ruler like a number line",
  "summary": "The marks between two whole numbers split one inch into equal parts.",
  "skills": ["math.fractions.number-line"],
  "modalities": ["read", "interact"],
  "minutes": 10,
  "steps": [
    {
      "id": "hook",
      "type": "text",
      "title": "Longer than 2, shorter than 3",
      "body": "Amina needs a shelf peg. The old peg is longer than 2 inches and shorter than 3 inches. How can she say exactly how long it is?"
    },
    {
      "id": "teach",
      "type": "image",
      "title": "Equal parts of one inch",
      "image": {
        "src": "media/ruler.svg",
        "alt": "A ruler from 0 to 3 inches. Three small marks between each pair of numbers split every inch into 4 equal parts."
      },
      "body": "Look between 2 and 3 on this ruler. Three small marks split the inch into 4 equal parts. Each part is one **fourth**, which means 1 of 4 equal parts."
    },
    {
      "id": "write-it",
      "type": "math",
      "tex": "2\\frac{3}{4}",
      "spoken": "two and three fourths",
      "body": "Start at 2. Count three small steps. You are at two and three fourths."
    },
    {
      "id": "worked",
      "type": "example",
      "problem": "A nail starts at 0. It ends one small mark after 1. How long is it?",
      "work": [
        "The last whole number it passes is 1.",
        "Each inch has 4 equal parts, so one small step is $\\frac{1}{4}$ inch."
      ],
      "answer": "The nail is $1\\frac{1}{4}$ inches long."
    },
    {
      "id": "try",
      "type": "check",
      "item": {
        "id": "peg-length",
        "type": "choice",
        "skills": ["math.fractions.number-line"],
        "prompt": "Each inch on a ruler has 4 equal parts. A peg starts at 0 and ends 2 small marks after 2. How long is it?",
        "options": [
          {
            "id": "a",
            "text": "$2\\frac{2}{4}$ inches"
          },
          {
            "id": "b",
            "text": "4 inches",
            "feedback": "You added 2 whole inches. The small marks are parts of one inch."
          },
          {
            "id": "c",
            "text": "$2\\frac{2}{3}$ inches",
            "feedback": "You counted 3 marks between the numbers. Count the spaces: there are 4."
          }
        ],
        "answer": "a",
        "hints": [{ "text": "How many equal spaces are there from 2 to 3?", "cost": 0.25 }],
        "explanation": "The peg passes 2 whole inches. Then it covers 2 of the 4 equal parts of the next inch, which is $\\frac{2}{4}$. It is $2\\frac{2}{4}$ inches long.",
        "difficulty": -1.8
      }
    },
    {
      "id": "why",
      "type": "text",
      "title": "Think about it",
      "body": "What if the small marks were not evenly spaced? Could you still trust the ruler?"
    },
    {
      "id": "bridge",
      "type": "text",
      "title": "Next, the lab",
      "body": "In the lab you will measure three pegs. You will find the one that fits Amina's shelf."
    }
  ]
}
```

What makes it work:

- The hook needs the idea. Nothing is defined until the learner has a reason to want it.
- One idea, one new word, explained where it appears.
- The worked example gives the thinking, and the question after it is close but not the same.
- Each wrong option comes from a likely mistake, and its feedback names that mistake.
- The "why" question has no score. It is there to make them think.

A test checks this example and the templates against the schema, so they stay correct when the schema changes.

## Review

Before a course is published, someone who did not write it takes it from start to end, as [content-review.md](../quality/content-review.md) describes. A test fails if a published course has no passed review. When the course is ready, add the label `review:needed` to its issue. The reviewer checks:

- [ ] Every fact matches its cited source, and every link opens
- [ ] Every answer, wrong option and number has been worked out again
- [ ] Safety content matches its source, and the owner has signed off trades safety
- [ ] Reading level and text length fit the band
- [ ] People, places and examples are fair and varied
- [ ] It works by keyboard, by screen reader and in the flat view, and every image has a useful `alt`
- [ ] Text in every picture is at least 1/25 as tall as the picture is wide, for example 24 in a drawing 600 wide. Learners can open a picture large, but should not have to
- [ ] Assessment items cover every skill at three difficulties
- [ ] Nothing is copied, and adapted media is listed in `THIRD-PARTY-NOTICES.md`
