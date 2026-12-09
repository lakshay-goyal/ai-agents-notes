/* Small non-iso visuals for the retrieval chapter: token budget bar + document ordering strip. */

const BUDGET = [
  { label: 'System + rules', tokens: 1200, cls: 'bg-accent', note: 'cached' },
  { label: 'Tool defs', tokens: 1800, cls: 'bg-blue', note: 'cached' },
  { label: 'Chat history', tokens: 2500, cls: 'bg-yellow', note: 'trimmed / summarised' },
  { label: 'Retrieved docs', tokens: 6000, cls: 'bg-aqua', note: '5–10 passages' },
  { label: 'Question', tokens: 300, cls: 'bg-orange', note: 'last' },
  { label: 'Room to answer', tokens: 4000, cls: 'bg-line-strong', note: 'max_tokens' },
]

export function TokenBudgetBar() {
  const total = BUDGET.reduce((s, b) => s + b.tokens, 0)
  return (
    <div className="not-prose my-8 rounded-3xl border border-line bg-card p-5 shadow-soft">
      <div className="mb-1 font-display text-lg font-semibold text-ink">A per-request token budget (example: ~16k tokens)</div>
      <div className="mb-4 text-sm text-muted">Decide the split up front, then make retrieval fill its slot — not the whole window. Numbers are an example, not a rule.</div>
      <div className="flex h-10 w-full overflow-hidden rounded-xl border border-line">
        {BUDGET.map((b) => (
          <div key={b.label} className={`${b.cls} flex items-center justify-center text-[11px] font-semibold ${b.cls === 'bg-line-strong' ? 'text-ink' : 'text-on-solid'}`} style={{ width: `${(b.tokens / total) * 100}%` }} title={`${b.label}: ${b.tokens} tokens`}>
            {b.tokens >= 1500 ? `${(b.tokens / 1000).toFixed(1)}k` : ''}
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
        {BUDGET.map((b) => (
          <div key={b.label} className="flex items-start gap-2">
            <span className={`mt-1 h-3 w-3 shrink-0 rounded ${b.cls}`} />
            <span>
              <span className="font-semibold text-ink">{b.label}</span> <span className="text-muted">· {b.tokens.toLocaleString()} · {b.note}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Attention is U-shaped: strongest at the start and end. Put the best evidence there. */
const ATTN = [0.95, 0.75, 0.55, 0.42, 0.4, 0.5, 0.7, 0.9]
const ORDER = [1, 3, 5, 7, 8, 6, 4, 2]

export function DocOrderStrip() {
  return (
    <div className="not-prose my-8 rounded-3xl border border-line bg-card p-5 shadow-soft">
      <div className="mb-1 font-display text-lg font-semibold text-ink">Where to put the best passages</div>
      <div className="mb-4 text-sm text-muted">
        Bar height = how reliably models use information at that position (schematic U-shape). Number = reranker rank of the passage placed there.
      </div>
      <div className="flex items-end gap-2 sm:gap-3">
        {ATTN.map((a, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="w-full rounded-t-lg bg-blue/80" style={{ height: `${a * 90}px` }} />
            <div className={`flex h-9 w-full items-center justify-center rounded-lg text-sm font-bold ${ORDER[i] <= 2 ? 'bg-green text-on-solid' : ORDER[i] >= 7 ? 'bg-line text-muted' : 'bg-aqua-soft text-ink'}`}>
              #{ORDER[i]}
            </div>
          </div>
        ))}
        <div className="flex flex-col items-center gap-1.5">
          <div className="h-[30px]" />
          <div className="flex h-9 items-center rounded-lg bg-orange px-3 text-sm font-bold text-on-solid">❓ question</div>
        </div>
      </div>
      <div className="mt-3 flex justify-between text-xs text-muted">
        <span>← start of context</span>
        <span>“lost in the middle” zone</span>
        <span>end, right before the question →</span>
      </div>
    </div>
  )
}
