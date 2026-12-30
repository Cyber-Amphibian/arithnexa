// Exact numbers. Every value is a fraction of whole numbers, so 0.1 + 0.2 is 0.3 and
// nothing is ever rounded by accident.

const abs = (a) => (a < 0n ? -a : a);
const gcd = (a, b) => (b ? gcd(b, a % b) : abs(a));

export function rat(n, d = 1n) {
  n = BigInt(n);
  d = BigInt(d);
  if (!d) throw new RangeError("A number cannot be divided by zero.");
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
}
export const add = (a, b) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => rat(a.n * b.n, a.d * b.d);
export const div = (a, b) => rat(a.n * b.d, a.d * b.n);
export const same = (a, b) => a.n === b.n && a.d === b.d;

// How many decimal places the fraction needs, or -1 when its decimal never ends.
export function places(r) {
  let d = r.d;
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) { d /= 2n; twos++; }
  while (d % 5n === 0n) { d /= 5n; fives++; }
  return d === 1n ? Math.max(twos, fives) : -1;
}

export function decimal(r) {
  const p = places(r);
  if (p < 0) return asFraction(r);
  if (p === 0) return String(r.n);
  const digits = String((abs(r.n) * 10n ** BigInt(p)) / r.d).padStart(p + 1, "0");
  return `${r.n < 0n ? "-" : ""}${digits.slice(0, -p)}.${digits.slice(-p)}`;
}
// The number with exactly p digits after the point, such as 3.50. p must be enough to be exact.
export function fixed(r, p) {
  const [w, f = ""] = decimal(r).split(".");
  return p ? `${w}.${f.padEnd(p, "0")}` : w;
}
export const asFraction = (r) => (r.d === 1n ? String(r.n) : `${r.n}/${r.d}`);

// Read "1,250", "0.5", "3/8", "1 3/8" or "₦40". Returns null when it is not a number.
// raw keeps what was written: kind, and the top and bottom before simplifying.
export function read(text) {
  const s = String(text ?? "").replace(/[₦$£€%]/g, "").replace(/(\d),(?=\d{3}(\D|$))/g, "$1").replace(/−/g, "-").trim();
  let m = s.match(/^(-?)(\d{1,6}) (\d{1,6})\s*\/\s*(\d{1,6})$/);
  if (m && +m[4]) {
    const top = BigInt(m[2]) * BigInt(m[4]) + BigInt(m[3]);
    const signed = m[1] ? -top : top;
    return { value: rat(signed, m[4]), kind: "mixed", top: signed, bottom: BigInt(m[4]) };
  }
  m = s.match(/^(-?\d{1,9})\s*\/\s*(\d{1,9})$/);
  if (m) return +m[2] ? { value: rat(m[1], m[2]), kind: "fraction", top: BigInt(m[1]), bottom: BigInt(m[2]) } : null;
  m = s.match(/^(-?)(\d{0,9})(?:\.(\d{1,6}))?$/);
  if (!m || (!m[2] && !m[3])) return null;
  const p = (m[3] || "").length;
  const n = BigInt((m[2] || "0") + (m[3] || ""));
  return { value: rat(m[1] ? -n : n, 10n ** BigInt(p)), kind: p ? "decimal" : "whole", places: p };
}
