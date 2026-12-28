// The interviewer's voice. Flash is one of ElevenLabs' half-price models and
// was by far the quickest of them on long lines, which matters because the
// reply isn't shown until its audio is ready.
const MODEL_ID = "eleven_flash_v2_5";
const OUTPUT_FORMAT = "mp3_44100_64";

// Returns base64 MP3. Errors carry the upstream HTTP status.
export async function synthesizeSpeech({ text, voiceId, apiKey }) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${OUTPUT_FORMAT}`;
  const upstream = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: MODEL_ID }),
  });
  if (!upstream.ok) {
    const err = new Error(`ElevenLabs: ${await upstream.text()}`);
    err.status = upstream.status;
    throw err;
  }
  return Buffer.from(await upstream.arrayBuffer()).toString("base64");
}
