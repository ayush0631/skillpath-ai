# SkillPath integration test baseline

The current suite reports 30 passes, 0 failures and 0 skipped on Node.js 24.22.3 and MongoDB 8.0.12. This includes 16 original cases, six new regression cases and a local provider group with seven subtests. Node counts the parent group in the total.

## Original regression baseline

Commit `333fb1e` recorded 12 passes and four failures. All 16 original cases passed after the fixes for B-01 through B-04.

|  *Case*  |                            *Behavior*                           |  *Latest Result*  |
|  ------  |  -------------------------------------------------------------  | ----------------- |
|  API-01  | Health responds                                                 |       Pass        |
|  AUTH-01 | An anonymous visitor is asked to sign in                        |       Pass        |
|  AUTH-02 | Registration, email verification and sign-in                    |       Pass        |
|  AUTH-03 | A password reset replaces the old password                      |       Pass        |
|  AUTH-04 | Logout instructs the browser to clear its cookie                |       Pass        |
|  GOAL-01 | Goal creation links its roadmap and initial progress            |       Pass        |
|  PROG-01 | Completion, repeated completion and undo persist                |       Pass        |
|  PROG-02 | Each goal keeps its own progress                                |       Pass        |
|  PROG-03 | B-01 — Two simultaneous completions persist at 50 percent       |       Pass        |
|  PROG-04 | B-02 — First completion starts a one-day streak                 |       Pass        |
|  CHAT-01 | A conversation preserves the message and reply                  |       Pass        |
|  PROJ-01 | A saved project appears in the learner’s list                   |       Pass        |
|  PROJ-02 | B-03 — Saving the same idea twice produces one bookmark         |       Pass        |
| ADMIN-01 | Only the admin fixture can read admin statistics                |       Pass        |
|  RES-01  | Admin edits and removes a resource and learners see the changes |       Pass        |
|  RES-02  | B-04 — Clearing a resource description persists                 |       Pass        |

## Original failures

| *Bug* |                             *Expected*                             |                           *Observed*                           |
| ----- | ------------------------------------------------------------------ | -------------------------------------------------------------- |
| B-01  | Two distinct completed steps on a four-step roadmap persist as 50% | Both step numbers persisted, but the saved percentage was 25%. |
| B-02  | The first completion gives a one-day streak                        | The saved streak was 0.                                        |
| B-03  | Saving one idea twice leaves one bookmark                          | The list contained two copies.                                 |
| B-04  | Clearing an optional resource description leaves it blank          | The saved resource still contained Original note.              |
