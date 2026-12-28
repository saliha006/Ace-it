import { test } from "node:test";
import assert from "node:assert/strict";
import { LANGUAGE_OPTIONS, PROBLEM_BANK, TOPICS, pickProblem } from "../../src/config.js";
import { pickWeighted } from "../../src/utils/weightedRandom.js";

test("every problem has starter code for each language, and test cases", () => {
  for (const problem of PROBLEM_BANK) {
    for (const { id } of LANGUAGE_OPTIONS) {
      assert.match(problem.starterCode[id], /solve\(/, `${problem.id} has no ${id} starter code`);
    }
    assert.ok(problem.testCases.length > 0, `${problem.id} has no test cases`);
  }
});

test("problem ids are unique", () => {
  const ids = PROBLEM_BANK.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("without a topic, any problem in the bank can come up", () => {
  // The rarest comes up 1 time in 20, so 2000 picks can't realistically miss it.
  const picked = new Set(Array.from({ length: 2000 }, () => pickProblem("").id));
  assert.equal(picked.size, PROBLEM_BANK.length);
});

test("choosing a topic only gives problems on that topic", () => {
  assert.ok(TOPICS.length > 1);
  for (const topic of TOPICS) {
    for (let i = 0; i < 20; i++) assert.equal(pickProblem(topic).topic, topic);
  }
});

test("picks items in proportion to their weight", (t) => {
  const items = [{ id: "a", weight: 10 }, { id: "b", weight: 90 }];
  const random = t.mock.method(Math, "random", () => 0.05);
  assert.equal(pickWeighted(items).id, "a");
  random.mock.mockImplementation(() => 0.5);
  assert.equal(pickWeighted(items).id, "b");
});
