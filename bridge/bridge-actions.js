// The two reads any agent site may use. They hold no personal data and need no page.
import { sheet } from "../js/practice.js";
import { CHECK_FOR_SITES, SHEET_FOR_SITES, check } from "../js/tools.js";

const EVERY_SITE = ["*"];

export function registerActions(actions) {
  actions.register({ ...CHECK_FOR_SITES, availability: "bridge", callerOrigins: EVERY_SITE, execute: check });
  actions.register({
    name: "make_practice_sheet",
    description: "Make practice sums with answers. For a mistake, every sum is one where that mistake gives a wrong answer. Changes nothing.",
    effect: "read",
    availability: "bridge",
    callerOrigins: EVERY_SITE,
    inputSchema: SHEET_FOR_SITES,
    execute: ({ focus, count }) => sheet(focus, count),
  });
}
