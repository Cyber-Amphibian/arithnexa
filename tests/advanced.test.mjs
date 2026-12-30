// The Pro topics. Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { SLIPS, catches, likely, solve } from "../js/advanced.js";
import { cannotCheck, keepChecked } from "../js/checked.js";
import { findProblem, sameNumbers } from "../js/find.js";
import { checkAnswer, checkHomework, scoreLine, splitSums } from "../js/homework.js";
import { MISTAKES } from "../js/mistakes.js";
import { PRO_SKILLS, SKILLS, rng, sheet } from "../js/practice.js";
import { check } from "../js/tools.js";

const pro = (line) => checkHomework(line, "pro").results[0];
const UP = { "⁻": "-", ...Object.fromEntries([..."⁰¹²³⁴⁵⁶⁷⁸⁹"].map((c, i) => [c, i])) };

// Every equality between plain numbers in a text, worked out again by JavaScript.
function falseSums(text) {
  let checked = 0;
  const wrong = [];
  for (const line of text.split(/(?<=[.?!:,]) /)) {
    for (const m of line.matchAll(/(?<![\w²³₀-₉|)\]] ?)(?<!±[^=]*)(?<![+×÷-] )[-(\d√][\d .+×÷()/√^⁰¹²³⁴-⁹⁻-]*(?: = [-(\d√][\d .+×÷()/√^⁰¹²³⁴-⁹⁻-]*)+(?![a-z√±|])/g)) {
      const values = m[0].replace(/[.\s]+$/, "").split(" = ").map((side) => {
        let js = side.trim().replace(/[⁻⁰¹²³⁴-⁹]+/g, (s) => `**(${[...s].map((c) => UP[c]).join("")})`).replace(/\^/g, "**").replace(/√\(?(\d+(?:\/\d+)?)\)?/g, "Math.sqrt($1)").replace(/×/g, "*").replace(/÷/g, "/").replace(/- -/g, "+ ").replace(/(?<![\d.*(/])(\d+\/\d+)(?![\d.])/g, "($1)");
        js = js.replace(/^-(\d+)\*\*/, "-1*$1**");
        try { return Function(`return ${js}`)(); } catch { return NaN; }
      });
      if (values.some(Number.isNaN)) continue;
      checked += values.length - 1;
      if (values.some((v) => Math.abs(v - values[0]) > 1e-3 * Math.max(1, Math.abs(v)))) wrong.push(m[0]);
    }
  }
  return { checked, wrong };
}

test("the right answer is marked right, and the working holds no false sum", () => {
  let checked = 0;
  for (const [topic, { make }] of Object.entries(PRO_SKILLS)) {
    const r = rng(5);
    for (let i = 0; i < 150; i++) {
      const question = make(r);
      let problem;
      try { problem = solve(question); } catch (e) { assert.match(e.message, /determinant is 0|one single answer/, question); continue; }
      assert.equal(problem.topic, topic, question);
      assert.equal(problem.mark(problem.answer), true, `${question}: ${problem.answer}`);
      assert.equal(solve(problem.sum).answer, problem.answer, `the shown question reads back the same: ${problem.sum}`);
      const words = [...problem.steps, ...problem.slips.map((s) => s.why)].join(" ");
      assert.doesNotMatch(words, /undefined|NaN|\[object|null/, question);
      const { checked: n, wrong } = falseSums(words);
      assert.deepEqual(wrong, [], question);
      checked += n;
    }
  }
  assert.ok(checked > 3000, String(checked));
});

test("equations: the solutions fit when they are put back in", () => {
  const r = rng(8);
  const n = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  for (let i = 0; i < 1500; i++) {
    const [a, b, c] = [n(1, 9) * (r() < 0.5 ? 1 : -1), n(-12, 12), n(-15, 15)];
    const p = solve(`${a}x^2 + ${b}x + ${c} = 0`.replace(/\+ -/g, "- "));
    const roots = p.right.map((v) => v.v ?? [Number(v.r.n) / Number(v.r.d), 0]);
    for (const [u, v] of roots) assert.ok(Math.hypot(a * (u * u - v * v) + b * u + c, 2 * a * u * v + b * v) < 1e-9, p.sum);
    assert.equal(roots.length, b * b === 4 * a * c ? 1 : 2);
    assert.equal(p.mark(p.answer), true, `${p.sum}: ${p.answer}`);
  }
});

test("known questions, right and wrong", () => {
  const right = ["2x + 3 = 11 → x = 4", "x/2 + 1 = 4 → 6", "0.5x + 1.5 = 4 -> 5", "3x = 1 → x = 0.33", "x² - 5x + 6 = 0 → x = 3, x = 2", "x^2 - 2x - 1 = 0 → 1 ± √2", "x^2 - 2x - 1 = 0 → 2.41 or -0.41", "x² + 4 = 0 → ±2i", "x^2 = 9, x = 3 or x = -3", "x^2 - 6x + 9 = 0 → x = 3 twice",
    "x + y = 5 and x - y = 1 → x = 3 and y = 2", "a + 2b = 8, a = b + 2 → (4, 2)", "2^-3 = 0.125", "2^3 × 2^4 = 2^7", "√16 + 3^2 = 13", "2 + 3 × 4 = 14", "8 - 3 - 2 = 3", "log2(1/8) = -3", "log₂(8) = 3", "log 100 = 2", "log10(1000) = 3", "ln(e^2) = 2", "log2(5) = 2.32",
    "d/dx (x^3) = 3x^2", "differentiate 1/x = -1/x^2", "d/dt (5t^2 - 3t) = 10t - 3", "d/dx (x+1)(x-2) = 2x - 1", "derivative of e^(3x) = 3e^(3x)", "d/dx ln(x) = 1/x", "∫ x^2 dx = x^3/3 + C", "∫ (3x²+2x) dx = x^2(x+1) + c", "integrate cos(2x) = (1/2)sin(2x) + C", "∫ 1/x dx = ln|x| + C", "∫ x^2 dx from 0 to 3 = 9", "∫_0^1 x dx = 1/2",
    "det [1 2; 3 4] = -2", "det [[2,0,1],[1,3,2],[1,1,4]] = 18", "inverse [1 2; 3 4] = [-2 1; 1.5 -0.5]", "[1 2; 3 4] × [5 6; 7 8] = [19 22; 43 50]", "[1 2; 3 4] + [1 1; 1 1] = [2 3; 4 5]", "2[1 2; 3 4] = [2 4; 6 8]", "(2 + 3i)(1 - 2i) = 8 - i", "(3+4j)/(1-2j) = -1 + 2j", "|3 + 4i| = 5", "|1 + i| = 1.41", "conjugate of 3 - 2i = 3 + 2i", "2 + 3 x 4 = 14"];
  for (const line of right) assert.equal(pro(line).result, "right", `${line}: ${pro(line).rightAnswer ?? pro(line).reason}`);
  const wrong = {
    "2x + 3 = 11 → x = 7": "eq_sign", "4x = 12 → 8": "eq_took_away", "4x = 12 → 1/3": "eq_upside_down", "x² - 5x + 6 = 0 → x = 2": "one_root", "x² - 5x + 6 = 0 → -2 or -3": "root_signs", "2x² + 3x - 2 = 0 → 1 or -4": "only_over_two", "x + y = 5, x - y = 1 → x = 2, y = 3": "swapped_letters", "x + y = 5, x - y = 1 → x = 3, y = 1": "one_letter",
    "2^5 = 10": "times_power", "2^-3 = -8": "negative_power", "7^0 = 0": "zero_power", "2^3 × 2^4 = 2^12": "power_law", "2 + 3 × 4 = 20": "left_to_right", "log2(8) = 4": "log_divided", "log2(8) = 1/3": "log_flipped", "d/dx (x^3) = 3x^3": "power_kept", "d/dx (x^3) = x^2": "power_not_multiplied", "d/dx (x^2 + 5) = 2x + 5": "constant_kept", "d/dx sin(2x) = cos(2x)": "chain_missed", "d/dx cos(x) = sin(x)": "cos_sign",
    "∫ x^2 dx = x^3/3": "missing_c", "∫ x^2 dx = x^3 + C": "not_divided", "∫ sin(x) dx = cos(x) + C": "sin_sign", "∫ x^2 dx = 2x": "differentiated", "∫ 2x dx from 1 to 2 = 5": "limits_added", "∫ 2x dx from 1 to 2 = 4": "bottom_ignored", "∫ 2x dx from 1 to 2 = -3": "limits_reversed", "∫ 2x dx from 1 to 2 = 2": "not_integrated",
    "det [1 2; 3 4] = 10": "det_added", "det [1 2; 3 4] = 2": "det_reversed", "inverse [1 2; 3 4] = [4 -2; -3 1]": "inv_no_det", "[1 2; 3 4] × [5 6; 7 8] = [5 12; 21 32]": "mat_entries", "[1 2; 3 4] × [5 6; 7 8] = [23 34; 31 46]": "mat_order", "(2 + 3i)(1 - 2i) = -4 - i": "i_squared", "(2 + 3i)(1 - 2i) = 2 - 6i": "parts_only", "|3 + 4i| = 7": "mod_added", "|3 + 4i| = 25": "mod_no_root",
  };
  for (const [line, id] of Object.entries(wrong)) {
    assert.equal(pro(line).result, "wrong", line);
    assert.equal(pro(line).likelyMistakes[0]?.id, id, line);
  }
  // Close, but not right.
  for (const line of ["2^60 = 1152921504606846977", "1/3 + 1/3 + 1/3 = 0.99", "3x = 1 → x = 0.3", "x^2 - 2x - 1 = 0 → 2.42 or -0.41", "x^2 - 2x - 1 = 0 → 2.41 or 0.41", "2x = 1 → 0.51", "log2(5) = 2.33", "x^2 = 9 → 3 or -3 or 0"]) assert.equal(pro(line).result, "wrong", line);
});

test("an incomplete answer is nearly right, and no step repeats the question", () => {
  for (const line of ["x² - 5x + 6 = 0 → x = 2", "∫ x^2 dx = x^3/3"]) assert.match(pro(line).nearly, /missing/, line);
  for (const line of ["x² - 5x + 6 = 0 → x = 4", "∫ x^2 dx = x^3", "2x + 3 = 11 → x = 7"]) assert.equal(pro(line).nearly, undefined, line);
  const said = check({ sums: "x² - 5x + 6 = 0 → x = 2", level: "pro" });
  assert.match(said.tellVisitor, /nearly right: one solution is missing\. The full answer is x = 2 or x = 3\./);
  assert.equal(said.right, 0);
  assert.match(solve("3x + 5 = 20").steps[0], /^Put the x terms/);
  assert.match(solve("4x = 12").steps[0], /^Divide both sides by 4/);
  assert.match(solve("3(x - 2) = 2x + 5").steps[0], /^Collect/);
});

test("a practice answer gets the likely reason and the steps", () => {
  const r = checkAnswer("269 + 269", "528");
  assert.equal(r.likelyMistakes[0].id, "forgot_carry");
  assert.ok(r.steps.length > 1);
  assert.notDeepEqual(checkAnswer("269 + 269", "528", "medium").steps, r.steps);
  assert.deepEqual(checkAnswer("269 + 269", "620").likelyMistakes, []);
  assert.equal(checkAnswer("269 + 269", "538").result, "right");
  assert.equal(checkAnswer("269 + 269", "lots").result, "unreadable");
  assert.equal(checkAnswer("4x = 12", "x = 8", "pro").likelyMistakes[0].id, "eq_took_away");
});

test("the score line fits the number of sums and says what was not checked", () => {
  const known = [
    ["58 + 37 = 85", "beginner", "Not right yet. Let's look at it together."], ["58 + 37 = 95", "beginner", "All right! Well done!"], ["58 + 37 = 85", "pro", "Not right yet."],
    ["58 + 37 = 85\n1 + 1 = 2", "beginner", "1 out of 2 right. Let's look at the other one together."], ["58 + 37 = 85\n1 + 1 = 3", "beginner", "0 out of 2 right. Let's look at them together."],
    ["58 + 37 = 85\n1 + 1 = 3\n1 + 1 = 2", "beginner", "1 out of 3 right. Let's look at the others together."], ["58 + 37", "beginner", "1 worked out for you."],
    ["d/dx (x sin(x))", "pro", "1 I can't check yet."], ["d/dx (x^2)", "beginner", "1 for the Pro level."], ["hello", "beginner", "1 I couldn't read."], ["4 + 4 = eight", "pro", "1 I couldn't read."],
    ["x² - 5x + 6 = 0 → x = 2", "pro", "Nearly right."], ["x² - 5x + 6 = 0 → x = 2\n1 + 1 = 2", "pro", "1 out of 2 right. 1 nearly right."],
  ];
  for (const [text, level, line] of known) assert.equal(scoreLine(checkHomework(text, level), level), line, text);
  assert.match(check({ sums: "d/dx (x sin(x))", level: "pro" }).tellVisitor, /^I can't check "d\/dx \(x sin\(x\)\)"\./);
});

test("a question that code can't check, or that has two readings, is never answered", () => {
  for (const line of ["x^3 - x = 0", "x^2 - 5x + 6", "tan(x) = 1", "d/dx (x sin(x))", "d/dx tan(x)", "d/dx sin(x^2)", "∫ x e^x dx", "∫ ln(x) dx", "∫ 1/x^2 dx from -1 to 1", "1/2x = 3", "6/2(1+2) = 9", "27^2/3 = 9", "d/dx x^1/2", "x2 = 9", "e^x = 5", "sin(x) = 1", "1/x = 2", "x^2/x = 0", "√2 + 1", "(-8)^(1/2)", "0^0", "5 ÷ 0", "2 + 3 ÷ 0", "[1 2; 2 4]^-1", "[1 2; 3 4] × [1 2 3]", "det [1 2 3; 4 5 6]", "x + y = 5", "x + y = 2, 2x + 2y = 4", "x + y + z = 1", "x = x", "x = x + 1", "log2(-8)", "log2(0)", "prove that x = x", "factorise x^2 - 1", "hello", "a cat", "10^(10^10)", "9^999", "3x^2 dx", "|x| = 3", "2 > 1", "xy = 6"]) {
    const r = pro(line);
    assert.equal(r.result, "unreadable", `${line}: ${r.rightAnswer}`);
    assert.ok(r.reason.length > 10, line);
  }
});

test("Pro questions at the other levels ask for Pro, and ordinary sums do not change", () => {
  for (const level of ["beginner", "medium"]) {
    const r = checkHomework("x² - 5x + 6 = 0 → x = 2", level).results[0];
    assert.equal(r.result, "unreadable");
    assert.match(r.reason, /Press Pro/);
  }
  for (const id of Object.keys(SLIPS)) assert.ok(!Object.hasOwn(MISTAKES, id) && !Object.hasOwn(SKILLS, id) && !Object.hasOwn(PRO_SKILLS, id), id);
  assert.equal(pro("62 - 38 = 36").likelyMistakes[0].id, "smaller_from_larger");
});

test("one line can hold several questions, and a question is never cut in two", () => {
  assert.deepEqual(splitSums("x + y = 5, x - y = 1 → x = 3, y = 2"), ["x + y = 5, x - y = 1 → x = 3, y = 2"]);
  assert.deepEqual(splitSums("det [1 2; 3 4] = -2"), ["det [1 2; 3 4] = -2"]);
  assert.deepEqual(splitSums("2^5 = 32; 2^3 = 8"), ["2^5 = 32", "2^3 = 8"]);
  assert.deepEqual(splitSums("1 + 1 = 2, 2 + 2 = 4 and 3 + 3 = 6"), ["1 + 1 = 2", "2 + 2 = 4", "3 + 3 = 6"]);
});

test("every sum on a slip's sheet catches that slip", () => {
  for (const [id, [skill, name, tip]] of Object.entries(SLIPS)) {
    assert.ok(Object.hasOwn(PRO_SKILLS, skill) && name && tip, id);
    const made = sheet(id, 6, 3);
    assert.equal(made.sums.length, 6, id);
    for (const s of made.sums) {
      const problem = solve(s.question);
      assert.ok(catches(problem, id), `${id}: ${s.question}`);
      assert.equal(checkAnswer(s.question, s.answer, "pro").result, "right", `${id}: ${s.question} ${s.answer}`);
    }
  }
  for (const skill of Object.keys(PRO_SKILLS)) assert.equal(sheet(skill, 12, 1).sums.length, 12, skill);
});

test("a Pro question is found inside an ordinary message", () => {
  const known = {
    "Solve x^2 - 5x + 6 = 0": "Solve x^2 - 5x + 6 = 0",
    "I solved 2x + 3 = 11 and I got x = 7. What did I do wrong?": "2x + 3 = 11 → x = 7",
    "what is the derivative of x^3?": "what is the derivative of x^3",
    "Please check det [1 2; 3 4] = 10 for me": "det [1 2; 3 4] = 10",
    "x + y = 5, x - y = 1. I got x = 2, y = 3": "x + y = 5, x - y = 1 → x = 2, y = 3",
    "62 - 38. I got 36. Why?": "62 - 38 = 36",
    "what is seven times eight?": "7 × 8", "2 plus 3 times 4": "2 + 3 × 4", "what is 48 divided by 6": "48 ÷ 6",
    "what is twenty five times 3?": "", "one hundred plus 5": "",
    // Never part of a longer question.
    "what is x^2 + 3 + 4": "", "differentiate x^2 sin x": "", "integrate x^2 times e^x": "", "what is 5 + 3 y": "", "solve x^3 + 2x = 4": "", "tan 5 + 3": "",
  };
  for (const [message, sums] of Object.entries(known)) assert.equal(findProblem(message), sums, message);
});

test("the AI may only ask about the visitor's own numbers", () => {
  assert.ok(sameNumbers("7 × 8", "what is seven times eight"));
  assert.ok(sameNumbers("20% of 1250", "20% of 1,250"));
  assert.ok(!sameNumbers("d/dx (x^2 + 1)", "integrate x sin x"));
  assert.ok(!sameNumbers("62 - 38 = 24", "62 - 38 = 36"));
});

test("the chat gives the code's working, and says what it can't check", () => {
  const { tellVisitor, mistakes } = check({ sums: "2x + 3 = 11 → x = 7", level: "pro" });
  assert.match(tellVisitor, /2x \+ 3 = 11 → x = 7 is not right\. The right answer is x = 4\./);
  assert.deepEqual(mistakes, ["eq_sign"]);
  assert.match(check({ sums: "d/dx (x^3)", level: "pro" }).tellVisitor, /^d\/dx \(x³\) = 3x²\./);
  assert.match(check({ sums: "d/dx (x^3)" }).tellVisitor, /^This is a Pro question/);
  assert.equal(keepChecked("The answer is 42.", [], "integrate tan x", "pro"), cannotCheck("pro"));
  assert.deepEqual(likely(solve("4x = 12"), "zebra"), []);
});
