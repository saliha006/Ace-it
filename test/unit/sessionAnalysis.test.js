import { test } from "node:test";
import assert from "node:assert/strict";
import { findMoments, pickWorstMoment } from "../../src/utils/sessionAnalysis.js";

const s = (seconds) => seconds * 1000;
const approach = { type: "phase", t: 0, phase: "approach" };
const speech = (from, to, text = "I would use a hash map here") => ({ type: "speech", t: s(from), end: s(to), text });
const hint = (from, to) => ({ type: "interviewer", t: s(from), end: s(to), text: "Look at the lookup.", hint: true });
const progress = (at, value) => ({ t: s(at), progress: value });

function find(kind, { events, progressSeries = [], duration }) {
  return findMoments({ events, progressSeries, durationMs: s(duration) })
    .filter((m) => m.kind === kind)
    .map((m) => [m.start / 1000, m.end / 1000]);
}

test("flags a long silence between two things the candidate did", () => {
  assert.deepEqual(find("quiet", { events: [approach, speech(5, 10), speech(70, 75)], duration: 80 }), [[10, 70]]);
});

test("does not flag silence while reading the problem", () => {
  const events = [{ ...approach, t: s(180) }, speech(185, 190)];
  assert.deepEqual(find("quiet", { events, duration: 200 }), []);
});

test("typing counts as activity, an untouched editor does not", () => {
  const typing = Array.from({ length: 20 }, (_, i) => ({ type: "code", t: s(i * 5), code: "x".repeat(i) }));
  assert.deepEqual(find("quiet", { events: [approach, ...typing], duration: 100 }), []);

  const idle = typing.map((e) => ({ ...e, code: "same" }));
  assert.deepEqual(find("quiet", { events: [approach, ...idle], duration: 100 }), [[0, 100]]);
});

test("asking for time to think allows a longer pause, once", () => {
  const thinking = speech(5, 10, "Okay, give me a second to think.");
  assert.deepEqual(find("quiet", { events: [approach, thinking, speech(100, 105)], duration: 110 }), []);
  assert.deepEqual(find("quiet", { events: [approach, thinking, speech(160, 165)], duration: 170 }), [[130, 160]]);

  const nudge = { type: "interviewer", t: s(100), end: s(105), text: "How is it going?", hint: false };
  assert.deepEqual(find("quiet", { events: [approach, thinking, nudge], duration: 160 }), [[105, 160]]);
});

test("flags filler and repeated words that come close together", () => {
  const events = [speech(0, 10, "um so like I I think um you know we could")];
  assert.equal(find("stumbling", { events, duration: 20 }).length, 1);
});

test("does not flag the same number of fillers spread over a long answer", () => {
  const clean = "we store each value in the map and check for its pair ";
  const events = [speech(0, 80, `um ${clean.repeat(3)} um ${clean.repeat(3)} um ${clean.repeat(3)} um`)];
  assert.deepEqual(find("stumbling", { events, duration: 90 }), []);
});

test("ignores fillers in typed messages", () => {
  const events = [{ ...speech(5, 5, "um um um um um"), typed: true }];
  assert.deepEqual(find("stumbling", { events, duration: 20 }), []);
});

test("flags an answer that runs for a minute and a half without a pause", () => {
  assert.deepEqual(find("rambling", { events: [speech(0, 89), speech(100, 190)], duration: 200 }), [[100, 190]]);
});

test("flags rewriting the same lines", () => {
  const A = "function solve(nums, target) { return nums.map((n) => n); }";
  const B = A.replace("map", "sort");
  const events = [A, B, A, B, A, B].map((code, i) => ({ type: "code", t: s(i * 5), code }));
  assert.deepEqual(find("rewriting", { events, duration: 30 }), [[0, 25]]);
});

test("a hint that lands within two minutes is not flagged", () => {
  const progressSeries = [progress(60, -0.2), progress(100, 0.5)];
  assert.deepEqual(find("missedHint", { events: [hint(10, 15)], progressSeries, duration: 600 }), []);
});

test("a missed hint runs until the candidate is back on track", () => {
  const progressSeries = [progress(60, -0.4), progress(200, 0), progress(240, 0.6)];
  assert.deepEqual(find("missedHint", { events: [hint(10, 15)], progressSeries, duration: 600 }), [[10, 240]]);
});

test("a missed hint ends when the next hint is given", () => {
  const progressSeries = [progress(60, -0.4), progress(110, 0.7)];
  const events = [hint(10, 15), hint(80, 85)];
  assert.deepEqual(find("missedHint", { events, progressSeries, duration: 600 }), [[10, 80]]);
});

test("passing every test counts as back on track", () => {
  const events = [hint(10, 15), { type: "run", t: s(70), passed: 3, total: 3 }];
  assert.deepEqual(find("missedHint", { events, progressSeries: [progress(40, -0.4)], duration: 600 }), []);
});

test("a hint is not called missed without evidence", () => {
  assert.deepEqual(find("missedHint", { events: [hint(10, 15)], duration: 600 }), []);
  const tooSoon = { events: [hint(10, 15)], progressSeries: [progress(40, -0.4)], duration: 60 };
  assert.deepEqual(find("missedHint", tooSoon), []);
});

test("the worst moment is the longest missed hint, then the longest stall", () => {
  const quiet = { kind: "quiet", start: 0, end: 900 };
  const missed = { kind: "missedHint", start: 1000, end: 1100 };
  assert.equal(pickWorstMoment([quiet, missed]), missed);
  assert.equal(pickWorstMoment([quiet]), quiet);
  assert.equal(pickWorstMoment([]), null);
});
