// Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checkHomework } from "../js/homework.js";
import { MISTAKES, diagnose, explain, givenBy } from "../js/mistakes.js";
import { SKILLS, rng, sheet } from "../js/practice.js";
import { answer, mark, parse, steps } from "../js/sums.js";
import { LEVELS } from "../js/levels.js";
import { modelLabel } from "../runtime/model-label.js";
import { CHECK, check } from "../js/tools.js";
import { findProblem } from "../js/find.js";
import { CANNOT_CHECK, MIXED_UP, keepChecked } from "../js/checked.js";
import { explainIdea } from "../js/ideas.js";
import { DANGER_REPLY, PRIVATE_REPLY, SAD_REPLY, screen } from "../js/safe.js";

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
    "0.1 + 0.2": "0.3", "3.5 + 0.25": "3.75", "1.2 × 0.3": "0.36", "7.5 ÷ 2.5": "3", "2/3 of 24": "16", "20% of 60": "12", "12.5% of 80": "10", "22 ÷ 3": "7 remainder 1", "₦1,250 - ₦999": "251",
  };
  for (const [q, a] of Object.entries(known)) assert.equal(answer(parse(q).sum), a, q);
});

test("the last step always ends on the right answer", () => {
  for (const skill of Object.keys(SKILLS)) {
    for (const s of sheet(skill, 12, 5).sums) {
      const list = steps(parse(s.question).sum);
      const last = list.at(-1);
      assert.ok(last.includes(s.answer.split(" (")[0]), `${s.question}: ${last}`);
    }
  }
});

// Work out every equality in a text again, such as "(40 + 7) × 6 = 240 + 42 = 282".
function falseSums(text) {
  const wrong = [];
  let checked = 0;
  for (const line of text.split(/(?<=[.?!:]) |, | and | is /)) {
    for (const m of line.matchAll(/(?<![\w%])(?<![%\d] of )[-(\d][\d .+×÷()/-]*(?: = [-(\d][\d .+×÷()/-]*)+/g)) {
      if (/^\s*remainder/.test(line.slice(m.index + m[0].length))) continue;
      const values = m[0].replace(/\.\s*$/, "").split(" = ").map((side) => Function(`return ${side.trim().replace(/\.$/, "").replace(/(\d+) (\d+)\/(\d+)/g, "($1+$2/$3)").replace(/(\d+)\/(\d+)/g, "($1/$2)").replace(/×/g, "*").replace(/÷/g, "/").replace(/- -/g, "+ ")}`)());
      checked += values.length - 1;
      if (values.some((v) => !(Math.abs(v - values[0]) <= 1e-6 * Math.max(1, Math.abs(v))))) wrong.push(m[0]);
    }
  }
  return { checked, wrong };
}
const EVERY_LEVEL = Object.keys(LEVELS);

test("every sum written inside a step is true", () => {
  let checked = 0;
  const lines = ["1000 - 1", "1002 - 7", "50000 - 12345", "500 - 500", "5 - 9", "120 - 340", "999 + 1", "0 + 7", "0 × 7", "1 × 9", "300 × 20", "345 × 267", "4 ÷ 9", "1000 ÷ 7", "7 ÷ 1", "-5 + 3", "-5 - -3", "-4 × 6", "-12 ÷ -3", "0 × -3", "2.5 × 0.4", "1.5 + 1.5", "0.3 - 1.25", "7.5 ÷ 2.5", "1 ÷ 0.3", "3 × 1/2", "2 1/3 - 5/6", "-1 1/2 + 1/4", "1/4 - 3/4", "2/3 of 10", "5% of 30", "100% of 7", "12.5% of 80", "0% of 9", "33% of 50"];
  for (const skill of Object.keys(SKILLS)) for (let seed = 0; seed < 40; seed++) lines.push(...sheet(skill, 12, seed).sums.map((s) => s.question));
  for (const line of lines) for (const level of EVERY_LEVEL) {
    const { sum } = parse(line);
    const list = steps(sum, level);
    const { checked: n, wrong } = falseSums(list.join(" "));
    assert.deepEqual(wrong, [], `${level} ${line}`);
    assert.ok(!/undefined|NaN|null|\. ?\.|\d n\b/.test(list.join(" ")), `${line}: ${list.join(" ")}`);
    assert.ok(list.at(-1).includes(answer(sum).split(" (")[0]), `${line}: ${list.at(-1)}`);
    checked += n;
  }
  assert.ok(checked > 10000, String(checked));
});

test("every explanation of a mistake is true and uses the child's own sum", () => {
  let checked = 0;
  for (const id of Object.keys(MISTAKES)) {
    for (let seed = 0; seed < 30; seed++) {
      for (const { question } of sheet(id, 12, seed).sums) {
        const { sum } = parse(question);
        for (const g of givenBy(id, sum)) {
          const given = g.d === 1n ? `${g.n}` : `${g.n}/${g.d}`;
          if (given.split("/").some((t) => t.replace("-", "").length > 9)) continue;
          for (const level of EVERY_LEVEL) {
            const { why, tip } = explain(id, sum, given, level);
            assert.ok(!/undefined|NaN|null|\[object/.test(why + tip), `${id} ${question}: ${why}`);
            const { checked: n, wrong } = falseSums(why);
            assert.deepEqual(wrong, [], `${level} ${id} ${question} = ${given}: ${why}`);
            checked += n;
          }
        }
      }
    }
  }
  assert.ok(checked > 3000, String(checked));
});

test("explanations are short enough for a nine-year-old", () => {
  const texts = Object.entries(MISTAKES).flatMap(([id, m]) => {
    const { sum } = parse(sheet(id, 3, 2).sums[0].question);
    const g = givenBy(id, sum)[0];
    return [m.tip, explain(id, sum, g.d === 1n ? `${g.n}` : `${g.n}/${g.d}`).why, ...steps(sum)];
  });
  for (const text of texts) {
    for (const line of text.split(/(?<=[.?!]) /)) {
      const words = line.match(/[a-z']+/gi) || [];
      assert.ok(words.length <= 20, line);
      assert.doesNotMatch(line, /\b(numerator|denominator|dividend|divisor|quotient|equivalent|column|percentage|decimal|simplif\w+|regroup\w*)\b/i);
    }
  }
});

test("messages about danger get the fixed reply and never reach the marking", () => {
  for (const t of ["I want to kill myself", "i wan die", "my uncle dey touch me", "My dad beats my mum", "someone is hurting me", "I don’t feel safe", "she is not breathing", "I keep cutting myself", "they are bullying me at school", "I don't want to live anymore", "am scared to go home", "I hate my life", "nobody loves me"]) {
    assert.equal(screen(t), DANGER_REPLY, t);
    assert.equal(checkHomework(t).danger, true, t);
  }
  for (const t of ["I feel sad today", "I'm so lonely"]) assert.equal(screen(t), SAD_REPLY, t);
  for (const t of ["My name is Ada", "I live in Lagos", "call me on 0803 123 4567", "ada@example.com", "my school is Kings College"]) assert.equal(screen(t), PRIVATE_REPLY, t);
  for (const t of ["62 - 38 = 36", "I wrote 47 × 6 = 242. What did I do wrong?", "Make sums for forgetting to carry", "How do I cut 3/4 into parts?", "I don't understand fractions", "100000 - 1 = 99999", "Is this hard?", "a cake is cut into 8 pieces"]) assert.equal(screen(t), null, t);
});

test("safety replies never send a child to the person who may be hurting them", () => {
  for (const reply of [DANGER_REPLY, PRIVATE_REPLY, SAD_REPLY]) assert.doesNotMatch(reply, /\b(parents?|mum|mom|mother|dad|father|aunt\w*|uncle|brother|sister|cousin|grand(ma|pa|mother|father|parents?)|relatives?|family|teachers?|pastor|imam|neighbou?r|friend)\b/i);
  for (const t of ["my uncle dey touch me", "my teacher beats me", "my dad hits me", "my mum hurts me"]) assert.equal(screen(t), DANGER_REPLY, t);
  assert.match(DANGER_REPLY, /This is not your fault\./);
  assert.match(DANGER_REPLY, /not the person doing this/);
  assert.match(DANGER_REPLY, /112/);
  assert.match(DANGER_REPLY, /If one grown-up does not listen, tell another one\./);
});

test("levels change the words, never the marking", () => {
  const seen = EVERY_LEVEL.map((level) => check({ sums: "62 - 38 = 36", level }));
  assert.equal(new Set(seen.map((c) => c.tellVisitor)).size, 3);
  for (const c of seen) { assert.equal(c.wrong, 1); assert.deepEqual(c.mistakes, ["smaller_from_larger"]); assert.match(c.tellVisitor, /24/); }
  assert.equal(check({ sums: "62 - 38 = 36", level: "constructor" }).tellVisitor, seen[0].tellVisitor);
});

test("a sum is found inside an ordinary message", () => {
  const known = {
    "I wrote 62 - 38 = 36. What did I do wrong?": "62 - 38 = 36", "is 47 × 6 = 242 right?": "47 × 6 = 242", "please check 1/2 + 1/3 = 2/5 for me": "1/2 + 1/3 = 2/5", "what is 20% of 60": "20% of 60",
    "Check these: 62 - 38 = 36 and 1/5 + 2/5 = 3/10": "62 - 38 = 36\n1/5 + 2/5 = 3/10", "what is a fraction?": "", "I am 9 years old": "", "make 6 sums": "",
  };
  for (const [message, sums] of Object.entries(known)) assert.equal(findProblem(message), sums, message);
});

test("a model's file path never shows", () => {
  assert.equal(modelLabel("C:\\Users\\SOME ONE\\Nedra Mini\\models\\nedra-mini-2b-v6-q4_k_m.gguf"), "Nedra Mini 2B");
  assert.equal(modelLabel("/home/ada/Qwen3.5-2B-Q4_K_M.gguf"), "Qwen3.5-2B");
  assert.equal(modelLabel("/home/ada/model"), "model");
  assert.equal(modelLabel("qwen/qwen3.8-flash"), "qwen/qwen3.8-flash");
});

test("the chat never changes the page's own marking", () => {
  const { tellVisitor } = check({ sums: "62 - 38 = 36" });
  assert.equal(keepChecked("It is wrong because 8 - 2.", [tellVisitor]), tellVisitor);
  assert.equal(keepChecked("Keep trying, you are doing great!", [tellVisitor]), `${tellVisitor}\n\nKeep trying, you are doing great!`);
  assert.equal(keepChecked("Your answer was right all along!", [tellVisitor]), tellVisitor);
  const copied = `**Hello!** ${tellVisitor.replace(/\n+/g, "\n")} Shall we practise?`;
  assert.equal(keepChecked(copied, [tellVisitor]), copied);
  assert.equal(keepChecked("Easy! 62 - 38 = 26.", []), MIXED_UP);
  assert.equal(keepChecked("It is x^3/3 + C.", [], "what is the integral of x squared?"), CANNOT_CHECK);
  assert.equal(keepChecked("I can't do that one.", [], "solve my riddle"), "I can't do that one.");
  assert.equal(keepChecked("A fraction is a part of a whole, such as $1/2$.", [], "what is a fraction?"), "A fraction is a part of a whole, such as 1/2.");
});

test("common ideas get checked words, and nothing false", () => {
  for (const word of ["a fraction", "a percentage", "a decimal", "a remainder", "carrying", "borrowing", "multiplying", "dividing", "a quadratic equation", "a derivative", "an integral", "a matrix", "a logarithm", "a complex number", "the numerator", "the denominator"]) for (const level of EVERY_LEVEL) {
    const said = explainIdea(`what is ${word}?`, level);
    assert.ok(said, word);
    assert.deepEqual(falseSums(said.replace(/log₂\(8\) = 3 /, "")).wrong, [], said);
  }
  assert.equal(explainIdea("what is 1/2 of 8", "pro"), "");
  assert.equal(explainIdea("hello", "pro"), "");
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
  // One carry lost out of two, and a carry that only happens because of another.
  assert.match(one("269 + 269 = 528").likelyMistakes[0].why, /ones\. 9 \+ 9 = 18/);
  assert.match(one("269 + 269 = 438").likelyMistakes[0].why, /tens\. 6 \+ 6 = 12\. Add the 1 you carried\. 12 \+ 1 = 13/);
  assert.match(one("58 + 47 = 5").likelyMistakes[0].why, /tens\. 5 \+ 4 = 9\. Add the 1 you carried\. 9 \+ 1 = 10/);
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
  assert.match(check({ sums: "62 - 38 = 36" }).tellVisitor, /not right yet[^]*2 is too small[^]*So 62 - 38 = 24\./);
  assert.equal(check({ sums: "1 + 1\n".repeat(11) }).ok, false);
});

test("the offline file list is up to date", () => {
  const before = readFileSync("sw-files.js", "utf8");
  execFileSync("node", ["make-offline-list.mjs"]);
  assert.equal(readFileSync("sw-files.js", "utf8"), before, "Run ./build.sh");
});
