import { useEffect, useRef, h } from "../reactRuntime.js";

const LEAD_IN_MS = 3000; // start a little early so the moment has context

function downloadName({ startedAt, type }) {
  const day = new Date(startedAt).toISOString().slice(0, 10);
  return `ace-it-session-${day}.${type.includes("mp4") ? "mp4" : "webm"}`;
}

// Plays the recording and jumps to `seekTo` (ms into the interview) when it changes.
export default function SessionVideo({ recording, sessionStartedAt, seekTo = 0, onDelete }) {
  const videoRef = useRef(null);

  function seek() {
    const video = videoRef.current;
    if (!Number.isFinite(video.duration)) return;
    const position = (sessionStartedAt - recording.startedAt + seekTo - LEAD_IN_MS) / 1000;
    video.currentTime = Math.min(Math.max(0, position), video.duration);
  }
  useEffect(seek, [seekTo]);

  // Browser recordings carry no length, so Chrome reports Infinity until the
  // player has been sent past the end once.
  function handleMetadata() {
    if (videoRef.current.duration === Infinity) videoRef.current.currentTime = Number.MAX_SAFE_INTEGER;
    else seek();
  }

  return h(
    "div",
    { className: "session-video" },
    h("video", {
      ref: videoRef,
      src: recording.url,
      controls: true,
      onLoadedMetadata: handleMetadata,
      onDurationChange: seek,
    }),
    h(
      "div",
      { className: "session-video-actions" },
      h(
        "p",
        { className: "muted" },
        `${(recording.size / 1e6).toFixed(1)} MB, kept only in this tab. It's deleted when you start another session or close the tab.`
      ),
      h("a", { className: "btn btn-small", href: recording.url, download: downloadName(recording) }, "Download"),
      h("button", { className: "btn btn-small", onClick: onDelete }, "Delete now")
    )
  );
}
