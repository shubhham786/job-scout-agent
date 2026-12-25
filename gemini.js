// One call to the Gemini API. `contents` is the WHOLE conversation so far: the LLM has no memory,
// so every call must carry all past questions, tool calls and tool results.
const RETRY = new Set([429, 500, 503]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function callGemini({ apiKey, model, systemPrompt, contents, tools, onRetry, signal }) {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents,
    tools: [{ functionDeclarations: tools }],
    generationConfig: { thinkingConfig: { thinkingLevel: "medium", includeThoughts: true } },
  });
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST", signal, body,
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      const content = data.candidates?.[0]?.content;
      if (!content?.parts?.length) {
        const why = data.candidates?.[0]?.finishReason || data.promptFeedback?.blockReason || "no reason given";
        throw new Error(`Gemini returned an empty reply (${why}). Please try again.`);
      }
      return content;
    }
    const message = data.error?.message || `HTTP ${res.status}`;
    if (!RETRY.has(res.status) || attempt === 4) throw new Error(`Gemini error ${res.status}: ${message}`);
    // Free-tier rate limits say how long to wait, e.g. "retryDelay": "21s".
    const asked = parseFloat((data.error?.details || []).find(d => d.retryDelay)?.retryDelay);
    const wait = Math.min(asked || 4 * attempt, 60);
    onRetry?.(`Gemini is busy (${res.status}). Trying again in ${Math.ceil(wait)}s.`);
    await sleep(wait * 1000);
  }
}
