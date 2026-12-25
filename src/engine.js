"use strict";
/*
 * ConceptForge diagnostic engine.
 * Deterministic rules only. The same answers always produce the same
 * diagnosis, and every claim in the report can be traced to a tagged
 * option in the question bank.
 */

function conceptMap(concepts) {
  const map = new Map();
  for (const c of concepts) map.set(c.id, c);
  return map;
}

function validateData(data) {
  const problems = [];
  const concepts = conceptMap(data.CONCEPTS);
  if (concepts.size !== data.CONCEPTS.length) problems.push("duplicate concept id");
  for (const c of data.CONCEPTS) {
    for (const p of c.prereqs) {
      if (!concepts.has(p)) problems.push(c.id + " has unknown prerequisite " + p);
      if (p === c.id) problems.push(c.id + " is its own prerequisite");
    }
    if (!c.lesson || !c.lesson.summary || !Array.isArray(c.lesson.points) || c.lesson.points.length === 0) {
      problems.push(c.id + " is missing a micro-lesson");
    }
  }
  // Cycle check by depth-first search.
  const state = new Map();
  function visit(id, trail) {
    if (state.get(id) === "done") return;
    if (state.get(id) === "open") {
      problems.push("prerequisite cycle: " + trail.concat(id).join(" -> "));
      return;
    }
    state.set(id, "open");
    for (const p of concepts.get(id).prereqs) visit(p, trail.concat(id));
    state.set(id, "done");
  }
  for (const c of data.CONCEPTS) visit(c.id, []);

  const seenQuestions = new Set();
  for (const bankName of ["DIAGNOSTIC", "RETEST"]) {
    for (const question of data[bankName]) {
      if (seenQuestions.has(question.id)) problems.push("duplicate question id " + question.id);
      seenQuestions.add(question.id);
      if (!concepts.has(question.concept)) {
        problems.push(question.id + " tests unknown concept " + question.concept);
      }
      const correct = question.options.filter((o) => o.correct);
      if (correct.length !== 1) {
        problems.push(question.id + " must have exactly one correct option, has " + correct.length);
      }
      for (const option of question.options) {
        if (option.correct) continue;
        if (!option.misconception || !data.MISCONCEPTIONS[option.misconception]) {
          problems.push(question.id + " has an untagged or unknown misconception");
        }
        if (option.gap && !concepts.has(option.gap)) {
          problems.push(question.id + " points at unknown gap concept " + option.gap);
        }
      }
    }
  }
  // Every concept must be measured at least twice in both banks. One
  // question cannot separate a misconception from a guess or a slip, so
  // a bank with a single question per concept is invalid by design.
  for (const c of data.CONCEPTS) {
    for (const bankName of ["DIAGNOSTIC", "RETEST"]) {
      const count = data[bankName].filter((question) => question.concept === c.id).length;
      if (count < 2) {
        problems.push(c.id + " is measured only " + count + " time(s) in " + bankName + "; at least 2 required");
      }
    }
  }
  // No prompt may repeat across banks: a retest that re-asks the same
  // wording measures memory of the question, not repair of the idea.
  const prompts = new Map();
  for (const bankName of ["DIAGNOSTIC", "RETEST"]) {
    for (const question of data[bankName]) {
      if (prompts.has(question.prompt)) {
        problems.push(question.id + " repeats the prompt of " + prompts.get(question.prompt));
      }
      prompts.set(question.prompt, question.id);
    }
  }
  return problems;
}

function ancestorsOf(concepts, id) {
  const map = conceptMap(concepts);
  const found = new Set();
  const stack = (map.get(id) ? map.get(id).prereqs : []).slice();
  while (stack.length) {
    const current = stack.pop();
    if (found.has(current)) continue;
    found.add(current);
    const node = map.get(current);
    if (node) stack.push.apply(stack, node.prereqs);
  }
  return found;
}

function topoOrder(concepts, ids) {
  const map = conceptMap(concepts);
  const wanted = new Set(ids);
  const order = [];
  const done = new Set();
  function visit(id) {
    if (done.has(id) || !wanted.has(id)) return;
    done.add(id);
    const node = map.get(id);
    if (node) for (const p of node.prereqs) visit(p);
    order.push(id);
  }
  // Stable input order keeps the recommended path deterministic.
  for (const c of concepts) if (wanted.has(c.id)) visit(c.id);
  return order;
}

function scoreAttempt(questions, answers) {
  let correct = 0;
  let answered = 0;
  const perQuestion = questions.map((question) => {
    const chosenIndex = answers ? answers[question.id] : undefined;
    const chosen = typeof chosenIndex === "number" ? question.options[chosenIndex] : undefined;
    if (chosen) answered += 1;
    const isCorrect = Boolean(chosen && chosen.correct);
    if (isCorrect) correct += 1;
    return {
      questionId: question.id,
      concept: question.concept,
      chosenIndex: chosen ? chosenIndex : null,
      correct: isCorrect,
      misconception: chosen && !chosen.correct ? chosen.misconception : null,
      gap: chosen && !chosen.correct ? chosen.gap : null
    };
  });
  return {
    total: questions.length,
    answered,
    correct,
    percent: questions.length ? Math.round((correct / questions.length) * 100) : 0,
    perQuestion
  };
}

function diagnose(data, questions, answers) {
  const scored = scoreAttempt(questions, answers);
  const byConcept = {};
  for (const c of data.CONCEPTS) {
    byConcept[c.id] = {
      id: c.id, title: c.title, asked: 0, correct: 0,
      status: "not-measured", misconceptions: [], gapEvidence: 0
    };
  }
  const misconceptionCounts = {};
  for (const row of scored.perQuestion) {
    const entry = byConcept[row.concept];
    if (row.chosenIndex !== null) entry.asked += 1;
    if (row.correct) entry.correct += 1;
    if (row.misconception) {
      misconceptionCounts[row.misconception] = (misconceptionCounts[row.misconception] || 0) + 1;
      if (!entry.misconceptions.includes(row.misconception)) entry.misconceptions.push(row.misconception);
    }
    if (row.gap && byConcept[row.gap]) byConcept[row.gap].gapEvidence += 1;
  }
  for (const c of data.CONCEPTS) {
    const entry = byConcept[c.id];
    if (entry.asked === 0) entry.status = "not-measured";
    else if (entry.correct === entry.asked) entry.status = "secure";
    else if (entry.correct > 0) entry.status = "shaky";
    else entry.status = "gap";
    // A concept answered correctly can still be flagged as a likely
    // prerequisite gap when errors elsewhere point back at it -- but only
    // on repeated evidence. A single pointer is weak evidence (it may be
    // a slip), so it is reported as possible, never as likely, and it
    // does not by itself pull the concept into the study path or retest.
    entry.gapEvidenceStrength = entry.gapEvidence >= 2 ? "confirmed"
      : entry.gapEvidence === 1 ? "weak" : "none";
    entry.likelyPrereqGap = entry.gapEvidence >= 2 && entry.status !== "gap";
    entry.possiblePrereqGap = entry.gapEvidence === 1 && entry.status !== "gap";
    entry.evidence = entry.asked >= 2 ? "two-or-more-questions"
      : entry.asked === 1 ? "single-question" : "not-measured";
  }

  // Evidence strength is the point of asking twice. A tag seen once is
  // weak evidence: one slip or guess can produce it. The same tag on two
  // or more independent questions is a confirmed pattern.
  const misconceptions = Object.keys(misconceptionCounts)
    .map((id) => ({
      id,
      title: data.MISCONCEPTIONS[id].title,
      explanation: data.MISCONCEPTIONS[id].explanation,
      count: misconceptionCounts[id],
      evidence: misconceptionCounts[id] >= 2 ? "confirmed" : "weak",
      concepts: Array.from(new Set(scored.perQuestion
        .filter((row) => row.misconception === id).map((row) => row.concept)))
    }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  const confirmedMisconceptions = misconceptions.filter((m) => m.evidence === "confirmed");
  const weakMisconceptions = misconceptions.filter((m) => m.evidence === "weak");

  // Recommended study path: failed concepts, the prerequisites the
  // errors point at, and the ancestors of both, in dependency order.
  const studySet = new Set();
  for (const c of data.CONCEPTS) {
    const entry = byConcept[c.id];
    if (entry.status === "gap" || entry.status === "shaky") {
      studySet.add(c.id);
      for (const a of ancestorsOf(data.CONCEPTS, c.id)) {
        if (byConcept[a].status !== "secure") studySet.add(a);
      }
    }
    if (entry.gapEvidence >= 2) {
      studySet.add(c.id);
      for (const a of ancestorsOf(data.CONCEPTS, c.id)) {
        if (byConcept[a].status !== "secure") studySet.add(a);
      }
    }
  }
  const studyPath = topoOrder(data.CONCEPTS, Array.from(studySet));

  return { scored, byConcept, misconceptions, confirmedMisconceptions, weakMisconceptions, studyPath };
}

function retestQuestions(data, diagnosis) {
  const missed = new Set(
    diagnosis.scored.perQuestion.filter((r) => !r.correct).map((r) => r.concept)
  );
  // Retest the missed concepts plus any prerequisite the errors named,
  // so improvement is measured where the diagnosis pointed.
  for (const id of Object.keys(diagnosis.byConcept)) {
    // Repeated prerequisite evidence only: a singleton pointer is weak
    // and does not force a retest of a concept answered correctly.
    if (diagnosis.byConcept[id].gapEvidence >= 2) missed.add(id);
  }
  return data.RETEST.filter((question) => missed.has(question.concept));
}

function compareAttempts(data, beforeQuestions, beforeAnswers, afterQuestions, afterAnswers) {
  const before = diagnose(data, beforeQuestions, beforeAnswers);
  const after = diagnose(data, afterQuestions, afterAnswers);
  const concepts = data.CONCEPTS.map((c) => {
    const b = before.byConcept[c.id];
    const a = after.byConcept[c.id];
    let change = "not-retested";
    if (a.asked > 0) {
      if (b.status !== "secure" && a.status === "secure") change = "resolved";
      else if (b.status === "secure" && a.status !== "secure") change = "regressed";
      else if (a.status === "secure") change = "stayed-secure";
      else change = "still-open";
    }
    return { id: c.id, title: c.title, before: b.status, after: a.status, change };
  });
  const beforeTags = new Set(before.misconceptions.map((m) => m.id));
  const afterTags = new Set(after.misconceptions.map((m) => m.id));
  const evidenceOf = (diagnosis) => Object.fromEntries(
    diagnosis.misconceptions.map((m) => [m.id, m.evidence]));
  return {
    before: { correct: before.scored.correct, total: before.scored.total, percent: before.scored.percent },
    after: { correct: after.scored.correct, total: after.scored.total, percent: after.scored.percent },
    concepts,
    misconceptionsResolved: Array.from(beforeTags).filter((t) => !afterTags.has(t)),
    misconceptionsPersistent: Array.from(beforeTags).filter((t) => afterTags.has(t)),
    misconceptionsNew: Array.from(afterTags).filter((t) => !beforeTags.has(t)),
    misconceptionEvidence: { before: evidenceOf(before), after: evidenceOf(after) }
  };
}

// Display order for a question's options. The authored banks put the
// correct option in a predictable slot, which a student could learn to
// guess. This seeded shuffle is stable for a given question id, so the
// options never jump around between re-renders, but the correct answer
// lands in different positions across questions. Answers are still
// stored as authored option indexes, so scoring is unchanged.
function displayOrder(question) {
  let hash = 2166136261;
  for (const ch of question.id) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const order = question.options.map((unused, index) => index);
  for (let i = order.length - 1; i > 0; i -= 1) {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822519);
    hash ^= hash >>> 13;
    const j = Math.abs(hash) % (i + 1);
    const swap = order[i];
    order[i] = order[j];
    order[j] = swap;
  }
  return order;
}

const engineApi = {
  validateData, ancestorsOf, topoOrder, scoreAttempt,
  diagnose, retestQuestions, compareAttempts, displayOrder
};
if (typeof module !== "undefined" && module.exports) module.exports = engineApi;
if (typeof window !== "undefined") window.ConceptForgeEngine = engineApi;
