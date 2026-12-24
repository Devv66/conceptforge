# ConceptForge MRI6 — six passes, 24 Dec 2026

ConstructEd 2026. Deadline 29 Dec 2026 10:45 PKT, winners 1 Jan 2027,
prizes $250/$150/$100. Judging: problem clarity 30%, creativity 25%,
solution quality 25%, evaluation/planning 20%. Rules: education theme,
write-up mandatory, GitHub/live/video suggested, AI coding allowed,
existing projects allowed.

Links checked in this session by fetching page text (no live browser):
live https://devv66.github.io/conceptforge/ , repo
https://github.com/Devv66/conceptforge , Devpost
https://devpost.com/software/conceptforge-6rvqkj . The YouTube link
https://youtu.be/mz-2-vY2OO8 returned HTTP 429 to the fetcher, so the
public video (visibility, title, content) is UNTESTED here. A local
conceptforge-demo.mp4 exists in this folder, 87 seconds, 1.26 MB.

Headline finding: the shipped code had a browser-breaking bug. Both
src/data.js and src/engine.js declared a top-level `const api`. Classic
scripts share one global scope, so the second script throws a
SyntaxError and window.ConceptForgeEngine is never set; diagnosis,
lessons gating, retest and report all depend on it. Reproduced locally
by loading the three scripts into one shared context exactly as a
browser does. The live site serves this repo (README on GitHub matches
the local README), so the live diagnosis is very likely broken until
the fix below is pushed. Real-browser confirmation is UNTESTED in this
session; the shared-scope failure itself is reproduced and fixed.

## Pass 1 — Rules compliance: 9/10

| Rule point | Verdict | Evidence |
| --- | --- | --- |
| Education theme | Pass | Misconception diagnostic; problem stated first in README, SUBMISSION and Devpost |
| Write-up mandatory | Pass | SUBMISSION.md complete; Devpost page has a shorter version (see Pass 6) |
| GitHub suggested | Pass | Public repo verified by fetch, MIT, 2 commits, README renders |
| Live demo suggested | Pass with bug | Page loads and text verified by fetch; interactive diagnosis likely broken until the api fix is pushed (above) |
| Video suggested | UNTESTED | Devpost links the video; fetch returned 429; local mp4 is 87 s |
| AI coding allowed, disclosed | Pass | AI disclosure in SUBMISSION.md and on Devpost; product contains no language model, true in code |
| Existing project allowed | Pass | New build anyway |
| Deadline | On track | Submitted page already published 24 Dec; remaining work is push + Devpost text refresh before 29 Dec 10:45 PKT |

## Pass 2 — Judging weights: 79/100 after the local fixes are pushed

- Problem clarity 30: **26**. Root gap versus topic error is a real,
  specific, personally grounded problem, stated before any technology.
  Loses a little because the Devpost version states it more thinly than
  SUBMISSION.md.
- Creativity 25: **19**. Tagged distractors plus prerequisite graph plus
  parallel retest is a genuine mechanism, and the second subject track
  proves generality. Not a new category of tool; quiz-plus-graph exists.
- Solution quality 25: **19 after push, about 12 before push**. Complete
  loop in two subjects, deterministic, private, zero dependencies. The
  api bug means the live loop is broken today; one question per concept
  and self-marked lesson checks cap the score.
- Evaluation/planning 20: **15**. Tests and a synthetic evaluation with
  honest limits, plus a concrete classroom-validation and school-pilot
  plan. No real-student evidence yet, which is exactly what this
  criterion rewards.

Before the push the realistic total is about 72/100; after the push and
a Devpost text refresh, about 79/100. These are estimates, not results.

## Pass 3 — Winners standard: 7.5/10

- Problem first: pass. Complete workflow: pass (diagnose, graph,
  lessons in dependency order, retest with new questions, before/after
  report, printable).
- Deterministic check: pass. Fixed rules over tagged options; every
  report claim traces to a chosen option; the new question-review
  section shows that evidence per question.
- Privacy: pass. No server, no account, local storage only, one-click
  clear. True in code: no network calls in app.js.
- Real testing evidence: weak. Synthetic evaluation only, honestly
  labelled. No real student has used it. Biggest remaining zakham.
- Tests as evidence: pass after this MRI. 19/19, including bank
  validity, determinism, ordering, retest selection, option-order
  shuffle and browser script loading.
- Actionable UI: pass. Sample student gives judges the full flow in one
  click; study path is ordered and named; next step is stated in the
  report.
- Honest limitations: pass. One question per concept, authored tags not
  teacher-validated, simplified lab model, synthetic evaluation labelled.
- 30-second demo story: partial. Sample student (4/12) to diagnosis to
  graph is a clean 30-second story, but the local video is 87 s and the
  public video is UNTESTED here.
- Product alive / money potential: partial. Static, zero dependencies,
  documented subject-pack format, school pilot and paid packs stated as
  a plan, not revenue. No users yet.

## Pass 4 — Code, tests, sample flow run for real: 9/10

Actually executed in this session:

- `npm test`: 17/17 before fixes, **19/19 after fixes** (two tests
  added: option-order shuffle, browser script loading).
- `npm run evaluate`: output matches EVALUATION.md exactly (560 + 240
  profiles, 100% recovery by construction, 406 + 67 extra tags,
  5,455 + 2,267 dependency pairs, 0 order violations).
- Sample flow through the engine: imaging sample 4/12, 7 misconceptions,
  9-step study path in dependency order, 9-question retest; perfect
  retest resolves all 7 misconceptions. Loops sample 0/6, 5
  misconceptions, full 6-step path.
- Headless UI render test (DOM stub, scripts loaded in one shared
  context like a browser): idle, exposure lab, sample diagnosis with
  misconception table, graph, question review and rebuild path, lessons
  gate (0 of 9), retest (9 questions), learning report, fresh quiz with
  shuffled options and hint button all render. This is how the api bug
  was caught. Real-browser clicking is UNTESTED.
- Local static serve: index, app.js, engine, data, loops, styles all
  HTTP 200. Syntax check passes on every JS file.
- Content spot-check: imaging questions and misconception explanations
  are factually sound at teaching level. Correct-answer position before
  the fix was guessable (imaging 18/24 in slot B, loops 11/12, slot D
  never used); after the seeded shuffle no slot holds more than 40%.

## Pass 5 — UI and English: 8.5/10

- Plain professional look: Georgia serif, paper background, one teal
  accent, no gradients, no emoji anywhere (full scan of js/html/css/md:
  none). Does not look AI-generated.
- English is clean and consistent (British spellings) across UI, README,
  SUBMISSION and EVALUATION.
- Fixed in this MRI: workflow and honest-limits text said "twelve
  questions", wrong for the 6-question loops track; long concept titles
  could overflow the 178 px graph nodes, now squeezed to fit.
- Remaining: lesson check questions are read-and-self-mark, not answered
  in the UI; tables on narrow phones will scroll horizontally.

## Pass 6 — Claims and links: 7/10

Verified by fetching page text on 24 Dec 2026:

- Live page loads, headline, privacy note, workflow, lab and method
  sections present and matching local index.html.
- GitHub repo is public, MIT, README matches local, file list complete.
- Devpost page exists, published 24 Dec, links live demo, code and
  video, states 17/17 tests and synthetic-evaluation limits, includes
  AI disclosure.

False or stale claims found:

1. Devpost says tags "label the exact misconception". Exact overclaims:
   tags are authored judgement from one question per concept. Soften to
   "the misconception the chosen option points to".
2. Devpost write-up is much thinner than SUBMISSION.md: no two-track
   numbers, no evaluation numbers, no accomplishments, no money plan,
   no one-question limit. Judges read Devpost first. Replace its text
   with the SUBMISSION.md content (needs the live browser; not done
   here).
3. Devpost 17/17 becomes stale once the 19-test version is pushed;
   update it in the same edit.
4. SUBMISSION.md still said live demo and video "to be added" although
   both exist. Fixed locally.
5. MRI.md in the repo said live/video missing and tests not re-run.
   Superseded note added locally.
6. README had no live or video link. Added locally.
7. Video public state UNTESTED (fetch 429). Do not claim it verified
   until someone opens it in a real browser.

No other false claims found. "No language model in the product",
"nothing leaves the browser", test and evaluation numbers, and the
two-track content counts all check out against the code and real runs.

## Fixed locally in this MRI (not pushed)

1. src/engine.js: `const api` renamed to `engineApi` — the
   browser-breaking collision with src/data.js.
2. src/engine.js + app.js: seeded per-question option shuffle
   (`displayOrder`), stable across re-renders, answers still stored as
   authored indexes. Correct answers no longer cluster in slot B.
3. app.js: question-review section in the diagnosis showing each
   answer, the correct answer where missed, and the authored `why`
   explanation that previously never reached the UI.
4. app.js: long graph node titles fitted with textLength.
5. index.html: "twelve questions" wording made track-neutral.
6. tests/engine.test.js: two regression tests (shuffle distribution,
   shared-scope script loading). Suite now 19/19.
7. SUBMISSION.md, README.md, EVALUATION.md: real live/video/Devpost
   links, test counts updated to 19.
8. MRI.md: superseded-by-MRI6 note. This MRI6.md added.

## Push list (parent to do; nothing was pushed here)

Local git state needs care: local HEAD is one commit with README.md and
SUBMISSION.md modified and MRI.md untracked, while GitHub shows 2
commits including MRI.md. Reconcile (pull first), never force-push.

Push these files: src/engine.js, app.js, index.html,
tests/engine.test.js, README.md, SUBMISSION.md, EVALUATION.md, MRI.md,
MRI6.md. Do not push conceptforge-demo.mp4 (1.26 MB; .gitignore does
not exclude it, so add it explicitly or leave it untracked).

After pushing, in the live browser: open the live demo, click Load a
sample student, confirm diagnosis/graph/lessons/retest/report work;
open the YouTube video and confirm it is public; update the Devpost
text from SUBMISSION.md, soften "exact misconception", change 17/17 to
19/19. All before 29 Dec 2026 10:45 PKT.

## Remaining zakham, ranked

1. Live diagnosis likely broken until the api fix is pushed and
   click-tested in a real browser (UNTESTED here).
2. No real-student evidence; synthetic evaluation only.
3. Devpost text weaker than the repo write-up, with one overclaim.
4. One question per concept can mislabel a guess or a slip.
5. Lesson checks are self-marked; mastery evidence rests on the retest.
6. Public video unverified in this session; local cut is 87 s, longer
   than the 30-second story the sample flow allows.
7. Local repo and GitHub have diverged; reconcile before pushing.
