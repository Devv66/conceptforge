# ConceptForge

**Understand. Diagnose. Rebuild.**

ConceptForge is a misconception diagnostic for students. Most quiz tools tell a
student *that* they are wrong. ConceptForge works out *why*: every wrong option
in its question banks is tagged with the misconception it reveals and, where the
error usually comes from an earlier topic, the prerequisite concept that is most
likely missing. The result is a study path in dependency order, targeted
micro-lessons, and a retest with new questions that measures what actually changed.

Built for ConstructEd 2026 (education theme).

Live demo: https://devv66.github.io/conceptforge/

Repository: https://github.com/Devv66/conceptforge

Demo video: https://youtu.be/tqAWxuxjGsY

Devpost: https://devpost.com/software/conceptforge-6rvqkj

## The problem

A medical imaging student who misses a question on scatter may not have a scatter
problem. They may never have secured attenuation, or atomic structure beneath it.
Revising the topic they failed, in the order the syllabus lists it, wastes effort
and leaves the root gap in place. Teachers face the same blindness at class level:
a score distribution does not say which misconception to reteach.

## Modules

1. **Diagnostic Engine** — short tagged quizzes, two questions per concept so
   a misconception can be separated from a guess or a slip. Two subject tracks
   ship in the box: medical imaging (12 concepts, 24 diagnostic + 24 parallel
   retest questions) and programming loops (6 concepts, 12 + 12), proving the
   engine is subject-general. A misconception seen once is reported as **weak
   evidence**; the same tag on two or more independent questions is a
   **confirmed pattern**. Only confirmed prerequisite evidence pulls a
   correctly-answered concept into the study path or retest.
2. **Knowledge Graph** — concepts as a prerequisite dependency graph, rendered as
   a map with secure / shaky / gap status and prerequisite-gap flags.
3. **Socratic Tutor** — three-step hint ladder during questions and guided
   reflection per misconception. Hints question and narrow; they never give the
   direct answer.
4. **Interactive Lab** — deterministic simulations using the same rules the
   diagnostic tests: an exposure lab (kVp, mAs, distance, field size against
   brightness, contrast, scatter, dose) and a loop trace lab (bounds, step,
   accumulator trace).
5. **Mastery Engine** — micro-lessons in dependency order, then a retest built
   only from missed or named concepts, using different questions so memorising
   answers cannot fake mastery.
6. **Learning Report** — before/after per concept and per misconception:
   resolved, persistent, new. Printable.

## Design decisions

- **Deterministic core.** Scoring and diagnosis are fixed rules over tagged
  options. The same answers always produce the same report, and every claim
  traces to a specific option the student chose. The shipped product contains
  no language model at all; AI coding assistance was used to build it.
- **Privacy by architecture.** There is no server and no account. Answers live in
  the browser's local storage and can be cleared in one click. A school can host
  the static files anywhere.
- **Honest limits.** Two questions per concept reduce guess/slip mislabelling
  but cannot eliminate it, which is why singleton tags are labelled weak.
  ConceptForge is a revision guide and a misconception summary, not an exam,
  not a competence certificate, and not clinical advice. The exposure lab uses a
  simplified relative model for learning direction and size of effects.

## Motion design

The console lives inside a real-time 3D knowledge graph. Concept nodes orbit
in projected 3D behind every section with energy pulses travelling the edges;
the graph turns as you scroll, bends toward the cursor, can be dragged to spin
with inertia, and a click fires a repair shockwave. Scroll shifts the scene
palette from secure green through shaky amber to gap coral while giant outline
type and film grain drift behind instrument panels that swing in from
alternating sides, after a short forge-ignition intro. The headline letters react to the cursor, cards tilt in 3D
with glare, actions are magnetic, a physics cursor ring trails behind, and KPI
counters count up from the real values. It is a separate decorative layer
(`motion.css` / `motion.js`) that never touches app state, uses
transform/opacity only, pauses when the tab is hidden, and stands down for
`prefers-reduced-motion`; small screens keep a lighter graph without tilt.

## Run it

No build step and no dependencies.

```bash
npm start          # serves on http://127.0.0.1:8080
# or open index.html directly in a browser
```

## Test and evaluate

```bash
npm test           # 25 tests, node:test, no dependencies
npm run evaluate   # synthetic consistency evaluation, labelled as such
```

See [EVALUATION.md](EVALUATION.md) for what was measured and what it does and
does not prove.

## Project layout

```text
index.html          page shell
styles.css          diagnostic-console dashboard styling (original design, system fonts, no network requests)
motion.css/js       decorative 3D knowledge-graph motion layer (no app state)
app.js              UI: tracks, quiz, diagnosis, lessons, lab, report
src/data.js         medical imaging concepts, misconceptions, question banks
src/loops.js        programming loops track, same shape
src/engine.js       deterministic diagnosis engine (browser + Node)
tests/              engine tests
scripts/evaluate.js synthetic evaluation
SUBMISSION.md       ConstructEd 2026 write-up
DEVPOST-PACK.md     exact Devpost copy, limitations and screenshot paths
screenshots/        real screenshots of the shipped UI (SVG, PNG embedded)
```

## Adding a subject

Write a data file in the shape of `src/loops.js`: concepts with prerequisites
and micro-lessons, a misconception catalogue, and diagnostic + retest banks where
every wrong option carries a misconception tag. `validateData` in the engine
checks the bank for cycles, untagged options and unmeasured concepts.

## Licence

MIT.
