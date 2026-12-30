// Checks a list of sums. The page, the assistant and other agent sites all call this.
import { CantCheck, NEARLY, likely, solve } from "./advanced.js";
import { diagnose, explain } from "./mistakes.js";
import { DANGER_REPLY, inDanger } from "./safe.js";
import { answer, mark, parse, steps } from "./sums.js";

export const MAX_SUMS = 20;
export const PRO_TOPICS = "linear and quadratic equations, two equations with two letters, powers and roots, logs, order of operations, differentiation, integration, matrices up to 3 by 3, and complex numbers";
const PRO_HINT = "This is a Pro question. Press Pro, and I will check it and show the working.";

// A Pro question as {problem}, or {reason} when code can't check it.
export function advanced(line) {
  try {
    return { problem: solve(line) };
  } catch (error) {
    if (error instanceof CantCheck || error instanceof RangeError) return { reason: error.message };
    throw error;
  }
}

// One sum on each line, or several joined with ";", ", " or "and". Some Pro questions hold
// those marks themselves, such as "x + y = 5, x - y = 1" and "[1 2; 3 4]".
export function splitSums(text) {
  return String(text ?? "").split("\n").map((s) => s.trim()).filter(Boolean).flatMap((line) => {
    const pieces = line.split(/;+|,\s+|\s+and\s+/i).map((s) => s.trim()).filter(Boolean);
    if (pieces.length < 2 || pieces.every((p) => !parse(p).error)) return pieces;
    const all = advanced(line);
    if (all.problem || /[[∫]|\bd\s*\/\s*d[a-z]\b/.test(line)) return [line];
    if (pieces.every((p) => !parse(p).error || advanced(p).problem)) return pieces;
    return all.reason ? [line] : pieces;
  });
}

// Whether an answer to a practice question is right. null when it can't be read.
export function markAnswer(question, given) {
  const { sum, error } = parse(question);
  return error ? solve(question).mark(given) : mark(sum, given);
}

export function checkHomework(text, level = "beginner") {
  if (inDanger(text)) return { ok: false, danger: true, reason: DANGER_REPLY };
  const lines = splitSums(text);
  if (!lines.length) return { ok: false, reason: "Write a sum first, like this: 47 × 6 = 242." };
  if (lines.length > MAX_SUMS) return { ok: false, reason: `That is a lot of sums! Please check up to ${MAX_SUMS} at a time.` };
  const results = lines.map((line) => checkLine(line, level));
  const count = (r) => results.filter((x) => x.result === r).length;
  return { ok: true, right: count("right"), wrong: count("wrong"), solved: count("solved"), unreadable: count("unreadable"), results };
}

function checkLine(line, level) {
  const { sum, given, error } = parse(line);
  if (error) return checkPro(line, level, error);
  const out = { sum: sum.text, rightAnswer: answer(sum), steps: steps(sum, level) };
  if (!given) return { ...out, result: "solved" };
  const ok = mark(sum, given);
  if (ok === null) return { written: line.slice(0, 80), result: "unreadable", reason: "I can't read the answer. Write it as a number, like 12, 0.5, 3/4 or 3 r 2." };
  if (ok) return { ...out, given, result: "right" };
  const likely = diagnose(sum, given).map((id) => explain(id, sum, given, level));
  return { ...out, given, result: "wrong", likelyMistakes: likely };
}

function checkPro(line, level, error) {
  const unreadable = (reason, more) => ({ written: line.slice(0, 120), result: "unreadable", reason, ...more });
  const { problem, reason } = advanced(line);
  if (level !== "pro") return problem ? unreadable(PRO_HINT, { pro: true }) : unreadable(error);
  if (!problem) return unreadable(reason || (/0 groups/.test(error) && error) || `I can't check this one, and I won't guess. Pro can check ${PRO_TOPICS}.`);
  const { sum, given, link, answer: rightAnswer, steps: working } = problem;
  const out = { sum, link, rightAnswer, steps: working };
  if (!given) return { ...out, result: "solved" };
  const ok = problem.mark(given);
  if (ok === null) return unreadable(`I can't read that answer. The question itself comes to: ${rightAnswer}.`);
  if (ok) return { ...out, given, result: "right" };
  const likelyMistakes = likely(problem, given);
  const nearly = NEARLY[likelyMistakes[0]?.id];
  return { ...out, given, result: "wrong", likelyMistakes, ...(nearly ? { nearly } : {}) };
}
