// Finds the likely reason a wrong answer is wrong. Each mistake is a rule that children
// really follow, written as code: "what would I get if I always forgot to carry?" When the
// child's answer equals what a wrong rule gives, that rule is the likely mistake.
import { add, div, mul, places, rat, read, same, sub } from "./number.js";
import { value } from "./sums.js";

const digits = (n) => String(n).split("").reverse().map(BigInt);
const fromColumns = (list) => BigInt([...list].reverse().join(""));
const isWhole = (s) => s.style === "decimal" && s.a.kind === "whole" && s.b.kind === "whole" && s.a.value.n >= 0n && s.b.value.n >= 0n;
const top = (x) => (x.bottom ? x.top : x.value.n);
const bottom = (x) => (x.bottom ? x.bottom : x.value.d);
const int = (n) => (n === null || n === undefined ? null : rat(n));

function columns(a, b, each) {
  const [x, y] = [digits(a), digits(b)];
  const out = [];
  for (let i = 0; i < Math.max(x.length, y.length); i++) out.push(each(x[i] ?? 0n, y[i] ?? 0n));
  return out;
}

const whole = (type, f) => (s) => (s.type === type && isWhole(s) ? int(f(s.a.value.n, s.b.value.n)) : null);
const frac = (type, f) => (s) => (s.type === type && s.style === "fraction" ? f(top(s.a), bottom(s.a), top(s.b), bottom(s.b)) : null);
const safe = (n, d) => (d ? rat(n, d) : null);

// skill: the kind of practice that helps. wrong(sum): what the mistake gives, or null.
// Order matters: the first match is shown as the likely reason.
export const MISTAKES = {
  forgot_carry: {
    skill: "add", name: "Forgot to carry",
    why: "A column added up to 10 or more, but the extra ten was not added to the next column.",
    tip: "When a column makes 10 or more, write the ones digit and carry the 1 to the next column on the left.",
    wrong: whole("+", (a, b) => fromColumns(columns(a, b, (x, y) => (x + y) % 10n))),
  },
  wrote_whole_column: {
    skill: "add", name: "Wrote both digits in one column",
    why: "A column added up to 10 or more, and both digits were written down side by side.",
    tip: "Only one digit fits in each column. Write the ones digit and carry the 1.",
    wrong: whole("+", (a, b) => fromColumns(columns(a, b, (x, y) => x + y))),
  },
  added_instead: {
    skill: "subtract", name: "Added instead of taking away",
    why: "The two numbers were added, but the sign is a minus.",
    tip: "Circle the sign before you start.",
    wrong: (s) => (s.type === "-" ? add(s.a.value, s.b.value) : null),
  },
  took_away_instead: {
    skill: "add", name: "Took away instead of adding",
    why: "The two numbers were taken away, but the sign is a plus.",
    tip: "Circle the sign before you start.",
    wrong: (s) => (s.type === "+" ? sub(s.a.value, s.b.value) : null),
  },
  smaller_from_larger: {
    skill: "subtract", name: "Took the smaller digit from the bigger one",
    why: "In a column where the top digit was smaller, the digits were swapped instead of borrowing.",
    tip: "Always take the bottom digit from the top digit. If the top one is too small, borrow 10 from the next column.",
    wrong: whole("-", (a, b) => (a >= b ? fromColumns(columns(a, b, (x, y) => (x > y ? x - y : y - x))) : null)),
  },
  borrowed_not_reduced: {
    skill: "subtract", name: "Borrowed, but did not lower the next digit",
    why: "Ten was borrowed, but the column it came from was not made one smaller.",
    tip: "When you borrow, cross out the digit you borrowed from and write one less.",
    wrong: whole("-", (a, b) => (a >= b ? fromColumns(columns(a, b, (x, y) => (x >= y ? x - y : x + 10n - y))) : null)),
  },
  added_not_times: {
    skill: "multiply", name: "Added instead of multiplying",
    why: "The two numbers were added, but the sign says multiply.",
    tip: "Multiplying means equal groups. 4 × 3 is 4 + 4 + 4, not 4 + 3.",
    wrong: (s) => (s.type === "×" ? add(s.a.value, s.b.value) : null),
  },
  forgot_times_carry: {
    skill: "multiply", name: "Forgot to add the carried number when multiplying",
    why: "Each digit was multiplied, but the carried number was not added to the next column.",
    tip: "Write the carried number small above the next digit, multiply first, then add it.",
    wrong: whole("×", (a, b) => {
      const [big, one] = a >= b ? [a, b] : [b, a];
      return one > 9n || big < 10n ? null : fromColumns(digits(big).map((d, i, all) => (i === all.length - 1 ? d * one : (d * one) % 10n)));
    }),
  },
  missed_placeholder: {
    skill: "long_multiply", name: "Missed the zero in the second row",
    why: "The tens digit was multiplied as if it were ones, so that row is ten times too small.",
    tip: "Before you multiply by the tens digit, write a 0 in the ones column.",
    wrong: whole("×", (a, b) => (a > 9n && b > 9n && b < 100n ? a * (b % 10n) + a * (b / 10n) : null)),
  },
  tables_slip: {
    skill: "multiply", name: "One group too many or too few",
    why: "The answer is one group away from the right one.",
    tip: "Check with a fact you know, then add or take away one group.",
    wrong: whole("×", () => null),
    also: (s) => (s.type === "×" && isWhole(s) ? [add(value(s), s.a.value), sub(value(s), s.a.value), add(value(s), s.b.value), sub(value(s), s.b.value)] : []),
  },
  left_out_remainder: {
    skill: "divide", name: "Left out the remainder",
    why: "The groups are right, but the amount left over is missing.",
    tip: "Multiply back to check. If you don't reach the first number, the gap is the remainder.",
    wrong: whole("÷", (a, b) => (a % b ? a / b : null)),
  },
  times_not_share: {
    skill: "divide", name: "Multiplied instead of dividing",
    why: "The two numbers were multiplied, but the sign says divide.",
    tip: "Dividing shares into equal groups, so with whole numbers the answer is not bigger than the first number.",
    wrong: whole("÷", (a, b) => a * b),
  },
  group_slip: {
    skill: "divide", name: "One group too many or too few",
    why: "The answer is one away from the right number of groups.",
    tip: "Multiply back to check: your answer times the second number should give the first number.",
    wrong: () => null,
    also: (s) => (s.type === "÷" && isWhole(s) && s.a.value.n % s.b.value.n === 0n ? [add(value(s), rat(1)), sub(value(s), rat(1))] : []),
  },
  added_bottoms: {
    skill: "add_fractions", name: "Added the bottom numbers too",
    why: "The top numbers and the bottom numbers were both added.",
    tip: "The bottom number only says how big each part is. Make the parts the same size, then add the tops only.",
    wrong: frac("+", (a, b, c, d) => safe(a + c, b + d)),
  },
  took_bottoms: {
    skill: "subtract_fractions", name: "Took away the bottom numbers too",
    why: "The top numbers and the bottom numbers were both taken away.",
    tip: "The bottom number only says how big each part is. Make the parts the same size, then take away the tops only.",
    wrong: frac("-", (a, b, c, d) => safe(a - c, b - d)),
  },
  tops_only: {
    skill: "add_fractions", name: "Did not make the parts the same size",
    why: "The top numbers were added, but the bottom numbers were different and were not changed first.",
    tip: "Find a number both bottoms go into, change both fractions, then add the tops.",
    wrong: frac("+", (a, b, c, d) => (b === d ? null : rat(a + c, b > d ? b : d))),
    also: (s) => (s.type === "+" && s.style === "fraction" && bottom(s.a) !== bottom(s.b) ? [rat(top(s.a) + top(s.b), bottom(s.a)), rat(top(s.a) + top(s.b), bottom(s.b)), rat(top(s.a) + top(s.b), bottom(s.a) * bottom(s.b))] : []),
  },
  forgot_flip: {
    skill: "divide_fractions", name: "Did not turn the second fraction upside down",
    why: "The fractions were multiplied straight across.",
    tip: "To divide by a fraction, turn the second one upside down, then multiply.",
    wrong: frac("÷", (a, b, c, d) => rat(a * c, b * d)),
  },
  flipped_first: {
    skill: "divide_fractions", name: "Turned the wrong fraction upside down",
    why: "The first fraction was turned upside down instead of the second.",
    tip: "Keep the first fraction as it is. Turn only the second one upside down.",
    wrong: frac("÷", (a, b, c, d) => safe(b * c, a * d)),
  },
  one_part_only: {
    skill: "fraction_of", name: "Found only one part",
    why: "The number was shared into equal parts, but only one part was taken.",
    tip: "The bottom number says how many parts to make. The top number says how many to take.",
    wrong: (s) => (s.type === "part" ? div(s.b.value, rat(s.a.bottom)) : null),
  },
  shared_by_top: {
    skill: "fraction_of", name: "Shared by the top number",
    why: "The number was divided by the top of the fraction instead of the bottom.",
    tip: "Divide by the bottom number first, then multiply by the top number.",
    wrong: (s) => (s.type === "part" && s.a.top ? div(s.b.value, rat(s.a.top)) : null),
    also: (s) => (s.type === "part" && s.a.top ? [div(mul(s.b.value, rat(s.a.bottom)), rat(s.a.top))] : []),
  },
  divided_by_percent: {
    skill: "percent", name: "Divided by the percentage",
    why: "The number was divided by the percentage.",
    tip: "Percent means out of 100. Find 1% or 10% first, then multiply.",
    wrong: (s) => (s.type === "percent" && s.a.value.n ? div(s.b.value, s.a.value) : null),
  },
  took_percent_away: {
    skill: "percent", name: "Took the percentage number away",
    why: "The percentage was taken away as if it were an ordinary number.",
    tip: "Percent means out of 100, so the amount depends on the number you start with.",
    wrong: (s) => (s.type === "percent" ? sub(s.b.value, s.a.value) : null),
  },
  found_what_is_left: {
    skill: "percent", name: "Found what is left",
    why: "This is the amount left after the percentage is taken off.",
    tip: "Read the question again: does it ask for the percentage, or for what is left?",
    wrong: (s) => (s.type === "percent" ? sub(s.b.value, value(s)) : null),
  },
  point_in_wrong_place: {
    skill: "decimals", name: "Decimal point or zero in the wrong place",
    why: "The digits are right, but the answer is 10, 100 or 1,000 times too big or too small.",
    tip: "Make a rough guess first. If your answer is far from it, check the point and the zeros.",
    wrong: () => null,
    also: (s) => [1n, 2n, 3n].flatMap((k) => [mul(value(s), rat(10n ** k)), div(value(s), rat(10n ** k))]),
  },
  lined_up_right: {
    skill: "decimals", name: "Lined up the last digits, not the points",
    why: "The numbers were lined up on the right, so tenths and ones were mixed.",
    tip: "Put the decimal points under each other. Fill empty places with 0.",
    wrong: (s) => {
      if (!/[+-]/.test(s.type) || s.style !== "decimal") return null;
      const [p, q] = [places(s.a.value), places(s.b.value)];
      if (p === q) return null;
      const [x, y] = [s.a.value.n * 10n ** BigInt(p) / s.a.value.d, s.b.value.n * 10n ** BigInt(q) / s.b.value.d];
      return rat(s.type === "+" ? x + y : x - y, 10n ** BigInt(Math.max(p, q)));
    },
  },
};

export function givenBy(id, sum) {
  const m = MISTAKES[id];
  const right = value(sum);
  return [m.wrong(sum), ...(m.also ? m.also(sum) : [])].filter((r) => r && !same(r, right));
}

// The likely mistakes behind a wrong answer: at most two, most likely first.
export function diagnose(sum, given) {
  const text = String(given).trim();
  const got = read(text);
  if (!got) return [];
  const found = [];
  for (const id of Object.keys(MISTAKES)) {
    if (givenBy(id, sum).some((r) => same(r, got.value))) found.push(id);
    if (found.length === 2) break;
  }
  return found;
}
