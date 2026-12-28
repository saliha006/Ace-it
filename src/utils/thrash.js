// Spots someone who is typing but getting nowhere: over the last half-minute
// the code hasn't grown and is back to a state it already passed through.
// Shared by the live watchdog and the session review. See RESEARCH.md.
export const THRASH_WINDOW_MS = 30000;
const MIN_SNAPSHOTS = 4;
const ACTIVE_EDIT_MS = 8000; // last keystroke this recent = still editing
const MAX_NET_CHARS = 8; // net change across the window that still counts as standing still
const MIN_CODE_CHARS = 40; // below this they're barely started, not stuck

// `snapshots` is the window's { t, code } history, oldest first.
export function isThrashing(snapshots, msSinceLastEdit) {
  if (snapshots.length < MIN_SNAPSHOTS || msSinceLastEdit > ACTIVE_EDIT_MS) return false;

  const latest = snapshots[snapshots.length - 1].code;
  if (latest.trim().length < MIN_CODE_CHARS) return false;
  if (Math.abs(latest.length - snapshots[0].code.length) > MAX_NET_CHARS) return false;

  // The edit has to have left this state and come back to it. An older match
  // with nothing different in between is just code nobody touched.
  const lastDifferent = snapshots.findLastIndex((snap) => snap.code !== latest);
  return snapshots.slice(0, Math.max(0, lastDifferent)).some((snap) => snap.code === latest);
}
