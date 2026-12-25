// Turn the recorded steps into a readable Markdown log for the GitHub repository.
const json = x => "```json\n" + JSON.stringify(x, null, 2).replaceAll("```", "'''") + "\n```";

export function toMarkdown(steps, model) {
  const out = ["# Job Scout Agent: LLM log", "", `Model: \`${model}\` · Exported: ${new Date().toISOString()}`, ""];
  let example = 0;
  steps.forEach((s, i) => {
    if (s.type === "question") {
      const next = steps.findIndex((x, k) => k > i && x.type === "question");
      const mine = steps.slice(i, next < 0 ? undefined : next);
      const tools = mine.filter(x => x.type === "tool_call").map(x => `\`${x.name}\``);
      out.push(`## Example ${++example}`, "", `**User:** ${s.text}`, "",
        `**LLM calls:** ${mine.filter(x => x.type === "llm_call").length} · **Tools used, in order:** ${tools.join(" → ") || "none"}`, "");
    }
    if (s.type === "llm_call") out.push(`### Query ${s.iteration}`, "", `Sent to the LLM: the system prompt, the tool list and all ${s.messagesSent} message(s) so far.`, "");
    if (s.type === "thought") out.push("**LLM reasoning (summary):**", "", s.text.replace(/^/gm, "> "), "");
    if (s.type === "says") out.push(`**LLM:** ${s.text}`, "");
    if (s.type === "tool_call") out.push(`**Tool call:** \`${s.name}\``, "", json(s.args), "");
    if (s.type === "tool_result") out.push(`**Tool result${s.result.error ? " (error)" : ""}:** \`${s.name}\``, "", json(s.result), "");
    if (s.type === "final") out.push("**Final answer:**", "", s.text, "");
    if (s.type === "error") out.push(`**Error:** ${s.text}`, "");
  });
  return out.join("\n");
}
