import { motion } from 'motion/react'

/** A tiny Gantt chart: sequential vs. parallel tool calls in one agent step. Illustrative timings. */
type Seg = { label: string; start: number; dur: number; kind: 'llm' | 'tool' }

const COLORS = { llm: '#6a4ce2', tool: '#257de0' }

const sequential: Seg[] = [
  { label: 'LLM: plan', start: 0, dur: 1.2, kind: 'llm' },
  { label: 'search_flights', start: 1.2, dur: 2.0, kind: 'tool' },
  { label: 'search_hotels', start: 3.2, dur: 1.5, kind: 'tool' },
  { label: 'get_weather', start: 4.7, dur: 2.5, kind: 'tool' },
  { label: 'LLM: answer', start: 7.2, dur: 1.5, kind: 'llm' },
]
const parallel: Seg[] = [
  { label: 'LLM: plan', start: 0, dur: 1.2, kind: 'llm' },
  { label: 'search_flights', start: 1.2, dur: 2.0, kind: 'tool' },
  { label: 'search_hotels', start: 1.2, dur: 1.5, kind: 'tool' },
  { label: 'get_weather', start: 1.2, dur: 2.5, kind: 'tool' },
  { label: 'LLM: answer', start: 3.7, dur: 1.5, kind: 'llm' },
]
const MAX = 9

function Lane({ title, segs, total }: { title: string; segs: Seg[]; total: number }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <div className="text-sm font-semibold text-ink">{title}</div>
        <div className="font-mono text-sm text-ink-soft">
          total <span className="font-semibold text-ink">{total.toFixed(1)}s</span>
        </div>
      </div>
      <div className="relative rounded-xl bg-paper p-2" style={{ height: segs.length * 30 + 8 }}>
        {segs.map((s, i) => (
          <motion.div
            key={i}
            initial={{ width: 0, opacity: 0 }}
            whileInView={{ width: `${(s.dur / MAX) * 100}%`, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: s.start * 0.12, duration: 0.5 }}
            className="absolute flex items-center overflow-hidden rounded-md px-2 text-[11.5px] font-medium whitespace-nowrap text-white"
            style={{ left: `calc(${(s.start / MAX) * 100}% + 4px)`, top: i * 30 + 6, height: 24, background: COLORS[s.kind] }}
          >
            {s.label} · {s.dur}s
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export function ParallelTimeline() {
  return (
    <div className="not-prose my-10 rounded-3xl border border-line bg-card p-6 shadow-soft">
      <div className="font-display text-lg font-semibold text-ink">⏱️ One agent step: three independent tool calls</div>
      <div className="mt-0.5 mb-5 text-sm text-muted">Illustrative timings. Purple = model call, blue = tool call.</div>
      <div className="space-y-6">
        <Lane title="🐢 Sequential (one tool per turn, or awaited one by one)" segs={sequential} total={8.7} />
        <Lane title="🐇 Parallel (model emits 3 tool calls at once, you run them concurrently)" segs={parallel} total={5.2} />
      </div>
      <div className="mt-4 text-sm text-ink-soft">
        Wall-clock drops from the <em>sum</em> of tool times to the <em>slowest</em> one — here 8.7s → 5.2s (−40%). Token cost barely changes; if the model
        would otherwise have needed an extra round-trip per tool, it drops too.
      </div>
    </div>
  )
}
