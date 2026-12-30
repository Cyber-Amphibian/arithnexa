// Finds a sum inside an ordinary message, such as "I wrote 62 - 38 = 36. What did I do
// wrong?", so the page's code can mark it even when the AI forgets to ask for that.
import { mark, parse } from "./sums.js";

const readable = (text) => {
  const got = parse(text);
  return !got.error && (!got.given || mark(got.sum, got.given) !== null) ? got : null;
};

// The sums in a message, one on each line, or "" when there are none.
export function findProblem(text) {
  const found = [];
  const message = String(text ?? "").replace(/[“”"]/g, " ").replace(/\bequals\b/gi, "=");
  for (const part of message.split(/\n|[?!;]|\.(?=\s|$)|,\s+|\s+and\s+/i)) {
    const words = part.trim().split(/\s+/).slice(0, 60);
    let best = "";
    for (let i = 0; i < words.length && !best; i++) {
      for (let j = words.length; j > i && !best; j--) {
        const bit = words.slice(i, j).join(" ");
        if (readable(bit)) best = bit;
      }
    }
    if (best) found.push(best);
  }
  return found.slice(0, 10).join("\n");
}

// Whether a message asks for some maths to be done. An idea, such as "what is a fraction?",
// does not count.
export const wantsAnswer = (text) => /\d|\b(solve|calculate|work out|evaluate|simplify|factori[sz]e|expand|differentiat\w*|derivative|integra\w+|determinant|inverse|square root|log|sin|cos|tan|equation)\b/i.test(String(text ?? ""));
