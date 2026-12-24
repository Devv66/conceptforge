# Evaluation

What was measured, how, and what it does not prove. Numbers below are from
actual runs of `npm test` and `npm run evaluate` on 24 Dec 2026.

## Unit tests

`npm test` — **19 tests, 19 pass, 0 fail** (`node:test`, no dependencies).

Coverage includes: both content banks validate clean (no prerequisite cycles,
no untagged wrong options, every concept measured in both diagnostic and
retest); perfect attempt scores 100 with an empty study path; all-wrong attempt
tags every misconception; diagnosis is deterministic across runs; study path
respects prerequisite order; errors pointing at a prerequisite flag it as a
likely gap even when that concept was answered correctly; retest only
re-measures missed or named concepts and uses different questions; before/after
comparison reports resolved and persistent misconceptions; unanswered questions
are never counted as misconceptions; the displayed option order is shuffled
per question so no single letter holds more than 40 percent of correct
answers; the validator catches a deliberately broken bank.

## Synthetic consistency evaluation

`npm run evaluate` injects known misconception profiles into simulated students
(a student holding a misconception picks the tagged option when one exists;
otherwise answers correctly with 90% probability, else at random) and checks
whether the diagnosis recovers the injected profile.

| Track | Profiles tested | Injected misconception recovered | Extra tags reported |
| --- | --- | --- | --- |
| Medical imaging | 560 | 100% | 406 |
| Programming loops | 240 | 100% | 67 |

Study-path ordering was checked over 500 random attempts per track:
5,455 dependency pairs (imaging) and 2,267 (loops), **0 order violations**.

### Reading these numbers honestly

- Recovery is 100% by construction when the student picks the tagged option.
  This is a consistency check of the engine against its own tagging, **not**
  evidence about real students.
- Extra tags come from the 10% random-answer noise in the simulation: a guessed
  wrong answer still carries a tag. In real use this is why the report shows
  counts and evidence per concept, and why one question per concept is a stated
  limit rather than a hidden one.
- Real validation needs a classroom: give the diagnostic before and after a
  teaching unit, and compare misconception movement against teacher judgement.
  That is the planned next step, not a claim made here.

## Content inventory

- Medical imaging: 12 concepts, 14 misconceptions, 12 diagnostic + 12 retest questions.
- Programming loops: 6 concepts, 6 misconceptions, 6 diagnostic + 6 retest questions.
- Every wrong option in both banks carries a misconception tag; most also name
  the prerequisite concept the error points back to.

## Known limits

- One question per concept per attempt. A guess or slip can mislabel a concept.
- Misconception tags are authored judgement, not yet validated against a
  teacher-labelled dataset.
- The exposure lab is a simplified relative model. It teaches direction and
  approximate size of effects; it is not a technique chart.
- No accounts, no class dashboard yet. History is per-browser by design.
