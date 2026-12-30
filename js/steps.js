// Shows how to do a sum, the way a kind teacher would say it to a nine-year-old: short
// sentences, everyday words and the child's own numbers. Plain code, no AI.
import { add, asFraction, decimal, div, fixed, mul, places, rat } from "./number.js";

const PLACE = ["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands", "millions", "ten millions", "hundred millions"];
export const place = (i) => PLACE[i] || "next place";
const one = (i) => place(i).replace(/s$/, "");
const many = (n, i) => `${n} ${String(n) === "1" ? one(i) : place(i)}`;
export const digit = (n, i) => (n / 10n ** BigInt(i)) % 10n;
const abs = (n) => (n < 0n ? -n : n);
const gcd = (a, b) => (b ? gcd(b, a % b) : abs(a));
const start = (i) => (i ? `Now the ${place(i)}.` : "Start with the ones.");
const plural = (n, word) => `${n} ${word}${String(n) === "1" ? "" : "s"}`;

function adding(a, b) {
  if (a < 10n && b < 10n) return [`Start at ${a}. Count on ${b} more.`, `So ${a} + ${b} = ${a + b}.`];
  const steps = [];
  let carry = 0n;
  const size = Math.max(String(a).length, String(b).length);
  for (let i = 0; i < size; i++) {
    const [x, y] = [digit(a, i), digit(b, i)];
    const t = x + y + carry;
    const carried = carry ? ` Add the 1 you carried. ${x + y} + 1 = ${t}.` : "";
    let say = `${start(i)} ${x} + ${y} = ${x + y}.${carried}`;
    if (t < 10n) say += ` Write ${t}.`;
    else if (i === size - 1) say += ` This is the last place, so write ${t}.`;
    else say += ` ${t} ${place(i)} is the same as ${many(1, i + 1)} and ${many(t % 10n, i)}. Write the ${t % 10n}. Carry the 1 to the ${place(i + 1)}.`;
    steps.push(say);
    carry = t / 10n;
  }
  return [...steps, `So ${a} + ${b} = ${a + b}.`];
}

function takingAway(a, b) {
  if (a < b) {
    return [`${b} is bigger than ${a}, so the answer goes below zero.`, `Do it the other way round first. ${b} - ${a} = ${b - a}.`, `Now put a minus sign in front. So ${a} - ${b} = ${a - b}.`];
  }
  if (a < 10n) return [`Start at ${a}. Count back ${b}.`, `So ${a} - ${b} = ${a - b}.`];
  const steps = [];
  const now = String(a).split("").reverse().map(BigInt);
  const wide = String(a - b).length;
  for (let i = 0; i < now.length; i++) {
    const [was, bottom] = [digit(a, i), digit(b, i)];
    let say = start(i);
    if (now[i] !== was) say += ` Remember, the ${was} is now ${now[i]}.`;
    if (now[i] < bottom) {
      let from = i + 1;
      while (now[from] === 0n) from++;
      say += ` We need ${now[i]} take away ${bottom}, but ${now[i]} is too small. So we borrow.`;
      if (from === i + 1) {
        say += ` Take 1 from the ${place(from)}: the ${now[from]} becomes ${now[from] - 1n}. ${many(1, from)} is the same as 10 ${place(i)}. ${now[i]} + 10 = ${now[i] + 10n}, so now you have ${now[i] + 10n}.`;
      } else {
        say += ` The next number on the left is 0, so there is nothing to borrow there. Keep going left to the ${now[from]} and make it ${now[from] - 1n}. Every 0 you passed becomes 9. The ${place(i)} get 10 more. ${now[i]} + 10 = ${now[i] + 10n}, so now you have ${now[i] + 10n}.`;
      }
      now[from] -= 1n;
      for (let k = i + 1; k < from; k++) now[k] = 9n;
      now[i] += 10n;
    }
    const left = now[i] - bottom;
    say += ` ${now[i]} - ${bottom} = ${left}.`;
    say += i < wide ? ` Write ${left}.` : " We don't write a 0 at the front.";
    steps.push(say);
  }
  return [...steps, `So ${a} - ${b} = ${a - b}.`];
}

const pieces = (n) => String(n).split("").map((d, i, all) => BigInt(d) * 10n ** BigInt(all.length - 1 - i)).filter(Boolean);
const zeros = (n) => String(n).match(/0*$/)[0].length;

// One easy multiplication, such as 40 × 6: do 4 × 6 first, then put the zero back.
function easyTimes(p, q) {
  const z = zeros(p) + zeros(q);
  if (!z || p === 10n ** BigInt(zeros(p)) || q === 10n ** BigInt(zeros(q))) return `${p} × ${q} = ${p * q}.`;
  const [x, y] = [p / 10n ** BigInt(zeros(p)), q / 10n ** BigInt(zeros(q))];
  return `${p} × ${q}: first do ${x} × ${y} = ${x * y}. Then put the ${z === 1 ? "zero" : `${z} zeros`} back. ${p} × ${q} = ${p * q}.`;
}

function multiplying(a, b) {
  if (!a || !b) return ["If you have zero groups, or groups with nothing in them, you have nothing.", `So ${a} × ${b} = 0.`];
  if (a < 10n && b < 10n) {
    const adds = a > 1n ? ` That is ${Array(Number(a)).fill(b).join(" + ")} = ${a * b}.` : "";
    return [`${a} × ${b} means ${plural(a, "group")} of ${b}.${adds}`, `So ${a} × ${b} = ${a * b}.`];
  }
  const [pa, pb] = [pieces(a), pieces(b)];
  if (pa.length === 1 && pb.length === 1) return [easyTimes(a, b), `So ${a} × ${b} = ${a * b}.`];
  // With two long numbers, break up only the shorter one, so the list stays short.
  const [xs, ys] = pa.length * pb.length <= 6 ? [pa, pb] : pa.length >= pb.length ? [[a], pb] : [pa, [b]];
  const parts = [[a, xs], [b, ys]].filter(([, p]) => p.length > 1).map(([n, p]) => `${n} is ${p.join(" + ")}`);
  const products = xs.flatMap((x) => ys.map((y) => [x, y]));
  return [
    `Big numbers are easier in pieces. ${parts.join(", and ")}.`,
    ...products.map(([x, y]) => (xs.length * ys.length === products.length && pieces(x).length === 1 && pieces(y).length === 1 ? easyTimes(x, y) : `${x} × ${y} = ${x * y}.`)),
    `Now add them up. ${products.map(([x, y]) => x * y).join(" + ")} = ${a * b}.`,
    `So ${a} × ${b} = ${a * b}.`,
  ];
}

function sharing(a, b) {
  const [q, left] = [a / b, a % b];
  const steps = [`${a} ÷ ${b} means: how many groups of ${b} can you make from ${a}?`];
  if (!q) {
    steps.push(`${b} is bigger than ${a}, so you can't make even one whole group. All ${a} are left over.`);
  } else if (q <= 12n) {
    const count = Array.from({ length: Number(q) }, (_, i) => b * BigInt(i + 1));
    steps.push(`Count in ${b}s: ${count.join(", ")}. That is ${plural(q, "group")}.`);
    steps.push(left ? `One more group would be ${b * (q + 1n)}, and that is too many. You used ${b * q}. ${a} - ${b * q} = ${left}, so ${left} ${left === 1n ? "is" : "are"} left over.` : "Nothing is left over.");
  } else {
    let rest = a;
    const groups = pieces(q);
    for (const g of groups) {
      const used = g * b;
      steps.push(`Make ${plural(g, "group")} of ${b}. ${g} × ${b} = ${used}. ${rest} - ${used} = ${rest - used} left.`);
      rest -= used;
    }
    if (groups.length > 1) steps.push(`Add up your groups. ${groups.join(" + ")} = ${q}.`);
    steps.push(left ? `You can't make another group of ${b} from ${left}, so ${left} ${left === 1n ? "is" : "are"} left over.` : "Nothing is left over.");
  }
  steps.push(left ? `The left-over part is called the remainder. So ${a} ÷ ${b} = ${q} remainder ${left}.` : `So ${a} ÷ ${b} = ${q}.`);
  return steps;
}

// Whole numbers with a minus sign in front.
function belowZero(sum) {
  const [a, b] = [sum.a.value.n, sum.b.value.n];
  if (sum.type === "+" || sum.type === "-") {
    const move = sum.type === "+" ? b : -b;
    const steps = [];
    if (sum.type === "-" && b < 0n) steps.push(`Taking away a minus number is the same as adding. So this is ${a} + ${-b}.`);
    steps.push(`Think of a number line. Start at ${a}. Move ${plural(abs(b), "step")} to the ${move < 0n ? "left" : "right"}.`, `You land on ${a + move}. So ${sum.text} = ${a + move}.`);
    return steps;
  }
  const size = sum.type === "×" ? rat(abs(a) * abs(b)) : rat(abs(a), abs(b));
  const minus = a < 0n !== b < 0n && size.n;
  const result = decimal(minus ? rat(-size.n, size.d) : size);
  return [`Forget the minus signs for a moment. ${abs(a)} ${sum.type} ${abs(b)} = ${decimal(size)}.`, a < 0n && b < 0n ? `Both numbers had a minus sign. Two minus signs cancel out. So ${sum.text} = ${result}.` : `Only one number had a minus sign, so the answer keeps ${minus ? "it" : "no sign, because it is 0"}. So ${sum.text} = ${result}.`];
}

const topOf = (x) => (x.bottom ? x.top : x.value.n);
const bottomOf = (x) => (x.bottom ? x.bottom : x.value.d);

function finish(n, d) {
  const r = rat(n, d);
  if (!n) return [`${n}/${d} means no pieces at all. So the answer is 0.`];
  const g = gcd(n, d);
  const steps = [];
  if (r.d === 1n) steps.push(d === 1n ? `So the answer is ${r.n}.` : `${n}/${d} means ${n} ÷ ${d}. So the answer is ${r.n}.`);
  else {
    if (g > 1n) steps.push(`We can write it with smaller numbers. Divide the top and the bottom by ${g}: ${n} ÷ ${g} = ${r.n} and ${d} ÷ ${g} = ${r.d}.`);
    const mixed = r.n > r.d ? ` That is the same as ${r.n / r.d} whole and ${r.n % r.d}/${r.d}.` : "";
    steps.push(`So the answer is ${asFraction(r)}.${mixed}`);
  }
  return steps;
}

function withFractions(sum, written) {
  const [n1, d1, n2, d2] = [topOf(sum.a), bottomOf(sum.a), topOf(sum.b), bottomOf(sum.b)];
  const steps = [];
  for (const x of [sum.a, sum.b]) {
    if (x.kind === "whole") steps.push(`Write ${x.value.n} as a fraction: ${x.value.n}/1.`);
    if (x.kind === "decimal") steps.push(`Write ${decimal(x.value)} as a fraction: ${x.value.n}/${x.value.d}.`);
    if (x.kind === "mixed") {
      const [t, w] = [abs(x.top), abs(x.top) / x.bottom];
      steps.push(`Turn ${written(x)} into one fraction. ${w} whole ${w === 1n ? "is" : "are"} ${w * x.bottom}/${x.bottom}. Then ${w * x.bottom} + ${t % x.bottom} = ${t}, so it is ${x.top}/${x.bottom}.`);
    }
  }
  if (sum.type === "+" || sum.type === "-") {
    let [x, y, d] = [n1, n2, d1];
    if (d1 === d2) {
      steps.push(`Both bottom numbers are ${d1}, so all the pieces are the same size.`);
    } else {
      d = (d1 * d2) / gcd(d1, d2);
      const [k1, k2] = [d / d1, d / d2];
      [x, y] = [n1 * k1, n2 * k2];
      steps.push(`The bottom numbers are ${d1} and ${d2}, so the pieces are different sizes. We must make them the same size first.`, `${d} works, because you get to ${d} when you count in ${d1}s and in ${d2}s.`);
      for (const [n, b, k, t] of [[n1, d1, k1, x], [n2, d2, k2, y]]) {
        steps.push(k === 1n ? `${n}/${b} is already fine.` : `Change ${n}/${b}. Multiply the top and the bottom by ${k}: ${n} × ${k} = ${t} and ${b} × ${k} = ${d}. That makes ${t}/${d}.`);
      }
    }
    const t = sum.type === "+" ? x + y : x - y;
    steps.push(`Now ${sum.type === "+" ? "add" : "take away"} the top numbers only. ${x} ${sum.type} ${y} = ${t}. The pieces are still the same size, so the bottom stays ${d}. That is ${t}/${d}.`);
    return [...steps, ...finish(t, d)];
  }
  if (sum.type === "×") {
    return [...steps, `Multiply the top numbers. ${n1} × ${n2} = ${n1 * n2}.`, `Multiply the bottom numbers. ${d1} × ${d2} = ${d1 * d2}. That makes ${n1 * n2}/${d1 * d2}.`, ...finish(n1 * n2, d1 * d2)];
  }
  return [...steps, `Keep the first fraction, ${n1}/${d1}, as it is.`, `Flip the second fraction upside down. ${n2}/${d2} becomes ${d2}/${n2}. Now we can multiply.`, `Top numbers: ${n1} × ${d2} = ${n1 * d2}. Bottom numbers: ${d1} × ${n2} = ${d1 * n2}. That makes ${n1 * d2}/${d1 * n2}.`, ...finish(n1 * d2, d1 * n2)];
}

function withPoints(sum, result) {
  const [a, b] = [sum.a.value, sum.b.value];
  const [pa, pb] = [Math.max(places(a), 0), Math.max(places(b), 0)];
  const big = (r, p) => (r.n * 10n ** BigInt(p)) / r.d;
  const same = (long) => (long === decimal(result) ? "" : ` ${long} is the same as ${decimal(result)}.`);
  const end = `So ${sum.text} = ${decimal(result)}.`;
  if (sum.type === "+" || sum.type === "-") {
    const p = Math.max(pa, pb);
    return [
      `Write the numbers so that the points sit under each other.${pa === pb ? "" : ` Fill the empty place with 0: ${fixed(a, p)} and ${fixed(b, p)}.`}`,
      `Now ${sum.type === "+" ? "add" : "take away"} as normal, and keep the point in the same place. ${fixed(a, p)} ${sum.type} ${fixed(b, p)} = ${fixed(result, p)}.${same(fixed(result, p))}`,
      end,
    ];
  }
  if (sum.type === "×") {
    const [x, y, p] = [big(a, pa), big(b, pb), pa + pb];
    const count = pa && pb ? `${decimal(a)} has ${pa} and ${decimal(b)} has ${pb}, so that is ${p}` : `There ${p === 1 ? "is" : "are"} ${p}`;
    return [`Forget the point for a moment. ${x} × ${y} = ${x * y}.`, `Now count the digits after the point in the sum. ${count}.`, `Put the point back so that ${plural(p, "digit")} ${p === 1 ? "comes" : "come"} after it: ${fixed(result, p)}.${same(fixed(result, p))}`, end];
  }
  const p = Math.max(pa, pb);
  return [`Get rid of the point. Multiply both numbers by ${10n ** BigInt(p)}. This does not change the answer. Now it is ${big(a, p)} ÷ ${big(b, p)}.`, `${big(a, p)} ÷ ${big(b, p)} = ${decimal(result)}.`, end];
}

function partOf(sum, result) {
  const [b, { top, bottom }] = [sum.b.value, sum.a];
  const share = div(b, rat(bottom));
  return [
    `The bottom number is ${bottom}. It says: share ${decimal(b)} into ${bottom} equal parts. ${decimal(b)} ÷ ${bottom} = ${decimal(share)}, so each part is ${decimal(share)}.`,
    `The top number is ${top}. It says: take ${plural(top, "part")}. ${top} × ${decimal(share)} = ${decimal(result)}.`,
    `So ${sum.text} = ${decimal(result)}.`,
  ];
}

function percentOf(sum, result) {
  const [p, b] = [sum.a.value, sum.b.value];
  const ten = div(b, rat(10));
  const steps = [];
  if (p.d === 1n && p.n > 0n && p.n % 5n === 0n) {
    const tens = p.n / 10n;
    steps.push(`Start with 10%. That means share ${decimal(b)} into 10 equal parts. ${decimal(b)} ÷ 10 = ${decimal(ten)}. So 10% is ${decimal(ten)}.`);
    const main = mul(ten, rat(tens));
    if (tens > 1n) steps.push(`${tens * 10n}% is ${tens} lots of 10%. ${tens} × ${decimal(ten)} = ${decimal(main)}.`);
    if (p.n % 10n) {
      const half = div(ten, rat(2));
      steps.push(`5% is half of 10%. ${decimal(ten)} ÷ 2 = ${decimal(half)}.`);
      if (tens) steps.push(`Put them together. ${decimal(main)} + ${decimal(half)} = ${decimal(add(main, half))}.`);
    }
  } else {
    const hundredth = div(b, rat(100));
    steps.push(`Start with 1%. That means share ${decimal(b)} into 100 equal parts. ${decimal(b)} ÷ 100 = ${decimal(hundredth)}. So 1% is ${decimal(hundredth)}.`, `${decimal(p)}% is ${decimal(p)} lots of 1%. ${decimal(p)} × ${decimal(hundredth)} = ${decimal(result)}.`);
  }
  return [...steps, `So ${sum.text} = ${decimal(result)}.`];
}

// Worked steps for a sum. "written" turns one of its numbers back into what the child wrote.
export function worked(sum, result, written) {
  if (sum.type === "part") return partOf(sum, result);
  if (sum.type === "percent") return percentOf(sum, result);
  if (sum.style === "fraction") return withFractions(sum, written);
  if (sum.a.kind !== "whole" || sum.b.kind !== "whole") return withPoints(sum, result);
  const [a, b] = [sum.a.value.n, sum.b.value.n];
  if (a < 0n || b < 0n) return belowZero(sum);
  return { "+": adding, "-": takingAway, "×": multiplying, "÷": sharing }[sum.type](a, b);
}

// The places where adding two whole numbers carries a 1. c is the 1 carried in, t the total.
export function carries(a, b) {
  const out = [];
  let c = 0n;
  for (let i = 0; a / 10n ** BigInt(i) || b / 10n ** BigInt(i); i++) {
    const [x, y] = [digit(a, i), digit(b, i)];
    const t = x + y + c;
    if (t > 9n) out.push({ i, x, y, c, t });
    c = t > 9n ? 1n : 0n;
  }
  return out;
}
// The carry that a wrong answer lost: the only one lost, or else the first.
export function lostCarry(a, b, given) {
  const all = carries(a, b);
  return all.find(({ i }) => given.d === 1n && a + b - given.n === 10n ** BigInt(i + 1)) ?? all[0];
}
