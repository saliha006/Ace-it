import { test } from "node:test";
import assert from "node:assert/strict";
import { deepEqual } from "../../src/utils/deepEqual.js";

test("compares nested arrays and objects by value", () => {
  assert.ok(deepEqual([1, [2, { a: 3 }]], [1, [2, { a: 3 }]]));
  assert.ok(deepEqual({ a: 1, b: 2 }, { b: 2, a: 1 }));
});

test("array order matters", () => {
  assert.ok(!deepEqual([0, 1], [1, 0]));
});

test("does not treat different types as equal", () => {
  assert.ok(!deepEqual([], {}));
  assert.ok(!deepEqual(1, "1"));
  assert.ok(!deepEqual(null, undefined));
  assert.ok(!deepEqual({ a: undefined }, { b: undefined }));
});
