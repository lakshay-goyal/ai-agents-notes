import { useState } from 'react'
import { PostLink } from '@/kit'
import type { Phase } from './phases'

const ACCENT: Record<Phase['color'], string> = {
  violet: '#6a4ce2',
  blue: '#257de0',
  orange: '#f47230',
  aqua: '#00a888',
  yellow: '#d28e05',
  pink: '#e24d8b',
  green: '#008a17',
  red: '#ec4647',
}

/** A phase summary card: chapters to read, the mini deliverable, and a "done when…" list. */
export function PhaseCard({ phase }: { phase: Phase }) {
  const c = ACCENT[phase.color]
  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-line bg-card shadow-soft">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-5 py-3" style={{ background: `${c}12` }}>
        <span className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white" style={{ background: c }}>
          PHASE {phase.n}
        </span>
        <span className="text-sm text-ink-soft">Read:</span>
        {phase.chapters.map((s) => (
          <span key={s} className="text-sm">
            <PostLink to={s} />
          </span>
        ))}
      </div>
      <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-xs font-semibold tracking-wider text-muted uppercase">📦 Mini deliverable</div>
          <p className="text-[15px] leading-relaxed text-ink">{phase.deliverable}</p>
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold tracking-wider text-muted uppercase">✅ Done when…</div>
          <ul className="space-y-1.5">
            {phase.doneWhen.map((d) => (
              <li key={d} className="flex gap-2 text-[15px] leading-snug text-ink">
                <span style={{ color: c }}>✓</span>
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

const CHECKLIST: { group: string; icon: string; items: string[] }[] = [
  {
    group: 'Quality',
    icon: '📏',
    items: [
      'Golden eval set (≥ 100 cases) incl. edge, refusal & adversarial cases',
      'Eval suite runs in CI and blocks regressions',
      'Online evals score sampled production traffic',
      'Failures from prod are added to the eval set weekly',
    ],
  },
  {
    group: 'Context, tools & RAG',
    icon: '🔎',
    items: [
      'Hot tools ≤ ~10–20 per turn; any long tail deferred behind tool search',
      'Retrieval eval (recall@k) runs in CI next to the answer evals',
      'Ingestion is incremental; deleted docs vanish from the index',
      'Permission / tenant filters enforced in retriever code',
      'User memory has a write policy, TTLs and a delete path',
    ],
  },
  {
    group: 'Safety & security',
    icon: '🛡️',
    items: [
      'Prompt-injection / red-team cases pass',
      'Tools run with least privilege; no admin credentials anywhere',
      'High-impact actions require human approval',
      'PII redacted in logs & traces; data-retention policy written',
      'Secrets in a secrets manager / server .env — never in git or images',
    ],
  },
  {
    group: 'Reliability',
    icon: '🧯',
    items: [
      'Max steps, timeouts and retries with backoff on every LLM & tool call',
      'Fallback model or graceful degradation when the provider is down',
      'Health checks + restart policy / autoscaling',
      'Backups exist and a restore has been tested',
      'Rollback is one command',
    ],
  },
  {
    group: 'Observability',
    icon: '🔭',
    items: [
      'Every run is traced (LLM calls, tools, retrieval) with cost & latency',
      'Dashboards: success rate, p95 latency, cost/conversation, tool errors',
      'Alerts on error spikes, quality drops and spend',
    ],
  },
  {
    group: 'Cost & performance',
    icon: '⚡',
    items: [
      'Budget alerts + per-key spending limits at the LLM provider',
      'Prompt caching on the stable prefix',
      'Streaming to the user; slow work in background jobs',
      'Load-tested; you know the breaking point',
    ],
  },
  {
    group: 'Product',
    icon: '🙋',
    items: [
      'Users can give feedback (👍/👎) and reach a human',
      'The agent says what it is and what it can’t do',
      'Clear owner + on-call for the agent, with a written runbook',
      'SLOs agreed; launch is a staged canary with a kill switch',
    ],
  },
]

/** Interactive production-readiness checklist (state lives only in this component). */
export function ReadinessChecklist() {
  const total = CHECKLIST.reduce((n, g) => n + g.items.length, 0)
  const [done, setDone] = useState<Set<string>>(() => new Set())
  const toggle = (k: string) =>
    setDone((prev) => {
      const next = new Set(prev)
      if (next.has(k)) next.delete(k)
      else next.add(k)
      return next
    })
  const pct = Math.round((done.size / total) * 100)
  const verdict = pct === 100 ? '🚀 Ship it!' : pct >= 75 ? '🟢 Nearly there' : pct >= 40 ? '🟡 Getting there' : '🔴 Not production-ready yet'
  return (
    <div className="not-prose my-8 overflow-hidden rounded-3xl border border-line bg-card shadow-soft">
      <div className="border-b border-line px-6 pt-5 pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="font-display text-lg font-semibold text-ink">✅ Production-readiness checklist</div>
          <div className="text-sm font-medium text-ink-soft">
            {done.size}/{total} · {verdict}
          </div>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-paper">
          <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 flex gap-3 text-xs text-muted">
          <button className="underline hover:text-accent" onClick={() => setDone(new Set(CHECKLIST.flatMap((g) => g.items.map((i) => g.group + i))))}>
            check all
          </button>
          <button className="underline hover:text-accent" onClick={() => setDone(new Set())}>
            reset
          </button>
        </div>
      </div>
      <div className="grid gap-x-6 gap-y-5 px-6 py-5 md:grid-cols-2">
        {CHECKLIST.map((g) => (
          <div key={g.group}>
            <div className="mb-2 text-sm font-semibold text-ink">
              {g.icon} {g.group}
            </div>
            <ul className="space-y-1.5">
              {g.items.map((item) => {
                const k = g.group + item
                const on = done.has(k)
                return (
                  <li key={k}>
                    <label className="flex cursor-pointer items-start gap-2.5 text-[14.5px] leading-snug">
                      <input type="checkbox" checked={on} onChange={() => toggle(k)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#6a4ce2]" />
                      <span className={on ? 'text-muted line-through' : 'text-ink'}>{item}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
