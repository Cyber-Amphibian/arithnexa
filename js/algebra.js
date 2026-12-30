// Reads algebra and works with it exactly. Used by advanced.js. Plain code, no AI.
import { add, asFraction, decimal, div, mul, places, rat, sub } from "./number.js";

// Something this code does not handle. The page then says so, and never guesses.
export class CantCheck extends Error {}
const no = (why = "") => { throw new CantCheck(why); };

export const ZERO = rat(0);
export const ONE = rat(1);
export const neg = (r) => rat(-r.n, r.d);
export const isZero = (r) => r.n === 0n;
export const eq = (a, b) => a.n === b.n && a.d === b.d;
export const abs = (r) => (r.n < 0n ? neg(r) : r);
export const num = (r) => Number(r.n) / Number(r.d);
// Decimals that end stay decimals when the working had decimals. Otherwise use fractions.
export const str = (r) => asFraction(r);
export const br = (r) => (r.n < 0n || r.d !== 1n ? `(${str(r)})` : str(r));

const SUPER = { "⁰": 0, "¹": 1, "²": 2, "³": 3, "⁴": 4, "⁵": 5, "⁶": 6, "⁷": 7, "⁸": 8, "⁹": 9, "⁻": "-" };
const DIGITS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const pretty = (text) => String(text).replace(/\^\(?(-?)(\d+)\)?(?!\d|\.\d)/g, (all, minus, d) => (all.includes("(") !== all.includes(")") ? all : (minus ? "⁻" : "") + [...d].map((c) => DIGITS[c]).join("")));

export function normal(text) {
  return String(text ?? "").replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^(${[...m].map((c) => SUPER[c]).join("")})`)
    .replace(/[−–]/g, "-").replace(/[×·⋅]/g, "*").replace(/÷/g, "/").replace(/\*\*/g, "^").replace(/\s+/g, " ").trim();
}

const FUNCTIONS = ["sin", "cos", "ln", "sqrt"];

// Text to a tree: {t: "num" | "var" | "neg" | "+" | "-" | "*" | "/" | "^" | "fn" | "abs"}.
export function tree(text) {
  const source = normal(text).replace(/√/g, " sqrt ");
  const tokens = source.match(/\d+(?:\.\d+)?|\.\d+|[a-z]+|[-+*/^()|]|\S/gi) || [];
  if (tokens.length > 120) no();
  let i = 0;
  const peek = () => tokens[i];
  const isName = (t) => /^[a-z]+$/i.test(t || "");
  const starts = (t) => t !== undefined && (/^[\d.(]/.test(t) || isName(t));
  let bars = 0;
  function sum() {
    let left = product();
    while (peek() === "+" || peek() === "-") left = { t: tokens[i++], a: left, b: product() };
    return left;
  }
  function product() {
    let left = signed();
    let divided = false;
    for (;;) {
      if (peek() === "*" || peek() === "/") {
        divided = peek() === "/";
        left = { t: tokens[i++], a: left, b: signed() };
      } else if (starts(peek())) {
        // 6/2(1 + 2) and 1/2x can be read in two ways, so ask for brackets.
        if (divided) no("This can be read in two ways. Please add brackets, such as (1/2)x or 1/(2x).");
        left = { t: "*", a: left, b: power(), joined: true };
      } else return left;
    }
  }
  function signed() {
    if (peek() === "-") { i++; return { t: "neg", a: signed() }; }
    if (peek() === "+") { i++; return signed(); }
    return power();
  }
  function power() {
    const base = atom();
    if (peek() !== "^") return base;
    i++;
    const minus = peek() === "-";
    if (minus) i++;
    const up = power();
    return { t: "^", a: base, b: minus ? { t: "neg", a: up } : up };
  }
  function atom() {
    const t = tokens[i++];
    if (t === undefined) no();
    if (/^[\d.]/.test(t)) {
      const [w, f = ""] = t.split(".");
      if (t.length > 24) no();
      return { t: "num", v: rat(BigInt(`${w || 0}${f}`), 10n ** BigInt(f.length)) };
    }
    if (t === "(") { const inside = sum(); if (tokens[i++] !== ")") no(); return inside; }
    if (t === "|" && !bars) { bars++; const inside = sum(); if (tokens[i++] !== "|") no(); bars--; return { t: "abs", a: inside }; }
    if (isName(t)) {
      const name = t.toLowerCase();
      if (FUNCTIONS.includes(name)) {
        // sin 2x means sin(2x). Brackets or bars end the argument.
        if (peek() === "(" || peek() === "|") return { t: "fn", f: name, a: atom() };
        // √17i is √17 times i.
        if (name === "sqrt") return { t: "fn", f: name, a: atom() };
        let arg = signed();
        while (isName(peek()) && !FUNCTIONS.includes(peek().toLowerCase())) arg = { t: "*", a: arg, b: power() };
        return { t: "fn", f: name, a: arg };
      }
      if (/^\d/.test(peek() || "")) no(`Please write powers with ^, like this: ${t}^${peek()}.`);
      if (t.length === 1) return { t: "var", v: t };
    }
    return no();
  }
  const out = sum();
  if (i !== tokens.length) no();
  return out;
}

export function names(node, found = new Set()) {
  if (node.t === "var") found.add(node.v);
  for (const k of ["a", "b"]) if (node[k]) names(node[k], found);
  return found;
}

const root = (n, k) => {
  if (n < 0n) return null;
  let r = BigInt(Math.round(Number(n) ** (1 / k)));
  while (r ** BigInt(k) > n) r--;
  while ((r + 1n) ** BigInt(k) <= n) r++;
  return r ** BigInt(k) === n ? r : null;
};
// The exact k-th root of a fraction, or null.
export function exactRoot(r, k = 2) {
  if (r.n < 0n && k % 2) { const p = exactRoot(neg(r), k); return p && neg(p); }
  const [a, b] = [root(r.n, k), root(r.d, k)];
  return a === null || b === null ? null : rat(a, b);
}

export function raise(base, up) {
  if (up.d > 6n || up.n > 64n || up.n < -64n) no("That power is too big for me.");
  if (isZero(base) && up.n <= 0n) no("0 can't be raised to that power.");
  const start = up.d === 1n ? base : exactRoot(base, Number(up.d));
  if (!start) no("That root does not come out exactly, so I can't check it yet.");
  const n = up.n < 0n ? -up.n : up.n;
  if (String(start.n).length * Number(n) > 60 || String(start.d).length * Number(n) > 60) no("That number is too big for me.");
  const p = rat(start.n ** n, start.d ** n);
  return up.n < 0n ? rat(p.d, p.n) : p;
}

// An ordinary number, worked out exactly.
export function exact(node) {
  switch (node.t) {
    case "num": return node.v;
    case "neg": return neg(exact(node.a));
    case "+": return add(exact(node.a), exact(node.b));
    case "-": return sub(exact(node.a), exact(node.b));
    case "*": return mul(exact(node.a), exact(node.b));
    case "/": { const b = exact(node.b); return isZero(b) ? no("We can't divide by 0.") : div(exact(node.a), b); }
    case "^": return raise(exact(node.a), exact(node.b));
    case "abs": return abs(exact(node.a));
    case "fn": if (node.f === "sqrt") return exactRoot(exact(node.a)) ?? no("That root does not come out exactly.");
    // falls through
    default: return no();
  }
}

// A straight-line expression in any letters: Map of letter to number, with "" for the rest.
export function line(node) {
  const mix = (a, b, f) => { const out = new Map(a); for (const [k, v] of b) out.set(k, f(out.get(k) || ZERO, v)); return out; };
  const by = (m, r) => new Map([...m].map(([k, v]) => [k, mul(v, r)]));
  const only = (m) => ([...m].every(([k, v]) => k === "" || isZero(v)) ? m.get("") || ZERO : null);
  switch (node.t) {
    case "num": return new Map([["", node.v]]);
    case "var": return new Map([[node.v, ONE]]);
    case "neg": return by(line(node.a), rat(-1));
    case "+": return mix(line(node.a), line(node.b), add);
    case "-": return mix(line(node.a), line(node.b), sub);
    case "*": { const [a, b] = [line(node.a), line(node.b)]; const [x, y] = [only(a), only(b)]; return x ? by(b, x) : y ? by(a, y) : no(); }
    case "/": { const y = only(line(node.b)); return y && !isZero(y) ? by(line(node.a), div(ONE, y)) : no(); }
    default: return new Map([["", exact(node)]]);
  }
}

// ----- Sums of terms such as 3x^2, sin(2x), e^(3x) and ln(x): Map of kind to number.
// A kind is "p:2" for x^2, "sin:2", "cos:2" and "exp:3", or "ln".
const put = (m, k, v) => { const now = add(m.get(k) || ZERO, v); if (isZero(now)) m.delete(k); else m.set(k, now); return m; };
export const term = (k, v) => put(new Map(), k, v);
export const plus = (a, b, sign = 1) => { const out = new Map(a); for (const [k, v] of b) put(out, k, sign < 0 ? neg(v) : v); return out; };
export const scale = (m, r) => new Map([...m].filter(() => !isZero(r)).map(([k, v]) => [k, mul(v, r)]));
export const power = (k) => (k.startsWith("p:") ? Number(k.slice(2)) : null);
export const factor = (k) => { const [, n, d] = k.match(/:(-?\d+)(?:\/(\d+))?$/); return rat(n, d || 1); };
const number = (m) => (m.size === 0 ? ZERO : m.size === 1 && m.has("p:0") ? m.get("p:0") : null);
export function times(a, b) {
  const [x, y] = [number(a), number(b)];
  if (x) return scale(b, x);
  if (y) return scale(a, y);
  const out = new Map();
  for (const [j, u] of a) for (const [k, v] of b) {
    if (power(j) === null || power(k) === null) no("I can't check a product like that yet.");
    if (Math.abs(power(j) + power(k)) > 40) no();
    put(out, `p:${power(j) + power(k)}`, mul(u, v));
  }
  return out;
}
export function terms(node, x) {
  switch (node.t) {
    case "num": return term("p:0", node.v);
    case "var": return node.v === x ? term("p:1", ONE) : no();
    case "neg": return scale(terms(node.a, x), rat(-1));
    case "+": return plus(terms(node.a, x), terms(node.b, x));
    case "-": return plus(terms(node.a, x), terms(node.b, x), -1);
    case "*": return times(terms(node.a, x), terms(node.b, x));
    case "/": {
      const b = terms(node.b, x);
      if (b.size !== 1) no("I can't check a division like that yet.");
      const [[k, v]] = b;
      if (power(k) === null) no("I can't check a division like that yet.");
      return times(terms(node.a, x), term(`p:${-power(k)}`, div(ONE, v)));
    }
    case "^": {
      if (node.a.t === "var" && node.a.v === "e" && x !== "e") {
        const up = terms(node.b, x);
        const k = up.get("p:1");
        if (up.size === 1 && k) return term(`exp:${str(k)}`, ONE);
        no("I can only check e to a power like 2x.");
      }
      const up = exact(node.b);
      const base = terms(node.a, x);
      if (number(base)) return term("p:0", raise(number(base), up));
      if (up.d !== 1n) no("I can't check fraction powers of a letter yet.");
      const n = Number(up.n);
      if (Math.abs(n) > 20) no();
      if (n < 0) {
        if (base.size !== 1) no("I can't check a power like that yet.");
        const [[k, v]] = base;
        if (power(k) === null) no();
        return term(`p:${power(k) * n}`, raise(v, up));
      }
      let out = term("p:0", ONE);
      for (let i = 0; i < n; i++) out = times(out, base);
      return out;
    }
    case "fn": {
      if (node.f === "sqrt") return term("p:0", exact(node));
      const inside = terms(node.a.t === "abs" && node.f === "ln" ? node.a.a : node.a, x);
      const k = inside.get("p:1");
      if (inside.size !== 1 || !k) no(`I can only check ${node.f} of something like ${node.f === "ln" ? "x" : "2x"}.`);
      if (node.f === "ln") return eq(k, ONE) ? term("ln", ONE) : no("I can only check ln(x).");
      // sin(-2x) = -sin(2x) and cos(-2x) = cos(2x)
      return term(`${node.f}:${str(abs(k))}`, k.n < 0n && node.f === "sin" ? rat(-1) : ONE);
    }
    default: return no();
  }
}
export const sameTerms = (a, b) => a.size === b.size && [...a].every(([k, v]) => b.has(k) && eq(b.get(k), v));

const inner = (k, x) => { const f = factor(k); return eq(f, ONE) ? x : eq(f, rat(-1)) ? `-${x}` : f.d === 1n ? `${f.n}${x}` : `(${str(f)})${x}`; };
function kindText(k, x) {
  if (k === "ln") return `ln|${x}|`;
  const p = power(k);
  if (p !== null) return p === 0 ? "" : p === 1 ? x : `${x}^${p < 0 ? `(${p})` : p}`;
  return k.startsWith("exp") ? `e^${/^-?\w$/.test(inner(k, x)) && !inner(k, x).startsWith("-") ? inner(k, x) : `(${inner(k, x)})`}` : `${k.split(":")[0]}(${inner(k, x)})`;
}
export function oneTerm(k, v, x) {
  const name = kindText(k, x);
  if (!name) return str(v);
  if (eq(v, ONE)) return name;
  if (eq(v, rat(-1))) return `-${name}`;
  return `${v.d === 1n ? str(v) : v.n < 0n ? `-(${str(neg(v))})` : `(${str(v)})`}${name}`;
}
const RANK = (k) => (power(k) !== null ? -power(k) : 100);
export function termsText(m, x) {
  if (!m.size) return "0";
  return [...m].sort(([a], [b]) => (RANK(a) > 99 ? -50 : RANK(a)) - (RANK(b) > 99 ? -50 : RANK(b))).map(([k, v], i) => {
    const one = oneTerm(k, i ? abs(v) : v, x);
    return i ? ` ${v.n < 0n ? "-" : "+"} ${one}` : one;
  }).join("");
}
// The value of a polynomial at a number.
export const at = (m, r) => [...m].reduce((s, [k, v]) => add(s, mul(v, power(k) === 0 ? ONE : power(k) < 0 || !isZero(r) ? raise(r, rat(power(k))) : ZERO)), ZERO);

// ----- Complex numbers with exact parts.
export const cx = (re, im = ZERO) => ({ re, im });
export const C = {
  "+": (a, b) => cx(add(a.re, b.re), add(a.im, b.im)),
  "-": (a, b) => cx(sub(a.re, b.re), sub(a.im, b.im)),
  "*": (a, b) => cx(sub(mul(a.re, b.re), mul(a.im, b.im)), add(mul(a.re, b.im), mul(a.im, b.re))),
  "/": (a, b) => { const size = add(mul(b.re, b.re), mul(b.im, b.im)); if (isZero(size)) no("We can't divide by 0."); const t = C["*"](a, cx(b.re, neg(b.im))); return cx(div(t.re, size), div(t.im, size)); },
};
export const sameCx = (a, b) => eq(a.re, b.re) && eq(a.im, b.im);
export function complex(node) {
  switch (node.t) {
    case "var": return node.v === "i" || node.v === "j" ? cx(ZERO, ONE) : no();
    case "neg": return C["*"](cx(rat(-1)), complex(node.a));
    case "+": case "-": case "*": case "/": return C[node.t](complex(node.a), complex(node.b));
    case "^": {
      const up = exact(node.b);
      if (up.d !== 1n || up.n < 0n || up.n > 20n) no();
      let out = cx(ONE);
      for (let k = 0n; k < up.n; k++) out = C["*"](out, complex(node.a));
      return out;
    }
    default: return cx(exact(node));
  }
}
export function cxText({ re, im }, i = "i") {
  if (isZero(im)) return str(re);
  const size = abs(im);
  const part = `${eq(size, ONE) ? "" : size.d === 1n ? str(size) : `(${str(size)})`}${i}`;
  return isZero(re) ? `${im.n < 0n ? "-" : ""}${part}` : `${str(re)} ${im.n < 0n ? "-" : "+"} ${part}`;
}

// ----- A rounded value, only for comparing answers with roots or logs in them.
export function about(node) {
  const m = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  switch (node.t) {
    case "num": return [num(node.v), 0];
    case "var": return node.v === "i" || node.v === "j" ? [0, 1] : no();
    case "neg": return about(node.a).map((v) => -v);
    case "+": case "-": { const [a, b] = [about(node.a), about(node.b)]; const s = node.t === "+" ? 1 : -1; return [a[0] + s * b[0], a[1] + s * b[1]]; }
    case "*": return m(about(node.a), about(node.b));
    case "/": { const [a, b] = [about(node.a), about(node.b)]; const d = b[0] ** 2 + b[1] ** 2; return d ? m(a, [b[0] / d, -b[1] / d]) : no(); }
    case "fn": { const [a, b] = about(node.a); if (b || a < 0) return node.f === "sqrt" && !b ? [0, Math.sqrt(-a)] : no(); return node.f === "sqrt" ? [Math.sqrt(a), 0] : node.f === "ln" && a > 0 ? [Math.log(a), 0] : no(); }
    default: return [num(exact(node)), 0];
  }
}
// √n as s√m with m as small as possible, for a whole n of 0 or more.
export function surd(n) {
  if (n > 10n ** 12n) no("That root is too big for me.");
  let [s, m] = [1n, n];
  for (let k = 2n; k * k <= m; k++) while (m % (k * k) === 0n) { m /= k * k; s *= k; }
  return n === 0n ? [0n, 1n] : [s, m];
}
export const rounded = (v, p = 4) => String(Number(v.toFixed(p)));
export { add, decimal, div, mul, places, rat, sub };
