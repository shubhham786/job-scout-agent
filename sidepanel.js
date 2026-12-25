// The panel: settings, chat, the visible reasoning chain, and log export.
import { runAgent } from "./agent.js";
import { toMarkdown } from "./log.js";
import { extractSkills } from "./lib/matcher.js";

const $ = id => document.getElementById(id);
const chat = $("chat");
const EXAMPLES = [
  "Find AI engineer jobs in India at Anthropic, OpenAI, Databricks, Sarvam AI and LangChain. Score them against my CV, read the best one and save it.",
  "Compare AI engineer openings at Anthropic, OpenAI and Sarvam AI. Which skills am I missing most often? Then read the job where I score highest and tell me what to learn first.",
  "Which of Databricks, Stripe and Cloudflare has the most software engineer openings in India right now? Score its openings against my CV, then watch that company and notify me about new ones every 30 minutes.",
  "Read job J99 for me. If that fails, find a data engineer job at Databricks in India, read that one instead and tell me the experience it needs.",
];

let history = []; // everything sent to the LLM
let steps = [];   // everything shown on screen, used for the log
let controller = null;

// ---------- small DOM helpers (textContent only, so nothing from the web can run as HTML) ----------
function el(tag, cls, ...kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids);
  return e;
}
function link(url, text) {
  const a = el("a", "", text);
  if (/^https:\/\//.test(url)) { a.href = url; a.target = "_blank"; }
  return a;
}
// Just enough Markdown for the final answer: **bold**, links, bullets.
function richText(text) {
  return text.split("\n").filter(l => l.trim() && !/^\s*-{3,}\s*$/.test(l)).map(line => {
    const bullet = /^\s*[-*]\s+/.test(line);
    const p = el("p", bullet ? "li" : "", bullet ? "• " : "");
    line = line.replace(/^\s*[-*]\s+|^#+\s*/, "");
    let last = 0;
    for (const m of line.matchAll(/\*\*(.+?)\*\*|\[([^\]]+)\]\((https:[^)\s]+)\)|https:\/\/[^\s)>\]]+/g)) {
      p.append(line.slice(last, m.index), m[1] ? el("b", "", m[1].replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")) : link(m[3] || m[0], m[2] || m[0]));
      last = m.index + m[0].length;
    }
    p.append(line.slice(last));
    return p;
  });
}

// ---------- the reasoning chain ----------
let status = null;
function setStatus(text) {
  status?.remove();
  status = text ? el("div", "muted", text) : null;
  if (status) chat.append(status);
  chat.scrollTop = chat.scrollHeight;
}

function show(s) {
  if (s.type === "progress" || s.type === "notice") return setStatus(s.text);
  steps.push({ ...s, at: new Date().toISOString() });
  setStatus("");
  const pre = x => el("pre", "", JSON.stringify(x, null, 2));
  let node;
  if (s.type === "question") node = el("div", "question", s.text);
  if (s.type === "llm_call") node = el("div", "llm_call", `Query ${s.iteration} to the LLM`, el("span", "", `${s.messagesSent} message${s.messagesSent > 1 ? "s" : ""} of history sent`));
  if (s.type === "thought") node = el("details", "thought", el("summary", "", "LLM reasoning"), el("div", "", s.text));
  if (s.type === "says") node = el("div", "", s.text);
  if (s.type === "tool_call") node = el("div", "tool_call", el("b", "", "Tool call: "), s.name, pre(s.args));
  if (s.type === "tool_result") node = el("div", "tool_result" + (s.result.error ? " failed" : ""), el("b", "", s.result.error ? "Tool error: " : "Tool result: "), s.name, pre(s.result));
  if (s.type === "error") node = el("div", "error", s.text);
  if (s.type === "final") {
    const mine = steps.slice(steps.findLastIndex(x => x.type === "question"));
    const tools = mine.filter(x => x.type === "tool_call").map(x => x.name);
    node = el("div", "final", ...richText(s.text), el("div", "tally", `${s.iteration} LLM calls. Tools: ${tools.join(" → ") || "none"}`));
  }
  chat.append(node);
  if (s.type === "llm_call") setStatus("Thinking…");
  if (s.type === "tool_call") setStatus("Running the tool…");
  chat.scrollTop = chat.scrollHeight;
}

async function ask(question) {
  if (controller || !question.trim()) return;
  const { apiKey, model } = await chrome.storage.local.get(["apiKey", "model"]);
  if (!apiKey) { $("settings").open = true; $("apiKey").focus(); return; }
  if (!steps.length) chat.replaceChildren();
  $("question").value = "";
  $("send").textContent = "Stop";
  $("newChat").disabled = $("export").disabled = true;
  controller = new AbortController();
  const before = history.length;
  try {
    await runAgent({ question, history, apiKey, model: model || $("model").value, onStep: show, signal: controller.signal });
  } catch (e) {
    history.length = before; // drop the half-finished exchange so the next question starts clean
    show({ type: "error", text: e.name === "AbortError" ? "Stopped." : e.message });
  }
  controller = null;
  setStatus("");
  $("send").textContent = "Send";
  $("newChat").disabled = $("export").disabled = false;
}

function welcome() {
  history = []; steps = [];
  chat.replaceChildren(el("p", "", "I search live career boards, compare jobs with your CV and watch for new openings. You can see every step I take. Try one of these:"),
    ...EXAMPLES.map(q => { const b = el("button", "example", q); b.onclick = () => ask(q); return b; }));
}

// ---------- settings, saved jobs, alerts ----------
async function loadSettings() {
  const s = await chrome.storage.local.get(["apiKey", "model", "cvText"]);
  $("apiKey").value = s.apiKey || "";
  if (s.model) $("model").value = s.model;
  $("cvText").value = s.cvText || "";
  showSkills();
  $("settings").open = !s.apiKey || !s.cvText;
}
function showSkills() {
  const skills = extractSkills($("cvText").value);
  $("cvSkills").textContent = $("cvText").value.trim() ? `${skills.length} skills found: ${skills.join(", ")}` : "";
}
async function drawLists() {
  const { saved = [], alerts = [] } = await chrome.storage.local.get(["saved", "alerts"]);
  $("listsTitle").textContent = `Saved jobs (${saved.length}) and alerts (${alerts.length})`;
  const removeBtn = fn => { const b = el("button", "", "Remove"); b.onclick = fn; return b; };
  $("saved").replaceChildren(...saved.map(j => el("div", "item", link(j.url, `${j.title}, ${j.company}`), el("div", "muted", `${j.location}. ${j.note}`),
    removeBtn(() => chrome.storage.local.set({ saved: saved.filter(x => x !== j) })))));
  $("alerts").replaceChildren(...alerts.map(a => {
    const info = el("div", "muted", `Every ${a.every_minutes} min. Last check ${new Date(a.lastCheck).toLocaleTimeString()}. ${a.seen.length} known openings.`);
    const check = el("button", "", "Check now");
    check.onclick = async () => {
      check.disabled = true; check.textContent = "Checking…";
      const r = await chrome.runtime.sendMessage({ type: "checkAlert", id: a.id });
      setStatus(r.error || `Alert checked: ${r.new_jobs} new opening(s).${r.failed.length ? " Could not reach " + r.failed.join(", ") + "." : ""}`);
      drawLists();
    };
    return el("div", "item", `Watching ${a.companies.join(", ")} for "${a.role}"${a.city || a.country ? " in " + (a.city || a.country) : ""}`, info, check, " ",
      removeBtn(async () => { await chrome.alarms.clear("alert:" + a.id); chrome.storage.local.set({ alerts: alerts.filter(x => x !== a) }); }));
  }));
}
chrome.storage.onChanged.addListener((c, area) => { if (area === "local" && (c.saved || c.alerts)) drawLists(); });

function download(name, text) {
  const a = el("a");
  a.href = URL.createObjectURL(new Blob([text]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

$("save").onclick = async () => {
  await chrome.storage.local.set({ apiKey: $("apiKey").value.trim(), model: $("model").value, cvText: $("cvText").value });
  $("settings").open = false;
};
$("cvText").oninput = showSkills;
$("newChat").onclick = welcome;
$("export").onclick = () => {
  if (!steps.length) return setStatus("Ask something first, then export the log.");
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  download(`job-scout-log-${stamp}.md`, toMarkdown(steps, $("model").value));
  download(`job-scout-log-${stamp}.json`, JSON.stringify(steps, null, 2)); // includes the full history sent in every query
};
$("ask").onsubmit = e => { e.preventDefault(); controller ? controller.abort() : ask($("question").value); };
$("question").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (!controller) ask($("question").value); } };

loadSettings(); drawLists(); welcome();
