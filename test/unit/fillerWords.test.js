import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregateFillerStats, computeFillerStats } from "../../src/utils/fillerWords.js";

test("counts filler words and phrases", () => {
  const stats = computeFillerStats("Um, so I was, you know, basically thinking");
  assert.equal(stats.fillerCount, 3);
  assert.equal(stats.totalWords, 8);
});

test("ignores fillers inside longer words", () => {
  assert.equal(computeFillerStats("unlike the umbrella, this is likely fine").fillerCount, 0);
});

test("leaves out words that are normal in technical speech", () => {
  assert.equal(computeFillerStats("so the right pointer moves left").fillerCount, 0);
});

test("weights the overall ratio by words, not by turn", () => {
  const stats = aggregateFillerStats(["um", "one two three four five six seven eight nine"]);
  assert.deepEqual(stats, { fillerCount: 1, totalWords: 10, ratio: 0.1 });
});

test("returns a zero ratio when nothing was said", () => {
  assert.equal(aggregateFillerStats([]).ratio, 0);
  assert.equal(computeFillerStats("").ratio, 0);
});
