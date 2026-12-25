# Job Scout Agent

A Chrome side-panel plugin with an AI agent that finds **live job openings**, scores them against your CV, saves the good ones and watches for new ones.
Built for EAG V4, Session 3 (Agentic AI Chrome Plugin).

An LLM alone can't do this: it doesn't know which jobs are open today, can't count them reliably, and can't check again in 30 minutes. The agent uses tools for all three.

![Screenshot](screenshot.png)

## How the agent works

```
question → LLM → tool call → tool result → LLM → tool call → tool result → LLM → final answer
```

- The loop is in [`agent.js`](agent.js). It stops when the LLM answers without asking for a tool, or after 12 LLM calls.
- **Every query carries the whole past interaction** (question, LLM replies, tool calls, tool results). The panel shows how many messages each query sent.
- The panel shows the reasoning chain: each LLM call, its reasoning, each tool call with its arguments, and each result.

## The tools ([`tools.js`](tools.js))

| Tool | What it does | Example of a helpful error |
|---|---|---|
| `search_jobs` | Searches today's openings on public career boards by role, company, city, country and date | "No company called X. Available companies: ..." |
| `match_cv` | Percentage of a posting's skills that are in the CV, plus the skills missing most often | "The user has not saved a CV. Ask them to open Settings..." |
| `get_job_details` | Reads one full posting | "Unknown job id 'J99'. Known ids are J1 to J8..." |
| `save_job` | Saves a job to the panel's list, without duplicates | "'note' is missing. It should be: ..." |
| `set_job_alert` | Checks companies on a timer and shows a Chrome notification for new openings | "every_minutes is 5, but the minimum is 15..." |

Arguments are checked against each tool's schema before it runs. An error goes back to the LLM as the tool result, so it can fix the call itself.

## Which tools the agent used for each example

These are real runs on 25 Dec 2026 with `gemini-3.5-flash-lite`, live job boards and the [sample CV](logs/sample-cv.txt).

| # | Question | Tools used, in order | LLM calls | Log |
|---|---|---|---|---|
| 1 | Find AI engineer jobs in India at 5 companies, score them, read the best one and save it | `search_jobs` → `match_cv` → `get_job_details` → `save_job` | 5 | [log](logs/example-1.md) |
| 2 | Which skills am I missing most often at Anthropic, OpenAI and Sarvam AI, and what should I learn first? | `search_jobs` → `match_cv` → `get_job_details` | 4 | [log](logs/example-2.md) |
| 3 | Which company has the most software engineer openings in India? Score them, then watch that company | `search_jobs` → `match_cv` → `set_job_alert` | 4 | [log](logs/example-3.md) |
| 4 | Read job J99 (it doesn't exist). If that fails, find another | `get_job_details` (error) → `search_jobs` → `search_jobs` → `get_job_details` | 5 | [log](logs/example-4.md) |

The `.json` files next to the logs hold the full history sent in every query.

## Install

1. Download this repository (Code → Download ZIP) and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the folder.
3. Click the plugin's icon to open the side panel.
4. In **Settings**, paste a free [Gemini API key](https://aistudio.google.com/apikey) and your CV as text, then save.

Run the tool tests with `node --test` (Node 20 or newer).

## Privacy

The API key and CV text stay in the browser's local storage. Gemini receives your questions, the tool results and the names of skills found in your CV, not the CV itself. Exported logs never contain the key.

## Files

`agent.js` the loop · `gemini.js` one LLM call, with retries · `tools.js` the tools · `sidepanel.*` the screen · `log.js` log export · `background.js` alerts · `lib/` job-board feeds and skill matching from my earlier JobPilot plugin
