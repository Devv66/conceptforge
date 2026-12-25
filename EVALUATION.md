# Evaluation

What was measured, how, and what it does not prove. Numbers below are from
actual runs of `npm test` and `npm run evaluate` on 25 Dec 2026.

## Unit tests

`npm test` — **25 tests, 25 pass, 0 fail** (`node:test`, no dependencies).

Coverage includes: both content banks validate clean (no prerequisite cycles,
no untagged wrong options, at least two diagnostic and two retest questions
per concept, no repeated prompt within or across banks); the validator rejects
a one-question-per-concept bank; perfect attempt scores 100 with an empty study
path; all-wrong attempt tags every misconception; diagnosis is deterministic
across runs; study path respects prerequisite order; a singleton misconception
tag is weak evidence and a single prerequisite pointer neither flags a likely
gap nor pulls a secure concept into the study path or retest, while the same
tag twice is a confirmed pattern and repeated prerequisite evidence does flag
and retest it; retest only re-measures missed or confirmed-named concepts and
uses different questions; before/after comparison reports resolved and
persistent misconceptions with evidence strength; unanswered questions are
never counted as misconceptions; the displayed option order is shuffled per
question so no single letter holds more than 40 percent of correct answers;
the validator catches a deliberately broken bank.

## Synthetic consistency evaluation

`npm run evaluate` injects known misconception profiles into simulated students
(a student holding a misconception picks the tagged option when one exists;
otherwise answers correctly with 90% probability, else at random) and checks
whether the diagnosis recovers the injected profile.

| Track | Profiles tested | Injected tag recovered | Recovered as confirmed (2+) | Extra tags: weak / confirmed |
| --- | --- | --- | --- | --- |
| Medical imaging | 560 | 100% | 92.9% | 743 weak / 46 confirmed |
| Programming loops | 240 | 100% | 100% | 140 weak / 8 confirmed |

Study-path ordering was checked over 500 random attempts per track:
6,483 dependency pairs (imaging) and 2,763 (loops), **0 order violations**.

### Reading these numbers honestly

- Recovery is 100% by construction when the student picks the tagged option.
  This is a consistency check of the engine against its own tagging, **not**
  evidence about real students.
- Extra tags come from the 10% random-answer noise in the simulation: a guessed
  wrong answer still carries a tag. The evidence split is the mitigation, and
  the simulation shows it working as designed: noise tags are overwhelmingly
  weak singletons (743 of 789 imaging, 140 of 148 loops), while confirmed
  false patterns are rare (46 and 8). That is why the report labels singleton
  tags weak and only confirmed evidence drives prerequisite lessons/retests.
- Confirmed recovery is below 100% on imaging (92.9%) because some injected
  tags are only expressible once in a given attempt; those are honestly
  reported as weak rather than inflated to confirmed.
- Real validation needs a classroom: give the diagnostic before and after a
  teaching unit, and compare misconception movement against teacher judgement.
  That is the planned next step, not a claim made here.

## Content inventory

- Medical imaging: 12 concepts, 14 misconceptions, 24 diagnostic + 24 retest questions (two per concept per bank).
- Programming loops: 6 concepts, 6 misconceptions, 12 diagnostic + 12 retest questions (two per concept per bank).
- Every wrong option in both banks carries a misconception tag; most also name
  the prerequisite concept the error points back to.

## Known limits

- Two questions per concept per attempt. That reduces, but does not eliminate, guess/slip mislabelling; singleton tags are therefore reported as weak evidence, not findings.
- Misconception tags are authored judgement, not yet validated against a
  teacher-labelled dataset.
- The exposure lab is a simplified relative model. It teaches direction and
  approximate size of effects; it is not a technique chart.
- No accounts, no class dashboard yet. History is per-browser by design.
