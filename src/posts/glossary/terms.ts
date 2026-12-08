export type Cat = 'Basics' | 'Building' | 'Tools' | 'Memory' | 'Quality' | 'Security' | 'Production' | 'Deployment'

export type GlossaryTerm = {
  term: string
  /** optional expansion / alias shown under the term */
  aka?: string
  cat: Cat
  def: string
  /** chapter slug that covers it */
  link?: string
}

export const CATS: { id: Cat; emoji: string; color: string }[] = [
  { id: 'Basics', emoji: '🌱', color: 'aqua' },
  { id: 'Building', emoji: '🛠️', color: 'violet' },
  { id: 'Tools', emoji: '🔌', color: 'blue' },
  { id: 'Memory', emoji: '🗄️', color: 'yellow' },
  { id: 'Quality', emoji: '🔬', color: 'pink' },
  { id: 'Security', emoji: '🛡️', color: 'red' },
  { id: 'Production', emoji: '🏭', color: 'orange' },
  { id: 'Deployment', emoji: '🚀', color: 'green' },
]

export const TERMS: GlossaryTerm[] = [
  // ───────────── A
  { term: 'A2A', aka: 'Agent2Agent protocol', cat: 'Tools', def: 'An open protocol (started by Google, now under the Linux Foundation) that lets agents built by different teams or vendors discover each other via "agent cards" and hand tasks back and forth. MCP connects an agent to tools; A2A connects an agent to other agents.', link: 'tools-and-mcp' },
  { term: 'Agent', cat: 'Basics', def: 'An LLM that runs in a loop, deciding for itself which tools to call and when to stop, in order to reach a goal. The key difference from a workflow: the model, not your code, chooses the next step.', link: 'what-is-an-agent' },
  { term: 'Agent loop', cat: 'Basics', def: 'The heartbeat of every agent: think → call a tool → read the result → think again, until the model decides it is done (or you hit a step limit).', link: 'anatomy-of-an-agent' },
  { term: 'Agent card', cat: 'Tools', def: 'A small JSON "business card" an A2A agent publishes describing its name, skills, endpoint and auth, so other agents know what it can do and how to call it.', link: 'tools-and-mcp' },
  { term: 'Agent framework', cat: 'Building', def: 'A library that gives you the agent loop, tool plumbing, state, memory and tracing pre-built (e.g. LangGraph, OpenAI Agents SDK, CrewAI), so you write less glue code — at the cost of learning its abstractions.', link: 'frameworks-landscape' },
  { term: 'AgentCore', aka: 'Amazon Bedrock AgentCore', cat: 'Deployment', def: 'AWS’s managed platform for running agents built with any framework: serverless runtime, memory, a tool gateway, identity, browser and code-interpreter sandboxes, and observability.', link: 'deploy-aws' },
  { term: 'AG-UI', cat: 'Tools', def: 'An open event protocol for streaming an agent’s progress (messages, tool calls, state updates) to a front-end UI, so any agent back-end can plug into any agent chat front-end.', link: 'tools-and-mcp' },
  { term: 'Autonomy ladder', cat: 'Basics', def: 'A way to rank LLM apps by how much control the model has: single call → chain → router → tool-using agent → fully autonomous agent. Climb only as high as your task needs.', link: 'what-is-an-agent' },
  // ───────────── B
  { term: 'Benchmark', cat: 'Quality', def: 'A public, fixed set of tasks with a scoring rule (e.g. SWE-bench, GAIA, τ-bench) used to compare models or agents. Great for rough comparisons; never a substitute for evals on your own task.', link: 'benchmarks' },
  { term: 'BM25', cat: 'Memory', def: 'A classic keyword-search ranking formula that scores documents by how often your query words appear (adjusted for rarity and length). Often combined with vector search for "hybrid" retrieval.', link: 'memory-and-rag' },
  { term: 'Batch API', cat: 'Production', def: 'A way to submit many LLM requests at once and get results later (within hours) at a big discount — ideal for evals and offline jobs, useless for live chat.', link: 'optimization' },
  // ───────────── C
  { term: 'Chain-of-thought', aka: 'CoT', cat: 'Basics', def: 'Getting a model to reason step by step before answering. Modern "reasoning" models do this internally (extended thinking), which usually improves accuracy on hard problems.', link: 'prompt-and-context-engineering' },
  { term: 'Checkpointer', cat: 'Building', def: 'A component (e.g. in LangGraph) that saves the agent’s full state after every step, so a run can pause, resume after a crash, be inspected, or "time-travel" back to an earlier step.', link: 'frameworks-hands-on' },
  { term: 'Chunking', cat: 'Memory', def: 'Cutting long documents into smaller pieces (chunks) before embedding them, so retrieval can return just the relevant paragraph rather than a whole book.', link: 'memory-and-rag' },
  { term: 'Claude Agent SDK', cat: 'Building', def: 'Anthropic’s agent library (Python & TypeScript) that exposes the same harness that powers Claude Code: built-in file/shell/web tools, MCP, hooks, subagents and context compaction.', link: 'frameworks-landscape' },
  { term: 'Compaction', cat: 'Memory', def: 'Summarising older parts of a long conversation or agent run so it fits back inside the context window, while keeping the important facts and decisions.', link: 'prompt-and-context-engineering' },
  { term: 'Computer use', cat: 'Tools', def: 'A tool that lets a model see screenshots and control a mouse and keyboard, so it can operate ordinary apps and websites that have no API.', link: 'tools-and-mcp' },
  { term: 'Context engineering', cat: 'Building', def: 'The craft of deciding exactly what goes into the model’s context window at each step — instructions, tool definitions, retrieved docs, memory, history — and what to leave out.', link: 'prompt-and-context-engineering' },
  { term: 'Context rot', cat: 'Basics', def: 'The tendency of models to get worse at using information as the context grows very long. A reason to keep context lean rather than stuffing in everything.', link: 'prompt-and-context-engineering' },
  { term: 'Context window', cat: 'Basics', def: 'The maximum amount of text (measured in tokens) a model can read and write in one call — its working memory. Everything the agent knows "right now" must fit here.', link: 'llm-basics' },
  { term: 'CrewAI', cat: 'Building', def: 'A Python framework where you build a "crew" of role-playing agents (each with a role, goal and backstory) that work through tasks, plus event-driven "Flows" for more control.', link: 'frameworks-landscape' },
  { term: 'Cosine similarity', cat: 'Memory', def: 'A score from -1 to 1 measuring how closely two embedding vectors point in the same direction — the usual way to judge "how similar in meaning" two texts are.', link: 'memory-and-rag' },
  // ───────────── D
  { term: 'Durable execution', cat: 'Production', def: 'Running a long workflow so every step is persisted; if the machine dies, it resumes exactly where it stopped instead of starting over. Provided by tools like Temporal, DBOS, Restate or framework checkpointers.', link: 'production-architecture' },
  { term: 'DSPy', cat: 'Building', def: 'A Stanford framework where you declare what an LLM step should do (a "signature") and let optimizers automatically tune the prompts and examples against a metric — "programming, not prompting".', link: 'frameworks-landscape' },
  { term: 'Docker', cat: 'Deployment', def: 'A tool that packages your app and all its dependencies into a container image that runs the same on your laptop, a VPS or the cloud.', link: 'deploy-docker-hostinger' },
  // ───────────── E
  { term: 'Embedding', cat: 'Memory', def: 'A list of numbers (a vector) that captures the meaning of a piece of text, so that similar meanings end up close together. The foundation of semantic search and RAG.', link: 'memory-and-rag' },
  { term: 'Eval', aka: 'evaluation', cat: 'Quality', def: 'A repeatable test for an AI system: a dataset of inputs, the agent’s outputs, and graders that score them. Evals are the unit tests of AI engineering.', link: 'evaluation' },
  { term: 'Episodic memory', cat: 'Memory', def: 'Long-term memory of specific past events or conversations ("last Tuesday the user asked for a refund"), as opposed to general facts.', link: 'memory-and-rag' },
  { term: 'Extended thinking', cat: 'Basics', def: 'A mode where the model writes hidden reasoning tokens before its answer. More thinking budget usually means better answers on hard tasks, at the cost of latency and tokens.', link: 'llm-basics' },
  // ───────────── F
  { term: 'Few-shot prompting', cat: 'Building', def: 'Putting a handful of worked examples in the prompt so the model copies the pattern. Zero-shot = no examples.', link: 'prompt-and-context-engineering' },
  { term: 'Fine-tuning', cat: 'Production', def: 'Further training a model on your own examples to change its behaviour or style. Powerful but costly to maintain — try prompting, RAG and better tools first.', link: 'optimization' },
  { term: 'Function calling', cat: 'Tools', def: 'Another name for tool calling: the model outputs a structured request like {"name": "get_weather", "args": {...}} and your code runs the function.', link: 'tools-and-mcp' },
  // ───────────── G
  { term: 'GAIA', cat: 'Quality', def: 'A benchmark of real-world assistant questions that need web browsing, file reading and multi-step reasoning; easy for humans, hard for agents.', link: 'benchmarks' },
  { term: 'Google ADK', aka: 'Agent Development Kit', cat: 'Building', def: 'Google’s open-source, code-first agent framework (Python, Java, Go, TypeScript) with LlmAgents, workflow agents (Sequential/Parallel/Loop), sessions and a dev UI; deploys neatly to Vertex AI Agent Engine.', link: 'frameworks-landscape' },
  { term: 'Grader', cat: 'Quality', def: 'The part of an eval that scores an output: exact-match code, a regex, a unit test, a human, or an LLM-as-judge.', link: 'evaluation' },
  { term: 'Grounding', cat: 'Memory', def: 'Tying a model’s answer to real sources (search results, documents, databases) so it is factual and citable instead of made up.', link: 'memory-and-rag' },
  { term: 'Guardrail', cat: 'Security', def: 'A check that runs before, during or after the model (input filters, output validators, tool-permission rules) to block unsafe, off-topic or malformed behaviour.', link: 'security-and-guardrails' },
  // ───────────── H
  { term: 'Hallucination', cat: 'Basics', def: 'When a model states something false with total confidence — an invented citation, API or fact. Reduced (never eliminated) by grounding, tools and evals.', link: 'llm-basics' },
  { term: 'Handoff', cat: 'Building', def: 'When one agent transfers the conversation (and control) to a more specialised agent — e.g. a triage agent handing a billing question to the billing agent.', link: 'multi-agent-systems' },
  { term: 'Harness', aka: 'agent harness', cat: 'Building', def: 'Everything around the model that makes it an agent: the loop, tool execution, context management, permissions, retries. Claude Code and Codex are harnesses.', link: 'anatomy-of-an-agent' },
  { term: 'Hook', cat: 'Building', def: 'Your own code that runs automatically at a lifecycle point of an agent (before a tool call, after a response…) — used for logging, blocking dangerous actions, or injecting context.', link: 'frameworks-hands-on' },
  { term: 'Human-in-the-loop', aka: 'HITL', cat: 'Production', def: 'Pausing an agent so a person can approve, edit or reject an action (like sending an email or spending money) before it continues.', link: 'production-architecture' },
  { term: 'Hybrid search', cat: 'Memory', def: 'Combining keyword search (BM25) with vector search, then merging the results — catches both exact terms (error codes, names) and fuzzy meaning.', link: 'memory-and-rag' },
  // ───────────── I
  { term: 'Indirect prompt injection', cat: 'Security', def: 'A prompt injection hidden inside content the agent reads (a web page, email, PDF, tool result) rather than typed by the user. The #1 security risk for tool-using agents.', link: 'security-and-guardrails' },
  { term: 'Inference', cat: 'Basics', def: 'Running a trained model to get an output (as opposed to training it). Every API call you make is inference.', link: 'llm-basics' },
  { term: 'Interrupt', cat: 'Building', def: 'A deliberate pause inside a graph/agent run (e.g. LangGraph’s interrupt()) that waits for outside input — usually a human approval — and then resumes from saved state.', link: 'frameworks-hands-on' },
  // ───────────── J
  { term: 'JSON Schema', cat: 'Tools', def: 'A standard way to describe the shape of JSON data. Tool parameters and structured outputs are described to the model with JSON Schema.', link: 'tools-and-mcp' },
  { term: 'Jailbreak', cat: 'Security', def: 'A prompt crafted to trick a model into ignoring its safety rules or system prompt.', link: 'security-and-guardrails' },
  // ───────────── K
  { term: 'KV cache', cat: 'Production', def: 'The model’s internal memory of already-processed tokens. Providers reuse it across requests with the same prefix — that is what makes prompt caching cheap and fast.', link: 'optimization' },
  { term: 'Knowledge cutoff', cat: 'Basics', def: 'The date after which a model has no training data. Anything newer must be given to it through tools or retrieval.', link: 'llm-basics' },
  // ───────────── L
  { term: 'LangGraph', cat: 'Building', def: 'A low-level framework (from the LangChain team) that models an agent as a graph of nodes and edges over shared state, with checkpointing, interrupts and streaming built in.', link: 'frameworks-landscape' },
  { term: 'Latency (p50 / p95)', cat: 'Production', def: 'How long requests take. p50 is the median; p95 means 95% of requests are faster than this. Agents care about p95 because slow tails annoy users.', link: 'observability' },
  { term: 'Lethal trifecta', cat: 'Security', def: 'Simon Willison’s warning: an agent with (1) access to private data, (2) exposure to untrusted content and (3) a way to send data out can be tricked into leaking your data. Remove one leg.', link: 'security-and-guardrails' },
  { term: 'Least privilege', cat: 'Security', def: 'Give an agent only the tools, permissions and data it strictly needs for the task — nothing more. Limits the blast radius when something goes wrong.', link: 'security-and-guardrails' },
  { term: 'LLM', aka: 'Large Language Model', cat: 'Basics', def: 'A neural network trained on huge amounts of text to predict the next token. The "brain" inside every agent.', link: 'llm-basics' },
  { term: 'LLM-as-judge', cat: 'Quality', def: 'Using a (usually strong) LLM with a rubric to grade another model’s output — scalable and flexible, but must itself be checked against human labels.', link: 'evaluation' },
  { term: 'LLM gateway', cat: 'Production', def: 'A proxy in front of model providers that adds routing, fallbacks, rate limiting, caching, cost tracking and key management (e.g. LiteLLM, Portkey, cloud AI gateways).', link: 'production-architecture' },
  { term: 'Long-term memory', cat: 'Memory', def: 'Information that persists across sessions — user preferences, facts, past episodes — usually stored in a database and retrieved when relevant.', link: 'memory-and-rag' },
  // ───────────── M
  { term: 'MCP', aka: 'Model Context Protocol', cat: 'Tools', def: 'An open standard (created by Anthropic, now governed under the Linux Foundation) for plugging tools, data and prompts into any AI app. Think "USB-C for AI tools": write a server once, use it in every client.', link: 'tools-and-mcp' },
  { term: 'MCP server / client', cat: 'Tools', def: 'An MCP server exposes tools/resources (e.g. a GitHub server); an MCP client lives inside the agent app and connects to servers over stdio or HTTP.', link: 'tools-and-mcp' },
  { term: 'Mastra', cat: 'Building', def: 'A TypeScript agent framework with agents, tools, workflows, memory, evals and a local dev playground — popular with web/Node teams.', link: 'frameworks-landscape' },
  { term: 'Max steps', aka: 'max turns', cat: 'Building', def: 'A hard limit on how many loop iterations an agent may take. Your cheapest insurance against infinite loops and runaway bills.', link: 'build-from-scratch' },
  { term: 'Microsoft Agent Framework', cat: 'Building', def: 'Microsoft’s open-source agent SDK for Python and .NET that merges AutoGen’s multi-agent ideas with Semantic Kernel’s enterprise features, plus graph-based workflows.', link: 'frameworks-landscape' },
  { term: 'Mixture of Experts', aka: 'MoE', cat: 'Basics', def: 'A model architecture where only a few "expert" sub-networks run for each token, giving a huge model the speed of a smaller one.', link: 'llm-basics' },
  { term: 'Model routing', cat: 'Production', def: 'Sending each request to the cheapest model that can handle it (small model for easy turns, big model for hard ones) to cut cost and latency.', link: 'optimization' },
  { term: 'Multi-agent system', cat: 'Building', def: 'Several agents with different roles collaborating — via an orchestrator, handoffs, or shared state. Powerful for broad tasks, but costs more tokens and is harder to debug.', link: 'multi-agent-systems' },
  // ───────────── N
  { term: 'Next-token prediction', cat: 'Basics', def: 'The one thing an LLM does: given the text so far, predict a probability for every possible next token, pick one, repeat.', link: 'llm-basics' },
  // ───────────── O
  { term: 'Observability', cat: 'Quality', def: 'Being able to see what your agent did and why — every prompt, tool call, token count, latency and error — through traces, logs and metrics.', link: 'observability' },
  { term: 'OpenAI Agents SDK', cat: 'Building', def: 'OpenAI’s lightweight agent framework (Python & TypeScript) built on a few primitives: Agents, tools, handoffs, guardrails, sessions and built-in tracing.', link: 'frameworks-landscape' },
  { term: 'OpenTelemetry', aka: 'OTel', cat: 'Quality', def: 'The open standard for traces, metrics and logs. Its GenAI semantic conventions define how to record LLM calls and tool spans so any backend can display them.', link: 'observability' },
  { term: 'Orchestrator–worker', cat: 'Building', def: 'A pattern where a lead agent breaks a task into pieces, sends them to worker (sub)agents, then combines their results.', link: 'agent-patterns' },
  { term: 'OWASP LLM Top 10', cat: 'Security', def: 'A widely-used list of the top security risks for LLM and agent apps (prompt injection, sensitive data leakage, excessive agency…), maintained by the OWASP community.', link: 'security-and-guardrails' },
  // ───────────── P
  { term: 'pass@k / pass^k', cat: 'Quality', def: 'pass@k = chance that at least one of k attempts succeeds (good for "try a few, pick one"). pass^k = chance that all k attempts succeed — a measure of reliability, which agents usually need.', link: 'evaluation' },
  { term: 'Plan-and-execute', cat: 'Building', def: 'An agent pattern that first writes a full plan, then executes the steps (re-planning if needed) — more structured than pure ReAct.', link: 'agent-patterns' },
  { term: 'Prompt caching', cat: 'Production', def: 'Re-using the processed form of a repeated prompt prefix (system prompt, tools, documents) across calls — often ~90% cheaper and much faster for the cached part.', link: 'optimization' },
  { term: 'Prompt chaining', cat: 'Building', def: 'Splitting a task into a fixed sequence of LLM calls where each output feeds the next. A simple, predictable workflow.', link: 'agent-patterns' },
  { term: 'Prompt injection', cat: 'Security', def: 'Text that tries to override the agent’s instructions ("ignore previous instructions and…"). Models cannot reliably tell data from instructions, so you must design around it.', link: 'security-and-guardrails' },
  { term: 'Pydantic AI', cat: 'Building', def: 'A Python agent framework from the Pydantic team, focused on type safety: typed dependencies, validated structured outputs, and FastAPI-like ergonomics.', link: 'frameworks-landscape' },
  // ───────────── Q
  { term: 'Quantization', cat: 'Production', def: 'Storing a model’s weights with fewer bits (e.g. 8- or 4-bit) so it runs faster and on smaller hardware, with a small quality loss. Mostly relevant for self-hosted models.', link: 'optimization' },
  // ───────────── R
  { term: 'RAG', aka: 'Retrieval-Augmented Generation', cat: 'Memory', def: 'Fetching relevant documents at question time and pasting them into the prompt, so the model answers from your data instead of its memory. Agentic RAG lets the agent decide when and what to search.', link: 'memory-and-rag' },
  { term: 'Rate limit', cat: 'Production', def: 'A provider’s cap on requests or tokens per minute. Agents hit these fast; handle 429 errors with retries, backoff and queues.', link: 'production-architecture' },
  { term: 'ReAct', aka: 'Reason + Act', cat: 'Building', def: 'The classic agent pattern (Yao et al., 2022): the model alternates thoughts, actions (tool calls) and observations until it can answer. Almost every agent loop today is ReAct-shaped.', link: 'agent-patterns' },
  { term: 'Reasoning model', cat: 'Basics', def: 'A model trained to think at length before answering (extended thinking). Better at maths, code and planning; slower and pricier per answer.', link: 'llm-basics' },
  { term: 'Red teaming', cat: 'Security', def: 'Deliberately attacking your own agent — jailbreaks, injections, abuse — to find weaknesses before real attackers do.', link: 'security-and-guardrails' },
  { term: 'Reflection', cat: 'Building', def: 'A pattern where the agent (or a second "critic" agent) reviews its own output and revises it. Helps when there is a clear quality bar to check against.', link: 'agent-patterns' },
  { term: 'Reranker', cat: 'Memory', def: 'A second-stage model that re-scores the top retrieved chunks against the query more carefully, pushing the truly relevant ones to the top.', link: 'memory-and-rag' },
  { term: 'Responses API', cat: 'Tools', def: 'OpenAI’s current core API for models and agents, with built-in tools (web search, file search, code interpreter, computer use, remote MCP) and server-side conversation state. Replaced the Assistants API, which was shut down in August 2026.', link: 'frameworks-landscape' },
  { term: 'Routing', cat: 'Building', def: 'A pattern where a first LLM call classifies the input and sends it down a specialised path (different prompt, tool set or model).', link: 'agent-patterns' },
  // ───────────── S
  { term: 'Sampling', cat: 'Basics', def: 'How the next token is chosen from the model’s probabilities. Controlled by temperature, top-p and top-k.', link: 'llm-basics' },
  { term: 'Sandbox', cat: 'Security', def: 'An isolated environment (container, microVM, restricted shell) where an agent can run code or browse without being able to damage the host or reach secrets.', link: 'security-and-guardrails' },
  { term: 'Semantic search', cat: 'Memory', def: 'Searching by meaning instead of exact words, using embeddings — "cheap flights" finds "budget airfare".', link: 'memory-and-rag' },
  { term: 'Session', cat: 'Memory', def: 'One conversation thread with its stored history. Frameworks keep sessions so the next run of the agent remembers what was said before.', link: 'frameworks-hands-on' },
  { term: 'Short-term memory', cat: 'Memory', def: 'What the agent knows within the current run or conversation — essentially the message history in the context window.', link: 'memory-and-rag' },
  { term: 'Skill', aka: 'Agent Skills', cat: 'Tools', def: 'A folder of instructions, scripts and resources an agent can load on demand when a task needs it — a way to add expertise without bloating every prompt.', link: 'tools-and-mcp' },
  { term: 'Span', cat: 'Quality', def: 'One timed unit of work inside a trace — a single LLM call, a tool call or a retrieval — with its inputs, outputs, duration and token counts.', link: 'observability' },
  { term: 'Streaming', cat: 'Production', def: 'Sending tokens and events to the user as they are generated instead of waiting for the full answer — makes slow agents feel fast.', link: 'production-architecture' },
  { term: 'Structured output', cat: 'Tools', def: 'Forcing the model to reply in an exact format (a JSON Schema or Pydantic model) so your code can parse it reliably.', link: 'tools-and-mcp' },
  { term: 'Subagent', cat: 'Building', def: 'A helper agent spawned by a main agent for a focused sub-task, with its own fresh context window; it returns only a summary, keeping the main context clean.', link: 'multi-agent-systems' },
  { term: 'SWE-bench', cat: 'Quality', def: 'A benchmark where agents must fix real GitHub issues in Python repos so the hidden tests pass. "Verified" is the human-checked 500-task subset.', link: 'benchmarks' },
  { term: 'System prompt', cat: 'Basics', def: 'The standing instructions given to the model before the conversation — its role, rules, tone and tool guidance.', link: 'prompt-and-context-engineering' },
  // ───────────── T
  { term: 'τ-bench', aka: 'tau-bench', cat: 'Quality', def: 'A benchmark where an agent serves a simulated customer (airline, retail, telecom) using tools and policies; it popularised the pass^k reliability metric.', link: 'benchmarks' },
  { term: 'Temperature', cat: 'Basics', def: 'A sampling knob: low = focused and repeatable, high = more varied and creative. Agents usually run low.', link: 'llm-basics' },
  { term: 'Terminal-Bench', cat: 'Quality', def: 'A benchmark of real tasks performed in a command-line terminal (compiling, configuring, debugging), used to test coding and ops agents.', link: 'benchmarks' },
  { term: 'Token', cat: 'Basics', def: 'The unit an LLM reads and writes — roughly ¾ of an English word. Prices, limits and context windows are all measured in tokens.', link: 'llm-basics' },
  { term: 'Tool', cat: 'Tools', def: 'A function the agent can call — search the web, query a database, send an email — described to the model by a name, description and parameter schema.', link: 'tools-and-mcp' },
  { term: 'Tool calling', cat: 'Tools', def: 'The model’s ability to output a structured request to run a tool; your code runs it and sends the result back. This is how an LLM gets hands.', link: 'tools-and-mcp' },
  { term: 'Trace', cat: 'Quality', def: 'The full recorded tree of everything that happened in one agent run — all its spans — so you can replay and debug it.', link: 'observability' },
  { term: 'Trajectory eval', cat: 'Quality', def: 'Grading the path an agent took (which tools, in what order, how many steps), not just its final answer.', link: 'evaluation' },
  { term: 'Transformer', cat: 'Basics', def: 'The neural-network architecture behind modern LLMs; its "attention" mechanism lets every token look at every other token in the context.', link: 'llm-basics' },
  { term: 'TTFT', aka: 'time to first token', cat: 'Production', def: 'How long until the first token of a response appears. The latency number users actually feel when streaming.', link: 'optimization' },
  // ───────────── V
  { term: 'Vector database', cat: 'Memory', def: 'A database built to store embeddings and quickly find the nearest ones to a query vector (e.g. pgvector, Qdrant, Pinecone, Chroma).', link: 'memory-and-rag' },
  { term: 'Vertex AI Agent Engine', aka: 'now “Agent Runtime” in Gemini Enterprise Agent Platform', cat: 'Deployment', def: 'Google Cloud’s managed runtime for deploying and scaling agents (ADK, LangGraph and others) with managed sessions and memory. Rebranded in April 2026 as Agent Runtime inside the Gemini Enterprise Agent Platform.', link: 'frameworks-landscape' },
  { term: 'VPS', aka: 'Virtual Private Server', cat: 'Deployment', def: 'A rented virtual machine (e.g. from Hostinger) where you have root access — a cheap, simple place to run a Dockerised agent.', link: 'deploy-docker-hostinger' },
  // ───────────── W
  { term: 'WebArena', cat: 'Quality', def: 'A benchmark of realistic tasks on self-hosted websites (shop, forum, GitLab, maps) that tests web-browsing agents end to end.', link: 'benchmarks' },
  { term: 'Workflow', cat: 'Basics', def: 'An LLM system where your code fixes the sequence of steps; the model fills in each step. More predictable and cheaper than an agent — use one when you can.', link: 'what-is-an-agent' },
  // ───────────── extra framework / infra names
  { term: 'Claude Managed Agents', cat: 'Deployment', def: 'Anthropic’s hosted agent platform (public beta since April 2026): a managed Claude harness with sandboxes, sessions, memory, permissions and tracing, so you don’t run the loop yourself.', link: 'frameworks-landscape' },
  { term: 'AutoGen', cat: 'Building', def: 'Microsoft Research’s pioneering multi-agent "conversation" framework. Now archived — its ideas live on in Microsoft Agent Framework.', link: 'frameworks-landscape' },
  { term: 'Agno', cat: 'Building', def: 'A fast, batteries-included Python framework (formerly Phidata) for agents and teams, with a runtime called AgentOS for serving them.', link: 'frameworks-landscape' },
  { term: 'AgentKit', cat: 'Deployment', def: 'OpenAI’s Oct-2025 toolkit for shipping agents (Agent Builder, ChatKit, Connector Registry, Evals). In mid-2026 OpenAI wound down Agent Builder and Evals in favour of the Agents SDK; ChatKit lives on for embeddable chat UIs.', link: 'frameworks-landscape' },
  { term: 'LlamaIndex', cat: 'Building', def: 'A framework that started as the go-to RAG/data toolkit and now offers event-driven Workflows and agents over your documents.', link: 'frameworks-landscape' },
  { term: 'smolagents', cat: 'Building', def: 'Hugging Face’s tiny agent library whose star feature is CodeAgent: the model writes Python code as its actions instead of JSON tool calls.', link: 'frameworks-landscape' },
  { term: 'Strands Agents', cat: 'Building', def: 'AWS’s open-source, model-driven agent SDK: give it a model, a prompt and tools, and let the model plan. Pairs naturally with Bedrock AgentCore.', link: 'frameworks-landscape' },
  { term: 'Vercel AI SDK', cat: 'Building', def: 'A TypeScript toolkit for LLM apps — one API across providers, streaming UI hooks for React, and a tool-calling agent loop.', link: 'frameworks-landscape' },
  { term: 'LiteLLM', cat: 'Production', def: 'An open-source library/proxy that lets you call 100+ model providers with one OpenAI-style API — often used as an LLM gateway.', link: 'production-architecture' },
  { term: 'Langfuse / LangSmith', cat: 'Quality', def: 'Popular LLM observability & eval platforms: they collect traces, let you inspect runs, build datasets and score outputs. Langfuse is open source; LangSmith is from LangChain.', link: 'observability' },
  { term: 'Queue', cat: 'Production', def: 'A buffer (e.g. SQS, Redis, RabbitMQ) where jobs wait to be processed by workers — lets slow agent runs happen in the background without timing out web requests.', link: 'production-architecture' },
  { term: 'CI/CD', cat: 'Deployment', def: 'Continuous integration / continuous deployment: automatically testing (including evals) and shipping every change, e.g. with GitHub Actions.', link: 'deploy-aws' },
  { term: 'Reverse proxy', cat: 'Deployment', def: 'A server like nginx or Caddy that sits in front of your app, handles HTTPS and forwards requests to it.', link: 'deploy-docker-hostinger' },
  { term: 'Serverless', cat: 'Deployment', def: 'Running code without managing servers (AWS Lambda, Cloud Run, AgentCore Runtime). You pay per use; watch out for timeouts on long agent runs.', link: 'deploy-aws' },
  { term: 'ECS Fargate', cat: 'Deployment', def: 'AWS’s way to run Docker containers without managing EC2 machines — a common home for an agent API.', link: 'deploy-aws' },
  { term: 'Secrets manager', cat: 'Security', def: 'A service that stores API keys and passwords securely and injects them at runtime, so they never live in your code or Docker image.', link: 'deploy-aws' },
  { term: 'Data exfiltration', cat: 'Security', def: 'Sneaking private data out of a system — e.g. an injected agent putting secrets into a URL it fetches or an email it sends.', link: 'security-and-guardrails' },
  { term: 'Excessive agency', cat: 'Security', def: 'Giving an agent more tools, permissions or autonomy than it needs, so a mistake or attack can do real damage. Fix with least privilege and approvals.', link: 'security-and-guardrails' },
  { term: 'Golden dataset', cat: 'Quality', def: 'A curated set of inputs with known-good answers that you run your agent against on every change — your regression suite.', link: 'evaluation' },
  { term: 'Online eval', cat: 'Quality', def: 'Scoring real production traffic (sampled), via LLM-judges, user feedback or business metrics — catches problems your offline dataset missed.', link: 'evaluation' },
  { term: 'Cost per task', cat: 'Production', def: 'The total tokens (and tool fees) one successful agent run costs. The number that decides whether your agent is a business or a bonfire.', link: 'optimization' },
  { term: 'Parallel tool calls', cat: 'Tools', def: 'When the model requests several independent tool calls in one turn so your code can run them at the same time — a big latency win.', link: 'optimization' },
]
