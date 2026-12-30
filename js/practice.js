// Makes practice sums. A sheet for a mistake only holds sums where that mistake would give
// a wrong answer, so a child who still makes it finds out.
import { MISTAKES, givenBy } from "./mistakes.js";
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
function pair(r) {
  const b = int(r, 3, 10);
  return [b, r() < 0.4 ? b : [2, 3, 4, 5, 6, 8, 10, 12][int(r, 0, 7)]];
}

// focus is a skill or a mistake. The same focus, count and seed always give the same sheet.
export function sheet(focus, count = 6, seed = Date.now()) {
  const mistake = Object.hasOwn(MISTAKES, focus) ? focus : null;
  const skill = mistake ? MISTAKES[focus].skill : focus;
  if (!Object.hasOwn(SKILLS, skill)) return { ok: false, reason: "I don't have practice for that yet. Please pick one from the list." };
  const r = rng(seed);
  const sums = [];
  for (let tries = 0; sums.length < count && tries < 4000; tries++) {
    const text = SKILLS[skill].make(r);
    if (sums.some((s) => s.question === text)) continue;
    const { sum } = parse(text);
    if (mistake && !givenBy(mistake, sum).length) continue;
    // A take-away of equal fractions gives 0, which teaches little.
    if (answer(sum) === "0") continue;
    sums.push({ question: text, answer: answer(sum) });
  }
  return {
    ok: true, focus,
    title: mistake ? `${SKILLS[skill].name}: ${MISTAKES[focus].name.toLowerCase()}` : SKILLS[skill].name,
    tip: mistake ? MISTAKES[focus].tip : "",
    sums,
  };
}
