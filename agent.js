// The agent loop: ask the LLM -> run the tool it picked -> add the result to the history -> ask again,
// until the LLM answers without asking for a tool.
import { callGemini } from "./gemini.js";
import { toolDeclarations, runTool } from "./tools.js";

const MAX_ITERATIONS = 12; // stops a confused agent from looping forever

export const SYSTEM_PROMPT = `You are Job Scout, an agent that helps the user find jobs.
Facts about openings, CV scores and skills must come from your tools. Never make them up or use your memory.

How to work:
- Call ONE tool at a time. Look at its result, then decide the next step.
- Before each tool call, say in one short sentence what you will do and why.
- Use only job ids that a tool returned (J1, J2, ...).
- If a tool returns an error, read the message, fix the arguments and try again, or choose another tool.
- Save a job or create an alert only if the user asked for it.
- When the request is done, stop calling tools and reply with a short final answer. Include company, title, location and link for each job you recommend, plus its CV score if you scored it.
Today's date is ${new Date().toISOString().slice(0, 10)}.`;

// history: array of Gemini "contents", kept between questions. It is changed in place.
// onStep(step): called for everything that happens, so the panel can show it.
export async function runAgent({ question, history, apiKey, model, onStep, signal }) {
  history.push({ role: "user", parts: [{ text: question }] });
  onStep({ type: "question", text: question });

  for (let i = 1; i <= MAX_ITERATIONS; i++) {
    onStep({ type: "llm_call", iteration: i, messagesSent: history.length, request: structuredClone(history) });
    const content = await callGemini({
      apiKey, model, contents: history, systemPrompt: SYSTEM_PROMPT, tools: toolDeclarations, signal,
      onRetry: text => onStep({ type: "notice", text }),
    });
    // Keep the reply exactly as it came: Gemini needs its own "thoughtSignature" values back.
    history.push({ role: "model", parts: content.parts });

    const thought = content.parts.filter(p => p.thought && p.text).map(p => p.text).join("\n").trim();
    const text = content.parts.filter(p => !p.thought && p.text).map(p => p.text).join("\n").trim();
    const calls = content.parts.filter(p => p.functionCall).map(p => p.functionCall);
    if (thought) onStep({ type: "thought", iteration: i, text: thought });

    if (!calls.length) {
      onStep({ type: "final", iteration: i, text: text || "(The model sent no text.)" });
      return;
    }
    if (text) onStep({ type: "says", iteration: i, text });

    const responses = [];
    for (const call of calls) {
      onStep({ type: "tool_call", iteration: i, name: call.name, args: call.args || {} });
      const result = await runTool(call.name, call.args || {}, t => onStep({ type: "progress", text: t }));
      onStep({ type: "tool_result", iteration: i, name: call.name, result });
      responses.push({ functionResponse: { ...(call.id && { id: call.id }), name: call.name, response: result } });
    }
    history.push({ role: "user", parts: responses });
    if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
  }
  throw new Error(`Stopped after ${MAX_ITERATIONS} LLM calls without a final answer. Try a smaller question.`);
}
