"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const imaging = require("../src/data.js");
const loops = require("../src/loops.js");
const engine = require("../src/engine.js");

function correctAnswers(questions) {
  const answers = {};
  for (const question of questions) {
    answers[question.id] = question.options.findIndex((o) => o.correct);
  }
  return answers;
}
function wrongAnswers(questions) {
  const answers = {};
  for (const question of questions) {
    answers[question.id] = question.options.findIndex((o) => !o.correct);
  }
  return answers;
}

test("imaging content bank is internally valid", () => {
  assert.deepEqual(engine.validateData(imaging), []);
});

test("loops content bank is internally valid", () => {
  assert.deepEqual(engine.validateData(loops), []);
});

test("every concept has at least two diagnostic and two retest questions, both tracks", () => {
  for (const data of [imaging, loops]) {
    for (const concept of data.CONCEPTS) {
      assert.ok(data.DIAGNOSTIC.filter((q) => q.concept === concept.id).length >= 2, concept.id + " diagnostic");
      assert.ok(data.RETEST.filter((q) => q.concept === concept.id).length >= 2, concept.id + " retest");
    }
  }
  assert.equal(imaging.DIAGNOSTIC.length, 24);
  assert.equal(imaging.RETEST.length, 24);
  assert.equal(loops.DIAGNOSTIC.length, 12);
  assert.equal(loops.RETEST.length, 12);
});

test("no prompt repeats within or across banks, both tracks", () => {
  for (const data of [imaging, loops]) {
    const prompts = data.DIAGNOSTIC.concat(data.RETEST).map((q) => q.prompt);
    assert.equal(new Set(prompts).size, prompts.length);
  }
});

test("validateData rejects a bank with only one question per concept", () => {
  const thin = JSON.parse(JSON.stringify(imaging));
  const seen = new Set();
  thin.DIAGNOSTIC = thin.DIAGNOSTIC.filter((q) => {
    if (seen.has(q.concept)) return false;
    seen.add(q.concept);
    return true;
  });
  const problems = engine.validateData(thin);
  assert.ok(problems.some((problem) => problem.includes("at least 2 required")));
});

test("perfect attempt scores 100 and needs no study path", () => {
  const answers = correctAnswers(imaging.DIAGNOSTIC);
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, answers);
  assert.equal(diagnosis.scored.percent, 100);
  assert.equal(diagnosis.misconceptions.length, 0);
  assert.deepEqual(diagnosis.studyPath, []);
});

test("all-wrong attempt scores 0 and tags every misconception", () => {
  const answers = wrongAnswers(imaging.DIAGNOSTIC);
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, answers);
  assert.equal(diagnosis.scored.correct, 0);
  const tagged = diagnosis.misconceptions.reduce((sum, m) => sum + m.count, 0);
  assert.equal(tagged, imaging.DIAGNOSTIC.length);
});

test("diagnosis is deterministic", () => {
  const a = engine.diagnose(imaging, imaging.DIAGNOSTIC, imaging.SAMPLE_ANSWERS);
  const b = engine.diagnose(imaging, imaging.DIAGNOSTIC, imaging.SAMPLE_ANSWERS);
  assert.deepEqual(a, b);
});

test("sample student: known score and misconceptions", () => {
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, imaging.SAMPLE_ANSWERS);
  assert.equal(diagnosis.scored.correct, 12);
  assert.equal(diagnosis.scored.total, 24);
  const ids = diagnosis.misconceptions.map((m) => m.id);
  assert.ok(ids.includes("quantity-quality-swap"));
  assert.ok(ids.includes("linear-distance"));
  assert.ok(ids.includes("plane-swap"));
});

test("study path respects prerequisite order", () => {
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, imaging.SAMPLE_ANSWERS);
  const position = new Map(diagnosis.studyPath.map((id, i) => [id, i]));
  for (const concept of imaging.CONCEPTS) {
    if (!position.has(concept.id)) continue;
    for (const prereq of concept.prereqs) {
      if (position.has(prereq)) {
        assert.ok(position.get(prereq) < position.get(concept.id),
          prereq + " must come before " + concept.id);
      }
    }
  }
});

test("a singleton tag is weak evidence, not a confirmed pattern", () => {
  const answers = correctAnswers(imaging.DIAGNOSTIC);
  const q = imaging.DIAGNOSTIC.find((item) => item.id === "d01");
  answers.d01 = q.options.findIndex((o) => o.misconception === "quantity-quality-swap");
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, answers);
  assert.equal(diagnosis.misconceptions.length, 1);
  assert.equal(diagnosis.misconceptions[0].count, 1);
  assert.equal(diagnosis.misconceptions[0].evidence, "weak");
  assert.equal(diagnosis.confirmedMisconceptions.length, 0);
  assert.equal(diagnosis.weakMisconceptions.length, 1);
  // One pointer at a secure prerequisite is possible, never likely, and
  // does not pull that concept into the study path or the retest.
  const radiation = diagnosis.byConcept["radiation-basics"];
  assert.equal(radiation.status, "secure");
  assert.equal(radiation.gapEvidenceStrength, "weak");
  assert.equal(radiation.possiblePrereqGap, true);
  assert.equal(radiation.likelyPrereqGap, false);
  assert.ok(!diagnosis.studyPath.includes("radiation-basics"));
  const retestConcepts = new Set(engine.retestQuestions(imaging, diagnosis).map((item) => item.concept));
  assert.ok(!retestConcepts.has("radiation-basics"));
  assert.ok(retestConcepts.has("exposure-factors"));
});

test("a repeated tag is confirmed and repeated prerequisite evidence flags a likely gap", () => {
  const answers = correctAnswers(imaging.DIAGNOSTIC);
  for (const id of ["d01", "d16"]) {
    const q = imaging.DIAGNOSTIC.find((item) => item.id === id);
    answers[id] = q.options.findIndex((o) => o.misconception === "quantity-quality-swap");
  }
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, answers);
  const tag = diagnosis.misconceptions.find((m) => m.id === "quantity-quality-swap");
  assert.equal(tag.count, 2);
  assert.equal(tag.evidence, "confirmed");
  assert.deepEqual(tag.concepts, ["exposure-factors"]);
  const radiation = diagnosis.byConcept["radiation-basics"];
  assert.equal(radiation.status, "secure");
  assert.equal(radiation.gapEvidence, 2);
  assert.equal(radiation.gapEvidenceStrength, "confirmed");
  assert.equal(radiation.likelyPrereqGap, true);
  assert.ok(diagnosis.studyPath.includes("radiation-basics"));
  const retestConcepts = new Set(engine.retestQuestions(imaging, diagnosis).map((item) => item.concept));
  assert.ok(retestConcepts.has("radiation-basics"));
});

test("sample student separates confirmed patterns from weak signals", () => {
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, imaging.SAMPLE_ANSWERS);
  assert.ok(diagnosis.confirmedMisconceptions.length >= 3);
  assert.ok(diagnosis.weakMisconceptions.length >= 1);
  assert.ok(diagnosis.confirmedMisconceptions.every((m) => m.count >= 2));
  assert.ok(diagnosis.weakMisconceptions.every((m) => m.count === 1));
  const loopsDiagnosis = engine.diagnose(loops, loops.DIAGNOSTIC, loops.SAMPLE_ANSWERS);
  assert.ok(loopsDiagnosis.confirmedMisconceptions.some((m) => m.id === "off-by-one"));
});

test("retest only re-measures missed or named concepts", () => {
  const answers = correctAnswers(imaging.DIAGNOSTIC);
  const q = imaging.DIAGNOSTIC.find((item) => item.id === "d07");
  answers.d07 = q.options.findIndex((o) => !o.correct);
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, answers);
  const retest = engine.retestQuestions(imaging, diagnosis);
  assert.deepEqual(retest.map((item) => item.concept), ["anatomy-planes", "anatomy-planes"]);
});

test("retest questions differ from diagnostic questions", () => {
  const diagnosticPrompts = new Set(imaging.DIAGNOSTIC.map((q) => q.prompt));
  for (const question of imaging.RETEST) {
    assert.ok(!diagnosticPrompts.has(question.prompt), question.id);
  }
});

test("compareAttempts reports resolved concepts and misconceptions", () => {
  const before = imaging.SAMPLE_ANSWERS;
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, before);
  const retest = engine.retestQuestions(imaging, diagnosis);
  const after = correctAnswers(retest);
  const comparison = engine.compareAttempts(imaging, imaging.DIAGNOSTIC, before, retest, after);
  assert.equal(comparison.after.percent, 100);
  assert.ok(comparison.concepts.some((c) => c.change === "resolved"));
  assert.equal(comparison.misconceptionsPersistent.length, 0);
  assert.ok(comparison.misconceptionsResolved.length > 0);
});

test("compareAttempts reports persistent misconceptions honestly", () => {
  const before = imaging.SAMPLE_ANSWERS;
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, before);
  const retest = engine.retestQuestions(imaging, diagnosis);
  const after = wrongAnswers(retest);
  const comparison = engine.compareAttempts(imaging, imaging.DIAGNOSTIC, before, retest, after);
  assert.ok(comparison.concepts.some((c) => c.change === "still-open"));
});

test("unanswered questions are not counted as misconceptions", () => {
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, {});
  assert.equal(diagnosis.scored.answered, 0);
  assert.equal(diagnosis.misconceptions.length, 0);
  assert.ok(Object.values(diagnosis.byConcept).every((c) => c.status === "not-measured"));
});

test("loops track: sample student diagnosis", () => {
  const diagnosis = engine.diagnose(loops, loops.DIAGNOSTIC, loops.SAMPLE_ANSWERS);
  assert.equal(diagnosis.scored.correct, 5);
  assert.equal(diagnosis.scored.total, 12);
  const ids = diagnosis.misconceptions.map((m) => m.id);
  assert.ok(ids.includes("assignment-as-equality"));
  assert.ok(ids.includes("accumulator-reset"));
  assert.ok(diagnosis.studyPath.indexOf("variables") < diagnosis.studyPath.indexOf("accumulator"));
});

test("ancestorsOf walks the full chain", () => {
  const ancestors = engine.ancestorsOf(imaging.CONCEPTS, "projections");
  assert.ok(ancestors.has("anatomy-planes"));
  assert.ok(ancestors.has("image-geometry"));
  assert.ok(ancestors.has("inverse-square"));
  assert.ok(ancestors.has("radiation-basics"));
  assert.ok(ancestors.has("atomic-structure"));
});

test("display order shuffles options without a guessable correct slot", () => {
  for (const data of [imaging, loops]) {
    const positions = [0, 0, 0, 0];
    for (const question of data.DIAGNOSTIC.concat(data.RETEST)) {
      const order = engine.displayOrder(question);
      assert.deepEqual(order.slice().sort(), [0, 1, 2, 3], question.id);
      assert.deepEqual(engine.displayOrder(question), order, "stable for " + question.id);
      const correctIndex = question.options.findIndex((o) => o.correct);
      positions[order.indexOf(correctIndex)] += 1;
    }
    const total = positions.reduce((a, b) => a + b, 0);
    // No single letter may hold more than 40 percent of correct answers,
    // or guessing that letter would fake a pass.
    assert.ok(Math.max.apply(null, positions) <= total * 0.4,
      "correct answers cluster in one slot: " + positions.join("/"));
  }
});

test("browser scripts load together without name collisions", () => {
  // Classic scripts share one global scope in a browser, so a repeated
  // top-level const in two files breaks the second file entirely.
  const fs = require("node:fs");
  const vm = require("node:vm");
  const path = require("node:path");
  const sandbox = { console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const file of ["src/data.js", "src/engine.js", "src/loops.js"]) {
    const code = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    vm.runInContext(code, sandbox, { filename: file });
  }
  assert.ok(sandbox.window.ConceptForgeData);
  assert.ok(sandbox.window.ConceptForgeEngine);
  assert.ok(sandbox.window.ConceptForgeLoops);
});

test("validateData catches a broken bank", () => {
  const broken = JSON.parse(JSON.stringify(imaging));
  broken.DIAGNOSTIC[0].options[0].correct = false;
  broken.DIAGNOSTIC[0].options[0].misconception = "does-not-exist";
  const problems = engine.validateData(broken);
  assert.ok(problems.length >= 2);
});

test("compareAttempts carries evidence strength before and after", () => {
  const diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, imaging.SAMPLE_ANSWERS);
  const retest = engine.retestQuestions(imaging, diagnosis);
  const comparison = engine.compareAttempts(
    imaging, imaging.DIAGNOSTIC, imaging.SAMPLE_ANSWERS, retest, correctAnswers(retest));
  assert.equal(comparison.misconceptionEvidence.before["quantity-quality-swap"], "confirmed");
  assert.equal(comparison.misconceptionEvidence.before["pixel-grey-swap"], "weak");
  assert.deepEqual(comparison.misconceptionEvidence.after, {});
});

test("one correct and one wrong on a concept reads shaky, two wrong reads gap", () => {
  const answers = correctAnswers(imaging.DIAGNOSTIC);
  const d07 = imaging.DIAGNOSTIC.find((item) => item.id === "d07");
  answers.d07 = d07.options.findIndex((o) => !o.correct);
  let diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, answers);
  assert.equal(diagnosis.byConcept["anatomy-planes"].status, "shaky");
  assert.equal(diagnosis.byConcept["anatomy-planes"].evidence, "two-or-more-questions");
  const d22 = imaging.DIAGNOSTIC.find((item) => item.id === "d22");
  answers.d22 = d22.options.findIndex((o) => !o.correct);
  diagnosis = engine.diagnose(imaging, imaging.DIAGNOSTIC, answers);
  assert.equal(diagnosis.byConcept["anatomy-planes"].status, "gap");
  const planeSwap = diagnosis.misconceptions.find((m) => m.id === "plane-swap");
  assert.equal(planeSwap.evidence, "confirmed");
});
