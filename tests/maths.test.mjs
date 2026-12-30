// Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checkHomework } from "../js/homework.js";
import { MISTAKES, diagnose, givenBy } from "../js/mistakes.js";
import { SKILLS, rng, sheet } from "../js/practice.js";
import { answer, mark, parse, steps } from "../js/sums.js";
import { CHECK, check } from "../js/tools.js";

const one = (line) => checkHomework(line).results[0];

test("whole number answers match ordinary arithmetic", () => {
  const r = rng(1);
  for (let i = 0; i < 4000; i++) {
    const a = Math.floor(r() * 2000);
    const b = 1 + Math.floor(r() * 300);
    assert.equal(answer(parse(`${a} + ${b}`).sum), String(a + b));
    assert.equal(answer(parse(`${a} - ${b}`).sum), String(a - b));
    assert.equal(answer(parse(`${a} × ${b}`).sum), String(a * b));
    assert.equal(mark(parse(`${a} ÷ ${b}`).sum, `${Math.floor(a / b)} r ${a % b}`), true);
  }
});

test("fractions, decimals and percentages match worked answers", () => {
  const known = {
    "1/2 + 1/3": "5/6", "3/8 + 2/8": "5/8", "3/4 - 1/2": "1/4", "2/3 × 3/5": "2/5", "3/4 ÷ 1/2": "3/2", "1 1/2 + 1/4": "7/4",
    "0.1 + 0.2": "0.3", "3.5 + 0.25": "3.75", "1.2 × 0.3": "0.36", "7.5 ÷ 2.5": "3", "2/3 of 24": "16", "20% of 60": "12", "12.5% of 80": "10", "22 ÷ 3": "7 r 1", "₦1,250 - ₦999": "251",
  };
  for (const [q, a] of Object.entries(known)) assert.equal(answer(parse(q).sum), a, q);
});

test("the last step always ends on the right answer", () => {
  for (const skill of Object.keys(SKILLS)) {
    for (const s of sheet(skill, 12, 5).sums) {
      const list = steps(parse(s.question).sum);
      const last = list.at(-1).replace("remainder", "r");
      assert.ok(last.includes(s.answer.split(" (")[0]), `${s.question}: ${last}`);
    }
  }
});

test("every simple sum written inside a step is true", () => {
  let checked = 0;
  for (const skill of Object.keys(SKILLS)) {
    for (const s of sheet(skill, 12, 9).sums) {
      for (const step of steps(parse(s.question).sum)) {
        for (const m of step.matchAll(/(?<![\d./+] ?|[+×-] )(\d+(?:\.\d+)?) ([+×÷-]) (\d+(?:\.\d+)?) = (\d+(?:\.\d+)?)(?![\d/]| r)/g)) {
          const [a, b, c] = [+m[1], +m[3], +m[4]];
          const v = { "+": a + b, "-": a - b, "×": a * b, "÷": a / b }[m[2]];
          assert.ok(Math.abs(v - c) < 1e-9, `${s.question}: ${m[0]}`);
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 200);
});

test("classic wrong answers get the right reason", () => {
  const known = {
    "47 + 38 = 75": "forgot_carry", "47 + 38 = 715": "wrote_whole_column", "62 - 38 = 36": "smaller_from_larger", "62 - 38 = 34": "borrowed_not_reduced", "47 × 6 = 242": "forgot_times_carry",
    "23 × 14 = 115": "missed_placeholder", "7 × 8 = 48": "tables_slip", "17 ÷ 5 = 3": "left_out_remainder", "1/5 + 2/5 = 3/10": "added_bottoms", "1/2 + 1/3 = 2/3": "tops_only",
    "3/4 ÷ 1/2 = 3/8": "forgot_flip", "2/3 of 24 = 8": "one_part_only", "20% of 60 = 3": "divided_by_percent", "3.5 + 0.25 = 0.60": "lined_up_right", "40 × 5 = 20": "point_in_wrong_place",
  };
  for (const [line, id] of Object.entries(known)) {
    const r = one(line);
    assert.equal(r.result, "wrong", line);
    assert.equal(r.likelyMistakes[0]?.id, id, line);
  }
  assert.deepEqual(one("47 × 6 = 9999").likelyMistakes, []);
});

test("equal answers in another form are right", () => {
  for (const line of ["1/2 + 1/4 = 6/8", "17 ÷ 5 = 3.4", "17 ÷ 5 = 3 r 2", "1/2 + 1/2 = 1", "900 + 350 = 1,250"]) assert.equal(one(line).result, "right", line);
});

test("unclear lines are never marked", () => {
  for (const line of ["hello", "5 ÷ 0 = 0", "3 + 4 + 5 = 12", "x + 2 = 5", "4 + 4 = eight", "<b>1</b>"]) assert.equal(one(line).result, "unreadable", line);
  assert.equal(checkHomework("").ok, false);
  assert.equal(checkHomework("1/5 + 2/5 = 3/10, 20% of 60 = 12 and 1,250 + 1 = 1,251").right, 2);
  assert.equal(checkHomework("1+1\n".repeat(21)).ok, false);
});

test("every sum on a mistake's sheet catches that mistake", () => {
  for (const id of Object.keys(MISTAKES)) {
    const made = sheet(id, 12, 11);
    assert.equal(made.sums.length, 12, id);
    for (const s of made.sums) {
      const { sum } = parse(s.question);
      const wrong = givenBy(id, sum);
      assert.ok(wrong.length, `${id}: ${s.question}`);
      const text = wrong[0].d === 1n ? `${wrong[0].n}` : `${wrong[0].n}/${wrong[0].d}`;
      if (Math.max(...text.split("/").map((t) => t.replace("-", "").length)) <= 9) assert.ok(diagnose(sum, text).length, `${id}: ${s.question} = ${text}`);
    }
  }
  assert.equal(sheet("constructor").ok, false);
});

test("other sites get the same marking, and at most 10 sums", () => {
  assert.equal(CHECK.effect, "read");
  assert.equal(check({ sums: "47 × 6 = 242" }).mistakes[0], "forgot_times_carry");
  assert.match(check({ sums: "62 - 38 = 36" }).tellVisitor, /not right\. The right answer is 24\./);
  assert.equal(check({ sums: "1 + 1\n".repeat(11) }).ok, false);
});

test("the offline file list is up to date", () => {
  const before = readFileSync("sw-files.js", "utf8");
  execFileSync("node", ["make-offline-list.mjs"]);
  assert.equal(readFileSync("sw-files.js", "utf8"), before, "Run ./build.sh");
});
