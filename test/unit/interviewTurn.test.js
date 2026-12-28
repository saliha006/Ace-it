import { test } from "node:test";
import assert from "node:assert/strict";
import { callGeminiInterviewTurn } from "../../src/api/geminiClient.js";
import { PROBLEM_BANK } from "../../src/config.js";

async function turnFrom(t, reply) {
  const text = JSON.stringify({ response: "Go on.", ...reply });
  t.mock.method(globalThis, "fetch", async () => Response.json({ candidates: [{ content: { parts: [{ text }] } }] }));
  return callGeminiInterviewTurn({
    currentProblem: PROBLEM_BANK[0],
    transcript: [],
    criteriaLog: [],
    latestEvent: "candidate spoke for 40 seconds",
  });
}

test("passes on the point the candidate kept repeating", async (t) => {
  assert.equal((await turnFrom(t, { repeatedPoint: " the map is fast " })).repeatedPoint, "the map is fast");
});

test("treats a missing or odd repeated point as no rambling", async (t) => {
  assert.equal((await turnFrom(t, {})).repeatedPoint, "");
  assert.equal((await turnFrom(t, { repeatedPoint: null })).repeatedPoint, "");
});
