<div align="center">

# 🎯 Ace It!

### Face a tough interviewer before you face the real one.

![Theme](https://img.shields.io/badge/theme-AI%20for%20Ease-5b8cff)
![JavaScript](https://img.shields.io/badge/JavaScript-f7df1e?logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3776ab?logo=python&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-8e77f0)

</div>

An AI mock interviewer for coding interviews. You talk to it out loud, write your solution in
a real editor, and it behaves like someone actually running the interview: asking follow-ups,
poking at your edge cases, going quiet while you think. At the end you get a scorecard, right
down to a hire or no-hire call.

I came up with the idea at the **Google Student AI Hackathon 2026** and built the first version
there with my team, where we placed **3rd**. That weekend was enough to prove the idea works.
I'm improving it on my own from here, until it's a tool I'd genuinely reach for the night
before an interview, and one other people can use too. Stay tuned for updates.

![Interview screen](screenshots/interview.png)

## Why I'm continuing to build it

Everyone tells you to do mock interviews. Nobody tells you where to find a person at 11pm who
will sit through one, push back when your answer is vague, and then be honest with you about
it afterwards.

Most practice tools skip the part that makes interviews hard in the first place. They hand you
a problem and check your output. They don't interrupt, they don't ask why you reached for a
hash map, and they don't notice when you've been staring at the same line for two minutes.

That's the part I wanted to build, and one weekend with a team was only ever going to be
enough to show it could work. The interviewer needs to get sharper, the scoring needs testing
against real candidates rather than us, and neither of those fits inside a hackathon weekend.
That's the work I'm doing now.

## What a session looks like

You pick who's interviewing you. There are four, running from warm and patient to quietly
relentless. Pick JavaScript or Python, and pick how long you've got. The problem is random,
same as it would be on the day, unless you'd rather choose a topic to practise.

![Setup screen](screenshots/setup.png)

Then it runs in three stages.

**Reading, three minutes.** The clock is on screen. Ask whatever you want about the problem.
They'll answer, but they won't be drawn on how to solve it.

**Approach.** Talk through your plan out loud before writing anything. Expect to be asked
about complexity, about the cases you haven't mentioned, and about why this way and not the
other one.

**Implementing.** They go quiet and let you work, which is the bit most tools get wrong. They
speak up when you run your code, when you ask something, or when it looks like you've stalled.

Three things count as stalling: going silent, talking a lot while the code stays still, and
rewriting the same few lines until you're back where you started. That last one is worth
calling out, because if you're typing, most tools assume you're fine.

The whole thing is hands-free, though you can type instead whenever you want. You can pause
the interviewer mid-sentence, skip the rest of a line, or replay the last thing they said if
you missed it.

## The scorecard

<img src="screenshots/scorecard.png" alt="Coaching scorecard" width="520">

Four criteria, each scored 1 to 5 against fixed wording so the score means the same thing
every session. Communication is treated as a ceiling rather than just another number, because
a strong candidate nobody can follow is still a reject in the real world.

You also get a chart of how the session actually went, minute by minute, next to the written
version of the same story. Plus your filler-word count, whether the tests passed, an estimate
of your complexity, and a verdict with the reasoning attached.

The filler count comes with a caveat printed next to it. It reflects nerves and speaking style
as much as anything else, so nothing in the scoring is gated on it. The thresholds behind the
rest, the scoring anchors and the rules about when the interviewer is allowed to help, come
from published work on interviewing and tutoring. [`RESEARCH.md`](./RESEARCH.md) lists the
sources and is straight about which numbers are borrowed from adjacent fields rather than
measured on real technical interviews.

## Watching it back

After the scorecard you can open a review of the session, the way players rewatch a match. A
timeline marks in yellow where you stalled: long silences, filler words piling up, making the
same point over and over, rewriting the same lines, or running the tests three times without
passing any more of them. Red marks a hint that didn't land, from when it
was given until you got back on track or needed another. Click a mark to see what you said and
what your code looked like at that point.

If you let the browser share the tab, there's a video to go with it. It never leaves your
machine. It sits in the tab's memory and is deleted when you start another session or close
the tab, unless you download it.

The limits behind the marks are starting points rather than measured values, and none of them
affect your score.

## Under the bonnet

Everything you say and everything in your editor goes to Google Gemini, which plays the
interviewer. The reply comes back as speech from ElevenLabs. If Gemini
can't read your microphone audio directly, it falls back to Cloud Speech-to-Text and retries
with the transcript, so voice keeps working either way.

Three roles run underneath, writing to one shared scorecard. The **interviewer** reacts to
each thing you say or run. The **aggregator** steps back every few minutes and reads the whole
window, so slow drift and long silences don't go unnoticed. The **watchdog** watches for the
stalling patterns above and decides when someone should say something.

Your code never leaves the browser. JavaScript runs in a Web Worker, Python in Pyodide, so
there's no execution server to attack and an infinite loop can only hang a throwaway thread.

The frontend has no build step at all. Plain ES modules, React and CodeMirror from a CDN, no
bundler. The only server is a small Express app that proxies the AI calls so no API key
ever reaches the browser.

## Running it locally

```bash
cp .env.example .env
npm install
npm start
```

Then open http://localhost:8000 in Chrome. Voice capture assumes the recording format Chrome,
Edge and Firefox use, and Safari encodes differently.

It needs two keys in `.env`, plus an optional Google sign-in:

- **Gemini** plays the interviewer. Put a key in `GEMINI_API_KEY`.
- **ElevenLabs** gives the interviewer a voice. Put a key in `ELEVENLABS_API_KEY`. It starts with
  `sk_` and needs the text to speech permission. Without it, replies come as text only. Each
  interviewer's voice is a `voiceId` in [`src/config.js`](src/config.js), and it has to be a
  default voice or one your account can use.
- **Speech-to-Text** is the fallback for when Gemini can't read your microphone audio. Google
  doesn't accept API keys for it. To have it, set `GCP_PROJECT_ID` to a project with Speech-to-Text
  enabled, then run this once:

  ```bash
  gcloud auth application-default login
  ```

That sign-in also covers Gemini through Vertex AI if you'd rather not use a Gemini key.

To check your credentials before sitting through an interview:

```bash
curl http://localhost:8000/api/health
```

### Running the tests

```bash
npm test                  # unit tests
npm run test:e2e          # drives the app in Chrome with the Google calls stubbed
```

Neither needs any credentials. Both run on every pull request.

### If something breaks

| What you see | What it means |
| --- | --- |
| `No Application Default Credentials found` | Run the `gcloud` command above, then restart the server |
| `API keys are not supported by this API` | You're calling Speech-to-Text without the Google sign-in above. It has no key-based alternative |
| The interviewer replies but doesn't speak | `ELEVENLABS_API_KEY` is missing, out of credit, or can't use that voice. The browser console shows which |
| Quota or billing-project errors on Speech-to-Text | `gcloud auth application-default set-quota-project YOUR_PROJECT_ID` |
| Gemini returns 404 | Google has probably retired the model. Check `GEMINI_MODEL` in [`src/config.js`](src/config.js) against the current docs |

## Origin

I came up with the idea for Ace It at the Google Student AI Hackathon 2026 and built the first
version of it there with my team. Five of us put it together over the weekend and we placed
3rd. Aayan, Pieter, Vedika and Yurii all worked on that build with me, and the repo we did it
in is still up at
[pieter124/google-ai-hackathon-2026](https://github.com/pieter124/google-ai-hackathon-2026).

My own work on it was the concept and the way the agents behave: the scoring rubric and its
anchors, when and how far the interviewer steps in to help, the three stages a session runs
through, the checks that catch someone getting stuck, and the chart on the scorecard.
