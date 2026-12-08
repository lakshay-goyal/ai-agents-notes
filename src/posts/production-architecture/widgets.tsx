import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, SERIES, axisProps, gridProps, legendProps, tooltipProps } from '@/kit'

/* -------------------------------------------------------------------------- */
/*  Timeouts vs agent run times                                               */
/* -------------------------------------------------------------------------- */

const timeoutData = [
  { name: 'AWS API Gateway (REST)', limit: 29, agent: 0 },
  { name: 'Heroku router', limit: 30, agent: 0 },
  { name: 'AWS ALB idle timeout', limit: 60, agent: 0 },
  { name: 'Cloudflare proxy', limit: 100, agent: 0 },
  { name: 'Agent: chat answer', limit: 0, agent: 8 },
  { name: 'Agent: research task', limit: 0, agent: 180 },
  { name: 'Agent: coding task', limit: 0, agent: 600 },
]

export function TimeoutChart() {
  return (
    <ChartCard
      title="Infrastructure timeouts vs. how long agents actually run"
      subtitle="seconds · timeouts are documented defaults; agent durations are illustrative typical values"
      caption="Anything to the right of ~30–100 s will be cut off by some proxy between your user and your server. That's why long agent runs become background jobs."
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={timeoutData} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid {...gridProps} vertical horizontal={false} />
          <XAxis type="number" {...axisProps} unit=" s" />
          <YAxis type="category" dataKey="name" {...axisProps} width={170} />
          <Tooltip {...tooltipProps} formatter={(v) => (v ? `${v} s` : '—')} />
          <Legend {...legendProps} />
          <Bar dataKey="limit" name="Request timeout of a common proxy" stackId="a" isAnimationActive={false} fill={SERIES[0]} radius={[0, 4, 4, 0]} />
          <Bar dataKey="agent" name="Typical agent run (illustrative)" stackId="a" isAnimationActive={false} fill={SERIES[1]} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  Production readiness checklist (interactive)                              */
/* -------------------------------------------------------------------------- */

const GROUPS: { title: string; icon: string; items: string[] }[] = [
  {
    title: 'Reliability',
    icon: '🧱',
    items: [
      'Long tasks run as background jobs (202 + run_id), not inside the HTTP request',
      'Every network call has a timeout; every run has max_steps and a $ budget',
      'Retries only on retryable errors, with exponential backoff + jitter and a cap',
      'Side-effecting tools are idempotent (idempotency keys / unique constraints)',
      'Multi-step runs survive a worker crash (durable execution or checkpoints)',
      'Graceful shutdown: workers finish or hand back in-flight jobs on deploy',
      'Users can cancel a run; finished runs notify via signed, retried webhooks',
    ],
  },
  {
    title: 'Models & providers',
    icon: '🔀',
    items: [
      'All LLM calls go through one gateway/client with fallbacks configured',
      'Fallback models have been run through your eval suite (they behave differently!)',
      'You know your provider rate limits (RPM/TPM) and alert at ~80%',
      'Circuit breaker / cooldown takes a failing provider out of rotation',
      'Tools are lazy-loaded (defer_loading + tool search) and tool results are size-capped',
      'Model IDs are pinned; you track the provider’s deprecation dates',
    ],
  },
  {
    title: 'Users, tenants & money',
    icon: '🏢',
    items: [
      'tenant_id on every row, every vector, every file path, every trace',
      'Per-user and per-tenant quotas (requests, tokens, $) enforced before calling the LLM',
      'Spend alerts + a global kill switch for runaway costs',
      'Risky actions pause for human approval, with an expiry and an audit record',
    ],
  },
  {
    title: 'Change management',
    icon: '🎛️',
    items: [
      'Prompts, tools and model choices are versioned config, reviewed like code',
      'Prompt/model version recorded on every run and trace',
      'New versions roll out behind a flag (canary → ramp) with evals before and after',
      'One-click rollback to the previous config',
    ],
  },
  {
    title: 'Visibility & operations',
    icon: '🔭',
    items: [
      'End-to-end traces across API → queue → worker → LLM → tools (one run_id)',
      'Dashboards: p50/p95 latency, error rate, queue depth, cost per run, success rate',
      'Alerts that page a human, plus a runbook for “provider down” and “cost spike”',
      'Backups of Postgres tested by actually restoring them',
      'Retention TTLs on transcripts, traces and files; a deletion path that reaches every store',
    ],
  },
]

export function ReadinessChecklist() {
  const total = GROUPS.reduce((n, g) => n + g.items.length, 0)
  const [done, setDone] = useState<Set<string>>(new Set())
  const toggle = (k: string) =>
    setDone((prev) => {
      const next = new Set(prev)
      if (next.has(k)) next.delete(k)
      else next.add(k)
      return next
    })
  const pct = Math.round((done.size / total) * 100)
  const verdict = pct === 100 ? 'Ship it! 🚀' : pct >= 75 ? 'Nearly there — close the gaps 🔧' : pct >= 40 ? 'Beta-ready, not production-ready 🧪' : 'Prototype territory 🧸'

  return (
    <div className="not-prose my-10 overflow-hidden rounded-3xl border border-line bg-card shadow-soft">
      <div className="border-b border-line px-6 pt-5 pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="font-display text-lg font-semibold text-ink">🚦 How ready is your agent?</div>
          <div className="text-sm text-muted">
            {done.size}/{total} · <span className="font-semibold text-ink">{verdict}</span>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-paper">
          <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 text-xs text-muted">Tick what your agent already does. Your progress isn’t saved — it’s a thinking tool.</div>
      </div>
      <div className="grid gap-x-8 gap-y-6 px-6 py-5 md:grid-cols-2">
        {GROUPS.map((g) => (
          <div key={g.title}>
            <div className="mb-2 text-sm font-semibold tracking-wide text-ink">
              {g.icon} {g.title}
            </div>
            <ul className="space-y-1.5">
              {g.items.map((it) => {
                const k = `${g.title}:${it}`
                const on = done.has(k)
                return (
                  <li key={k}>
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1 text-[14.5px] leading-snug text-ink-soft transition hover:bg-paper">
                      <input type="checkbox" checked={on} onChange={() => toggle(k)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#6a4ce2]" />
                      <span className={on ? 'text-muted line-through' : ''}>{it}</span>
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

/* -------------------------------------------------------------------------- */
/*  Tool-definition tokens: eager vs lazy loading                             */
/* -------------------------------------------------------------------------- */

const toolTokenData = [
  { name: '+ GitHub', eager: 18, lazy: 4 },
  { name: '+ Slack', eager: 27, lazy: 4.5 },
  { name: '+ Sentry', eager: 35, lazy: 5 },
  { name: '+ Grafana', eager: 45, lazy: 5 },
  { name: '+ Splunk', eager: 55, lazy: 5.5 },
]

export function ToolContextChart() {
  return (
    <ChartCard
      title="Tool-definition tokens in context, per request"
      subtitle="thousands of tokens · illustrative build-up; the ~55k total for these five servers and the 85%+ reduction come from Anthropic's tool-search docs"
      caption="Eager loading grows linearly with every MCP server you connect. With deferred loading + tool search, context holds the search tool, a few hot tools and only the 3–5 tools actually discovered."
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={toolTokenData} margin={{ left: 0, right: 16 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="name" {...axisProps} />
          <YAxis {...axisProps} unit="k" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}k tokens`} />
          <Legend {...legendProps} />
          <Bar dataKey="eager" name="All tools loaded up front" isAnimationActive={false} fill={SERIES[0]} radius={[4, 4, 0, 0]} />
          <Bar dataKey="lazy" name="defer_loading + tool search" isAnimationActive={false} fill={SERIES[1]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
