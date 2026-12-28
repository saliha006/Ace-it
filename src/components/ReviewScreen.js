import { useMemo, useState, h } from "../reactRuntime.js";
import { findMoments, pickWorstMoment, SEVERITY } from "../utils/sessionAnalysis.js";
import { formatClock } from "../utils/formatTime.js";
import SessionVideo from "./SessionVideo.js";

const CONTEXT_BEFORE_MS = 15_000;

const clock = (ms) => formatClock(ms / 1000);

const MOMENT_COPY = {
  quiet: {
    title: "Went quiet",
    advice: (length) =>
      `No talking or typing for ${length}. Saying "give me a second to think" is enough to keep the interviewer with you.`,
  },
  stumbling: {
    title: "Filler words piled up",
    advice: () => "Several filler or repeated words within a few seconds. A short silence sounds more confident.",
  },
  rambling: {
    title: "Kept repeating a point",
    advice: (length, { repeatedPoint }) =>
      `In ${length} of talking you came back to the same point: "${repeatedPoint}". Say it once, then move on or stop.`,
  },
  rewriting: {
    title: "Rewrote the same lines",
    advice: (length) =>
      `For ${length} the code kept coming back to where it was. Trace one small example by hand before editing again.`,
  },
  failingRuns: {
    title: "Tests kept failing",
    advice: (length) =>
      `You ran the tests again for ${length} without passing any more of them. Take one failing case and walk through it line by line.`,
  },
  missedHint: {
    title: "Hint didn't land",
    advice: (length) => `You were off track for ${length} from this hint. Repeat a hint back in your own words to check you got it.`,
  },
};

function Timeline({ moments, hints, durationMs, selected, onSelect }) {
  const percent = (ms) => `${Math.min(100, (ms / durationMs) * 100)}%`;
  return h(
    "div",
    { className: "timeline" },
    h(
      "div",
      { className: "timeline-track" },
      moments.map((moment) =>
        h("button", {
          key: `${moment.kind}-${moment.start}`,
          type: "button",
          className: `timeline-moment ${SEVERITY[moment.kind]}${moment === selected ? " selected" : ""}`,
          style: { left: percent(moment.start), width: percent(moment.end - moment.start) },
          title: MOMENT_COPY[moment.kind].title,
          "aria-label": `${MOMENT_COPY[moment.kind].title} at ${clock(moment.start)}`,
          onClick: () => onSelect(moment),
        })
      ),
      hints.map((hint) =>
        h("span", { key: hint.t, className: "timeline-hint", style: { left: percent(hint.t) }, title: `Hint at ${clock(hint.t)}` })
      )
    ),
    h("div", { className: "timeline-ends muted" }, h("span", null, "0:00"), h("span", null, clock(durationMs))),
    h(
      "div",
      { className: "timeline-legend muted" },
      h("span", { className: "legend-item stuck" }, "Stuck"),
      h("span", { className: "legend-item off-track" }, "Off track after a hint"),
      h("span", { className: "legend-item hint" }, "Hint given")
    )
  );
}

// What was said and written around the moment, so it can be judged in context.
function MomentDetail({ moment, events, interviewerName }) {
  const lines = events.filter(
    (e) =>
      (e.type === "speech" || e.type === "interviewer") &&
      e.text &&
      e.end >= moment.start - CONTEXT_BEFORE_MS &&
      e.t <= moment.end
  );
  const code = events.findLast((e) => e.type === "code" && e.t <= moment.end)?.code.trim();
  return h(
    "div",
    { className: "moment-detail" },
    h("h3", null, `${MOMENT_COPY[moment.kind].title}, ${clock(moment.start)} to ${clock(moment.end)}`),
    h("p", null, MOMENT_COPY[moment.kind].advice(clock(moment.end - moment.start), moment)),
    lines.length > 0 &&
      h(
        "ul",
        { className: "moment-lines" },
        lines.map((line) =>
          h(
            "li",
            { key: `${line.type}-${line.t}` },
            h("span", { className: "muted" }, `${clock(line.t)} ${line.type === "speech" ? "You" : interviewerName}`),
            h("span", null, line.text)
          )
        )
      ),
    code && h("pre", { className: "example-body", "aria-label": `Your code at ${clock(moment.end)}` }, code)
  );
}

export default function ReviewScreen({ session, progressSeries, recording, onDeleteRecording, interviewerName, onBack }) {
  const { events, durationMs } = session;
  const moments = useMemo(() => findMoments({ events, progressSeries, durationMs }), [session, progressSeries]);
  const worst = useMemo(() => pickWorstMoment(moments), [moments]);
  const [selected, setSelected] = useState(worst);
  const hints = events.filter((e) => e.type === "interviewer" && e.hint);

  return h(
    "div",
    { className: "screen scorecard-screen" },
    h(
      "div",
      { className: "scorecard-card review-card" },
      h(
        "div",
        { className: "review-header" },
        h("h1", null, "Session review"),
        h("button", { className: "btn btn-small", onClick: onBack }, "Back to scorecard")
      ),
      recording &&
        h(SessionVideo, {
          recording,
          sessionStartedAt: session.startedAt,
          seekTo: selected?.start,
          onDelete: onDeleteRecording,
        }),
      h(Timeline, { moments, hints, durationMs, selected, onSelect: setSelected }),
      moments.length === 0
        ? h("p", { className: "muted" }, "No stuck moments found in this session.")
        : h(
            "div",
            { className: "review-body" },
            h(
              "ol",
              { className: "moment-list" },
              moments.map((moment) =>
                h(
                  "li",
                  { key: `${moment.kind}-${moment.start}` },
                  h(
                    "button",
                    {
                      type: "button",
                      className: `moment-item ${SEVERITY[moment.kind]}${moment === selected ? " selected" : ""}`,
                      "aria-pressed": moment === selected,
                      onClick: () => setSelected(moment),
                    },
                    h("span", { className: "moment-time" }, clock(moment.start)),
                    h("span", null, MOMENT_COPY[moment.kind].title),
                    moment === worst && h("span", { className: "moment-worst" }, "Start here")
                  )
                )
              )
            ),
            h(MomentDetail, { moment: selected, events, interviewerName })
          ),
      h(
        "p",
        { className: "fairness-note" },
        "These are prompts for looking back, not grades. The timings are estimates, and none of this changed your score."
      )
    )
  );
}
