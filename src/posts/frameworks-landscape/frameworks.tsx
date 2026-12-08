import { motion } from 'motion/react'

export type FW = {
  name: string
  emoji: string
  by: string
  lang: string
  status: string
  what: string
  model: string
  pros: string[]
  cons: string[]
  best: string
  docs: string
  repo?: string
}

export type District = { id: string; title: string; emoji: string; blurb: string; tint: string; items: FW[] }

export const DISTRICTS: District[] = [
  {
    id: 'graph',
    title: 'Graph-based: draw the flowchart',
    emoji: '🕸️',
    tint: 'bg-accent-soft',
    blurb: 'You model the agent as nodes (steps) and edges (transitions) over a shared state. Most control, best durability, steepest curve.',
    items: [
      {
        name: 'LangGraph (+ LangChain)', emoji: '🕸️', by: 'LangChain', lang: 'Python · JS/TS', status: '1.0 GA Oct 2025 · langgraph 1.2, langchain 1.5',
        what: 'A low-level orchestration library: a StateGraph of nodes and edges with checkpointing, interrupts and streaming. LangChain 1.0’s create_agent is the high-level agent loop built on top of it.',
        model: 'A state machine you draw by hand; the LLM is called inside nodes.',
        pros: ['Total control over flow & state', 'Durable checkpoints, human-in-the-loop, time-travel', 'Huge ecosystem + LangSmith tracing/evals'],
        cons: ['More concepts & boilerplate', 'Reputation for API churn (pre-1.0)', 'Easy to over-engineer simple agents'],
        best: 'Complex, long-running, stateful production workflows that need approvals and recovery.',
        docs: 'https://docs.langchain.com/oss/python/langgraph/overview', repo: 'https://github.com/langchain-ai/langgraph',
      },
      {
        name: 'Microsoft Agent Framework', emoji: '🪟', by: 'Microsoft', lang: 'Python · .NET', status: '1.0 GA Apr 2026 · python 1.26',
        what: 'The successor to both AutoGen and Semantic Kernel: agents (any provider) plus typed, graph-based workflows with checkpointing, and deep Azure / Foundry integration.',
        model: 'Agents for open-ended steps, Workflows (graphs) for explicit control.',
        pros: ['First-class .NET support', 'Enterprise features: telemetry, filters, identity', 'Multi-agent orchestration patterns built in'],
        cons: ['Young; still migrating AutoGen/SK users', 'Best experience is Azure-centric'],
        best: 'Enterprise and .NET shops, especially on Azure.',
        docs: 'https://learn.microsoft.com/agent-framework/', repo: 'https://github.com/microsoft/agent-framework',
      },
      {
        name: 'LlamaIndex Workflows & Agents', emoji: '🦙', by: 'LlamaIndex', lang: 'Python', status: 'core 0.14 · workflows 2.x (llama-agents)',
        what: 'Started as the RAG/data toolkit; now offers event-driven async Workflows and prebuilt FunctionAgent / AgentWorkflow agents, plus document parsing (LlamaParse).',
        model: 'Steps that emit and listen for events; agents over your documents.',
        pros: ['Best-in-class data connectors, parsing & RAG', 'Event-driven workflows are clean and async'],
        cons: ['Release pace has slowed on the core', 'Agent layer less central than its RAG layer'],
        best: 'Document-heavy “knowledge agents” where retrieval quality matters most.',
        docs: 'https://developers.llamaindex.ai/', repo: 'https://github.com/run-llama/llama_index',
      },
    ],
  },
  {
    id: 'roles',
    title: 'Role-based teams: describe the crew',
    emoji: '👥',
    tint: 'bg-orange-soft',
    blurb: 'You describe agents as team members (role, goal, backstory) and tasks they work through. Fastest path to a multi-agent demo.',
    items: [
      {
        name: 'CrewAI', emoji: '👥', by: 'CrewAI Inc.', lang: 'Python', status: '1.0 Oct 2025 · 1.15 (near-daily releases)',
        what: 'Crews of role-playing agents that execute Tasks via a sequential or hierarchical Process, plus Flows for event-driven, deterministic orchestration.',
        model: '“Hire a team”: Agents + Tasks + Crew, with Flows as the glue.',
        pros: ['Very intuitive mental model', 'Fast to prototype multi-agent ideas', 'Flows add real control when needed'],
        cons: ['Less fine-grained control of the loop', 'Multi-agent by default can burn tokens', 'Frequent releases = moving target'],
        best: 'Content / research pipelines that map naturally onto “a team of specialists”.',
        docs: 'https://docs.crewai.com/', repo: 'https://github.com/crewAIInc/crewAI',
      },
      {
        name: 'Agno', emoji: '⚡', by: 'Agno (ex-Phidata)', lang: 'Python', status: '3.0 Aug 2026 · 3.3',
        what: 'A fast, batteries-included framework for agents and multi-agent Teams, plus AgentOS: a runtime you host in your own cloud to serve agents over REST, Slack, MCP…',
        model: 'Agent / Team / Workflow objects with memory & knowledge plugged in.',
        pros: ['Very little code; great defaults', 'AgentOS gives you a production server + UI', 'Model-agnostic'],
        cons: ['Breaking DB migrations between majors', 'Smaller ecosystem than LangChain'],
        best: 'Shipping a self-hosted agent product quickly in Python.',
        docs: 'https://docs.agno.com/', repo: 'https://github.com/agno-agi/agno',
      },
    ],
  },
  {
    id: 'sdk',
    title: 'SDK-minimal: a few primitives, the model drives',
    emoji: '🧩',
    tint: 'bg-blue-soft',
    blurb: 'Agent + tools + run. The model plans the loop; the SDK handles plumbing. Easy to read, easy to debug. Most labs now ship one.',
    items: [
      {
        name: 'OpenAI Agents SDK', emoji: '🟢', by: 'OpenAI', lang: 'Python · TS', status: '0.26 stable · 1.0 in alpha',
        what: 'Lightweight primitives: Agent, Runner, function tools, handoffs, guardrails, sessions — with tracing on by default.',
        model: 'Agents that can hand the conversation to each other; a Runner runs the loop.',
        pros: ['Tiny API, quick to learn', 'Built-in tracing dashboard', 'Hosted tools (web/file search, code, MCP)'],
        cons: ['Best features assume OpenAI’s Responses API', 'Durability is up to you (or Temporal etc.)'],
        best: 'Teams on OpenAI models who want structure without heavy abstraction.',
        docs: 'https://openai.github.io/openai-agents-python/', repo: 'https://github.com/openai/openai-agents-python',
      },
      {
        name: 'Claude Agent SDK', emoji: '🟠', by: 'Anthropic', lang: 'Python · TS', status: '0.2 (Py) · 0.3 (TS) · ex-“Claude Code SDK”',
        what: 'The Claude Code harness as a library: built-in file, shell and web tools, MCP, hooks, subagents, skills, permissions and automatic context compaction.',
        model: 'Give Claude a computer (a working directory + tools) and let it work.',
        pros: ['Battle-tested harness (powers Claude Code)', 'Excellent context management for long tasks', 'MCP + hooks + subagents built in'],
        cons: ['Claude models only', 'Heavier runtime (spawns the CLI)', 'Needs sandboxing if tools touch real systems'],
        best: 'Coding, ops, research & file-heavy agents that need to “do things on a computer”.',
        docs: 'https://code.claude.com/docs/en/agent-sdk/overview', repo: 'https://github.com/anthropics/claude-agent-sdk-python',
      },
      {
        name: 'Google ADK', emoji: '🔷', by: 'Google', lang: 'Python · TS · Go · Java', status: 'Python 2.0 GA May 2026 · 2.16',
        what: 'Agent Development Kit: code-first LlmAgents with tools, sessions, a Runner, graph-based Workflows, a dev web UI, native A2A, and one-command deploys to Google Cloud.',
        model: 'Composable agents (and sub-agents) driven by a Runner over a SessionService.',
        pros: ['Four languages', 'Great dev UI (adk web) + built-in eval', 'Smooth path to Google’s Agent Runtime'],
        cons: ['Best with Gemini & Google Cloud', '2.0 brought breaking changes'],
        best: 'Teams on Google Cloud / Gemini, multimodal or A2A-heavy systems.',
        docs: 'https://adk.dev/', repo: 'https://github.com/google/adk-python',
      },
      {
        name: 'AWS Strands Agents', emoji: '🧵', by: 'AWS', lang: 'Python · TS · Rust', status: 'Py 1.x · TS 1.0 Apr 2026 · Strands Harness Sep 2026',
        what: 'A model-driven SDK: give it a model, a system prompt and tools and let the model plan. Now also ships “Strands Harness”, a preconfigured agent built on it.',
        model: 'Model + tools + prompt; the loop is the model’s job.',
        pros: ['Very little code', 'Any model (Bedrock, Anthropic, OpenAI, Ollama…)', 'First-class AgentCore deployment'],
        cons: ['Fewer orchestration primitives', 'Community smaller outside AWS'],
        best: 'AWS/Bedrock teams that want a simple agent deployed to AgentCore.',
        docs: 'https://strandsagents.com/', repo: 'https://github.com/strands-agents/harness-sdk',
      },
      {
        name: 'Pydantic AI', emoji: '🏷️', by: 'Pydantic', lang: 'Python', status: '1.0 Sep 2025 · 2.0 Jun 2026',
        what: 'A type-safe agent framework: Agent[Deps, Output] with dependency injection, validated structured output, capabilities, Logfire tracing and durable-execution integrations.',
        model: '“FastAPI for agents”: typed inputs in, validated objects out.',
        pros: ['Type checker catches mistakes', 'Model-agnostic', 'Great structured output & testing story'],
        cons: ['Graph orchestration less mature than LangGraph', 'V2 renamed a lot (old tutorials break)'],
        best: 'Python teams who love types and want production-grade, testable agents.',
        docs: 'https://pydantic.dev/docs/ai/', repo: 'https://github.com/pydantic/pydantic-ai',
      },
      {
        name: 'smolagents', emoji: '🤗', by: 'Hugging Face', lang: 'Python', status: '1.26 (May 2026) · slowing',
        what: 'A tiny library whose CodeAgent writes Python code as its actions (instead of JSON tool calls); ToolCallingAgent does the classic style.',
        model: 'The model writes a little program each step.',
        pros: ['Small, readable codebase', 'Code-actions can be fewer steps', 'Works with any (incl. open) model'],
        cons: ['Executing model-written code needs a sandbox', 'No release in 6+ months'],
        best: 'Learning, research, open-model experiments.',
        docs: 'https://huggingface.co/docs/smolagents', repo: 'https://github.com/huggingface/smolagents',
      },
    ],
  },
  {
    id: 'ts',
    title: 'TS-first: agents for web developers',
    emoji: '🟦',
    tint: 'bg-aqua-soft',
    blurb: 'For teams who live in TypeScript, Node and Next.js.',
    items: [
      {
        name: 'Mastra', emoji: '🌀', by: 'Mastra', lang: 'TypeScript', status: '1.0 Jan 2026 · 1.8x',
        what: 'A full TS agent framework: Agents, zod-typed tools, graph workflows (suspend/resume), memory, evals, and a local Studio playground.',
        model: 'A Mastra instance that registers agents, tools and workflows.',
        pros: ['Batteries included for TS', 'Great local dev experience', 'Model router: "provider/model" strings'],
        cons: ['TS only', 'Moves fast (many minor versions)'],
        best: 'TypeScript teams building agent products end to end.',
        docs: 'https://mastra.ai/docs', repo: 'https://github.com/mastra-ai/mastra',
      },
      {
        name: 'Vercel AI SDK', emoji: '▲', by: 'Vercel', lang: 'TypeScript', status: 'v7 Jun 2026',
        what: 'The most-used TS LLM toolkit: one API over every provider, streaming React hooks, tool calling, and agent classes (ToolLoopAgent; v7 adds durable WorkflowAgent and tool approval).',
        model: 'generateText / streamText with tools + a loop; UI hooks on the front end.',
        pros: ['Best streaming UI story', 'Provider-agnostic', 'Huge adoption'],
        cons: ['Lower-level for complex orchestration', 'ESM-only in v7'],
        best: 'Chat/agent features inside Next.js and web apps.',
        docs: 'https://ai-sdk.dev/', repo: 'https://github.com/vercel/ai',
      },
    ],
  },
  {
    id: 'other',
    title: 'The optimiser lab',
    emoji: '🧪',
    tint: 'bg-pink-soft',
    blurb: 'A different paradigm that can sit inside any of the above.',
    items: [
      {
        name: 'DSPy', emoji: '🎯', by: 'Stanford NLP', lang: 'Python', status: '3.0 Aug 2025 · 3.5',
        what: '“Programming, not prompting”: declare Signatures (inputs → outputs), compose Modules (Predict, ChainOfThought, ReAct), and let optimisers (MIPROv2, GEPA) tune prompts/examples against your metric.',
        model: 'Your LLM pipeline is a program whose prompts are learned parameters.',
        pros: ['Systematic, metric-driven prompt optimisation', 'Model swaps don’t mean prompt rewrites'],
        cons: ['Not a runtime/orchestration layer', 'New way of thinking; needs a dataset + metric'],
        best: 'Squeezing accuracy out of a well-defined task with an eval set.',
        docs: 'https://dspy.ai/', repo: 'https://github.com/stanfordnlp/dspy',
      },
    ],
  },
]

export function FrameworkCard({ fw, i }: { fw: FW; i: number }) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      data-i={i}
      className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-soft"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-paper text-2xl">{fw.emoji}</div>
        <div className="min-w-0">
          <div className="font-semibold leading-snug text-ink">{fw.name}</div>
          <div className="text-[12.5px] text-muted">
            {fw.by} · {fw.lang}
          </div>
        </div>
      </div>
      <div className="mt-2.5 inline-flex w-fit rounded-full bg-paper px-2.5 py-0.5 text-[11.5px] font-semibold text-ink-soft">📌 {fw.status}</div>
      <p className="mt-2.5 text-[14.5px] leading-relaxed text-ink-soft">{fw.what}</p>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
        <span className="font-semibold text-ink">🧠 Mental model: </span>
        {fw.model}
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <div className="text-[12px] font-bold uppercase tracking-wide text-green">Strengths</div>
          <ul className="mt-1 space-y-0.5 text-[13.5px] leading-snug text-ink-soft">
            {fw.pros.map((p) => (
              <li key={p}>✓ {p}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="text-[12px] font-bold uppercase tracking-wide text-red">Weaknesses</div>
          <ul className="mt-1 space-y-0.5 text-[13.5px] leading-snug text-ink-soft">
            {fw.cons.map((p) => (
              <li key={p}>✗ {p}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-3 flex-1 rounded-xl bg-paper px-3 py-2 text-[13.5px] leading-snug text-ink-soft">
        <span className="font-semibold text-ink">🎯 Best for: </span>
        {fw.best}
      </div>
      <div className="mt-3 flex gap-3 text-[13px]">
        <a href={fw.docs} target="_blank" rel="noreferrer" className="text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent">
          Docs ↗
        </a>
        {fw.repo && (
          <a href={fw.repo} target="_blank" rel="noreferrer" className="text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent">
            GitHub ↗
          </a>
        )}
      </div>
    </motion.div>
  )
}

export function DistrictCards({ id }: { id: string }) {
  const d = DISTRICTS.find((x) => x.id === id)!
  return (
    <div className="not-prose my-6">
      <div className={`mb-4 rounded-2xl ${d.tint} px-4 py-3 text-[14.5px] leading-relaxed text-ink-soft`}>
        <span className="mr-1.5">{d.emoji}</span>
        <strong className="text-ink">{d.title}.</strong> {d.blurb}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {d.items.map((fw, i) => (
          <FrameworkCard key={fw.name} fw={fw} i={i} />
        ))}
      </div>
    </div>
  )
}
