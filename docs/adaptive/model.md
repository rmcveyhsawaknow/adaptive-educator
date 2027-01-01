# Adaptive learning model

This is the specification for everything in `src/engine` that estimates, ranks, plans or recommends. Issues #21 to #29 implement it. Change this file first, then the code.

The choices were ranked on [issue #20](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/20) and then tested on simulated learners (#28). One fact drives most of them: there is no server, so there is no pooled learner data. A model that must be trained or calibrated on many learners cannot be used.

Numbers marked *assumed* are design choices, not measurements of real learners.

## 1. The common scale

Every ability and every difficulty is a number on one scale, in logits. The chance of a right answer depends on ability `θ`, item difficulty `b` and the guessing chance `c`:

```
known = 1 / (1 + e^-(θ - b))
P     = c + (1 - c) × known
```

`c` is `1 / options` for multiple choice and 0 for a typed answer or a hands-on step. It is known from the item, so nothing is calibrated. When ability equals difficulty, a learner knows the answer half the time. One logit higher, 73 percent.

An author gives each item a grade and one of three levels. On-grade difficulty (*assumed*):

| Grade | K | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `L(grade)` | -4.3 | -3.1 | -2.1 | -1.3 | -0.6 | 0 | 0.5 | 0.95 | 1.35 | 1.7 | 2.0 | 2.3 | 2.6 |

Zero is on-grade work in grade 5, so every item fits the -6 to 6 range of the [content schema](../content/schema.md). An easier item is 0.5 below and a harder one 0.5 above. The steps shrink because yearly growth on standardized tests falls sharply after the early grades [1]. A skill in the graph has a grade and one of the same three levels, and its difficulty is `L(grade)` plus or minus that step. "Above grade" compares the skill's grade with the learner's and ignores the step.

**After grade 12 (#570).** Years 13 to 16 carry the scale on, in college or in a trade or technician program. 13 is the first year:

| Year | 13 | 14 | 15 | 16 |
| --- | --- | --- | --- | --- |
| `L(year)` | 2.9 | 3.2 | 3.5 | 3.8 |

No measured growth covers these years for all learners, so the step of grades 10 to 12 is kept (*assumed*). In the content their band is `college-career`. It says how hard the work is. `adult` says who the learner is, and an adult may need grade 3 fractions. These skills are never part of the baseline, and each has at least one prerequisite, so there is always a way to it from school skills. No learner starts here because of an age or a setting. Section 7 says when the plan offers it.

An adult profile starts at grade 8 unless the learner picks another level.

So a placement error of half a logit is less than one grade in grade 2, but more than one grade in grade 10. Screens show a grade range, never a single grade, in the upper years.

## 2. How one answer changes an estimate

Each estimate is a mean `μ` and a variance `v`. A score `s` runs from 0 to 1, so a lab rubric can give part marks.

```
pull        = (s - P) × known / P
information = ((1 - P) / P) × known²
v' = 1 / (1 / v + information)
μ' = μ + v' × pull
```

This is an Elo-style update in which the step size comes from the uncertainty: large at first, small later. A right answer that could be a guess moves the estimate less than a typed one.

| Event | How it counts |
| --- | --- |
| First answer, no hint | Full |
| Right after a hint | `s = 0.5`, or the score itself when that is lower. This lowers the estimate when success was expected, on purpose: the learner needed help |
| Second try | Right counts as `s = 0.5`. Wrong is not counted again, and further tries are not scored |
| "I have not learned this yet" | `s = 0` with `c = 0`, because it is not a guess |
| An item with several skills | Each skill gets an equal share of the pull and the information, because we cannot tell which one decided it |
| Lab step | One item with `c = 0`, `s` from the rubric |
| A task that a helper checked | `s = 1` when it is done, or else the share of points the helper ticked but at most 0.6, with `c = 0`. The pull and the information are halved (*assumed*), because the helper knows the learner and is not trained to judge. It is no behavior signal |
| Skipped or timed out | Not scored and not used by any model |
| Text that was not read aloud, for a skill with a verbal weight under 0.3 | The pull and the information are multiplied by `R`, the chance that the learner could read it. Under 0.5 the answer changes nothing. See below and section 10 |

Where a rule needs right or wrong, a score of 0.7 or more is right.

The **reading estimate** is today's mean over the skills with a verbal weight of 0.6 or more and direct evidence, weighted by their information. Until there is any, no text is held back. It moves as the learner improves.

**Text in the way.** `R = 1 / (1 + e^-(reading estimate - L(grade of the skill) + 1))`. For a skill above grade 10, `L(10)` is used, because the text of our courses never asks for a higher reading grade, however hard the skill is. `R` is 0.73 for a reader on grade level and 0.5 for one who reads a logit below it (*assumed*). Right and wrong answers get the same weight. If only wrong answers counted less, estimates would lean upward, and a weak reader could pass a safety skill by guessing. Placement and the behavior signals leave out answers by the same limit, and count the rest in full. What a placement keeps as evidence for strengths is weighted by `R` like any other answer. When `R` is under 0.73, which is below grade level, and nobody has read the question aloud, lessons and course assessments offer it (`Mastery.offersReading`). It does not ask someone who has turned reading aloud on or off in the settings.

## 3. Placement (#21)

| | |
| --- | --- |
| Inputs | Grade, item bank with difficulties, answers |
| Cold start | Mean `L(grade)`, standard deviation 1.5. With no grade, mean -0.6 and standard deviation 2.5, which covers the whole scale |
| Next item | Only items that give at least half the information of the best one take part. Among them: the domain asked about least, then the skill asked about least, then the most information. The best item is as hard as the estimate for typed answers, and 0.31 easier with four options |
| Update | Exact Bayesian update on a grid from 6 below to 6 above the starting level, in steps of 0.1. Each point is multiplied by `P^s × (1 - P)^(1 - s)` |
| Stop | After 8 items or more once the standard deviation is 0.6 or less, or at 15 items, or when 10 minutes have passed. An item that is open at 10 minutes may be finished. Also after 5 answers that the reading rule left out. With fewer than 4 answers that count there is no result, and nothing changes (*assumed*) |
| Outputs | Ability and standard deviation per subject and per domain, and a plain-language report with a grade range |

Every baseline subject is placed, plus a short hands-on reasoning set for spatial, mechanical and procedural work. The set needs no reading. The reading test comes first, because the reading rule in section 2 depends on it. An answer that rule leaves out does not count towards the estimate either. The rule uses the reading level at the start of the placement for all of its answers. One placement measures one subject, and an item measures its first skill.

**Domains.** A domain is the second part of a skill id, such as fractions in math. It is expected to sit within 0.35 of its subject (*assumed*). Its answers are compared with the subject estimate: with `G = Σ pull` and `I = Σ information` from section 2, the domain differs by `v × G`, where `v = 1 / (1 / 0.35² + I)`. Its variance is `sd² + v`. Three or four answers per domain say little, so this difference stays small. Mastery finds the real gaps.

**Stopping and retaking.** A learner can stop between items and carry on, from the same start. Kindergarten to grade 2 are offered a break every 5 items. Estimates change only when a placement is complete. A retake starts from the average estimate over the subject today. Its standard deviation is that of the last placement, grown as in section 4, and kept between 1.0 and 1.5. A first placement after some lessons starts from the same average with standard deviation 1.5, unless the grade is not known.

**Seeding mastery.** Every skill without answers from lessons starts with the mean of its domain, and variance `domain variance + 0.5² - 0.35²`. A skill in a domain without answers gets the subject mean and variance `sd² + 0.5²`. This seed is also kept unchanged for the *already known* rule below. The 0.5 is how far single skills are expected to sit from the subject level (*assumed*).

A skill with answers of its own knows more than a placement does. Its estimate and the seed are averaged, each weighted by one over its variance. A retake can therefore not erase what lessons showed.

**The report** names up to three skills that the learner is proficient in with at least 80 percent chance, hardest first. Then it names the grades whose level is within one standard deviation: those the answers are typical for. Years after grade 12 are named only in a subject that has skills for them. Then it lists up to three places to start: the easiest skills with less than an even chance of proficiency whose prerequisites have more. Work at the learner's own level goes right only about half the time, so these can sit a grade or two below that range. It says the result is rough when the standard deviation is above 0.6.

## 4. Mastery (#22)

| | |
| --- | --- |
| Inputs | Scored events, day, skill graph |
| Cold start | The placement seed. Without placement, `L(grade)` of the learner with variance `1.5² + 0.5²`. Without a grade, the grade of the skill. A skill after grade 12 starts from the average of its prerequisites instead |
| Update | Before each scored answer add 0.04 to the mean, the expected gain from practice, and 0.01 to the variance. Then apply section 2 |
| Outputs | Mean, variance, state and recall per skill |

**Spread to neighbors.** When a mean rises by `x`, prerequisites with no direct answers yet rise by `0.3x`. When it falls, skills that build on it and have no direct answers fall by the same share. When an item has several skills, all of them are updated before any change spreads. It goes one step only and never changes a variance. A skill after grade 12 without direct answers is different: it moves by the average change of its prerequisites, up and down and through every step, also after a placement. Otherwise a check taken early would hide it for good. The rules below need direct answers or the placement seed, so spread alone cannot create a claim.

**States.** `b` is the skill's own difficulty.

| State | Rule |
| --- | --- |
| Not started | No scored answers |
| Learning | Anything below proficient |
| Proficient | At least 4 answers, and an 80 percent chance that `known` is 0.70 or more at difficulty `b` |
| Mastered | The same at 0.85, and success on at least 2 different days |
| Needs review | Meets the proficient rule today, and predicted recall is under 0.80 |

A skill with no answers counts as *already known* when the placement seed gives a 95 percent chance that it is proficient. The plan then skips it, and the learner can still open it. It stays secure through its first three answers, as long as today's estimate still gives an 80 percent chance that it is proficient.

**Forgetting.** Recall after `d` days is `2^(-d / h)`, the form used in half-life regression [2]. The half-life `h` starts at 7 days (*assumed*) and changes at the first scored answer of a new day:

`d` counts from the last scored answer, right or wrong.

- Right: `h × (1.2 + 2 × (1 - recall))`. Recalling something nearly forgotten strengthens it most.
- Wrong: `h × 0.6`.
- `h` stays between 3 and 180 days. The variance grows by 0.003 per day since the last answer or placement. This applies whenever a state is read, and is stored at the next answer. An old estimate becomes less certain, not lower.

A proficient skill is due for review when recall drops below 0.80, which is after about a third of its half-life.

## 5. Strengths (#23)

Eight dimensions: verbal, quantitative, spatial, mechanical, procedural, scientific, creative, social. Each skill carries weights over them that sum to 1.

| | |
| --- | --- |
| Inputs | Direct answers only, from placement, lessons, stretch work and labs, with skill weights. Estimates spread from neighbors are not used |
| Cold start | Every dimension 0 with standard deviation 0.8. The overall level is 0 with standard deviation 1.2 |
| Outputs | For each dimension: score, standard deviation, confidence and the skills behind it |

**Update.** For each skill keep two running sums over its direct answers, where `n` is the number of earlier practice answers on that skill and `μ` is the estimate before the answer and before the 0.04 is added:

```
I += information
Y += information × (μ - 0.04 × n) + pull
```

`Y / I - L(grade)` uses the learner's own grade, not the skill's. It is how far the learner is above grade on that skill, after removing the gain that practice alone should bring. What remains is level reached plus faster or slower growth than expected. Without this step, whatever the plan schedules most would look like a strength.

Then solve one small regression for the overall level `G` and the eight dimension values `A` together, each skill counting with weight `1 / (1/I + 0.5²)`. Skills with `I` under 0.05 are left out:

```
Y / I - L(grade) = G + Σ weight(d) × A(d)
```

The score of a dimension is `A(d)` minus the learner's own average. Its confidence is the chance that this is above zero. Learners are compared with themselves, never with other people.

**Shown to the learner:**

| Confidence | Shown as |
| --- | --- |
| 0.80 or more | A strength |
| 0.20 to 0.80 | Not sure yet, with an activity that would tell us more |
| Under 0.20 | "Growing area". Shown only in the detailed view |

History keeps one snapshot of all eight scores per week, for five years. A learner can dismiss a strength, which the app then neither names nor plans from. They can also reset all of them, which forgets the evidence and the behavior signals but not what they know.

### Behavior signals

These describe how the learner works. They are never mixed into a strength score. Each is a running average with a half-life of 30 days, and is shown only after 20 events, while at least 5 events' worth of weight has not faded.

| Signal | Measure | Used for |
| --- | --- | --- |
| Persistence | Misses tried again plus activities finished, as a share of misses plus activities finished or left. Assessments offer no second try, so misses there do not count. Leaving a lesson that only waits for a helper does not count either, nor does one whose task was left out | How soon a scaffold is offered |
| Pace | Typical seconds for a right answer: the mean of the logarithm, so a few slow answers change little. Over 10 minutes counts as a break | How many items fit in a session |
| Hint use | Hints per item, and success after a hint | Scaffold choice |
| Modality | Success minus predicted success for each form, on first tries without hints. Each form's average is drawn toward zero as if forms differ by about 0.1. A form is named only when there is a 90 percent chance that it is ahead of the next one. With two equal forms, that names one for about 1 learner in 10 | Which form is offered first |
| Hands-on lead | Success minus predicted success in interactive and hands-on work, less the same for reading, watching and listening | Lab share in the plan, evidence text |

**Modality is not a learning style.** A large review found no adequate evidence for matching teaching to a learner's supposed style [3]. So the app never says "you are a visual learner". It offers first the form that has worked better so far, always offers the others, and gives every new skill in at least two forms.

## 6. Interests (#24)

| | |
| --- | --- |
| Inputs | Inventory answers, free choices together with what else was on offer, and time spent in a chosen course |
| Cold start | Six zeros: Realistic, Investigative, Artistic, Social, Enterprising, Conventional |
| Outputs | Six values, and whether there is enough evidence to use them |

**Inventory.** Rated from 1 to 5. Grade 6 and up: five statements per type, 30 in all. Grades 3 to 5: three per type. Kindergarten to grade 2: two per type, with pictures, read aloud and answered with no, maybe or yes (1, 3, 5). For a type with `n` answers, the value moves to the mean answer minus 3 by the share `n / (n + 0.9)` (*assumed*). From zero, five answers give 0.85 times that. So a later inventory mostly replaces what choices suggested, and a skipped type stays as it was.

**Choices.** The chance of picking option `k` from an offer is taken as `e^(x_k · i)` divided by the sum over the offer, where `x_k` is the option's interest profile. After a choice:

```
i += 0.25 × (x_chosen - expected x over the offer)
```

A choice counts only against what was really offered, so interest in a subject the learner has never seen is unknown, not low. Options without a profile are left out. A choice between options with the same profile says nothing. Plan items of the same course are one option.

**Time spent.** Ten minutes in a course after choosing it count as choosing it a second time, once per choice (*assumed*). Time beyond what an activity needs is not used, because a learner who finds it hard also takes longer. A new choice ends the count for the one before it.

**Enough evidence.** Interests are used once every type has an inventory answer, or after 10 choices. Skipping the inventory counts as having been offered it.

**Fading.** Values shrink toward zero with a half-life of 180 days (*assumed*), and the inventory is offered again after 180 days.

**Wording must be our own.** The RIASEC model can be used, but the O\*NET Interest Profiler's text is licensed either without changes, or under developer terms with extra duties [4]. Neither fits our [licensing policy](../licensing.md). #24 writes original statements.

## 7. The plan (#25)

| | |
| --- | --- |
| Inputs | Mastery, strengths, interests, skill graph, the activities the content has, what was finished, and the time available: 25 minutes a day unless the learner says otherwise |
| Cold start | The placement seed. Stretch follows the highest scores even before they are confident |
| Update | Rebuilt after every session. The same state and time give the same plan. The date is the seed that decides between equals |
| Outputs | Ordered activities for the day and the week, each with a track and a reason |

Shares depend on how much of the required baseline is secure. Required means every baseline skill up to the learner's grade, and secure means proficient, mastered, needs review or already known.

| Baseline secure | Baseline | Stretch | Exploration |
| --- | --- | --- | --- |
| Under 50% | 70% | 18% | 12% |
| 50% to 80% | 60% | 25% | 15% |
| 80% to 100% | Falls steadily to 25% | Rises steadily to 55% | Rises steadily to 20% |

For each activity, every track earns its current share as credit. The track with the most credit is served and pays 1. Only finished work is settled, so skipped baseline work stays owed, up to 3 activities. Credit uses today's shares, so baseline work done earlier never counts against the baseline later. A track with nothing to offer gives its turn away. The 25 percent that remains at the end is review.

- **Baseline:** skills due for review first, least remembered first. Then the lowest-grade open skill whose prerequisites are secure. Within a grade, subjects take turns, and then the skill closest to proficient comes first. A prerequisite that no activity teaches yet does not block what follows.
  - **Work far below grade (#372).** A skill more than two grades below the learner's grade is *assumed* when they likely have it. It then does not block what builds on it. Without this, a new grade 8 learner started with a grade 3 lesson. Safety skills are never assumed, and an assumed skill does not count as secure.
    - *While the check of its subject waits*, such a skill is left out of core work, and so are activities that are mainly about it. That ends when the learner's answers have lowered its estimate to where they more likely do not have it. When the content has nothing nearer, core work gives its turn away and keeps its credit. Exploration may still offer these activities, and a path shows them when it has no other step.
    - *After the check*, a skill is assumed at 80% confidence or more, and it comes last instead of first. A real gap falls below that, so the lowest gap comes first.
    - Two grades is a judgment, not a measurement. Section 11 compares the 80% with other limits.
- **Stretch:** the open skill with the highest `Σ weight(d) × (1 + score(d))` over the top two dimensions, leaving out those the learner dismissed. Baseline subjects must be above grade. Other subjects may start up to two grades below, because the learner may be new to them. Difficulty is at most 0.5 above the current estimate. If nothing fits, use any skill within 1.0 of the estimate. A skill of a path the learner follows gets 1 more (section 9). Apart from safety, stretch does not wait for prerequisites to be secure, because proving that takes many answers. The difficulty limit keeps it within reach.
  A skill of a route the learner leans toward gets the lean, which is less than 1 (section 17).
- **Exploration:** an offer of three subjects, led by those with the least evidence. A trade is always one of them while there is one left to try. For each, the offer is the next new activity of the course whose difficulty is closest to 1.0 below the estimate. The one with the least evidence is suggested, or the best match once interests are known or the learner leans toward a route (section 17). The learner picks.

**After grade 12 (#570).** Stretch and exploration offer a skill after grade 12 only when it is less than 0.5 above the estimate and each prerequisite that something teaches is secure, or proficient with at least an even chance. So a strong learner in grade 10 or an adult who tested well gets there, and a new grade 12 learner first shows the skills below. An even chance is enough because the difficulty limit and the first answers correct a wrong guess quickly (*assumed*). A subject that only starts after grade 12 gets its check at the same moment, not before. Every course stays open to anyone, and asking for the way to such a skill gives the first open step beneath it, down to the basics.

**A chosen field or industry (#579).** The plan leads there from the learner's present level. Its way is the skills of the field and everything they build on.
- In stretch, a skill on the way gets 1 more, like one of a followed path, and never both.
- In core work, the order of grades and subjects stays. Between two skills of the same grade in subjects whose turn it is, the one on the way comes first. On a day with one core activity that is mostly the subject the field builds on, until that grade's skills on the way are done. The shares do not change, and no core skill is left out.
- The reason names the choice, and says whether the skill is part of the field or leads to it. With several choices it names the first one that has the skill itself, or else the first it leads to.
- When the learner takes the choice back, the items that name it leave the plan of that day.
- Asking for the way to a field (or a path) leaves out assumed skills far below grade, unless nothing else is left.

**Safety first (#122).** An activity is planned only when the learner has shown every `practical.safety` skill beneath each of its skills, however far down, in at least 4 answers of their own. The skill must be secure, and the estimate from those answers alone (`Σ (I × θ + pull) / Σ I`, as in section 5) must be at the proficient bar or above. A placement or a high grade cannot make up for wrong answers, because knowing math or tools says nothing about safe habits. The forecast does not count either. Where an activity is held back, the plan offers its first missing safety skill in the same track. When no activity teaches that, the activity stays out of the plan, and what builds on it is not blocked. After "Reset my strengths" the learner shows safety again, because the answers behind it are gone. The course itself stays open, as section 10 asks.

**Activities.** A skill is practiced through its next new activity in course order, or else the one finished longest ago. An activity that is mainly about another skill comes last, and only when the learner is ready for that skill too. A lesson that ends with a task for a helper comes after every other activity of the skill, because it waits for somebody. Each skill comes up at most once a day, so practice is spread out, and each activity once per plan.

**Today and the week.** On the same day, a new plan keeps what is done and every open item that still makes sense, and fills the time that is left. When all of it is done, the day is over, unless the learner asks for more. An activity may run over the time by half its length. When the next one is too long, another track takes the turn. The six days after are a forecast. It takes a skill as learned after two activities.

**Checks.** A subject with a placement that was not taken gets one as the first item of a day, one subject a day and not on a day with a placement. Checks do not use credit.

**Swaps.** A learner can swap any item. Its skill, or the courses of the offer, stay away for the day. The baseline comes back in the next plan.

## 8. Within a session (#26)

| | |
| --- | --- |
| Inputs | Current skill estimate, answers in this activity, behavior signals |
| Cold start | The seeded estimate for the skill |
| Update | After every answer |
| Outputs | Difficulty of the next item, scaffold, form of presentation, and an event for each change |

- **Target success** is 78 percent, or 72 percent for stretch work. The band is 70 to 85 percent over a week. Theory puts the best rate for learning near 85 percent, but only for two-choice tasks and certain kinds of learner model [5], and at least one adaptive practice system has aimed for 75 [6]. The target sits between them.
- **Next item:** choose the answer format first, then solve section 1 with its `c` for the difficulty that gives the target: `known = (target - c) / (1 - c)`. The result stays within 1.5 of the skill's difficulty, before the steps below.
- **Two misses in a row:** the next item is 0.7 easier and comes with a hint. **Three:** a worked example. **Four:** switch to a prerequisite, with an item on it and a lesson to go back to when the content has them. This meets the "within three attempts" rule in #26.
- A second try that misses counts as a miss. A right answer, or a partly right one from 0.7 up, ends the row. Where one kind of help is missing, the kind before it is used.
- **Four right in a row without hints:** the next item is 0.5 harder, for as long as the row lasts. Second tries neither add to the row nor end it.
- **Behavior signals.** Below 50 percent persistence, each kind of help comes one miss sooner. The easier item does not, so the success target stays the same. Below 40 percent success after hints, worked examples take the place of hints. The form that has worked best is offered first when a learner looks for another way in (*all assumed*).
- **From a fixed set.** Lessons hold written items, so the engine takes the one closest to the wanted difficulty. When two are equally close, the item the author planned is used.
- **A hint the app opened** is not a sign that the learner needed help. The item counts as 0.5 easier (*assumed*), and the score counts in full. A hint the learner asks for follows section 2.
- **Each change is an event** (`adapted`), recorded once: an item with a better or worse chance of success than the planned one, a hint opened by the app, a worked example, a prerequisite, or a form put first.

## 9. Pathways (#27)

| | |
| --- | --- |
| Inputs | Strength scores, interests, pathway profiles, and what the learner decided about each path |
| Cold start | No recommendation. The pathway page shows all pathways and tasters |
| Update | After each session |
| Outputs | Ranked pathways, each with a match, the evidence for it, a taster and next courses |

```
clarity = size / (size + 1), where size is the length of the interest vector
match   = 0.5 × similarity(strengths, pathway strengths) + 0.5 × clarity × similarity(interests, pathway interests)
```

Similarity is the cosine after subtracting each profile's average. Unsure strengths are already pulled toward zero, so they count less than sure ones. Clarity does the same for faint or faded interests.

After labs the learner can say which kind of path they want more of. That lean is added to the match of each path of the family (section 17).

**Evidence needed.** At least 4 of the 8 dimensions have a standard deviation under 0.48, and the learner has finished the inventory or made 10 choices.

**What is shown.** The top three, and also the best match from any family (trade, technical, advanced) missing from them. The match itself is never shown, because it only orders paths and is not a chance of success.

**Reasons.** A reason names up to two strengths (section 5 calls them one) and up to two interests that matter on the path. One matters when its weight is above the average weight of the path. An interest is named from a value of 0.5 up (*assumed*), when it is also above the learner's own average. The page of a path also names what it needs that is below the learner's average so far.

**The learner decides.** A path that was turned down is not suggested, and the next one takes its place. That can leave a family out, and every path stays on the full list. A strength the learner dismissed counts as neither high nor low. A followed path comes first on the page, and its skills get 1 added to their value in stretch work (*assumed*). Opening one of several paths is a free choice in the sense of section 6, unless the learner already follows it.

## 10. Fairness rules

These are requirements, and each needs a test.

1. **Nothing is locked.** Every pathway and course can be opened at any time. A recommendation changes the order, not the access.
2. **Thin evidence is shown as uncertain.** Below the thresholds above, the app says it does not know yet.
3. **Reading must not hide other strengths.** Placement is read aloud in every subject except reading itself. Items for spatial, mechanical and procedural skills are visual and are read aloud by default, and every other item can be. Text that could block the learner counts less as evidence for another skill, or not at all. Section 11 shows that this last step alone is not enough.
4. **Every recommendation shows its reason**, in the learner's words, with the skills behind it. This holds for plan items, the forecast for the week, paths and strengths, on the screen and in the printed report (#29).
5. **No comparison with other learners**, no labels for kinds of people, no fixed-ability wording.
6. **All three families stay visible.** A learner strong in school subjects still sees trades, and the other way round.
7. **Age, name, avatar and room choice are never inputs** to strengths, interests or pathways. Grade sets the starting level only.
8. **The learner can disagree.** They can dismiss a strength or pathway, retake placement and reset interests.

## 11. What the simulation showed

The simulated learners follow rules of their own for learning, forgetting and slips. They share three things with the engine: the answer curve, the way aptitudes combine, and the way interests drive choices. So these results are close to a best case.

The chosen model, 400 simulated learners over 12 weeks, against the simpler option for each part:

| Question | Chosen | Alternative |
| --- | --- | --- |
| Allow for guessing? | Placement error 0.67, bias -0.08 | Plain Rasch: error 0.75, bias +0.21. It overrates learners |
| Estimate the eight dimensions together? | Rank correlation with the truth 0.73 | Weighted average per dimension: 0.65 |
| Remove expected practice gain? | 0.73 | Not removed: 0.70. A small gain, kept because it also stops the plan's own choices from looking like strengths |
| Hold back text the learner may not be able to read? | A severe reading difficulty lowers hands-on estimates by 0.18 logits (400 learners, 3 in 10 practice items not read aloud) | Counting it all: 0.28 logits. More rules are compared below |

These change two starting choices from the issue. Plain Rasch gains a fixed guessing chance, and the weighted strength score becomes a joint estimate. The reading rule helps but does not remove the loss, so reading hands-on items aloud by default is a requirement.

The first reading rule dropped every silent answer unless the reading estimate was a logit **above** the grade of the skill. Learners who read on grade level got no credit for hands-on, science and math work they had read by themselves (#370). These rules were compared over 12 weeks, the first two on 400 learners and the others on 200. The first two columns show the loss from a severe reading difficulty:

| Rule | 3 in 10 silent | All silent | Hands-on skills with 4 answers or more, all silent | Strength correlation, all silent |
| --- | --- | --- | --- | --- |
| **Weight `R`, nothing under 0.5** | 0.18 | 0.69 | 13.3 | 0.71 |
| Drop unless reading is a logit above grade (first rule) | 0.12 | 0.55 | 6.8 | 0.65 |
| Drop below grade | 0.18 | 0.75 | 9.7 | 0.70 |
| Drop when reading is a logit below grade | 0.23 | 0.81 | 12.7 | 0.72 |
| Count everything | 0.28 | 0.85 | 15.0 | 0.75 |

Rules that weigh only wrong answers less had a smaller loss when all is silent, 0.41 to 0.52 on 80 to 120 learners. They were turned down because they overrate learners: someone right 6 times in 10 was called proficient.

**No fair rule keeps the loss within 0.3 when a learner with a severe reading difficulty reads everything alone.** The limit holds for the usual mix only, so reading aloud is the real protection.

So the app offers it (#385). When text may be in the way, a lesson or an assessment asks "Would you like to hear this question?", with the answers Yes, Always and No. After a No it does not ask again until the end of the activity. The simulation starts with nothing read aloud, over 12 weeks (80 learners, 60 for the last column):

| Offer when `R` is under | Learners say | Loss from a severe reading difficulty | Practice with an offer, learners without the difficulty |
| --- | --- | --- | --- |
| No offer taken | | 0.76 | |
| **0.73, a reader on grade level** | Yes 3 times in 10, always 1 time in 20 | 0.19 | 1% |
| 0.73 | Yes 1 time in 2, never always | 0.65 | 3% |
| 0.5, where answers stop counting | Yes 3 times in 10, always 1 time in 20 | 0.37 | under 1% |
| 0.5 | Yes 1 time in 2, never always | 0.68 | 1% |

"Always" does nearly all of the work, because the engine only sees that text is in the way after many answers. How often real learners say yes is not known.

Answers dropped by the first rule are not counted again from the event log, because no version with that rule was released.

For work far below grade that a checked learner likely has (section 7), 200 learners over 12 weeks and 100 over 36:

| Rule | Baseline truly known after 12 weeks | After 36 weeks | Coverage gained in 12 weeks, 10th percentile |
| --- | --- | --- | --- |
| **Last, from 80% confidence** | 77% | 91% | 14 points |
| Last, from 50% confidence | 77% | 89% | 7 points |
| No rule, lowest grade first | 76% | 90% | 16 points |

The simulation has no waiting checks, because every learner there takes the placement on day one. That half of the rule is tested on the real courses.

Placement was built later, in #21, and measured on 300 learners with a fixed bank of 156 items per subject:

| Question | Chosen | Alternatives |
| --- | --- | --- |
| How good must an item be to be used for balance? | Half the information of the best: error 0.66, 96% reach the confidence target | No balance between domains: 0.66 and 97%. A fifth of the best: 0.66 and 91% |
| Estimate domains apart from the subject? | Yes. Error per domain 0.70, the same as using the subject level. With large gaps between domains (0.8 logits), 0.90 | Subject level only: 0.70, and 0.93 with large gaps. The gain is small, so nothing should be claimed about a domain from placement alone |

How many items a quick check needs was measured in #26 on 100 learners, with items 0.8 logits apart, hints and second tries. Success is that of first tries:

| Items per check | Mean success | Learner-weeks inside the 70 to 85% band |
| --- | --- | --- |
| Written to order, without hints or second tries | 76% | 89% |
| 5 | 77% | 91% |
| 3 | 77% | 85% |
| 1, so nothing to choose from | 77% | 75% |

Three items get most of the gain, so authors are asked for one easier and one harder item beside the planned one.

### Thresholds enforced by #28

| Measure | Threshold | Measured |
| --- | --- | --- |
| Placement error (root mean square) | at most 0.75 logits | 0.66 |
| Placement bias | within 0.2 | -0.06 |
| Placements within one logit | at least 80% | 87% |
| Placements that reach the 0.6 confidence target within 15 items | at least 85% | 96% |
| Mean success rate after week 2 | 70 to 85% | 77% |
| Learner-weeks inside that band | at least 80% | 86% |
| The same with three fixed items per check | at least 80% | 85% |
| Proficient claims that are true | at least 90% | 99% |
| Already known claims that are true | at least 95% | 99% |
| Baseline share for any learner while under 80% secure | at least 50% | 58% |
| Baseline share once 80% is secure, average | at least 35% | 48% |
| Baseline coverage gained in 12 weeks, 10th percentile | at least 10 points | 14 |
| Baseline truly known after 36 weeks, average | at least 80% | 91% |
| The same as estimated by the engine | at least 80% | 89% |
| Stretch work above grade | at least 40% | 51% |
| Strength rank correlation with the truth | at least 0.65 | 0.73 |
| True top strength in the top three (chance: 38%) | at least 80% | 87% |
| Named strengths that are real (chance: 50%) | at least 85% | 94% |
| Interest rank correlation with the truth | at least 0.75 | 0.82 |
| The same from choices alone, with random inventory answers | at least 0.30 | 0.48 |
| Pathway ranked first from the true profile is in the top three (chance: 33%) | at least 80% | 90% |
| Hands-on level lost to a severe reading difficulty, 3 in 10 practice items silent | within 0.3 logits | 0.18 |
| The same with all practice silent and no offer taken. Not good enough, and limited only so that it cannot grow unnoticed | at most 0.8 logits | 0.76 |
| The same when learners take 3 offers in 10 to hear a question, and ask for it always at 1 in 20 | within 0.3 logits | 0.19 |
| Hands-on skills with 4 answers or more after 12 silent weeks, typical reader | at least 10 | 12.1 |
| Proficient claims that are true, all practice silent | at least 90% | 99% |
| Authors misjudge aptitude weights: rank correlation | at least 0.55 | 0.66 |
| Authors misjudge aptitude weights: named strengths that are real | at least 80% | 89% |
| Authors misjudge whole subjects: named strengths that are real | at least 75% | 85% |
| Authors misjudge whole subjects: proficient claims that are true | at least 85% | 98% |

200 learners over 12 weeks, 60 for the 36-week rows, and 80 to 100 for three fixed items, for choices alone, and for the rows below it except pathways. Learning gains in these rows come from the simulation's assumed learning rate. They are not a forecast.

In the 400-learner run, pathway recommendations appeared for 83 percent of learners by week 4 and nearly all by week 12. The pathway row shows that the engine finds the pathway its own matching rule would choose from the true profile. It does not show that the rule suits real people.

Rules the simulation does not cover, which unit tests must: the 10-minute stop, breaks, resuming and retakes of placement, the plan's checks, swaps, forecast and gaps in content, hint and retry scoring, part marks, behavior signals, interest fading and time spent, the scaffolds, the three-, four-miss and four-in-a-row rules, and the rule that shows every pathway family.

## 12. Risks and limits

- **Simulated learners are not children.** The simulation shows the logic is sound if learning works roughly as assumed. It says nothing about how much real learners will gain. Playtests must check that.
- **Difficulty is an author's estimate.** Item errors average out. A whole subject judged too hard or too easy looks like a weakness or a strength. With a typical subject error of 0.6 logits, placement error rises from about 0.65 to 0.81, and about one named strength in six is wrong. The content review (#69) must compare difficulty across subjects, not only within them.
- **Placement alone says little about strengths.** Right after it, the correlation with the truth is about 0.42. Creative and social strengths have almost no evidence until the learner tries such work.
- **The model is cautious.** Nearly all proficient claims are true, but some learners practice a skill they already have. Right after placement the engine counts 39 percent of the baseline as secure when 67 percent is. A "show me I know this" check per skill keeps that short.
- **A device may be shared.** Two people on one profile corrupt it. Profiles are separate and easy to switch.
- **Weights are judgments.** Which skills count as "mechanical" is decided by content authors, and needs the bias review in #69.
- **This is guidance.** It is not a diagnosis, a credential or a prediction of what someone can become.

## 13. Need for people (#571)

| | |
| --- | --- |
| Inputs | The [need files](../content/fields.md#need): numbers from statistical offices, agencies, surveys and industry studies, and drivers |
| Cold start | None. It says nothing about the learner |
| Outputs | For one field or industry, in the US or worldwide: people now, growth, openings a year, its jobs, and a direction for later. Each number has its source, its years and its kind |

- **Whose numbers.** A field counts the people in its jobs, by occupation code. An industry counts everyone who works in it, by industry code. A code that is part of another one is left out, so nobody counts twice. A number about the field itself is used when its codes have none.
- **Adding up.** Only numbers for the same years are added. When some of the codes have no number, the sum says "at least". With fewer than half of them there is no sum, because a small part would look like low need. Growth comes from the people in the first and the last year together, not from the average of the percentages. Pay is never added or averaged, only shown per job.
- **Now and ten years.** Growth is compared with that of all jobs in the same place over the same years. Within 1 point it is average, above that faster, below slower. At -1% or less there are fewer jobs. The US Bureau of Labor Statistics sets such ranges anew with each release, and its average covers about one point to each side of all jobs [7]. Without a figure for all jobs there is no word, only the number. When most of the known people work in jobs without a projection, the field has no growth figure. Growth that already happened is not shown as growth ahead, and an estimate for a later year not as people now. Openings stand beside growth, because most come from people who retire or change jobs.
- **Later.** Only a direction, from drivers with a source. A driver that looks no further than the projection of all jobs is shown but does not count. When drivers pull both ways, or there are none, it is not known. No number is worked out for years that nobody has projected.
- **How sure.** The weakest kind of number decides: official, estimate by an agency, survey, industry study, then what could happen, which decides only when there is nothing else. A number that holds only if something is done is never growth or people now. With only drivers it is direction only. Below 50,000 people (*assumed*) the field is marked small, unless the sum is only "at least", because fast growth then still means few jobs.

Need never changes a plan by itself, and it is never a reason against a field.

## 14. Fields and industries that fit (#573)

| | |
| --- | --- |
| Inputs | Strengths, interests, the learner's own work, what fields and industries consist of, need, and what the learner decided about each |
| Cold start | The same evidence as for pathways (section 9). Before that only the learner's own choices are named |
| Update | After each session |
| Outputs | For each field and industry: whether to mark it "Fits you", the reason in words, and progress in its skills |

```
match = pathway match (section 9) + 0.25 × own work
own work = Σ trust × (estimate - own average) / (Σ trust + 1 / 0.8²), over the skills of the field, from -1 to 1
```

- **What matters in a field.** The average of its pathways' aptitudes and interests, because their authors chose those weights. A field without a pathway takes the average of what its courses teach and of whom they appeal to. An industry is made of the fields that mainly lead to it: those that name it as their first or second industry, or else the ones that name it soonest.
- **Own work.** How well the learner does in the field's own skills, against their own average and not against other learners. It counts little (*assumed*), because strengths already contain the same answers. Pace is inside the strength scores (section 5) and does not count again.
- **Which ones fit.** A match of 0.2 or more (*assumed*) and at least one strength or interest to name. Three are named, and the best fit of each family (trade, technical, advanced) that is missing. A field gets its families from its pathways and trade courses, or else from the level of its jobs. A family without a good fit stays out, and every field stays on the page.
- **Industries.** An industry fits when a field that leads to it does. Its match is the average of the best two that fit, and its reason names them.
- **The learner's choice** comes first, whatever the match. A field that was turned down is not named, and an industry does not fit because of it.
- **Need** decides only between fields that fit equally well: those within 0.05 (*assumed*) of the best one not yet placed. Those that grow faster than all jobs go first. Low need moves nothing, and neither does a missing figure. A field that moved up because of it says so in a sentence of its own, apart from the reason. Fit and need are never added up to one number.
- **No bad news.** The match is never shown. There is no word for a poor fit, only a mark on good ones.
- **Age.** Suggestions are for the learner from grade 6. Below that they belong on the page for grown-ups.

## 15. A test across disciplines (#671)

| | |
| --- | --- |
| Inputs | The points of each task or question, the skills it is about, and the disciplines of the test, each with a floor |
| Cold start | None. It rests on this test alone |
| Outputs | Passed or not, a result for each discipline, and what to review in it |

- **Evidence.** Each answer counts as evidence for all its skills, as in every assessment (section 2). So a capstone moves the estimates in all disciplines, and through them strengths, fields and the plan.
- **Result of a discipline.** The share of points of the tasks that need this discipline and no other. A task that needs two counts for the whole test and as evidence for its skills, but for neither discipline, because a miss does not say which of the two was missing.
- **Passing.** The whole test must reach its pass score and every discipline its floor. A strong discipline never makes up for a weak one. A try that misses a floor is never listed as passed, whatever its score. The content check asks for at least 4 points in each discipline, and that one miss still leaves the floor within reach. For a [floor for each skill](parts.md#a-floor-for-each-skill), 3 points are enough when one right answer reaches it.
- **What to strengthen.** The disciplines below their floor, the weakest first, each with up to three skills that went least well.
- **Limits.** A discipline has few tasks, so its result is a rough one. The text says what to strengthen and never that a learner is unable. A learner can take the test again.

A floor of 0.6 with a pass score of 0.7 is a good start (*assumed*). In the simulation there are five disciplines with 8 tasks each, and 5 tasks that need two. A learner who is strong in one (2 logits above the tasks) and weak in the others (0.5 below) is told to strengthen each of the four at least 9 times in 10 when tasks have five steps, and at least 8 times in 10 when a task is only right or wrong. A learner who is strong in all passes at least 9 times in 10.

## 16. Labs: what next, and the way back (#1400)

| | |
| --- | --- |
| Inputs | Mastery, strengths, interests, the skill graph, the labs of the published courses, when each activity was last finished, and the best score of each lab |
| Cold start | Labs at the learner's grade, from three subjects, one of them a trade when there is one |
| Update | Each time the Labs page, the Today page or the result of a lab is shown. Nothing new is stored |
| Outputs | Up to three labs to start with (six on the Today page from grade 3 up), up to three after a lab that was passed, or up to three steps before the next try. Each has a reason |

- **In reach.** The main skill of a suggested lab is less than 0.5 above the learner and at most 1.5 below. Its other skills are less than 1.0 above. A lab that goes further after a passed one may be 1.25 above, because two grades that follow each other are never further apart. All of these are *assumed*.
- **Safety first** holds as in section 7. A lab whose safety skills are not shown is never suggested. The lab that teaches the safety is offered in its place.
- **To start with:** first the best lab that follows from the last one passed, then the lab that suits the learner best, then one from a trade. Different subjects come before a second lab of the same one. How well a lab suits is `Σ` over clear strengths, the strongest one only, of `weight × score`, plus the interest match of the course when interests are known. Between equals, the lab nearest to the learner's level comes first, and then the day decides.
- **On the Today page** the same order holds. Labs that are in the plan on that page are left out (the day, and from grade 6 up the rest of the week), and the next ones take their place.
- **After a passed lab:** one that goes further (it teaches a skill that builds on this lab, or a harder one of the same domain), one that uses the same skill in another place, and one of the same field in another subject. What is missing is filled with labs that suit the learner.
- **After a lab that was not passed,** the way back has up to three steps:
  1. The first missing safety skill, of the lab or of the lesson in step 3. A lesson whose safety skills are not shown is not offered yet.
  2. One basic beneath the lab that the learner would more likely miss than not (its difficulty is above the estimate), the nearest one whose own basics are fine.
  3. The lesson of the same course about the skill of the lab they are least sure of.
  4. A smaller lab on the same way, when there is room.
- **The way ends.** Any activity about the skills of the lab, about what they build on, or about the safety its lessons need, counts as a step when it is finished after the last try. After three the page says to try again. The lab is open all the time.
- **Choices.** Picking a lab on the Labs page, or below the plan on Today, is a free choice (section 6). It stands against one course of every other subject that was on offer, so a long list of one subject does not weigh more. The filter by interest does not make the offer smaller, because the other interests were on offer before it. Labs of the same course count once until the app is opened again.
- **Limits.** All steps of a lab count for all its skills, so the way back does not know which step went wrong. The result page lists those steps in words. No real learner has tried these rules.

## 17. Lab paths, and what a choice means (#1514)

| | |
| --- | --- |
| Inputs | The [lab paths](../content/schema.md#lab-path) of the content, everything section 16 uses, and the learner's answer after each lab path |
| Cold start | Six lab paths at the learner's grade, and no lean toward any route |
| Update | When the learner confirms, changes or takes back an answer |
| Outputs | Up to six lab paths, a lean toward each route, and for any choice what it would change in the next ten activities |

A learner cannot say which kind of work they want before they have done some. So the labs come first, the question second, and the meaning of the answer before the answer counts.

**A lab path** is one theme, such as light and power, with one lab for each **route**: trade, technical and study. These are the three families of section 9, and `advanced` is called study on the screen. Authors choose the theme and up to eight labs for each route. The engine picks one of them for each learner:

- The lab that was tried last, so that progress stays. Otherwise the one nearest to the learner's level whose main skill is less than 1.25 above them, as for a lab that goes further in section 16.
- A theme is left out while one of its routes has nothing that near. New learners from grade 6 up get six themes, new ones in grade 4 get at least three, and in the first grades there are none yet.
- **Safety first** holds as in section 7. While a lab's safety skills are not shown, the activity that teaches the first missing one stands in front of it. The lesson that explains a lab is offered on the same condition.
- A theme that was started comes first and one that was answered last. In between, the themes whose labs suit the learner best lead (section 16), and then the day decides. Leans play no part here, because every theme has all three routes.
- Opening a lab of a lab path is not a free choice in the sense of section 6, because all three are meant to be done.

**The question** comes once a lab of the theme is finished: which kind do you want more of? The answers are the three routes and "all the same to me". Each theme counts once, with its latest answer.

**The lean.** Each answer has the weight `w = 2^(-days / 180)`, so it fades like an interest (section 6). With `n = Σ w`:

```
share(route) = (Σ w of answers for the route + Σ w of "all the same" / 3) / n
lean(route)  = 1.5 × n / (n + 1) × (share(route) - 1/3)
```

The three leans always add up to 0. The highest possible is just under 1, the lowest just above -0.5. `n / (n + 1)` keeps one answer from deciding everything: it has half of the full effect, three have three quarters.

**How choices combine.** Without fading. T is trade, C is technical, S is study and E is "all the same":

| Answers so far | Trade | Technical | Study | In words |
| --- | --- | --- | --- | --- |
| T | 0.50 | -0.25 | -0.25 | One answer is already half of the full effect |
| T T T | 0.75 | -0.38 | -0.38 | The same answer again adds less each time |
| T S | 0.17 | -0.33 | 0.17 | Two routes share the lead, and the third steps back |
| T T S | 0.38 | -0.38 | 0.00 | One other answer halves the lead |
| T C S | 0.00 | 0.00 | 0.00 | One of each says nothing, as at the start |
| T T T S S S | 0.21 | -0.43 | 0.21 | An even mix keeps two routes open side by side |
| T T T S S S S S S S | -0.05 | -0.45 | 0.50 | Ten steps on, a change of mind has turned the lead around |
| T E E E E E E E E E | 0.09 | -0.05 | -0.05 | Nine times "all the same" nearly undo the first answer |
| T T T T T T T T T T | 0.91 | -0.45 | -0.45 | Even ten equal answers stay below the full effect |

The order of the answers does not matter by itself. Only their age does. An answer from a year ago counts a quarter.

**Where the lean counts:**

| Where | How | What limits it |
| --- | --- | --- |
| Pathways (section 9) | `match + 0.4 × lean(family)` | The best of each family is still shown. A path that was turned down stays out |
| Suggested labs (section 16) | A lean above 0 is added to how well a lab suits | Reach and safety are checked first |
| Stretch work (section 7) | A skill on a pathway of the route gets the lean added to its value, if it is above 0 | It counts only while no followed path or chosen field has work to offer, because those are the learner's own words. The difficulty limit stays |
| New things to try (section 7) | The lean is added to the interest match when one of the three is suggested | All three stay on offer, a trade among them |

A lab of a lab path is on the route it stands for there, and so is its main skill. A trade course is on the trade route. Any other activity is on the technical or the study route when a pathway of that family has its main skill. An item that was planned for a route says so, and leaves the plan of the day when the lean is gone.

**Where it does not count:** core work and reviews, the shares of the three tracks, mastery, strengths, interests, safety, placement, fields and industries (section 14), and what can be opened.

**What a choice means, before it counts (`outlook`).** The planner makes the plan for the next days twice, with and without the choice, and compares the first ten open activities. The confirmation is written from the difference:

1. *Now:* whether some of today's open work changes.
2. *In your next ten activities:* how many would be different, with up to three of them by name. When none is, it says that.
3. *Further on:* what the route or path usually leads to, which suggestions come first, and how the answer stands beside the earlier ones.
4. *What stays:* the basics stay in the plan, everything else stays open, and the choice can be changed.

The same confirmation stands before each choice of a path: a route here, following a pathway or turning it down (section 9), and learning toward a field (section 7). Nothing is saved until the learner confirms.

**An example.** A new grade 8 learner has taken the checks and finished a lab of light and power. Before they confirm "trade", the app works out that 3 of the next 10 activities would be different, among them a formula that trades use and how much concrete to order. "Study" would change 4, with other algebra and a course on color. Most of the rest is core work. Its amount does not depend on the choice, but its order can shift by an activity, because subjects take turns. If they then choose trade twice more, trade paths and labs lead wherever the evidence is close. If they choose study twice after that, the lead of trade is less than half of what it was, and study comes second. No answer has closed anything.

**Options that were weighed:**

1. **Ask after doing, confirm with the learner's own forecast, and let answers add up and fade.** The learner sees a consequence that is worked out and not promised, and no single press decides much.
2. Take the lab that went best as the preference. It asks nothing, but doing well is not the same as wanting more of it, and strengths already count that.
3. One big choice of a route at the start. It is simple and strong. But it comes before the learner has seen the work, and early choices like that tend to stick.
4. Show the numbers of the model in the confirmation. It is exact, but a number such as 0.38 looks like a score and explains nothing.

**Limits.** The size of the effect (0.4, and `n / (n + 1)`) is *assumed*. No real learner has tried this, so nobody knows yet whether the words make the consequence clear, or whether learners read them. The outlook is a forecast: it takes a skill as learned after two activities, and the plan is made anew after each session. What a route leads to in life is described only in general words, and the pages of the pathways have the sources. The three routes also overlap in life, which "all the same to me" and an even mix leave room for.

## Sources

1. Scammacca, Fall and Roberts, 2015, [Benchmarks for Expected Annual Academic Growth](https://pmc.ncbi.nlm.nih.gov/articles/PMC4696502).
2. Settles and Meeder, 2016, [A Trainable Spaced Repetition Model for Language Learning](https://preview.aclanthology.org/naacl24-info/P16-1174).
3. Pashler and others, 2008, [Learning Styles: Concepts and Evidence](https://pubmed.ncbi.nlm.nih.gov/26162104/).
4. [O\*NET Career Exploration Tools license](https://onetcenter.org/license_tools.html), read 2026-12-27.
5. Wilson and others, 2019, [The Eighty Five Percent Rule for optimal learning](https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579/).
6. Pelánek, 2016, [Applications of the Elo rating system in adaptive educational systems](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf). Also the source for the guessing curve and the shrinking step size.
7. US Bureau of Labor Statistics, [Occupational Outlook Handbook, frequently asked questions](https://www.bls.gov/ooh/about/ooh-faqs.htm). The ranges for 2018 to 2028, when all jobs grew by about 5%: 4 to 6% is average, 7% and more is faster, 2 to 3% is slower, and a fall of 2% or more is a decline. Read in a stored copy on 2026-12-28.
