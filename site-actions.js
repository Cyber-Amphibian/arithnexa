// The actions the assistant on this page can call.
import { App } from "./js/app.js";
import { CHECK, SHEET_SCHEMA } from "./js/tools.js";

// "last_mistake" saves the model from having to remember an id between messages.
const PAGE_SHEET = structuredClone(SHEET_SCHEMA);
PAGE_SHEET.properties.focus.enum.unshift("last_mistake");
PAGE_SHEET.properties.focus.description = "last_mistake for the mistake just found. Otherwise a mistake or a skill, such as forgot_carry, multiply or percent.";

export function registerActions(actions) {
  actions.register({ ...CHECK, execute: ({ sums }) => App.page.markForAgent(sums) });
  actions.register({
    name: "make_practice_sheet",
    description: "Put a new practice sheet on the page, replacing the last one. Call it only when the visitor asks for practice. For a mistake, every sum is one where that mistake gives a wrong answer.",
    effect: "write",
    inputSchema: PAGE_SHEET,
    execute({ focus, count }) {
      return App.page.practise(focus, count);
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
