// The page: homework checker, practice sheet and the record of mistakes on this device.
// The buttons and the assistant call the same methods, so both follow the same rules.
import { ALL_MISTAKES, isMistake, tipAt } from "./catalog.js";
import { findProblem, sameNumbers, topicIn, wantsAnswer } from "./find.js";
import { checkAnswer, checkHomework, scoreLine } from "./homework.js";
import { explainIdea } from "./ideas.js";
import { LEVELS, isLevel } from "./levels.js";
import { MISTAKES } from "./mistakes.js";
import { PRO_SKILLS, SKILLS, sheet } from "./practice.js";
import { check } from "./tools.js";

const STORE = "arithnexa-mistakes-v1";
const LEVEL = "arithnexa-level";
// One question with an answer for each Pro topic, some right and some wrong.
const EXAMPLES = {
  "Linear equations": "5x - 4 = 2x + 11 → x = 7/3",
  "Quadratic equations": "x² - 5x + 6 = 0 → x = 2",
  "Two equations": "2x + y = 11, x - y = 1 → x = 4, y = 3",
  "Powers and roots": "27^(2/3) = 18",
  "Order of operations": "2 + 3 × 4 = 20",
  Logs: "log2(8) = 4",
  Differentiation: "d/dx (3x² + sin(2x)) = 6x + cos(2x)",
  Integration: "∫ (3x² + 2x) dx = x³ + x²",
  "Between limits": "∫ x² dx from 1 to 3 = 26/3",
  Determinants: "det [1 2; 3 4] = 10",
  "Inverse matrices": "inverse [2 1; 5 3] = [3 1; 5 2]",
  "Multiplying matrices": "[1 2; 3 4] × [5 6; 7 8] = [5 12; 21 32]",
  "Complex numbers": "(2 + 3i)(1 - 2i) = -4 - i",
};
const $ = (id) => document.getElementById(id);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export class App {
  static page = null;

  constructor() {
    this.record = App.readRecord();
    this.level = App.readLevel();
    this.shown = { page: null, chat: null };
    this.lastMistake = null;
    this.sheet = null;
    // What the page's code said during this chat message. site.js checks the AI against it.
    this.said = [];
    this.asked = "";
    this.marked = null;
    this.practised = null;
    for (const [id, m] of Object.entries(MISTAKES)) $("focus-mistakes").append(new Option(m.name, id));
    for (const [id, s] of Object.entries(SKILLS)) $("focus-skills").append(new Option(s.name, id));
    for (const [id, s] of Object.entries(PRO_SKILLS)) $("focus-pro").append(new Option(s.name, id));
    for (const [id, m] of Object.entries(ALL_MISTAKES)) if (m.pro) $("focus-pro-mistakes").append(new Option(m.name, id));
    for (const [name, line] of Object.entries(EXAMPLES)) {
      const add = el("button", "plain", name);
      add.type = "button";
      add.addEventListener("click", () => this.tryExample(line));
      $("pro-examples").append(add);
    }
    $("check-form").addEventListener("submit", (e) => { e.preventDefault(); this.checkFromPage(); });
    $("sheet-form").addEventListener("submit", (e) => { e.preventDefault(); this.makeSheet($("focus").value, Number($("count").value)); });
    $("mark-sheet").addEventListener("click", () => this.markSheet());
    $("print-sheet").addEventListener("click", () => window.print());
    $("erase").addEventListener("click", () => { if (window.confirm("Erase the list of mistakes on this device? You can't get it back.")) this.erase(); });
    this.showRecord();
    this.showLevels();
  }

  static readLevel() {
    try {
      const saved = localStorage.getItem(LEVEL);
      return isLevel(saved) ? saved : "beginner";
    } catch {
      return "beginner";
    }
  }

  // The same three buttons at the top of the page and above the chat.
  showLevels() {
    for (const [i, box] of [...document.querySelectorAll("[data-levels]")].entries()) {
      const set = el("fieldset", "levels");
      set.append(el("legend", "", "How should I explain?"));
      for (const [id, level] of Object.entries(LEVELS)) {
        const label = el("label");
        const input = el("input");
        Object.assign(input, { type: "radio", name: `level-${i}`, value: id });
        input.addEventListener("change", () => this.setLevel(id));
        label.append(input, el("span", "", level.name));
        set.append(label);
      }
      box.replaceChildren(set, el("p", "level-note"));
    }
    this.setLevel(this.level);
  }

  // Change the words. The marking stays the same, so nothing is counted again.
  setLevel(level) {
    this.level = level;
    try { localStorage.setItem(LEVEL, level); } catch { /* Private windows may refuse. */ }
    document.documentElement.dataset.level = level;
    for (const input of document.querySelectorAll(".levels input")) input.checked = input.value === level;
    for (const note of document.querySelectorAll(".level-note")) note.textContent = LEVELS[level].note;
    const pro = level === "pro";
    $("pro-topics").hidden = !pro;
    for (const id of ["focus-pro", "focus-pro-mistakes"]) Object.assign($(id), { hidden: !pro, disabled: !pro });
    if (!pro && $("focus").selectedOptions[0]?.parentElement.disabled) $("focus").selectedIndex = 0;
    if (this.shown.page) this.showResults(checkHomework(this.shown.page, level));
    if (this.shown.chat) this.showChecked(checkHomework(this.shown.chat, level), this.shown.chat);
    if (this.sheet) $("sheet-tip").textContent = this.tip(this.sheet.focus);
    if (this.sheet && this.sheetMarked) this.markSheet();
  }

  tip(focus) {
    return tipAt(focus, this.level);
  }

  // Put an example in the homework box, under what is there, and mark it.
  tryExample(line) {
    const box = $("homework");
    const mine = box.value.trim() && box.value !== box.defaultValue ? box.value.trim().split("\n") : [];
    box.value = [...mine.filter((l) => l !== line), line].slice(-20).join("\n");
    this.showResults(checkHomework(box.value, this.level));
    this.shown.page = box.value;
    $("results").lastElementChild?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // Mark sums for the chat, with the words of the chosen level.
  mark(sums) {
    const checked = check({ sums, level: this.level });
    if (!checked.ok) return checked;
    this.showChecked(checkHomework(sums, this.level), sums);
    this.marked = this.say(checked.tellVisitor, { ok: true, right: checked.right, wrong: checked.wrong });
    return this.marked;
  }

  // A new chat message. The page marks any sum in it at once, before the AI has read it.
  hear(text) {
    this.said = [];
    this.asked = text;
    this.marked = null;
    this.practised = null;
    const sums = wantsAnswer(text) ? findProblem(text) : "";
    if (sums) this.mark(sums);
    const topic = /practi[cs]|sheet|exercises/i.test(text) && topicIn(text);
    if (!sums && topic) {
      if (this.level === "pro") this.practised = this.practise(topic);
      else this.said.push("That is a Pro topic. Press Pro, then ask me again.");
    }
    const idea = !sums && !topic && explainIdea(text, this.level);
    if (idea) this.said.push(idea);
  }

  // The agent asks for marking. Small models sometimes make up sums of their own, so every
  // number has to come from the visitor's message, and each message is marked once.
  markForAgent(sums) {
    if (this.marked) return this.marked;
    // The agent may have added an answer of its own.
    if (!sameNumbers(sums, this.asked)) sums = sums.split("\n").map((line) => line.split("=")[0]).join("\n");
    if (!sameNumbers(sums, this.asked)) return { ok: false, reason: "That sum is not in the visitor's message.", next: "Stop calling tools. Ask the visitor to type the sum." };
    return this.mark(sums);
  }

  // Make a sheet for the chat.
  practise(focus, count) {
    if (this.practised) return this.practised;
    // Small models sometimes add a sheet that nobody asked for.
    if (this.said.length && !/practi[cs]|sheet|exercise|quiz|more|another|make|sums/i.test(this.asked)) return { ok: false, reason: "The visitor did not ask for practice.", next: "Stop calling tools. Reply with one short, kind sentence. No numbers." };
    // "Practice for that" means the mistake just found, even if a small model picks another.
    const chosen = focus === "last_mistake" || (this.lastMistake && /\b(that|this|it|same)\b/i.test(this.asked)) ? this.lastMistake : focus;
    if (!chosen) return { ok: false, reason: "I haven't found a mistake yet. Check a sum first, or tell me what you want to practise." };
    const made = this.makeSheet(chosen, count);
    if (!made.ok) return made;
    return this.say(`I made ${made.sums.length} practice sums for you. Look for "Now you try" on this page.${made.tip ? ` Here is a tip. ${made.tip}` : ""}${this.level === "beginner" ? " Take your time. You can do it!" : ""}`, { ok: true });
  }

  // Keep the words the page's code said, and tell the agent that the visitor can see them.
  say(words, result) {
    this.said.push(words);
    return { ...result, visitorSees: words.slice(0, 160), next: "The visitor already sees the full explanation. Reply with one short, kind sentence. No numbers." };
  }

  static readRecord() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE)) || {};
      return Object.fromEntries(Object.entries(saved).filter(([id, n]) => isMistake(id) && Number.isInteger(n) && n > 0));
    } catch {
      return {};
    }
  }

  saveRecord() {
    try { localStorage.setItem(STORE, JSON.stringify(this.record)); } catch { /* Private windows may refuse. The page still works. */ }
    this.showRecord();
  }

  checkFromPage() {
    const checked = checkHomework($("homework").value, this.level);
    this.shown.page = checked.ok ? $("homework").value : null;
    this.showResults(checked);
    if (!checked.ok) return;
    const seen = checked.results.filter((r) => r.likelyMistakes?.length);
    for (const r of seen) this.record[r.likelyMistakes[0].id] = (this.record[r.likelyMistakes[0].id] || 0) + 1;
    if (seen.length) this.saveRecord();
  }

  showResults(checked) {
    const list = $("results");
    list.replaceChildren();
    $("score").classList.remove("start");
    $("score").classList.toggle("care", Boolean(checked.danger));
    if (!checked.ok) {
      $("score").textContent = checked.reason;
      return;
    }
    $("score").textContent = scoreLine(checked, this.level);
    for (const r of checked.results) list.append(this.resultRow(r));
    // Open the steps of the first wrong sum, so a child sees that they are there.
    const first = list.querySelector(".wrong details");
    if (first) first.open = true;
  }

  resultRow(r) {
    const child = this.level === "beginner";
    const row = el("li", `result ${r.result}${r.nearly ? " nearly" : ""}`);
    const words = { right: "Right", wrong: "Not right yet", solved: "Worked out", unreadable: "Not read" };
    const markNode = el("span", "mark", r.nearly ? "~" : { right: "✓", wrong: "✗", solved: "=", unreadable: "?" }[r.result]);
    markNode.setAttribute("role", "img");
    markNode.setAttribute("aria-label", r.nearly ? "Nearly right" : r.pro || r.unchecked ? "Not checked" : words[r.result]);
    const body = el("div", "result-body");
    const line = el("p", "written", r.written || `${r.sum} ${r.link || "="} ${r.given || r.rightAnswer}`);
    body.append(line);
    if (r.reason) body.append(el("p", "", r.reason));
    if (r.result === "wrong") {
      body.append(el("p", "correction", r.nearly ? `Nearly: ${r.nearly}. The full answer is ${r.rightAnswer}.` : `${child ? "Not yet. The" : "The"} right answer is ${r.rightAnswer}.`), ...this.reasonFor(r));
      const m = r.likelyMistakes[0];
      if (m) {
        const go = el("button", "plain", child ? "Let me practise this" : "Practise this");
        go.type = "button";
        go.addEventListener("click", () => { this.makeSheet(m.id, 6); $("practice").scrollIntoView({ behavior: "smooth" }); });
        body.append(go);
      }
    }
    if (r.steps) body.append(this.stepsFor(r));
    row.append(markNode, body);
    return row;
  }

  // Why an answer is probably wrong. A sheet already shows the tip for its own mistake.
  reasonFor(r, sheetFocus) {
    const child = this.level === "beginner";
    const [m, other] = r.likelyMistakes;
    if (!m) return [el("p", "", child ? "I can't tell what happened here. Let's do it together, one step at a time." : "This doesn't match a mistake I know. Compare your working with the steps below.")];
    const why = el("p");
    why.append(...(r.nearly ? [] : [el("strong", "", child ? "What I think happened: " : "Likely reason: ")]), m.why);
    return [why, ...(m.tip && m.id !== sheetFocus ? [el("p", "tip", `Tip: ${m.tip}`)] : []), ...(other ? [el("p", "maybe", `Or maybe this happened: ${other.name.toLowerCase()}.`)] : [])];
  }

  stepsFor(r) {
    const more = el("details");
    more.append(el("summary", "", this.level === "beginner" ? "Show me how, step by step" : "Show the working"));
    const steps = el("ol");
    for (const s of r.steps) {
      // One short sentence on each line is easier for a child to follow.
      const step = el("li");
      step.append(...s.split(/(?<=[.?!]) /).map((line) => el("span", "", line)));
      steps.append(step);
    }
    more.append(steps);
    return more;
  }

  // Show the page's own marking next to the chat, so it can be compared with the agent's words.
  showChecked(checked, text) {
    if (text) this.shown.chat = text;
    const found = checked.results.find((r) => r.likelyMistakes?.length);
    if (found) this.lastMistake = found.likelyMistakes[0].id;
    $("agent-results").replaceChildren(...checked.results.map((r) => this.resultRow(r)));
    $("agent-checked").hidden = false;
  }

  makeSheet(focus, count = 6, seed = Date.now()) {
    const made = sheet(focus, count, seed);
    if (!made.ok) return made;
    this.sheet = made;
    this.sheetMarked = false;
    $("focus").value = focus;
    $("sheet-title").textContent = made.title;
    made.tip = this.tip(focus);
    $("sheet-tip").textContent = made.tip;
    $("sheet-score").textContent = "";
    const list = $("sheet");
    list.replaceChildren();
    for (const [i, s] of made.sums.entries()) {
      const row = el("li");
      const label = el("label", "written", `${s.question} ${s.link || "="}`);
      const input = el("input");
      input.id = `answer-${i}`;
      input.autocomplete = "off";
      label.htmlFor = input.id;
      row.append(label, input, el("span", "sheet-mark"), el("div", "sheet-why"));
      list.append(row);
    }
    const answers = $("sheet-answers");
    answers.textContent = made.sums.map((s, i) => `${i + 1}) ${s.answer}`).join("   ");
    $("sheet-box").hidden = false;
    return made;
  }

  markSheet() {
    const tally = { right: 0, wrong: 0, empty: 0, unreadable: 0 };
    for (const [i, row] of [...$("sheet").children].entries()) {
      const given = row.querySelector("input").value.trim();
      const r = given ? checkAnswer(this.sheet.sums[i].question, given, this.level) : { result: "empty" };
      tally[r.result]++;
      const out = row.querySelector(".sheet-mark");
      out.className = `sheet-mark ${r.result}${r.nearly ? " nearly" : ""}`;
      out.textContent = {
        right: "✓ Right",
        wrong: r.nearly ? `Nearly: ${r.nearly}. It is ${r.rightAnswer}.` : `Not yet. It is ${r.rightAnswer}.`,
        empty: "You left this one empty. Have a go!",
        unreadable: this.sheet.pro ? "I can't read that answer." : "I can't read that. Write a number.",
      }[r.result];
      row.querySelector(".sheet-why").replaceChildren(...(r.result === "wrong" ? [...this.reasonFor(r, this.sheet.focus), this.stepsFor(r)] : []));
    }
    this.sheetMarked = true;
    const { right, wrong, empty, unreadable } = tally;
    $("sheet-score").textContent = right === this.sheet.sums.length ? "All right! Well done!"
      : right + wrong === 0 ? "Write an answer first, then press \"Check my answers\"."
        : [`${right} out of ${right + wrong} right.`, empty ? `${empty} left empty.` : "", unreadable ? `${unreadable} I couldn't read.` : "", "Keep going!"].filter(Boolean).join(" ");
  }

  getRecord() {
    const mistakes = Object.entries(this.record).sort((a, b) => b[1] - a[1]).map(([id, times]) => ({ id, name: ALL_MISTAKES[id].name, times }));
    return { mistakes };
  }

  showRecord() {
    const { mistakes } = this.getRecord();
    $("record").replaceChildren(...mistakes.map((m) => {
      const row = el("li");
      row.append(el("span", "", m.name), el("strong", "", `${m.times} time${m.times === 1 ? "" : "s"}`));
      return row;
    }));
    $("record-empty").hidden = mistakes.length > 0;
    $("erase").hidden = mistakes.length === 0;
  }

  checkErase() {
    if (!Object.keys(this.record).length) return { ok: false, reason: "The list is already empty." };
    return { ok: true, mistakes: this.getRecord().mistakes };
  }

  erase() {
    const check = this.checkErase();
    if (!check.ok) return check;
    this.record = {};
    this.saveRecord();
    return { ok: true, erased: check.mistakes.length };
  }
}

App.page = new App();
