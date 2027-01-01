# What is left to 100 percent

Every standard of every state in math, English, science and social studies has one status here. `npm run standards:gaps` writes this page and [the list of each state](gaps/) from the evaluations and the links, so do not edit them. What each status means, and what counts, is in [the guide](../state-alignment.md#what-counts-toward-100-percent). The count is our own. No state has approved it.

## All states together

| Status        | What it means                                                         | Math   | English | Science | Social studies | All     | Share    |
| ------------- | --------------------------------------------------------------------- | ------ | ------- | ------- | -------------- | ------- | -------- |
| `full`        | Covered in the app alone                                              | 22,548 | 20,599  | 6,637   | 2,828          | 52,612  | 40%      |
| `full-helper` | Covered with a task that a helper checks                              | 596    | 12,585  | 478     | 386            | 14,045  | 11%      |
| `waiting`     | Was covered. The course was changed and waits for a new evaluation    | 0      | 910     | 2,074   | 158            | 3,142   | 2%       |
| `written`     | A new or changed course names it, and its evaluation is still to come | 0      | 64      | 579     | 31             | 674     | under 1% |
| `deepen`      | A course covers a part of it. Deepen the course                       | 3,233  | 4,577   | 1,855   | 3,695          | 13,360  | 10%      |
| `state-adds`  | The course is complete, but this state asks for more                  | 1,540  | 3,102   | 943     | 5,799          | 11,384  | 9%       |
| `both`        | The course covers a part, and this state asks for more                | 145    | 293     | 412     | 654            | 1,504   | 1%       |
| `no-course`   | Linked, but no published course teaches it                            | 1,734  | 8,275   | 2,730   | 5,484          | 18,223  | 14%      |
| `state-only`  | Read, and only this state asks for it                                 | 1,376  | 1,676   | 1,670   | 10,492         | 15,214  | 12%      |
| `repeated`    | The state uses this code for several standards                        | 24     | 3       | 4       | 2              | 33      | under 1% |
| All           |                                                                       | 31,196 | 52,084  | 17,382  | 29,529         | 130,191 | 100%     |

## Subjects that joined later

Computing ([#1639](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1639)) and personal finance ([#1640](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1640)) joined on December 31, 2026. They are not in the sums above, so the four first subjects keep their numbers. The states without a list are named in [the table of each subject](#every-state).

| Status        | What it means                                                      | Computing | Share    | Personal finance | Share |
| ------------- | ------------------------------------------------------------------ | --------- | -------- | ---------------- | ----- |
| `full`        | Covered in the app alone                                           | 789       | 16%      | 1,057            | 52%   |
| `full-helper` | Covered with a task that a helper checks                           | 6         | under 1% | 82               | 4%    |
| `waiting`     | Was covered. The course was changed and waits for a new evaluation | 4         | under 1% | 0                | 0%    |
| `deepen`      | A course covers a part of it. Deepen the course                    | 1,981     | 41%      | 157              | 8%    |
| `state-adds`  | The course is complete, but this state asks for more               | 186       | 4%       | 367              | 18%   |
| `both`        | The course covers a part, and this state asks for more             | 321       | 7%       | 51               | 2%    |
| `no-course`   | Linked, but no published course teaches it                         | 986       | 20%      | 177              | 9%    |
| `state-only`  | Read, and only this state asks for it                              | 614       | 13%      | 160              | 8%    |
| All           |                                                                    | 4,887     | 100%     | 2,051            | 100%  |

## The widest work

Covering one of these shared standards in full closes the most state standards at once. The whole list is in [work.json](gaps/work.json).

| Shared standard        | Now       | Courses                                            | Closes | States |
| ---------------------- | --------- | -------------------------------------------------- | ------ | ------ |
| ccss-math 2.MD.C.8     | In part   | how-long-what-time                                 | 106    | 49     |
| ccss-ela L.9-10.2      | In part   | read-at-work                                       | 105    | 37     |
| ccss-math HSS.ID.B.6   | In part   | lines-through-data                                 | 79     | 45     |
| ccss-math HSF.IF.C.7   | In part   | every-kind-of-function                             | 78     | 44     |
| ccss-ela L.9-10.4.c    | In part   | read-at-work                                       | 74     | 38     |
| ccss-ela L.9-10.5      | No course | None                                               | 66     | 37     |
| ccss-ela L.9-10.4      | No course | None                                               | 64     | 38     |
| ccss-ela L.2.4         | In part   | crack-a-new-word                                   | 63     | 48     |
| ccss-math HSG.SRT.D.11 | In part   | any-triangle-any-angle                             | 61     | 41     |
| ngss HS-ESS3-1         | In part   | climate-resources-and-people, what-the-earth-gives | 59     | 45     |
| ccss-ela SL.1.4        | No course | None                                               | 58     | 39     |
| ngss HS-ETS1-1         | In part   | climate-resources-and-people                       | 57     | 32     |
| ccss-math HSF.BF.A.1   | In part   | every-kind-of-function                             | 56     | 37     |
| ccss-ela L.9-10.3.a    | In part   | write-for-a-reader                                 | 56     | 39     |
| ccss-ela L.6.1         | In part   | write-it-so-it-works                               | 56     | 43     |
| ccss-math HSF.BF.A.1.b | In part   | every-kind-of-function, functions-that-model       | 56     | 38     |
| ccss-ela W.9-10.6      | No course | None                                               | 55     | 37     |
| csta-2017 1A-AP-08     | In part   | how-computers-follow-orders                        | 55     | 25     |
| ccss-ela SL.11-12.2    | No course | None                                               | 54     | 40     |
| ccss-math 1.MD.B.3     | In part   | how-long-what-time                                 | 54     | 48     |
| ngss HS-LS2-6          | In part   | how-life-changes                                   | 53     | 41     |
| ccss-ela W.11-12.1.a   | No course | None                                               | 53     | 40     |
| ccss-ela L.2.2.c       | In part   | find-out-and-write                                 | 53     | 43     |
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
| ccss-ela SL.11-12.5    | No course | None                                               | 50     | 38     |
| ccss-ela W.9-10.1.b    | In part   | argue-with-care                                    | 50     | 38     |
| ccss-math HSA.REI.C.9  | In part   | powers-matrices-and-orbits                         | 50     | 38     |
| ngss HS-LS2-1          | No course | None                                               | 49     | 39     |
| ccss-ela SL.11-12.3    | No course | None                                               | 49     | 37     |
| ccss-ela L.K.6         | No course | None                                               | 49     | 44     |
| ccss-ela SL.2.1        | No course | None                                               | 49     | 39     |

## Every state

Do not rank states by these numbers. States cut their standards into pieces of different size.

| State                                | Standards | Covered     | Course in part | State asks for more | Both | No course | Not read yet | Other |
| ------------------------------------ | --------- | ----------- | -------------- | ------------------- | ---- | --------- | ------------ | ----- |
| [Alabama](gaps/al.json)              | 3,279     | 1,175 (36%) | 482            | 395                 | 79   | 522       | 0            | 626   |
| [Alaska](gaps/ak.json)               | 2,731     | 1,584 (58%) | 259            | 311                 | 17   | 288       | 0            | 272   |
| [Arizona](gaps/az.json)              | 2,171     | 1,470 (68%) | 200            | 145                 | 19   | 221       | 0            | 116   |
| [Arkansas](gaps/ar.json)             | 2,753     | 1,371 (50%) | 318            | 283                 | 31   | 323       | 0            | 427   |
| [California](gaps/ca.json)           | 2,292     | 1,397 (61%) | 151            | 106                 | 13   | 354       | 0            | 271   |
| [Colorado](gaps/co.json)             | 2,170     | 1,571 (72%) | 173            | 97                  | 10   | 185       | 0            | 134   |
| [Connecticut](gaps/ct.json)          | 2,217     | 1,617 (73%) | 132            | 105                 | 9    | 231       | 0            | 123   |
| [Delaware](gaps/de.json)             | 1,790     | 1,409 (79%) | 76             | 37                  | 1    | 186       | 0            | 81    |
| [District of Columbia](gaps/dc.json) | 2,583     | 1,426 (55%) | 130            | 179                 | 15   | 364       | 0            | 469   |
| [Florida](gaps/fl.json)              | 2,894     | 530 (18%)   | 451            | 334                 | 30   | 550       | 0            | 999   |
| [Georgia](gaps/ga.json)              | 5,296     | 1,132 (21%) | 633            | 768                 | 98   | 1,138     | 0            | 1,527 |
| [Hawaii](gaps/hi.json)               | 2,184     | 1,585 (73%) | 159            | 67                  | 5    | 224       | 0            | 144   |
| [Idaho](gaps/id.json)                | 1,934     | 1,133 (59%) | 161            | 114                 | 4    | 234       | 0            | 288   |
| [Illinois](gaps/il.json)             | 2,515     | 1,675 (67%) | 224            | 60                  | 12   | 365       | 0            | 179   |
| [Indiana](gaps/in.json)              | 2,244     | 670 (30%)   | 277            | 245                 | 38   | 408       | 0            | 606   |
| [Iowa](gaps/ia.json)                 | 2,359     | 1,471 (62%) | 179            | 146                 | 19   | 324       | 0            | 220   |
| [Kansas](gaps/ks.json)               | 2,122     | 1,432 (67%) | 112            | 84                  | 50   | 170       | 0            | 274   |
| [Kentucky](gaps/ky.json)             | 2,231     | 1,456 (65%) | 212            | 184                 | 10   | 199       | 0            | 170   |
| [Louisiana](gaps/la.json)            | 1,965     | 1,397 (71%) | 120            | 111                 | 13   | 203       | 0            | 121   |
| [Maine](gaps/me.json)                | 1,387     | 1,021 (74%) | 68             | 29                  | 16   | 174       | 0            | 79    |
| [Maryland](gaps/md.json)             | 6,065     | 3,163 (52%) | 762            | 757                 | 47   | 798       | 0            | 538   |
| [Massachusetts](gaps/ma.json)        | 3,245     | 1,905 (59%) | 345            | 225                 | 32   | 446       | 0            | 292   |
| [Michigan](gaps/mi.json)             | 2,254     | 1,442 (64%) | 175            | 153                 | 14   | 278       | 0            | 192   |
| [Minnesota](gaps/mn.json)            | 1,796     | 502 (28%)   | 243            | 424                 | 51   | 245       | 0            | 331   |
| [Mississippi](gaps/ms.json)          | 4,080     | 1,560 (38%) | 425            | 272                 | 65   | 826       | 0            | 932   |
| [Missouri](gaps/mo.json)             | 2,459     | 1,193 (49%) | 315            | 278                 | 17   | 298       | 0            | 358   |
| [Montana](gaps/mt.json)              | 1,793     | 1,201 (67%) | 92             | 174                 | 15   | 192       | 0            | 119   |
| [Nebraska](gaps/ne.json)             | 2,295     | 1,032 (45%) | 350            | 320                 | 49   | 255       | 0            | 289   |
| [Nevada](gaps/nv.json)               | 2,130     | 1,491 (70%) | 122            | 105                 | 8    | 243       | 0            | 161   |
| [New Hampshire](gaps/nh.json)        | 2,033     | 1,418 (70%) | 109            | 75                  | 5    | 239       | 0            | 187   |
| [New Jersey](gaps/nj.json)           | 2,151     | 1,282 (60%) | 216            | 269                 | 38   | 160       | 0            | 186   |
| [New Mexico](gaps/nm.json)           | 2,575     | 1,521 (59%) | 217            | 185                 | 18   | 307       | 0            | 327   |
| [New York](gaps/ny.json)             | 2,040     | 1,133 (56%) | 205            | 183                 | 14   | 182       | 0            | 323   |
| [North Carolina](gaps/nc.json)       | 2,471     | 1,341 (54%) | 257            | 237                 | 32   | 352       | 0            | 252   |
| [North Dakota](gaps/nd.json)         | 1,485     | 816 (55%)   | 233            | 125                 | 5    | 119       | 0            | 187   |
| [Ohio](gaps/oh.json)                 | 1,860     | 1,319 (71%) | 139            | 90                  | 14   | 205       | 0            | 93    |
| [Oklahoma](gaps/ok.json)             | 2,371     | 752 (32%)   | 447            | 378                 | 62   | 421       | 0            | 311   |
| [Oregon](gaps/or.json)               | 1,858     | 1,177 (63%) | 147            | 94                  | 9    | 232       | 0            | 199   |
| [Pennsylvania](gaps/pa.json)         | 2,305     | 837 (36%)   | 211            | 211                 | 40   | 280       | 0            | 726   |
| [Rhode Island](gaps/ri.json)         | 2,123     | 1,366 (64%) | 197            | 91                  | 15   | 254       | 0            | 200   |
| [South Carolina](gaps/sc.json)       | 3,202     | 1,146 (36%) | 561            | 351                 | 68   | 573       | 0            | 503   |
| [South Dakota](gaps/sd.json)         | 3,416     | 1,480 (43%) | 296            | 233                 | 16   | 455       | 0            | 936   |
| [Tennessee](gaps/tn.json)            | 3,223     | 1,296 (40%) | 282            | 228                 | 47   | 629       | 0            | 741   |
| [Texas](gaps/tx.json)                | 5,394     | 1,029 (19%) | 810            | 687                 | 122  | 1,236     | 0            | 1,510 |
| [Utah](gaps/ut.json)                 | 1,829     | 923 (50%)   | 177            | 246                 | 44   | 236       | 0            | 203   |
| [Vermont](gaps/vt.json)              | 2,005     | 1,633 (81%) | 82             | 0                   | 0    | 196       | 0            | 94    |
| [Virginia](gaps/va.json)             | 4,319     | 1,060 (25%) | 800            | 662                 | 60   | 776       | 0            | 961   |
| [Washington](gaps/wa.json)           | 2,244     | 1,584 (71%) | 131            | 120                 | 10   | 232       | 0            | 167   |
| [West Virginia](gaps/wv.json)        | 2,852     | 1,481 (52%) | 219            | 189                 | 41   | 497       | 0            | 425   |
| [Wisconsin](gaps/wi.json)            | 1,643     | 892 (54%)   | 198            | 173                 | 53   | 209       | 0            | 118   |
| [Wyoming](gaps/wy.json)              | 1,558     | 1,160 (74%) | 80             | 49                  | 4    | 189       | 0            | 76    |

### Computing

We have no list for Arizona, Arkansas, Colorado, Delaware, District of Columbia, Florida, Georgia, Kentucky, Maine, Minnesota, Mississippi, Missouri, Nevada, New Hampshire, New Mexico, New York, North Carolina, Oregon, Rhode Island, Tennessee, Vermont, Virginia and West Virginia. Either the state has none, or our tools could not open its document. The page of each state says which.

| State                          | Standards | Covered  | Course in part | State asks for more | Both | No course | Not read yet | Other |
| ------------------------------ | --------- | -------- | -------------- | ------------------- | ---- | --------- | ------------ | ----- |
| [Alabama](gaps/al.json)        | 244       | 30 (12%) | 88             | 22                  | 17   | 43        | 0            | 44    |
| [Alaska](gaps/ak.json)         | 183       | 41 (22%) | 94             | 4                   | 6    | 34        | 0            | 4     |
| [California](gaps/ca.json)     | 127       | 27 (21%) | 67             | 0                   | 2    | 29        | 0            | 2     |
| [Connecticut](gaps/ct.json)    | 92        | 29 (32%) | 45             | 0                   | 0    | 18        | 0            | 0     |
| [Hawaii](gaps/hi.json)         | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Idaho](gaps/id.json)          | 159       | 15 (9%)  | 46             | 18                  | 24   | 33        | 0            | 23    |
| [Illinois](gaps/il.json)       | 149       | 31 (21%) | 66             | 3                   | 2    | 29        | 0            | 18    |
| [Indiana](gaps/in.json)        | 56        | 19 (34%) | 23             | 0                   | 2    | 11        | 0            | 1     |
| [Iowa](gaps/ia.json)           | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Kansas](gaps/ks.json)         | 223       | 32 (14%) | 111            | 4                   | 5    | 62        | 0            | 9     |
| [Louisiana](gaps/la.json)      | 120       | 13 (11%) | 45             | 9                   | 21   | 11        | 0            | 21    |
| [Maryland](gaps/md.json)       | 249       | 43 (17%) | 117            | 10                  | 20   | 56        | 0            | 3     |
| [Massachusetts](gaps/ma.json)  | 247       | 20 (8%)  | 79             | 9                   | 16   | 56        | 0            | 67    |
| [Michigan](gaps/mi.json)       | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [Montana](gaps/mt.json)        | 156       | 37 (24%) | 78             | 2                   | 5    | 31        | 0            | 3     |
| [Nebraska](gaps/ne.json)       | 31        | 2 (6%)   | 13             | 2                   | 3    | 5         | 0            | 6     |
| [New Jersey](gaps/nj.json)     | 163       | 22 (13%) | 47             | 17                  | 17   | 16        | 0            | 44    |
| [North Dakota](gaps/nd.json)   | 290       | 34 (12%) | 98             | 14                  | 16   | 50        | 0            | 78    |
| [Ohio](gaps/oh.json)           | 424       | 56 (13%) | 151            | 17                  | 28   | 63        | 0            | 109   |
| [Oklahoma](gaps/ok.json)       | 243       | 48 (20%) | 130            | 2                   | 4    | 57        | 0            | 2     |
| [Pennsylvania](gaps/pa.json)   | 120       | 32 (27%) | 60             | 0                   | 0    | 28        | 0            | 0     |
| [South Carolina](gaps/sc.json) | 423       | 49 (12%) | 135            | 17                  | 44   | 102       | 0            | 76    |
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
| [Alabama](gaps/al.json)              | 32        | 8 (25%)   | 5              | 7                   | 9    | 3         | 0            | 0     |
| [Connecticut](gaps/ct.json)          | 34        | 6 (18%)   | 2              | 15                  | 5    | 5         | 0            | 1     |
| [Delaware](gaps/de.json)             | 20        | 13 (65%)  | 3              | 2                   | 0    | 2         | 0            | 0     |
| [District of Columbia](gaps/dc.json) | 57        | 23 (40%)  | 7              | 22                  | 0    | 2         | 0            | 3     |
| [Kansas](gaps/ks.json)               | 135       | 132 (98%) | 3              | 0                   | 0    | 0         | 0            | 0     |
| [Maryland](gaps/md.json)             | 51        | 15 (29%)  | 6              | 22                  | 4    | 2         | 0            | 2     |
| [Missouri](gaps/mo.json)             | 73        | 46 (63%)  | 1              | 12                  | 0    | 9         | 0            | 5     |
| [New Jersey](gaps/nj.json)           | 125       | 55 (44%)  | 9              | 32                  | 1    | 14        | 0            | 14    |
| [North Dakota](gaps/nd.json)         | 218       | 128 (59%) | 25             | 18                  | 1    | 30        | 0            | 16    |
| [Ohio](gaps/oh.json)                 | 67        | 21 (31%)  | 8              | 22                  | 5    | 4         | 0            | 7     |
| [Oklahoma](gaps/ok.json)             | 39        | 19 (49%)  | 9              | 6                   | 2    | 2         | 0            | 1     |
| [Oregon](gaps/or.json)               | 16        | 9 (56%)   | 2              | 0                   | 0    | 5         | 0            | 0     |
| [Pennsylvania](gaps/pa.json)         | 147       | 89 (61%)  | 17             | 23                  | 0    | 12        | 0            | 6     |
| [Rhode Island](gaps/ri.json)         | 135       | 132 (98%) | 3              | 0                   | 0    | 0         | 0            | 0     |
| [South Carolina](gaps/sc.json)       | 50        | 27 (54%)  | 5              | 3                   | 1    | 12        | 0            | 2     |
| [South Dakota](gaps/sd.json)         | 11        | 5 (45%)   | 0              | 0                   | 0    | 5         | 0            | 1     |
| [Utah](gaps/ut.json)                 | 15        | 0 (0%)    | 0              | 7                   | 6    | 1         | 0            | 1     |
| [Washington](gaps/wa.json)           | 655       | 355 (54%) | 39             | 121                 | 7    | 55        | 0            | 78    |
| [Wisconsin](gaps/wi.json)            | 171       | 56 (33%)  | 13             | 55                  | 10   | 14        | 0            | 23    |
