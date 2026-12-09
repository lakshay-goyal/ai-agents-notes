import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

type Lang = 'py' | 'ts' | 'net'
type Vendor = 'any' | 'openai' | 'anthropic' | 'google' | 'aws' | 'azure'
type Shape = 'simple' | 'stateful' | 'team' | 'computer' | 'docs'

const Q = {
  lang: { label: '1 · What language is your team happiest in?', opts: [['py', '🐍 Python'], ['ts', '🟦 TypeScript'], ['net', '🟪 C# / .NET']] },
  vendor: {
    label: '2 · Are you committed to a model vendor / cloud?',
    opts: [['any', '🌍 No — stay model-agnostic'], ['openai', '🟢 OpenAI'], ['anthropic', '🟠 Anthropic'], ['google', '🔷 Google Cloud'], ['aws', '🟧 AWS'], ['azure', '🟦 Azure']],
  },
  shape: {
    label: '3 · What does the agent mostly do?',
    opts: [
      ['simple', '🛠️ Answer questions using a few tools'],
      ['stateful', '⏳ Long, multi-step workflow with approvals / resumes'],
      ['team', '👥 Several specialist roles collaborating'],
      ['computer', '💻 Work on files, code, shell, the web'],
      ['docs', '📚 Reason over lots of our documents'],
    ],
  },
} as const

type Rec = { pick: string; alt: string; why: string }

function recommend(lang: Lang, vendor: Vendor, shape: Shape): Rec {
  if (lang === 'net') return { pick: 'Microsoft Agent Framework', alt: 'Raw provider SDK (OpenAI / Anthropic .NET clients)', why: 'It is the only top-tier framework with first-class .NET support, and it has both agents and checkpointed workflows.' }
  if (lang === 'ts') {
    if (shape === 'computer') return { pick: 'Claude Agent SDK (TypeScript)', alt: 'Vercel AI SDK v7 HarnessAgent', why: 'You want a ready-made harness with file, shell and web tools plus permissions — not a loop you write yourself.' }
    if (vendor === 'openai' && shape === 'simple') return { pick: 'OpenAI Agents SDK (JS/TS)', alt: 'Vercel AI SDK', why: 'Same small primitives as the Python SDK, with hosted tools and tracing on OpenAI.' }
    if (shape === 'stateful' || shape === 'team') return { pick: 'Mastra', alt: 'LangGraph.js', why: 'Graph workflows with suspend/resume, memory and evals, all in idiomatic TypeScript.' }
    return { pick: 'Vercel AI SDK', alt: 'Mastra', why: 'A light tool loop plus the best streaming-UI hooks for Next.js/React. Move to Mastra if it grows.' }
  }
  // Python
  if (shape === 'computer') return { pick: 'Claude Agent SDK', alt: 'OpenAI Agents SDK (sandbox agents)', why: 'It is the Claude Code harness: file/shell/web tools, hooks, subagents and compaction are already built and battle-tested.' }
  if (shape === 'stateful') {
    if (vendor === 'azure') return { pick: 'Microsoft Agent Framework (workflows)', alt: 'LangGraph', why: 'Checkpointed graph workflows with human-in-the-loop, tightly integrated with Azure/Foundry.' }
    return { pick: 'LangGraph', alt: 'Pydantic AI + Temporal/DBOS', why: 'Checkpointers, interrupts and explicit graphs are exactly what long-running, resumable, approval-gated work needs.' }
  }
  if (shape === 'team') return { pick: 'CrewAI', alt: 'LangGraph (supervisor pattern)', why: 'Roles, goals and tasks map directly onto “a team of specialists”. Add Flows when you need determinism.' }
  if (shape === 'docs') return { pick: 'LlamaIndex', alt: 'Pydantic AI + your own retrieval', why: 'Its parsing, indexing and retrieval tooling is the strongest part of the ecosystem for document-heavy agents.' }
  const byVendor: Record<Vendor, Rec> = {
    any: { pick: 'Pydantic AI', alt: 'Raw SDK (if ≤ 3 tools)', why: 'Model-agnostic, typed, testable — and thin enough that you still understand every step.' },
    openai: { pick: 'OpenAI Agents SDK', alt: 'Raw Responses API', why: 'Minimal primitives, hosted tools and free tracing on the models you already use.' },
    anthropic: { pick: 'Claude Agent SDK', alt: 'Raw Anthropic SDK tool loop', why: 'Native to Claude, with MCP and hooks. For a really tiny agent, the raw SDK loop is fine too.' },
    google: { pick: 'Google ADK', alt: 'Pydantic AI', why: 'Gemini-native, a great dev UI, and a one-command path to Google’s Agent Runtime.' },
    aws: { pick: 'Strands Agents', alt: 'LangGraph on AgentCore', why: 'Model-driven and minimal, built by AWS to deploy straight onto Bedrock AgentCore.' },
    azure: { pick: 'Microsoft Agent Framework', alt: 'Pydantic AI', why: 'Azure-native identity, telemetry and Foundry Agent Service deployment.' },
  }
  return byVendor[vendor]
}

function Choice<T extends string>({ label, opts, value, onPick }: { label: string; opts: readonly (readonly [T, string])[]; value: T | null; onPick: (v: T) => void }) {
  return (
    <div className="mt-4">
      <div className="text-[14px] font-semibold text-ink">{label}</div>
      <div className="mt-2 flex flex-wrap gap-2">
        {opts.map(([v, t]) => (
          <button
            key={v}
            onClick={() => onPick(v)}
            className={`rounded-xl border px-3 py-1.5 text-[13.5px] transition ${value === v ? 'border-accent bg-accent text-on-solid shadow-soft' : 'border-line bg-card text-ink-soft hover:border-accent/50'}`}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  )
}

export function FrameworkPicker() {
  const [lang, setLang] = useState<Lang | null>(null)
  const [vendor, setVendor] = useState<Vendor | null>(null)
  const [shape, setShape] = useState<Shape | null>(null)
  const rec = lang && vendor && shape ? recommend(lang, vendor, shape) : null
  return (
    <div className="not-prose my-10 overflow-hidden rounded-3xl border border-line bg-card shadow-soft">
      <div className="border-b border-line px-6 pt-5 pb-3 font-display text-lg font-semibold text-ink">🧭 Which framework should I pick? (interactive)</div>
      <div className="px-6 pb-6">
        <Choice label={Q.lang.label} opts={Q.lang.opts as readonly (readonly [Lang, string])[]} value={lang} onPick={setLang} />
        <Choice label={Q.vendor.label} opts={Q.vendor.opts as readonly (readonly [Vendor, string])[]} value={vendor} onPick={setVendor} />
        <Choice label={Q.shape.label} opts={Q.shape.opts as readonly (readonly [Shape, string])[]} value={shape} onPick={setShape} />
        <AnimatePresence mode="wait">
          {rec ? (
            <motion.div
              key={rec.pick + rec.alt}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-6 rounded-2xl border border-accent/30 bg-accent-soft p-5"
            >
              <div className="text-[12px] font-bold uppercase tracking-widest text-accent">Start with</div>
              <div className="mt-1 font-display text-2xl font-semibold text-ink">{rec.pick}</div>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{rec.why}</p>
              <p className="mt-2 text-[14px] text-ink-soft">
                <strong className="text-ink">Runner-up:</strong> {rec.alt}
              </p>
              <p className="mt-3 text-[13px] text-muted">
                Heuristic, not gospel: prototype your real task in your top two for an afternoon each, then decide.
              </p>
            </motion.div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-line-strong p-5 text-center text-[14px] text-muted">Answer all three to get a suggestion 👆</div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
