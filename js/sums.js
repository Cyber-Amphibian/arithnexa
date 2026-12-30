// Reads a written sum, works it out exactly and shows the steps. Plain code, no AI.
import { add, asFraction, decimal, div, mul, places, rat, read, same, sub } from "./number.js";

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
  if (!text) return { error: "This line is empty." };
  if (text.length > 80) return { error: "This line is too long. Write one sum on each line." };
  const parts = text.split("=");
  if (parts.length > 2) return { error: "Write one sum and one answer on each line, such as 47 × 6 = 282." };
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
  if (!sum || !sum.a || !sum.b) return { error: "I can't read this one. Write it like 47 × 6 = 242, 3/8 + 2/8 = 5/8, 2/3 of 24 = 16 or 20% of 60 = 12." };
  if (sum.type === "÷" && sum.b.value.n === 0n) return { error: "A number can't be divided by zero." };
  sum.style = /fraction|mixed/.test(sum.a.kind + sum.b.kind) && sum.type !== "part" ? "fraction" : "decimal";
  sum.text = sum.type === "percent" ? `${decimal(sum.a.value)}% of ${decimal(sum.b.value)}`
    : sum.type === "part" ? `${written(sum.a)} of ${decimal(sum.b.value)}`
      : `${written(sum.a)} ${sum.type} ${written(sum.b)}`;
  return { sum, given };
}

function written(x) {
  if (x.kind === "fraction") return `${x.top}/${x.bottom}`;
  if (x.kind === "mixed") return `${x.top / x.bottom} ${x.top % x.bottom}/${x.bottom}`;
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
// both forms, such as "3 r 2 (or 3.4)".
export function answer(sum) {
  const v = value(sum);
  if (sum.type === "÷" && whole(sum) && v.d !== 1n) {
    const [a, b] = [sum.a.value.n, sum.b.value.n];
    const tail = places(v) < 0 ? "" : ` (or ${decimal(v)})`;
    return `${a / b} r ${a % b}${tail}`;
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

const COLUMN = ["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands", "millions"];
const column = (i) => COLUMN[i] || `column ${i + 1}`;
const digit = (n, i) => (n / 10n ** BigInt(i)) % 10n;

function addSteps(a, b) {
  const steps = [];
  let carry = 0n;
  const size = Math.max(String(a).length, String(b).length);
  for (let i = 0; i < size; i++) {
    const t = digit(a, i) + digit(b, i) + carry;
    const extra = carry ? ` + ${carry} carried` : "";
    const last = i === size - 1;
    const next = t > 9n && !last ? ` Write ${t % 10n}, carry 1.` : "";
    steps.push(`${column(i)}: ${digit(a, i)} + ${digit(b, i)}${extra} = ${t}.${next}`);
    carry = last ? 0n : t / 10n;
  }
  steps.push(`So ${a} + ${b} = ${a + b}.`);
  return steps;
}

function subSteps(a, b) {
  if (a < b) return [`${b} is bigger than ${a}, so the answer is below zero.`, `${b} - ${a} = ${b - a}.`, `So ${a} - ${b} = ${a - b}.`];
  const steps = [];
  let borrow = 0n;
  for (let i = 0; i < String(a).length; i++) {
    const top = digit(a, i) - borrow;
    const bottom = digit(b, i);
    const lent = borrow ? ` (${digit(a, i)} lent 1)` : "";
    if (top < bottom) {
      steps.push(`${column(i)}: ${top}${lent} is less than ${bottom}, so borrow 10. ${top + 10n} - ${bottom} = ${top + 10n - bottom}.`);
      borrow = 1n;
    } else {
      steps.push(`${column(i)}: ${top}${lent} - ${bottom} = ${top - bottom}.`);
      borrow = 0n;
    }
  }
  steps.push(`So ${a} - ${b} = ${a - b}.`);
  return steps;
}

function timesSteps(a, b) {
  // Split the number with more digits, and multiply each piece by the other.
  const [big, small] = String(a).length >= String(b).length ? [a, b] : [b, a];
  const pieces = [];
  for (let i = String(big).length - 1; i >= 0; i--) {
    const piece = digit(big, i) * 10n ** BigInt(i);
    if (piece) pieces.push(piece);
  }
  if (pieces.length < 2) return [`${a} × ${b} = ${a * b}.`];
  return [
    `Split ${big} into ${pieces.join(" + ")}.`,
    ...pieces.map((p) => `${p} × ${small} = ${p * small}.`),
    `Add them: ${pieces.map((p) => p * small).join(" + ")} = ${a * b}.`,
  ];
}

function shareSteps(a, b) {
  const q = a / b;
  const left = a % b;
  const steps = [`Ask: how many ${b}s fit into ${a}?`, `${b} × ${q} = ${b * q}.`];
  if (left) steps.push(`${a} - ${b * q} = ${left}, so ${left} is left over.`, `${b} × ${q + 1n} = ${b * (q + 1n)} would be too big.`);
  steps.push(`So ${a} ÷ ${b} = ${answerOf(a, b)}.`);
  return steps;
}
const answerOf = (a, b) => (a % b ? `${a / b} remainder ${a % b}` : `${a / b}`);

const topOf = (x) => (x.bottom ? x.top : x.value.n);
const bottomOf = (x) => (x.bottom ? x.bottom : x.value.d);

function fractionSteps(sum) {
  const [n1, d1, n2, d2] = [topOf(sum.a), bottomOf(sum.a), topOf(sum.b), bottomOf(sum.b)];
  const steps = [];
  for (const x of [sum.a, sum.b]) {
    if (x.kind === "mixed") steps.push(`Write ${written(x)} as ${x.top}/${x.bottom}.`);
    if (x.kind === "whole") steps.push(`Write ${x.value.n} as ${x.value.n}/1.`);
  }
  const finish = (n, d) => {
    const r = rat(n, d);
    return asFraction(r) === `${n}/${d}` ? `The answer is ${n}/${d}.` : `${n}/${d} is the same as ${asFraction(r)}.`;
  };
  if (sum.type === "+" || sum.type === "-") {
    let [x, y, d] = [n1, n2, d1];
    if (d1 === d2) {
      steps.push(`The bottom numbers are the same, so keep ${d1}.`);
    } else {
      const lcm = (d1 * d2) / gcdOf(d1, d2);
      d = lcm;
      x = n1 * (lcm / d1);
      y = n2 * (lcm / d2);
      steps.push(`Make the bottom numbers the same. Both ${d1} and ${d2} go into ${lcm}.`, `${n1}/${d1} = ${x}/${lcm} and ${n2}/${d2} = ${y}/${lcm}.`);
    }
    const t = sum.type === "+" ? x + y : x - y;
    steps.push(`${sum.type === "+" ? "Add" : "Take away"} the top numbers: ${x} ${sum.type} ${y} = ${t}.`, finish(t, d));
    return steps;
  }
  if (sum.type === "×") {
    return [...steps, `Multiply the top numbers: ${n1} × ${n2} = ${n1 * n2}.`, `Multiply the bottom numbers: ${d1} × ${d2} = ${d1 * d2}.`, finish(n1 * n2, d1 * d2)];
  }
  return [...steps, `Turn the second fraction upside down: ${n2}/${d2} becomes ${d2}/${n2}.`, `Now multiply: ${n1} × ${d2} = ${n1 * d2} and ${d1} × ${n2} = ${d1 * n2}.`, finish(n1 * d2, d1 * n2)];
}
const gcdOf = (a, b) => (b ? gcdOf(b, a % b) : a);

function decimalSteps(sum) {
  const [a, b] = [sum.a.value, sum.b.value];
  const [pa, pb] = [Math.max(places(a), 0), Math.max(places(b), 0)];
  const result = decimal(value(sum));
  const big = (r, p) => (r.n * 10n ** BigInt(p)) / r.d;
  if (sum.type === "+" || sum.type === "-") {
    const p = Math.max(pa, pb);
    const pad = (r) => { const s = decimal(r); const [w, f = ""] = s.split("."); return `${w}.${f.padEnd(p, "0")}`; };
    return [`Line up the decimal points: ${pad(a)} and ${pad(b)}.`, `${pad(a)} ${sum.type} ${pad(b)} = ${result}.`];
  }
  if (sum.type === "×") {
    const [x, y] = [big(a, pa), big(b, pb)];
    return [`Leave out the points: ${x} × ${y} = ${x * y}.`, `The numbers have ${pa + pb} decimal place${pa + pb === 1 ? "" : "s"} in total, so put the point back that many places from the right.`, `So the answer is ${result}.`];
  }
  const p = Math.max(pa, pb);
  return [`Multiply both numbers by ${10n ** BigInt(p)} to remove the points: ${big(a, p)} ÷ ${big(b, p)}.`, `So the answer is ${result}.`];
}

// Worked steps for a sum, as short sentences.
export function steps(sum) {
  const [a, b] = [sum.a.value, sum.b.value];
  if (sum.type === "part") {
    const one = div(b, rat(sum.a.bottom));
    return [`Share ${decimal(b)} into ${sum.a.bottom} equal parts: ${decimal(b)} ÷ ${sum.a.bottom} = ${decimal(one)}.`, `Take ${sum.a.top} of the parts: ${sum.a.top} × ${decimal(one)} = ${decimal(value(sum))}.`];
  }
  if (sum.type === "percent") {
    const one = mul(b, rat(1n, 100n));
    return [`1% of ${decimal(b)} is ${decimal(b)} ÷ 100 = ${decimal(one)}.`, `${decimal(a)}% is ${decimal(a)} × ${decimal(one)} = ${decimal(value(sum))}.`];
  }
  let list;
  if (sum.style === "fraction") list = fractionSteps(sum);
  else if (!whole(sum)) list = decimalSteps(sum);
  else list = { "+": addSteps, "-": subSteps, "×": timesSteps, "÷": shareSteps }[sum.type](a.n, b.n);
  return list.map((s) => s[0].toUpperCase() + s.slice(1));
}
