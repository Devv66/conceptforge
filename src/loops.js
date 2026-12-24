"use strict";
/*
 * Second domain proof: programming loops.
 * Same engine, same misconception tagging, different subject. This is
 * what makes ConceptForge a general diagnostic method rather than a
 * single-topic quiz.
 */

const LOOP_MISCONCEPTIONS = {
  "assignment-as-equality": {
    title: "Reading assignment as mathematical equality",
    explanation: "In code, x = x + 1 means compute the right side, then store it back into x. It is an update, not an equation."
  },
  "off-by-one": {
    title: "Off-by-one in loop bounds",
    explanation: "Whether the end value is included decides the count. Starting at 0 with < n runs n times; <= n runs n + 1 times."
  },
  "condition-checked-late": {
    title: "Thinking the condition is checked after the body",
    explanation: "A while loop tests before each pass, including the first. If the condition starts false, the body never runs."
  },
  "accumulator-reset": {
    title: "Resetting the accumulator inside the loop",
    explanation: "A total must be initialised before the loop and updated inside it. Resetting it each pass keeps only the last value."
  },
  "update-forgotten": {
    title: "Forgetting the update step",
    explanation: "If nothing changes the tested variable, the condition never becomes false and the loop never ends."
  },
  "nested-adds": {
    title: "Adding nested loop counts instead of multiplying",
    explanation: "An inner loop runs fully for every outer pass, so total inner executions multiply."
  }
};

function lc(id, title, prereqs, summary, points, check) {
  return { id, title, area: "Programming", prereqs, lesson: { summary, points, check } };
}

const LOOP_CONCEPTS = [
  lc("variables", "Variables and assignment", [],
    "A variable is a named storage box. Assignment stores a new value, replacing the old one. The right side is evaluated first using current values.",
    ["x = x + 1 reads x, adds one, stores the result back.", "The old value is gone after assignment unless it was saved elsewhere.", "Names refer to boxes; boxes hold values that change over time."],
    "If x is 5, what is x after x = x * 2?"),
  lc("conditionals", "Conditions and comparisons", ["variables"],
    "A condition is an expression that is true or false right now, using current variable values. Comparison operators test; assignment changes.",
    ["< and <= differ exactly at the boundary value.", "== compares, = assigns. Confusing them changes meaning completely.", "A condition is re-evaluated each time it is reached."],
    "If i is 5, is i < 5 true or false? Is i <= 5?"),
  lc("loop-structure", "Loop structure", ["conditionals"],
    "A loop repeats its body while a condition holds. A while loop tests before each pass. A for loop packages initialisation, condition and update in one line.",
    ["Test first, then body, then update, then test again.", "If the first test fails, the body runs zero times.", "The update must move the tested variable towards making the condition false."],
    "A while loop whose condition is false at the start runs how many times?"),
  lc("iteration-count", "Counting iterations", ["loop-structure"],
    "Counting passes means tracking the tested variable through its values. Starting value, boundary operator and step size together decide the count.",
    ["for i from 0 while i < n: exactly n passes.", "for i from 1 while i <= n: exactly n passes.", "Change either bound by one and the count changes by one."],
    "How many times does for (i = 0; i <= 4; i++) run its body?"),
  lc("accumulator", "Accumulator pattern", ["loop-structure", "variables"],
    "An accumulator starts at an identity value before the loop, is updated with each item inside the loop, and is read after the loop. Sums start at 0, products at 1.",
    ["Initialise before, update inside, use after.", "Resetting inside the loop destroys the running total.", "The update uses the old total: total = total + item."],
    "Where must total = 0 sit relative to the loop, and why?"),
  lc("nested-loops", "Nested loops", ["iteration-count"],
    "A loop inside a loop runs its full cycle for every single pass of the outer loop. Total inner executions are the product of the two counts.",
    ["Outer 3 and inner 4 means 12 inner executions.", "The inner variable restarts on every outer pass.", "Grids, tables and pairs are the classic nested-loop shapes."],
    "Outer runs 5 times, inner runs 2 times each. How many inner executions in total?")
];

function lq(id, concept, prompt, options) { return { id, concept, prompt, options }; }
function lr(text, why) { return { text, correct: true, why }; }
function lw(text, misconception, gap, why) {
  return { text, correct: false, misconception, gap: gap || null, why };
}

const LOOP_DIAGNOSTIC = [
  lq("ld1", "variables", "x starts at 3. After the statement x = x + 1, what is x?", [
    lw("Still 3, because x cannot equal x + 1", "assignment-as-equality", null, "Assignment is an update instruction, not an equation to solve."),
    lr("4", "Read x as 3, add 1, store 4 back into x."),
    lw("An error, the statement is invalid", "assignment-as-equality", null, "This is the most common update pattern in all of programming."),
    lw("1", "assignment-as-equality", null, "The right side uses the current value of x, not zero.")
  ]),
  lq("ld2", "conditionals", "i is 5. Which statement is true?", [
    lw("i < 5 is true", "off-by-one", "variables", "5 is not less than 5. The boundary is excluded."),
    lr("i <= 5 is true and i < 5 is false", "The <= operator includes the boundary value."),
    lw("Both are true", "off-by-one", null, "They differ exactly at i equal to 5."),
    lw("Both are false", "off-by-one", null, "<= includes equality, so one of them holds.")
  ]),
  lq("ld3", "loop-structure", "A while loop's condition is false before the first pass. The body runs:", [
    lw("Once, then the condition stops it", "condition-checked-late", "conditionals", "That describes a do-while loop, not a while loop."),
    lr("Zero times", "While tests before every pass, including the first."),
    lw("Forever", "update-forgotten", "variables", "A false condition stops the loop immediately."),
    lw("Until the variable changes by itself", "update-forgotten", "variables", "Variables only change when code changes them.")
  ]),
  lq("ld4", "iteration-count", "for (i = 0; i < 5; i++) runs its body how many times?", [
    lw("4 times", "off-by-one", "conditionals", "Count the values: 0, 1, 2, 3, 4."),
    lr("5 times", "i takes 0, 1, 2, 3, 4 and stops at 5."),
    lw("6 times", "off-by-one", "conditionals", "That would need i <= 5."),
    lw("It never stops", "update-forgotten", "loop-structure", "i++ moves i towards the boundary every pass.")
  ]),
  lq("ld5", "accumulator", "To sum numbers in a loop, where does total = 0 belong?", [
    lw("Inside the loop, at the top", "accumulator-reset", "variables", "That wipes the running total on every pass."),
    lr("Before the loop starts", "Initialise once, update inside, read the result after."),
    lw("After the loop ends", "accumulator-reset", "loop-structure", "Then total holds nothing during the summing."),
    lw("It is not needed, total starts at zero automatically", "accumulator-reset", "variables", "Uninitialised variables do not reliably start at zero.")
  ]),
  lq("ld6", "nested-loops", "An outer loop runs 3 times and an inner loop runs 4 times per outer pass. Inner body executions total:", [
    lw("7", "nested-adds", "iteration-count", "Nested counts multiply; they do not add."),
    lr("12", "3 outer passes times 4 inner passes each."),
    lw("4", "nested-adds", "loop-structure", "The inner loop restarts for every outer pass."),
    lw("64", "nested-adds", "iteration-count", "That would be exponentiation, which is not happening here.")
  ])
];

const LOOP_RETEST = [
  lq("lr1", "variables", "total is 10 and item is 4. After total = total + item, total is:", [
    lw("10, the statement is an equation that fails", "assignment-as-equality", null, "It is an update using current values."),
    lr("14", "Read 10, add 4, store 14."),
    lw("4", "assignment-as-equality", null, "The old total is part of the right side."),
    lw("40", "assignment-as-equality", null, "The operator is addition, not multiplication.")
  ]),
  lq("lr2", "conditionals", "count is 0. The condition count < 1 is:", [
    lr("True", "0 is less than 1."),
    lw("False, because count has not started", "off-by-one", "variables", "Conditions test values, not intentions."),
    lw("An error", "assignment-as-equality", "variables", "Comparison of two numbers is always valid."),
    lw("True only after the loop runs", "condition-checked-late", "loop-structure", "The condition is evaluated when reached, with current values.")
  ]),
  lq("lr3", "loop-structure", "A loop never ends. The most likely cause is:", [
    lw("The condition is checked too often", "condition-checked-late", "conditionals", "Checking is what allows a loop to stop."),
    lr("Nothing inside changes the tested variable towards false", "Without progress, the condition stays true forever."),
    lw("The body is too short", "update-forgotten", null, "Body length is irrelevant; progress matters."),
    lw("The variable started at zero", "off-by-one", "variables", "Starting at zero is normal and finite with a proper update.")
  ]),
  lq("lr4", "iteration-count", "for (i = 1; i <= 5; i++) runs its body how many times?", [
    lw("4 times", "off-by-one", "conditionals", "Count 1, 2, 3, 4, 5."),
    lr("5 times", "Both bounds are included, giving five values."),
    lw("6 times", "off-by-one", "conditionals", "That would need a start at 0 with <= 5."),
    lw("0 times", "condition-checked-late", "loop-structure", "The first test, 1 <= 5, is true.")
  ]),
  lq("lr5", "accumulator", "A summing loop prints only the last number instead of the total. The likely bug is:", [
    lw("The loop ran too many times", "off-by-one", "iteration-count", "Extra passes would change the total, not replace it with the last item."),
    lr("total is reset to 0 inside the loop", "Each pass wipes the previous sum, leaving only the final addition."),
    lw("The condition uses < instead of <=", "off-by-one", "conditionals", "That changes the count by one, not the pattern of the result."),
    lw("total was initialised before the loop", "accumulator-reset", "variables", "That is the correct placement.")
  ]),
  lq("lr6", "nested-loops", "Printing a 4 by 4 grid with nested loops executes the inner print:", [
    lw("8 times", "nested-adds", "iteration-count", "Rows times columns, not rows plus columns."),
    lr("16 times", "4 rows, each printing 4 cells."),
    lw("4 times", "nested-adds", "loop-structure", "The inner loop repeats for every row."),
    lw("256 times", "nested-adds", "iteration-count", "That squares the result a second time.")
  ])
];

const LOOP_SAMPLE = { ld1: 0, ld2: 0, ld3: 0, ld4: 2, ld5: 0, ld6: 0 };

const loopsApi = {
  CONCEPTS: LOOP_CONCEPTS,
  MISCONCEPTIONS: LOOP_MISCONCEPTIONS,
  DIAGNOSTIC: LOOP_DIAGNOSTIC,
  RETEST: LOOP_RETEST,
  SAMPLE_ANSWERS: LOOP_SAMPLE
};
if (typeof module !== "undefined" && module.exports) module.exports = loopsApi;
if (typeof window !== "undefined") window.ConceptForgeLoops = loopsApi;
