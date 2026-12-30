// The three levels. The maths and the marking are the same at every level. Only the words
// change: Beginner is in mistakes.js and steps.js, Medium and Pro are here.
import { add, asFraction, decimal, div, fixed, mul, places, rat, sub } from "./number.js";
import { digit, lostCarry, place } from "./steps.js";

export const LEVELS = {
  beginner: { name: "Beginner", note: "Very easy words, one small step at a time." },
  medium: { name: "Medium", note: "School maths words and shorter steps." },
  pro: { name: "Pro", note: "Adult words, quick working and advanced maths." },
};
export const isLevel = (level) => Object.hasOwn(LEVELS, level);

const n = (x) => decimal(x);
const nums = (s) => [s.a.value.n, s.b.value.n];
const top = (x) => (x.bottom ? x.top : x.value.n);
const bottom = (x) => (x.bottom ? x.bottom : x.value.d);
const pairOf = (s) => [top(s.a), bottom(s.a), top(s.b), bottom(s.b)];
const abs = (a) => (a < 0n ? -a : a);
const gcd = (a, b) => (b ? gcd(b, a % b) : abs(a));
const big = (word) => word[0].toUpperCase() + word.slice(1);
const br = (x) => (x < 0n ? `(${x})` : `${x}`);

// The first column, from the ones, where a test on the two digits is true.
function at(s, test) {
  const [a, b] = nums(s);
  for (let i = 0; ; i++) if (test(digit(a, i), digit(b, i))) return { x: digit(a, i), y: digit(b, i), where: place(i), next: place(i + 1) };
}
function lost(s, given) {
  const { i, x, y, c, t } = lostCarry(...nums(s), given);
  return { sum: `${x} + ${y}${c ? " + 1" : ""}`, t, where: place(i), next: place(i + 1) };
}
const over = (x, y) => x + y > 9n;
const under = (x, y) => x < y;

// For each mistake: the reason at Medium, the tip at Medium, and the reason at Pro.
const WORDS = {
  forgot_carry: [
    (s, g) => { const { sum, t, where, next } = lost(s, g); return `In the ${where} column, ${sum} = ${t}. You wrote ${t % 10n} but did not carry the 1 to the ${next}.`; },
    "When a column makes 10 or more, write the ones digit and carry the 1 to the next column.",
    (s, g) => { const { sum, t, where, next } = lost(s, g); return `Carry dropped: ${sum} = ${t} in the ${where} column, and the 1 never reached the ${next}.`; }],
  wrote_whole_column: [
    (s) => { const { x, y, where } = at(s, over); return `In the ${where} column, ${x} + ${y} = ${x + y}. You wrote both digits in one column.`; },
    "Only one digit fits in each column. Carry the 1.",
    (s) => { const { x, y, where } = at(s, over); return `The full column total, ${x} + ${y} = ${x + y}, was written in the ${where} column instead of being carried.`; }],
  added_instead: [() => "You added the numbers, but the sign is a minus.", "Check the sign before you start.", () => "The numbers were added, not subtracted."],
  took_away_instead: [() => "You subtracted the numbers, but the sign is a plus.", "Check the sign before you start.", () => "The numbers were subtracted, not added."],
  smaller_from_larger: [
    (s) => { const { x, y, where } = at(s, under); return `In the ${where} column, you worked out ${y} - ${x} instead of ${x} - ${y}. The top digit is smaller, so you need to borrow.`; },
    "Always subtract the bottom digit from the top digit. If the top one is smaller, borrow 10 from the next column.",
    (s) => { const { x, y, where } = at(s, under); return `The digits were reversed in the ${where} column: ${y} - ${x} was used for ${x} - ${y}, so no borrowing took place.`; }],
  borrowed_not_reduced: [
    (s) => { const { where, next } = at(s, under); return `You borrowed for the ${where} column, but did not take 1 off the ${next} column.`; },
    "When you borrow, cross out the digit you borrowed from and write one less.",
    (s) => { const { where, next } = at(s, under); return `A 10 was borrowed for the ${where} column, but the ${next} column was not reduced by 1.`; }],
  added_not_times: [() => "You added the numbers, but the sign says multiply.", "Multiplying means equal groups: 4 × 3 = 3 + 3 + 3 + 3.", () => "The numbers were added, not multiplied."],
  forgot_times_carry: [
    (s) => { const { d, by, t, where, next } = carried(s); return `In the ${where} column, ${d} × ${by} = ${t}. You wrote ${t % 10n}, but did not add the carried ${t / 10n} to the ${next} column.`; },
    "Multiply first, then add the number you carried.",
    (s) => { const { d, by, t, where } = carried(s); return `Carry dropped: ${d} × ${by} = ${t} in the ${where} column, and the ${t / 10n} was never added on.`; }],
  missed_placeholder: [
    (s) => { const [a, b] = nums(s); const t = b / 10n; return `The ${t} in ${b} stands for ${t * 10n}. You multiplied by ${t}, so that row is ten times too small.`; },
    "Before you multiply by the tens digit, write a 0 in the ones column.",
    (s) => { const [a, b] = nums(s); const t = b / 10n; return `Place value lost in the second partial product: ${a} × ${t} = ${a * t} was used in place of ${a} × ${t * 10n} = ${a * t * 10n}.`; }],
  tables_slip: [(s, g, v) => `Your answer is ${n(gap(g, v))} away from the right one. That is one group too ${g.n * v.d < v.n * g.d ? "few" : "many"}.`, "Start from a times table fact you know, then add or subtract one group.", (s, g, v) => `The answer is out by exactly one multiple of ${n(gap(g, v))}.`],
  left_out_remainder: [
    (s) => { const [a, b] = nums(s); return `${a / b} is the right number of groups, but there is a remainder: ${a} - ${a / b * b} = ${a % b}.`; },
    "Multiply back to check. If you don't reach the first number, the gap is the remainder.",
    (s) => { const [a, b] = nums(s); return `The quotient is right, but the remainder is missing: ${a} = ${b} × ${a / b} + ${a % b}.`; }],
  times_not_share: [() => "You multiplied the numbers, but the sign says divide.", "Check the sign before you start.", () => "The numbers were multiplied, not divided."],
  group_slip: [(s, g) => { const [a, b] = nums(s); return `Multiply back to check: ${g.n} × ${b} = ${g.n * b}, not ${a}. You are one group out.`; }, "Your answer times the second number should give the first number.", (s, g) => { const [, b] = nums(s); return `The quotient is out by 1: ${g.n} × ${b} = ${g.n * b}.`; }],
  added_bottoms: [(s) => { const [, b, , d] = pairOf(s); return `You added the denominators: ${b} + ${d} = ${b + d}. The denominator gives the size of the parts, so it is never added.`; }, "Make the denominators equal, then add only the numerators.", () => "Numerators and denominators were both added. The denominator is a unit, so it does not add."],
  took_bottoms: [() => "You subtracted the denominators. The denominator gives the size of the parts, so it is never subtracted.", "Make the denominators equal, then subtract only the numerators.", () => "Numerators and denominators were both subtracted. The denominator is a unit, so it does not subtract."],
  tops_only: [(s) => { const [, b, , d] = pairOf(s); return `You added the numerators, but the denominators ${b} and ${d} are different, so the parts are not the same size.`; }, "Change both fractions to a common denominator first.", (s) => { const [, b, , d] = pairOf(s); return `The numerators were added without first using a common denominator for ${b} and ${d}.`; }],
  forgot_flip: [(s) => { const [, , c, d] = pairOf(s); return `You multiplied straight across. To divide by ${c}/${d}, multiply by ${d}/${c}.`; }, "Keep the first fraction, turn the second upside down, then multiply.", (s) => { const [, , c, d] = pairOf(s); return `The fractions were multiplied. Dividing by ${c}/${d} means multiplying by its reciprocal, ${d}/${c}.`; }],
  flipped_first: [(s) => { const [a, b, c, d] = pairOf(s); return `You turned ${a}/${b} upside down. It is the second fraction, ${c}/${d}, that must be turned.`; }, "Keep the first fraction as it is.", (s) => { const [a, b, c, d] = pairOf(s); return `The reciprocal was taken of the dividend, ${a}/${b}, instead of the divisor, ${c}/${d}.`; }],
  one_part_only: [(s) => `You divided by ${s.a.bottom} to find one part, but did not multiply by ${s.a.top}.`, "Divide by the denominator, then multiply by the numerator.", (s) => `Only 1/${s.a.bottom} was found. It still has to be multiplied by ${s.a.top}.`],
  shared_by_top: [(s) => `You divided by the numerator, ${s.a.top}. Divide by the denominator, ${s.a.bottom}.`, "Divide by the denominator, then multiply by the numerator.", () => "The roles of numerator and denominator were swapped."],
  divided_by_percent: [(s) => `You divided ${n(s.b.value)} by ${n(s.a.value)}. ${n(s.a.value)}% means ${n(s.a.value)} out of every 100.`, "Find 10% or 1% first, then multiply.", (s) => `${n(s.b.value)} was divided by ${n(s.a.value)}. The multiplier for ${n(s.a.value)}% is ${n(div(s.a.value, rat(100)))}.`],
  took_percent_away: [(s) => `You subtracted ${n(s.a.value)} as an ordinary number. ${n(s.a.value)}% means ${n(s.a.value)} out of every 100.`, "Find 10% or 1% first, then multiply.", (s) => `The percentage was subtracted as a plain number. The multiplier for ${n(s.a.value)}% is ${n(div(s.a.value, rat(100)))}.`],
  found_what_is_left: [(s) => `This is what is left after taking ${n(s.a.value)}% off ${n(s.b.value)}. The question asks for the ${n(s.a.value)}% itself.`, "Read the question again: the percentage, or what is left?", (s) => `This is the complement, ${n(sub(rat(100), s.a.value))}% of ${n(s.b.value)}.`],
  point_in_wrong_place: [(s, g, v) => `The digits are right, but the answer is ${size(g, v)}.`, "Estimate first. If your answer is far away, check the point and the zeros.", (s, g, v) => `Place value error: the answer is ${size(g, v)}.`],
  lined_up_right: [(s) => { const p = Math.max(places(s.a.value), places(s.b.value)); return `The decimal points were not lined up. Write ${fixed(s.a.value, p)} and ${fixed(s.b.value, p)} under each other.`; }, "Line up the points and fill empty places with 0.", () => "The numbers were aligned on their last digits, not on the decimal point."],
};
const gap = (g, v) => { const d = sub(g, v); return rat(abs(d.n), d.d); };
const size = (g, v) => { const r = div(g, v); return r.d === 1n ? `${r.n} times too big` : `${r.d} times too small`; };
function carried(s) {
  const [a, b] = nums(s);
  const [long, by] = a >= b ? [a, b] : [b, a];
  for (let i = 0; ; i++) if (digit(long, i) * by > 9n) return { d: digit(long, i), by, t: digit(long, i) * by, where: place(i), next: place(i + 1) };
}

// The reason and tip for a mistake at Medium or Pro. "right" is the sum's exact value.
export function reason(id, level, sum, given, right) {
  const [medium, tip, pro] = WORDS[id];
  return level === "medium" ? { why: medium(sum, given, right), tip } : { why: pro(sum, given, right), tip: "" };
}
export const tipFor = (id) => WORDS[id][1];

const answerOf = (a, b) => (a % b ? `${a / b} remainder ${a % b}` : `${a / b}`);
const split = (x) => String(x).split("").map((d, i, all) => BigInt(d) * 10n ** BigInt(all.length - 1 - i)).filter(Boolean);

const MEDIUM = {
  "+"(a, b) {
    const steps = [];
    let carry = 0n;
    const size = Math.max(String(a).length, String(b).length);
    for (let i = 0; i < size; i++) {
      const t = digit(a, i) + digit(b, i) + carry;
      steps.push(`${big(place(i))}: ${digit(a, i)} + ${digit(b, i)}${carry ? " + 1" : ""} = ${t}.${t > 9n && i < size - 1 ? ` Write ${t % 10n}, carry 1.` : ""}`);
      carry = t / 10n;
    }
    return steps;
  },
  "-"(a, b) {
    if (a < b) return [`${b} is bigger than ${a}, so the answer is negative.`, `${b} - ${a} = ${b - a}.`];
    const now = String(a).split("").reverse().map(BigInt);
    return now.map((_, i) => {
      const bottomDigit = digit(b, i);
      let say = `${big(place(i))}: `;
      if (now[i] < bottomDigit) {
        let from = i + 1;
        while (now[from] === 0n) from++;
        say += `${now[i]} is less than ${bottomDigit}, so borrow from the ${place(from)}${from > i + 1 ? ". Each 0 on the way becomes 9" : ""}. `;
        now[from] -= 1n;
        for (let k = i + 1; k < from; k++) now[k] = 9n;
        now[i] += 10n;
      }
      return `${say}${now[i]} - ${bottomDigit} = ${now[i] - bottomDigit}.`;
    });
  },
  "×"(a, b) {
    const [long, short] = split(a).length >= split(b).length ? [a, b] : [b, a];
    const parts = split(long);
    if (parts.length < 2) return [];
    return [`Split ${long} into ${parts.join(" + ")}.`, ...parts.map((p) => `${p} × ${short} = ${p * short}.`), `Add them: ${parts.map((p) => p * short).join(" + ")} = ${a * b}.`];
  },
  "÷"(a, b) {
    const steps = [`${b} × ${a / b} = ${b * (a / b)}.`];
    if (a % b) steps.push(`${a} - ${b * (a / b)} = ${a % b}, so the remainder is ${a % b}.`);
    return steps;
  },
};

function fractions(sum, result, pro) {
  const [a, b, c, d] = pairOf(sum);
  const steps = [];
  for (const x of [sum.a, sum.b]) if (x.kind === "mixed") steps.push(`Write ${shown(x)} as ${x.top}/${x.bottom}.`);
  const end = (t, u) => (gcd(t, u) > 1n && t ? ` Divide top and bottom by ${gcd(t, u)}: ${asFraction(result)}.` : "");
  if (sum.type === "+" || sum.type === "-") {
    const lcm = (b * d) / gcd(b, d);
    const [x, y] = [a * (lcm / b), c * (lcm / d)];
    const t = sum.type === "+" ? x + y : x - y;
    if (pro) return [...steps, `Common denominator ${lcm}: (${br(x)} ${sum.type} ${br(y)}) ÷ ${lcm} = ${t}/${lcm}.${end(t, lcm)}`];
    if (b !== d) steps.push(`The lowest common denominator of ${b} and ${d} is ${lcm}.`, `${a}/${b} = ${x}/${lcm} and ${c}/${d} = ${y}/${lcm}.`);
    else steps.push(`The denominators are the same, so keep ${b}.`);
    return [...steps, `${sum.type === "+" ? "Add" : "Subtract"} the numerators: ${x} ${sum.type} ${y} = ${t}. That gives ${t}/${lcm}.${end(t, lcm)}`];
  }
  const [t, u, x, y] = sum.type === "×" ? [a * c, b * d, c, d] : [a * d, b * c, d, c];
  if (sum.type === "÷") steps.push(pro ? `Multiply by the reciprocal of ${c}/${d}.` : `Turn the second fraction upside down and multiply: ${a}/${b} × ${d}/${c}.`);
  return [...steps, pro ? `(${br(a)} × ${br(x)}) ÷ (${br(b)} × ${br(y)}) = ${t}/${u}.${end(t, u)}` : `Numerators: ${a} × ${x} = ${t}. Denominators: ${b} × ${y} = ${u}. That gives ${t}/${u}.${end(t, u)}`];
}
function shown(x) {
  const t = abs(x.top);
  return `${x.top < 0n ? "-" : ""}${t / x.bottom} ${t % x.bottom}/${x.bottom}`;
}

function points(sum, result, pro) {
  const [a, b] = [sum.a.value, sum.b.value];
  const [pa, pb] = [Math.max(places(a), 0), Math.max(places(b), 0)];
  const p = Math.max(pa, pb);
  const up = (r, k) => (r.n * 10n ** BigInt(k)) / r.d;
  if (sum.type === "+" || sum.type === "-") return pro ? [] : [`Line up the decimal points: ${fixed(a, p)} and ${fixed(b, p)}.`, `${fixed(a, p)} ${sum.type} ${b.n < 0n ? `(${fixed(b, p)})` : fixed(b, p)} = ${fixed(result, p)}.`];
  if (sum.type === "×") return [`Ignore the points: ${up(a, pa)} × ${br(up(b, pb))} = ${up(a, pa) * up(b, pb)}.`, `The numbers have ${pa + pb} decimal place${pa + pb === 1 ? "" : "s"} in total, so the answer is ${fixed(result, pa + pb)}.`];
  return [`Multiply both numbers by ${10n ** BigInt(p)}: ${up(a, p)} ÷ ${br(up(b, p))} = ${n(result)}.`];
}

const PRO = {
  "+": (a, b) => (a > 9n && b > 9n ? [`(${a / 10n * 10n} + ${b / 10n * 10n}) + (${a % 10n} + ${b % 10n}) = ${(a / 10n + b / 10n) * 10n} + ${a % 10n + b % 10n} = ${a + b}.`] : []),
  "-": (a, b) => { const up = (b / 10n + 1n) * 10n; return b > 9n && b % 10n && a > up ? [`${a} - ${up} + ${up - b} = ${a - up} + ${up - b} = ${a - b}.`] : []; },
  "×": (a, b) => { const [long, short] = split(a).length >= split(b).length ? [a, b] : [b, a]; const parts = split(long); return parts.length < 2 ? [] : [`(${parts.join(" + ")}) × ${short} = ${parts.map((p) => p * short).join(" + ")} = ${a * b}.`]; },
  "÷": (a, b) => (a % b ? [`${a} = ${b} × ${a / b} + ${a % b}.`] : [`${b} × ${a / b} = ${a}.`]),
};

// Worked steps at Medium or Pro. The last step is always the answer.
export function shortSteps(sum, result, level) {
  const pro = level === "pro";
  const [x, y] = [sum.a.value, sum.b.value];
  const whole = sum.a.kind === "whole" && sum.b.kind === "whole";
  let list;
  let end = sum.style === "fraction" ? asFraction(result) : n(result);
  if (sum.type === "part") {
    const { top: t, bottom: u } = sum.a;
    list = pro ? [`(${t} × ${n(y)}) ÷ ${u} = ${n(mul(rat(t), y))} ÷ ${u} = ${n(result)}.`] : [`Divide by the denominator: ${n(y)} ÷ ${u} = ${n(div(y, rat(u)))}.`, `Multiply by the numerator: ${t} × ${n(div(y, rat(u)))} = ${n(result)}.`];
  } else if (sum.type === "percent") {
    const m = div(x, rat(100));
    list = pro ? [`${n(m)} × ${n(y)} = ${n(result)}.`] : [`1% of ${n(y)} is ${n(y)} ÷ 100 = ${n(div(y, rat(100)))}.`, `${n(x)}% is ${n(x)} × ${n(div(y, rat(100)))} = ${n(result)}.`];
  } else if (sum.style === "fraction") list = fractions(sum, result, pro);
  else if (!whole) list = points(sum, result, pro);
  else if (x.n < 0n || y.n < 0n) list = signs(sum);
  else {
    list = (pro ? PRO : MEDIUM)[sum.type](x.n, y.n);
    if (sum.type === "÷") end = `${answerOf(x.n, y.n)}${result.d !== 1n && places(result) >= 0 ? `, or ${n(result)}` : ""}`;
  }
  return [...list, `So ${sum.text} = ${end}.`];
}

function signs(sum) {
  const [a, b] = nums(sum);
  if (sum.type === "-" && b < 0n) return [`Subtracting a negative is adding: ${a} + ${-b} = ${a - b}.`];
  if (sum.type === "+" && b < 0n) return [`Adding a negative is subtracting: ${a} - ${-b} = ${a + b}.`];
  if (sum.type === "+" || sum.type === "-") return [`Start at ${a} on the number line and move ${b} to the ${sum.type === "+" ? "right" : "left"}.`];
  return [a < 0n === b < 0n ? "The signs are the same, so the answer is positive." : "The signs are different, so the answer is negative (or 0)."];
}
