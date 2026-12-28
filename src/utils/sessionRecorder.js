import { getSharedAudioContext } from "./audio.js";

// Records the interview tab, the interviewer's voice and the candidate's mic
// into one video. It stays in this tab's memory and is never uploaded. A mostly
// still screen needs few frames, which keeps it near 2 MB a minute.
const FRAME_RATE = 5;
const MAX_WIDTH = 1280;
const VIDEO_BITS_PER_SECOND = 250_000;
const AUDIO_BITS_PER_SECOND = 32_000;
const CHUNK_MS = 1000;
const FORMATS = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/mp4"];

export function canRecordSession() {
  return typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;
}

// Has to be called from a click. Rejects if the candidate turns the browser's
// share prompt down.
export async function startSessionRecording() {
  const screen = await navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: FRAME_RATE, width: { max: MAX_WIDTH } },
    audio: true,
    preferCurrentTab: true,
  });
  try {
    return recordScreen(screen);
  } catch (err) {
    screen.getTracks().forEach((track) => track.stop());
    throw err;
  }
}

function recordScreen(screen) {
  const [video] = screen.getVideoTracks();
  video.contentHint = "detail"; // keep text sharp, drop frames instead

  const ctx = getSharedAudioContext();
  const mix = ctx.createMediaStreamDestination();
  if (screen.getAudioTracks().length > 0) ctx.createMediaStreamSource(screen).connect(mix);
  const micGain = ctx.createGain();
  micGain.connect(mix);

  const recorder = new MediaRecorder(new MediaStream([video, ...mix.stream.getAudioTracks()]), {
    mimeType: FORMATS.find((format) => MediaRecorder.isTypeSupported(format)),
    videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
    audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
  });
  const chunks = [];
  recorder.addEventListener("dataavailable", (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  });
  const stopped = new Promise((resolve) => recorder.addEventListener("stop", resolve, { once: true }));

  const finish = () => {
    if (recorder.state !== "inactive") recorder.stop();
    screen.getTracks().forEach((track) => track.stop());
  };
  // The browser has its own "Stop sharing" button. Keep what was recorded.
  video.addEventListener("ended", finish);

  recorder.start(CHUNK_MS);
  const startedAt = Date.now();

  return {
    addMicrophone: (stream) => ctx.createMediaStreamSource(stream).connect(micGain),
    // Muting has to silence the recording too, not just the interviewer's ears.
    setMicMuted: (muted) => {
      micGain.gain.value = muted ? 0 : 1;
    },
    async stop() {
      finish();
      await stopped;
      const blob = new Blob(chunks, { type: recorder.mimeType });
      return { url: URL.createObjectURL(blob), size: blob.size, type: blob.type, startedAt };
    },
  };
}
