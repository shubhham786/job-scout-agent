// Run with: node --test
import test from "node:test";
import assert from "node:assert/strict";

const mem = () => { const d = {}; return { get: async k => Object.fromEntries([k].flat().filter(x => x in d).map(x => [x, d[x]])), set: async o => void Object.assign(d, o) }; };
globalThis.chrome = { storage: { local: mem(), session: mem() }, alarms: { create: async () => {} } };
const posting = (id, title, location, content) => ({ id, title, location: { name: location }, content, absolute_url: "https://x.test/" + id, first_published: "2026-12-01" });
globalThis.fetch = async url => ({ ok: true, json: async () => ({ jobs: url.includes("/stripe/")
  ? [posting(1, "AI Engineer", "Bengaluru, India", "Python and Kubernetes and RAG and SQL")]
  : [2, 3, 4].map(i => posting(i, "AI Engineer", ["US - Remote", "Remote", "Mumbai, India"][i - 2], "Python")) }) });
const { runTool, filterJobs, toolDeclarations } = await import("../tools.js");

test("every tool and argument is described", () => {
  for (const t of toolDeclarations) {
    assert.ok(t.description.length > 40);
    for (const p of Object.values(t.parameters.properties)) assert.ok(p.description);
  }
});
test("errors tell the LLM what to do next", async () => {
  assert.match((await runTool("match_cv", { job_ids: ["J1"] })).error, /not saved a CV/);
  assert.match((await runTool("get_job_details", { job_id: "J1" })).error, /Call search_jobs first/);
  assert.match((await runTool("search_jobs", {})).error, /'role' is missing/);
  assert.match((await runTool("search_jobs", { role: "x", companies: ["Nope"] })).error, /Available companies: Anthropic/);
  assert.match((await runTool("fly", {})).error, /Available tools: search_jobs/);
  assert.match((await runTool("set_job_alert", { role: "x", companies: ["Stripe"], every_minutes: 5 })).error, /minimum is 15/);
});
test("search counts per company, mixes companies and filters by country", async () => {
  const r = await runTool("search_jobs", { role: "AI engineer", companies: ["Databricks", "Stripe"], country: "India" });
  assert.deepEqual(r.matches_per_company, { Databricks: 2, Stripe: 1 });
  assert.notEqual(r.jobs[0].company, r.jobs[1].company);
  assert.ok(!r.jobs.some(j => j.location === "US - Remote"));
});
test("CV score is the share of the job's skills found in the CV", async () => {
  await chrome.storage.local.set({ cvText: "Python, SQL" });
  const { jobs } = await runTool("search_jobs", { role: "AI engineer", companies: ["Stripe"] });
  const r = await runTool("match_cv", { job_ids: [jobs[0].job_id] });
  assert.equal(r.results[0].score, 50);
  assert.deepEqual(Object.keys(r.missing_skill_counts).sort(), ["kubernetes", "rag"]);
});
test("saving twice does not duplicate", async () => {
  assert.equal((await runTool("save_job", { job_id: "J1", note: "n" })).status, "saved");
  assert.equal((await runTool("save_job", { job_id: "J1", note: "n" })).status, "already_saved");
});
