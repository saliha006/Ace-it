import { test } from "node:test";
import assert from "node:assert/strict";
import { synthesizeSpeech } from "../../server/elevenLabs.js";
import { INTERVIEWERS } from "../../src/config.js";

test("asks for the interviewer's voice and returns the audio as base64", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => new Response(Buffer.from("mp3 bytes")));
  const audio = await synthesizeSpeech({ text: "Hello there.", voiceId: "a/b", apiKey: "test-key" });

  assert.equal(Buffer.from(audio, "base64").toString(), "mp3 bytes");
  const [url, options] = fetchMock.mock.calls[0].arguments;
  assert.match(url, /\/text-to-speech\/a%2Fb\?/);
  assert.equal(options.headers["xi-api-key"], "test-key");
  assert.equal(JSON.parse(options.body).text, "Hello there.");
});

test("passes on the status when ElevenLabs refuses", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("quota exceeded", { status: 401 }));
  await assert.rejects(synthesizeSpeech({ text: "Hi", voiceId: "a", apiKey: "k" }), { status: 401, message: /quota exceeded/ });
});

test("every interviewer has their own voice", () => {
  const voices = INTERVIEWERS.map((i) => i.voiceId);
  assert.ok(voices.every(Boolean));
  assert.equal(new Set(voices).size, INTERVIEWERS.length);
});
