// Reads a written sum and works it out exactly. Plain code, no AI.
import { add, asFraction, decimal, div, mul, places, rat, read, same, sub } from "./number.js";
import { shortSteps } from "./levels.js";
import { worked } from "./steps.js";

const NUM = String.raw`-?(?:\d+ \d+\/\d+|\d+\/\d+|[₦$£€]?(?:\d[\d,]*)?\.?\d+)`;
const BASIC = new RegExp(`^(${NUM})\\s*(\\+|-|−|–|×|x|\\*|÷|:|/)\\s*(${NUM})$`, "i");
const SPACED = new RegExp(`^(${NUM})\\s+/\\s+(${NUM})$`);
const PART = /^(\d+)\s*\/\s*(\d+)\s*of\s*[₦$£€]?([\d,]+(?:\.\d+)?)$/i;
const PERCENT = /^(\d+(?:\.\d+)?)\s*%\s*of\s*[₦$£€]?([\d,]+(?:\.\d+)?)$/i;
const SIGN = { "+": "+", "-": "-", "−": "-", "–": "-", "×": "×", x: "×", X: "×", "*": "×", "÷": "÷", ":": "÷", "/": "÷" };

export const show = (r, like) => (like === "fraction" ? asFraction(r) : decimal(r));

// Turn one line such as "47 × 6 = 242" into {sum, given}. Returns {error} when unclear.
export function parse(line) {
  const text = String(line ?? "").replace(/\s+/g, " ").replace(/^\s*(?:\(?\d{1,2}[).]|[a-z][).]|[-•])\s+/i, "").replace(/\s*\?+\s*$/, "").trim();
  if (!text) return { error: "There is nothing on this line." };
  if (text.length > 80) return { error: "This line is too long for me. Please write one sum on each line." };
  const parts = text.split("=");
  if (parts.length > 2) return { error: "Please write one sum and one answer on each line, like this: 47 × 6 = 282." };
  const left = parts[0].trim();
  const given = (parts[1] || "").trim();
  let m = left.match(PERCENT);
  let sum = null;
  if (m) {
    sum = { type: "percent", a: read(m[1]), b: read(m[2]) };
  } else if ((m = left.match(PART))) {
    sum = { type: "part", a: read(`${m[1]}/${m[2]}`), b: read(m[3]) };
  } else if ((m = left.match(SPACED))) {
    sum = { type: "÷", a: read(m[1]), b: read(m[2]) };
  } else if ((m = left.match(BASIC))) {
    sum = { type: SIGN[m[2]], a: read(m[1]), b: read(m[3]) };
  }
  if (!sum || !sum.a || !sum.b) return { error: "I can't read this one yet. Try writing it like one of these: 47 × 6 = 242, or 3/8 + 2/8 = 5/8, or 2/3 of 24 = 16, or 20% of 60 = 12." };
  if (sum.type === "÷" && sum.b.value.n === 0n) return { error: "We can't share something into 0 groups, so this sum has no answer." };
  sum.style = /fraction|mixed/.test(sum.a.kind + sum.b.kind) && sum.type !== "part" ? "fraction" : "decimal";
  sum.text = sum.type === "percent" ? `${decimal(sum.a.value)}% of ${decimal(sum.b.value)}`
    : sum.type === "part" ? `${written(sum.a)} of ${decimal(sum.b.value)}`
      : `${written(sum.a)} ${sum.type} ${written(sum.b)}`;
  return { sum, given };
}

export function written(x) {
  if (x.kind === "fraction") return `${x.top}/${x.bottom}`;
  if (x.kind === "mixed") {
    const t = x.top < 0n ? -x.top : x.top;
    return `${x.top < 0n ? "-" : ""}${t / x.bottom} ${t % x.bottom}/${x.bottom}`;
  }
  return decimal(x.value);
}

export function value(sum) {
  const [a, b] = [sum.a.value, sum.b.value];
  switch (sum.type) {
    case "+": return add(a, b);
    case "-": return sub(a, b);
    case "×": case "part": return mul(a, b);
    case "÷": return div(a, b);
    default: return mul(rat(a.n, a.d * 100n), b);
  }
}

const whole = (sum) => sum.a.kind === "whole" && sum.b.kind === "whole" && sum.a.value.n >= 0n && sum.b.value.n >= 0n;

// The right answer as a child would write it. Whole divisions that don't come out give
// both forms, such as "3 remainder 2 (or 3.4)".
export function answer(sum) {
  const v = value(sum);
  if (sum.type === "÷" && whole(sum) && v.d !== 1n) {
    const [a, b] = [sum.a.value.n, sum.b.value.n];
    const tail = places(v) < 0 ? "" : ` (or ${decimal(v)})`;
    return `${a / b} remainder ${a % b}${tail}`;
  }
  return show(v, sum.style);
}

// Mark a written answer: true, false, or null when it can't be read.
export function mark(sum, given) {
  const r = String(given).match(/^([\d,]+)\s*(?:r|rem|remainder)\.?\s*(\d+)$/i);
  if (r && sum.type === "÷" && whole(sum)) {
    const q = read(r[1]);
    return q !== null && q.value.n === sum.a.value.n / sum.b.value.n && BigInt(r[2]) === sum.a.value.n % sum.b.value.n;
  }
  const got = read(given);
  return got === null ? null : same(got.value, value(sum));
}

// How to do the sum, one small step at a time.
export const steps = (sum, level = "beginner") => (level === "beginner" ? worked(sum, value(sum), written) : shortSteps(sum, value(sum), level));
