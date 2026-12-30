// The actions the assistant on this page can call.
import { App } from "./js/app.js";
import { checkHomework } from "./js/homework.js";
import { CHECK, SHEET_SCHEMA, check } from "./js/tools.js";

// "last_mistake" saves the model from having to remember an id between messages.
const PAGE_SHEET = structuredClone(SHEET_SCHEMA);
PAGE_SHEET.properties.focus.enum.unshift("last_mistake");
PAGE_SHEET.properties.focus.description = "last_mistake for the mistake just found. Otherwise a mistake or a skill, such as forgot_carry, multiply or percent.";

export function registerActions(actions) {
  actions.register({ ...CHECK, execute(args) {
    const checked = check(args);
    if (checked.ok) App.page.showChecked(checkHomework(args.sums));
    return checked;
  } });
  actions.register({
    name: "make_practice_sheet",
    description: "Put a new practice sheet on the page, replacing the last one. Call it only when the visitor asks for practice. For a mistake, every sum is one where that mistake gives a wrong answer.",
    effect: "write",
    inputSchema: PAGE_SHEET,
    execute({ focus, count }) {
      const chosen = focus === "last_mistake" ? App.page.lastMistake : focus;
      if (!chosen) return { ok: false, reason: "No mistake has been found yet. Check a sum first, or name what to practise." };
      const made = App.page.makeSheet(chosen, count);
      return made.ok ? { ok: true, tellVisitor: `I put ${made.sums.length} sums on the page under "Practise the exact mistake". The sheet is called "${made.title}". ${made.tip ? `Tip: ${made.tip}` : ""}`.trim() } : made;
    },
  });
  actions.register({
    name: "get_mistake_record",
    description: "Read which mistakes this browser has seen on the page, and how often. Erases nothing.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute() {
      const { mistakes } = App.page.getRecord();
      return { ok: true, tellVisitor: mistakes.length ? `Seen so far: ${mistakes.map((m) => `${m.name.toLowerCase()} (${m.times})`).join(", ")}. Nothing was erased.` : "The record is empty." };
    },
  });
  actions.register({
    name: "erase_mistake_record",
    description: "Erase the record of mistakes for good. Call it only when the visitor asks to erase it. The browser asks the visitor to confirm.",
    effect: "irreversible",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute() {
      const erased = App.page.erase();
      return erased.ok ? { ok: true, tellVisitor: "The record of mistakes is erased." } : erased;
    },
  });
}
