# ConceptForge — Devpost pack (exact copy)

Everything needed to update the Devpost page by hand. Browser editing is
deliberately not automated here; paste from this file.

- Devpost: https://devpost.com/software/conceptforge-6rvqkj
- Live demo: https://devv66.github.io/conceptforge/
- Sample diagnosis deep link: https://devv66.github.io/conceptforge/?sample=diagnosis
- Code: https://github.com/Devv66/conceptforge
- Video: https://youtu.be/tqAWxuxjGsY
- Edit deadline: 29 Dec 2026

## Project name

ConceptForge

## Tagline

Understand. Diagnose. Rebuild.

## Description (paste exactly)

ConceptForge is a misconception diagnostic for students. Most quiz tools tell
a student that they are wrong. ConceptForge works out why: every wrong option
is tagged with the misconception it reveals and, where the error usually comes
from an earlier topic, the prerequisite concept that is most likely missing.
Every concept is measured by two diagnostic questions and two parallel retest
questions, so a misconception can be separated from a guess or a slip: a tag
seen once is reported as weak evidence, and the same tag on two or more
independent questions is a confirmed pattern. Only confirmed prerequisite
evidence pulls a correctly-answered concept into the rebuild path or retest.

From the tagged answers ConceptForge builds a diagnosis naming each
misconception pattern with its evidence strength, a knowledge graph of
concepts in prerequisite order (secure / shaky / gap, with confirmed and
possible prerequisite gaps distinguished), a rebuild path of micro-lessons in
dependency order, a Socratic tutor whose three-step hint ladder questions and
narrows but never gives the direct answer, an interactive lab where the same
rules can be manipulated directly (an exposure lab and a loop trace lab), a
mastery retest using different questions for only the missed or
confirmed-named concepts, and a learning report comparing before and after per
concept and per misconception: resolved, persistent, new, with evidence
strength on both sides.

Two subject tracks ship in the box. Medical imaging is the worked example
from my own field: 12 concepts from atomic structure to digital image basics,
24 diagnostic and 24 parallel retest questions. Programming loops is the
generality proof (6 concepts, 12 + 12): the identical engine diagnoses
off-by-one errors, accumulator resets and nested-loop counting, because the
method is about misconceptions and prerequisites, not about one syllabus.

The core is a deterministic engine shared between browser and Node. No
language model grades anyone: the same answers always produce the same
report, and every claim traces back to a specific option the student chose.
AI coding assistance was used during development only; the shipped product
contains no language model. Privacy is architectural: no server, no account,
no analytics; answers live in the browser's local storage and can be cleared
in one click, so a school can host the static files anywhere.

Evidence, stated honestly: 25 unit tests, all passing, covering bank validity
(at least two diagnostic and two retest questions per concept, no repeated
prompts, rejection of a one-question-per-concept bank), determinism,
study-path ordering, weak-vs-confirmed evidence rules, retest selection and
before/after reporting. A synthetic consistency evaluation over 800 simulated
student profiles recovered the injected misconception tag in every case, and
as a confirmed pattern in 92.9% of imaging and 100% of loops profiles; noise
tags were overwhelmingly weak singletons (743 weak vs 46 confirmed on
imaging), which is the evidence filter working as designed. 9,246 dependency
pairs across 1,000 random attempts produced zero study-path order violations.
This is a consistency check of the engine against its own tagging, not
evidence about real students; classroom validation is the planned next step
and is not claimed as done.

## Limitations (paste exactly)

- Two questions per concept reduce guess/slip mislabelling but cannot
  eliminate it. That is why a misconception seen once is labelled weak
  evidence, not a finding, and why ConceptForge is a revision guide and
  misconception summary — not an exam, not a competence certificate, and not
  clinical advice.
- Misconception tags are authored judgement, not yet validated against a
  teacher-labelled dataset. Real classroom validation (diagnostic before and
  after a teaching unit, compared against teacher judgement) has not happened
  yet and is not claimed.
- Some misconceptions can only be expressed once in a single attempt, so they
  can only reach weak evidence until a third question per concept is authored.
- The exposure lab uses a simplified relative model. It teaches direction and
  approximate size of effects; it is not a technique chart.
- No accounts and no class dashboard yet. History is per-browser by design,
  which protects privacy but means a teacher cannot yet aggregate a class.

## Built with

HTML, CSS, JavaScript (no framework, no build step, no dependencies),
deterministic rule engine shared between browser and Node, node:test.

## Try it out links

- https://devv66.github.io/conceptforge/
- https://devv66.github.io/conceptforge/?sample=diagnosis
- https://github.com/Devv66/conceptforge
- https://youtu.be/tqAWxuxjGsY

## Screenshots (in this repo, upload in this order)

Real screenshots of the shipped UI, captured locally from the built site.
Each `.svg` embeds the captured image, is committed to the repo and renders
directly on GitHub. The matching `.png` beside it locally is the same
capture for Devpost upload; PNG binaries are git-ignored because the push
route used here is text-only, so upload the local PNG (or the SVG) by hand.

1. `screenshots/conceptforge-overview.svg` (PNG: `screenshots/conceptforge-overview.png`) — caption: ConceptForge overview: diagnostic console and knowledge graph.
2. `screenshots/conceptforge-diagnosis-evidence.svg` (PNG: `screenshots/conceptforge-diagnosis-evidence.png`) — caption: Sample-student diagnosis: confirmed misconception patterns (2+ questions) separated from weak singletons, with the rebuild path in dependency order.
3. `screenshots/conceptforge-mobile.svg` (PNG: `screenshots/conceptforge-mobile.png`) — caption: ConceptForge on a phone-sized viewport; static files, no account, works on low-end devices.

## AI disclosure

AI coding assistance was used during development, as the rules allow. The
shipped product contains no language model: diagnosis, hints, lessons and
scoring are deterministic rules and authored content, so a student's result
never depends on a model call.
