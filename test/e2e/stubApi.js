const SCORECARD = {
  criteriaScores: [{ id: "communication", score: 3, note: "Explained the plan before coding." }],
  pathNarrative: "Started slowly, then found the hash map.",
  correctness: "All tests passed.",
  complexity: "O(n) time, O(n) space.",
  verdictDecision: "lean-hire",
  verdict: "Solid, with room to talk more.",
};

// Answers every Google call from the test, so no credentials or quota are needed.
export async function stubApi(page, { turn = {} } = {}) {
  await page.route("**/api/gemini/generate", async (route) => {
    const body = route.request().postDataJSON();
    if (body.model.includes("image")) return route.fulfill({ status: 503, json: {} });

    const prompt = body.contents[0].parts[0].text;
    const reply = prompt.includes("coaching scorecard")
      ? SCORECARD
      : { response: "Talk me through your plan.", progress: 0.2, criteriaUpdate: {}, ...turn };
    return route.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] } });
  });
  await page.route("**/api/text-to-speech", (route) => route.fulfill({ status: 503, json: {} }));
  await page.route("**/api/speech-to-text", (route) => route.fulfill({ status: 503, json: {} }));
}
