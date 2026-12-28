import { findFillerOffsets } from "./fillerWords.js";
import { isThrashing, THRASH_WINDOW_MS } from "./thrash.js";

// Turns a finished session into the moments worth watching back. Everything is
// measured in ms from the start of the interview. Events are:
//   { type: "speech", t, end, text, typed?, repeatedPoint? }  the candidate
//   { type: "interviewer", t, end, text, hint }  the interviewer
//   { type: "code", t, code }                    editor snapshot, every watchdog tick
//   { type: "run", t, passed, total }
//   { type: "phase", t, phase }
//
// The limits below are starting points to tune against real sessions, not
// measured constants. The 30s silence and the three failed runs come from
// RESEARCH.md. Nothing here feeds the score.
const QUIET_MS = 30_000;
const ANNOUNCED_QUIET_MS = 120_000; // "give me a second to think" buys more time
const STUMBLE_COUNT = 6;
const STUMBLE_WINDOW_MS = 15_000;
const MIN_RAMBLE_MS = 20_000; // repeating a point in a short answer is just emphasis
const FAILED_RUNS = 3;
const HINT_GRACE_MS = 120_000;
const BACK_ON_TRACK = 0.2; // progress reading, on the -1..1 scale
const MERGE_GAP_MS = 15_000;

const REPEATED_WORD = /\b([a-z']+)(?:[\s,.…-]+\1\b)+/gi;
const ANNOUNCED_PAUSE =
  /\b(let me (just )?(think|read|look)|(give me|need|just|take) an? (few )?(sec|second|seconds|moment|minute)|(one|a few) (sec|second|seconds|moment|minute)\b|thinking (about|through))/i;

export const SEVERITY = {
  quiet: "stuck",
  stumbling: "stuck",
  rambling: "stuck",
  rewriting: "stuck",
  failingRuns: "stuck",
  missedHint: "off-track",
};

export function findMoments({ events, progressSeries, durationMs }) {
  const moments = [
    ...findQuietStretches(events, durationMs),
    ...findStumbles(events),
    ...findRambling(events),
    ...findRewriting(events),
    ...findFailingRuns(events),
    ...findMissedHints(events, progressSeries, durationMs),
  ];
  return moments.sort((a, b) => a.start - b.start);
}

// The one to watch first: the longest missed hint, or the longest stall if
// every hint landed.
export function pickWorstMoment(moments) {
  const offTrack = moments.filter((m) => SEVERITY[m.kind] === "off-track");
  const candidates = offTrack.length > 0 ? offTrack : moments;
  return candidates.reduce((worst, m) => (!worst || m.end - m.start > worst.end - worst.start ? m : worst), null);
}

function mergeClose(moments) {
  const merged = [];
  for (const moment of moments) {
    const previous = merged[merged.length - 1];
    if (previous && moment.start - previous.end <= MERGE_GAP_MS) previous.end = Math.max(previous.end, moment.end);
    else merged.push({ ...moment });
  }
  return merged;
}

// No talking, typing or running code. Reading time doesn't count, because
// silence there is what they were asked for.
function findQuietStretches(events, durationMs) {
  const readingOver = events.find((e) => e.type === "phase" && e.phase === "approach");
  if (!readingOver) return [];

  const stretches = [];
  let quietSince = readingOver.t;
  let announced = false;
  let lastCode = null;

  function closeGap(until) {
    const allowed = announced ? ANNOUNCED_QUIET_MS : QUIET_MS;
    const gap = until - quietSince;
    if (gap >= allowed) stretches.push({ kind: "quiet", start: announced ? quietSince + allowed : quietSince, end: until });
    if (gap >= QUIET_MS) announced = false; // one announcement covers one pause
  }

  for (const event of [...events].sort((a, b) => a.t - b.t)) {
    if (event.type === "code") {
      const changed = lastCode !== null && event.code !== lastCode;
      lastCode = event.code;
      if (!changed) continue;
    }
    if (event.type === "phase" || event.t < readingOver.t) continue;

    closeGap(event.t);
    quietSince = Math.max(quietSince, event.end ?? event.t);
    if (event.type === "speech") announced = ANNOUNCED_PAUSE.test(event.text);
    else if (event.type !== "interviewer") announced = false;
  }
  closeGap(durationMs);
  return mergeClose(stretches);
}

// Filler words and repeated words close together. Only whole utterances are
// timed, so each word's time is estimated from its position in the text.
function findStumbles(events) {
  const times = events
    .filter((e) => e.type === "speech" && !e.typed && e.text)
    .flatMap(({ t, end, text }) => {
      const offsets = [...findFillerOffsets(text), ...[...text.matchAll(REPEATED_WORD)].map((m) => m.index)];
      return offsets.map((offset) => t + (offset / text.length) * (end - t));
    })
    .sort((a, b) => a - b);

  const bursts = [];
  for (let last = STUMBLE_COUNT - 1; last < times.length; last++) {
    const start = times[last - STUMBLE_COUNT + 1];
    if (times[last] - start <= STUMBLE_WINDOW_MS) bursts.push({ kind: "stumbling", start, end: times[last] });
  }
  return mergeClose(bursts);
}

// Rambling is going over the same point again, not talking for a long time.
// The interviewer model hears each answer and reports what was repeated.
function findRambling(events) {
  return events
    .filter((e) => e.type === "speech" && e.repeatedPoint && e.end - e.t >= MIN_RAMBLE_MS)
    .map((e) => ({ kind: "rambling", start: e.t, end: e.end, repeatedPoint: e.repeatedPoint }));
}

function findRewriting(events) {
  const snapshots = events.filter((e) => e.type === "code");
  const stretches = [];
  let windowStart = 0;
  let lastEditAt = -Infinity;
  snapshots.forEach((snapshot, i) => {
    if (i > 0 && snapshot.code !== snapshots[i - 1].code) lastEditAt = snapshot.t;
    while (snapshots[windowStart].t < snapshot.t - THRASH_WINDOW_MS) windowStart++;
    if (isThrashing(snapshots.slice(windowStart, i + 1), snapshot.t - lastEditAt)) {
      stretches.push({ kind: "rewriting", start: snapshots[windowStart].t, end: snapshot.t });
    }
  });
  return mergeClose(stretches);
}

// Running the tests again and again without passing any more of them.
function findFailingRuns(events) {
  const runs = events.filter((e) => e.type === "run");
  const stretches = [];
  let streakStart = 0;
  runs.forEach((run, i) => {
    if (run.passed === run.total) streakStart = i + 1;
    else if (run.passed > runs[streakStart].passed) streakStart = i;
    else if (i - streakStart + 1 >= FAILED_RUNS) {
      stretches.push({ kind: "failingRuns", start: runs[streakStart].t, end: run.t });
    }
  });
  return mergeClose(stretches);
}

// A hint is missed when they needed another one, or were still off track two
// minutes later. The stretch runs until they recover, get the next hint, or
// run out of time. With no reading after the hint there is no evidence either
// way, so nothing is flagged.
function findMissedHints(events, progressSeries, durationMs) {
  const hints = events.filter((e) => e.type === "interviewer" && e.hint);
  const solvedAt = events.filter((e) => e.type === "run" && e.total > 0 && e.passed === e.total).map((e) => e.t);

  return hints.flatMap((hint, i) => {
    const nextHintAt = hints[i + 1]?.t ?? Infinity;
    const readings = progressSeries.filter((p) => p.t > hint.end && p.t <= nextHintAt);
    const recoveredAt = Math.min(
      ...readings.filter((p) => p.progress >= BACK_ON_TRACK).map((p) => p.t),
      ...solvedAt.filter((t) => t > hint.end),
      Infinity
    );
    const end = Math.min(recoveredAt, nextHintAt, durationMs);
    const wentOffTrack = readings.some((p) => p.t < recoveredAt && p.progress < BACK_ON_TRACK);
    const neededAnotherHint = nextHintAt < recoveredAt;
    if (!wentOffTrack || (!neededAnotherHint && end - hint.end < HINT_GRACE_MS)) return [];
    return [{ kind: "missedHint", start: hint.t, end }];
  });
}
