# ConceptForge — ConstructEd 2026 submission write-up

Tagline: Understand. Diagnose. Rebuild.

## Inspiration

I study medical imaging technology. The pattern I kept seeing in my own class,
and in myself, was this: a student fails a question, revises that topic, fails
again. The problem was rarely the topic itself. A scatter question fails because
attenuation was never secure. A projections question fails because anatomical
planes were shaky. A normal quiz score cannot tell you that. It says *wrong*,
never *why*, and revision without a cause is guesswork.

ConceptForge was built to answer the question a score cannot: is this a concept
error, or a missing prerequisite?

## What it does

ConceptForge runs a short diagnostic where every wrong option is tagged with
the misconception it reveals and the prerequisite it points back to. From those
tags it builds:

- a **diagnosis** naming each misconception pattern and how often it appeared,
  with evidence strength: seen once is **weak evidence** (one slip or guess can
  produce it), seen on two or more independent questions is a **confirmed
  pattern**; only confirmed prerequisite evidence pulls a correctly-answered
  concept into the rebuild path or retest;
- a **knowledge graph** of concepts in dependency order, coloured secure, shaky
  or gap, with prerequisite gaps flagged even when that concept was answered
  correctly in isolation;
- a **rebuild path**: micro-lessons ordered so the earliest gap is repaired
  first, each ending in a self-check question;
- a **Socratic tutor** that offers a three-step hint ladder during questions —
  it questions and narrows, and never gives the direct answer;
- an **interactive lab** where the same rules can be manipulated directly: an
  exposure lab (kVp, mAs, distance, field size against brightness, contrast,
  scatter and dose) and a loop trace lab;
- a **mastery retest** using different questions for only the missed or named
  concepts, and a **learning report** comparing before and after per concept
  and per misconception: resolved, persistent, new.

Two subject tracks ship in the box, each measuring every concept twice per
bank. Medical imaging is the worked example from my own field: 12 concepts
from atomic structure to digital image basics, 24 diagnostic and 24 parallel
retest questions. Programming loops is the generality proof (6 concepts,
12 + 12): the identical engine diagnoses
off-by-one errors, accumulator resets and nested-loop counting, because the
method is about misconceptions and prerequisites, not about one syllabus.

## How we built it

Plain HTML, CSS and JavaScript with no build step and no dependencies, so any
school can host it as static files and it runs on a low-end phone. The core is a
deterministic engine (`src/engine.js`) shared between browser and Node: scoring,
misconception counting, prerequisite-gap inference, topological study-path
ordering, retest selection and before/after comparison are fixed rules over
tagged options.

That determinism is a deliberate choice. Judging a student is exactly where a
guessing system does harm, so no language model grades anyone here. The same
answers always produce the same report, and every claim in the report traces
back to a specific option the student chose. The shipped product contains no
language model; AI was used as a coding assistant during development only.

Privacy is architectural: there is no server, no account and no analytics.
Answers live in the browser's local storage and can be cleared in one click.

## Evaluation

- **25 unit tests, all passing**, covering bank validity (no prerequisite
  cycles, no untagged options, at least two diagnostic and two retest
  questions per concept, no repeated prompts, and rejection of a
  one-question-per-concept bank), determinism, study-path ordering,
  weak-vs-confirmed evidence (a singleton tag neither flags a likely
  prerequisite gap nor forces lessons/retest; a repeated tag does), retest
  selection and before/after reporting with evidence strength.
- **Synthetic consistency evaluation**: 800 simulated student profiles with
  injected misconceptions; the injected tag was recovered in every case and
  as a confirmed (2+) pattern in 92.9% of imaging and 100% of loops profiles.
  Noise tags from the simulation's random answers were overwhelmingly weak
  singletons (743 weak vs 46 confirmed on imaging), which is the evidence
  filter working as designed. 9,246 dependency pairs across 1,000 random
  attempts produced zero study-path order violations. This is labelled
  honestly in the repo as a consistency check of the engine against its own
  tagging, not evidence about real students.
- Real classroom validation — diagnostic before and after a teaching unit,
  compared against teacher judgement — is the planned next step, and the
  submission does not claim it has happened.

## Challenges

Writing wrong options that are diagnostically useful was harder than writing
the engine. A distractor has to be the answer a specific misconception produces,
not just a wrong number. The second challenge was restraint: it is tempting to
let a model explain everything, but an explanation that cannot be traced to
evidence teaches the student to trust fluency. The tutor therefore asks
questions instead of delivering answers. AI coding assistance was used to build
the project, as the rules allow; the product itself contains no language model.

## Accomplishments

A complete loop — diagnose, locate the cause, repair in dependency order,
retest with new questions, measure the change — working in two unrelated
subjects with one engine, zero dependencies, static hosting that also runs
from local files, and tests and evaluation that state their own limits.

## What we learned

The unit of learning failure is not the topic, it is the misconception plus the
missing prerequisite beneath it. Once options are tagged that way, diagnosis,
sequencing and measurement all fall out of simple deterministic rules. The
expensive part is authoring good tagged content; the engine is the easy half.

## What's next

- Classroom validation with allied health students and teacher-labelled
  misconceptions, then recalibrating tags against that data.
- A third question per concept for tags that currently can only appear once,
  so every misconception can reach confirmed evidence in a single attempt.
- A teacher view aggregating misconception counts across a class, exported
  without student identities.
- More subject packs using the documented data format, starting with subjects
  where prerequisite chains are long and failure is expensive.
- A school pilot: the static, no-account design means an institute can host it
  on its own site with no student data leaving the browser. If classroom
  validation holds, subject packs and a teacher aggregation view are the paid
  layer; the student diagnostic stays free. This is a plan, not revenue yet.

## Links

- Live demo: https://devv66.github.io/conceptforge/
- Code: https://github.com/Devv66/conceptforge
- Video: https://youtu.be/tqAWxuxjGsY
- Devpost: https://devpost.com/software/conceptforge-6rvqkj

## AI disclosure

AI coding assistance was used during development, as the rules allow. The
shipped product contains no language model: diagnosis, hints, lessons and
scoring are deterministic rules and authored content, so a student's result
never depends on a model call.
