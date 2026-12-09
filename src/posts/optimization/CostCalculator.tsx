import { useMemo, useState, type ReactNode } from 'react'

/**
 * Interactive monthly-cost calculator for an agent.
 * Prices are Anthropic list prices per million tokens (late 2026) — the "custom" option lets
 * readers plug in any provider.
 */
type ModelOpt = { id: string; label: string; input: number; output: number; readMult: number }

const MODELS: ModelOpt[] = [
  { id: 'opus', label: 'Claude Opus 5.5', input: 4, output: 20, readMult: 0.05 },
  { id: 'sonnet', label: 'Claude Sonnet 5.5', input: 2, output: 10, readMult: 0.05 },
  { id: 'haiku', label: 'Claude Haiku 5.5', input: 0.1, output: 0.5, readMult: 0.1 },
  { id: 'custom', label: 'Custom…', input: 1, output: 5, readMult: 0.1 },
]

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  fmt,
  hint,
}: {
  label: ReactNode
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  fmt: (v: number) => string
  hint?: ReactNode
}) {
  return (
    <label className="block">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="font-mono text-sm font-semibold text-accent">{fmt(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full cursor-pointer"
        style={{ accentColor: '#6a4ce2' }}
      />
      {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
    </label>
  )
}

const money = (v: number) =>
  v >= 1000 ? `$${Math.round(v).toLocaleString()}` : v >= 10 ? `$${v.toFixed(0)}` : v >= 1 ? `$${v.toFixed(2)}` : `$${v.toFixed(3)}`

export function CostCalculator() {
  const [runsPerDay, setRuns] = useState(2000)
  const [steps, setSteps] = useState(8)
  const [inTok, setInTok] = useState(20000)
  const [outTok, setOutTok] = useState(500)
  const [hit, setHit] = useState(70)
  const [modelId, setModelId] = useState('sonnet')
  const [customIn, setCustomIn] = useState(1)
  const [customOut, setCustomOut] = useState(5)
  const [batch, setBatch] = useState(false)

  const m = MODELS.find((x) => x.id === modelId)!
  const pin = modelId === 'custom' ? customIn : m.input
  const pout = modelId === 'custom' ? customOut : m.output

  const r = useMemo(() => {
    const calls = runsPerDay * 30 * steps
    const totalIn = calls * inTok
    const cachedIn = totalIn * (hit / 100)
    const freshIn = totalIn - cachedIn
    const totalOut = calls * outTok
    const disc = batch ? 0.5 : 1
    const cFresh = (freshIn / 1e6) * pin * disc
    const cCached = (cachedIn / 1e6) * pin * m.readMult * disc
    const cOut = (totalOut / 1e6) * pout * disc
    const total = cFresh + cCached + cOut
    const noCache = ((totalIn / 1e6) * pin + (totalOut / 1e6) * pout) * disc
    return { calls, cFresh, cCached, cOut, total, noCache, perRun: total / (runsPerDay * 30) }
  }, [runsPerDay, steps, inTok, outTok, hit, pin, pout, m.readMult, batch])

  const parts = [
    { k: 'Uncached input', v: r.cFresh, c: '#257de0' },
    { k: 'Cache reads', v: r.cCached, c: '#00b894' },
    { k: 'Output', v: r.cOut, c: '#f47230' },
  ]
  const saved = r.noCache - r.total

  return (
    <div className="not-prose my-10 overflow-hidden rounded-3xl border border-line bg-card shadow-soft">
      <div className="border-b border-line px-6 pt-5 pb-3">
        <div className="font-display text-lg font-semibold text-ink">🧮 Agent cost calculator</div>
        <div className="mt-0.5 text-sm text-muted">Drag the sliders. Prices are list prices per million tokens; cache-write premium ignored for simplicity.</div>
      </div>

      <div className="grid gap-8 p-6 md:grid-cols-2">
        <div className="space-y-5">
          <div>
            <div className="mb-2 text-sm font-medium text-ink">Model</div>
            <div className="flex flex-wrap gap-2">
              {MODELS.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setModelId(o.id)}
                  className={`rounded-full border px-3 py-1.5 text-sm transition ${
                    modelId === o.id ? 'border-accent bg-accent text-on-solid' : 'border-line bg-card text-ink hover:border-accent'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="mt-1.5 text-xs text-muted">
              ${pin} in / ${pout} out per MTok · cache reads at {m.readMult}× input
            </div>
          </div>
          {modelId === 'custom' && (
            <div className="grid grid-cols-2 gap-4">
              <Slider label="Input $/MTok" value={customIn} min={0.05} max={20} step={0.05} onChange={setCustomIn} fmt={(v) => `$${v}`} />
              <Slider label="Output $/MTok" value={customOut} min={0.1} max={80} step={0.1} onChange={setCustomOut} fmt={(v) => `$${v}`} />
            </div>
          )}
          <Slider label="Agent runs per day" value={runsPerDay} min={100} max={50000} step={100} onChange={setRuns} fmt={(v) => v.toLocaleString()} />
          <Slider label="Model calls (steps) per run" value={steps} min={1} max={40} step={1} onChange={setSteps} fmt={(v) => `${v}`} />
          <Slider
            label="Avg input tokens per call"
            value={inTok}
            min={1000}
            max={150000}
            step={1000}
            onChange={setInTok}
            fmt={(v) => `${(v / 1000).toFixed(0)}k`}
            hint="Average size of the whole context you send each step (it grows as the run goes on)."
          />
          <Slider label="Avg output tokens per call" value={outTok} min={50} max={8000} step={50} onChange={setOutTok} fmt={(v) => v.toLocaleString()} hint="Includes thinking tokens — they're billed as output." />
          <Slider label="Cache hit rate (share of input read from cache)" value={hit} min={0} max={95} step={5} onChange={setHit} fmt={(v) => `${v}%`} />
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={batch} onChange={(e) => setBatch(e.target.checked)} style={{ accentColor: '#6a4ce2' }} />
            Run through the Batch API (50% off, results within 24h)
          </label>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-accent-soft p-5">
            <div className="text-sm text-ink-soft">Estimated monthly bill</div>
            <div className="font-display text-4xl font-semibold text-ink">{money(r.total)}</div>
            <div className="mt-1 text-sm text-ink-soft">
              {money(r.perRun)} per run · {r.calls.toLocaleString()} model calls / month
            </div>
          </div>

          <div>
            <div className="mb-2 text-sm font-medium text-ink">Where the money goes</div>
            <div className="flex h-5 w-full overflow-hidden rounded-full bg-paper">
              {parts.map((p) => (
                <div key={p.k} style={{ width: `${(p.v / (r.total || 1)) * 100}%`, background: p.c, transition: 'width 300ms' }} title={p.k} />
              ))}
            </div>
            <div className="mt-2 space-y-1">
              {parts.map((p) => (
                <div key={p.k} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-ink-soft">
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: p.c }} />
                    {p.k}
                  </span>
                  <span className="font-mono text-ink">
                    {money(p.v)} <span className="text-muted">({((p.v / (r.total || 1)) * 100).toFixed(0)}%)</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-line p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-soft">Same traffic with no caching</span>
              <span className="font-mono text-ink">{money(r.noCache)}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-ink-soft">Caching saves you</span>
              <span className="font-mono font-semibold" style={{ color: 'var(--color-green)' }}>
                {money(saved)} ({r.noCache ? ((saved / r.noCache) * 100).toFixed(0) : 0}%)
              </span>
            </div>
          </div>
          <div className="text-xs leading-relaxed text-muted">
            Try this: set steps to 25 and watch the input share explode. Then crank the hit rate to 90%. Then switch Sonnet → Haiku. Which lever moved the bill most for <em>your</em> numbers?
          </div>
        </div>
      </div>
    </div>
  )
}
