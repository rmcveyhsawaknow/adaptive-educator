# Languages and other curricula

Decision record for #64, 2026-12-27. The app is in US English today. This page says how a second language and the curriculum of another country fit in, so nothing built now has to be undone.

## Where we stand

- About 1,000 sentences and labels are in the TypeScript code: roughly 570 in `src/app/`, 280 in `src/env/`, 130 in `src/engine/` and 90 in `src/ui/`. About 170 of them have values put into them, and some choose between "activity" and "activities" in code. This is a count by pattern, so take it as a size and not as a list.
- The content holds far more text than the code: about 1.2 MB of JSON in courses, banks and pathways.
- Dates, country names and voices take a language already, but it is fixed to English in several places.
- Skills have ids of our own. A standard is only a label on a skill (`framework` and `code`), so the learning engine does not depend on the US.

## Text of the app

Ranked:

1. **Chosen: our own small message files, one typed module for each language and area.** A message is a string or a function, such as `finished: (count: number) => ...`. English is the source, and the type check fails when another language lacks a message. It does not notice a translation that leaves out a value, so a test calls every message and looks for its values in the result. `Intl.PluralRules`, `Intl.NumberFormat` and `Intl.DateTimeFormat` are in every browser we support, so this needs no library. Each language is loaded on demand.
2. FormatJS or i18next. Translators know their file formats and tools exist for them. It costs a parser in the first load, which has a budget of 100 KB, and text can then no longer be checked by types. Take this if translators without a code editor join.
3. `Intl.MessageFormat`, built into the browser. It would be the best of both, but [the proposal](https://github.com/tc39/proposal-intl-messageformat) is at stage 1. Look again once it reaches stage 3.

Rules for the move:

- One sentence is one message. Never build a sentence from parts, because word order differs.
- The engine returns what it found as data, and `src/app/` turns it into words. The reason of a plan item is saved as words today, so an old plan would stay in the old language. Save the kind of reason and its ids in its place. That changes the saved plan, so it needs a step in `migrations` and a way to read older progress files.
- `<html lang>`, the voice, dates and numbers follow the chosen language. Layout uses `inline-start` and `inline-end`, so right-to-left text works.
- Typed answers follow the language too. `parseNumber` in `src/app/assessment/score.ts` reads "1,250" as 1250 and refuses "0,75", so a learner who writes a decimal comma would be marked wrong.
- The offline edition saves every script and every file of a saved course (`scripts/offline.ts`). It has to learn to save the chosen language only. The portable edition carries all of them.
- Languages are listed by their own name, and the choice is saved with the learner's preferences. Nothing is sent anywhere.

## Content in other languages

Ranked:

1. **Chosen: a file with only the words, beside the original.** `content/courses/fractions/es/lessons/one-part.json` holds the text by the id of the step, item or option it belongs to, so a new step in English moves nothing. Ids, answers, difficulty and scenes stay in one place, so a fix to an answer reaches every language, and progress carries over when the learner switches. The content check can list what is missing or older than the original.

   This needs ids or another fixed key for hints, `mistakes`, the lines of worked examples and the entries of a museum timeline, which have none today. Skills, subjects, pathways, banks and wings need word files too, and the index needs its titles in each language. The content check refuses such files until it knows them.
2. A full copy of the course for each language. It is simple, but answers and scenes drift apart, and progress would not carry over.
3. Every text field holds all languages. Each learner would download them all, and every course file would change.

A course appears in a language only when all of it is translated and a person who speaks the language has reviewed it, in the same way as [content review](quality/content-review.md). Machine translation is fine as a draft. It is not fine for safety text without that review. Pictures with words need a version for each language.

## Units

Ranked:

1. **Chosen: the author picks the unit that belongs to the job, and gives the other one where it helps.** A tape measure in inches is the subject of the lesson, and converting it would break the lesson.
2. A switch that converts everything. It turns 3/8 inch into 9.525 mm, which no tool shows.

A version of a trade course for metric countries is a course of its own with its own boards and tools. It teaches the same kind of skills, under its own skill ids.

## Curricula of other countries

Ranked:

1. **Chosen: list codes of other frameworks on the skills we have.** The `standards` field takes any framework. A country is added as a code list in `content/standards/` and as codes on skills. A skill it needs and we lack is a new skill.
2. A table that links the standards of one country to those of another. Two standards rarely match in full, so errors add up from table to table. [CASE](https://www.1edtech.org/standards/case) from 1EdTech is a format for such links. We can write that format from our skills if a school asks.
3. A skill graph for each country. Fractions are the same everywhere, and progress would be split.

What this needs when the first country is added:

- `grade` on a skill stays the US school year. The engine uses it for the difficulty, for where a learner starts and for which fundamentals are due. Show learners the name of the school year in their own country, from a small table by country.
- `baseline` is the set of fundamentals we promise. Another country can have its own set, as a list of skill ids beside its code list. The planner and the graph checks read `baseline` from the skill today, so the Adaptive team has to change that first.
- The reuse terms of each framework go in the [standards map](content/standards.md) first. Many allow codes only.
- A possible shared yardstick is UNESCO's Global Proficiency Framework for reading and mathematics, grades 1 to 9. We could not read its reuse terms yet, so nothing uses it.

## Order of work

1. Move the text of `src/app/` and `src/ui/` into English message files, one screen for each pull request. Start when the screens are settled, because this touches nearly every one and would collide with all teams today.
2. The same for `src/env/` and for the reasons from `src/engine/`.
3. The word files for content, with one short course in Spanish as the test. After English, Spanish is the language [most spoken in US homes](https://census.gov/library/stories/2022/12/languages-we-speak-in-united-states.html).
4. The first country outside the US, once someone who knows its curriculum can review it.

Until then, new code keeps whole sentences in one string, and formats dates and numbers with `Intl`.
