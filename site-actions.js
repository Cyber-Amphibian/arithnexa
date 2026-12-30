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
    if (checked.ok) {
      App.page.showChecked(checkHomework(args.sums));
      App.page.said.push(checked.tellVisitor);
    }
    return checked;
  } });
  actions.register({
    name: "make_practice_sheet",
    description: "Put a new practice sheet on the page, replacing the last one. Call it only when the visitor asks for practice. For a mistake, every sum is one where that mistake gives a wrong answer.",
    effect: "write",
    inputSchema: PAGE_SHEET,
    execute({ focus, count }) {
      // "Practice for that" means the mistake just found, even if a small model picks another.
      const thatOne = App.page.lastMistake && /\b(that|this|it|same)\b/i.test(App.page.asked);
      const chosen = focus === "last_mistake" || thatOne ? App.page.lastMistake : focus;
      if (!chosen) return { ok: false, reason: "I haven't found a mistake yet. Check a sum first, or tell me what you want to practise." };
      const made = App.page.makeSheet(chosen, count);
      if (!made.ok) return made;
      const tellVisitor = `I made ${made.sums.length} practice sums for you. Look for "Now you try" on this page.${made.tip ? ` Here is a tip. ${made.tip}` : ""} Take your time. You can do it!`;
      App.page.said.push(tellVisitor);
      return { ok: true, tellVisitor };
    },
  });
  actions.register({
    name: "get_mistake_record",
    description: "Read which mistakes this browser has seen on the page, and how often. Erases nothing.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute() {
      const { mistakes } = App.page.getRecord();
      return { ok: true, tellVisitor: mistakes.length ? `Seen so far: ${mistakes.map((m) => `${m.name.toLowerCase()} (${m.times})`).join(", ")}. Nothing was erased.` : "The list is empty." };
    },
  });
  actions.register({
    name: "erase_mistake_record",
    description: "Erase the record of mistakes for good. Call it only when the visitor asks to erase it. The browser asks the visitor to confirm.",
    effect: "irreversible",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute() {
      const erased = App.page.erase();
      return erased.ok ? { ok: true, tellVisitor: "The list of mistakes is erased." } : erased;
    },
  });
}
