// Every mistake the page knows: the sums in mistakes.js and the Pro topics in advanced.js.
import { SLIPS } from "./advanced.js";
import { MISTAKES } from "./mistakes.js";
import { tipFor } from "./levels.js";

export const ALL_MISTAKES = {
  ...MISTAKES,
  ...Object.fromEntries(Object.entries(SLIPS).map(([id, [skill, name, tip]]) => [id, { skill, name, tip, pro: true }])),
};
export const isMistake = (id) => Object.hasOwn(ALL_MISTAKES, id);
export const tipAt = (id, level) => (!isMistake(id) ? "" : level === "beginner" || ALL_MISTAKES[id].pro ? ALL_MISTAKES[id].tip : tipFor(id));
