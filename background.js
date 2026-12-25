// Service worker: opens the side panel, and re-checks job alerts on a timer.
import { fetchCompany } from "./lib/sources.js";
import { findCompanies, filterJobs } from "./tools.js";

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name.startsWith("alert:")) checkAlert(alarm.name.slice(6));
});

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type !== "checkAlert") return;
  checkAlert(msg.id).then(reply);
  return true; // reply comes later
});

chrome.notifications.onClicked.addListener(id => {
  if (id.startsWith("http")) chrome.tabs.create({ url: id });
});

async function checkAlert(id) {
  const { alerts = [] } = await chrome.storage.local.get("alerts");
  const alert = alerts.find(a => a.id === id);
  if (!alert) { await chrome.alarms.clear("alert:" + id); return { error: "This alert no longer exists." }; }

  const fresh = [], failed = [];
  for (const company of findCompanies(alert.companies).found) {
    try {
      const jobs = filterJobs(await fetchCompany(company), alert);
      fresh.push(...jobs.filter(j => !alert.seen.includes(j.id)));
    } catch (e) { failed.push(company.name); }
  }

  // Read again before saving: the user may have deleted the alert while we were fetching.
  const now = (await chrome.storage.local.get("alerts")).alerts || [];
  const current = now.find(a => a.id === id);
  if (current) {
    current.seen = [...new Set([...current.seen, ...fresh.map(j => j.id)])];
    current.lastCheck = Date.now();
    await chrome.storage.local.set({ alerts: now });
  }
  for (const j of fresh.slice(0, 3)) {
    chrome.notifications.create(j.url, {
      type: "basic", iconUrl: "icons/icon128.png",
      title: `New job at ${j.company}`, message: `${j.title}\n${j.location}`,
    });
  }
  return { new_jobs: fresh.length, failed };
}
