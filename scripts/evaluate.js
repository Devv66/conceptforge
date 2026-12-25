"use strict";
/*
 * Synthetic evaluation, labelled as such.
 * We inject known misconception profiles into simulated students and
 * check whether the diagnosis recovers them. This measures the engine
 * against its own tagging, which is a consistency check, not evidence
 * about real students. Real classroom validation is future work and
 * is stated that way in the submission.
 */
const imaging = require("../src/data.js");
const loops = require("../src/loops.js");
const engine = require("../src/engine.js");

function seededRandom(seed) {
  let value = seed;
  return function next() {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value / 2147483648;
  };
}

function simulate(data, profile, random) {
  // profile: set of misconception ids the simulated student holds.
  const answers = {};
  for (const question of data.DIAGNOSTIC) {
    const held = question.options.findIndex(
      (o) => !o.correct && profile.has(o.misconception));
    if (held >= 0) {
      answers[question.id] = held;
    } else if (random() < 0.9) {
      answers[question.id] = question.options.findIndex((o) => o.correct);
    } else {
      answers[question.id] = Math.floor(random() * question.options.length);
    }
  }
  return answers;
}

function evaluateTrack(name, data, trialsPerProfile) {
  const misconceptionIds = Object.keys(data.MISCONCEPTIONS);
  let recovered = 0;
  let recoveredConfirmed = 0;
  let injected = 0;
  let falsePositives = 0;
  let falsePositivesConfirmed = 0;
  let falsePositivesWeak = 0;
  let reported = 0;
  const random = seededRandom(20261224);
  for (const id of misconceptionIds) {
    for (let trial = 0; trial < trialsPerProfile; trial += 1) {
      const profile = new Set([id]);
      const answers = simulate(data, profile, random);
      const diagnosis = engine.diagnose(data, data.DIAGNOSTIC, answers);
      const found = new Set(diagnosis.misconceptions.map((m) => m.id));
      // Only count profiles the bank can actually express in the diagnostic.
      const expressible = data.DIAGNOSTIC.some((question) =>
        question.options.some((o) => !o.correct && o.misconception === id));
      if (!expressible) continue;
      injected += 1;
      if (found.has(id)) recovered += 1;
      const injectedTag = diagnosis.misconceptions.find((m) => m.id === id);
      if (injectedTag && injectedTag.evidence === "confirmed") recoveredConfirmed += 1;
      reported += found.size;
      for (const m of diagnosis.misconceptions) {
        if (profile.has(m.id)) continue;
        falsePositives += 1;
        if (m.evidence === "confirmed") falsePositivesConfirmed += 1;
        else falsePositivesWeak += 1;
      }
    }
  }
  return {
    track: name,
    profiles: injected,
    recoveryRate: injected ? +(recovered / injected).toFixed(3) : null,
    confirmedRecoveryRate: injected ? +(recoveredConfirmed / injected).toFixed(3) : null,
    falsePositiveTags: falsePositives,
    falsePositiveConfirmedTags: falsePositivesConfirmed,
    falsePositiveWeakTags: falsePositivesWeak,
    reportedTags: reported
  };
}

function studyPathOrderCheck(data) {
  const random = seededRandom(42);
  let checked = 0;
  let violations = 0;
  for (let trial = 0; trial < 500; trial += 1) {
    const answers = {};
    for (const question of data.DIAGNOSTIC) {
      answers[question.id] = Math.floor(random() * question.options.length);
    }
    const diagnosis = engine.diagnose(data, data.DIAGNOSTIC, answers);
    const position = new Map(diagnosis.studyPath.map((id, i) => [id, i]));
    for (const concept of data.CONCEPTS) {
      if (!position.has(concept.id)) continue;
      for (const prereq of concept.prereqs) {
        if (position.has(prereq)) {
          checked += 1;
          if (position.get(prereq) > position.get(concept.id)) violations += 1;
        }
      }
    }
  }
  return { dependencyPairsChecked: checked, orderViolations: violations };
}

const results = {
  generatedAt: new Date().toISOString(),
  note: "Synthetic consistency evaluation. Not real-student evidence.",
  imaging: evaluateTrack("medical imaging", imaging, 40),
  loops: evaluateTrack("programming loops", loops, 40),
  studyPathImaging: studyPathOrderCheck(imaging),
  studyPathLoops: studyPathOrderCheck(loops),
  content: {
    imagingConcepts: imaging.CONCEPTS.length,
    imagingDiagnosticQuestions: imaging.DIAGNOSTIC.length,
    imagingRetestQuestions: imaging.RETEST.length,
    imagingMisconceptions: Object.keys(imaging.MISCONCEPTIONS).length,
    loopsConcepts: loops.CONCEPTS.length,
    loopsDiagnosticQuestions: loops.DIAGNOSTIC.length,
    loopsRetestQuestions: loops.RETEST.length,
    loopsMisconceptions: Object.keys(loops.MISCONCEPTIONS).length
  }
};

console.log(JSON.stringify(results, null, 2));
