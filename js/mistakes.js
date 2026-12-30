// Finds the likely reason a wrong answer is wrong. Each mistake is a rule that children
// really follow, written as code: "what would I get if I always forgot to carry?" When the
// child's answer equals what a wrong rule gives, that rule is the likely mistake.
import { add, decimal, div, fixed, mul, places, rat, read, same, sub } from "./number.js";
import { reason } from "./levels.js";
import { carries, lostCarry, place } from "./steps.js";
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

// The first place, from the ones, where a test on the two digits is true.
function firstPlace(s, test) {
  const pairs = columns(s.a.value.n, s.b.value.n, (x, y) => ({ x, y }));
  const i = pairs.findIndex(({ x, y }) => test(x, y));
  return { i, ...pairs[i] };
}

// skill: the kind of practice that helps. wrong(sum): what the mistake gives, or null.
// say(sum, given): what went wrong, in a child's words and with the child's own numbers.
// Order matters: the first match is shown as the likely reason.
export const MISTAKES = {
  forgot_carry: {
    skill: "add", name: "Forgot to carry the 1",
    say: (s, given) => {
      const { i, x, y, c, t } = lostCarry(s.a.value.n, s.b.value.n, given);
      return `Look at the ${place(i)}. ${c ? `${x} + ${y} = ${x + y}. Add the 1 you carried. ${x + y} + 1 = ${t}` : `${x} + ${y} = ${t}`}. You wrote the ${t % 10n}, but the 1 got left behind. It has to be carried to the ${place(i + 1)}.`;
    },
    tip: "When a place adds up to 10 or more, write the last digit. Carry the 1 to the next place on the left.",
    wrong: whole("+", (a, b) => fromColumns(columns(a, b, (x, y) => (x + y) % 10n))),
    // Forgetting just one of the carries is as common as forgetting them all.
    also: (s) => (s.type === "+" && isWhole(s) ? carries(s.a.value.n, s.b.value.n).map(({ i }) => rat(s.a.value.n + s.b.value.n - 10n ** BigInt(i + 1))) : []),
  },
  wrote_whole_column: {
    skill: "add", name: "Put two digits in one place",
    say: (s) => { const { i, x, y } = firstPlace(s, (p, q) => p + q > 9n); return `Look at the ${place(i)}. ${x} + ${y} = ${x + y}. You wrote ${x + y} there, but only one digit fits in each place. Write the ${(x + y) % 10n} and carry the 1.`; },
    tip: "Only one digit fits in each place. Write the last digit and carry the 1.",
    wrong: whole("+", (a, b) => fromColumns(columns(a, b, (x, y) => x + y))),
  },
  added_instead: {
    skill: "subtract", name: "Added, but the sign says take away",
    say: () => `You added. The sign is a minus (-), so we need to take away.`,
    tip: "Look at the sign before you start. Draw a circle around it.",
    wrong: (s) => (s.type === "-" ? add(s.a.value, s.b.value) : null),
  },
  took_away_instead: {
    skill: "add", name: "Took away, but the sign says add",
    say: () => `You took away. The sign is a plus (+), so we need to add.`,
    tip: "Look at the sign before you start. Draw a circle around it.",
    wrong: (s) => (s.type === "+" ? sub(s.a.value, s.b.value) : null),
  },
  smaller_from_larger: {
    skill: "subtract", name: "Swapped the digits when taking away",
    say: (s) => { const { i, x, y } = firstPlace(s, (p, q) => p < q); return `Look at the ${place(i)}. We need ${x} take away ${y}. It looks like you did ${y} take away ${x}, because ${x} is too small. We can't swap them. We have to borrow.`; },
    tip: "Start with the digit from the first number. If it is too small, borrow. Never swap the two digits.",
    wrong: whole("-", (a, b) => (a >= b ? fromColumns(columns(a, b, (x, y) => (x > y ? x - y : y - x))) : null)),
  },
  borrowed_not_reduced: {
    skill: "subtract", name: "Borrowed, but forgot to make the next digit smaller",
    say: (s) => { const { i, x, y } = firstPlace(s, (p, q) => p < q); return `Look at the ${place(i)}. ${x} is too small to take away ${y}, so you borrowed. Good thinking! But when the ${place(i + 1)} give 1 away, they have 1 less. That part got forgotten.`; },
    tip: "When you borrow 1, cross out the digit you took it from. Write one less.",
    wrong: whole("-", (a, b) => (a >= b ? fromColumns(columns(a, b, (x, y) => (x >= y ? x - y : x + 10n - y))) : null)),
  },
  added_not_times: {
    skill: "multiply", name: "Added, but the sign says times",
    say: () => `You added the two numbers. The sign is ×, so we need to multiply.`,
    tip: "Times means groups. 4 × 3 means 4 groups of 3. That is 3 + 3 + 3 + 3.",
    wrong: (s) => (s.type === "×" ? add(s.a.value, s.b.value) : null),
  },
  forgot_times_carry: {
    skill: "multiply", name: "Forgot to add the carried number",
    say: (s) => {
      const [a, b] = [s.a.value.n, s.b.value.n];
      const [big, by] = a >= b ? [a, b] : [b, a];
      const all = digits(big);
      const i = all.findIndex((d, k) => k < all.length - 1 && d * by > 9n);
      const [t, next] = [all[i] * by, all[i + 1] * by];
      return `Look at the ${place(i)}. ${all[i]} × ${by} = ${t}. You wrote the ${t % 10n}. The ${t / 10n} must be carried to the ${place(i + 1)}. There, ${all[i + 1]} × ${by} = ${next}, and then you add the ${t / 10n}: ${next} + ${t / 10n} = ${next + t / 10n}. That last part got forgotten.`;
    },
    tip: "Write the carried number small, so you see it. Multiply first, then add it.",
    wrong: whole("×", (a, b) => {
      const [big, one] = a >= b ? [a, b] : [b, a];
      return one > 9n || big < 10n ? null : fromColumns(digits(big).map((d, i, all) => (i === all.length - 1 ? d * one : (d * one) % 10n)));
    }),
  },
  missed_placeholder: {
    skill: "long_multiply", name: "Used a ten as if it were a one",
    say: (s) => { const [a, b] = [s.a.value.n, s.b.value.n]; const t = b / 10n; return `Look at the ${t} in ${b}. It stands for ${t * 10n}, not ${t}. It looks like you did ${a} × ${t} = ${a * t}. It should be ${a} × ${t * 10n} = ${a * t * 10n}.`; },
    tip: "The first digit of a number like 24 means tens. The 2 means 20.",
    wrong: whole("×", (a, b) => (a > 9n && b > 9n && b < 100n ? a * (b % 10n) + a * (b / 10n) : null)),
  },
  tables_slip: {
    skill: "multiply", name: "One group too many or too few",
    say: (s, given) => {
      const gap = sub(given, value(s));
      const size = gap.n < 0n ? -gap.n : gap.n;
      return `So close! Your answer is ${size} ${gap.n < 0n ? "too small" : "too big"}. That is one group of ${size} ${gap.n < 0n ? "missing" : "too many"}.`;
    },
    tip: "Start from a times table fact you know. Then add one group or take one away.",
    wrong: whole("×", () => null),
    also: (s) => (s.type === "×" && isWhole(s) ? [add(value(s), s.a.value), sub(value(s), s.a.value), add(value(s), s.b.value), sub(value(s), s.b.value)] : []),
  },
  left_out_remainder: {
    skill: "divide", name: "Forgot what was left over",
    say: (s) => { const [a, b] = [s.a.value.n, s.b.value.n]; const q = a / b; return `Your ${q} is right! But ${q} × ${b} = ${q * b}, and we started with ${a}. ${a} - ${q * b} = ${a % b}. That ${a % b} is left over, and it must be in your answer too.`; },
    tip: "Check by multiplying back. If you don't reach the first number, something is left over.",
    wrong: whole("÷", (a, b) => (a % b ? a / b : null)),
  },
  times_not_share: {
    skill: "divide", name: "Multiplied, but the sign says share",
    say: () => `You multiplied the two numbers. The sign is ÷, so we need to share into equal groups.`,
    tip: "÷ means share into equal groups.",
    wrong: whole("÷", (a, b) => a * b),
  },
  group_slip: {
    skill: "divide", name: "One group too many or too few",
    say: (s, given) => { const [a, b] = [s.a.value.n, s.b.value.n]; return `So close! Let's check your answer by multiplying back. ${given.n} × ${b} = ${given.n * b}, but we started with ${a}. So you are one group away.`; },
    tip: "Check by multiplying back. Your answer times the second number should give the first number.",
    wrong: () => null,
    also: (s) => (s.type === "÷" && isWhole(s) && s.a.value.n % s.b.value.n === 0n ? [add(value(s), rat(1)), sub(value(s), rat(1))] : []),
  },
  added_bottoms: {
    skill: "add_fractions", name: "Added the bottom numbers too",
    say: (s) => `You added the top numbers, and you added the bottom numbers too: ${bottom(s.a)} + ${bottom(s.b)} = ${bottom(s.a) + bottom(s.b)}. But the bottom number only tells us how big each piece is. ${bottom(s.a) === bottom(s.b) ? `The pieces did not change size, so the ${bottom(s.a)} must stay.` : "We make the pieces the same size, then add only the tops."}`,
    tip: "The bottom number tells you the size of the pieces. Never add the bottom numbers.",
    wrong: frac("+", (a, b, c, d) => safe(a + c, b + d)),
  },
  took_bottoms: {
    skill: "subtract_fractions", name: "Took away the bottom numbers too",
    say: () => `You took away the top numbers, and you took away the bottom numbers too. But the bottom number only tells us how big each piece is. We make the pieces the same size, then take away only the tops.`,
    tip: "The bottom number tells you the size of the pieces. Never take away the bottom numbers.",
    wrong: frac("-", (a, b, c, d) => safe(a - c, b - d)),
  },
  tops_only: {
    skill: "add_fractions", name: "Added pieces of different sizes",
    say: (s) => `You added the top numbers: ${top(s.a)} + ${top(s.b)} = ${top(s.a) + top(s.b)}. But the bottom numbers are ${bottom(s.a)} and ${bottom(s.b)}, so the pieces are not the same size. It is like adding a big slice of cake and a small slice. First we make them the same size.`,
    tip: "Look at the bottom numbers first. If they are different, make them the same.",
    wrong: frac("+", (a, b, c, d) => (b === d ? null : rat(a + c, b > d ? b : d))),
    also: (s) => (s.type === "+" && s.style === "fraction" && bottom(s.a) !== bottom(s.b) ? [rat(top(s.a) + top(s.b), bottom(s.a)), rat(top(s.a) + top(s.b), bottom(s.b)), rat(top(s.a) + top(s.b), bottom(s.a) * bottom(s.b))] : []),
  },
  forgot_flip: {
    skill: "divide_fractions", name: "Forgot to flip the second fraction",
    say: (s) => `You multiplied the fractions as they were. When we share (÷), we must first flip the second fraction upside down. ${top(s.b)}/${bottom(s.b)} becomes ${bottom(s.b)}/${top(s.b)}.`,
    tip: "To share by a fraction, flip the second one upside down. Then multiply.",
    wrong: frac("÷", (a, b, c, d) => rat(a * c, b * d)),
  },
  flipped_first: {
    skill: "divide_fractions", name: "Flipped the wrong fraction",
    say: (s) => `You flipped the first fraction, ${top(s.a)}/${bottom(s.a)}. That one stays the same. Flip the second one: ${top(s.b)}/${bottom(s.b)} becomes ${bottom(s.b)}/${top(s.b)}.`,
    tip: "Keep the first fraction the same. Flip only the second one.",
    wrong: frac("÷", (a, b, c, d) => safe(b * c, a * d)),
  },
  one_part_only: {
    skill: "fraction_of", name: "Found only one part",
    say: (s) => `You shared ${decimal(s.b.value)} into ${s.a.bottom} equal parts. That is a great start! But the top number is ${s.a.top}, so we need ${s.a.top} of the parts, not just 1.`,
    tip: "The bottom number says how many parts to make. The top number says how many to take.",
    wrong: (s) => (s.type === "part" ? div(s.b.value, rat(s.a.bottom)) : null),
  },
  shared_by_top: {
    skill: "fraction_of", name: "Shared by the top number",
    say: (s) => `You shared by the top number, ${s.a.top}. We share by the bottom number, ${s.a.bottom}, because it says how many equal parts to make.`,
    tip: "Share by the bottom number first. Then multiply by the top number.",
    wrong: (s) => (s.type === "part" && s.a.top ? div(s.b.value, rat(s.a.top)) : null),
    also: (s) => (s.type === "part" && s.a.top ? [div(mul(s.b.value, rat(s.a.bottom)), rat(s.a.top))] : []),
  },
  divided_by_percent: {
    skill: "percent", name: "Shared by the percent number",
    say: (s) => `You did ${decimal(s.b.value)} ÷ ${decimal(s.a.value)}. But ${decimal(s.a.value)}% does not mean share by ${decimal(s.a.value)}. It means ${decimal(s.a.value)} out of every 100.`,
    tip: "Percent means out of 100. Find 10% first. It is easy: share by 10.",
    wrong: (s) => (s.type === "percent" && s.a.value.n ? div(s.b.value, s.a.value) : null),
  },
  took_percent_away: {
    skill: "percent", name: "Took away the percent number",
    say: (s) => `You did ${decimal(s.b.value)} - ${decimal(s.a.value)}. But ${decimal(s.a.value)}% is not the number ${decimal(s.a.value)}. It means ${decimal(s.a.value)} out of every 100.`,
    tip: "Percent means out of 100. Find 10% first. It is easy: share by 10.",
    wrong: (s) => (s.type === "percent" ? sub(s.b.value, s.a.value) : null),
  },
  found_what_is_left: {
    skill: "percent", name: "Found what is left",
    say: (s) => `You found ${decimal(s.a.value)}% and then took it away from ${decimal(s.b.value)}. That tells us what is left. The question only wants the ${decimal(s.a.value)}% part, which is ${decimal(value(s))}.`,
    tip: "Read the question again. Does it want the percent part, or what is left?",
    wrong: (s) => (s.type === "percent" ? sub(s.b.value, value(s)) : null),
  },
  point_in_wrong_place: {
    skill: "decimals", name: "Point or zero in the wrong place",
    say: (s, given) => {
      const r = div(given, value(s));
      return `Your digits are right! But your answer is ${r.d === 1n ? `${r.n} times too big` : `${r.d} times too small`}. Check the zeros, and check where the point goes.`;
    },
    tip: "Make a quick guess first. If your answer is far from your guess, check the point and the zeros.",
    wrong: () => null,
    also: (s) => [1n, 2n, 3n].flatMap((k) => [mul(value(s), rat(10n ** k)), div(value(s), rat(10n ** k))]),
  },
  lined_up_right: {
    skill: "decimals", name: "The points were not under each other",
    say: (s) => {
      const p = Math.max(places(s.a.value), places(s.b.value));
      return `The points were not under each other, so the wrong digits went together. Write the numbers as ${fixed(s.a.value, p)} and ${fixed(s.b.value, p)}. Now they line up.`;
    },
    tip: "Put the points under each other. Fill empty places with 0.",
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

// What to say about a likely mistake, in the words of the chosen level.
export function explain(id, sum, given, level = "beginner") {
  const m = MISTAKES[id];
  const got = read(given).value;
  return { id, name: m.name, ...(level === "beginner" ? { why: m.say(sum, got), tip: m.tip } : reason(id, level, sum, got, value(sum))) };
}
