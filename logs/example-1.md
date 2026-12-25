# Job Scout Agent: LLM log

Model: `gemini-3.5-flash-lite` · Exported: 2026-12-25T15:37:03.545Z

## Example 1

**User:** Find AI engineer jobs in India at Anthropic, OpenAI, Databricks, Sarvam AI and LangChain. Score them against my CV, read the best one and save it.

**LLM calls:** 5 · **Tools used, in order:** `search_jobs` → `match_cv` → `get_job_details` → `save_job`

### Query 1

Sent to the LLM: the system prompt, the tool list and all 1 message(s) so far.

**LLM reasoning (summary):**

> **Strategic Search Initiation**
> 
> I need to begin by searching for open "AI engineer" positions in India across Anthropic, OpenAI, Databricks, Sarvam AI, and LangChain to build our target list for CV matching.

**LLM:** I will search for AI engineer openings in India across Anthropic, OpenAI, Databricks, Sarvam AI, and LangChain to see what's currently available.

**Tool call:** `search_jobs`

```json
{
  "country": "India",
  "role": "AI engineer",
  "companies": [
    "Anthropic",
    "OpenAI",
    "Databricks",
    "Sarvam AI",
    "LangChain"
  ]
}
```

**Tool result:** `search_jobs`

```json
{
  "companies_searched": 5,
  "openings_checked": 2479,
  "matching_openings": 8,
  "matches_per_company": {
    "Databricks": 4,
    "Sarvam AI": 3,
    "OpenAI": 1
  },
  "jobs_listed_below": 8,
  "jobs": [
    {
      "job_id": "J1",
      "title": "AI Engineer, AI FDE",
      "company": "Databricks",
      "location": "Bengaluru, India",
      "posted": "2026-12-11",
      "url": "https://databricks.com/company/careers/open-positions/job?gh_jid=8878948002"
    },
    {
      "job_id": "J2",
      "title": "Applied AI Engineer",
      "company": "OpenAI",
      "location": "Delhi, India, Mumbai, India, Bangalore - Remote (Remote)",
      "posted": "2026-12-03",
      "url": "https://jobs.ashbyhq.com/openai/bf036b23-cd23-46d0-a02f-4b1483f4698a"
    },
    {
      "job_id": "J3",
      "title": "Software Development Engineer 3, AI & Application Security",
      "company": "Sarvam AI",
      "location": "Bengaluru",
      "posted": "2026-12-02",
      "url": "https://jobs.ashbyhq.com/sarvam/327d0c5d-b58f-4ed3-8df7-555b7ee39a91"
    },
    {
      "job_id": "J4",
      "title": "Evergreen - AI Engineer, AI FDE",
      "company": "Databricks",
      "location": "Mumbai, India",
      "posted": "2026-12-11",
      "url": "https://databricks.com/company/careers/open-positions/job?gh_jid=8878949002"
    },
    {
      "job_id": "J5",
      "title": "Platform Engineer, AI Infrastructure",
      "company": "Sarvam AI",
      "location": "Bengaluru, Chennai",
      "posted": "2026-06-29",
      "url": "https://jobs.ashbyhq.com/sarvam/fcb15601-6440-41f7-aa79-b9992057a4b2"
    },
    {
      "job_id": "J6",
      "title": "Staff Software Engineer- Databricks AI",
      "company": "Databricks",
      "location": "Bengaluru, India",
      "posted": "2026-11-02",
      "url": "https://databricks.com/company/careers/open-positions/job?gh_jid=8926498002"
    },
    {
      "job_id": "J7",
      "title": "Machine Learning Operations Engineer",
      "company": "Sarvam AI",
      "location": "Delhi",
      "posted": "2026-04-17",
      "url": "https://jobs.ashbyhq.com/sarvam/e7f783e8-6378-4158-97d5-48a397a91698"
    },
    {
      "job_id": "J8",
      "title": "Senior ML & AI Technical Solutions Engineer ",
      "company": "Databricks",
      "location": "Bengaluru, India",
      "posted": "2025-02-05",
      "url": "https://databricks.com/company/careers/open-positions/job?gh_jid=7845325002"
    }
  ]
}
```

### Query 2

Sent to the LLM: the system prompt, the tool list and all 3 message(s) so far.

**LLM reasoning (summary):**

> **Evaluating and Processing My Job Options**
> 
> I need to process a total of eight jobs, labeled J1 through J8. Based on the user's instructions, my objective is to systematically score each of these positions against their CV using the `match_cv` tool. Once I have the scores, I will identify the highest-ranking job, thoroughly read through the details of that best-matching position, and finally save it for the user.

**LLM:** I will match the found jobs against your CV to evaluate which ones are the best fit.

**Tool call:** `match_cv`

```json
{
  "job_ids": [
    "J1",
    "J2",
    "J3",
    "J4",
    "J5",
    "J6",
    "J7",
    "J8"
  ]
}
```

**Tool result:** `match_cv`

```json
{
  "results": [
    {
      "job_id": "J2",
      "title": "Applied AI Engineer",
      "company": "OpenAI",
      "score": 33,
      "matched_skills": [
        "python",
        "javascript"
      ],
      "missing_skills": [
        "typescript",
        "machine learning",
        "agents",
        "observability"
      ]
    },
    {
      "job_id": "J3",
      "title": "Software Development Engineer 3, AI & Application Security",
      "company": "Sarvam AI",
      "score": 27,
      "matched_skills": [
        "python",
        "java",
        "llm"
      ],
      "missing_skills": [
        "typescript",
        "machine learning",
        "rag",
        "fine-tuning",
        "agents",
        "mcp",
        "evals",
        "cybersecurity"
      ]
    },
    {
      "job_id": "J7",
      "title": "Machine Learning Operations Engineer",
      "company": "Sarvam AI",
      "score": 25,
      "matched_skills": [
        "python",
        "llm",
        "docker"
      ],
      "missing_skills": [
        "machine learning",
        "fine-tuning",
        "mlops",
        "data pipelines",
        "kubernetes",
        "ci/cd",
        "observability",
        "a/b testing",
        "ux"
      ]
    },
    {
      "job_id": "J6",
      "title": "Staff Software Engineer- Databricks AI",
      "company": "Databricks",
      "score": 21,
      "matched_skills": [
        "java",
        "llm",
        "docker"
      ],
      "missing_skills": [
        "scala",
        "machine learning",
        "agents",
        "mlops",
        "databricks",
        "distributed systems",
        "system design",
        "aws",
        "gcp",
        "azure",
        "kubernetes"
      ]
    },
    {
      "job_id": "J8",
      "title": "Senior ML & AI Technical Solutions Engineer ",
      "company": "Databricks",
      "score": 20,
      "matched_skills": [
        "python",
        "java",
        "generative ai",
        "llm",
        "prompt engineering"
      ],
      "missing_skills": [
        "scala",
        "machine learning",
        "deep learning",
        "nlp",
        "rag",
        "agents",
        "langchain",
        "langgraph",
        "mcp",
        "embeddings",
        "mlops",
        "spark",
        "databricks",
        "data engineering",
        "data pipelines",
        "distributed systems",
        "aws",
        "gcp",
        "azure",
        "observability"
      ]
    },
    {
      "job_id": "J5",
      "title": "Platform Engineer, AI Infrastructure",
      "company": "Sarvam AI",
      "score": 17,
      "matched_skills": [
        "python"
      ],
      "missing_skills": [
        "machine learning",
        "fine-tuning",
        "kubernetes",
        "terraform",
        "observability"
      ]
    },
    {
      "job_id": "J1",
      "title": "AI Engineer, AI FDE",
      "company": "Databricks",
      "score": 11,
      "matched_skills": [
        "generative ai",
        "llm"
      ],
      "missing_skills": [
        "machine learning",
        "rag",
        "fine-tuning",
        "agents",
        "langchain",
        "transformers",
        "pytorch",
        "scikit-learn",
        "pandas",
        "mlops",
        "statistics",
        "data science",
        "spark",
        "databricks",
        "aws",
        "gcp",
        "azure"
      ]
    },
    {
      "job_id": "J4",
      "title": "Evergreen - AI Engineer, AI FDE",
      "company": "Databricks",
      "score": 6,
      "matched_skills": [
        "generative ai"
      ],
      "missing_skills": [
        "machine learning",
        "rag",
        "fine-tuning",
        "agents",
        "langchain",
        "transformers",
        "pytorch",
        "scikit-learn",
        "pandas",
        "statistics",
        "data science",
        "spark",
        "databricks",
        "aws",
        "gcp",
        "azure"
      ]
    }
  ],
  "missing_skill_counts": {
    "machine learning": 8,
    "agents": 6,
    "fine-tuning": 5,
    "observability": 4,
    "rag": 4,
    "mlops": 4,
    "databricks": 4,
    "aws": 4,
    "gcp": 4,
    "azure": 4,
    "kubernetes": 3,
    "langchain": 3,
    "spark": 3,
    "typescript": 2,
    "mcp": 2,
    "data pipelines": 2,
    "scala": 2,
    "distributed systems": 2,
    "transformers": 2,
    "pytorch": 2,
    "scikit-learn": 2,
    "pandas": 2,
    "statistics": 2,
    "data science": 2,
    "evals": 1,
    "cybersecurity": 1,
    "ci/cd": 1,
    "a/b testing": 1,
    "ux": 1,
    "system design": 1,
    "deep learning": 1,
    "nlp": 1,
    "langgraph": 1,
    "embeddings": 1,
    "data engineering": 1,
    "terraform": 1
  }
}
```

### Query 3

Sent to the LLM: the system prompt, the tool list and all 5 message(s) so far.

**LLM reasoning (summary):**

> **Analyzing the Top-Scoring Job Opportunity**
> 
> Since job J2 (OpenAI - Applied AI Engineer) has achieved the highest score of 33, I am prioritizing it for a closer review per your instructions. I will now retrieve the full details for J2 so we can examine them and save the information accordingly.

**LLM:** I will read the job details for the highest-scoring job (J2 at OpenAI) to review its requirements.

**Tool call:** `get_job_details`

```json
{
  "job_id": "J2"
}
```

**Tool result:** `get_job_details`

```json
{
  "job_id": "J2",
  "title": "Applied AI Engineer",
  "company": "OpenAI",
  "location": "Delhi, India, Mumbai, India, Bangalore - Remote (Remote)",
  "posted": "2026-12-03",
  "url": "https://jobs.ashbyhq.com/openai/bf036b23-cd23-46d0-a02f-4b1483f4698a",
  "skills_asked": [
    "python",
    "javascript",
    "typescript",
    "machine learning",
    "agents",
    "observability"
  ],
  "years_mentioned": [],
  "description": "About the Team\n\nOpenAI’s Applied AI Engineering team helps organizations turn frontier AI capabilities into safe, reliable, and high-impact production systems. We work with customer executives, product and engineering teams, security leaders, and transformation teams to identify valuable opportunities, accelerate technical implementation, and scale what works. Enterprise deployments are defined by complexity rather than any one industry: existing architectures, diverse data environments, security and governance requirements, multiple stakeholder groups, and organization-wide change. We turn lessons from these deployments into better products and reusable patterns for customers everywhere.\n\n \n\nAbout the Role\n\nAs an Applied AI Engineer you will partner directly with leading organizations to design, build, and deploy AI systems that deliver measurable business outcomes. You will combine deep technical judgment, hands-on engineering, and customer leadership to take ambitious ideas from use-case selection and architecture through prototyping, evaluation, production launch, and scale. You will write and debug code, build evaluation systems, resolve complex integrations, and guide decisions involving model behavior, reliability, latency, cost, safety, security, governance, and operational readiness. Success is measured by production systems, sustained adoption, and meaningful customer impact—not simply activity or successful demonstrations. This is a rare opportunity to work on consequential real-world deployments at the frontier of AI while directly influencing how OpenAI’s products evolve.\n\n\n\nThis role can be based in Mumbai or Bangalore. We use a hybrid work model of 3 days in the office per week and offer relocation assistance to new employees\n\n\n\nIn this role, you will:\n\n - Partner directly with enterprise customers to identify high-value opportunities and translate them into technical architectures, implementation plans, evaluation strategies, and measurable success criteria.\n\n - Design, build, and deploy AI systems that solve important customer problems and produce measurable business outcomes.\n\n - Work hands-on in code to build prototypes, evaluation harnesses, reference implementations, integrations, and production accelerators.\n\n - Make sound technical decisions across models, agents, retrieval, tools, data, reliability, observability, latency, cost, safety, security, and governance.\n\n - Diagnose complex implementation challenges, reproduce failures, test hypotheses, and drive blockers toward resolution.\n\n - Help customers progress from promising prototypes to reliable production systems, sustained adoption, and scaled impact.\n\n - Partner closely with customer engineering teams and OpenAI Product, Research, Engineering, Security, and go-to-market teams, translating deployment experience into high-signal product feedback.\n\n - Create reusable architectures, tooling, playbooks, and technical guidance that accelerate future enterprise deployments.\n\n \n\nYou’ll thrive in this role if you:\n\n - Have a demonstrated track record of designing, building, and delivering AI or machine-learning systems in enterprise environments, including taking systems from prototype to production. Relevant backgrounds may include applied AI or ML engineering, forward-deployed engineering, software engineering, customer engineering, solutions architecture, or technical consulting.\n\n - Can point to substantial personal contributions in code, architecture, evaluation, debugging, or production engineering—not only program or stakeholder management.\n\n - Are highly proficient in Python and comfortable working across an AI application stack; experience with JavaScript, TypeScript, or another relevant language is valuable.\n\n - Understand how to evaluate AI systems systematically using representative data, graders, production signals, and human judgment.\n\n - Have navigated enterprise production requirements such as integrations, reliability, observability, securi"
}
```

### Query 4

Sent to the LLM: the system prompt, the tool list and all 7 message(s) so far.

**LLM reasoning (summary):**

> **Strategic Job Selection and Storage**
> 
> I need to ensure that the user's explicit preference is properly acted upon. Since the user specifically requested that the best option—designated as J2—be saved, my immediate next step is to execute the `save_job` function for this specific selection to fulfill their requirement accurately.

**LLM:** I will save this job to your shortlist with a note on why it's a strong fit.

**Tool call:** `save_job`

```json
{
  "job_id": "J2",
  "note": "Top matching AI engineer role in India focusing on applied AI deployments with a 33% CV score match."
}
```

**Tool result:** `save_job`

```json
{
  "status": "saved",
  "title": "Applied AI Engineer",
  "company": "OpenAI",
  "total_saved": 1
}
```

### Query 5

Sent to the LLM: the system prompt, the tool list and all 9 message(s) so far.

**LLM reasoning (summary):**

> **Wrapping up the job search and finalizing my recommendations**
> 
> With the job successfully saved, I need to provide a concise final response as instructed. I will list the recommended jobs—highlighting the top match that I thoroughly reviewed and saved—and ensure each entry includes the company, job title, location, direct link, and its corresponding CV score. Now that my work using the tools is complete, I will present these final findings clearly and directly to the user.

**Final answer:**

I have found and evaluated the AI engineer openings in India across your selected companies. The top match is **OpenAI's Applied AI Engineer** position, which I have reviewed and saved to your shortlist.

### Recommended Job:
* **Company:** OpenAI
* **Title:** Applied AI Engineer
* **Location:** Delhi, India, Mumbai, India, Bangalore - Remote
* **CV Score:** 33%
* **Link:** [View Job Posting](https://jobs.ashbyhq.com/openai/bf036b23-cd23-46d0-a02f-4b1483f4698a)

### Other Scored Openings:
* **Sarvam AI** — Software Development Engineer 3, AI & Application Security (Bengaluru) | CV Score: 27% | [Link](https://jobs.ashbyhq.com/sarvam/327d0c5d-b58f-4ed3-8df7-555b7ee39a91)
* **Sarvam AI** — Machine Learning Operations Engineer (Delhi) | CV Score: 25% | [Link](https://jobs.ashbyhq.com/sarvam/e7f783e8-6378-4158-97d5-48a397a91698)
* **Databricks** — Staff Software Engineer- Databricks AI (Bengaluru, India) | CV Score: 21% | [Link](https://databricks.com/company/careers/open-positions/job?gh_jid=8926498002)
* **Databricks** — Senior ML & AI Technical Solutions Engineer (Bengaluru, India) | CV Score: 20% | [Link](https://databricks.com/company/careers/open-positions/job?gh_jid=7845325002)
* **Sarvam AI** — Platform Engineer, AI Infrastructure (Bengaluru, Chennai) | CV Score: 17% | [Link](https://jobs.ashbyhq.com/sarvam/fcb15601-6440-41f7-aa79-b9992057a4b2)
* **Databricks** — AI Engineer, AI FDE (Bengaluru, India) | CV Score: 11% | [Link](https://databricks.com/company/careers/open-positions/job?gh_jid=8878948002)
* **Databricks** — Evergreen - AI Engineer, AI FDE (Mumbai, India) | CV Score: 6% | [Link](https://databricks.com/company/careers/open-positions/job?gh_jid=8878949002)
