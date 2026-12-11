import type { ComponentType } from 'react'

export type PartId = 'foundations' | 'blocks' | 'rag' | 'building' | 'frameworks' | 'quality' | 'production' | 'ship'

export type Part = {
  id: PartId
  n: number
  title: string
  emoji: string
  /** iso colour name used on the home page staircase */
  color: 'violet' | 'blue' | 'orange' | 'aqua' | 'yellow' | 'pink' | 'green' | 'red'
  blurb: string
}

export const PARTS: Part[] = [
  { id: 'foundations', n: 1, title: 'Foundations', emoji: '🌱', color: 'aqua', blurb: 'What LLMs are, what makes something an "agent", and the parts every agent has.' },
  { id: 'blocks', n: 2, title: 'Building Blocks', emoji: '🧱', color: 'blue', blurb: 'Prompts & context, tools (MCP), a first look at memory & RAG, reasoning — the Lego bricks of every agent.' },
  { id: 'rag', n: 3, title: 'RAG & Memory', emoji: '🔎', color: 'red', blurb: 'RAG from first principles: ingestion, vector search, retrieval & reranking, and long-term agent memory.' },
  { id: 'building', n: 4, title: 'Building Agents', emoji: '🛠️', color: 'violet', blurb: 'Design patterns, a full agent from scratch, multi-agent teams, and agents that use computers and talk.' },
  { id: 'frameworks', n: 5, title: 'Frameworks', emoji: '🧰', color: 'orange', blurb: 'LangGraph, OpenAI Agents SDK, Claude Agent SDK, CrewAI, ADK & friends — when to use what.' },
  { id: 'quality', n: 6, title: 'Quality', emoji: '🔬', color: 'pink', blurb: 'Offline & online evals, benchmarks, tracing and observability.' },
  { id: 'production', n: 7, title: 'Production', emoji: '🏭', color: 'yellow', blurb: 'Security & guardrails, cost/latency optimisation, fine-tuning & RL, and production architecture.' },
  { id: 'ship', n: 8, title: 'Ship It', emoji: '🚀', color: 'green', blurb: 'Docker, Hostinger VPS, AWS, CI/CD — and a capstone roadmap to mastery.' },
]

export type Level = 'Beginner' | 'Intermediate' | 'Advanced'

export type PostMeta = {
  slug: string
  n: number
  title: string
  subtitle: string
  emoji: string
  part: PartId
  minutes: number
  level: Level
  load: () => Promise<{ default: ComponentType }>
}

export const POSTS: PostMeta[] = [
  // ── Part 1 — Foundations
  { slug: 'llm-basics', n: 1, title: 'LLMs in plain English', subtitle: 'Tokens, context windows, temperature — the engine inside every agent.', emoji: '🧠', part: 'foundations', minutes: 40, level: 'Beginner', load: () => import('@/posts/llm-basics') },
  { slug: 'what-is-an-agent', n: 2, title: 'What is an AI agent?', subtitle: 'From chatbots to workflows to agents — the autonomy ladder.', emoji: '🤖', part: 'foundations', minutes: 23, level: 'Beginner', load: () => import('@/posts/what-is-an-agent') },
  { slug: 'anatomy-of-an-agent', n: 3, title: 'Anatomy of an agent', subtitle: 'Brain, tools, memory, planning, and the loop that ties them together.', emoji: '🫀', part: 'foundations', minutes: 26, level: 'Beginner', load: () => import('@/posts/anatomy-of-an-agent') },

  // ── Part 2 — Building blocks
  { slug: 'prompt-and-context-engineering', n: 4, title: 'Prompt & context engineering', subtitle: 'Writing instructions agents follow — and feeding them exactly the right context.', emoji: '✍️', part: 'blocks', minutes: 43, level: 'Beginner', load: () => import('@/posts/prompt-and-context-engineering') },
  { slug: 'tools-and-mcp', n: 5, title: 'Tools, function calling & MCP', subtitle: 'How an agent gets hands: tool schemas, lazy tool loading & tool search, MCP servers in production, and agent-to-agent protocols.', emoji: '🛠️', part: 'blocks', minutes: 58, level: 'Intermediate', load: () => import('@/posts/tools-and-mcp') },
  { slug: 'memory-and-rag', n: 6, title: 'Memory & RAG', subtitle: 'Embeddings, vector databases, retrieval, and short- vs long-term memory.', emoji: '🗄️', part: 'blocks', minutes: 36, level: 'Intermediate', load: () => import('@/posts/memory-and-rag') },
  { slug: 'reasoning-models', n: 7, title: 'Reasoning models & thinking', subtitle: 'How “thinking” models work, when to pay for them, and how to steer effort, budgets and interleaved thinking in an agent.', emoji: '💭', part: 'blocks', minutes: 40, level: 'Intermediate', load: () => import('@/posts/reasoning-models') },

  // ── Part 3 — RAG & Memory
  { slug: 'rag-fundamentals', n: 8, title: 'RAG from first principles', subtitle: 'What retrieval-augmented generation really is, when to use it, and the two pipelines behind every RAG system.', emoji: '📚', part: 'rag', minutes: 31, level: 'Intermediate', load: () => import('@/posts/rag-fundamentals') },
  { slug: 'ingestion-pipelines', n: 9, title: 'Ingestion: from raw docs to an index', subtitle: 'Connectors, parsing, cleaning, chunking, metadata, embedding, incremental sync and re-indexing.', emoji: '🏭', part: 'rag', minutes: 44, level: 'Intermediate', load: () => import('@/posts/ingestion-pipelines') },
  { slug: 'vector-search', n: 10, title: 'Vector search, deep dive', subtitle: 'Embeddings, similarity, HNSW/IVF/DiskANN, quantization, filtering, hybrid search and choosing a vector DB.', emoji: '🧭', part: 'rag', minutes: 36, level: 'Advanced', load: () => import('@/posts/vector-search') },
  { slug: 'retrieval-and-reranking', n: 11, title: 'Retrieval, reranking & context assembly', subtitle: 'Query rewriting, hybrid retrieval, rerankers, agentic retrieval, citations — and measuring it all.', emoji: '🎯', part: 'rag', minutes: 43, level: 'Advanced', load: () => import('@/posts/retrieval-and-reranking') },
  { slug: 'agent-memory', n: 12, title: 'Agent memory in depth', subtitle: 'Working, episodic, semantic & procedural memory: how agents write, recall, update and forget.', emoji: '🧠', part: 'rag', minutes: 45, level: 'Advanced', load: () => import('@/posts/agent-memory') },

  // ── Part 4 — Building agents
  { slug: 'agent-patterns', n: 13, title: 'Agent design patterns', subtitle: 'Prompt chaining, routing, ReAct, plan-and-execute, reflection & more.', emoji: '🧩', part: 'building', minutes: 42, level: 'Intermediate', load: () => import('@/posts/agent-patterns') },
  { slug: 'build-from-scratch', n: 14, title: 'Build an agent from scratch', subtitle: 'No frameworks: a real, tested tool-using agent in ~270 lines of Python — then served with FastAPI.', emoji: '🔨', part: 'building', minutes: 62, level: 'Intermediate', load: () => import('@/posts/build-from-scratch') },
  { slug: 'multi-agent-systems', n: 15, title: 'Multi-agent systems', subtitle: 'Orchestrators, handoffs, swarms — and when one agent is better than five.', emoji: '👥', part: 'building', minutes: 38, level: 'Advanced', load: () => import('@/posts/multi-agent-systems') },
  { slug: 'computer-use-agents', n: 16, title: 'Computer-use & browser agents', subtitle: 'Agents that see screens and click: computer-use APIs, browser automation, and how to keep them safe.', emoji: '🖥️', part: 'building', minutes: 46, level: 'Advanced', load: () => import('@/posts/computer-use-agents') },
  { slug: 'voice-agents', n: 17, title: 'Voice & realtime agents', subtitle: 'Speech-to-speech vs STT→LLM→TTS, latency budgets, turn-taking, interruptions and telephony.', emoji: '🎙️', part: 'building', minutes: 45, level: 'Advanced', load: () => import('@/posts/voice-agents') },

  // ── Part 5 — Frameworks
  { slug: 'frameworks-landscape', n: 18, title: 'The agent framework landscape', subtitle: 'LangGraph, OpenAI Agents SDK, Claude Agent SDK, CrewAI, Google ADK, Pydantic AI, Mastra…', emoji: '🗺️', part: 'frameworks', minutes: 42, level: 'Intermediate', load: () => import('@/posts/frameworks-landscape') },
  { slug: 'frameworks-hands-on', n: 19, title: 'One agent, seven frameworks', subtitle: 'The same research agent built in LangGraph, OpenAI Agents SDK, Claude Agent SDK, CrewAI, Pydantic AI, ADK (+ Mastra) — side by side.', emoji: '🧪', part: 'frameworks', minutes: 37, level: 'Intermediate', load: () => import('@/posts/frameworks-hands-on') },

  // ── Part 6 — Quality
  { slug: 'evaluation', n: 20, title: 'Evaluating agents: offline & online', subtitle: 'Datasets, graders, LLM-as-judge & G-Eval, RAG and safety evals, regression gates, evals in production — plus model evals and choosing a model.', emoji: '📏', part: 'quality', minutes: 100, level: 'Advanced', load: () => import('@/posts/evaluation') },
  { slug: 'benchmarks', n: 21, title: 'Benchmarks: models & agents', subtitle: 'Knowledge, reasoning, maths, coding, instruction following, long context, multimodal, safety and agentic benchmarks — how each is built and scored, how leaderboards work, and how to read the numbers without being fooled.', emoji: '🏆', part: 'quality', minutes: 240, level: 'Intermediate', load: () => import('@/posts/benchmarks') },
  { slug: 'observability', n: 22, title: 'Observability & tracing', subtitle: 'Seeing inside the black box: traces, spans, OpenTelemetry, cost & latency dashboards.', emoji: '🔭', part: 'quality', minutes: 33, level: 'Intermediate', load: () => import('@/posts/observability') },

  // ── Part 7 — Production
  { slug: 'security-and-guardrails', n: 23, title: 'Security & guardrails', subtitle: 'Threat modelling, prompt injection, PII masking, RAG & agent guardrails, red teaming, sandboxing, OWASP for agents.', emoji: '🛡️', part: 'production', minutes: 98, level: 'Advanced', load: () => import('@/posts/security-and-guardrails') },
  { slug: 'optimization', n: 24, title: 'Optimising cost, latency & quality', subtitle: 'Prompt caching, lazy tool loading, model routing, context editing, spend guardrails and latency SLOs.', emoji: '⚡', part: 'production', minutes: 50, level: 'Advanced', load: () => import('@/posts/optimization') },
  { slug: 'fine-tuning-and-rl', n: 25, title: 'Fine-tuning & RL for agents', subtitle: 'SFT, preference tuning, reinforcement fine-tuning and distillation — when training beats prompting, and how to do it.', emoji: '🎯', part: 'production', minutes: 63, level: 'Advanced', load: () => import('@/posts/fine-tuning-and-rl') },
  { slug: 'production-architecture', n: 26, title: 'Production architecture', subtitle: 'APIs, streaming, queues, durable execution, human-in-the-loop, and state.', emoji: '🏗️', part: 'production', minutes: 61, level: 'Advanced', load: () => import('@/posts/production-architecture') },

  // ── Part 8 — Ship it
  { slug: 'deploy-docker-hostinger', n: 27, title: 'Deploy: Docker & a Hostinger VPS', subtitle: 'Containerise your agent and run it on a VPS with nginx, HTTPS and auto-restarts.', emoji: '🐳', part: 'ship', minutes: 54, level: 'Intermediate', load: () => import('@/posts/deploy-docker-hostinger') },
  { slug: 'deploy-aws', n: 28, title: 'Deploy: AWS', subtitle: 'EC2, ECS Fargate, Lambda, Bedrock AgentCore — and CI/CD with GitHub Actions.', emoji: '☁️', part: 'ship', minutes: 41, level: 'Advanced', load: () => import('@/posts/deploy-aws') },
  { slug: 'capstone-roadmap', n: 29, title: 'Capstone: zero to production', subtitle: 'Every step, end to end, as one project — plus your roadmap to mastery.', emoji: '🏁', part: 'ship', minutes: 39, level: 'Advanced', load: () => import('@/posts/capstone-roadmap') },
  { slug: 'glossary', n: 30, title: 'Glossary', subtitle: 'Every term from these notes, explained in one or two sentences.', emoji: '📖', part: 'ship', minutes: 18, level: 'Beginner', load: () => import('@/posts/glossary') },
]

export const partOf = (id: PartId) => PARTS.find((p) => p.id === id)!
export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug)
