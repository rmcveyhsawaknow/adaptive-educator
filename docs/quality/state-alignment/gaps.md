# What is left to 100 percent

Every standard of every state in math, English, science and social studies has one status here. `npm run standards:gaps` writes this page and [the list of each state](gaps/) from the evaluations and the links, so do not edit them. What each status means, and what counts, is in [the guide](../state-alignment.md#what-counts-toward-100-percent). The count is our own. No state has approved it.

## All states together

| Status        | What it means                                                         | Math   | English | Science | Social studies | All     | Share    |
| ------------- | --------------------------------------------------------------------- | ------ | ------- | ------- | -------------- | ------- | -------- |
| `full`        | Covered in the app alone                                              | 22,548 | 20,378  | 6,637   | 2,828          | 52,391  | 40%      |
| `full-helper` | Covered with a task that a helper checks                              | 596    | 12,062  | 478     | 376            | 13,512  | 10%      |
| `waiting`     | Was covered. The course was changed and waits for a new evaluation    | 0      | 910     | 2,074   | 158            | 3,142   | 2%       |
| `written`     | A new or changed course names it, and its evaluation is still to come | 0      | 64      | 579     | 31             | 674     | under 1% |
| `deepen`      | A course covers a part of it. Deepen the course                       | 3,233  | 4,997   | 1,852   | 3,704          | 13,786  | 11%      |
| `state-adds`  | The course is complete, but this state asks for more                  | 1,540  | 3,009   | 943     | 5,798          | 11,290  | 9%       |
| `both`        | The course covers a part, and this state asks for more                | 145    | 369     | 412     | 653            | 1,579   | 1%       |
| `no-course`   | Linked, but no published course teaches it                            | 1,734  | 8,616   | 2,733   | 5,487          | 18,570  | 14%      |
| `state-only`  | Read, and only this state asks for it                                 | 1,376  | 1,676   | 1,670   | 10,492         | 15,214  | 12%      |
| `repeated`    | The state uses this code for several standards                        | 24     | 3       | 4       | 2              | 33      | under 1% |
| All           |                                                                       | 31,196 | 52,084  | 17,382  | 29,529         | 130,191 | 100%     |

## Subjects that joined later

Computing ([#1639](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1639)) and personal finance ([#1640](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1640)) joined on December 31, 2026. They are not in the sums above, so the four first subjects keep their numbers. The states without a list are named in [the table of each subject](#every-state).

| Status        | What it means                                                         | Computing | Share    | Personal finance | Share |
| ------------- | --------------------------------------------------------------------- | --------- | -------- | ---------------- | ----- |
| `full`        | Covered in the app alone                                              | 789       | 16%      | 514              | 25%   |
| `full-helper` | Covered with a task that a helper checks                              | 3         | under 1% | 72               | 4%    |
| `waiting`     | Was covered. The course was changed and waits for a new evaluation    | 4         | under 1% | 413              | 20%   |
| `written`     | A new or changed course names it, and its evaluation is still to come | 0         | 0%       | 147              | 7%    |
| `deepen`      | A course covers a part of it. Deepen the course                       | 1,984     | 41%      | 131              | 6%    |
| `state-adds`  | The course is complete, but this state asks for more                  | 181       | 4%       | 160              | 8%    |
| `both`        | The course covers a part, and this state asks for more                | 326       | 7%       | 142              | 7%    |
| `no-course`   | Linked, but no published course teaches it                            | 986       | 20%      | 312              | 15%   |
| `state-only`  | Read, and only this state asks for it                                 | 614       | 13%      | 160              | 8%    |
| All           |                                                                       | 4,887     | 100%     | 2,051            | 100%  |

## The widest work

Covering one of these shared standards in full closes the most state standards at once. The whole list is in [work.json](gaps/work.json).

| Shared standard        | Now       | Courses                                            | Closes | States |
| ---------------------- | --------- | -------------------------------------------------- | ------ | ------ |
| ccss-math 2.MD.C.8     | In part   | how-long-what-time                                 | 106    | 49     |
| ccss-ela L.9-10.2      | In part   | read-at-work                                       | 105    | 37     |
| ccss-math HSS.ID.B.6   | In part   | lines-through-data                                 | 79     | 45     |
| ccss-math HSF.IF.C.7   | In part   | every-kind-of-function                             | 78     | 44     |
| ccss-ela L.9-10.4.c    | In part   | read-at-work                                       | 74     | 38     |
| ccss-ela W.4.4         | In part   | write-for-real-readers                             | 66     | 41     |
| ccss-ela L.9-10.5      | No course | None                                               | 66     | 37     |
| ccss-ela L.9-10.4      | No course | None                                               | 64     | 38     |
| ccss-ela L.2.4         | No course | None                                               | 63     | 48     |
| ccss-math HSG.SRT.D.11 | In part   | any-triangle-any-angle                             | 61     | 41     |
| ccss-ela W.5.4         | In part   | write-for-real-readers                             | 60     | 39     |
| ccss-ela L.5.4         | In part   | crack-a-new-word                                   | 60     | 46     |
| ngss HS-ESS3-1         | In part   | climate-resources-and-people, what-the-earth-gives | 59     | 45     |
| ccss-ela SL.1.4        | No course | None                                               | 58     | 39     |
| ngss HS-ETS1-1         | In part   | climate-resources-and-people                       | 57     | 32     |
| ccss-ela W.3.6         | In part   | write-for-real-readers                             | 57     | 43     |
| ccss-math HSF.BF.A.1   | In part   | every-kind-of-function                             | 56     | 37     |
| ccss-ela L.9-10.3.a    | In part   | write-for-a-reader                                 | 56     | 39     |
| ccss-ela L.6.1         | In part   | write-it-so-it-works                               | 56     | 43     |
| ccss-math HSF.BF.A.1.b | In part   | every-kind-of-function, functions-that-model       | 56     | 38     |
| ccss-ela W.9-10.6      | No course | None                                               | 55     | 37     |
| ccss-ela W.4.6         | In part   | write-for-real-readers                             | 55     | 39     |
| csta-2017 1A-AP-08     | In part   | how-computers-follow-orders                        | 55     | 25     |
| ccss-ela SL.11-12.2    | No course | None                                               | 54     | 40     |
| ccss-ela W.5.6         | In part   | write-for-real-readers                             | 54     | 39     |
| ccss-math 1.MD.B.3     | In part   | how-long-what-time                                 | 54     | 48     |
| ngss HS-LS2-6          | In part   | how-life-changes                                   | 53     | 41     |
| ccss-ela W.11-12.1.a   | No course | None                                               | 53     | 40     |
| ccss-ela L.2.2.c       | In part   | find-out-and-write                                 | 53     | 43     |
| ccss-ela L.3.4         | In part   | crack-a-new-word                                   | 53     | 42     |
| ccss-ela RF.1.1.a      | No course | None                                               | 52     | 43     |
| ccss-ela L.1.1.c       | No course | None                                               | 52     | 40     |
| ccss-ela L.K.2.c       | No course | None                                               | 52     | 36     |
| ccss-ela W.9-10.10     | No course | None                                               | 51     | 33     |
| ccss-math 2.MD.C.7     | In part   | how-long-what-time                                 | 51     | 44     |
| ngss K-2-ETS1-3        | In part   | light-warmth-and-a-push, what-is-it-made-of        | 50     | 36     |
| ccss-ela W.11-12.1     | In part   | argue-with-care                                    | 50     | 35     |
| ccss-ela RI.2.6        | No course | None                                               | 50     | 39     |
| ccss-ela SL.11-12.1    | No course | None                                               | 50     | 37     |
| ccss-math HSF.TF.A.3   | In part   | any-triangle-any-angle                             | 50     | 40     |

## Every state

Do not rank states by these numbers. States cut their standards into pieces of different size.

| State                                | Standards | Covered     | Course in part | State asks for more | Both | No course | Not read yet | Other |
| ------------------------------------ | --------- | ----------- | -------------- | ------------------- | ---- | --------- | ------------ | ----- |
| [Alabama](gaps/al.json)              | 3,279     | 1,160 (35%) | 496            | 395                 | 79   | 523       | 0            | 626   |
| [Alaska](gaps/ak.json)               | 2,731     | 1,569 (57%) | 267            | 311                 | 17   | 295       | 0            | 272   |
| [Arizona](gaps/az.json)              | 2,171     | 1,454 (67%) | 209            | 145                 | 19   | 228       | 0            | 116   |
| [Arkansas](gaps/ar.json)             | 2,753     | 1,365 (50%) | 321            | 283                 | 31   | 326       | 0            | 427   |
| [California](gaps/ca.json)           | 2,292     | 1,380 (60%) | 161            | 106                 | 13   | 361       | 0            | 271   |
| [Colorado](gaps/co.json)             | 2,170     | 1,546 (71%) | 183            | 96                  | 11   | 200       | 0            | 134   |
| [Connecticut](gaps/ct.json)          | 2,217     | 1,601 (72%) | 141            | 105                 | 9    | 238       | 0            | 123   |
| [Delaware](gaps/de.json)             | 1,790     | 1,393 (78%) | 85             | 37                  | 1    | 193       | 0            | 81    |
| [District of Columbia](gaps/dc.json) | 2,583     | 1,410 (55%) | 139            | 179                 | 15   | 371       | 0            | 469   |
| [Florida](gaps/fl.json)              | 2,894     | 526 (18%)   | 453            | 333                 | 31   | 552       | 0            | 999   |
| [Georgia](gaps/ga.json)              | 5,296     | 1,105 (21%) | 651            | 742                 | 124  | 1,147     | 0            | 1,527 |
| [Hawaii](gaps/hi.json)               | 2,184     | 1,569 (72%) | 166            | 67                  | 5    | 233       | 0            | 144   |
| [Idaho](gaps/id.json)                | 1,934     | 1,121 (58%) | 165            | 114                 | 4    | 242       | 0            | 288   |
| [Illinois](gaps/il.json)             | 2,515     | 1,659 (66%) | 233            | 60                  | 12   | 372       | 0            | 179   |
| [Indiana](gaps/in.json)              | 2,244     | 668 (30%)   | 279            | 245                 | 38   | 408       | 0            | 606   |
| [Iowa](gaps/ia.json)                 | 2,359     | 1,455 (62%) | 188            | 146                 | 19   | 331       | 0            | 220   |
| [Kansas](gaps/ks.json)               | 2,122     | 1,413 (67%) | 123            | 84                  | 50   | 178       | 0            | 274   |
| [Kentucky](gaps/ky.json)             | 2,231     | 1,437 (64%) | 224            | 184                 | 10   | 206       | 0            | 170   |
| [Louisiana](gaps/la.json)            | 1,965     | 1,381 (70%) | 129            | 111                 | 13   | 210       | 0            | 121   |
| [Maine](gaps/me.json)                | 1,387     | 1,012 (73%) | 77             | 29                  | 16   | 174       | 0            | 79    |
| [Maryland](gaps/md.json)             | 6,065     | 3,115 (51%) | 789            | 748                 | 55   | 820       | 0            | 538   |
| [Massachusetts](gaps/ma.json)        | 3,245     | 1,877 (58%) | 366            | 224                 | 30   | 456       | 0            | 292   |
| [Michigan](gaps/mi.json)             | 2,254     | 1,426 (63%) | 184            | 153                 | 14   | 285       | 0            | 192   |
| [Minnesota](gaps/mn.json)            | 1,796     | 493 (27%)   | 248            | 410                 | 57   | 257       | 0            | 331   |
| [Mississippi](gaps/ms.json)          | 4,080     | 1,544 (38%) | 434            | 272                 | 65   | 833       | 0            | 932   |
| [Missouri](gaps/mo.json)             | 2,459     | 1,172 (48%) | 326            | 278                 | 17   | 308       | 0            | 358   |
| [Montana](gaps/mt.json)              | 1,793     | 1,185 (66%) | 101            | 174                 | 15   | 199       | 0            | 119   |
| [Nebraska](gaps/ne.json)             | 2,295     | 1,024 (45%) | 350            | 315                 | 52   | 265       | 0            | 289   |
| [Nevada](gaps/nv.json)               | 2,130     | 1,475 (69%) | 131            | 105                 | 8    | 250       | 0            | 161   |
| [New Hampshire](gaps/nh.json)        | 2,033     | 1,402 (69%) | 118            | 75                  | 5    | 246       | 0            | 187   |
| [New Jersey](gaps/nj.json)           | 2,151     | 1,274 (59%) | 223            | 266                 | 41   | 161       | 0            | 186   |
| [New Mexico](gaps/nm.json)           | 2,575     | 1,505 (58%) | 226            | 182                 | 21   | 314       | 0            | 327   |
| [New York](gaps/ny.json)             | 2,040     | 1,127 (55%) | 210            | 183                 | 14   | 183       | 0            | 323   |
| [North Carolina](gaps/nc.json)       | 2,471     | 1,329 (54%) | 262            | 236                 | 33   | 359       | 0            | 252   |
| [North Dakota](gaps/nd.json)         | 1,485     | 804 (54%)   | 243            | 124                 | 6    | 121       | 0            | 187   |
| [Ohio](gaps/oh.json)                 | 1,860     | 1,305 (70%) | 146            | 90                  | 14   | 212       | 0            | 93    |
| [Oklahoma](gaps/ok.json)             | 2,371     | 747 (32%)   | 451            | 374                 | 63   | 425       | 0            | 311   |
| [Oregon](gaps/or.json)               | 1,858     | 1,160 (62%) | 157            | 94                  | 9    | 239       | 0            | 199   |
| [Pennsylvania](gaps/pa.json)         | 2,305     | 820 (36%)   | 219            | 211                 | 40   | 289       | 0            | 726   |
| [Rhode Island](gaps/ri.json)         | 2,123     | 1,348 (63%) | 208            | 91                  | 14   | 262       | 0            | 200   |
| [South Carolina](gaps/sc.json)       | 3,202     | 1,138 (36%) | 567            | 350                 | 69   | 575       | 0            | 503   |
| [South Dakota](gaps/sd.json)         | 3,416     | 1,460 (43%) | 297            | 232                 | 17   | 474       | 0            | 936   |
| [Tennessee](gaps/tn.json)            | 3,223     | 1,283 (40%) | 288            | 225                 | 49   | 637       | 0            | 741   |
| [Texas](gaps/tx.json)                | 5,394     | 1,025 (19%) | 812            | 683                 | 126  | 1,238     | 0            | 1,510 |
| [Utah](gaps/ut.json)                 | 1,829     | 914 (50%)   | 185            | 246                 | 44   | 237       | 0            | 203   |
| [Vermont](gaps/vt.json)              | 2,005     | 1,617 (81%) | 91             | 0                   | 0    | 203       | 0            | 94    |
| [Virginia](gaps/va.json)             | 4,319     | 1,051 (24%) | 800            | 655                 | 67   | 785       | 0            | 961   |
| [Washington](gaps/wa.json)           | 2,244     | 1,568 (70%) | 140            | 120                 | 10   | 239       | 0            | 167   |
| [West Virginia](gaps/wv.json)        | 2,852     | 1,465 (51%) | 228            | 189                 | 41   | 504       | 0            | 425   |
| [Wisconsin](gaps/wi.json)            | 1,643     | 882 (54%)   | 207            | 164                 | 62   | 210       | 0            | 118   |
| [Wyoming](gaps/wy.json)              | 1,558     | 1,144 (73%) | 89             | 49                  | 4    | 196       | 0            | 76    |

### Computing

We have no list for Arizona, Arkansas, Colorado, Delaware, District of Columbia, Florida, Georgia, Kentucky, Maine, Minnesota, Mississippi, Missouri, Nevada, New Hampshire, New Mexico, New York, North Carolina, Oregon, Rhode Island, Tennessee, Vermont, Virginia and West Virginia. Either the state has none, or our tools could not open its document. The page of each state says which.

| State                          | Standards | Covered  | Course in part | State asks for more | Both | No course | Not read yet | Other |
| ------------------------------ | --------- | -------- | -------------- | ------------------- | ---- | --------- | ------------ | ----- |
| [Alabama](gaps/al.json)        | 244       | 30 (12%) | 88             | 21                  | 18   | 43        | 0            | 44    |
| [Alaska](gaps/ak.json)         | 183       | 41 (22%) | 94             | 4                   | 6    | 34        | 0            | 4     |
| [California](gaps/ca.json)     | 127       | 27 (21%) | 67             | 0                   | 2    | 29        | 0            | 2     |
| [Connecticut](gaps/ct.json)    | 92        | 29 (32%) | 45             | 0                   | 0    | 18        | 0            | 0     |
| [Hawaii](gaps/hi.json)         | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Idaho](gaps/id.json)          | 159       | 15 (9%)  | 46             | 17                  | 25   | 33        | 0            | 23    |
| [Illinois](gaps/il.json)       | 149       | 31 (21%) | 66             | 3                   | 2    | 29        | 0            | 18    |
| [Indiana](gaps/in.json)        | 56        | 19 (34%) | 23             | 0                   | 2    | 11        | 0            | 1     |
| [Iowa](gaps/ia.json)           | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Kansas](gaps/ks.json)         | 223       | 32 (14%) | 111            | 1                   | 8    | 62        | 0            | 9     |
| [Louisiana](gaps/la.json)      | 120       | 13 (11%) | 45             | 9                   | 21   | 11        | 0            | 21    |
| [Maryland](gaps/md.json)       | 249       | 43 (17%) | 117            | 10                  | 20   | 56        | 0            | 3     |
| [Massachusetts](gaps/ma.json)  | 247       | 19 (8%)  | 80             | 9                   | 16   | 56        | 0            | 67    |
| [Michigan](gaps/mi.json)       | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Montana](gaps/mt.json)        | 156       | 37 (24%) | 78             | 2                   | 5    | 31        | 0            | 3     |
| [Nebraska](gaps/ne.json)       | 31        | 2 (6%)   | 13             | 2                   | 3    | 5         | 0            | 6     |
| [New Jersey](gaps/nj.json)     | 163       | 22 (13%) | 47             | 17                  | 17   | 16        | 0            | 44    |
| [North Dakota](gaps/nd.json)   | 290       | 34 (12%) | 98             | 14                  | 16   | 50        | 0            | 78    |
| [Ohio](gaps/oh.json)           | 424       | 56 (13%) | 151            | 17                  | 28   | 63        | 0            | 109   |
| [Oklahoma](gaps/ok.json)       | 243       | 48 (20%) | 130            | 2                   | 4    | 57        | 0            | 2     |
| [Pennsylvania](gaps/pa.json)   | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [South Carolina](gaps/sc.json) | 423       | 47 (11%) | 137            | 17                  | 44   | 102       | 0            | 76    |
| [South Dakota](gaps/sd.json)   | 53        | 17 (32%) | 23             | 1                   | 4    | 8         | 0            | 0     |
| [Texas](gaps/tx.json)          | 259       | 16 (6%)  | 89             | 11                  | 25   | 81        | 0            | 37    |
| [Utah](gaps/ut.json)           | 119       | 27 (23%) | 63             | 3                   | 3    | 21        | 0            | 2     |
| [Washington](gaps/wa.json)     | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Wisconsin](gaps/wi.json)      | 244       | 19 (8%)  | 57             | 21                  | 54   | 25        | 0            | 68    |
| [Wyoming](gaps/wy.json)        | 33        | 8 (24%)  | 16             | 0                   | 3    | 5         | 0            | 1     |

### Personal finance

We have no list for Alaska, Arizona, Arkansas, California, Colorado, Florida, Georgia, Hawaii, Idaho, Illinois, Indiana, Iowa, Kentucky, Louisiana, Maine, Massachusetts, Michigan, Minnesota, Mississippi, Montana, Nebraska, Nevada, New Hampshire, New Mexico, New York, North Carolina, Tennessee, Texas, Vermont, Virginia, West Virginia and Wyoming. Either the state has none, or our tools could not open its document. The page of each state says which.

| State                                | Standards | Covered   | Course in part | State asks for more | Both | No course | Not read yet | Other |
| ------------------------------------ | --------- | --------- | -------------- | ------------------- | ---- | --------- | ------------ | ----- |
| [Alabama](gaps/al.json)              | 32        | 3 (9%)    | 2              | 0                   | 10   | 12        | 0            | 5     |
| [Connecticut](gaps/ct.json)          | 34        | 0 (0%)    | 2              | 1                   | 10   | 14        | 0            | 7     |
| [Delaware](gaps/de.json)             | 20        | 11 (55%)  | 2              | 1                   | 0    | 4         | 0            | 2     |
| [District of Columbia](gaps/dc.json) | 57        | 1 (2%)    | 3              | 2                   | 8    | 17        | 0            | 26    |
| [Kansas](gaps/ks.json)               | 135       | 65 (48%)  | 2              | 0                   | 0    | 0         | 0            | 68    |
| [Maryland](gaps/md.json)             | 51        | 8 (16%)   | 6              | 12                  | 12   | 4         | 0            | 9     |
| [Missouri](gaps/mo.json)             | 73        | 13 (18%)  | 1              | 1                   | 6    | 14        | 0            | 38    |
| [New Jersey](gaps/nj.json)           | 125       | 26 (21%)  | 8              | 15                  | 9    | 24        | 0            | 43    |
| [North Dakota](gaps/nd.json)         | 218       | 100 (46%) | 25             | 15                  | 4    | 30        | 0            | 44    |
| [Ohio](gaps/oh.json)                 | 67        | 9 (13%)   | 6              | 11                  | 13   | 8         | 0            | 20    |
| [Oklahoma](gaps/ok.json)             | 39        | 2 (5%)    | 6              | 0                   | 4    | 9         | 0            | 18    |
| [Oregon](gaps/or.json)               | 16        | 1 (6%)    | 1              | 0                   | 0    | 6         | 0            | 8     |
| [Pennsylvania](gaps/pa.json)         | 147       | 48 (33%)  | 15             | 8                   | 8    | 20        | 0            | 48    |
| [Rhode Island](gaps/ri.json)         | 135       | 65 (48%)  | 2              | 0                   | 0    | 0         | 0            | 68    |
| [South Carolina](gaps/sc.json)       | 50        | 4 (8%)    | 3              | 0                   | 3    | 15        | 0            | 25    |
| [South Dakota](gaps/sd.json)         | 11        | 1 (9%)    | 0              | 0                   | 0    | 5         | 0            | 5     |
| [Utah](gaps/ut.json)                 | 15        | 0 (0%)    | 0              | 0                   | 8    | 6         | 0            | 1     |
| [Washington](gaps/wa.json)           | 655       | 187 (29%) | 34             | 61                  | 28   | 97        | 0            | 248   |
| [Wisconsin](gaps/wi.json)            | 171       | 42 (25%)  | 13             | 33                  | 19   | 27        | 0            | 37    |
