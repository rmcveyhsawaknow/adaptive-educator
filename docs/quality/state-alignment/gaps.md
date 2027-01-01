# What is left to 100 percent

Every standard of every state in math, English, science and social studies has one status here. `npm run standards:gaps` writes this page and [the list of each state](gaps/) from the evaluations and the links, so do not edit them. What each status means, and what counts, is in [the guide](../state-alignment.md#what-counts-toward-100-percent). The count is our own. No state has approved it.

## All states together

| Status        | What it means                                                         | Math   | English | Science | Social studies | All     | Share    |
| ------------- | --------------------------------------------------------------------- | ------ | ------- | ------- | -------------- | ------- | -------- |
| `full`        | Covered in the app alone                                              | 20,956 | 19,965  | 7,610   | 2,952          | 51,483  | 40%      |
| `full-helper` | Covered with a task that a helper checks                              | 586    | 10,140  | 409     | 346            | 11,481  | 9%       |
| `waiting`     | Was covered. The course was changed and waits for a new evaluation    | 599    | 0       | 0       | 0              | 599     | under 1% |
| `written`     | A new or changed course names it, and its evaluation is still to come | 98     | 0       | 0       | 0              | 98      | under 1% |
| `deepen`      | A course covers a part of it. Deepen the course                       | 2,947  | 4,631   | 3,831   | 3,784          | 15,193  | 12%      |
| `state-adds`  | The course is complete, but this state asks for more                  | 1,443  | 2,810   | 1,105   | 6,081          | 11,439  | 9%       |
| `both`        | The course covers a part, and this state asks for more                | 155    | 413     | 483     | 520            | 1,571   | 1%       |
| `no-course`   | Linked, but no published course teaches it                            | 3,013  | 12,446  | 2,270   | 5,352          | 23,081  | 18%      |
| `state-only`  | Read, and only this state asks for it                                 | 1,376  | 1,676   | 1,670   | 10,492         | 15,214  | 12%      |
| `repeated`    | The state uses this code for several standards                        | 23     | 3       | 4       | 2              | 32      | under 1% |
| All           |                                                                       | 31,196 | 52,084  | 17,382  | 29,529         | 130,191 | 100%     |

## Subjects that joined later

Computing ([#1639](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1639)) and personal finance ([#1640](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1640)) joined on December 31, 2026. They are not in the sums above, so the four first subjects keep their numbers. The states without a list are named in [the table of each subject](#every-state).

| Status        | What it means                                                         | Computing | Share    | Personal finance | Share    |
| ------------- | --------------------------------------------------------------------- | --------- | -------- | ---------------- | -------- |
| `full`        | Covered in the app alone                                              | 789       | 16%      | 388              | 19%      |
| `full-helper` | Covered with a task that a helper checks                              | 5         | under 1% | 3                | under 1% |
| `waiting`     | Was covered. The course was changed and waits for a new evaluation    | 0         | 0%       | 56               | 3%       |
| `written`     | A new or changed course names it, and its evaluation is still to come | 0         | 0%       | 589              | 29%      |
| `deepen`      | A course covers a part of it. Deepen the course                       | 1,969     | 40%      | 244              | 12%      |
| `state-adds`  | The course is complete, but this state asks for more                  | 179       | 4%       | 132              | 6%       |
| `both`        | The course covers a part, and this state asks for more                | 322       | 7%       | 264              | 13%      |
| `no-course`   | Linked, but no published course teaches it                            | 1,009     | 21%      | 215              | 10%      |
| `state-only`  | Read, and only this state asks for it                                 | 614       | 13%      | 160              | 8%       |
| All           |                                                                       | 4,887     | 100%     | 2,051            | 100%     |

## The widest work

Covering one of these shared standards in full closes the most state standards at once. The whole list is in [work.json](gaps/work.json).

| Shared standard        | Now       | Courses                                                                                                                                                              | Closes | States |
| ---------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------ |
| ccss-ela L.9-10.2      | In part   | read-at-work                                                                                                                                                         | 105    | 37     |
| ccss-math 2.MD.C.8     | In part   | how-long-what-time                                                                                                                                                   | 103    | 49     |
| ccss-math HSS.ID.B.6   | In part   | lines-through-data                                                                                                                                                   | 79     | 45     |
| ccss-math HSF.IF.C.7   | No course | None                                                                                                                                                                 | 77     | 43     |
| ccss-ela L.9-10.4.c    | In part   | read-at-work                                                                                                                                                         | 74     | 38     |
| ngss HS-ETS1-3         | In part   | climate-resources-and-people, dna-to-evolution, earth-as-a-system, how-species-change, physics-energy, physics-motion, pipes-and-water-systems, reactions-and-energy | 71     | 35     |
| ngss HS-PS2-4          | In part   | heat-and-pull-at-a-distance                                                                                                                                          | 69     | 48     |
| ccss-ela L.9-10.5      | No course | None                                                                                                                                                                 | 66     | 37     |
| ccss-ela L.9-10.3.a    | In part   | write-for-a-reader                                                                                                                                                   | 64     | 41     |
| ccss-ela L.9-10.4      | No course | None                                                                                                                                                                 | 64     | 38     |
| ccss-ela L.2.4         | No course | None                                                                                                                                                                 | 63     | 48     |
| ccss-ela SL.5.4        | In part   | listen-ask-answer                                                                                                                                                    | 62     | 40     |
| ngss HS-PS3-1          | In part   | energy-moves, heat-and-pull-at-a-distance, physics-energy                                                                                                            | 61     | 42     |
| ccss-ela W.4.4         | No course | None                                                                                                                                                                 | 61     | 40     |
| ngss HS-LS4-5          | In part   | how-species-change                                                                                                                                                   | 61     | 45     |
| ngss HS-ESS3-1         | In part   | climate-resources-and-people, what-the-earth-gives                                                                                                                   | 61     | 45     |
| ngss HS-LS4-2          | In part   | how-life-changes, how-species-change                                                                                                                                 | 61     | 47     |
| ccss-math HSG.SRT.D.11 | No course | None                                                                                                                                                                 | 61     | 41     |
| ccss-ela SL.8.4        | No course | None                                                                                                                                                                 | 60     | 39     |
| ccss-ela SL.6.4        | No course | None                                                                                                                                                                 | 60     | 40     |
| ngss HS-PS1-8          | In part   | chemistry-amounts, earth-as-a-system                                                                                                                                 | 60     | 47     |
| ccss-ela W.8.8         | No course | None                                                                                                                                                                 | 59     | 34     |
| ccss-ela W.5.4         | No course | None                                                                                                                                                                 | 59     | 38     |
| ngss HS-PS4-5          | In part   | light-that-carries-and-harms                                                                                                                                         | 59     | 43     |
| ccss-math 3.MD.B.3     | In part   | big-numbers, data-networks-and-safety, graphs-that-tell-the-story                                                                                                    | 58     | 43     |
| ccss-ela W.9-10.6      | No course | None                                                                                                                                                                 | 58     | 38     |
| ccss-math 7.G.B.5      | In part   | move-turn-measure                                                                                                                                                    | 58     | 49     |
| ngss HS-ETS1-1         | In part   | climate-resources-and-people, dna-to-evolution, earth-as-a-system, how-species-change                                                                                | 57     | 32     |
| ccss-ela SL.1.4        | No course | None                                                                                                                                                                 | 57     | 39     |
| ccss-ela W.3.6         | No course | None                                                                                                                                                                 | 57     | 43     |
| ccss-ela L.5.4         | No course | None                                                                                                                                                                 | 57     | 45     |
| ngss HS-LS1-1          | In part   | dna-to-evolution, one-cell-to-a-body, signs-of-old-life, traits-chance-and-variety                                                                                   | 56     | 47     |
| ccss-ela SL.11-12.2    | No course | None                                                                                                                                                                 | 56     | 41     |
| ngss HS-ESS2-1         | In part   | the-long-story-of-the-earth                                                                                                                                          | 55     | 46     |
| ccss-ela W.4.6         | No course | None                                                                                                                                                                 | 55     | 39     |
| csta-2017 1A-AP-08     | In part   | how-computers-follow-orders                                                                                                                                          | 55     | 25     |
| ngss HS-LS2-6          | In part   | how-life-changes                                                                                                                                                     | 54     | 42     |
| ccss-math HSF.BF.A.1   | No course | None                                                                                                                                                                 | 54     | 36     |
| ccss-ela W.5.6         | No course | None                                                                                                                                                                 | 54     | 39     |
| ccss-ela W.9-10.1.b    | In part   | argue-with-care                                                                                                                                                      | 54     | 38     |

## Every state

Do not rank states by these numbers. States cut their standards into pieces of different size.

| State                                | Standards | Covered     | Course in part | State asks for more | Both | No course | Not read yet | Other |
| ------------------------------------ | --------- | ----------- | -------------- | ------------------- | ---- | --------- | ------------ | ----- |
| [Alabama](gaps/al.json)              | 3,279     | 1,131 (34%) | 533            | 395                 | 78   | 549       | 0            | 593   |
| [Alaska](gaps/ak.json)               | 2,731     | 1,477 (54%) | 293            | 311                 | 15   | 423       | 0            | 212   |
| [Arizona](gaps/az.json)              | 2,171     | 1,371 (63%) | 204            | 148                 | 21   | 340       | 0            | 87    |
| [Arkansas](gaps/ar.json)             | 2,753     | 1,365 (50%) | 435            | 287                 | 22   | 388       | 0            | 256   |
| [California](gaps/ca.json)           | 2,292     | 1,285 (56%) | 176            | 109                 | 15   | 488       | 0            | 219   |
| [Colorado](gaps/co.json)             | 2,170     | 1,478 (68%) | 222            | 97                  | 9    | 319       | 0            | 45    |
| [Connecticut](gaps/ct.json)          | 2,217     | 1,509 (68%) | 163            | 111                 | 7    | 357       | 0            | 70    |
| [Delaware](gaps/de.json)             | 1,790     | 1,302 (73%) | 102            | 38                  | 0    | 321       | 0            | 27    |
| [District of Columbia](gaps/dc.json) | 2,583     | 1,318 (51%) | 155            | 191                 | 10   | 492       | 0            | 417   |
| [Florida](gaps/fl.json)              | 2,894     | 510 (18%)   | 460            | 347                 | 30   | 561       | 0            | 986   |
| [Georgia](gaps/ga.json)              | 5,296     | 1,095 (21%) | 691            | 749                 | 118  | 1,178     | 0            | 1,465 |
| [Hawaii](gaps/hi.json)               | 2,184     | 1,499 (69%) | 190            | 65                  | 5    | 343       | 0            | 82    |
| [Idaho](gaps/id.json)                | 1,934     | 1,071 (55%) | 190            | 113                 | 4    | 310       | 0            | 246   |
| [Illinois](gaps/il.json)             | 2,515     | 1,588 (63%) | 311            | 64                  | 10   | 478       | 0            | 64    |
| [Indiana](gaps/in.json)              | 2,244     | 650 (29%)   | 325            | 246                 | 49   | 431       | 0            | 543   |
| [Iowa](gaps/ia.json)                 | 2,359     | 1,363 (58%) | 215            | 150                 | 17   | 446       | 0            | 168   |
| [Kansas](gaps/ks.json)               | 2,122     | 1,370 (65%) | 138            | 103                 | 37   | 288       | 0            | 186   |
| [Kentucky](gaps/ky.json)             | 2,231     | 1,389 (62%) | 232            | 192                 | 10   | 280       | 0            | 128   |
| [Louisiana](gaps/la.json)            | 1,965     | 1,305 (66%) | 145            | 117                 | 11   | 316       | 0            | 71    |
| [Maine](gaps/me.json)                | 1,387     | 986 (71%)   | 104            | 30                  | 18   | 218       | 0            | 31    |
| [Maryland](gaps/md.json)             | 6,065     | 2,980 (49%) | 872            | 726                 | 52   | 1,049     | 0            | 386   |
| [Massachusetts](gaps/ma.json)        | 3,245     | 1,743 (54%) | 324            | 220                 | 31   | 675       | 0            | 252   |
| [Michigan](gaps/mi.json)             | 2,254     | 1,335 (59%) | 200            | 154                 | 15   | 411       | 0            | 139   |
| [Minnesota](gaps/mn.json)            | 1,796     | 493 (27%)   | 279            | 378                 | 70   | 297       | 0            | 279   |
| [Mississippi](gaps/ms.json)          | 4,080     | 1,465 (36%) | 462            | 310                 | 60   | 904       | 0            | 879   |
| [Missouri](gaps/mo.json)             | 2,459     | 1,124 (46%) | 354            | 277                 | 16   | 365       | 0            | 323   |
| [Montana](gaps/mt.json)              | 1,793     | 1,115 (62%) | 109            | 165                 | 19   | 314       | 0            | 71    |
| [Nebraska](gaps/ne.json)             | 2,295     | 1,018 (44%) | 420            | 312                 | 57   | 310       | 0            | 178   |
| [Nevada](gaps/nv.json)               | 2,130     | 1,384 (65%) | 151            | 107                 | 10   | 372       | 0            | 106   |
| [New Hampshire](gaps/nh.json)        | 2,033     | 1,311 (64%) | 138            | 80                  | 3    | 368       | 0            | 133   |
| [New Jersey](gaps/nj.json)           | 2,151     | 1,218 (57%) | 266            | 276                 | 32   | 224       | 0            | 135   |
| [New Mexico](gaps/nm.json)           | 2,575     | 1,418 (55%) | 252            | 190                 | 13   | 437       | 0            | 265   |
| [New York](gaps/ny.json)             | 2,040     | 1,081 (53%) | 236            | 185                 | 12   | 264       | 0            | 262   |
| [North Carolina](gaps/nc.json)       | 2,471     | 1,274 (52%) | 292            | 242                 | 27   | 421       | 0            | 215   |
| [North Dakota](gaps/nd.json)         | 1,485     | 784 (53%)   | 255            | 121                 | 7    | 187       | 0            | 131   |
| [Ohio](gaps/oh.json)                 | 1,860     | 1,192 (64%) | 147            | 103                 | 13   | 319       | 0            | 86    |
| [Oklahoma](gaps/ok.json)             | 2,371     | 747 (32%)   | 514            | 366                 | 61   | 462       | 0            | 221   |
| [Oregon](gaps/or.json)               | 1,858     | 1,112 (60%) | 181            | 97                  | 10   | 319       | 0            | 139   |
| [Pennsylvania](gaps/pa.json)         | 2,305     | 780 (34%)   | 235            | 229                 | 31   | 372       | 0            | 658   |
| [Rhode Island](gaps/ri.json)         | 2,123     | 1,263 (59%) | 219            | 96                  | 7    | 400       | 0            | 138   |
| [South Carolina](gaps/sc.json)       | 3,202     | 1,168 (36%) | 647            | 342                 | 78   | 616       | 0            | 351   |
| [South Dakota](gaps/sd.json)         | 3,416     | 1,370 (40%) | 301            | 229                 | 13   | 629       | 0            | 874   |
| [Tennessee](gaps/tn.json)            | 3,223     | 1,238 (38%) | 321            | 247                 | 50   | 674       | 0            | 693   |
| [Texas](gaps/tx.json)                | 5,394     | 1,038 (19%) | 855            | 724                 | 148  | 1,194     | 0            | 1,435 |
| [Utah](gaps/ut.json)                 | 1,829     | 872 (48%)   | 216            | 238                 | 54   | 283       | 0            | 166   |
| [Vermont](gaps/vt.json)              | 2,005     | 1,533 (76%) | 110            | 0                   | 0    | 331       | 0            | 31    |
| [Virginia](gaps/va.json)             | 4,319     | 1,039 (24%) | 799            | 634                 | 82   | 857       | 0            | 908   |
| [Washington](gaps/wa.json)           | 2,244     | 1,484 (66%) | 159            | 123                 | 7    | 369       | 0            | 102   |
| [West Virginia](gaps/wv.json)        | 2,852     | 1,426 (50%) | 274            | 218                 | 40   | 553       | 0            | 341   |
| [Wisconsin](gaps/wi.json)            | 1,643     | 841 (51%)   | 229            | 138                 | 63   | 278       | 0            | 94    |
| [Wyoming](gaps/wy.json)              | 1,558     | 1,056 (68%) | 92             | 49                  | 4    | 301       | 0            | 56    |

### Computing

We have no list for Arizona, Arkansas, Colorado, Delaware, District of Columbia, Florida, Georgia, Kentucky, Maine, Minnesota, Mississippi, Missouri, Nevada, New Hampshire, New Mexico, New York, North Carolina, Oregon, Rhode Island, Tennessee, Vermont, Virginia and West Virginia. Either the state has none, or our tools could not open its document. The page of each state says which.

| State                          | Standards | Covered  | Course in part | State asks for more | Both | No course | Not read yet | Other |
| ------------------------------ | --------- | -------- | -------------- | ------------------- | ---- | --------- | ------------ | ----- |
| [Alabama](gaps/al.json)        | 244       | 30 (12%) | 87             | 20                  | 17   | 46        | 0            | 44    |
| [Alaska](gaps/ak.json)         | 183       | 41 (22%) | 94             | 4                   | 6    | 34        | 0            | 4     |
| [California](gaps/ca.json)     | 127       | 27 (21%) | 67             | 0                   | 2    | 29        | 0            | 2     |
| [Connecticut](gaps/ct.json)    | 92        | 29 (32%) | 45             | 0                   | 0    | 18        | 0            | 0     |
| [Hawaii](gaps/hi.json)         | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Idaho](gaps/id.json)          | 159       | 14 (9%)  | 45             | 15                  | 24   | 38        | 0            | 23    |
| [Illinois](gaps/il.json)       | 149       | 31 (21%) | 66             | 3                   | 2    | 29        | 0            | 18    |
| [Indiana](gaps/in.json)        | 56        | 19 (34%) | 23             | 0                   | 2    | 11        | 0            | 1     |
| [Iowa](gaps/ia.json)           | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Kansas](gaps/ks.json)         | 223       | 32 (14%) | 111            | 2                   | 5    | 64        | 0            | 9     |
| [Louisiana](gaps/la.json)      | 120       | 13 (11%) | 45             | 9                   | 21   | 11        | 0            | 21    |
| [Maryland](gaps/md.json)       | 249       | 43 (17%) | 115            | 10                  | 20   | 58        | 0            | 3     |
| [Massachusetts](gaps/ma.json)  | 247       | 20 (8%)  | 76             | 10                  | 17   | 58        | 0            | 66    |
| [Michigan](gaps/mi.json)       | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Montana](gaps/mt.json)        | 156       | 37 (24%) | 78             | 2                   | 5    | 31        | 0            | 3     |
| [Nebraska](gaps/ne.json)       | 31        | 4 (13%)  | 13             | 2                   | 3    | 5         | 0            | 4     |
| [New Jersey](gaps/nj.json)     | 163       | 22 (13%) | 48             | 17                  | 17   | 16        | 0            | 43    |
| [North Dakota](gaps/nd.json)   | 290       | 34 (12%) | 98             | 14                  | 16   | 50        | 0            | 78    |
| [Ohio](gaps/oh.json)           | 424       | 56 (13%) | 151            | 17                  | 28   | 63        | 0            | 109   |
| [Oklahoma](gaps/ok.json)       | 243       | 48 (20%) | 128            | 2                   | 4    | 59        | 0            | 2     |
| [Pennsylvania](gaps/pa.json)   | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [South Carolina](gaps/sc.json) | 423       | 47 (11%) | 133            | 16                  | 44   | 107       | 0            | 76    |
| [South Dakota](gaps/sd.json)   | 53        | 17 (32%) | 23             | 1                   | 4    | 8         | 0            | 0     |
| [Texas](gaps/tx.json)          | 259       | 16 (6%)  | 87             | 10                  | 25   | 84        | 0            | 37    |
| [Utah](gaps/ut.json)           | 119       | 27 (23%) | 63             | 3                   | 3    | 21        | 0            | 2     |
| [Washington](gaps/wa.json)     | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Wisconsin](gaps/wi.json)      | 244       | 19 (8%)  | 57             | 22                  | 54   | 24        | 0            | 68    |
| [Wyoming](gaps/wy.json)        | 33        | 8 (24%)  | 16             | 0                   | 3    | 5         | 0            | 1     |

### Personal finance

We have no list for Alaska, Arizona, Arkansas, California, Colorado, Florida, Georgia, Hawaii, Idaho, Illinois, Indiana, Iowa, Kentucky, Louisiana, Maine, Massachusetts, Michigan, Minnesota, Mississippi, Montana, Nebraska, Nevada, New Hampshire, New Mexico, New York, North Carolina, Tennessee, Texas, Vermont, Virginia, West Virginia and Wyoming. Either the state has none, or our tools could not open its document. The page of each state says which.

| State                                | Standards | Covered   | Course in part | State asks for more | Both | No course | Not read yet | Other |
| ------------------------------------ | --------- | --------- | -------------- | ------------------- | ---- | --------- | ------------ | ----- |
| [Alabama](gaps/al.json)              | 32        | 3 (9%)    | 7              | 3                   | 13   | 3         | 0            | 3     |
| [Connecticut](gaps/ct.json)          | 34        | 1 (3%)    | 6              | 4                   | 15   | 6         | 0            | 2     |
| [Delaware](gaps/de.json)             | 20        | 2 (10%)   | 1              | 0                   | 2    | 3         | 0            | 12    |
| [District of Columbia](gaps/dc.json) | 57        | 16 (28%)  | 12             | 14                  | 7    | 3         | 0            | 5     |
| [Kansas](gaps/ks.json)               | 135       | 52 (39%)  | 17             | 0                   | 0    | 0         | 0            | 66    |
| [Maryland](gaps/md.json)             | 51        | 2 (4%)    | 9              | 3                   | 22   | 3         | 0            | 12    |
| [Missouri](gaps/mo.json)             | 73        | 22 (30%)  | 10             | 5                   | 7    | 9         | 0            | 20    |
| [New Jersey](gaps/nj.json)           | 125       | 19 (15%)  | 11             | 15                  | 13   | 21        | 0            | 46    |
| [North Dakota](gaps/nd.json)         | 218       | 33 (15%)  | 14             | 5                   | 10   | 40        | 0            | 116   |
| [Ohio](gaps/oh.json)                 | 67        | 6 (9%)    | 9              | 9                   | 17   | 5         | 0            | 21    |
| [Oklahoma](gaps/ok.json)             | 39        | 8 (21%)   | 18             | 2                   | 6    | 2         | 0            | 3     |
| [Oregon](gaps/or.json)               | 16        | 7 (44%)   | 2              | 0                   | 0    | 5         | 0            | 2     |
| [Pennsylvania](gaps/pa.json)         | 147       | 22 (15%)  | 29             | 9                   | 13   | 15        | 0            | 59    |
| [Rhode Island](gaps/ri.json)         | 135       | 52 (39%)  | 17             | 0                   | 0    | 0         | 0            | 66    |
| [South Carolina](gaps/sc.json)       | 50        | 14 (28%)  | 13             | 2                   | 2    | 12        | 0            | 7     |
| [South Dakota](gaps/sd.json)         | 11        | 2 (18%)   | 2              | 0                   | 0    | 5         | 0            | 2     |
| [Utah](gaps/ut.json)                 | 15        | 0 (0%)    | 0              | 4                   | 9    | 1         | 0            | 1     |
| [Washington](gaps/wa.json)           | 655       | 121 (18%) | 57             | 44                  | 80   | 63        | 0            | 290   |
| [Wisconsin](gaps/wi.json)            | 171       | 9 (5%)    | 10             | 13                  | 48   | 19        | 0            | 72    |
