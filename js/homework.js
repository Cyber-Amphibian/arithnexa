// Checks a list of sums. The page, the assistant and other agent sites all call this.
import { diagnose, explain } from "./mistakes.js";
import { DANGER_REPLY, inDanger } from "./safe.js";
import { answer, mark, parse, steps } from "./sums.js";

export const MAX_SUMS = 20;

// One sum on each line, or several joined with ";", ", " or "and".
export function splitSums(text) {
  return String(text ?? "").split(/[\n;]+|,\s+|\s+and\s+/i).map((s) => s.trim()).filter(Boolean);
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
  if (error) return { written: line.slice(0, 80), result: "unreadable", reason: error };
  const out = { sum: sum.text, rightAnswer: answer(sum), steps: steps(sum, level) };
  if (!given) return { ...out, result: "solved" };
  const ok = mark(sum, given);
  if (ok === null) return { written: line.slice(0, 80), result: "unreadable", reason: "I can't read the answer. Write it as a number, like 12, 0.5, 3/4 or 3 r 2." };
  if (ok) return { ...out, given, result: "right" };
  const likely = diagnose(sum, given).map((id) => explain(id, sum, given, level));
  return { ...out, given, result: "wrong", likelyMistakes: likely };
}
