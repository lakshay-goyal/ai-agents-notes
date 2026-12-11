import type { Bench } from './BenchCard'

export const CODING: Bench[] = [
  {
    name: 'SWE-bench Verified',
    emoji: '🐛',
    year: 'OpenAI + SWE-bench team · Aug 2024',
    tags: ['coding', 'repo-level'],
    task: 'Given a real GitHub issue and the repo checked out at that moment, edit the code so the issue is fixed. 500 human-validated Python tasks (a cleaned subset of the original 2,294-task SWE-bench).',
    scoring: '“Resolved” if the hidden FAIL_TO_PASS tests now pass and the PASS_TO_PASS tests still pass. Reported as % resolved.',
    why: 'The benchmark that made “coding agent” a product category. Real repos, real issues, unit-test graders.',
    caveat: (
      <>
        Saturated and contaminated: the repos are public and widely trained on. OpenAI stopped reporting it in Feb 2026, finding many “unsolvable” tasks
        had flawed tests.
      </>
    ),
    top: (
      <>
        ~97% (Claude Opus 5 on mini-SWE-agent) — <a href="https://www.vals.ai/benchmarks/swebench">vals.ai</a>, Sep 2026. Nine models within 5 points.
      </>
    ),
    link: 'https://www.swebench.com/',
  },
  {
    name: 'SWE-bench Pro',
    emoji: '🏗️',
    year: 'Scale AI · Sep 2025',
    tags: ['coding', 'harder'],
    task: '1,865 long-horizon tasks from 41 professional repos (multi-file patches, often 100+ lines). Split into a public set, a held-out set and a private commercial set.',
    scoring: 'Same test-based “resolved” rate. Scale runs models in a standardized scaffold for its SEAL leaderboard.',
    why: 'Built to fix Verified: copyleft and private repos resist contamination, tasks are bigger and messier, closer to real work.',
    caveat: 'Vendor-reported numbers (often 80–90%+) are far above Scale’s standardized runs. OpenAI later estimated a sizable share of tasks are broken too.',
    top: (
      <>
        Standardized public set: ~61.5% (Meta Muse Spark 1.1) on Scale’s SEAL board, Jul 2026 — up from ~23% at launch (GPT-5).
      </>
    ),
    link: 'https://scale.com/leaderboard/swe_bench_pro_public',
  },
  {
    name: 'SWE-bench Multimodal',
    emoji: '🖼️',
    year: 'Princeton/Stanford · Oct 2024',
    tags: ['coding', 'vision'],
    task: '517 issues from JavaScript front-end repos where the bug report includes screenshots or diagrams (charts that render wrong, UI glitches).',
    scoring: 'Test-based resolved rate, like SWE-bench.',
    why: 'Real front-end work needs eyes: the agent must understand an image of the bug, not just text.',
    caveat: 'Smaller community and fewer independent submissions; Python-tuned scaffolds transfer poorly to JS.',
    top: <>Lags far behind Verified for the same models — a reminder that “coding ability” isn’t one number. See swebench.com.</>,
    link: 'https://www.swebench.com/multimodal.html',
  },
  {
    name: 'Terminal-Bench 2.0',
    emoji: '⌨️',
    year: 'Stanford × Laude Institute · Nov 2025',
    tags: ['terminal', 'coding', 'ops'],
    task: '89 hand-checked tasks inside a Docker container: compile a kernel, fix a broken build, train a small model, configure a server, crack a puzzle — all through the shell.',
    scoring: 'Each task ships its own test script that checks the final container state. Several trials per task; % resolved. Run with the Harbor framework.',
    why: 'Closest public proxy for “can an agent do real engineering work in a terminal?” Scores move with both model and harness.',
    caveat: 'Huge harness effects (same model, ~18-point swings reported). A 2.1 revision fixes task issues, so 2.0 and 2.1 aren’t comparable.',
    top: (
      <>
        ~84.7% (NexAU-AHE harness + GPT-5.5) — <a href="https://www.tbench.ai/leaderboard/terminal-bench/2.0">tbench.ai</a> / Snorkel board, ~Oct 2026.
      </>
    ),
    link: 'https://www.tbench.ai/',
  },
  {
    name: 'MLE-bench',
    emoji: '🧪',
    year: 'OpenAI · Oct 2024',
    tags: ['ML engineering', 'long-horizon'],
    task: '75 real Kaggle competitions. The agent gets the data and description, then must train models and submit predictions — hours of autonomous work.',
    scoring: 'Submission scored against the real Kaggle leaderboard; headline metric = % of competitions where it would earn any medal.',
    why: 'Measures autonomous ML research/engineering, a key input to “can AI speed up AI R&D?” questions.',
    caveat: 'Leaderboard frozen since Apr 2026 while submission rules are reworked; some entries used test-set feedback and aren’t comparable.',
    top: <>~64% any-medal (Famou-Agent 2.0 on Gemini 3 Pro) as of the Apr 2026 freeze — up from 16.9% at launch.</>,
    link: 'https://github.com/openai/mle-bench',
  },
]

export const TOOLS: Bench[] = [
  {
    name: 'τ-bench / τ²-bench',
    emoji: '🎧',
    year: 'Sierra · 2024 / 2025',
    tags: ['tool use', 'conversation', 'policy'],
    task: 'Be a customer-service agent (retail, airline, telecom) following a written policy, with API tools — while an LLM-simulated customer chats with you. In τ² telecom, the user also has tools (“dual control”): you must guide them to toggle settings on their phone.',
    scoring: 'Compare the final database state with the goal state. Reports pass^k: the chance the agent succeeds on all k repeats of the same task.',
    why: 'The best public test of reliability + policy-following, and the origin of pass^k. Very close to real support agents.',
    caveat: 'Simulated users are themselves LLMs (noisy). Sierra fixed 50+ airline/retail tasks in Feb 2026, so older scores aren’t comparable. Telecom is near saturation.',
    top: <>Frontier models score roughly mid-80s% pass^1 on retail/airline and high-90s on telecom (taubench.com, 2026). pass^4+ is much lower.</>,
    link: 'https://taubench.com/',
  },
  {
    name: 'BFCL (Berkeley Function Calling Leaderboard) v4',
    emoji: '📞',
    year: 'UC Berkeley · v1 Feb 2024 → v4 Jul 2025',
    tags: ['function calling'],
    task: 'Thousands of function-calling cases in Python, Java, JavaScript, REST and SQL: pick the right function, fill arguments correctly, call several in parallel, hold multi-turn state (v3), and (v4) agentic web search, memory and format-sensitivity tasks.',
    scoring: 'AST matching of the call against allowed answers, plus executing calls for some categories. Also tests “relevance” — not calling a tool when none fits.',
    why: 'The most granular look at the basic skill every agent relies on: emitting correct tool calls.',
    caveat: 'Single calls ≠ completing tasks; high BFCL scores don’t guarantee good multi-step behaviour. v1 saturated (~90%) within months, so always check the version. Many rows are self-reported.',
    top: <>Overall accuracies cluster in the 70s–80s% for top models (BFCL v4, late 2026 snapshots disagree — check gorilla.cs.berkeley.edu).</>,
    link: 'https://gorilla.cs.berkeley.edu/leaderboard.html',
  },
  {
    name: 'MCP benchmarks (MCPMark, MCP-Universe, MCP-Bench)',
    emoji: '🔌',
    year: 'Salesforce · Accenture/UC Berkeley · MCPMark team · Aug–Sep 2025',
    tags: ['MCP', 'many tools', 'tool use'],
    task: (
      <>
        Do real work through real MCP servers: GitHub, Notion, Postgres, the filesystem, a Playwright browser, finance and maps APIs. MCPMark has 127
        tasks over 5 environments, each starting from a curated initial state; MCP-Bench and MCP-Universe connect agents to many live servers at
        once.
      </>
    ),
    scoring: 'Programmatic verification of the final state (MCPMark, MCP-Universe) or rubric + execution checks (MCP-Bench). Several also log turns and tool calls per task.',
    why: 'The closest public proxy for “my agent is plugged into a dozen MCP servers”: large tool catalogues, long multi-step tasks (MCPMark averages ~17 tool calls per task) and real APIs.',
    caveat: 'Young, fast-changing, few independent re-runs; live servers drift, so scores from different months aren’t comparable. None directly measures lazy tool loading — eval that yourself.',
    top: <>No widely tracked shared leaderboard yet — check mcpmark.ai and mcp-universe.github.io for current rows.</>,
    link: 'https://arxiv.org/abs/2509.24002',
  },
  {
    name: 'Toolathlon (The Tool Decathlon)',
    emoji: '🏅',
    year: 'HKUST NLP & collaborators · Oct 2025',
    tags: ['MCP', 'many tools', 'long-horizon'],
    task: (
      <>
        108 hand-built tasks across 32 real applications and 604 tools, mostly real MCP servers (Google Calendar, Slack, Notion, WooCommerce,
        Kubernetes, BigQuery…). Tasks start from realistic initial states and take ~20 tool-calling turns on average.
      </>
    ),
    scoring: 'Deterministic, task-specific scripts check the final state of the apps. % of tasks fully completed.',
    why: 'Tests the whole chain at once: pick the server, pick the tool, pass the arguments, use the result, across a long multi-app workflow.',
    caveat: 'Young benchmark with few independent re-runs; live services drift. 108 tasks means wide error bars.',
    top: <>38.6% (Claude 4.5 Sonnet) and 20.1% for the best open-weights model at launch — far below the same models’ BFCL or BrowseComp numbers. A later “Toolathlon-Verified” release fixes tasks, so check <a href="https://toolathlon.xyz/">toolathlon.xyz</a> for current rows.</>,
    link: 'https://arxiv.org/abs/2510.25726',
  },
  {
    name: 'AgentBench',
    emoji: '🎒',
    year: 'Tsinghua · Aug 2023',
    tags: ['multi-env', 'historical'],
    task: '8 environments in one: OS shell, SQL database, knowledge graph, a card game, lateral-thinking puzzles, household tasks (ALFWorld), web shopping and web browsing.',
    scoring: 'Each environment has its own metric (success rate, reward, F1); the overall score weights each one by the inverse of the average score across models, so it is not a percentage.',
    why: 'One of the first broad “LLM-as-agent” benchmarks; GPT-4 scored 4.01 overall, with a very uneven profile (78 on household tasks, 17 on lateral puzzles) and open models far behind.',
    caveat: 'Essentially one kind of tool per environment: no choosing among many tools, parallel calls or tool switching (the gap BFCL filled). Superseded by harder suites.',
    top: <>Mostly historical — modern frontier models are rarely reported on it.</>,
    link: 'https://github.com/THUDM/AgentBench',
  },
]

export const WEB: Bench[] = [
  {
    name: 'WebArena / VisualWebArena',
    emoji: '🌐',
    year: 'CMU · 2023 / 2024',
    tags: ['web', 'browser'],
    task: '812 tasks on self-hosted clones of real sites — a shop, a GitLab, a Reddit-like forum, a CMS, a map (“find the cheapest red phone case and add 2 to the cart”). VisualWebArena adds 910 tasks that need vision.',
    scoring: 'Functional checks on the final page/DB state or the returned answer.',
    why: 'Realistic, reproducible web environments — you can’t test a browsing agent on the live internet repeatably.',
    caveat: 'Some tasks have ambiguous or wrong reference answers; the 2023 site snapshots age. Human baseline is ~78%.',
    top: <>From 14% (GPT-4, 2023) to well past 60% for the best agent systems by 2025; recent rows are mostly self-reported.</>,
    link: 'https://webarena.dev/',
  },
  {
    name: 'OSWorld / OSWorld-Verified',
    emoji: '🖥️',
    year: 'HKU XLang · Apr 2024 (Verified Jul 2025)',
    tags: ['computer use', 'GUI'],
    task: '369 tasks on a real Ubuntu desktop VM using screenshots + mouse/keyboard: edit a spreadsheet, change a setting, move files between apps.',
    scoring: 'Hand-written checker scripts inspect the final machine state (files, app configs).',
    why: 'The reference benchmark for “computer use” agents that operate any app like a human would.',
    caveat: 'Top scores now exceed the 72.4% human baseline, so it’s nearly saturated; OSWorld 2.0 (Jun 2026) raises the bar.',
    top: <>~86% for the best single models (vendor-reported) and ~90% for the best agent system on OSWorld-Verified, late 2026 — vs 12% at launch.</>,
    link: 'https://os-world.github.io/',
  },
  {
    name: 'BrowseComp',
    emoji: '🔎',
    year: 'OpenAI · Apr 2025',
    tags: ['web research'],
    task: '1,266 questions whose answers are buried deep on the web (“which paper, published between 2018 and 2023, by an author who …”). Easy to verify, very hard to find.',
    scoring: 'Short answers compared with the reference by a grader model; % correct.',
    why: 'Measures persistence and creative searching — the core of “deep research” agents. Human trainers gave up on ~71% of problems after ~2 h each; o1 scored 9.9% at launch.',
    caveat: 'Answers can leak onto the web over time; only checks the final fact, not the reasoning or sources. One tool (search), so high scores don’t imply multi-app agency.',
    top: <>~91–92% for the best OpenAI systems per third-party trackers (late 2026) — vs 51.5% for the original Deep Research in 2025.</>,
    link: 'https://openai.com/index/browsecomp/',
  },
]

export const KNOWLEDGE: Bench[] = [
  {
    name: 'GAIA',
    emoji: '🧭',
    year: 'Meta + Hugging Face · Nov 2023',
    tags: ['assistant', 'multi-tool'],
    task: '466 real-world questions that need browsing, file reading (PDFs, spreadsheets, images, audio) and reasoning. Three levels; Level 3 needs long chains of tool use.',
    scoring: 'Exact match of a short final answer (a number, a name). 300 test questions with hidden answers.',
    why: '“Simple for humans, hard for AI”: humans got 92% while GPT-4 with plugins got ~15% at launch.',
    caveat: 'Validation answers are public (contamination risk) and many submissions are self-reported; top test scores are ~95%, so it’s saturating.',
    top: <>~94–95% on the test set (self-submitted agent systems, Nov 2026).</>,
    link: 'https://huggingface.co/spaces/gaia-benchmark/leaderboard',
  },
  {
    name: 'Humanity’s Last Exam (HLE)',
    emoji: '🎓',
    year: 'CAIS + Scale AI · Jan 2025',
    tags: ['expert knowledge'],
    task: '2,500 expert-written, closed-ended questions across 100+ subjects (multimodal). Not an agent benchmark by itself, but often run with search and code tools.',
    scoring: 'Accuracy, judged against the reference; also reports calibration error (is the model’s confidence honest?).',
    why: 'Designed as the “last” hard academic exam after MMLU-style tests saturated.',
    caveat: 'Some questions have disputed answers. Tools vs no-tools and the grader setup change scores by many points.',
    top: <>~61% (independent, no tools) to ~68% (vendor, with tools) for Claude Opus 5.5, late 2026 — vs under 10% at launch.</>,
    link: 'https://lastexam.ai/',
  },
  {
    name: 'METR time horizon',
    emoji: '⏱️',
    year: 'METR · Mar 2025 (TH2 2026)',
    tags: ['long-horizon', 'meta-metric'],
    task: 'A suite of software & research tasks, each labelled with how long it takes a skilled human (seconds to days).',
    scoring: 'Fit a curve of success vs task length; the “50% time horizon” is the human-task-length the agent completes half the time.',
    why: 'Turns many benchmarks into one intuitive trend: how long a task can AI do on its own? It has doubled every few months.',
    caveat: 'Enormous confidence intervals at the frontier; containerized tasks may overstate real-world ability (METR says so itself).',
    top: <>~40 h (GPT-6 Astra) and ~39 h (Claude Opus 5.5), 95% CI roughly 12 h → 1,000+ h — METR, Nov 2026.</>,
    link: 'https://metr.org/blog/2026-11-20-q4-2026-capability-update/',
  },
]
