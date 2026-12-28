import { test } from "node:test";
import assert from "node:assert/strict";
import { isThrashing } from "../../src/utils/thrash.js";

const A = "function solve(nums, target) { return nums.map((n) => n); }";
const B = A.replace("map", "sort");
const history = (...codes) => codes.map((code, i) => ({ t: i * 5000, code }));

test("flags code that changes and comes back to where it was", () => {
  assert.ok(isThrashing(history(A, B, B, A), 1000));
});

test("ignores steady progress", () => {
  assert.ok(!isThrashing(history(A, A + " // one", A + " // one two", A + " // one two three"), 1000));
});

test("ignores a first edit after the code sat still", () => {
  assert.ok(!isThrashing(history(A, A, A, B), 1000));
});

test("ignores one small edit followed by a pause", () => {
  assert.ok(!isThrashing(history(B, A, A, A), 7000));
});

test("ignores code nobody is editing", () => {
  assert.ok(!isThrashing(history(A, B, B, A), 20_000));
});

test("ignores an almost empty editor", () => {
  assert.ok(!isThrashing(history("a", "b", "b", "a"), 1000));
});
