// The agent's 5 custom tools. Each has a name, a described schema (what the LLM reads)
// and a run() function (what the plugin executes). Errors tell the LLM how to fix the call.
import { DEFAULT_COMPANIES } from "./lib/companies.js";
import { fetchCompany, canFetch } from "./lib/sources.js";
import { extractSkills, titleScore } from "./lib/matcher.js";
import { matchLocation, isRemote } from "./lib/location.js";

const COMPANIES = DEFAULT_COMPANIES.filter(canFetch);
const NAMES = COMPANIES.map(c => c.name).join(", ");

class ToolError extends Error {}

const roleArg = { type: "string", description: "Job title to look for, e.g. 'AI engineer'. Leave out the company and the city." };
const cityArg = { type: "string", description: "City, e.g. 'Bengaluru'. Leave out for any city." };
const countryArg = { type: "string", description: "Country, e.g. 'India'. Leave out for any country." };

const TOOLS = [
  {
    name: "search_jobs",
    description: "Search TODAY'S live job openings on company career boards. Returns short job ids (J1, J2, ...) that the other tools need, so call this first. It also counts ALL matches per company, even when the list is cut short by the limit. It does not score jobs or return descriptions.",
    parameters: {
      type: "object",
      properties: {
        role: roleArg,
        companies: { type: "array", items: { type: "string" }, description: `Companies to search. Leave out to search all of them. Available: ${NAMES}.` },
        city: cityArg,
        country: countryArg,
        posted_within_days: { type: "integer", description: "Only jobs posted in the last N days. Leave out for any date." },
        limit: { type: "integer", description: "How many jobs to return, 1 to 15. Default 8." },
      },
      required: ["role"],
    },
    async run(a, progress) {
      const { found, unknown } = findCompanies(a.companies);
      if (!found.length) throw new ToolError(`No company called ${unknown.join(", ")}. Available companies: ${NAMES}.`);
      const { jobs, failed } = await fetchAll(found, progress);
      if (failed.length === found.length) throw new ToolError(`Could not load openings from ${failed.join(", ")}. Try other companies, or tell the user to check the internet connection.`);
      const hits = filterJobs(jobs, a);
      const limit = Math.min(Math.max(a.limit || 8, 1), 15);
      const shown = await remember(mixCompanies(hits).slice(0, limit));
      return {
        companies_searched: found.length - failed.length,
        openings_checked: jobs.length,
        matching_openings: hits.length,
        matches_per_company: countBy(hits.map(j => j.company)),
        jobs_listed_below: shown.length,
        jobs: shown.map(brief),
        ...(unknown.length && { unknown_companies: unknown }),
        ...(failed.length && { companies_that_failed: failed }),
        ...(!hits.length && { hint: "Nothing matched. Try a broader role such as 'engineer', fewer filters, or more companies." }),
      };
    },
  },
  {
    name: "match_cv",
    description: "Score jobs against the user's saved CV. The score is the percentage of the skills named in the posting that are also in the CV. Returns matched and missing skills for each job, best first, and how many of the jobs ask for each missing skill.",
    parameters: {
      type: "object",
      properties: {
        job_ids: { type: "array", items: { type: "string" }, description: "Job ids from search_jobs, e.g. ['J1','J2']. Send all the jobs you want to compare in one call." },
      },
      required: ["job_ids"],
    },
    async run({ job_ids }) {
      const { cvText } = await chrome.storage.local.get("cvText");
      if (!cvText?.trim()) throw new ToolError("The user has not saved a CV. Ask them to open Settings in this panel and paste their CV text.");
      if (!job_ids.length) throw new ToolError("job_ids is empty. Send at least one id from search_jobs, e.g. ['J1'].");
      const mine = new Set(extractSkills(cvText));
      const results = (await recall(job_ids)).map(j => {
        const matched = j.skills.filter(s => mine.has(s)), missing = j.skills.filter(s => !mine.has(s));
        return {
          job_id: j.job_id, title: j.title, company: j.company,
          // Postings that name under 4 skills say little, so they can't reach 100 on one lucky match.
          score: j.skills.length ? Math.round(100 * matched.length / Math.max(j.skills.length, 4)) : null,
          matched_skills: matched, missing_skills: missing,
          ...(!j.skills.length && { note: "This posting names no known skills, so it can't be scored." }),
        };
      }).sort((x, y) => (y.score ?? -1) - (x.score ?? -1));
      return { results, missing_skill_counts: countBy(results.flatMap(r => r.missing_skills)) };
    },
  },
  {
    name: "get_job_details",
    description: "Read the full posting of ONE job: description, skills it asks for, years of experience and link. Use it before recommending a job or explaining what it needs.",
    parameters: {
      type: "object",
      properties: { job_id: { type: "string", description: "One job id from search_jobs, e.g. 'J3'." } },
      required: ["job_id"],
    },
    async run({ job_id }) {
      const [j] = await recall([job_id]);
      const years = [...new Set(j.text.match(/\d+\s*(?:\+|(?:-|–|to)\s*\d+)?\s*\+?\s*years?/gi) || [])].slice(0, 5);
      return {
        ...brief(j), skills_asked: j.skills, years_mentioned: years,
        description: j.text.slice(0, 4000) || "This company's feed has no description. Open the link to read it.",
      };
    },
  },
  {
    name: "save_job",
    description: "Save ONE job to the user's saved list in this panel, with a short note. Use it only when the user asks to save or shortlist a job.",
    parameters: {
      type: "object",
      properties: {
        job_id: { type: "string", description: "One job id from search_jobs, e.g. 'J3'." },
        note: { type: "string", description: "Why this job is worth applying to, in one sentence." },
      },
      required: ["job_id", "note"],
    },
    async run({ job_id, note }) {
      const [j] = await recall([job_id]);
      const { saved = [] } = await chrome.storage.local.get("saved");
      if (saved.some(s => s.url === j.url)) return { status: "already_saved", title: j.title, total_saved: saved.length };
      saved.unshift({ title: j.title, company: j.company, location: j.location, url: j.url, note, savedAt: Date.now() });
      await chrome.storage.local.set({ saved });
      return { status: "saved", title: j.title, company: j.company, total_saved: saved.length };
    },
  },
  {
    name: "set_job_alert",
    description: "Keep watching companies for NEW openings and show a Chrome notification when one appears. Runs in the background after this chat ends. Use it when the user says watch, monitor, alert or notify.",
    parameters: {
      type: "object",
      properties: {
        role: roleArg,
        companies: { type: "array", items: { type: "string" }, description: "1 to 10 company names, spelled as in search_jobs." },
        city: cityArg,
        country: countryArg,
        every_minutes: { type: "integer", description: "How often to check, in minutes. At least 15. Default 60." },
      },
      required: ["role", "companies"],
    },
    async run(a, progress) {
      const every = a.every_minutes ?? 60;
      if (every < 15) throw new ToolError(`every_minutes is ${every}, but the minimum is 15, to be polite to the job boards. Use 15 or more.`);
      if (!a.companies.length || a.companies.length > 10) throw new ToolError(`Send 1 to 10 companies. You sent ${a.companies.length}.`);
      const { found, unknown } = findCompanies(a.companies);
      if (unknown.length) throw new ToolError(`No company called ${unknown.join(", ")}. Available companies: ${NAMES}.`);
      const { jobs, failed } = await fetchAll(found, progress);
      if (failed.length) throw new ToolError(`Could not load openings from ${failed.join(", ")}, so the alert was not created. Try again without them.`);
      const open = filterJobs(jobs, a);
      const alert = {
        id: Date.now().toString(36), role: a.role, companies: found.map(c => c.name), city: a.city, country: a.country,
        every_minutes: every, seen: open.map(j => j.id), lastCheck: Date.now(),
      };
      const { alerts = [] } = await chrome.storage.local.get("alerts");
      await chrome.storage.local.set({ alerts: [alert, ...alerts] });
      await chrome.alarms.create("alert:" + alert.id, { periodInMinutes: every });
      return {
        status: "alert_on", watching: alert.companies, every_minutes: every, already_open_now: open.length,
        note: "Openings that already exist are the starting point. Only newer ones trigger a notification, while Chrome is running.",
      };
    },
  },
];

export const toolDeclarations = TOOLS.map(({ name, description, parameters }) => ({ name, description, parameters }));

// Run a tool by name. Never throws: a problem becomes { error }, which the LLM reads and can recover from.
export async function runTool(name, args, progress = () => {}) {
  const tool = TOOLS.find(t => t.name === name);
  if (!tool) return { error: `There is no tool called '${name}'. Available tools: ${TOOLS.map(t => t.name).join(", ")}.` };
  const problem = checkArgs(tool.parameters, args);
  if (problem) return { error: `${name}: ${problem}` };
  try {
    return await tool.run(args, progress);
  } catch (e) {
    return { error: e instanceof ToolError ? e.message : `${name} failed: ${e.message}. Try again once, then tell the user.` };
  }
}

// Check the LLM's arguments against the tool's schema.
function checkArgs({ properties, required }, args) {
  for (const key of required) {
    const v = args[key];
    if (v === undefined || v === null || v === "") return `'${key}' is missing. It should be: ${properties[key].description}`;
  }
  for (const [key, v] of Object.entries(args)) {
    const p = properties[key];
    if (!p) return `'${key}' is not an argument. Allowed: ${Object.keys(properties).join(", ")}.`;
    const ok = p.type === "array" ? Array.isArray(v) && v.every(x => typeof x === "string")
      : p.type === "integer" ? Number.isInteger(v) : typeof v === p.type;
    if (!ok) return `'${key}' must be ${p.type === "array" ? "a list of strings" : "of type " + p.type}. You sent ${JSON.stringify(v)}.`;
  }
  return null;
}

// ---------- helpers ----------

export function findCompanies(names) {
  if (!names?.length) return { found: COMPANIES, unknown: [] };
  const found = [], unknown = [];
  for (const n of names) {
    const c = COMPANIES.find(x => x.name.toLowerCase() === n.trim().toLowerCase());
    if (!c) unknown.push(n);
    else if (!found.includes(c)) found.push(c);
  }
  return { found, unknown };
}

export function filterJobs(jobs, { role, city, country, posted_within_days }) {
  // "Remote" with no country is fine for any country filter, but "US - Remote" or "Ontario - Remote" is not.
  const anywhere = loc => !loc.replace(/remote|worldwide|global|anywhere|[^a-z]/gi, "");
  const fits = loc => { const m = matchLocation(loc, place); return m.ok && (m.why !== "remote" || !isRemote(loc) || anywhere(loc)); };
  const place = { cities: city ? [city] : [], countries: country ? [country] : [], includeRemote: true };
  const since = posted_within_days ? Date.now() - posted_within_days * 864e5 : 0;
  return jobs
    .map(j => ({ ...j, fit: titleScore(j.title, [role]), posted: Date.parse(j.postedAt) || 0 }))
    .filter(j => j.fit >= 0.7 && j.posted >= since && fits(j.location))
    .sort((a, b) => b.fit - a.fit || b.posted - a.posted);
}

// Take one job from each company in turn, so one big company doesn't fill the whole list.
function mixCompanies(jobs) {
  const nth = {};
  return jobs.map(j => ({ j, n: (nth[j.company] = (nth[j.company] || 0) + 1) })).sort((a, b) => a.n - b.n).map(x => x.j);
}

function countBy(list) {
  const counts = {};
  for (const x of list) counts[x] = (counts[x] || 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort((a, b) => b[1] - a[1]));
}

const cache = new Map(); // company -> { at, jobs }, so one chat doesn't download the same board twice

async function fetchAll(companies, progress) {
  const jobs = [], failed = [], queue = [...companies];
  let done = 0;
  const worker = async () => {
    for (let c; (c = queue.shift());) {
      try {
        const hit = cache.get(c.name);
        const list = hit && Date.now() - hit.at < 10 * 60e3 ? hit.jobs : await fetchCompany(c);
        if (list !== hit?.jobs) cache.set(c.name, { at: Date.now(), jobs: list });
        jobs.push(...list);
      } catch { failed.push(c.name); }
      progress(`Loaded ${++done} of ${companies.length} career boards`);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  return { jobs, failed };
}

// Jobs the agent has seen, stored under short ids. Long ids waste tokens and LLMs mistype them.
async function remember(jobs) {
  const { known = [] } = await chrome.storage.session.get("known");
  const out = jobs.map(j => {
    let k = known.find(x => x.id === j.id);
    if (!k) {
      k = { job_id: "J" + (known.length + 1), id: j.id, title: j.title, company: j.company, location: j.location, url: j.url,
        posted: j.posted, text: j.text || "", skills: extractSkills(j.text) };
      known.push(k);
    }
    return k;
  });
  await chrome.storage.session.set({ known });
  return out;
}

async function recall(ids) {
  const { known = [] } = await chrome.storage.session.get("known");
  if (!known.length) throw new ToolError("No jobs have been found yet. Call search_jobs first, then use the ids it returns.");
  return ids.map(id => {
    const j = known.find(k => k.job_id === String(id).trim().toUpperCase());
    if (!j) throw new ToolError(`Unknown job id '${id}'. Known ids are J1 to J${known.length}. Use an id that search_jobs returned.`);
    return j;
  });
}

const brief = j => ({
  job_id: j.job_id, title: j.title, company: j.company, location: j.location,
  posted: j.posted ? new Date(j.posted).toISOString().slice(0, 10) : "unknown", url: j.url,
});
