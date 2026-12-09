/**
 * A small, local trace-waterfall visual (horizontal bars on a time axis),
 * like the trace view in Langfuse / Jaeger / Phoenix. Chapter-local helper.
 */
export type WSpan = {
  id: string
  name: string
  kind: 'agent' | 'llm' | 'tool' | 'retrieval' | 'guardrail'
  start: number // ms from trace start
  dur: number // ms
  depth: number
  error?: boolean
  meta?: string
}

const KIND: Record<WSpan['kind'], { bar: string; soft: string; icon: string; label: string }> = {
  agent: { bar: 'var(--color-accent)', soft: 'var(--color-accent-soft)', icon: '🤖', label: 'agent' },
  llm: { bar: 'var(--color-blue)', soft: 'var(--color-blue-soft)', icon: '🧠', label: 'llm' },
  tool: { bar: 'var(--color-aqua)', soft: 'var(--color-aqua-soft)', icon: '🛠️', label: 'tool' },
  retrieval: { bar: 'var(--color-yellow)', soft: 'var(--color-yellow-soft)', icon: '📚', label: 'retrieval' },
  guardrail: { bar: 'var(--color-pink)', soft: 'var(--color-pink-soft)', icon: '🛡️', label: 'guard' },
}

export function Waterfall({ spans, active = [], total, title }: { spans: WSpan[]; active?: string[]; total?: number; title?: string }) {
  const T = total ?? Math.max(...spans.map((s) => s.start + s.dur))
  const ticks = niceTicks(T)
  const anyActive = active.length > 0
  return (
    <div className="not-prose w-full overflow-x-auto rounded-2xl border border-line bg-card text-[12.5px]">
      {title && (
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <span className="font-semibold text-ink">{title}</span>
          <span className="font-mono text-[11px] text-muted">total {fmt(T)}</span>
        </div>
      )}
      <div className="min-w-[620px] px-4 py-3">
        {/* time axis */}
        <div className="relative ml-[230px] mb-1 h-4 text-[10.5px] text-muted">
          {ticks.map((t) => (
            <span key={t} className="absolute -translate-x-1/2 font-mono" style={{ left: `${(t / T) * 100}%` }}>
              {fmt(t)}
            </span>
          ))}
        </div>
        {spans.map((s) => {
          const k = KIND[s.kind]
          const isA = active.includes(s.id)
          const dim = anyActive && !isA
          return (
            <div
              key={s.id}
              className="flex items-center gap-2 rounded-lg py-[3px] transition-all duration-300"
              style={{ opacity: dim ? 0.35 : 1, background: isA ? k.soft : undefined }}
            >
              <div className="flex w-[222px] shrink-0 items-center gap-1.5 truncate" style={{ paddingLeft: s.depth * 14 }}>
                <span className="text-[13px]">{k.icon}</span>
                <span className={`truncate font-mono ${s.error ? 'text-red' : 'text-ink'}`} title={s.name}>
                  {s.name}
                </span>
              </div>
              <div className="relative h-5 flex-1">
                {ticks.map((t) => (
                  <div key={t} className="absolute top-0 h-full w-px bg-line" style={{ left: `${(t / T) * 100}%` }} />
                ))}
                <div
                  className="absolute top-[3px] h-[14px] rounded-[4px] transition-all duration-300"
                  style={{
                    left: `${(s.start / T) * 100}%`,
                    width: `max(3px, ${(s.dur / T) * 100}%)`,
                    background: s.error ? 'var(--color-red)' : k.bar,
                    boxShadow: isA ? `0 0 0 3px ${k.soft}, 0 0 0 4px ${s.error ? 'var(--color-red)' : k.bar}` : undefined,
                  }}
                />
                <span
                  className={`absolute top-[2px] whitespace-nowrap font-mono text-[10.5px] ${s.dur / T > 0.5 ? 'text-on-solid' : 'text-muted'}`}
                  style={
                    s.dur / T > 0.5
                      ? { left: `calc(${(s.start / T) * 100}% + 8px)` }
                      : (s.start + s.dur) / T > 0.72
                        ? { right: `${100 - (s.start / T) * 100 + 0.8}%` }
                        : { left: `calc(${((s.start + s.dur) / T) * 100}% + 6px)` }
                  }
                >
                  {fmt(s.dur)}
                  {s.meta ? ` · ${s.meta}` : ''}
                </span>
              </div>
            </div>
          )
        })}
        <div className="mt-3 flex flex-wrap gap-3 border-t border-line pt-2 text-[11px] text-muted">
          {(Object.keys(KIND) as WSpan['kind'][]).map((k) => (
            <span key={k} className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: KIND[k].bar }} />
              {KIND[k].label}
            </span>
          ))}
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: 'var(--color-red)' }} />
            error
          </span>
        </div>
      </div>
    </div>
  )
}

function fmt(ms: number) {
  return ms >= 1000 ? `${(ms / 1000).toFixed(ms >= 10000 ? 0 : 1)}s` : `${Math.round(ms)}ms`
}

function niceTicks(T: number) {
  const steps = [100, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000]
  const step = steps.find((s) => T / s <= 6) ?? 20000
  const out: number[] = []
  for (let t = 0; t <= T; t += step) out.push(t)
  return out
}
