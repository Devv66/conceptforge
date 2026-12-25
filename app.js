"use strict";
/*
 * ConceptForge UI: Understand -> Diagnose -> Rebuild.
 * Modules: Diagnostic Engine, Knowledge Graph, Socratic Tutor,
 * Interactive Lab, Mastery Engine, Learning Report.
 * All state lives in localStorage. Nothing leaves the browser.
 */

const TRACKS = {
  imaging: {
    label: "Medical imaging",
    note: "Allied health example: 24 questions, two per concept, across physics, image formation, technique, safety and anatomy.",
    data: window.ConceptForgeData
  },
  loops: {
    label: "Programming loops",
    note: "General proof: the same engine on programming loops, 12 questions, two per concept, from variables to nested loops.",
    data: window.ConceptForgeLoops
  }
};

const Engine = window.ConceptForgeEngine;
const STORE_KEY = "conceptforge-state-v1";

let state = loadState();
// Deep link for judges and screenshots: ?sample=diagnosis loads the
// labelled sample student straight into the diagnosis view.
if (typeof location !== "undefined" && /[?&]sample=diagnosis/.test(location.search)) {
  state = defaultState();
  state.answers = Object.assign({}, window.ConceptForgeData.SAMPLE_ANSWERS);
  state.stage = "diagnosis";
}
function defaultState() {
  return {
    track: "imaging",
    stage: "idle", // idle | quiz | diagnosis | lessons | retest | report
    answers: {},
    hintsUsed: {},
    lessonsDone: {},
    retestAnswers: {},
    history: []
  };
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    return Object.assign(defaultState(), JSON.parse(raw));
  } catch (e) {
    return defaultState();
  }
}
function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
}
function data() { return TRACKS[state.track].data; }
function conceptById(id) { return data().CONCEPTS.find((c) => c.id === id); }

const root = document.getElementById("app-root");
const labRoot = document.getElementById("lab-root");

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function statusTag(status) {
  const labels = {
    secure: "Secure", shaky: "Shaky", gap: "Gap", "not-measured": "Not measured"
  };
  return '<span class="tag tag-' + (status === "not-measured" ? "" : status) + '">' +
    (labels[status] || status) + "</span>";
}

/* ---------- Socratic Tutor: hints, never the direct answer ---------- */

function socraticHints(question) {
  const concept = conceptById(question.concept);
  const wrongTags = question.options.filter((o) => !o.correct && o.misconception);
  const firstTag = wrongTags.length ? data().MISCONCEPTIONS[wrongTags[0].misconception] : null;
  return [
    "Start from the concept, not the options. This question is about " +
      concept.title.toLowerCase() + ". What does that concept control, in one sentence?",
    firstTag
      ? "One common trap here is: " + firstTag.title.toLowerCase() +
        ". Which options fall into that trap, and can you rule them out?"
      : "Rule out any option that changes a variable the question holds fixed.",
    "Now compare the remaining options against the lesson check: \"" +
      concept.lesson.check + "\" If you can answer that, this question follows."
  ];
}

function tutorQuestions(misconceptionId) {
  const m = data().MISCONCEPTIONS[misconceptionId];
  return [
    "In your own words, what were you assuming when you chose that option?",
    "The pattern is called: " + m.title + ". Where does that assumption break?",
    m.explanation + " Now restate the correct rule in one sentence before the retest."
  ];
}

/* ---------- Knowledge Graph (SVG, dependency columns) ---------- */

function graphSvg(diagnosis) {
  const concepts = data().CONCEPTS;
  const depth = {};
  function depthOf(id, seen) {
    if (depth[id] !== undefined) return depth[id];
    if (seen.has(id)) return 0;
    seen.add(id);
    const node = concepts.find((c) => c.id === id);
    depth[id] = node.prereqs.length
      ? 1 + Math.max.apply(null, node.prereqs.map((p) => depthOf(p, seen)))
      : 0;
    return depth[id];
  }
  concepts.forEach((c) => depthOf(c.id, new Set()));
  const columns = {};
  concepts.forEach((c) => {
    columns[depth[c.id]] = columns[depth[c.id]] || [];
    columns[depth[c.id]].push(c);
  });
  const colW = 196, rowH = 64, padX = 16, padY = 18;
  const maxCol = Math.max.apply(null, Object.keys(columns).map(Number));
  const maxRows = Math.max.apply(null, Object.values(columns).map((a) => a.length));
  const width = padX * 2 + (maxCol + 1) * colW;
  const height = padY * 2 + maxRows * rowH;
  const pos = {};
  Object.keys(columns).forEach((col) => {
    columns[col].forEach((c, i) => {
      pos[c.id] = { x: padX + Number(col) * colW, y: padY + i * rowH };
    });
  });
  const fill = { secure: "#e7f3ec", shaky: "#f7eed6", gap: "#f9e9e3", "not-measured": "#f0efeb" };
  const stroke = { secure: "#1e7f4f", shaky: "#b07d10", gap: "#b44a2e", "not-measured": "#8a8f9a" };
  let edges = "";
  let nodes = "";
  for (const c of concepts) {
    for (const p of c.prereqs) {
      const a = pos[p], b = pos[c.id];
      edges += '<line x1="' + (a.x + 168) + '" y1="' + (a.y + 22) + '" x2="' + (b.x - 3) +
        '" y2="' + (b.y + 22) + '" stroke="#c9c6bb" stroke-width="1.6" marker-end="url(#cf-arrow)"/>';
    }
  }
  for (const c of concepts) {
    const entry = diagnosis.byConcept[c.id];
    const p = pos[c.id];
    const flag = entry.likelyPrereqGap ? " (prerequisite gap)" : "";
    nodes += '<g><rect x="' + p.x + '" y="' + p.y + '" width="168" height="44" rx="10" fill="' +
      fill[entry.status] + '" stroke="' + stroke[entry.status] + '" stroke-width="1.3"/>' +
      '<circle cx="' + (p.x + 15) + '" cy="' + (p.y + 16) + '" r="4" fill="' + stroke[entry.status] + '"/>' +
      '<text x="' + (p.x + 26) + '" y="' + (p.y + 20) + '" font-size="12.5" font-weight="600" fill="#16181d"' +
      (c.title.length > 19 ? ' textLength="134" lengthAdjust="spacingAndGlyphs"' : "") + ">" +
      esc(c.title) + "</text>" +
      '<text x="' + (p.x + 26) + '" y="' + (p.y + 37) + '" font-size="11" fill="#6e7482">' +
      esc(entry.status + flag) + "</text></g>";
  }
  return '<div class="map-scroll"><svg width="' + width + '" height="' + height +
    '" role="img" aria-label="Prerequisite knowledge graph">' +
    '<defs><marker id="cf-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
    '<path d="M 0 0 L 10 5 L 0 10 z" fill="#c9c6bb"/></marker></defs>' +
    edges + nodes + "</svg></div>" +
    '<div class="map-legend">' +
    '<span><span class="legend-dot" style="background:#1e7f4f"></span>Secure</span>' +
    '<span><span class="legend-dot" style="background:#b07d10"></span>Shaky</span>' +
    '<span><span class="legend-dot" style="background:#b44a2e"></span>Gap</span>' +
    '<span>Arrows point from prerequisite to the concept that needs it.</span></div>';
}

/* ---------- Stages ---------- */

function renderIdle() {
  const history = state.history.filter((h) => h.track === state.track);
  let historyHtml = "";
  if (history.length) {
    historyHtml = "<h3>Past attempts on this device</h3>" +
      '<div class="table-scroll"><table><thead><tr><th>When</th>' +
      "<th>Diagnostic</th><th>Retest</th></tr></thead><tbody>" +
      history.slice().reverse().map((h) =>
        "<tr><td>" + esc(h.when) + "</td><td>" + h.before + "</td><td>" + h.after + "</td></tr>"
      ).join("") + "</tbody></table></div>";
  }
  const d = data();
  root.innerHTML =
    '<div class="panel"><div class="panel-head"><div>' +
    '<p class="eyebrow">Workspace &middot; ' + esc(TRACKS[state.track].label) + "</p>" +
    "<h2>Diagnostic Engine</h2></div>" +
    '<span class="tag tag-secure">Local-only</span></div>' +
    "<p>" + esc(TRACKS[state.track].note) + "</p>" +
    '<div class="stat-chips">' +
    '<span class="stat-chip"><strong>' + d.CONCEPTS.length + "</strong> concepts mapped</span>" +
    '<span class="stat-chip"><strong>' + d.DIAGNOSTIC.length + "</strong> diagnostic questions</span>" +
    '<span class="stat-chip"><strong>' + Object.keys(d.MISCONCEPTIONS).length + "</strong> misconception tags</span>" +
    '<span class="stat-chip"><strong>' + d.RETEST.length + "</strong> parallel retest questions</span></div>" +
    "<p class=\"muted\">Answer honestly. Wrong answers are the useful part: each one is tagged " +
    "with the misconception behind it. The Socratic Tutor can give hints, never the answer.</p>" +
    '<div class="row-actions">' +
    '<button class="btn btn-primary" id="begin-btn" type="button">Begin diagnostic</button>' +
    '<button class="btn" id="sample-btn-2" type="button">Load a sample student</button>' +
    '<button class="btn btn-small" id="clear-btn" type="button">Clear everything</button>' +
    "</div>" + historyHtml + "</div>";
  document.getElementById("begin-btn").addEventListener("click", () => {
    state.answers = {}; state.hintsUsed = {}; state.lessonsDone = {};
    state.retestAnswers = {}; state.stage = "quiz"; saveState(); render();
  });
  document.getElementById("sample-btn-2").addEventListener("click", loadSample);
  document.getElementById("clear-btn").addEventListener("click", clearAll);
}

function loadSample() {
  state.answers = Object.assign({}, data().SAMPLE_ANSWERS);
  state.hintsUsed = {}; state.lessonsDone = {}; state.retestAnswers = {};
  state.stage = "diagnosis"; saveState(); render();
  document.getElementById("app").scrollIntoView({ behavior: "smooth" });
}

function clearAll() {
  const track = state.track;
  state = defaultState();
  state.track = track;
  try { localStorage.removeItem(STORE_KEY); } catch (e) { /* private mode */ }
  render();
}

function renderQuiz(isRetest) {
  const questions = isRetest
    ? Engine.retestQuestions(data(), Engine.diagnose(data(), data().DIAGNOSTIC, state.answers))
    : data().DIAGNOSTIC;
  const answers = isRetest ? state.retestAnswers : state.answers;
  const answeredCount = questions.filter((question) => typeof answers[question.id] === "number").length;

  let html = '<div class="panel"><div class="panel-head"><div>' +
    '<p class="eyebrow">' + (isRetest ? "Mastery Engine &middot; Retest" : "Diagnostic Engine") + "</p>" +
    "<h2>" + (isRetest ? "Retest with new questions" : "Answer, then see the cause") + "</h2></div>" +
    '<span class="tag tag-secure">Saved on this device</span></div>' +
    '<div class="progress-line"><span>' + answeredCount + " of " + questions.length +
    ' answered</span><span>' + esc(TRACKS[state.track].label) + "</span></div>" +
    '<div class="progress-bar"><div class="progress-fill" style="width:' +
    Math.round((answeredCount / Math.max(questions.length, 1)) * 100) + '%"></div></div>';

  questions.forEach((question, index) => {
    const concept = conceptById(question.concept);
    const hintsShown = state.hintsUsed[question.id] || 0;
    const hints = socraticHints(question);
    html += '<div class="q-card"><p class="q-meta">Question ' + (index + 1) + " of " + questions.length +
      ' &middot; <span class="q-concept">' + esc(concept.title) + "</span></p>" +
      '<p class="question-prompt">' + esc(question.prompt) + "</p>" +
      '<div class="options" role="group" aria-label="Options for question ' + (index + 1) + '">';
    Engine.displayOrder(question).forEach((optionIndex, displayIndex) => {
      const option = question.options[optionIndex];
      const selected = answers[question.id] === optionIndex;
      html += '<button type="button" class="option' + (selected ? " selected" : "") +
        '" data-question="' + question.id + '" data-option="' + optionIndex + '">' +
        '<span class="key">' + "ABCD"[displayIndex] + "</span>" + esc(option.text) + "</button>";
    });
    html += "</div>";
    if (hintsShown > 0) {
      html += '<div class="tutor-box"><p class="tutor-name">Socratic Tutor</p>' +
        hints.slice(0, hintsShown).map((h) => '<p class="small">' + esc(h) + "</p>").join("") + "</div>";
    }
    if (hintsShown < hints.length) {
      html += '<button type="button" class="btn btn-small" data-hint="' + question.id +
        '">Ask the tutor for a hint (' + hintsShown + "/" + hints.length + ")</button>";
    }
    html += "</div>";
  });

  html += '<div class="row-actions">' +
    '<button class="btn btn-primary" id="submit-quiz" type="button"' +
    (answeredCount < questions.length ? " disabled" : "") + ">" +
    (isRetest ? "Finish retest and see the learning report" : "See my diagnosis") + "</button>" +
    '<span class="muted small">All questions need an answer. Guessing is fine; it still carries information.</span>' +
    "</div></div>";
  root.innerHTML = html;

  root.querySelectorAll(".option").forEach((btn) => {
    btn.addEventListener("click", () => {
      answers[btn.dataset.question] = Number(btn.dataset.option);
      saveState(); renderQuiz(isRetest); renderMonitor(); renderSystemStatus();
    });
  });
  root.querySelectorAll("[data-hint]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.hint;
      state.hintsUsed[id] = (state.hintsUsed[id] || 0) + 1;
      saveState(); renderQuiz(isRetest);
    });
  });
  const submit = document.getElementById("submit-quiz");
  if (submit) submit.addEventListener("click", () => {
    state.stage = isRetest ? "report" : "diagnosis";
    if (isRetest) recordHistory();
    saveState(); render();
    document.getElementById("app").scrollIntoView({ behavior: "smooth" });
  });
}

function recordHistory() {
  const retest = Engine.retestQuestions(
    data(), Engine.diagnose(data(), data().DIAGNOSTIC, state.answers));
  const comparison = Engine.compareAttempts(
    data(), data().DIAGNOSTIC, state.answers, retest, state.retestAnswers);
  state.history.push({
    track: state.track,
    when: new Date().toLocaleString(),
    before: comparison.before.correct + "/" + comparison.before.total,
    after: comparison.after.correct + "/" + comparison.after.total
  });
}

function renderDiagnosis() {
  const diagnosis = Engine.diagnose(data(), data().DIAGNOSTIC, state.answers);
  const scored = diagnosis.scored;
  const counts = { secure: 0, shaky: 0, gap: 0 };
  Object.values(diagnosis.byConcept).forEach((e) => { if (counts[e.status] !== undefined) counts[e.status] += 1; });
  let html = '<div class="panel"><div class="panel-head"><div>' +
    '<p class="eyebrow">Diagnosis &middot; ' + esc(TRACKS[state.track].label) + "</p>" +
    "<h2>Why the wrong answers happened</h2></div>" +
    '<span class="tag tag-secure">Deterministic</span></div>' +
    '<div class="score-row"><div class="score-ring" style="--pct:' + scored.percent + '">' +
    '<div class="score-ring-inner"><span class="pct">' + scored.percent + '%</span>' +
    '<span class="pct-lbl">correct</span></div></div><div>' +
    '<p class="score-line">' + scored.correct + " of " + scored.total + " correct</p>" +
    '<p class="muted">The score is the least interesting part. Below is the cause of each ' +
    "error, and the order to repair them in.</p>" +
    '<div class="stat-chips" style="margin-bottom:0">' +
    '<span class="stat-chip"><strong>' + counts.secure + "</strong> secure</span>" +
    '<span class="stat-chip"><strong>' + counts.shaky + "</strong> shaky</span>" +
    '<span class="stat-chip"><strong>' + counts.gap + "</strong> gaps</span>" +
    '<span class="stat-chip"><strong>' + diagnosis.confirmedMisconceptions.length + "</strong> confirmed patterns (2+ questions)</span>" +
    '<span class="stat-chip"><strong>' + diagnosis.weakMisconceptions.length + "</strong> weak signals (seen once)</span>" +
    "</div></div></div>";

  if (diagnosis.misconceptions.length === 0) {
    html += "<p>No misconceptions detected. Every measured concept is secure. " +
      "Try the other subject, or use the lab to test edge cases.</p>";
  } else {
    html += "<h3>Misconceptions found</h3>" +
      '<p class="muted small">Evidence strength matters: a pattern seen on two or more ' +
      "independent questions is <strong>confirmed</strong>. A pattern seen once is " +
      "<strong>weak evidence</strong> \u2014 one slip or guess can produce it, so it is " +
      "reported, but it does not by itself force lessons or a retest of a concept " +
      "answered correctly.</p>" +
      '<div class="table-scroll"><table><thead><tr><th>Pattern</th><th>Evidence</th>' +
      "<th>What it means</th><th></th></tr></thead><tbody>";
    diagnosis.misconceptions.forEach((m, i) => {
      html += "<tr><td>" + esc(m.title) + "</td><td>" +
        (m.evidence === "confirmed"
          ? '<span class="tag tag-gap">confirmed \u00b7 ' + m.count + " questions</span>"
          : '<span class="tag tag-shaky">weak \u00b7 seen once</span>') +
        "</td><td>" +
        esc(m.explanation) + '</td><td><button type="button" class="btn btn-small" data-tutor="' +
        i + '">Tutor</button></td></tr>' +
        '<tr class="tutor-row" id="tutor-row-' + i + '" hidden><td colspan="4">' +
        tutorQuestions(m.id).map((question) => '<p class="small">' + esc(question) + "</p>").join("") +
        "</td></tr>";
    });
    html += "</tbody></table></div>";
  }

  html += "<h3>Knowledge Graph</h3>" + graphSvg(diagnosis);

  html += "<h3>Concept by concept</h3>" + '<div class="table-scroll"><table><thead><tr><th>Concept</th><th>Status</th>' +
    "<th>Evidence</th></tr></thead><tbody>";
  for (const c of data().CONCEPTS) {
    const entry = diagnosis.byConcept[c.id];
    const evidence = entry.asked
      ? entry.correct + "/" + entry.asked + " correct" +
        (entry.gapEvidence ? "; named as prerequisite gap " + entry.gapEvidence +
          " time(s), " + entry.gapEvidenceStrength + " evidence" : "")
      : "not measured";
    html += "<tr><td>" + esc(c.title) + "</td><td>" + statusTag(entry.status) +
      (entry.likelyPrereqGap ? ' <span class="tag tag-shaky">prerequisite gap (confirmed)</span>' : "") +
      (entry.possiblePrereqGap ? ' <span class="tag">possible prerequisite gap (weak, seen once)</span>' : "") +
      "</td><td>" + esc(evidence) + "</td></tr>";
  }
  html += "</tbody></table></div>";

  html += "<h3>Question review</h3>" +
    '<p class="muted small">Every answer, what it revealed, and why. ' +
    "This is the evidence behind the diagnosis above.</p>";
  for (const question of data().DIAGNOSTIC) {
    const chosenIndex = state.answers[question.id];
    const chosen = typeof chosenIndex === "number" ? question.options[chosenIndex] : null;
    const correctOption = question.options.find((option) => option.correct);
    const verdict = chosen && chosen.correct
      ? '<span class="verdict verdict-ok">Correct</span>'
      : '<span class="verdict verdict-bad">' + (chosen ? "Misconception evidence" : "Not answered") + "</span>";
    html += '<div class="review-card ' + (chosen && chosen.correct ? "is-correct" : "is-wrong") + '">' +
      verdict + '<p class="question-prompt">' + esc(question.prompt) + "</p>" +
      '<p>Your answer: <strong>' + esc(chosen ? chosen.text : "not answered") + "</strong></p>";
    if (chosen && !chosen.correct) {
      html += '<p>Correct answer: <strong>' + esc(correctOption.text) +
        "</strong></p>";
    }
    if (chosen && chosen.why) {
      html += '<p class="muted">' + esc(chosen.why) + "</p>";
    }
    html += "</div>";
  }

  if (diagnosis.studyPath.length) {
    html += "<h3>Rebuild path, in dependency order</h3>" +
      '<p class="muted small">Earliest prerequisite first, so each lesson makes the next one easier.</p>' +
      '<ol class="path-list">' +
      diagnosis.studyPath.map((id, i) =>
        '<li><span class="path-num">' + (i + 1) + "</span>" + esc(conceptById(id).title) +
        '<span class="path-area">' + esc(conceptById(id).area) + "</span></li>").join("") +
      "</ol>" +
      '<div class="row-actions"><button class="btn btn-primary" id="to-lessons" type="button">' +
      "Start the micro-lessons</button></div>";
  }
  html += '<div class="row-actions" style="margin-top:14px">' +
    '<button class="btn btn-small" id="restart-btn" type="button">Restart</button></div></div>';
  root.innerHTML = html;

  root.querySelectorAll("[data-tutor]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = document.getElementById("tutor-row-" + btn.dataset.tutor);
      if (row) row.hidden = !row.hidden;
    });
  });
  const toLessons = document.getElementById("to-lessons");
  if (toLessons) toLessons.addEventListener("click", () => {
    state.stage = "lessons"; saveState(); render();
    document.getElementById("app").scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("restart-btn").addEventListener("click", clearAll);
}

function renderLessons() {
  const diagnosis = Engine.diagnose(data(), data().DIAGNOSTIC, state.answers);
  const path = diagnosis.studyPath;
  const doneCount = path.filter((id) => state.lessonsDone[id]).length;
  let html = '<div class="panel"><div class="panel-head"><div>' +
    '<p class="eyebrow">Rebuild &middot; Micro-lessons</p>' +
    "<h2>Repair in dependency order</h2></div>" +
    '<span class="tag tag-secure">Earliest gap first</span></div>' +
    '<p class="muted">Earliest gap first. Read, answer the check question in your head, ' +
    "then mark it done. The retest afterwards uses new questions, so memorising answers will not help.</p>" +
    '<div class="progress-line"><span>' + doneCount + " of " + path.length + " lessons done</span></div>" +
    '<div class="progress-bar"><div class="progress-fill" style="width:' +
    Math.round((doneCount / Math.max(path.length, 1)) * 100) + '%"></div></div>';
  path.forEach((id, index) => {
    const concept = conceptById(id);
    const done = Boolean(state.lessonsDone[id]);
    html += '<div class="lesson-card' + (done ? " lesson-done" : "") + '">' +
      '<div class="lesson-step">' + (done ? "&#10003;" : index + 1) + "</div><div>" +
      '<p class="q-meta">Step ' + (index + 1) + " of " + path.length +
      ' &middot; <span class="q-concept">' + esc(concept.area) + "</span></p>" +
      "<h3>" + esc(concept.title) + "</h3>" +
      "<p>" + esc(concept.lesson.summary) + "</p><ul>" +
      concept.lesson.points.map((point) => "<li>" + esc(point) + "</li>").join("") +
      '</ul><p class="check"><strong>Check yourself:</strong> ' + esc(concept.lesson.check) + "</p>" +
      '<button type="button" class="btn btn-small" data-lesson="' + id + '">' +
      (done ? "Done — undo" : "Mark done") + "</button></div></div>";
  });
  html += '<div class="row-actions">' +
    '<button class="btn btn-primary" id="to-retest" type="button"' +
    (doneCount < path.length ? " disabled" : "") + ">Retest with new questions</button>" +
    '<button class="btn" id="back-diagnosis" type="button">Back to diagnosis</button></div></div>';
  root.innerHTML = html;
  root.querySelectorAll("[data-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.lesson;
      state.lessonsDone[id] = !state.lessonsDone[id];
      saveState(); renderLessons();
    });
  });
  const toRetest = document.getElementById("to-retest");
  if (toRetest) toRetest.addEventListener("click", () => {
    state.stage = "retest"; saveState(); render();
    document.getElementById("app").scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("back-diagnosis").addEventListener("click", () => {
    state.stage = "diagnosis"; saveState(); render();
  });
}

function renderReport() {
  const retest = Engine.retestQuestions(
    data(), Engine.diagnose(data(), data().DIAGNOSTIC, state.answers));
  const comparison = Engine.compareAttempts(
    data(), data().DIAGNOSTIC, state.answers, retest, state.retestAnswers);
  const hintsTotal = Object.values(state.hintsUsed).reduce((a, b) => a + b, 0);
  const changeLabels = {
    resolved: "Resolved", "still-open": "Still open", regressed: "Regressed",
    "stayed-secure": "Stayed secure", "not-retested": "Not retested"
  };
  let html = '<div class="panel"><div class="panel-head"><div>' +
    '<p class="eyebrow">Learning Report</p>' +
    "<h2>Measured change, concept by concept</h2></div>" +
    '<span class="tag tag-secure">New questions</span></div>' +
    '<div class="compare-bars">' +
    '<div class="compare-row"><span class="lbl">Diagnostic</span>' +
    '<span class="compare-track"><span class="compare-fill compare-before" style="display:block;width:' +
    comparison.before.percent + '%"></span></span>' +
    '<span class="val">' + comparison.before.correct + "/" + comparison.before.total +
    " (" + comparison.before.percent + "%)</span></div>" +
    '<div class="compare-row"><span class="lbl">Retest</span>' +
    '<span class="compare-track"><span class="compare-fill compare-after" style="display:block;width:' +
    comparison.after.percent + '%"></span></span>' +
    '<span class="val">' + comparison.after.correct + "/" + comparison.after.total +
    " (" + comparison.after.percent + "%)</span></div></div>" +
    '<p class="muted">The retest only re-measured concepts that were missed or named as ' +
    "prerequisite gaps, using different questions, so memorised answers cannot fake mastery. " +
    "Tutor hints used: " + hintsTotal + ".</p>";

  html += "<h3>Concept change</h3>" + '<div class="table-scroll"><table><thead><tr><th>Concept</th><th>Before</th>' +
    "<th>After</th><th>Change</th></tr></thead><tbody>";
  for (const row of comparison.concepts) {
    html += "<tr><td>" + esc(row.title) + "</td><td>" + statusTag(row.before) + "</td><td>" +
      statusTag(row.after) + "</td><td>" + esc(changeLabels[row.change]) + "</td></tr>";
  }
  html += "</tbody></table></div>";

  function tagList(title, ids, evidenceMap) {
    if (!ids.length) return "<p><strong>" + title + ":</strong> none.</p>";
    return "<p><strong>" + title + ":</strong> " +
      ids.map((id) => esc(data().MISCONCEPTIONS[id].title) +
        (evidenceMap && evidenceMap[id] ? " (" + evidenceMap[id] + " evidence)" : "")).join("; ") + ".</p>";
  }
  html += "<h3>Misconception change</h3>" +
    tagList("Resolved", comparison.misconceptionsResolved, comparison.misconceptionEvidence.before) +
    tagList("Persistent", comparison.misconceptionsPersistent, comparison.misconceptionEvidence.after) +
    tagList("New", comparison.misconceptionsNew, comparison.misconceptionEvidence.after);

  const stillOpen = comparison.concepts.filter((c) => c.change === "still-open" || c.change === "regressed");
  html += stillOpen.length
    ? "<p><strong>Next step:</strong> revisit " +
      stillOpen.map((c) => esc(c.title)).join(", ") +
      " in the lab, then run the diagnostic again. Persistent misconceptions need a teacher " +
      "conversation, not more of the same questions.</p>"
    : "<p><strong>Next step:</strong> every retested concept is now secure. " +
      "Try the other subject track, or return in a week to check retention.</p>";

  html += '<div class="row-actions">' +
    '<button class="btn" id="print-btn" type="button">Print this report</button>' +
    '<button class="btn btn-primary" id="again-btn" type="button">Run it again</button>' +
    '<button class="btn btn-small" id="clear-btn-2" type="button">Clear everything</button>' +
    "</div></div>";
  root.innerHTML = html;
  document.getElementById("print-btn").addEventListener("click", () => window.print());
  document.getElementById("again-btn").addEventListener("click", () => {
    state.answers = {}; state.hintsUsed = {}; state.lessonsDone = {};
    state.retestAnswers = {}; state.stage = "quiz"; saveState(); render();
  });
  document.getElementById("clear-btn-2").addEventListener("click", clearAll);
}

const STAGE_LABELS = {
  idle: "Overview", quiz: "Diagnostic", diagnosis: "Diagnosis",
  lessons: "Micro-lessons", retest: "Retest", report: "Learning report"
};

function renderSystemStatus() {
  const stageEl = document.getElementById("sys-stage");
  const storageEl = document.getElementById("sys-storage");
  if (stageEl) stageEl.textContent = STAGE_LABELS[state.stage] || state.stage;
  if (storageEl) {
    let bytes = 0;
    try { bytes = (localStorage.getItem(STORE_KEY) || "").length; } catch (e) { bytes = 0; }
    storageEl.textContent = bytes === 0 ? "0 B (cleared)"
      : bytes < 1024 ? bytes + " B" : (bytes / 1024).toFixed(1) + " KB";
  }
}

/* Sample snapshot + KPI strip: computed from the real banks, labelled demo. */
function renderSnapshot() {
  const body = document.getElementById("snapshot-body");
  if (!body) return;
  const d = data();
  const diagnosis = Engine.diagnose(d, d.DIAGNOSTIC, d.SAMPLE_ANSWERS);
  const counts = { secure: 0, shaky: 0, gap: 0 };
  Object.values(diagnosis.byConcept).forEach((e) => { if (counts[e.status] !== undefined) counts[e.status] += 1; });
  const total = Math.max(d.CONCEPTS.length, 1);
  function barRow(label, n, cls) {
    return '<div class="status-bar-row"><span class="lbl">' + label + "</span>" +
      '<span class="bar-track"><span class="bar-fill ' + cls +
      '" data-w="' + Math.round((n / total) * 100) +
      '" style="display:block;width:0%"></span></span>' +
      '<span class="num">' + n + "</span></div>";
  }
  body.innerHTML =
    '<div class="snapshot-score"><span class="big">' + diagnosis.scored.correct + "/" +
    diagnosis.scored.total + '</span><span class="of">correct &middot; ' +
    esc(TRACKS[state.track].label) + " sample</span></div>" +
    '<div class="status-bars">' +
    barRow("Secure", counts.secure, "bar-secure") +
    barRow("Shaky", counts.shaky, "bar-shaky") +
    barRow("Gap", counts.gap, "bar-gap") + "</div>" +
    '<p class="snapshot-sub">Rebuild path</p><div class="chip-row">' +
    (diagnosis.studyPath.length
      ? diagnosis.studyPath.slice(0, 5).map((id, i) =>
          '<span class="tag">' + (i + 1) + ". " + esc(conceptById(id).title) + "</span>").join("")
      : '<span class="tag tag-secure">No gaps found</span>') +
    "</div>";
  requestAnimationFrame(() => {
    body.querySelectorAll(".bar-fill").forEach((f) => { f.style.width = f.dataset.w + "%"; });
  });
  const tracks = Object.values(TRACKS).map((t) => t.data);
  const setKpi = (id, value) => tweenNumber(document.getElementById(id), value, String);
  setKpi("kpi-concepts", tracks.reduce((n, t) => n + t.CONCEPTS.length, 0));
  setKpi("kpi-tags", tracks.reduce((n, t) => n + Object.keys(t.MISCONCEPTIONS).length, 0));
  setKpi("kpi-questions", tracks.reduce((n, t) => n + t.DIAGNOSTIC.length + t.RETEST.length, 0));
}

/* ---------- Live session monitor: real state, animated ---------- */
const REDUCED_MOTION = window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const SESSION_START = Date.now();

function tweenNumber(el, to, format) {
  if (!el) return;
  const from = Number(el.dataset.value || 0);
  el.dataset.value = to;
  if (REDUCED_MOTION || from === to) { el.textContent = format(to); return; }
  const start = performance.now(), span = 650;
  function step(now) {
    const t = Math.min(1, (now - start) / span);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = format(Math.round(from + (to - from) * eased));
    if (t < 1 && Number(el.dataset.value) === to) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function miniGraphSvg(diagnosis) {
  const concepts = data().CONCEPTS;
  const depth = {};
  function depthOf(id, seen) {
    if (depth[id] !== undefined) return depth[id];
    if (seen.has(id)) return 0;
    seen.add(id);
    const node = concepts.find((c) => c.id === id);
    depth[id] = node.prereqs.length
      ? 1 + Math.max.apply(null, node.prereqs.map((p) => depthOf(p, seen))) : 0;
    return depth[id];
  }
  concepts.forEach((c) => depthOf(c.id, new Set()));
  const columns = {};
  concepts.forEach((c) => { (columns[depth[c.id]] = columns[depth[c.id]] || []).push(c); });
  const maxCol = Math.max.apply(null, Object.keys(columns).map(Number));
  const maxRows = Math.max.apply(null, Object.values(columns).map((a) => a.length));
  const W = 320, H = 150, padX = 18, padY = 16;
  const pos = {};
  Object.keys(columns).forEach((col) => {
    columns[col].forEach((c, i) => {
      pos[c.id] = {
        x: maxCol === 0 ? W / 2 : padX + (Number(col) / maxCol) * (W - padX * 2),
        y: columns[col].length === 1 ? H / 2
          : padY + (i / (columns[col].length - 1)) * (H - padY * 2)
      };
    });
  });
  let edges = "", nodes = "";
  for (const c of concepts) {
    for (const p of c.prereqs) {
      edges += '<line class="mini-edge" x1="' + pos[p].x + '" y1="' + pos[p].y +
        '" x2="' + pos[c.id].x + '" y2="' + pos[c.id].y + '"/>';
    }
  }
  for (const c of concepts) {
    const status = diagnosis.byConcept[c.id].status;
    nodes += '<circle class="mini-node node-' + status + '" cx="' + pos[c.id].x +
      '" cy="' + pos[c.id].y + '" r="7"><title>' + esc(c.title) + ": " +
      esc(status) + "</title></circle>";
  }
  return '<svg class="mini-graph" viewBox="0 0 ' + W + " " + H +
    '" role="img" aria-label="Live prerequisite graph with ' + concepts.length +
    ' concepts">' + edges + nodes + "</svg>";
}

let monitorSignature = "";
function renderMonitor() {
  const ring = document.getElementById("monitor-ring");
  if (!ring) return;
  const d = data();
  const answered = d.DIAGNOSTIC.filter(
    (q) => typeof state.answers[q.id] === "number").length;
  const total = Math.max(d.DIAGNOSTIC.length, 1);
  const pct = Math.round((answered / total) * 100);
  const circumference = 2 * Math.PI * 52;
  ring.style.strokeDasharray = circumference.toFixed(1);
  ring.style.strokeDashoffset = (circumference * (1 - answered / total)).toFixed(1);
  tweenNumber(document.getElementById("monitor-pct"), pct, (n) => n + "%");
  document.getElementById("monitor-answered").textContent =
    answered + " of " + total + " answered";
  document.getElementById("monitor-stage").textContent =
    "Stage: " + (STAGE_LABELS[state.stage] || state.stage) +
    ". Answer questions below and this ring moves with you.";

  const usingSample = answered === 0;
  const diagnosis = Engine.diagnose(
    d, d.DIAGNOSTIC, usingSample ? d.SAMPLE_ANSWERS : state.answers);
  document.getElementById("monitor-source").textContent = usingSample
    ? "Sample student (demo data)" : "Your answers, this browser";
  const counts = { secure: 0, shaky: 0, gap: 0, "not-measured": 0 };
  Object.values(diagnosis.byConcept).forEach((e) => {
    if (counts[e.status] !== undefined) counts[e.status] += 1;
  });
  const conceptTotal = Math.max(d.CONCEPTS.length, 1);
  [["seg-secure", counts.secure], ["seg-shaky", counts.shaky],
   ["seg-gap", counts.gap], ["seg-unmeasured", counts["not-measured"]]]
    .forEach(([id, n]) => {
      document.getElementById(id).style.width = (n / conceptTotal * 100) + "%";
    });
  tweenNumber(document.getElementById("count-secure"), counts.secure, String);
  tweenNumber(document.getElementById("count-shaky"), counts.shaky, String);
  tweenNumber(document.getElementById("count-gap"), counts.gap, String);
  tweenNumber(document.getElementById("count-unmeasured"), counts["not-measured"], String);

  const signature = state.track + "|" + JSON.stringify(counts) + "|" +
    Object.values(diagnosis.byConcept).map((e) => e.status[0]).join("");
  if (signature !== monitorSignature) {
    monitorSignature = signature;
    document.getElementById("monitor-graph").innerHTML = miniGraphSvg(diagnosis);
  }
}

function tickSessionClock() {
  const el = document.getElementById("monitor-clock");
  if (!el) return;
  const secs = Math.floor((Date.now() - SESSION_START) / 1000);
  el.textContent = String(Math.floor(secs / 60)).padStart(2, "0") + ":" +
    String(secs % 60).padStart(2, "0") + " on page";
}
setInterval(tickSessionClock, 1000);

/* Gentle reveal as sections scroll into view. */
function initReveal() {
  const targets = document.querySelectorAll(".monitor, .section, .kpi-strip");
  if (REDUCED_MOTION || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
    });
  }, { threshold: 0.08 });
  targets.forEach((t) => { t.classList.add("reveal"); io.observe(t); });
}

function render() {
  document.getElementById("track-imaging").className =
    "seg-btn" + (state.track === "imaging" ? " seg-active" : "");
  document.getElementById("track-loops").className =
    "seg-btn" + (state.track === "loops" ? " seg-active" : "");
  document.getElementById("track-note").textContent = TRACKS[state.track].note;
  if (state.stage === "quiz") renderQuiz(false);
  else if (state.stage === "diagnosis") renderDiagnosis();
  else if (state.stage === "lessons") renderLessons();
  else if (state.stage === "retest") renderQuiz(true);
  else if (state.stage === "report") renderReport();
  else renderIdle();
  renderLab();
  renderSnapshot();
  renderSystemStatus();
  renderMonitor();
}

/* ---------- Interactive Lab ---------- */

function bar(label, value, max, note) {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  return '<div class="lab-row"><span class="lab-label">' + esc(label) + '</span>' +
    '<span class="lab-bar"><span class="lab-fill" style="width:' + pct + '%"></span></span>' +
    '<span class="lab-value">' + esc(note) + "</span></div>";
}

function renderLab() {
  if (state.track === "loops") return renderLoopsLab();
  labRoot.innerHTML =
    '<div class="panel"><div class="panel-head"><div><p class="eyebrow">Exposure lab</p><h2>kVp, mAs, distance, field</h2></div><span class="tag">Relative model</span></div>' +
    '<p class="muted small">A simplified deterministic model. Values are relative, for learning ' +
    "the direction and size of each effect, not for clinical technique.</p>" +
    '<div class="lab-controls">' +
    labSlider("kvp", "kVp (penetration)", 40, 120, 70) +
    labSlider("mas", "mAs (quantity)", 2, 80, 20) +
    labSlider("sid", "Source-to-image distance (cm)", 60, 180, 100) +
    labSlider("field", "Field size (cm)", 10, 40, 25) +
    "</div>" +
    '<div id="lab-output"></div></div>';
  ["kvp", "mas", "sid", "field"].forEach((id) => {
    document.getElementById("lab-" + id).addEventListener("input", updateImagingLab);
  });
  updateImagingLab();
}

function labSlider(id, label, min, max, value) {
  return '<label class="lab-control">' + esc(label) +
    ' <span class="lab-val" id="lab-' + id + '-value">' + value + "</span>" +
    '<input type="range" id="lab-' + id + '" min="' + min + '" max="' + max +
    '" value="' + value + '"></label>';
}

function updateImagingLab() {
  const kvp = Number(document.getElementById("lab-kvp").value);
  const mas = Number(document.getElementById("lab-mas").value);
  const sid = Number(document.getElementById("lab-sid").value);
  const field = Number(document.getElementById("lab-field").value);
  document.getElementById("lab-kvp-value").textContent = kvp;
  document.getElementById("lab-mas-value").textContent = mas;
  document.getElementById("lab-sid-value").textContent = sid;
  document.getElementById("lab-field-value").textContent = field;

  // Relative model, anchored at 70 kVp, 20 mAs, 100 cm, 25 cm field = 1.0.
  const brightness = (mas / 20) * Math.pow(100 / sid, 2) * Math.pow(kvp / 70, 2);
  const contrast = Math.max(0.15, 1.55 - kvp / 80) * (25 / field) ** 0.35;
  const scatter = (field / 25) ** 2 * (kvp / 70);
  const dose = (mas / 20) * Math.pow(kvp / 70, 2) * (field / 25) ** 2;
  const penetration = kvp / 70;

  function tissueGrey(mu) {
    // Grey level 0 black to 255 white after attenuation.
    const transmitted = brightness * Math.exp(-mu * (70 / kvp));
    return Math.max(8, Math.min(247, Math.round(255 - transmitted * 150)));
  }
  const patches = [
    ["Air", tissueGrey(0.05)], ["Soft tissue", tissueGrey(1.1)], ["Bone", tissueGrey(2.6)]
  ].map(([name, grey]) =>
    '<span class="patch" style="background:rgb(' + grey + "," + grey + "," + grey + ')">' +
    '<span>' + name + "</span></span>").join("");

  document.getElementById("lab-output").innerHTML =
    bar("Brightness", brightness, 3, brightness.toFixed(2) + "x reference") +
    bar("Contrast", contrast, 1.6, contrast.toFixed(2) + " relative") +
    bar("Penetration", penetration, 1.8, penetration.toFixed(2) + " relative") +
    bar("Scatter fog", scatter, 3, scatter.toFixed(2) + " relative") +
    bar("Patient dose", dose, 4, dose.toFixed(2) + "x reference") +
    '<div class="patches">' + patches + "</div>" +
    '<p class="muted small">Try this: raise kVp and watch contrast fall while penetration rises. ' +
    "Then collimate the field down and watch scatter and dose fall together. " +
    "Double the distance and note brightness falls to about a quarter: the inverse square law.</p>";
}

function renderLoopsLab() {
  labRoot.innerHTML =
    '<div class="panel"><div class="panel-head"><div><p class="eyebrow">Loop trace lab</p><h2>Bounds, step, accumulator</h2></div><span class="tag">Exact trace</span></div>' +
    '<p class="muted small">The exact trace the diagnostic questions describe. ' +
    "Change the bounds and count the passes yourself before reading the total.</p>" +
    '<div class="lab-controls">' +
    labSlider("start", "Start value", 0, 5, 0) +
    labSlider("end", "End value (i &lt; end)", 1, 12, 5) +
    labSlider("step", "Step", 1, 3, 1) +
    "</div>" +
    '<div id="lab-output"></div></div>';
  ["start", "end", "step"].forEach((id) => {
    document.getElementById("lab-" + id).addEventListener("input", updateLoopsLab);
  });
  updateLoopsLab();
}

function updateLoopsLab() {
  const start = Number(document.getElementById("lab-start").value);
  const end = Number(document.getElementById("lab-end").value);
  const step = Number(document.getElementById("lab-step").value);
  document.getElementById("lab-start-value").textContent = start;
  document.getElementById("lab-end-value").textContent = end;
  document.getElementById("lab-step-value").textContent = step;
  let rows = "";
  let total = 0;
  let passes = 0;
  for (let i = start; i < end; i += step) {
    passes += 1;
    total += i;
    rows += "<tr><td>" + passes + "</td><td>i = " + i + "</td><td>" + i +
      " &lt; " + end + " true</td><td>total = " + total + "</td></tr>";
    if (passes > 30) break;
  }
  document.getElementById("lab-output").innerHTML =
    "<p><code>total = 0; for (i = " + start + "; i &lt; " + end + "; i += " + step +
    ") total = total + i;</code></p>" +
    '<div class="table-scroll"><table><thead><tr><th>Pass</th><th>Value</th><th>Condition</th><th>Accumulator</th></tr></thead>' +
    "<tbody>" + (rows || '<tr><td colspan="4">Condition false at the first test: zero passes.</td></tr>') +
    "</tbody></table></div>" +
    "<p><strong>" + passes + " passes, final total " + total + ".</strong> " +
    "Now predict what changes if the condition were i &lt;= " + end + ".</p>";
}

/* ---------- Wiring ---------- */

document.getElementById("start-btn").addEventListener("click", () => {
  state.answers = {}; state.hintsUsed = {}; state.lessonsDone = {};
  state.retestAnswers = {}; state.stage = "quiz"; saveState(); render();
  document.getElementById("app").scrollIntoView({ behavior: "smooth" });
});
document.getElementById("sample-btn").addEventListener("click", loadSample);
document.querySelectorAll(".clear-data-btn").forEach((btn) => {
  btn.addEventListener("click", clearAll);
});
document.getElementById("track-imaging").addEventListener("click", () => {
  if (state.track !== "imaging") { state = Object.assign(defaultState(), { history: state.history }); state.track = "imaging"; saveState(); render(); }
});
document.getElementById("track-loops").addEventListener("click", () => {
  if (state.track !== "loops") { state = Object.assign(defaultState(), { history: state.history }); state.track = "loops"; saveState(); render(); }
});

render();
initReveal();
tickSessionClock();
if (/[?&]sample=diagnosis/.test(location.search)) {
  document.querySelectorAll(".reveal, .pending").forEach((node) => {
    node.classList.remove("pending");
    node.classList.add("in");
  });
  setTimeout(() => {
    document.getElementById("app").scrollIntoView({ behavior: "instant", block: "start" });
  }, 150);
}
