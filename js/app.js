// The page: homework checker, practice sheet and the record of mistakes on this device.
// The buttons and the assistant call the same methods, so both follow the same rules.
import { checkHomework } from "./homework.js";
import { MISTAKES } from "./mistakes.js";
import { SKILLS, sheet } from "./practice.js";
import { mark, parse } from "./sums.js";

const STORE = "arithnexa-mistakes-v1";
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
    const checked = checkHomework($("homework").value);
    const list = $("results");
    list.replaceChildren();
    $("score").classList.toggle("care", Boolean(checked.danger));
    if (!checked.ok) {
      $("score").textContent = checked.reason;
      return;
    }
    const total = checked.right + checked.wrong;
    const cheer = !total ? "" : checked.right === total ? "All right! Well done!" : `${checked.right} out of ${total} right.${checked.wrong ? " Let's look at the others together." : ""}`;
    $("score").textContent = [cheer, checked.solved ? `${checked.solved} worked out for you.` : "", checked.unreadable ? `${checked.unreadable} I couldn't read.` : ""].filter(Boolean).join(" ");
    for (const r of checked.results) list.append(this.resultRow(r));
    // Open the steps of the first wrong sum, so a child sees that they are there.
    const first = list.querySelector(".wrong details");
    if (first) first.open = true;
    const seen = checked.results.filter((r) => r.likelyMistakes?.length);
    for (const r of seen) this.record[r.likelyMistakes[0].id] = (this.record[r.likelyMistakes[0].id] || 0) + 1;
    if (seen.length) this.saveRecord();
  }

  resultRow(r) {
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
      body.append(el("p", "correction", `Not yet. The right answer is ${r.rightAnswer}.`));
      const m = r.likelyMistakes[0];
      if (m) {
        const why = el("p");
        why.append(el("strong", "", "What I think happened: "), m.why);
        body.append(why, el("p", "tip", `Tip: ${m.tip}`));
        if (r.likelyMistakes[1]) body.append(el("p", "maybe", `Or maybe this happened: ${r.likelyMistakes[1].name.toLowerCase()}.`));
        const go = el("button", "plain", "Let me practise this");
        go.type = "button";
        go.addEventListener("click", () => { this.makeSheet(m.id, 6); $("practice").scrollIntoView({ behavior: "smooth" }); });
        body.append(go);
      } else {
        body.append(el("p", "", "I can't tell what happened here. Let's do it together, one step at a time."));
      }
    }
    if (r.steps) {
      const more = el("details");
      more.append(el("summary", "", "Show me how, step by step"));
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
  showChecked(checked) {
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
