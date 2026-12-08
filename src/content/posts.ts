import type { ComponentType } from 'react'

export type PartId = 'foundations' | 'blocks' | 'building' | 'frameworks' | 'quality' | 'production' | 'ship'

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
  { id: 'blocks', n: 2, title: 'Building Blocks', emoji: '🧱', color: 'blue', blurb: 'Prompts & context, tools (MCP), memory & RAG, reasoning — the Lego bricks of every agent.' },
  { id: 'building', n: 3, title: 'Building Agents', emoji: '🛠️', color: 'violet', blurb: 'Design patterns, a full agent from scratch, multi-agent teams, and agents that use computers and talk.' },
  { id: 'frameworks', n: 4, title: 'Frameworks', emoji: '🧰', color: 'orange', blurb: 'LangGraph, OpenAI Agents SDK, Claude Agent SDK, CrewAI, ADK & friends — when to use what.' },
  { id: 'quality', n: 5, title: 'Quality', emoji: '🔬', color: 'pink', blurb: 'Offline & online evals, benchmarks, tracing and observability.' },
  { id: 'production', n: 6, title: 'Production', emoji: '🏭', color: 'yellow', blurb: 'Security & guardrails, cost/latency optimisation, fine-tuning & RL, and production architecture.' },
  { id: 'ship', n: 7, title: 'Ship It', emoji: '🚀', color: 'green', blurb: 'Docker, Hostinger VPS, AWS, CI/CD — and a capstone roadmap to mastery.' },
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
  { slug: 'llm-basics', n: 1, title: 'LLMs in plain English', subtitle: 'Tokens, context windows, temperature — the engine inside every agent.', emoji: '🧠', part: 'foundations', minutes: 25, level: 'Beginner', load: () => import('@/posts/llm-basics') },
  { slug: 'what-is-an-agent', n: 2, title: 'What is an AI agent?', subtitle: 'From chatbots to workflows to agents — the autonomy ladder.', emoji: '🤖', part: 'foundations', minutes: 14, level: 'Beginner', load: () => import('@/posts/what-is-an-agent') },
  { slug: 'anatomy-of-an-agent', n: 3, title: 'Anatomy of an agent', subtitle: 'Brain, tools, memory, planning, and the loop that ties them together.', emoji: '🫀', part: 'foundations', minutes: 15, level: 'Beginner', load: () => import('@/posts/anatomy-of-an-agent') },

  // ── Part 2 — Building blocks
  { slug: 'prompt-and-context-engineering', n: 4, title: 'Prompt & context engineering', subtitle: 'Writing instructions agents follow — and feeding them exactly the right context.', emoji: '✍️', part: 'blocks', minutes: 27, level: 'Beginner', load: () => import('@/posts/prompt-and-context-engineering') },
  { slug: 'tools-and-mcp', n: 5, title: 'Tools, function calling & MCP', subtitle: 'How an agent gets hands: tool schemas, MCP servers, and agent-to-agent protocols.', emoji: '🛠️', part: 'blocks', minutes: 30, level: 'Intermediate', load: () => import('@/posts/tools-and-mcp') },
  { slug: 'memory-and-rag', n: 6, title: 'Memory & RAG', subtitle: 'Embeddings, vector databases, retrieval, and short- vs long-term memory.', emoji: '🗄️', part: 'blocks', minutes: 30, level: 'Intermediate', load: () => import('@/posts/memory-and-rag') },
  { slug: 'reasoning-models', n: 7, title: 'Reasoning models & thinking', subtitle: 'How “thinking” models work, when to pay for them, and how to steer effort, budgets and interleaved thinking in an agent.', emoji: '💭', part: 'blocks', minutes: 27, level: 'Intermediate', load: () => import('@/posts/reasoning-models') },

  // ── Part 3 — Building agents
  { slug: 'agent-patterns', n: 8, title: 'Agent design patterns', subtitle: 'Prompt chaining, routing, ReAct, plan-and-execute, reflection & more.', emoji: '🧩', part: 'building', minutes: 27, level: 'Intermediate', load: () => import('@/posts/agent-patterns') },
  { slug: 'build-from-scratch', n: 9, title: 'Build an agent from scratch', subtitle: 'No frameworks: a real, tested tool-using agent in ~270 lines of Python — then served with FastAPI.', emoji: '🔨', part: 'building', minutes: 42, level: 'Intermediate', load: () => import('@/posts/build-from-scratch') },
  { slug: 'multi-agent-systems', n: 10, title: 'Multi-agent systems', subtitle: 'Orchestrators, handoffs, swarms — and when one agent is better than five.', emoji: '👥', part: 'building', minutes: 22, level: 'Advanced', load: () => import('@/posts/multi-agent-systems') },
  { slug: 'computer-use-agents', n: 11, title: 'Computer-use & browser agents', subtitle: 'Agents that see screens and click: computer-use APIs, browser automation, and how to keep them safe.', emoji: '🖥️', part: 'building', minutes: 29, level: 'Advanced', load: () => import('@/posts/computer-use-agents') },
  { slug: 'voice-agents', n: 12, title: 'Voice & realtime agents', subtitle: 'Speech-to-speech vs STT→LLM→TTS, latency budgets, turn-taking, interruptions and telephony.', emoji: '🎙️', part: 'building', minutes: 29, level: 'Advanced', load: () => import('@/posts/voice-agents') },

  // ── Part 4 — Frameworks
  { slug: 'frameworks-landscape', n: 13, title: 'The agent framework landscape', subtitle: 'LangGraph, OpenAI Agents SDK, Claude Agent SDK, CrewAI, Google ADK, Pydantic AI, Mastra…', emoji: '🗺️', part: 'frameworks', minutes: 24, level: 'Intermediate', load: () => import('@/posts/frameworks-landscape') },
  { slug: 'frameworks-hands-on', n: 14, title: 'One agent, seven frameworks', subtitle: 'The same research agent built in LangGraph, OpenAI Agents SDK, Claude Agent SDK, CrewAI, Pydantic AI, ADK (+ Mastra) — side by side.', emoji: '🧪', part: 'frameworks', minutes: 30, level: 'Intermediate', load: () => import('@/posts/frameworks-hands-on') },

  // ── Part 5 — Quality
  { slug: 'evaluation', n: 15, title: 'Evaluating agents: offline & online', subtitle: 'Datasets, graders, LLM-as-judge, trajectory evals, and evals in production.', emoji: '📏', part: 'quality', minutes: 32, level: 'Advanced', load: () => import('@/posts/evaluation') },
  { slug: 'benchmarks', n: 16, title: 'Agent benchmarks', subtitle: 'SWE-bench, GAIA, τ-bench, WebArena, OSWorld, Terminal-Bench — what they really measure.', emoji: '🏆', part: 'quality', minutes: 18, level: 'Intermediate', load: () => import('@/posts/benchmarks') },
  { slug: 'observability', n: 17, title: 'Observability & tracing', subtitle: 'Seeing inside the black box: traces, spans, OpenTelemetry, cost & latency dashboards.', emoji: '🔭', part: 'quality', minutes: 20, level: 'Intermediate', load: () => import('@/posts/observability') },

  // ── Part 6 — Production
  { slug: 'security-and-guardrails', n: 18, title: 'Security & guardrails', subtitle: 'Prompt injection, the lethal trifecta, sandboxing, least privilege, OWASP for agents.', emoji: '🛡️', part: 'production', minutes: 37, level: 'Advanced', load: () => import('@/posts/security-and-guardrails') },
  { slug: 'optimization', n: 19, title: 'Optimising cost, latency & quality', subtitle: 'Caching, model routing, context compression, parallel tools, and fine-tuning.', emoji: '⚡', part: 'production', minutes: 29, level: 'Advanced', load: () => import('@/posts/optimization') },
  { slug: 'fine-tuning-and-rl', n: 20, title: 'Fine-tuning & RL for agents', subtitle: 'SFT, preference tuning, reinforcement fine-tuning and distillation — when training beats prompting, and how to do it.', emoji: '🎯', part: 'production', minutes: 32, level: 'Advanced', load: () => import('@/posts/fine-tuning-and-rl') },
  { slug: 'production-architecture', n: 21, title: 'Production architecture', subtitle: 'APIs, streaming, queues, durable execution, human-in-the-loop, and state.', emoji: '🏗️', part: 'production', minutes: 39, level: 'Advanced', load: () => import('@/posts/production-architecture') },

  // ── Part 7 — Ship it
  { slug: 'deploy-docker-hostinger', n: 22, title: 'Deploy: Docker & a Hostinger VPS', subtitle: 'Containerise your agent and run it on a VPS with nginx, HTTPS and auto-restarts.', emoji: '🐳', part: 'ship', minutes: 37, level: 'Intermediate', load: () => import('@/posts/deploy-docker-hostinger') },
  { slug: 'deploy-aws', n: 23, title: 'Deploy: AWS', subtitle: 'EC2, ECS Fargate, Lambda, Bedrock AgentCore — and CI/CD with GitHub Actions.', emoji: '☁️', part: 'ship', minutes: 21, level: 'Advanced', load: () => import('@/posts/deploy-aws') },
  { slug: 'capstone-roadmap', n: 24, title: 'Capstone: zero to production', subtitle: 'Every step, end to end, as one project — plus your roadmap to mastery.', emoji: '🏁', part: 'ship', minutes: 20, level: 'Advanced', load: () => import('@/posts/capstone-roadmap') },
  { slug: 'glossary', n: 25, title: 'Glossary', subtitle: 'Every term from these notes, explained in one or two sentences.', emoji: '📖', part: 'ship', minutes: 12, level: 'Beginner', load: () => import('@/posts/glossary') },
]

export const partOf = (id: PartId) => PARTS.find((p) => p.id === id)!
export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug)
