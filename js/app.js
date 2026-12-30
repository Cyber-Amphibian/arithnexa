// The page: homework checker, practice sheet and the record of mistakes on this device.
// The buttons and the assistant call the same methods, so both follow the same rules.
import { checkHomework } from "./homework.js";
import { MISTAKES } from "./mistakes.js";
import { LEVELS, isLevel, tipFor } from "./levels.js";
import { SKILLS, sheet } from "./practice.js";
import { mark, parse } from "./sums.js";
import { check } from "./tools.js";

const STORE = "arithnexa-mistakes-v1";
const LEVEL = "arithnexa-level";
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
    for (const [id, m] of Object.entries(MISTAKES)) $("focus-mistakes").append(new Option(m.name, id));
    for (const [id, s] of Object.entries(SKILLS)) $("focus-skills").append(new Option(s.name, id));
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
    if (this.shown.page) this.showResults(checkHomework(this.shown.page, level));
    if (this.shown.chat) this.showChecked(checkHomework(this.shown.chat, level), this.shown.chat);
    if (this.sheet) $("sheet-tip").textContent = this.tip(this.sheet.focus);
  }

  tip(focus) {
    if (!Object.hasOwn(MISTAKES, focus)) return "";
    return this.level === "beginner" ? MISTAKES[focus].tip : tipFor(focus);
  }

  // Mark sums for the chat, with the words of the chosen level.
  mark(sums) {
    const checked = check({ sums, level: this.level });
    if (!checked.ok) return checked;
    this.showChecked(checkHomework(sums, this.level), sums);
    return this.say(checked.tellVisitor, { ok: true, right: checked.right, wrong: checked.wrong });
  }

  // Keep the words the page's code said, and tell the agent that the visitor can see them.
  say(words, result) {
    this.said.push(words);
    return { ...result, visitorSees: words.slice(0, 160), next: "The visitor already sees the full explanation. Reply with one short, kind sentence. No numbers." };
  }

  static readRecord() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE)) || {};
      return Object.fromEntries(Object.entries(saved).filter(([id, n]) => Object.hasOwn(MISTAKES, id) && Number.isInteger(n) && n > 0));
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
    const child = this.level === "beginner";
    const list = $("results");
    list.replaceChildren();
    $("score").classList.toggle("care", Boolean(checked.danger));
    if (!checked.ok) {
      $("score").textContent = checked.reason;
      return;
    }
    const total = checked.right + checked.wrong;
    const cheer = !total ? "" : checked.right === total ? (child ? "All right! Well done!" : "All right.") : `${checked.right} out of ${total} right.${child ? " Let's look at the others together." : ""}`;
    $("score").textContent = [cheer, checked.solved ? `${checked.solved} worked out for you.` : "", checked.unreadable ? `${checked.unreadable} I couldn't read.` : ""].filter(Boolean).join(" ");
    for (const r of checked.results) list.append(this.resultRow(r));
    // Open the steps of the first wrong sum, so a child sees that they are there.
    const first = list.querySelector(".wrong details");
    if (first) first.open = true;
  }

  resultRow(r) {
    const child = this.level === "beginner";
    const row = el("li", `result ${r.result}`);
    const words = { right: "Right", wrong: "Not right yet", solved: "Worked out", unreadable: "Not read" };
    const markNode = el("span", "mark", { right: "✓", wrong: "✗", solved: "=", unreadable: "?" }[r.result]);
    markNode.setAttribute("role", "img");
    markNode.setAttribute("aria-label", words[r.result]);
    const body = el("div", "result-body");
    const line = el("p", "written", r.written || (r.given ? `${r.sum} = ${r.given}` : `${r.sum} = ${r.rightAnswer}`));
    body.append(line);
    if (r.reason) body.append(el("p", "", r.reason));
    if (r.result === "wrong") {
      body.append(el("p", "correction", `${child ? "Not yet. The" : "The"} right answer is ${r.rightAnswer}.`));
      const m = r.likelyMistakes[0];
      if (m) {
        const why = el("p");
        why.append(el("strong", "", child ? "What I think happened: " : "Likely reason: "), m.why);
        body.append(why);
        if (m.tip) body.append(el("p", "tip", `Tip: ${m.tip}`));
        if (r.likelyMistakes[1]) body.append(el("p", "maybe", `Or maybe this happened: ${r.likelyMistakes[1].name.toLowerCase()}.`));
        const go = el("button", "plain", child ? "Let me practise this" : "Practise this");
        go.type = "button";
        go.addEventListener("click", () => { this.makeSheet(m.id, 6); $("practice").scrollIntoView({ behavior: "smooth" }); });
        body.append(go);
      } else {
        body.append(el("p", "", child ? "I can't tell what happened here. Let's do it together, one step at a time." : "This doesn't match a mistake I know. Compare your working with the steps below."));
      }
    }
    if (r.steps) {
      const more = el("details");
      more.append(el("summary", "", child ? "Show me how, step by step" : "Show the working"));
      const steps = el("ol");
      for (const s of r.steps) {
        // One short sentence on each line is easier for a child to follow.
        const step = el("li");
        step.append(...s.split(/(?<=[.?!]) /).map((line) => el("span", "", line)));
        steps.append(step);
      }
      more.append(steps);
      body.append(more);
    }
    row.append(markNode, body);
    return row;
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
    $("focus").value = focus;
    $("sheet-title").textContent = made.title;
    made.tip = this.tip(focus);
    $("sheet-tip").textContent = made.tip;
    $("sheet-score").textContent = "";
    const list = $("sheet");
    list.replaceChildren();
    for (const [i, s] of made.sums.entries()) {
      const row = el("li");
      const label = el("label", "written", `${s.question} =`);
      const input = el("input");
      input.id = `answer-${i}`;
      input.autocomplete = "off";
      label.htmlFor = input.id;
      row.append(label, input, el("span", "sheet-mark"));
      list.append(row);
    }
    const answers = $("sheet-answers");
    answers.textContent = made.sums.map((s, i) => `${i + 1}) ${s.answer}`).join("   ");
    $("sheet-box").hidden = false;
    return made;
  }

  markSheet() {
    let right = 0;
    for (const [i, row] of [...$("sheet").children].entries()) {
      const given = row.querySelector("input").value.trim();
      const out = row.querySelector(".sheet-mark");
      const ok = given ? mark(parse(this.sheet.sums[i].question).sum, given) : null;
      if (ok) right++;
      out.className = `sheet-mark ${ok === null ? "" : ok ? "right" : "wrong"}`;
      out.textContent = ok === null ? (given ? "Write a number" : "") : ok ? "✓ Right" : `Not yet. It is ${this.sheet.sums[i].answer}.`;
    }
    $("sheet-score").textContent = right === this.sheet.sums.length ? "All right! Well done!" : `${right} out of ${this.sheet.sums.length} right. Keep going!`;
  }

  getRecord() {
    const mistakes = Object.entries(this.record).sort((a, b) => b[1] - a[1]).map(([id, times]) => ({ id, name: MISTAKES[id].name, times }));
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
