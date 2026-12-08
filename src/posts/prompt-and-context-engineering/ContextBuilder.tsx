import { useState } from 'react'
import { IsoBlock, IsoLabel, IsoOrb, IsoPlatform, IsoScene, IsoConnector } from '@/kit'

/* -------------------------------------------------------------------------- */
/*  Interactive "pack the context backpack" widget                            */
/*  Toggle each kind of context between options and watch the token budget.  */
/* -------------------------------------------------------------------------- */

type Option = { name: string; k: number; hint: string; heavy?: boolean }
type Piece = { id: string; icon: string; label: string; color: string; options: Option[]; start: number }

const PIECES: Piece[] = [
  {
    id: 'system',
    icon: '🧾',
    label: 'System prompt',
    color: '#7b61ea',
    start: 1,
    options: [
      { name: 'None', k: 0, hint: 'The model has no idea who it is or what “good” looks like.' },
      { name: 'Lean, sectioned', k: 1.5, hint: 'Role, goal, rules, output format — at the right altitude.' },
      { name: 'Wall of rules', k: 12, hint: 'Every edge case ever seen, written as an if/else rule.', heavy: true },
    ],
  },
  {
    id: 'tools',
    icon: '🛠️',
    label: 'Tool definitions',
    color: '#3b8ee6',
    start: 1,
    options: [
      { name: 'None', k: 0, hint: 'No hands — the agent can only talk.' },
      { name: '8 focused tools', k: 4, hint: 'A small, non-overlapping toolset.' },
      { name: 'Tool search', k: 2, hint: 'Only a search tool + the 3–5 tools it discovers are loaded.' },
      { name: 'All 90 MCP tools', k: 70, hint: 'Every tool from five MCP servers, loaded up-front.', heavy: true },
    ],
  },
  {
    id: 'examples',
    icon: '🎯',
    label: 'Few-shot examples',
    color: '#ee86b2',
    start: 1,
    options: [
      { name: 'None', k: 0, hint: 'Fine for simple tasks; risky for tricky formats.' },
      { name: '3 diverse examples', k: 2.5, hint: 'Canonical examples — “pictures worth a thousand words”.' },
      { name: '40 examples', k: 30, hint: 'A laundry list of edge cases. Costly and the model over-copies them.', heavy: true },
    ],
  },
  {
    id: 'docs',
    icon: '📚',
    label: 'Retrieved docs',
    color: '#14bf9b',
    start: 1,
    options: [
      { name: 'None', k: 0, hint: 'The model must answer from memory — hello hallucinations.' },
      { name: 'Top-5 chunks', k: 4, hint: 'Just the passages that matter (see the RAG chapter).' },
      { name: 'Whole manual', k: 250, hint: 'All 600 pages pasted in “just in case”.', heavy: true },
    ],
  },
  {
    id: 'history',
    icon: '💬',
    label: 'Conversation history',
    color: '#f4b41a',
    start: 1,
    options: [
      { name: 'New chat', k: 0, hint: 'Fresh start, nothing to remember.' },
      { name: 'Compacted summary', k: 5, hint: 'Older turns summarised; recent turns kept verbatim.' },
      { name: 'All 80 turns, raw', k: 120, hint: 'Every message since breakfast.', heavy: true },
    ],
  },
  {
    id: 'results',
    icon: '📦',
    label: 'Tool results',
    color: '#f47c3c',
    start: 2,
    options: [
      { name: 'None yet', k: 0, hint: 'First turn — no tools have run.' },
      { name: 'Old results cleared', k: 3, hint: 'Only recent results kept; stale ones replaced by a stub.' },
      { name: 'Raw JSON dumps', k: 90, hint: 'Every API response, every field, every page.', heavy: true },
    ],
  },
  {
    id: 'memory',
    icon: '🗒️',
    label: 'Memory / notes',
    color: '#8a8fa3',
    start: 1,
    options: [
      { name: 'None', k: 0, hint: 'No long-term memory.' },
      { name: 'NOTES.md', k: 1.5, hint: 'A short scratchpad the agent maintains itself.' },
    ],
  },
]

const QUESTION_K = 0.3
const WINDOW_K = 1000 // 1M-token window (current Claude models)
const PRICE_PER_M = 4 // $ per 1M input tokens, Claude Opus 5.5 (uncached)

function fmtK(k: number) {
  if (k === 0) return '0'
  if (k < 1) return `${Math.round(k * 1000)}`
  return k >= 100 ? `${Math.round(k)}K` : `${+k.toFixed(1)}K`
}

/** visual height of a slab for a given token count (sqrt so small things stay visible) */
const slabH = (k: number) => (k <= 0 ? 0 : 0.14 + 0.15 * Math.sqrt(k))

export function ContextBuilder() {
  const [sel, setSel] = useState<Record<string, number>>(() => Object.fromEntries(PIECES.map((p) => [p.id, p.start])))

  const chosen = PIECES.map((p) => ({ p, o: p.options[sel[p.id]] }))
  const totalK = chosen.reduce((s, c) => s + c.o.k, 0) + QUESTION_K
  const heavy = chosen.filter((c) => c.o.heavy)
  const pct = Math.min(100, (totalK / WINDOW_K) * 100)
  const cost = (totalK * 1000 * PRICE_PER_M) / 1_000_000

  // zone for the verdict
  const zone = totalK < 2 ? 'thin' : totalK <= 60 ? 'sharp' : totalK <= 250 ? 'foggy' : 'rot'
  const zoneStyle = {
    thin: { c: '#257de0', t: 'Too thin 🥶', d: 'The model barely knows anything about the task. Add instructions, tools or knowledge.' },
    sharp: { c: '#008a17', t: 'Lean & high-signal 🎯', d: 'Small enough for sharp attention, cheap to run, and fast. This is the sweet spot.' },
    foggy: { c: '#d28e05', t: 'Getting foggy 🌫️', d: 'It still fits — but details in the middle start getting missed and every call costs more.' },
    rot: { c: '#ec4647', t: 'Context rot zone 🧟', d: 'It technically fits in a 1M window, but recall degrades, latency climbs and each call is expensive.' },
  }[zone]

  // build the iso stack
  let z = 0.25
  const rawTotal = chosen.reduce((s, c) => s + slabH(c.o.k), 0) + slabH(QUESTION_K)
  const MAX_STACK = 6.2
  const squash = rawTotal > MAX_STACK ? MAX_STACK / rawTotal : 1
  const slabs = [...chosen.map((c) => ({ id: c.p.id, k: c.o.k, color: c.p.color, label: c.p.label })), { id: 'q', k: QUESTION_K, color: '#3d3a4b', label: 'Question' }]
    .filter((s) => s.k > 0)
    .map((s) => {
      const h = slabH(s.k) * squash
      const out = { ...s, z, h }
      z += h
      return out
    })
  const GLASS_H = 3.4

  return (
    <div className="not-prose my-10 overflow-hidden rounded-3xl border border-line bg-card shadow-soft">
      <div className="border-b border-line px-6 pt-5 pb-3">
        <div className="font-display text-lg font-semibold text-ink">🎒 Pack the context backpack</div>
        <div className="mt-0.5 text-sm text-muted">Pick what goes into the model’s context for one call of a support agent. Token counts are illustrative but realistic.</div>
      </div>

      <div className="grid gap-0 lg:grid-cols-[1.05fr_1fr]">
        {/* controls */}
        <div className="space-y-3 border-line p-5 lg:border-r">
          {PIECES.map((p) => (
            <div key={p.id}>
              <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-ink">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                {p.icon} {p.label}
                <span className="ml-auto font-mono text-xs font-normal text-muted">{fmtK(p.options[sel[p.id]].k)} tok</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.options.map((o, i) => {
                  const on = sel[p.id] === i
                  return (
                    <button
                      key={o.name}
                      onClick={() => setSel({ ...sel, [p.id]: i })}
                      title={o.hint}
                      className={`rounded-full border px-2.5 py-1 text-xs transition ${
                        on
                          ? o.heavy
                            ? 'border-red bg-red-soft font-semibold text-red'
                            : 'border-accent bg-accent-soft font-semibold text-accent'
                          : 'border-line bg-paper text-ink-soft hover:border-line-strong'
                      }`}
                    >
                      {o.name}
                    </button>
                  )
                })}
              </div>
              <div className="mt-1 text-xs text-muted">{p.options[sel[p.id]].hint}</div>
            </div>
          ))}
          <div className="text-xs text-muted">➕ The user’s question itself: ~300 tokens (always included).</div>
        </div>

        {/* visual */}
        <div className="flex flex-col p-5">
          <div className="paper-dots rounded-2xl">
            <IsoScene unit={34} maxHeight={330} label="A glass box representing the context window, filled with stacked slabs, one per kind of context">
              <IsoPlatform x={0} y={0} w={6.2} d={3.6} />
              {slabs.map((s) => (
                <IsoBlock key={s.id} x={0.75} y={0.75} z={s.z} w={2.1} d={2.1} h={s.h} color={s.color} labelPos="none" />
              ))}
              {/* a wire-frame "backpack" so the slabs keep their true colours */}
              {[
                [0.55, 0.55],
                [2.9, 0.55],
                [0.55, 2.9],
                [2.9, 2.9],
              ].map(([px, py]) => (
                <IsoBlock key={`${px}-${py}`} x={px} y={py} z={0.25} w={0.08} d={0.08} h={GLASS_H} color="ink" labelPos="none" shine={false} />
              ))}
              <IsoBlock x={0.55} y={0.55} z={GLASS_H + 0.25} w={2.43} d={0.08} h={0.08} color="ink" labelPos="none" shine={false} />
              <IsoBlock x={0.55} y={0.55} z={GLASS_H + 0.25} w={0.08} d={2.43} h={0.08} color="ink" labelPos="none" shine={false} />
              <IsoBlock x={0.55} y={2.9} z={GLASS_H + 0.25} w={2.43} d={0.08} h={0.08} color="ink" labelPos="none" shine={false} layer={1} />
              <IsoBlock x={2.9} y={0.55} z={GLASS_H + 0.25} w={0.08} d={2.43} h={0.08} color="ink" labelPos="none" shine={false} layer={1} />
              <IsoConnector from={[3.1, 1.8, 0.9]} to={[4.6, 1.8, 0.9]} color="violet" packets={2} dim={slabs.length === 0} />
              <IsoOrb x={5.2} y={1.8} z={0.6} r={0.45} icon="🧠" label="LLM" />
              <IsoLabel x={1.8} y={1.8} z={7.1} text={zone === 'rot' ? '⚠️ overflowing!' : zone === 'foggy' ? '😮‍💨 getting heavy…' : zone === 'thin' ? '🪶 nearly empty' : '✨ room to think'} variant={zone === 'rot' ? 'dark' : 'pill'} layer={6} />
            </IsoScene>
          </div>
          <div className="mt-2 text-center text-xs text-muted">Wire frame = the context window · each slab = one kind of context (height grows with tokens)</div>

          {/* budget bar */}
          <div className="mt-4">
            <div className="mb-1 flex items-baseline justify-between text-sm">
              <span className="font-semibold text-ink">Total: {fmtK(totalK)} tokens</span>
              <span className="text-muted">of a 1M-token window</span>
            </div>
            <div className="relative h-4 w-full overflow-hidden rounded-full bg-paper ring-1 ring-line">
              {/* zones */}
              <div className="absolute inset-y-0 left-0 bg-green-soft" style={{ width: '6%' }} />
              <div className="absolute inset-y-0 bg-yellow-soft" style={{ left: '6%', width: '19%' }} />
              <div className="absolute inset-y-0 bg-red-soft" style={{ left: '25%', right: 0 }} />
              {/* stacked fill */}
              <div className="absolute inset-y-0 left-0 flex" style={{ width: `${pct}%`, transition: 'width 400ms ease' }}>
                {chosen
                  .filter((c) => c.o.k > 0)
                  .map((c) => (
                    <div key={c.p.id} title={`${c.p.label}: ${fmtK(c.o.k)}`} style={{ width: `${(c.o.k / totalK) * 100}%`, background: c.p.color }} />
                  ))}
              </div>
            </div>
            <div className="relative mt-1 h-3 font-mono text-[10px] text-muted">
              <span className="absolute -translate-x-1/2" style={{ left: '6%' }}>60K</span>
              <span className="absolute -translate-x-1/2" style={{ left: '25%' }}>250K</span>
              <span className="absolute right-0">1M</span>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border p-3" style={{ borderColor: zoneStyle.c + '55', background: zoneStyle.c + '10' }}>
            <div className="font-semibold" style={{ color: zoneStyle.c }}>
              {zoneStyle.t}
            </div>
            <div className="text-sm text-ink-soft">{zoneStyle.d}</div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
              <span>
                💸 ≈ <b className="text-ink">${cost.toFixed(cost < 0.1 ? 3 : 2)}</b> input cost per call (Opus 5.5, uncached)
              </span>
              <span>
                🔁 × 30 agent steps ≈ <b className="text-ink">${(cost * 30).toFixed(2)}</b>
              </span>
            </div>
            {heavy.length > 0 && (
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-ink-soft">
                {heavy.map((h) => (
                  <li key={h.p.id}>
                    <b>{h.p.label}</b>: {FIXES[h.p.id]}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const FIXES: Record<string, string> = {
  system: 'move edge cases into a few examples and keep principles in the prompt.',
  tools: 'use tool search / deferred loading, or split work across sub-agents.',
  examples: 'keep 3–5 diverse, canonical examples.',
  docs: 'retrieve the top few chunks just-in-time (RAG) instead of pasting everything.',
  history: 'compact older turns into a summary; keep the last few verbatim.',
  results: 'clear stale tool results and make tools return concise, paginated output.',
}
