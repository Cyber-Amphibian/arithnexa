// Makes practice sums. A sheet for a mistake only holds sums where that mistake would give
// a wrong answer, so a child who still makes it finds out.
import { catches, solve } from "./advanced.js";
import { ALL_MISTAKES, isMistake } from "./catalog.js";
import { givenBy } from "./mistakes.js";
import { answer, parse } from "./sums.js";

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

export const SKILLS = {
  add: { name: "Adding", make: (r) => `${int(r, 15, 899)} + ${int(r, 15, 899)}` },
  subtract: { name: "Taking away", make: (r) => { const a = int(r, 60, 999); return `${a} - ${int(r, 12, a - 5)}`; } },
  multiply: { name: "Multiplying", make: (r) => `${int(r, 12, 99)} × ${int(r, 3, 9)}` },
  long_multiply: { name: "Multiplying big numbers", make: (r) => `${int(r, 12, 99)} × ${int(r, 12, 49)}` },
  divide: { name: "Sharing (dividing)", make: (r) => { const b = int(r, 3, 9); return `${b * int(r, 6, 24) + (r() < 0.4 ? int(r, 1, b - 1) : 0)} ÷ ${b}`; } },
  add_fractions: { name: "Adding fractions", make: (r) => { const [b, d] = pair(r); return `${int(r, 1, b - 1)}/${b} + ${int(r, 1, d - 1)}/${d}`; } },
  subtract_fractions: { name: "Taking away fractions", make: (r) => { const [b, d] = pair(r); const a = int(r, 1, b - 1); const c = int(r, 1, d - 1); return a * d > c * b ? `${a}/${b} - ${c}/${d}` : `${c}/${d} - ${a}/${b}`; } },
  divide_fractions: { name: "Dividing fractions", make: (r) => { const [b, d] = pair(r); return `${int(r, 1, b - 1)}/${b} ÷ ${int(r, 1, d - 1)}/${d}`; } },
  fraction_of: { name: "A fraction of a number", make: (r) => { const d = int(r, 3, 9); return `${int(r, 2, d - 1)}/${d} of ${d * int(r, 3, 12)}`; } },
  percent: { name: "Percent (%)", make: (r) => `${[5, 10, 15, 20, 25, 30, 40, 50, 60, 75][int(r, 0, 9)]}% of ${int(r, 2, 25) * 20}` },
  decimals: { name: "Numbers with a point (decimals)", make: (r) => { const a = int(r, 11, 99) / 10; const b = int(r, 101, 899) / 100; return r() < 0.7 ? `${b > a ? b : a} ${r() < 0.5 ? "+" : "-"} ${b > a ? a : b}` : `${a} × ${int(r, 2, 9)}`; } },
};

// The Pro topics. Answers come out neat, so the practice is about the method.
const not0 = (r, lo, hi) => int(r, lo, hi) || hi;
const plusOf = (n, unit = "") => (n ? ` ${n < 0 ? "-" : "+"} ${Math.abs(n) === 1 && unit ? "" : Math.abs(n)}${unit}` : "");
const first = (n, unit) => `${n === 1 ? "" : n === -1 ? "-" : n}${unit}`;
const grid = (r, size, lo = -4, hi = 6) => Array.from({ length: size }, () => Array.from({ length: size }, () => int(r, lo, hi)));
const text = (m) => `[${m.map((row) => row.join(" ")).join("; ")}]`;
const size = (r) => (r() < 0.75 ? 2 : 3);
const poly = (r) => { const n = int(r, 2, 4); return `${first(int(r, 2, 6), `x^${n}`)}${plusOf(not0(r, -6, 7), "x")}${plusOf(not0(r, -9, 9))}`; };
const wavy = (r) => `${first(int(r, 1, 5), "")}${["sin", "cos"][int(r, 0, 1)]}(${int(r, 2, 6)}x)`;
const z = (r) => `(${int(r, 1, 6)}${plusOf(not0(r, -5, 6), "i")})`;
export const PRO_SKILLS = {
  linear: { name: "Linear equations", make: (r) => { const [a, c, x] = [int(r, 4, 9), int(r, 0, 3), not0(r, -6, 9)]; const b = not0(r, -12, 12); const d = (a - c) * x + b; return c ? `${a}x${plusOf(b)} = ${first(c, "x")}${plusOf(d)}` : `${a}x${plusOf(b)} = ${d}`; } },
  quadratic: { name: "Quadratic equations", make: (r) => { const [a, p, q] = [r() < 0.6 ? 1 : int(r, 2, 3), not0(r, -6, 6), not0(r, -6, 7)]; return `${first(a, "x^2")}${plusOf(-(a * q + p), "x")}${plusOf(p * q)} = 0`; } },
  simultaneous: { name: "Two equations, two letters", make: (r) => { const [x, y, a, d] = [int(r, -4, 8), int(r, -4, 8), int(r, 1, 5), int(r, 1, 5)]; const b = int(r, 1, 4); const e = r() < 0.6 ? b : -int(r, 1, 4); return `${first(a, "x")}${plusOf(b, "y")} = ${a * x + b * y}, ${first(d, "x")}${plusOf(e, "y")} = ${d * x + e * y}`; } },
  powers: { name: "Powers and roots", make: (r) => [() => `${int(r, 2, 6)}^${int(r, 3, 4)}`, () => `${int(r, 2, 5)}^(-${int(r, 1, 3)})`, () => `${int(r, 2, 12)}^0`, () => { const n = int(r, 2, 3); const k = int(r, 2, 4); return `${k ** n}^(${n === 2 ? 3 : int(r, 1, 2)}/${n})`; }, () => { const b = int(r, 2, 3); return `${b}^${int(r, 2, 3)} × ${b}^${int(r, 2, 4)}`; }][int(r, 0, 4)]() },
  order: { name: "Order of operations", make: (r) => [() => `${int(r, 2, 20)} + ${int(r, 2, 9)} × ${int(r, 2, 9)}`, () => `${int(r, 40, 90)} - ${int(r, 2, 6)} × ${int(r, 2, 6)}`, () => { const b = int(r, 2, 8); return `${int(r, 2, 30)} + ${b * int(r, 2, 9)} ÷ ${b}`; }, () => `${int(r, 2, 9)} × (${int(r, 2, 9)} + ${int(r, 2, 9)}) - ${int(r, 2, 9)}`][int(r, 0, 3)]() },
  logs: { name: "Logs", make: (r) => { const b = [2, 3, 4, 5, 10][int(r, 0, 4)]; const k = int(r, 1, 5); return `log${b}(${r() < 0.3 ? `1/${b ** Math.min(k, 3)}` : b ** k})`; } },
  differentiate: { name: "Differentiation", make: (r) => `d/dx (${r() < 0.7 ? poly(r) : wavy(r)})` },
  integrate: { name: "Integration", make: (r) => `∫ ${r() < 0.7 ? `(${poly(r)})` : wavy(r)} dx` },
  definite: { name: "Integration between limits", make: (r) => { const a = int(r, 0, 2); const n = int(r, 1, 3); return `∫ ${first((n + 1) * int(r, 1, 3), n === 1 ? "x" : `x^${n}`)} dx from ${a} to ${a + int(r, 1, 3)}`; } },
  determinant: { name: "Determinants", make: (r) => `det ${text(grid(r, size(r)))}` },
  inverse: { name: "Inverse matrices", make: (r) => { const k = size(r); return `inverse ${text(grid(r, k, k === 2 ? -4 : -1, k === 2 ? 6 : 2))}`; } },
  matrix_multiply: { name: "Multiplying matrices", make: (r) => { const k = size(r); return `${text(grid(r, k, -3, 5))} × ${text(grid(r, k, -3, 5))}`; } },
  complex: { name: "Complex numbers", make: (r) => `${z(r)}${r() < 0.7 ? "" : "/"}${z(r)}` },
  modulus: { name: "Modulus of a complex number", make: (r) => { const [a, b] = [[3, 4], [5, 12], [8, 15], [6, 8], [7, 24], [9, 12]][int(r, 0, 5)]; return `|${r() < 0.5 ? a : -a}${plusOf(r() < 0.5 ? b : -b, "i")}|`; } },
};

// A Pro question that can be solved, or null: some random matrices have no inverse.
function proSum(question, mistake) {
  let problem;
  try { problem = solve(question); } catch { return null; }
  if (mistake && !catches(problem, mistake)) return null;
  return { question: problem.sum, answer: problem.answer, link: problem.link };
}

function pair(r) {
  const b = int(r, 3, 10);
  return [b, r() < 0.4 ? b : [2, 3, 4, 5, 6, 8, 10, 12][int(r, 0, 7)]];
}

// focus is a skill or a mistake. The same focus, count and seed always give the same sheet.
export function sheet(focus, count = 6, seed = Date.now()) {
  const mistake = isMistake(focus) ? focus : null;
  const skill = mistake ? ALL_MISTAKES[focus].skill : focus;
  const pro = Object.hasOwn(PRO_SKILLS, skill);
  if (!pro && !Object.hasOwn(SKILLS, skill)) return { ok: false, reason: "I don't have practice for that yet. Please pick one from the list." };
  const { name, make } = (pro ? PRO_SKILLS : SKILLS)[skill];
  const r = rng(seed);
  const sums = [];
  for (let tries = 0; sums.length < count && tries < 4000; tries++) {
    const text = make(r);
    if (pro) {
      const one = proSum(text, mistake);
      if (one && !sums.some((s) => s.question === one.question)) sums.push(one);
      continue;
    }
    if (sums.some((s) => s.question === text)) continue;
    const { sum } = parse(text);
    if (mistake && !givenBy(mistake, sum).length) continue;
    // A take-away of equal fractions gives 0, which teaches little.
    if (answer(sum) === "0") continue;
    sums.push({ question: text, answer: answer(sum) });
  }
  return {
    ok: true, focus, ...(pro ? { pro } : {}),
    title: mistake ? `${name}: ${ALL_MISTAKES[focus].name.toLowerCase()}` : name,
    tip: mistake ? ALL_MISTAKES[focus].tip : "",
    sums,
  };
}
