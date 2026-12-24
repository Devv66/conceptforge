# ConceptForge MRI — three passes, 24 Dec 2026

> Superseded by MRI6.md (six passes, later on 24 Dec 2026). The live demo,
> video and Devpost page that this report lists as missing now exist, and
> the tests have been re-run. Read MRI6.md for the current state.

Rules used: ConstructEd 2026, education theme, deadline 29 Dec 2026 10:45 PKT,
winners 1 Jan 2027, prizes $250/$150/$100, judging problem 30 / creativity 25 /
quality 25 / evaluation and planning 20. Write-up mandatory; GitHub, live demo
and video suggested. AI coding assistance allowed; existing projects allowed.

Important honesty note: in this MRI session the workspace content failed an
execution-risk check, so code was inspected as text only. Tests and the sample
flow were NOT re-run in this session. The 17/17 result in EVALUATION.md is the
builder's earlier run, reported there, not re-verified here. Re-running needs
the user's explicit go-ahead.

## Pass 1 — Rules compliance

| Rule point | Verdict | Evidence |
| --- | --- | --- |
| Education theme, deeper understanding | Pass | README.md problem section; SUBMISSION.md Inspiration |
| Understand and Diagnose track fit | Pass | Diagnostic engine, misconception tags, prerequisite graph in README Modules |
| Write-up mandatory | Pass | SUBMISSION.md complete: inspiration, what it does, how built, evaluation, challenges, accomplishments, learned, next |
| GitHub suggested | Partial | Repo exists (github.com/Devv66/conceptforge, linked in README and now SUBMISSION); code push still pending user permission |
| Live demo suggested | Fail yet | SUBMISSION Links still says live demo to be added; no deployment verified |
| Video suggested | Fail yet | No video made; 30-second sample-student story is possible from the sample button |
| AI allowed, disclosure | Pass after fix | AI disclosure added to SUBMISSION.md in this MRI; product itself has no language model |
| Existing project allowed | Pass | New build anyway; no rule risk |
| Deadline 29 Dec 10:45 PKT | On track | Product built 24 Dec; remaining items are push, deploy, video, submit |
| No false claims | Fixed | Removed "full offline-capable" and "AI optional explanation" wording that the product does not contain |

## Pass 2 — Winners MRI

- Problem first: pass. Root-gap versus topic error is a real, named problem
  from the author's own field, stated before technology.
- Complete workflow: pass on paper. Diagnose, graph, lessons in dependency
  order, retest with new questions, before/after report.
- Deterministic check over AI: pass. Engine is fixed rules; every report claim
  traces to a tagged option. No model in the product.
- Privacy: pass. No server, no account, local storage only, clear button in
  app.js renderIdle and report stage.
- Real-world testing: weak. Synthetic evaluation only, honestly labelled.
  No real student has used it. This is the biggest zakham.
- Tests as evidence: partial. 17 tests exist and cover validity, determinism,
  ordering, retest selection and comparison; not re-run in this session.
- Actionable UI: pass by inspection. Sample student button gives a judge the
  full flow fast; study path is ordered and named.
- Honest limitations: pass. One question per concept, authored tags not
  teacher-validated, simplified lab model, all stated in README/EVALUATION.
- 30-second demo: ready to film, not filmed. Sample student scores 4/12 per
  the test file, diagnosis and graph follow immediately.
- Product alive after: partial. Static, zero dependencies, subject-pack format
  documented; but no live URL yet, so judges cannot open it today.
- Money potential: weak, improved in this MRI. School pilot and paid subject
  packs now stated as a plan, not revenue.

Zakham list, in order: (1) no live link, (2) no video, (3) no real-student
evidence, (4) code not pushed to the public repo yet, (5) one question per
concept can mislabel, (6) lessons are read-and-mark-done, the check question
is not actually answered in the UI.

## Pass 3 — Code and UI MRI (text inspection only)

- Sample flow by reading app.js: loadSample sets SAMPLE_ANSWERS and goes to
  diagnosis; lessons gate the retest until all marked done; report compares
  attempts and records history. No broken reference spotted in the wiring.
- English: clean professional English in index.html, README and SUBMISSION.
  British spellings (memorising, licence) are consistent.
- Design: Georgia serif, muted paper background, one teal accent, no
  gradients, no emoji in the files inspected. Does not look AI-generated.
- False claims found and fixed in Pass 1. Remaining claim to watch: the
  exposure lab is a simplified relative model and says so in the UI.
- Risks spotted by reading, not running: long concept titles may overflow the
  178px graph nodes; switching subject track wipes in-progress answers;
  lesson check questions are self-marked, so mastery evidence rests on the
  retest alone; history could double-record if a retest is submitted twice
  from a restored state.
- Emoji: none seen in index.html, app.js, styles.css, README, SUBMISSION,
  EVALUATION, engine.js, or the inspected heads of data.js and loops.js.
  A full-repo scan was not run in this session.

## Fixed in this MRI

1. SUBMISSION.md: code link added, AI disclosure section added, AI wording
   corrected, offline claim softened, school-pilot money plan added honestly.
2. README.md: AI wording corrected to match the shipped product.
3. This MRI.md report added.

## Still remaining

1. User permission to run/push the code, then GitHub push and live deploy.
2. Demo video from the sample-student flow.
3. Devpost submission before 29 Dec 2026 10:45 PKT.
4. One real student test if time allows, numbers updated honestly.
