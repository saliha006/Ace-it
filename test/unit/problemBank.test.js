import { test } from "node:test";
import assert from "node:assert/strict";
import { LANGUAGE_OPTIONS, PROBLEM_BANK, pickWeightedProblem } from "../../src/config.js";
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

test("picks a problem from the bank", () => {
  assert.ok(PROBLEM_BANK.includes(pickWeightedProblem()));
});

test("picks items in proportion to their weight", (t) => {
  const items = [{ id: "a", weight: 10 }, { id: "b", weight: 90 }];
  const random = t.mock.method(Math, "random", () => 0.05);
  assert.equal(pickWeighted(items).id, "a");
  random.mock.mockImplementation(() => 0.5);
  assert.equal(pickWeighted(items).id, "b");
});
