// Pro topics: equations, powers and logs, calculus, matrices and complex numbers. Code
// solves each one exactly, writes the working and tests the answer against likely slips.
// A question outside these topics throws CantCheck, and the page says so.
import {
  C, CantCheck, ONE, ZERO, about, add, at, br, complex, cx, cxText, decimal, div, eq, exact, factor, isZero, line, mul, names, neg,
  normal, num, oneTerm, places, plus, power, pretty, raise, rat, rounded, sameCx, sameTerms, scale, str, sub, surd, term, terms, termsText, tree,
} from "./algebra.js";

const no = (why) => { throw new CantCheck(why); };
const two = rat(2);
const attempt = (f, other = null) => { try { return f(); } catch (e) { if (e instanceof CantCheck || e instanceof RangeError) return other; throw e; } };
const show = (m, x) => pretty(termsText(m, x));

// For each slip: the topic that practises it, its name and a tip.
export const SLIPS = {
  eq_sign: ["linear", "Sign not changed across the equals sign", "Do the same thing to both sides. Taking 3 from the left means taking 3 from the right."],
  eq_took_away: ["linear", "Subtracted the number in front of the letter", "2x means 2 times x, so undo it by dividing by 2."],
  eq_upside_down: ["linear", "Divided the wrong way round", "In 4x = 12, divide 12 by 4, not 4 by 12."],
  one_root: ["quadratic", "Gave only one solution", "A quadratic can have two solutions. The ± in the formula gives both."],
  root_signs: ["quadratic", "Solutions have the wrong signs", "If (x - 2) is a factor, the solution is x = 2, not x = -2."],
  only_over_two: ["quadratic", "Divided by 2, not by 2a", "The whole top line of the formula is divided by 2a."],
  disc_plus: ["quadratic", "Wrong sign inside the square root", "The discriminant is b² - 4ac. Put brackets around negative numbers."],
  swapped_letters: ["simultaneous", "Swapped the two letters", "Put your answers back into both equations to check them."],
  one_letter: ["simultaneous", "One letter right, the other wrong", "After finding one letter, put it back into an equation and check the signs."],
  right_sides_added: ["simultaneous", "Subtracted the left sides but added the right sides", "Whatever you do to the left sides, do to the right sides."],
  times_power: ["powers", "Multiplied by the power", "2⁵ means 2 × 2 × 2 × 2 × 2, not 2 × 5."],
  negative_power: ["powers", "Made the answer negative for a negative power", "A negative power means one over: 2⁻³ = 1/2³."],
  zero_power: ["powers", "Took the power 0 as 0", "Any number except 0, to the power 0, is 1."],
  power_law: ["powers", "Multiplied the powers", "For the same base, multiplying adds the powers: 2³ × 2⁴ = 2⁷."],
  left_to_right: ["order", "Worked from left to right", "Brackets first, then powers, then × and ÷, then + and -."],
  log_divided: ["logs", "Divided by the base", "log₂(8) asks: 2 to what power gives 8?"],
  log_flipped: ["logs", "Swapped the base and the number", "The small number is the base that is raised to a power."],
  power_kept: ["differentiate", "Did not lower the power", "Multiply by the power, then lower the power by 1."],
  power_not_multiplied: ["differentiate", "Did not multiply by the power", "Multiply by the power, then lower the power by 1."],
  integrated: ["differentiate", "Integrated in place of differentiating", "Differentiating lowers the power. Integrating raises it."],
  constant_kept: ["differentiate", "Kept the constant", "A number on its own does not change, so its derivative is 0."],
  chain_missed: ["differentiate", "Forgot the number inside", "The derivative of sin(2x) is 2cos(2x). The 2 inside comes out in front."],
  cos_sign: ["differentiate", "Missed the minus sign for cos", "The derivative of cos(x) is -sin(x)."],
  missing_c: ["integrate", "Left out + C", "An indefinite integral always ends with + C."],
  not_divided: ["integrate", "Did not divide by the new power", "Raise the power by 1, then divide by the new power."],
  differentiated: ["integrate", "Differentiated in place of integrating", "Integrating raises the power. Differentiating lowers it."],
  sin_sign: ["integrate", "Missed the minus sign for sin", "The integral of sin(x) is -cos(x)."],
  limits_reversed: ["definite", "Subtracted the limits the wrong way round", "Value at the top limit, minus value at the bottom limit."],
  bottom_ignored: ["definite", "Left out the bottom limit", "Always subtract the value at the bottom limit."],
  limits_added: ["definite", "Added the two limits", "Value at the top limit, minus value at the bottom limit."],
  not_integrated: ["definite", "Put the limits in before integrating", "Integrate first, then put in the limits."],
  det_added: ["determinant", "Added in place of subtracting", "For [a b; c d], the determinant is ad - bc."],
  det_reversed: ["determinant", "Subtracted the wrong way round", "For [a b; c d], the determinant is ad - bc, not bc - ad."],
  cofactor_signs: ["determinant", "Missed the minus sign on the middle term", "The signs along the top row go +, -, +."],
  inv_no_det: ["inverse", "Did not divide by the determinant", "Finish by dividing every entry by the determinant."],
  inv_signs: ["inverse", "Did not change the signs", "For [a b; c d], swap a and d, and change the signs of b and c."],
  inv_no_swap: ["inverse", "Did not swap the corner entries", "For [a b; c d], swap a and d, and change the signs of b and c."],
  inv_not_turned: ["inverse", "Did not transpose the cofactors", "Turn the rows of cofactors into columns before dividing."],
  mat_entries: ["matrix_multiply", "Multiplied matching entries", "Each entry is a row of the first matrix times a column of the second."],
  mat_order: ["matrix_multiply", "Multiplied in the wrong order", "For matrices, A × B is usually not B × A."],
  i_squared: ["complex", "Took i² as +1", "i² = -1, so the last product changes sign."],
  parts_only: ["complex", "Worked on the parts separately", "Real and imaginary parts mix when you multiply or divide."],
  mod_added: ["modulus", "Added the two parts", "The modulus of a + bi is √(a² + b²)."],
  mod_no_root: ["modulus", "Forgot the square root", "The modulus of a + bi is √(a² + b²)."],
};
const slip = (id, why, val) => ({ id, why, val });

// ----- Answers that are one number. right: {r} exact, or {v} when it has a root or a log.
const bare = (text) => normal(text).replace(/\(about[^)]*\)/gi, "").replace(/≈|~|\b(about|approx\w*|roughly)\b/gi, "").trim();
const places10 = (text) => (bare(text).match(/^-?\d*\.(\d+)$/) || ["", ""])[1].length;
function readNumber(text) {
  const t = tree(bare(text));
  const r = attempt(() => exact(t));
  return { r, v: r ? [num(r), 0] : about(t), dp: places10(text) };
}
// A correctly rounded decimal is right when the exact answer has no end.
function sameNumber(g, right) {
  if (right.r && g.r && eq(right.r, g.r)) return true;
  if (right.r && g.r && !g.dp) return false;
  const v = right.v ?? [num(right.r), 0];
  const off = Math.hypot(g.v[0] - v[0], g.v[1] - v[1]);
  if (right.r && places(right.r) >= 0) return false;
  if (g.dp) return g.dp >= (right.r ? 2 : 1) && off <= 0.5 * 10 ** -g.dp + 1e-12;
  return !right.r && off <= 1e-9 * Math.max(1, Math.hypot(...v));
}
const exactOne = (r) => ({ r });
const numberKind = { read: readNumber, same: sameNumber };

// ----- Equations
const divides = (n) => Boolean(n.t && ((n.t === "/" && names(n.b).size) || (n.t === "^" && names(n.a).size && (attempt(() => exact(n.b).n < 0n, true))) || (n.a && divides(n.a)) || (n.b && divides(n.b))));
function sides(text) {
  const parts = text.split("=");
  if (parts.length !== 2) no("Write your answer after an arrow, like this: 2x + 3 = 11 → x = 4.");
  return parts.map((p) => { const t = tree(p); if (divides(t)) no("I can't check equations with the letter under a line yet."); return t; });
}

function equation(text) {
  const parts = text.split(/\s*(?:,|;|&|\band\b)\s*/i).filter(Boolean);
  const letters = [...new Set(parts.flatMap((p) => (p.includes("=") ? p.split("=").flatMap((s) => [...attempt(() => names(tree(s)), [])]) : [])))].sort();
  if (!letters.length || letters.length > 2) no(letters.length ? "I can only check up to two unknown letters." : "");
  // "2x + 3 = 11, x = 4": what comes after the question is the answer.
  const question = parts.slice(0, letters.length);
  const rest = parts.slice(letters.length);
  if (question.length < letters.length) no(`There are ${letters.length} letters, so I need ${letters.length} equations.`);
  if (rest.length && !/^[a-z]\s*=/i.test(rest[0])) no();
  const given = rest.join(", ");
  return letters.length === 2 ? pair(question, letters, given) : single(question[0], letters[0], given);
}

function single(text, x, given) {
  const [l, r] = sides(text).map((t) => terms(t, x));
  const all = plus(l, r, -1);
  if ([...l.keys(), ...r.keys()].some((k) => power(k) === null || power(k) < 0)) no("I can only check equations with powers of the letter.");
  const top = Math.max(0, ...[...all.keys()].map(power));
  if (!top) no(all.size ? "No value works. The two sides are never equal." : "Every value works. The two sides are always equal.");
  if (top > 2) no(`I can only check equations up to ${x}².`);
  const base = { sum: pretty(text), link: "→", given };
  return top === 1 ? { ...base, ...linear(l, r, x, text) } : { ...base, ...quadratic(l, r, all, x) };
}
const of = (m, k) => m.get(`p:${k}`) || ZERO;
const strip = (text, x) => text.replace(new RegExp(`^\\s*${x}\\s*=\\s*`, "i"), "");

function linear(l, r, x, text) {
  if (Math.max(...[...l.keys(), ...r.keys()].map(power)) > 1) {
    const all = plus(l, r, -1);
    [l, r] = [term("p:1", of(all, 1)), term("p:0", neg(of(all, 0)))];
  }
  const [a, b, c, d] = [of(l, 1), of(l, 0), of(r, 1), of(r, 0)];
  const [k, m] = [sub(a, c), sub(d, b)];
  const v = div(m, k);
  const line1 = `${show(term("p:1", k), x)} = ${str(m)}`;
  const steps = [];
  // Leave out a step that would only repeat the question.
  const flat = (t) => normal(t).replace(/[\s*]/g, "");
  if (flat(`${termsText(l, x)}=${termsText(r, x)}`) !== flat(text)) steps.push(`Collect the terms: ${show(l, x)} = ${show(r, x)}.`);
  if (!isZero(b) || !isZero(c)) steps.push(`Put the ${x} terms on the left and the numbers on the right: ${line1}.`);
  if (!eq(k, ONE)) steps.push(`Divide both sides by ${str(k)}: ${x} = ${str(v)}.`);
  steps.push(`Check with ${x} = ${str(v)}: both sides are ${str(add(mul(a, v), b))}.`);
  const slips = [];
  if (!isZero(b)) slips.push(slip("eq_sign", `The ${str(b)} was moved to the other side without changing its sign: ${str(d)} ${b.n < 0n ? "-" : "+"} ${str(rat(b.n < 0n ? -b.n : b.n, b.d))} = ${str(add(d, b))} was used for the right side, not ${str(m)}.`, exactOne(div(add(d, b), k))));
  if (!isZero(c) && !isZero(add(a, c))) slips.push(slip("eq_sign", `The ${show(term("p:1", c), x)} was moved to the other side without changing its sign.`, exactOne(div(m, add(a, c)))));
  if (!eq(k, ONE)) slips.push(slip("eq_took_away", `From ${line1}, the ${str(k)} was subtracted: ${str(m)} - ${br(k)} = ${str(sub(m, k))}. It multiplies ${x}, so divide by it.`, exactOne(sub(m, k))));
  if (!isZero(m)) slips.push(slip("eq_upside_down", `From ${line1}, ${str(k)} was divided by ${str(m)}. It is the other way round.`, exactOne(div(k, m))));
  return { topic: "linear", answer: `${x} = ${str(v)}`, steps, slips, right: exactOne(v), read: (t) => readNumber(strip(t, x)), same: sameNumber };
}

const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
function quadratic(l, r, all, x) {
  let [a, b, c] = [of(all, 2), of(all, 1), of(all, 0)];
  const steps = [];
  const start = termsText(all, x);
  if (r.size) steps.push(`Move everything to one side: ${pretty(start)} = 0.`);
  else if (termsText(l, x) !== start) steps.push(`Expand: ${pretty(start)} = 0.`);
  // Whole numbers with no common factor give the same solutions.
  const lcm = [a, b, c].reduce((m, v) => (m * v.d) / gcd(m, v.d), 1n);
  let [A, B, K] = [a, b, c].map((v) => (v.n * lcm) / v.d);
  const g = gcd(gcd(A, B), K) * (A < 0n ? -1n : 1n);
  [A, B, K] = [A / g, B / g, K / g];
  const tidy = new Map([["p:2", rat(A)], ["p:1", rat(B)], ["p:0", rat(K)]].filter(([, v]) => !isZero(v)));
  if (termsText(tidy, x) !== start) steps.push(`Make it simpler, with whole numbers: ${show(tidy, x)} = 0.`);
  const D = B * B - 4n * A * K;
  const w = (n) => (n < 0n ? `(${n})` : `${n}`);
  steps.push(`Here a = ${A}, b = ${B}, c = ${K}.`, `Discriminant: b² - 4ac = ${w(B)}² - 4 × ${A} × ${w(K)} = ${D}.`);
  const [s, m] = surd(D < 0n ? -D : D);
  const i = D < 0n;
  const f = (n) => [Number(n), 0];
  const rootAt = (sign, B0 = B, D0 = D, under = 2n * A) => {
    const size = Math.sqrt(Math.abs(Number(D0))) / Number(under) * sign;
    const mid = Number(-B0) / Number(under);
    return D0 < 0n ? [mid, size] : [mid + size, 0];
  };
  let answer;
  let right;
  if (m === 1n && !i) {
    const [p, q] = [rat(-B - s, 2n * A), rat(-B + s, 2n * A)];
    right = D ? [exactOne(p), exactOne(q)] : [exactOne(p)];
    answer = D ? `${x} = ${str(p)} or ${x} = ${str(q)}` : `${x} = ${str(p)} (a repeated solution)`;
    steps.push(`Formula: ${x} = (-b ± √(b² - 4ac)) ÷ 2a = (${-B} ± ${s}) ÷ ${2n * A}.`, D ? `So ${answer}.` : `Both signs give the same value, so ${answer}.`);
  } else {
    const h = gcd(gcd(B, s), 2n * A);
    const [P, Q, R] = [-B / h, s / h, (2n * A) / h];
    const tail = `${Q === 1n ? "" : Q}${i ? "i" : ""}${m === 1n ? "" : `√${m}`}`;
    const both = P ? `${P} ± ${tail}` : `±${tail}`;
    answer = `${x} = ${R === 1n ? both : P ? `(${both})/${R}` : `${both}/${R}`}`;
    right = [-1, 1].map((sign) => ({ v: rootAt(sign) }));
    steps.push(`Formula: ${x} = (-b ± √(b² - 4ac)) ÷ 2a = (${-B} ± √${D < 0n ? `(${D})` : D}) ÷ ${2n * A}.`);
    if (i) steps.push("The discriminant is negative, so the solutions are complex. Use √(-1) = i.");
    steps.push(`Simplify: ${answer}.`);
    if (!i) answer += ` (about ${rounded(right[0].v[0])} or ${rounded(right[1].v[0])})`;
  }
  const nums = (list) => list.map((v) => ({ v }));
  const slips = [];
  if (right.length === 2) slips.push({ id: "one_root", why: "That value works, but there is a second one. The ± in the formula gives two solutions.", fits: (g, same) => g.length === 1 && right.some((o) => same(g[0], o)), val: [right[1]] });
  if (B) slips.push(slip("root_signs", `The signs are the wrong way round. The formula starts with -b, which is ${-B} here.`, nums(right.map((o) => (o.v ?? f(num(o.r))).map((v, k) => (k ? v : -v))))));
  if (A !== 1n) slips.push(slip("only_over_two", `The top line was divided by 2. It has to be divided by 2a = ${2n * A}.`, nums([-1, 1].map((sign) => rootAt(sign, B, D, 2n)))));
  if (K && B * B + 4n * A * K >= 0n) slips.push(slip("disc_plus", `b² + 4ac = ${B * B + 4n * A * K} was used inside the square root. It should be b² - 4ac = ${D}.`, nums([-1, 1].map((sign) => rootAt(sign, B, B * B + 4n * A * K)))));
  const read = (t) => {
    const out = [];
    for (const part of bare(t).split(/\s*(?:,|;|\bor\b|\band\b)\s*/i).filter(Boolean)) {
      const one = strip(part, x).replace(/\((a )?(repeated|double)[^)]*\)|\btwice\b/i, "").trim();
      const forms = /±|\+\/-|\+-/.test(one) ? ["+", "-"].map((sign) => one.replace(/±|\+\/-|\+-/g, sign)) : [one];
      for (const form of forms) out.push(readNumber(form));
    }
    return out.length ? out : no();
  };
  // A slip's value may be a decimal version of a fraction, so compare those by size only.
  const close = (g, o) => (o.r ? sameNumber(g, o) : Math.hypot(g.v[0] - o.v[0], g.v[1] - o.v[1]) <= (g.dp ? 0.5 * 10 ** -g.dp + 1e-12 : 1e-9));
  const same = (given, list) => given.every((g) => list.some((o) => close(g, o))) && list.every((o) => given.some((g) => close(g, o)));
  for (const one of slips) if (one.fits) { const f0 = one.fits; one.fits = (given) => f0(given, close); }
  return { topic: "quadratic", answer, steps, slips, right, read, same };
}

function pair(question, [x, y], given) {
  const rows = question.map((q) => {
    const [l, r] = sides(q).map(line);
    const at0 = (k) => sub(l.get(k) || ZERO, r.get(k) || ZERO);
    return [at0(x), at0(y), neg(at0(""))];
  });
  const [[a, b, c], [d, e, f]] = rows;
  const D = sub(mul(a, e), mul(d, b));
  if (isZero(D)) no("These two equations do not have one single answer.");
  const [X, Y] = [div(sub(mul(c, e), mul(f, b)), D), div(sub(mul(a, f), mul(d, c)), D)];
  // Every coefficient is a number, so these are not powers. Write "3x - 2y = 7".
  const eqn = ([p, q, k]) => {
    const first = isZero(p) ? "" : oneTerm("p:1", p, x);
    const second = isZero(q) ? "" : first ? ` ${q.n < 0n ? "-" : "+"} ${oneTerm("p:1", q.n < 0n ? neg(q) : q, y)}` : oneTerm("p:1", q, y);
    return `${first}${second} = ${str(k)}`;
  };
  const steps = [`Write them as (1) ${eqn(rows[0])} and (2) ${eqn(rows[1])}.`];
  let use = 0;
  if (isZero(b) || isZero(e)) {
    const k = isZero(b) ? 0 : 1;
    use = 1 - k;
    steps.push(`Equation (${k + 1}) has only ${x}: ${x} = ${str(X)}.`);
  } else {
    const abs = (v) => (v.n < 0n ? neg(v) : v);
    let [p, q] = [abs(e), abs(b)];
    if (eq(p, q)) [p, q] = [ONE, ONE];
    const [r1, r2] = [rows[0].map((v) => mul(v, p)), rows[1].map((v) => mul(v, q))];
    for (const [k, by, row] of [[1, p, r1], [2, q, r2]]) if (!eq(by, ONE)) steps.push(`Multiply (${k}) by ${str(by)}: ${eqn(row)}.`);
    const minus = eq(r1[1], r2[1]);
    const out = r1.map((v, k) => (minus ? sub(v, r2[k]) : add(v, r2[k])));
    steps.push(`${minus ? "Subtract" : "Add"} them so that ${y} disappears: ${eqn(out)}.`);
    if (!eq(out[0], ONE)) steps.push(`Divide by ${str(out[0])}: ${x} = ${str(X)}.`);
  }
  steps.push(`Put ${x} = ${str(X)} into (${use + 1}): ${y} = ${str(Y)}.`);
  const slips = [slip("swapped_letters", `The two values are right, but they belong to the other letters: ${x} = ${str(X)} and ${y} = ${str(Y)}.`, [Y, X])];
  if (eq(b, e) && !isZero(b)) {
    const wrong = div(add(c, f), sub(a, d));
    slips.push(slip("right_sides_added", `The left sides were subtracted, but the right sides were added: ${str(c)} + ${br(f)} = ${str(add(c, f))}.`, [wrong, div(sub(c, mul(a, wrong)), b)]));
  }
  slips.push({ id: "one_letter", why: "One of the two values is right, but the pair does not fit both equations.", fits: (g) => eq(g[0], X) !== eq(g[1], Y), val: [X, add(Y, ONE)] });
  const read = (t) => {
    const list = bare(t).replace(/^\(([^()]*,[^()]*)\)$/, "$1").split(/\s*(?:,|;|\band\b)\s*/i).filter(Boolean);
    if (list.length !== 2) no();
    const out = {};
    for (const [k, part] of list.entries()) {
      const m = part.match(/^([a-z])\s*=\s*(.+)$/i);
      out[m ? m[1] : [x, y][k]] = exact(tree(m ? m[2] : part));
    }
    return out[x] && out[y] ? [out[x], out[y]] : no();
  };
  return { topic: "simultaneous", sum: question.map(pretty).join(", "), link: "→", given, answer: `${x} = ${str(X)}, ${y} = ${str(Y)}`, steps, slips, right: [X, Y], read, same: (g, v) => eq(g[0], v[0]) && eq(g[1], v[1]) };
}

// ----- Numbers only: powers, roots and the order of operations
const SIGN = { "+": "+", "-": "-", "*": "×", "/": "÷" };
function arithmetic(text) {
  if (/\^-?\d+\/\d/.test(text)) no("This can be read in two ways. Please add brackets, such as 27^(2/3).");
  const t = tree(text);
  if (names(t).size) no();
  const has = (n, f) => Boolean(n && (f(n) || has(n.a, f) || has(n.b, f)));
  const count = (n) => (n ? (n.t in SIGN ? 1 : 0) + count(n.a) + count(n.b) : 0);
  const powers = has(t, (n) => n.t === "^" || n.t === "fn");
  if (!powers && count(t) < 2) no();
  const w = /\d\.\d/.test(text) ? decimal : str;
  const wb = (r) => (r.n < 0n || w(r).includes("/") ? `(${w(r)})` : w(r));
  const steps = [];
  const work = (n) => {
    if (n.t === "num") return n.v;
    if (n.t === "neg") return neg(work(n.a));
    const a = work(n.a);
    if (n.t === "abs") return a.n < 0n ? neg(a) : a;
    const v = n.t === "fn" ? exact({ ...n, a: { t: "num", v: a } }) : null;
    if (v) { steps.push(`√${wb(a)} = ${w(v)}, because ${wb(v)} × ${wb(v)} = ${w(a)}.`); return v; }
    // A power such as 2/3 is one number, not a sum to work out.
    const b = n.t === "^" ? exact(n.b) : work(n.b);
    if (n.t !== "^") { const out = exact({ t: n.t, a: { t: "num", v: a }, b: { t: "num", v: b } }); steps.push(`${wb(a)} ${SIGN[n.t]} ${wb(b)} = ${w(out)}.`); return out; }
    const out = raise(a, b);
    const top = b.n < 0n ? neg(b) : b;
    if (isZero(b)) steps.push(`Any number except 0, to the power 0, is 1: ${wb(a)}⁰ = 1.`);
    else {
      let now = a;
      if (b.n < 0n) steps.push(`A negative power means one over: ${pretty(`${wb(a)}^(${str(b)})`)} = 1 ÷ ${pretty(`${wb(a)}^(${str(top)})`)}.`);
      if (b.d !== 1n) { now = raise(a, rat(1, b.d)); steps.push(`The ${b.d} under the line means the ${{ 2: "square", 3: "cube", 4: "fourth", 5: "fifth", 6: "sixth" }[b.d]} root: ${pretty(`${wb(a)}^(1/${b.d})`)} = ${w(now)}.`); }
      const up = raise(now, rat(top.n));
      if (top.n !== 1n) steps.push(`${pretty(`${wb(now)}^${top.n}`)} = ${top.n <= 6n ? `${Array(Number(top.n)).fill(wb(now)).join(" × ")} = ` : ""}${w(up)}.`);
      if (b.n < 0n) steps.push(`1 ÷ ${wb(up)} = ${w(out)}.`);
    }
    return out;
  };
  const right = work(t);
  const slips = [];
  if (t.t === "^" && t.a.t !== "^") {
    const [a, b] = [exact(t.a), exact(t.b)];
    const q = pretty(`${wb(a)}^(${str(b)})`);
    if (isZero(b)) slips.push(slip("zero_power", `${q} was taken as 0, but it is 1.`, exactOne(ZERO)));
    if (b.n < 0n) slips.push(slip("negative_power", `The minus sign in the power was put on the answer. It means one over, so ${q} = ${w(right)}.`, exactOne(neg(raise(a, neg(b))))));
    if (!isZero(b)) slips.push(slip("times_power", `${w(a)} was multiplied by ${str(b)}. A power is repeated multiplying.`, exactOne(mul(a, b))));
  }
  if (t.t === "*" && t.a.t === "^" && t.b.t === "^") {
    const [p, m, q, k] = [t.a.a, t.a.b, t.b.a, t.b.b].map(exact);
    if (eq(p, q)) attempt(() => slips.push(slip("power_law", `The powers ${str(m)} and ${str(k)} were multiplied. For the same base, add them: ${str(add(m, k))}.`, exactOne(raise(p, mul(m, k))))));
  }
  if (count(t) > 1 && !/[()|]/.test(normal(text)) && !powers) {
    const bits = normal(text).match(/(?:^-)?\d+(?:\.\d+)?|[-+*/]/g);
    const run = attempt(() => { let v = exact(tree(bits[0])); for (let i = 1; i < bits.length; i += 2) v = exact({ t: bits[i], a: { t: "num", v }, b: tree(bits[i + 1]) }); return v; });
    if (run) slips.push(slip("left_to_right", "It was worked from left to right. Do × and ÷ before + and -.", exactOne(run)));
  }
  return { topic: powers ? "powers" : "order", answer: w(right), steps, slips, right: exactOne(right), ...numberKind };
}

const LOWER = "₀₁₂₃₄₅₆₇₈₉";
const lower = (n) => [...String(n)].map((c) => LOWER[c]).join("");
function logarithm(text) {
  const t = text.replace(/[₀-₉]/g, (c) => LOWER.indexOf(c));
  const e = t.match(/^ln\s*\(?\s*e\s*(?:\^\s*(.+?))?\s*\)?$/i);
  if (e) {
    const k = e[1] ? exact(tree(e[1].replace(/^\((.*)$/, (all) => (all.split("(").length > all.split(")").length ? `${all})` : all)))) : ONE;
    return { topic: "logs", answer: str(k), steps: ["ln is the log with base e, so it undoes e to a power.", `ln(${pretty(`e^${k.d === 1n && k.n >= 0n ? str(k) : `(${str(k)})`}`)}) = ${str(k)}.`], slips: [], right: exactOne(k), ...numberKind };
  }
  const m = t.match(/^(ln|lg|log)(?:_?\{?(\d+)\}?(?=\s*\()|_\{?(\d+)\}?\s+|10(?=\s))?\s*(\(.+\)|\d+(?:\.\d+)?(?:\/\d+)?)$/i) || t.match(/^(log)(\d+)()\s+(\d+(?:\.\d+)?)$/i) || no("I can only check one log at a time, such as log2(8).");
  if (/^log \d+ \d/i.test(t)) no("Please write the base like this: log2(8).");
  const natural = m[1].toLowerCase() === "ln";
  const base = rat(natural ? 1 : m[2] || m[3] || 10);
  const v = exact(tree(m[4]));
  if (v.n <= 0n) no("A log only works for numbers above 0.");
  if (!natural && base.n < 2n) no("The base of a log must be more than 1 here.");
  const name = natural ? "ln" : `log${lower(base.n)}`;
  let k = null;
  if (eq(v, ONE)) k = ZERO;
  for (let q = 1; q <= 6 && !k && !natural; q++) for (let p = -60; p <= 60 && !k; p++) {
    if (p && Math.abs(p * Math.log(num(base)) - q * Math.log(num(v))) < 1e-6 && attempt(() => eq(raise(base, rat(p)), raise(v, rat(q))))) k = rat(p, q);
  }
  const ask = natural ? `ln(${str(v)}) asks: e to what power gives ${str(v)}?` : `${name}(${str(v)}) asks: ${base.n} to what power gives ${str(v)}?`;
  if (!k) {
    const f = Math.log(num(v)) / (natural ? 1 : Math.log(num(base)));
    return { topic: "logs", answer: `about ${rounded(f)}`, steps: [ask, natural ? `The power is not a neat number. It is about ${rounded(f)}.` : `The power is not a neat number, so use ln(${str(v)}) ÷ ln(${base.n}), which is about ${rounded(f)}.`], slips: [], right: { v: [f, 0] }, ...numberKind };
  }
  const slips = natural ? [] : [slip("log_divided", `${str(v)} was divided by ${base.n}. A log asks for a power, not a share.`, exactOne(div(v, base)))];
  if (!natural && !isZero(k)) slips.push(slip("log_flipped", `This answers the opposite question: ${str(v)} to what power gives ${base.n}?`, exactOne(div(ONE, k))));
  return { topic: "logs", answer: str(k), steps: [ask, `${pretty(`${natural ? "e" : base.n}^${k.d === 1n && k.n >= 0n ? str(k) : `(${str(k)})`}`)} = ${str(v)}, so ${name}(${str(v)}) = ${str(k)}.`], slips, right: exactOne(k), ...numberKind };
}

// ----- Calculus on sums of terms
const mapTerms = (m, f) => [...m].reduce((out, [k, v]) => { const got = f(k, v); return got ? plus(out, term(...got)) : out; }, new Map());
const dTerm = (k, v) => {
  const p = power(k);
  if (p === 0) return null;
  if (p !== null) return [`p:${p - 1}`, mul(v, rat(p))];
  if (k === "ln") return ["p:-1", v];
  const f = mul(v, factor(k));
  return k.startsWith("sin") ? [k.replace("sin", "cos"), f] : k.startsWith("cos") ? [k.replace("cos", "sin"), neg(f)] : [k, f];
};
const iTerm = (k, v) => {
  const p = power(k);
  if (p === -1) return ["ln", v];
  if (p !== null) return [`p:${p + 1}`, div(v, rat(p + 1))];
  if (k === "ln") no("I can't integrate ln(x) yet.");
  const f = div(v, factor(k));
  return k.startsWith("sin") ? [k.replace("sin", "cos"), neg(f)] : k.startsWith("cos") ? [k.replace("cos", "sin"), f] : [k, f];
};
const wave = (k) => k.startsWith("sin") || k.startsWith("cos");
const letterOf = (text, told) => {
  if (/\^-?1\/\d/.test(text)) no("This can be read in two ways. Please add brackets, such as x^(1/2).");
  if (told) return told;
  const found = [...names(tree(text))].filter((v) => v !== "e");
  if (found.length > 1) no("I can only check one letter here.");
  return found[0] || "x";
};
const showTerm = (k, v, x) => pretty(oneTerm(k, v, x));

function derivative(body, told) {
  const x = letterOf(body, told);
  const f = terms(tree(body), x);
  const right = mapTerms(f, dTerm);
  const steps = [];
  const clean = (t) => normal(t).replace(/[\s*()]/g, "");
  if (clean(termsText(f, x)) !== clean(body)) steps.push(`Write it term by term: ${show(f, x)}.`);
  for (const [k, v] of f) {
    const got = dTerm(k, v);
    const p = power(k);
    const me = showTerm(k, v, x);
    steps.push(!got ? `${me} is a constant, so its derivative is 0.` : p !== null ? (p === 1 ? `${me} becomes ${str(v)}.` : `${me}: multiply by the power ${p} and lower the power by 1. That gives ${showTerm(...got, x)}.`)
      : k === "ln" ? `${me}: the derivative of ln(${x}) is 1/${x}. That gives ${showTerm(...got, x)}.` : `${me} becomes ${showTerm(...got, x)}.`);
  }
  steps.push(`Together: ${show(right, x)}.`);
  const slips = [];
  const curved = (k) => power(k) !== null && power(k) !== 0 && power(k) !== 1;
  const has = (test) => [...f.keys()].some(test);
  const swap = (test, g) => mapTerms(f, (k, v) => (test(k) ? g(k, v) : dTerm(k, v)));
  if (has(curved)) {
    slips.push(slip("power_kept", "It was multiplied by the power, but the power was not lowered by 1.", swap(curved, (k, v) => [k, mul(v, rat(power(k)))])));
    slips.push(slip("power_not_multiplied", "The power was lowered, but it was not multiplied in front.", swap(curved, (k, v) => [`p:${power(k) - 1}`, v])));
  }
  if (has((k) => power(k) === 0)) slips.push(slip("constant_kept", "The number on its own was kept. Its derivative is 0.", plus(right, term("p:0", f.get("p:0")))));
  if (has((k) => k.startsWith("cos"))) slips.push(slip("cos_sign", "The derivative of cos has a minus sign: it is -sin.", swap((k) => k.startsWith("cos"), (k, v) => [k.replace("cos", "sin"), mul(v, factor(k))])));
  const inside = (k) => power(k) === null && k !== "ln" && !eq(factor(k), ONE);
  if (has(inside)) slips.push(slip("chain_missed", `The number multiplying ${x} inside the function has to come out in front as well.`, swap(inside, (k, v) => { const [j, w] = dTerm(k, v); return [j, div(w, factor(k))]; })));
  const back = attempt(() => mapTerms(f, iTerm));
  if (back) slips.push(slip("integrated", "This is the integral, not the derivative.", back));
  return { topic: "differentiate", sum: `d/d${x} (${pretty(body)})`, answer: show(right, x), steps, slips, right, read: (t) => terms(tree(t.replace(/\+\s*C\s*$/, "")), x), same: sameTerms };
}

function integral(body, told, from, to) {
  const x = letterOf(body, told);
  const f = terms(tree(body), x);
  const F = mapTerms(f, iTerm);
  const steps = [];
  const clean = (t) => normal(t).replace(/[\s*()]/g, "");
  if (clean(termsText(f, x)) !== clean(body)) steps.push(`Write it term by term: ${show(f, x)}.`);
  for (const [k, v] of f) {
    const p = power(k);
    const got = showTerm(...iTerm(k, v), x);
    const me = showTerm(k, v, x);
    steps.push(p === null || p === -1 || p === 0 ? `${me} becomes ${got}.` : `${me}: raise the power to ${p + 1} and divide by ${p + 1}. That gives ${got}.`);
  }
  if (from !== undefined) return definite(body, x, f, F, exact(tree(from)), exact(tree(to)), steps);
  steps.push(`Add the constant: ${show(F, x)} + C.`);
  const slips = [{ id: "missing_c", why: "The working is right, but + C is missing. Any constant could have been there before.", fits: (g) => !g.c && sameTerms(g.m, F), val: { m: F, c: false } }];
  const has = (test) => [...f.keys()].some(test);
  const swap = (test, g) => ({ m: mapTerms(f, (k, v) => (test(k) ? g(k, v) : iTerm(k, v))) });
  const powers = (k) => power(k) !== null && power(k) > 0;
  if (has(powers)) slips.push(slip("not_divided", "The power was raised, but it was not divided by the new power.", swap(powers, (k, v) => [`p:${power(k) + 1}`, v])));
  if (has(wave)) slips.push(slip("sin_sign", "The integral of sin has a minus sign: it is -cos. The integral of cos is sin, with no minus.", swap(wave, (k, v) => { const [j, w] = iTerm(k, v); return [j, neg(w)]; })));
  slips.push(slip("differentiated", "This is the derivative, not the integral.", { m: mapTerms(f, dTerm) }));
  const read = (t) => { const c = /\+\s*[ck]\s*$/i.test(t); return { m: terms(tree(c ? t.replace(/\+\s*[ck]\s*$/i, "") || "0" : t), x), c }; };
  return { topic: "integrate", sum: `∫ ${f.size > 1 ? `(${pretty(body).replace(/^\(([^()]*)\)$/, "$1")})` : pretty(body)} d${x}`, answer: `${show(F, x)} + C`, steps, slips, right: { m: F, c: true }, read, same: (g, v) => (v.c === undefined || g.c === v.c) && sameTerms(g.m, v.m) };
}

function definite(body, x, f, F, a, b, steps) {
  if ([...f.keys()].some((k) => power(k) === null || power(k) === -1)) no("Between limits, I can only check powers of the letter so far.");
  if ([...f.keys()].some((k) => power(k) < 0) && (a.n > 0n) !== (b.n > 0n) || ([a, b].some(isZero) && [...f.keys()].some((k) => power(k) < 0))) no("This function has no value at 0, so I can't check it between these limits.");
  const [top, low] = [at(F, b), at(F, a)];
  const v = sub(top, low);
  steps.push(`So integrate to ${show(F, x)}, then put in the limits.`, `At ${x} = ${str(b)} it is ${str(top)}. At ${x} = ${str(a)} it is ${str(low)}.`, `Subtract: ${str(top)} - ${br(low)} = ${str(v)}.`);
  const slips = [slip("limits_reversed", `The value at ${str(b)} was subtracted from the value at ${str(a)}. It is the other way round.`, exactOne(neg(v)))];
  if (!isZero(low)) slips.push(slip("bottom_ignored", `Only the value at ${str(b)} was used. Take away the value at ${str(a)}, which is ${str(low)}.`, exactOne(top)), slip("limits_added", `The two values were added: ${str(top)} + ${br(low)} = ${str(add(top, low))}.`, exactOne(add(top, low))));
  slips.push(slip("not_integrated", "The limits were put into the function itself. Integrate it first.", exactOne(sub(at(f, b), at(f, a)))));
  return { topic: "definite", sum: `∫ ${f.size > 1 ? `(${pretty(body)})` : pretty(body)} d${x} from ${str(a)} to ${str(b)}`, answer: str(v), steps, slips, right: exactOne(v), ...numberKind };
}

// ----- Matrices, written [1 2; 3 4]
const M = String.raw`\[(?:[^\[\]]*|\s*\[[^\[\]]*\]\s*(?:,?\s*\[[^\[\]]*\]\s*)*)\]`;
function matrix(text) {
  const inside = text.trim().replace(/^\[|\]$/g, "");
  const rows = inside.includes("[") ? inside.match(/\[[^\[\]]*\]/g).map((r) => r.slice(1, -1)) : inside.split(/;/);
  const out = rows.map((r) => r.trim().split(/\s*,\s*|\s+/).filter(Boolean).map((v) => exact(tree(v))));
  if (out.length > 3 || !out[0].length || out[0].length > 3 || out.some((r) => r.length !== out[0].length)) no("I can check matrices up to 3 by 3, written like [1 2; 3 4].");
  return out;
}
const mText = (m) => `[${m.map((r) => r.map(str).join(" ")).join("; ")}]`;
const sameM = (a, b) => a.length === b.length && a.every((r, i) => r.length === b[i].length && r.every((v, j) => eq(v, b[i][j])));
const each = (m, f) => m.map((r, i) => r.map((v, j) => f(v, i, j)));
const turned = (m) => m[0].map((_, j) => m.map((r) => r[j]));
const cut = (m, i, j) => m.filter((_, k) => k !== i).map((r) => r.filter((_, k) => k !== j));
const det = (m) => (m.length === 1 ? m[0][0] : m[0].reduce((s, v, j) => (j % 2 ? sub : add)(s, mul(v, det(cut(m, 0, j)))), ZERO));
const product = (a, b) => a.map((r) => b[0].map((_, j) => r.reduce((s, v, k) => add(s, mul(v, b[k][j])), ZERO)));
const matrixKind = { read: matrix, same: sameM };
const det2 = ([[a, b], [c, d]]) => `${br(a)} × ${br(d)} - ${br(b)} × ${br(c)}`;

function detWork(m) {
  if (m.length === 2) return [`Determinant = ad - bc = ${det2(m)} = ${str(det(m))}.`];
  return [...m[0].map((v, j) => `Cross out row 1 and column ${j + 1}: ${det2(cut(m, 0, j))} = ${str(det(cut(m, 0, j)))}.`),
    `Use the top row with signs +, -, +: ${m[0].map((v, j) => `${j ? (j % 2 ? "- " : "+ ") : ""}${br(v)} × ${br(det(cut(m, 0, j)))}`).join(" ")} = ${str(det(m))}.`];
}
function matrices(text) {
  const all = text.match(new RegExp(M, "g")) || no();
  const shape = text.replace(new RegExp(M, "g"), "#").replace(/\s+/g, "").toLowerCase();
  const m = all.map(matrix);
  const [a, b] = m;
  const square = () => { if (a.length !== a[0].length || a.length < 2) no("That needs a square matrix, 2 by 2 or 3 by 3."); };
  if (/^(thedeterminantof|determinantof|determinant|detof|det)\(?#\)?$|^\|#\|$/.test(shape)) {
    square();
    const v = det(a);
    const slips = [];
    if (a.length === 2) {
      const [p, q] = [mul(a[0][0], a[1][1]), mul(a[0][1], a[1][0])];
      slips.push(slip("det_added", `The two products were added: ${str(p)} + ${br(q)} = ${str(add(p, q))}. Subtract the second one.`, exactOne(add(p, q))), slip("det_reversed", "It was worked out as bc - ad. It should be ad - bc.", exactOne(neg(v))));
    } else slips.push(slip("cofactor_signs", "All three terms were added. The middle one is subtracted.", exactOne(a[0].reduce((s, w, j) => add(s, mul(w, det(cut(a, 0, j)))), ZERO))));
    return { topic: "determinant", sum: `det ${mText(a)}`, answer: str(v), steps: detWork(a), slips, right: exactOne(v), ...numberKind };
  }
  if (/^(theinverseof|inverseof|inverse|invof|inv)\(?#\)?$|^#\^\(?-1\)?$/.test(shape)) {
    square();
    const v = det(a);
    if (isZero(v)) no("The determinant is 0, so this matrix has no inverse.");
    const co = each(a, (_, i, j) => ((i + j) % 2 ? neg : (w) => w)(det(cut(a, i, j))));
    const adj = turned(co);
    const right = each(adj, (w) => div(w, v));
    const small = a.length === 2;
    const steps = [...detWork(a), ...(small ? [`Swap a and d, and change the signs of b and c: ${mText(adj)}.`] : [`Cofactors, with signs + - +, - + -, + - +: ${mText(co)}.`, `Transpose them, so rows become columns: ${mText(adj)}.`]), `Divide every entry by ${str(v)}: ${mText(right)}.`];
    const slips = [slip("inv_no_det", `Every entry still has to be divided by the determinant, ${str(v)}.`, adj)];
    if (small) slips.push(slip("inv_signs", "a and d were swapped, but the signs of b and c were not changed.", [[a[1][1], a[0][1]], [a[1][0], a[0][0]]].map((r) => r.map((w) => div(w, v)))), slip("inv_no_swap", "The signs of b and c were changed, but a and d were not swapped.", [[a[0][0], neg(a[0][1])], [neg(a[1][0]), a[1][1]]].map((r) => r.map((w) => div(w, v)))));
    else slips.push(slip("inv_not_turned", "The cofactors were divided by the determinant without transposing them first.", each(co, (w) => div(w, v))));
    return { topic: "inverse", sum: `inverse ${mText(a)}`, answer: mText(right), steps, slips, right, ...matrixKind };
  }
  if (/^(thetransposeof|transposeof|transpose)\(?#\)?$|^#\^t$/.test(shape)) return { topic: "matrix_add", sum: `transpose ${mText(a)}`, answer: mText(turned(a)), steps: [`Row 1 becomes column 1, and so on: ${mText(turned(a))}.`], slips: [], right: turned(a), ...matrixKind };
  if (/^#[+-]#$/.test(shape)) {
    if (a.length !== b.length || a[0].length !== b[0].length) no("Matrices must be the same size to add or subtract.");
    const op = shape[1];
    const right = each(a, (v, i, j) => (op === "+" ? add : sub)(v, b[i][j]));
    return { topic: "matrix_add", sum: `${mText(a)} ${op} ${mText(b)}`, answer: mText(right), steps: [...right.map((r, i) => `Row ${i + 1}: ${r.map((v, j) => `${str(a[i][j])} ${op} ${br(b[i][j])} = ${str(v)}`).join(", ")}.`), `Result: ${mText(right)}.`], slips: [], right, ...matrixKind };
  }
  if (/^#\*?#$/.test(shape)) {
    if (a[0].length !== b.length) no(`The first matrix has ${a[0].length} columns and the second has ${b.length} rows. They must match, so this product does not exist.`);
    const right = product(a, b);
    const steps = right.flatMap((r, i) => r.map((v, j) => `Row ${i + 1} × column ${j + 1}: ${a[i].map((w, k) => `${br(w)} × ${br(b[k][j])}`).join(" + ")} = ${str(v)}.`));
    const slips = [];
    if (a.length === b.length && a[0].length === b[0].length) slips.push(slip("mat_entries", `Matching entries were multiplied, such as ${str(a[0][0])} × ${br(b[0][0])}. Use a whole row times a whole column.`, each(a, (v, i, j) => mul(v, b[i][j]))));
    if (b[0].length === a.length) slips.push(slip("mat_order", "This is the second matrix times the first. The order matters.", product(b, a)));
    return { topic: "matrix_multiply", sum: `${mText(a)} × ${mText(b)}`, answer: mText(right), steps: [...steps, `Result: ${mText(right)}.`], slips, right, ...matrixKind };
  }
  const k = shape.match(/^([-\d./()]+)\*?#$/);
  if (k) {
    const v = exact(tree(k[1]));
    const right = each(a, (w) => mul(v, w));
    return { topic: "matrix_add", sum: `${str(v)} × ${mText(a)}`, answer: mText(right), steps: [`Multiply every entry by ${str(v)}: ${mText(right)}.`], slips: [], right, ...matrixKind };
  }
  return no("I can check one matrix step at a time: +, -, ×, det, inverse or transpose.");
}

// ----- Complex numbers
function complexNumbers(text, i) {
  const abs = text.match(/^\|(.+)\|$|^(?:the )?(?:modulus|mod|abs)\s*(?:of)?\s*(.+)$/i);
  const say = (z) => cxText(z, i);
  const wrap = (z) => (isZero(z.im) ? br(z.re) : `(${say(z)})`);
  if (abs) {
    const z = complex(tree(abs[1] || abs[2]));
    const size = add(mul(z.re, z.re), mul(z.im, z.im));
    const [s, m] = surd(size.n * size.d);
    const steps = [`Real part ${str(z.re)}, imaginary part ${str(z.im)}.`, `Square and add: ${br(z.re)}² + ${br(z.im)}² = ${str(size)}.`];
    const right = m === 1n ? exactOne(rat(s, size.d)) : { v: [Math.sqrt(num(size)), 0] };
    const out = right.r ? str(right.r) : `${s === 1n ? "" : s}√${m}${size.d === 1n ? "" : `/${size.d}`} (about ${rounded(right.v[0])})`;
    steps.push(`Take the square root: ${out}.`);
    const plain = (v) => (v.n < 0n ? neg(v) : v);
    return { topic: "modulus", sum: `|${say(z)}|`, answer: out, steps, slips: [slip("mod_added", "The two parts were added. Square them, add, then take the square root.", exactOne(add(plain(z.re), plain(z.im)))), slip("mod_no_root", "The squares were added, but the square root was not taken.", exactOne(size))], right, ...numberKind };
  }
  const conj = text.match(/^(?:the )?(?:complex )?conj(?:ugate)?\s*(?:of)?\s*(.+)$/i);
  const kind = { read: (t) => complex(tree(t)), same: sameCx };
  if (conj) {
    const z = complex(tree(conj[1]));
    const v = cx(z.re, neg(z.im));
    return { topic: "complex", sum: `conjugate of ${say(z)}`, answer: say(v), steps: [`Change the sign of the imaginary part: ${say(v)}.`], slips: [], right: v, ...kind };
  }
  const t = tree(text);
  const steps = [];
  const simple = (n) => { const z = attempt(() => complex(n)); return z && (n.t === "var" || n.t === "num" || (n.t === "neg" && simple(n.a)) || (n.t === "*" && n.joined && n.a.t === "num" && n.b.t === "var") || ((n.t === "+" || n.t === "-") && n.a.t !== "+" && n.a.t !== "-" && simple(n.a) && simple(n.b) && isZero(complex(n.a).im) && isZero(complex(n.b).re))); };
  const work = (n) => {
    if (simple(n)) return complex(n);
    if (n.t === "neg") return C["*"](cx(rat(-1)), work(n.a));
    if (n.t === "^") {
      const up = exact(n.b);
      const z = work(n.a);
      if (up.d !== 1n || up.n < 2n || up.n > 6n) { const v = complex(n); steps.push(`${pretty(`${wrap(z)}^${str(up)}`)} = ${say(v)}, using ${i}² = -1.`); return v; }
      let v = z;
      for (let k = 1n; k < up.n; k++) v = multiply(v, z);
      return v;
    }
    if (!(n.t in SIGN)) return complex(n);
    const [a, b] = [work(n.a), work(n.b)];
    const v = C[n.t](a, b);
    if (n.t === "*") return multiply(a, b);
    if (n.t === "/") {
      const bar = cx(b.re, neg(b.im));
      const [top, under] = [C["*"](a, bar), C["*"](b, bar)];
      if (!isZero(b.im)) steps.push(`Multiply top and bottom by the conjugate, ${say(bar)}.`, `Top: ${wrap(a)} × ${wrap(bar)} = ${say(top)}.`, `Bottom: ${wrap(b)} × ${wrap(bar)} = ${say(under)}.`);
      steps.push(isZero(b.im) ? `${wrap(a)} ÷ ${wrap(b)} = ${say(v)}.` : `Divide both parts by ${say(under)}: ${say(v)}.`);
      return v;
    }
    steps.push(`Real parts: ${str(a.re)} ${n.t} ${br(b.re)} = ${str(v.re)}. Imaginary parts: ${str(a.im)} ${n.t} ${br(b.im)} = ${str(v.im)}. That gives ${say(v)}.`);
    return v;
  };
  const multiply = (a, b) => {
    const v = C["*"](a, b);
    if (isZero(a.im) || isZero(b.im)) steps.push(`${wrap(a)} × ${wrap(b)} = ${say(v)}.`);
    else {
      const last = mul(a.im, b.im);
      const cross = cx(ZERO, add(mul(a.re, b.im), mul(a.im, b.re)));
      steps.push(`Multiply ${wrap(a)} × ${wrap(b)}: real × real = ${str(mul(a.re, b.re))}, the two middle terms give ${say(cross)}, and the last is ${eq(last, ONE) ? "" : eq(last, rat(-1)) ? "-" : last.d === 1n ? str(last) : `(${str(last)})`}${i}².`, `Since ${i}² = -1, the last one is ${str(neg(last))}. That gives ${say(v)}.`);
    }
    return v;
  };
  const right = work(t);
  if (!steps.length) no();
  const slips = [];
  const ends = t.t === "*" || t.t === "/" ? [complex(t.a), complex(t.b)] : t.t === "^" && eq(attempt(() => exact(t.b), ZERO), two) ? [complex(t.a), complex(t.a)] : null;
  if (ends) {
    const [a, b] = ends;
    if (t.t !== "/") slips.push(slip("i_squared", `${i}² was taken as +1. It is -1, so the last product changes sign.`, cx(add(mul(a.re, b.re), mul(a.im, b.im)), right.im)), slip("parts_only", "The real parts and the imaginary parts were multiplied separately. Every term has to multiply every other term.", cx(mul(a.re, b.re), mul(a.im, b.im))));
    else if (!isZero(b.re) && !isZero(b.im)) slips.push(slip("parts_only", "The real parts and the imaginary parts were divided separately. Multiply top and bottom by the conjugate.", cx(div(a.re, b.re), div(a.im, b.im))));
  }
  return { topic: "complex", answer: say(right), steps, slips, right, ...kind };
}

// ----- One question, with or without an answer
const ARROW = /\s*(?:→|⇒|->|=>|\bans(?:wer)?\b\s*[:=]?)\s*/i;
const CALC = /^(?:(?:d\s*\/\s*d\s*([a-z]))|differentiate|(?:the )?derivative of|(?:the )?derivative)\s*(?:of\s+)?(.+)$/i;
const INTEGRAL = /^(?:∫|(?:the )?integral(?: of)?|integrate|int)\s*(.+)$/i;

// The question as an object with sum, answer, steps, slips, given and mark(). Throws
// CantCheck, with a reason or an empty message, when it is not something this code knows.
export function solve(input) {
  let text = normal(input).replace(/^(?:\(?\d{1,2}[).:]|[a-z]\))\s+(?=\S)/i, "").replace(/[.?]+$/, "");
  text = text.replace(/^(?:please |can you |now )*(?:solve(?: for [a-z])?|find|work out|evaluate|calculate|simplify|compute|what is|what's)\s*:?\s+/i, "").replace(/^the (?=deriv|integ|det|inv|trans|mod|conj)/i, "");
  // "3 x 4" with spaces means times.
  text = text.replace(/(\d)\s+[xX]\s+(?=-?\d)/g, "$1 * ").replace(/\s+/g, " ").trim();
  if (!text || text.length > 200) no();
  const [first, ...after] = text.split(ARROW);
  if (after.length > 1) no("Please write one answer for each question.");
  let given = after[0] || "";
  let body = first.trim();
  // For everything except an equation, the answer comes after "=".
  const cutAnswer = () => {
    const parts = body.split("=").map((p) => p.trim());
    if (parts.length > 2 || (parts.length === 2 && given)) no("Please write only one equals sign, just before your answer.");
    if (parts.length === 2) [body, given] = parts;
    if (!body) no();
  };
  let out;
  let m;
  if ((m = body.match(CALC))) {
    cutAnswer();
    m = body.match(CALC) || no();
    let [, x, f] = m;
    const wrt = f.match(/^(.*?)\s*(?:with respect to|wrt|w\.r\.t\.?)\s*([a-z])$/i);
    if (wrt) [, f, x] = wrt;
    out = derivative(whole(f), x);
  } else if ((m = body.match(INTEGRAL))) {
    cutAnswer();
    let f = (body.match(INTEGRAL) || no())[1];
    let from; let to; let x;
    const N = String.raw`\(?-?[\d./]+\)?`;
    if ((m = f.match(new RegExp(String.raw`^_\s*(${N})\s*\^\s*(${N})\s*(.+)$`)))) [, from, to, f] = m;
    else if ((m = f.match(new RegExp(String.raw`^(?:from|between)?\s*\[?\s*(${N})\s*(?:to|,|and)\s*(${N})\s*\]?\s*(?:of\s+)?(.+)$`, "i")))) [, from, to, f] = m;
    else if ((m = f.match(new RegExp(String.raw`^(.+?)\s*,?\s*(?:from|between)\s*(?:x\s*=\s*)?(${N})\s*(?:to|and)\s*(${N})$`, "i")))) [, f, from, to] = m;
    const wrt = f.match(/^(.*?)\s*(?:with respect to|wrt|w\.r\.t\.?)\s*([a-z])$/i) || f.match(/^(.*?)\s*\bd\s?([a-z])$/i) || f.match(/^(.*?[\d)a-z])\s*d([a-z])$/i);
    if (wrt) [, f, x] = wrt;
    out = integral(whole(f || "1"), x, from, to);
  } else if (body.includes("[")) {
    cutAnswer();
    out = matrices(body);
  } else if (/^(log|ln|lg)/i.test(body.replace(/^the /i, ""))) {
    cutAnswer();
    out = logarithm(body.replace(/^the /i, ""));
  } else {
    const sizes = /^(the )?(modulus|mod|abs|complex conj|conj)/i.test(body);
    const letters = new Set(body.replace(/\b(sqrt|or|and|sin|cos|tan|ln|log)\b/gi, " ").match(/[a-z]/gi) || []);
    const unit = !letters.size || sizes || (letters.size === 1 && /[ij]/.test([...letters][0]));
    if (unit && (letters.size || sizes)) {
      cutAnswer();
      const i = /(?<![a-z])j(?![a-z])/.test(body) ? "j" : "i";
      if (i === "j" && /(?<![a-z])i(?![a-z])/.test(body)) no();
      out = complexNumbers(body, i);
    } else if (letters.size && body.includes("=")) {
      out = equation(body);
      if (out.given && given) no("Please write one answer for each question.");
      given = given || out.given;
    } else {
      cutAnswer();
      if (/[a-z]/i.test(body.replace(/\bsqrt\b/gi, ""))) no();
      out = arithmetic(body);
    }
  }
  out = { sum: tidy(body), link: "=", ...out, given: pretty(given.trim()) };
  out.mark = (answer) => { const got = attempt(() => out.read(normal(answer))); return got === null ? null : out.same(got, out.right); };
  return out;
}
const tidy = (text) => pretty(text).replace(/^log_?(\d+)(?=\s*\()/i, (all, n) => `log${lower(n)}`).replace(/\s*\*\s*/g, " × ").replace(/sqrt\s*/gi, "√");
// "(3x^2 + 2)" and "3x^2 + 2" are the same function.
function whole(text) {
  const t = text.trim();
  if (!/^[([].*[)\]]$/.test(t)) return t;
  let deep = 0;
  for (let i = 0; i < t.length; i++) { if (t[i] === "(") deep++; if (t[i] === ")" && !--deep && i < t.length - 1) return t; }
  return t.slice(1, -1);
}

// The likely reasons behind a wrong answer. The slip must give something wrong here.
export function likely(problem, answer) {
  const got = attempt(() => problem.read(normal(answer)));
  if (got === null) return [];
  const seen = new Set();
  return problem.slips.filter((s) => (s.fits ? s.fits(got) : problem.same(got, s.val)) && !seen.has(s.id) && seen.add(s.id))
    .map((s) => ({ id: s.id, name: SLIPS[s.id][1], why: s.why, tip: "" }));
}
// Answers that are right as far as they go, and what is missing from them.
export const NEARLY = { one_root: "one solution is missing", missing_c: "the + C is missing" };
// Whether this slip would be caught by this question.
export const catches = (problem, id) => problem.slips.some((s) => s.id === id && attempt(() => !(s.fits ? false : same2(problem, s.val)), true));
function same2(problem, val) {
  const { right } = problem;
  if (problem.topic === "quadratic") return val.every((o) => right.some((r) => Math.hypot(...[0, 1].map((k) => (o.v ?? [num(o.r), 0])[k] - (r.v ?? [num(r.r), 0])[k])) < 1e-9)) && val.length === right.length;
  if (right.r || right.v) return right.r && val.r ? eq(right.r, val.r) : Math.abs((val.v ?? [num(val.r)])[0] - (right.v ?? [num(right.r)])[0]) < 1e-9;
  return problem.topic === "integrate" ? val.c !== false && sameTerms(val.m, right.m) : problem.same(val, right);
}
export { CantCheck };
