// Makes sure the chat never shows a child wrong maths.
import { wantsAnswer } from "./find.js";
import { PRO_TOPICS, checkHomework, splitSums } from "./homework.js";

const loose = (text) => String(text ?? "").replace(/^\s*(\d+\.|[-*•])\s+/gm, "").replace(/[*_`#]/g, "").replace(/[−–]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
const SUM = /(?<![\d./+×÷*-] ?)\d+(?:\.\d+)?(?:\/\d+)? ?[-+×÷*] ?\d+(?:\.\d+)?(?:\/\d+)? ?= ?\d+(?:\.\d+)?(?:\/\d+)?(?! ?(?:r\b|remainder))/g;

export const CANNOT_CHECK = "I can't check that one, and I don't want to guess. Please type it with numbers and signs, like this: 62 - 38 = 36, or 1/2 + 1/3, or 20% of 60.";

export const cannotCheck = (level) => (level === "pro" ? `I can't check that one, and I don't want to guess. I can check ordinary sums, and these: ${PRO_TOPICS}. Please type it with signs, like this: x^2 - 5x + 6 = 0, d/dx (3x^2 + 2x), or det [1 2; 3 4].` : CANNOT_CHECK);

export const MIXED_UP = "I mixed up some numbers there, so I won't show you that. You can ask me again, or type a sum, like this: 1/2 + 1/4.";

// Small AI models sometimes garble maths when they reword it. "checked" holds what the
// page's code said in this turn. If the AI left out or changed any of it, the child sees the
// code's words instead. With no checked words, the AI may talk about an idea, but it may not
// give an answer of its own.
export function keepChecked(reply, checked, asked = "", level = "beginner") {
  const text = String(reply ?? "").trim();
  if (checked.length) {
    const said = loose(text);
    if (checked.every((words) => said.includes(loose(words)))) return text;
    // The agent is asked for one friendly sentence. It goes under the checked words, unless
    // it holds a number or a claim about right and wrong, which only the code may make.
    const friendly = text && text.length <= 220 && !/[\d=\n]|\b(right|wrong|correct|incorrect|answer|mistake|tool|visitor|result|press|pro\b)/i.test(text);
    return [...checked, ...(friendly ? [text] : [])].join("\n\n");
  }
  if (!wantsAnswer(asked)) {
    // Talk about an idea. Examples are fine, as long as they are true.
    const wrong = (loose(text).match(SUM) || []).some((sum) => checkHomework(splitSums(sum)[0]).wrong);
    if (wrong) return MIXED_UP;
    const own = text.length > 80 ? "\n\n(These are the AI's own words. They have not been checked.)" : "";
    return text.replace(/\$+([^$\n]+)\$+/g, "$1").replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1/$2") + own;
  } else if (text && !/[\d=]/.test(text)) return text;
  return cannotCheck(level);
}
