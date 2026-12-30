// What the assistant and other agent sites can ask for. One definition serves both, so a
// partner site gets the same answers as this page.
import { checkHomework, splitSums } from "./homework.js";
import { MISTAKES } from "./mistakes.js";
import { LEVELS, isLevel } from "./levels.js";
import { SKILLS } from "./practice.js";

export const FOCUS = [...Object.keys(MISTAKES), ...Object.keys(SKILLS)];

export const CHECK = {
  name: "check_homework",
  description: "Mark sums and find the likely mistake behind each wrong answer, or work out sums with no answer. Call it before saying anything about a sum. Changes nothing.",
  effect: "read",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["sums"],
    properties: {
      sums: {
        type: "string", minLength: 1, maxLength: 800,
        description: "One sum on each line, up to 10, exactly as written, with the child's answer if there is one. Examples: 47 × 6 = 242, 3/8 + 2/8 = 5/16, 2/3 of 24 = 8, 20% of 60. Use symbols, not words.",
      },
    },
  },
};

// Other sites choose the level themselves. On this page the visitor's buttons choose it.
export const CHECK_FOR_SITES = structuredClone(CHECK);
CHECK_FOR_SITES.inputSchema.properties.level = { type: "string", enum: Object.keys(LEVELS), description: "How to explain: beginner for a primary school child, medium for school, pro for an adult. Leave out for beginner." };

export const SHEET_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["focus"],
  properties: {
    focus: { type: "string", enum: FOCUS, description: "A mistake id from website_check_homework, or a skill such as add, multiply or percent." },
    count: { type: "integer", minimum: 3, maximum: 12, description: "How many sums. Leave out for 6." },
  },
};

// What to tell the child about one sum, written by code. Small models garble maths when
// they reword it, so the agent is told to pass these words on as they are. The steps are
// left out when there are many sums, because the page shows them.
function sentence(r, brief, level) {
  const child = level === "beginner";
  const steps = `${child ? "Let's do it together." : "Here is the working."}\n${(r.steps || []).map((s, i) => `${i + 1}. ${s}`).join("\n")}`;
  if (r.result === "unreadable") return `I couldn't read "${r.written}". ${r.reason}`;
  if (r.result === "solved") return brief ? `${r.sum} = ${r.rightAnswer}.` : steps;
  if (r.result === "right") return `${r.sum} = ${r.given} is right.${child ? " Well done!" : ""}`;
  const why = r.likelyMistakes[0]?.why;
  if (brief) return `${r.sum} = ${r.given} is not right yet. The right answer is ${r.rightAnswer}.${why ? ` ${why}` : ""}`;
  if (!child) return `${r.sum} = ${r.given} is not right. The right answer is ${r.rightAnswer}.${why ? `\n\nLikely reason: ${why}` : ""}\n\n${steps}`;
  return `${r.sum} = ${r.given} is not right yet, but that's okay. We learn from mistakes!${why ? `\n\nHere is what I think happened. ${why}` : ""}\n\n${steps}`;
}

export function check({ sums, level: wanted }) {
  const level = isLevel(wanted) ? wanted : "beginner";
  if (splitSums(sums).length > 10) return { ok: false, reason: "Check up to 10 sums at a time." };
  const checked = checkHomework(sums, level);
  if (!checked.ok) return checked;
  const mistakes = checked.results.flatMap((r) => r.likelyMistakes?.[0]?.id ?? []);
  const tellVisitor = checked.results.map((r) => sentence(r, checked.results.length > 2, level)).join("\n\n");
  return { ok: true, right: checked.right, wrong: checked.wrong, tellVisitor, mistakes };
}
