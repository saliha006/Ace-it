import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeCriteriaLog } from "../../src/utils/criteria.js";

test("keeps the latest score for each criterion", () => {
  const merged = mergeCriteriaLog([
    { timestamp: 1, source: "turn", criteriaUpdate: { communication: { score: 2, note: "quiet" } } },
    { timestamp: 2, source: "turn", criteriaUpdate: { codeQuality: { score: 3, note: "works" } } },
    { timestamp: 3, source: "checkpoint", criteriaUpdate: { communication: { score: 4, note: "clearer" } } },
  ]);
  assert.deepEqual(merged, {
    communication: { score: 4, note: "clearer", updatedAt: 3, source: "checkpoint" },
    codeQuality: { score: 3, note: "works", updatedAt: 2, source: "turn" },
  });
});

test("handles entries that scored nothing", () => {
  assert.deepEqual(mergeCriteriaLog([{ timestamp: 1, source: "turn" }]), {});
});
