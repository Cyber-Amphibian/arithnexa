// Finds a sum inside an ordinary message, such as "I wrote 62 - 38 = 36. What did I do
// wrong?", so the page's code can mark it even when the AI forgets to ask for that.
import { advanced } from "./homework.js";
import { mark, parse } from "./sums.js";

const basic = (text) => {
  const line = text.replace(/ → /, " = ");
  const got = parse(line);
  return !got.error && (!got.given || mark(got.sum, got.given) !== null) ? line : null;
};
const pro = (text) => {
  const { problem } = advanced(text);
  return problem && (!problem.given || problem.mark(problem.given) !== null) ? text : null;
};

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const MORE = { half: "1 2", third: "1 3", quarter: "1 4", squared: "2", square: "2", cubed: "3", thirty: "30", forty: "40", fifty: "50", sixty: "60", seventy: "70", eighty: "80", ninety: "90", hundred: "100" };
const numbers = (text) => String(text ?? "").toLowerCase().replace(/(\d),(?=\d{3})/g, "$1").replace(/[a-z]+/g, (w) => (WORDS.includes(w) ? ` ${WORDS.indexOf(w)} ` : MORE[w] ? ` ${MORE[w]} ` : w)).match(/\d+(?:\.\d+)?/g) || [];

// "seven times eight" and "6 plus 7", written with signs.
const NAMED = `\\d+(?:\\.\\d+)?|${WORDS.join("|")}`;
const SIGNS = { plus: "+", add: "+", minus: "-", "take away": "-", times: "×", "multiplied by": "×", "divided by": "÷" };
const SPOKEN = new RegExp(`\\b(${NAMED})\\s+(${Object.keys(SIGNS).join("|")})\\s+(${NAMED})\\b`, "i");
const digit = (w) => (WORDS.includes(w.toLowerCase()) ? WORDS.indexOf(w.toLowerCase()) : w);
function withSigns(text) {
  let out = text;
  for (let i = 0; i < 12 && SPOKEN.test(out); i++) out = out.replace(SPOKEN, (_, a, sign, b) => `${digit(a)} ${SIGNS[sign.toLowerCase()]} ${digit(b)}`);
  return out;
}

// Part of a longer sum must never be marked as if it were all of it. So the words around a
// sum have to be plain words, and not maths.
const MATHS = /^(sin|cos|tan|log|ln|lg|sqrt|root|cubed?|squared?|over|times|plus|minus|divided|multiplied|to|power|det|integrate|differentiate)$/i;
const isNumber = (word) => WORDS.includes(word) || Object.hasOwn(MORE, word);
const plain = (word) => word === undefined || /^\(?\d{1,2}[.):]$|^[-•→]$/.test(word) || (/^(?:[a-z]{2,}(?:'[a-z]+)?|[ia])[,:)]*$/i.test(word) && !MATHS.test(word.replace(/\W+$/, "")) && !isNumber(word.toLowerCase().replace(/\W+$/, "")));

function find(text, test, all) {
  const words = text.trim().split(/\s+/).slice(0, 60);
  for (let i = 0; i < words.length; i++) {
    for (let j = words.length; j > i; j--) {
      if (!plain(words[i - 1]) || !(plain(words[j]) || /^for$/i.test(words[j]))) continue;
      if (all && !(words.slice(0, i).every(plain) && words.slice(j).every(plain))) continue;
      const bit = test(words.slice(i, j).join(" "));
      if (bit) return bit;
    }
  }
  return "";
}

// The sums in a message, one on each line, or "" when there are none.
export function findProblem(text) {
  const found = [];
  const message = withSigns(String(text ?? "")).replace(/[“”"]/g, " ").replace(/\bequals\b/gi, "=")
    .replace(/(\S)[.,;]?\s+(?:and\s+|but\s+)?(?:i (?:got|get|wrote)|my answer (?:is|was))\s*:?\s+(?=\S)/gi, "$1 → ");
  for (const part of message.split(/\n|[?!]|\.(?=\s|$)/)) {
    const sums = part.split(/;|,\s+|\s+and\s+/i).map((bit) => find(bit, basic)).filter(Boolean);
    const one = sums.length ? "" : find(part, pro, true);
    found.push(...sums, ...(one ? [one] : []));
  }
  return found.slice(0, 10).join("\n");
}

// Whether a message asks for some maths to be done. An idea, such as "what is a fraction?",
// does not count.
export const wantsAnswer = (text) => /\d|\b(solve|calculate|work out|evaluate|simplify|factori[sz]e|expand|differentiat\w*|derivative|integra\w+|matri\w+|modulus|conjugate|determinant|inverse|square root|log|sin|cos|tan|equation)\b/i.test(String(text ?? ""));

// Whether every number in the first text is also in the second.
export function sameNumbers(sums, message) {
  const known = numbers(message);
  const used = numbers(sums);
  return used.length > 0 && used.every((n) => known.includes(n));
}

// The Pro topic a message names, such as "practice for quadratic equations", or null.
const TOPICS = { quadratic: /quadratic/, simultaneous: /simultaneous|two equations|pair of equations/, linear: /linear|equation|algebra/, logs: /\blog(s|arithms?)?\b/, powers: /\bpowers?\b|indices|exponent/, order: /order of operations|bodmas|pemdas|bidmas/, definite: /definite integra|limits/, differentiate: /differentiat|derivative/, integrate: /integra/, determinant: /determinant/, inverse: /inverse/, matrix_multiply: /matri/, modulus: /modulus/, complex: /complex/ };
export const topicIn = (text) => Object.keys(TOPICS).find((id) => TOPICS[id].test(String(text ?? "").toLowerCase())) ?? null;
