// Makes sure the chat never shows a child wrong maths.
import { checkHomework, splitSums } from "./homework.js";

const loose = (text) => String(text ?? "").replace(/^\s*(\d+\.|[-*•])\s+/gm, "").replace(/[*_`#]/g, "").replace(/[−–]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
const SUM = /(?<![\d./+×÷*-] ?)\d+(?:\.\d+)?(?:\/\d+)? ?[-+×÷*] ?\d+(?:\.\d+)?(?:\/\d+)? ?= ?\d+(?:\.\d+)?(?:\/\d+)?(?! ?(?:r\b|remainder))/g;

// Small AI models sometimes garble maths when they reword it. "checked" holds what the
// page's code said in this turn. If the AI left out or changed any of it, the child sees the
// code's words instead. With no checked words, a wrong sum of the AI's own is not shown.
export function keepChecked(reply, checked, asked = "") {
  const text = String(reply ?? "");
  if (checked.length) {
    const said = loose(text);
    return checked.every((words) => said.includes(loose(words))) ? text : checked.join("\n\n");
  }
  const own = (loose(text).match(SUM) || []).filter((sum) => !loose(asked).includes(sum));
  const wrong = own.some((sum) => checkHomework(splitSums(sum)[0]).wrong);
  return wrong ? "I want to be sure I get this right. Please type the sum with numbers and signs, like this: 62 - 38 = 36. Then I can check it for you." : text;
}
