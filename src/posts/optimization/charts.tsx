import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { ChartCard, SERIES, axisProps, gridProps, legendProps, tooltipProps } from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. Tokens per step grow over an agent loop (illustrative)                  */
/* -------------------------------------------------------------------------- */

// A typical tool-using loop: a 6k-token prefix (system + tools), and every step
// adds ~2.5k tokens (the model's tool call + the tool result) to the history.
const PREFIX = 6000
const PER_STEP = 2500
const loopData = Array.from({ length: 12 }, (_, i) => {
  const step = i + 1
  const resent = PREFIX + PER_STEP * i // everything from before, sent again
  return { step: `#${step}`, resent, fresh: PER_STEP }
})

export function TokensPerStepChart() {
  return (
    <ChartCard
      title="Input tokens sent on each step of one agent run"
      subtitle="Illustrative: 6k-token system prompt + tools, ~2.5k new tokens per step (tool call + tool result)"
      caption="Each bar is ONE model call. The orange slice is genuinely new; the blue part is old context re-sent because the API is stateless. Step 12 alone sends ~36k tokens."
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={loopData} barCategoryGap={6}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="step" {...axisProps} />
          <YAxis {...axisProps} tickFormatter={(v: number) => `${v / 1000}k`} />
          <Tooltip {...tooltipProps} formatter={(v) => `${Number(v).toLocaleString()} tokens`} />
          <Legend {...legendProps} />
          <Bar dataKey="resent" name="Re-sent history (cacheable)" stackId="a" fill={SERIES[0]} isAnimationActive={false} />
          <Bar dataKey="fresh" name="New this step" stackId="a" fill={SERIES[1]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Cumulative cost of the run, with vs. without caching                    */
/* -------------------------------------------------------------------------- */

// Sonnet 5.5 list prices: $2 / MTok input, cache read 0.05x ($0.10), 5-min write 1.25x ($2.50), $10 / MTok output.
const IN = 2 / 1e6
const OUT = 10 / 1e6
const READ = 0.1 / 1e6
const WRITE = 2.5 / 1e6
const OUT_PER_STEP = 400

export const cumulativeData = (() => {
  let noCache = 0
  let cache = 0
  return loopData.map((d, i) => {
    noCache += (d.resent + d.fresh) * IN + OUT_PER_STEP * OUT
    // with caching: the re-sent part is a cache read (except step 1 where it's written),
    // the new part gets written to cache for the next step
    const readTokens = i === 0 ? 0 : d.resent
    const writeTokens = i === 0 ? d.resent + d.fresh : d.fresh
    cache += readTokens * READ + writeTokens * WRITE + OUT_PER_STEP * OUT
    return { step: d.step, noCache: +noCache.toFixed(4), cache: +cache.toFixed(4) }
  })
})()

export function CumulativeCostChart() {
  return (
    <ChartCard
      title="Running cost of that same 12-step run"
      subtitle="Illustrative, priced at Claude Sonnet 5.5 list rates ($2 in / $10 out per MTok, cache reads $0.10, 5-min writes $2.50)"
      caption="Without caching the curve bends upward (roughly quadratic in the number of steps). With caching, old context is re-billed at a twentieth of the price."
    >
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={cumulativeData}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="step" {...axisProps} />
          <YAxis {...axisProps} tickFormatter={(v: number) => `$${v.toFixed(2)}`} />
          <Tooltip {...tooltipProps} formatter={(v) => `$${Number(v).toFixed(3)}`} />
          <Legend {...legendProps} />
          <Line dataKey="noCache" name="No caching" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
          <Line dataKey="cache" name="Prompt caching" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Quality–cost Pareto (illustrative)                                      */
/* -------------------------------------------------------------------------- */

const singles = [
  { name: 'Small model, low effort', cost: 0.004, score: 58 },
  { name: 'Small model, high effort', cost: 0.009, score: 66 },
  { name: 'Mid model, low effort', cost: 0.03, score: 74 },
  { name: 'Mid model, high effort', cost: 0.07, score: 82 },
  { name: 'Big model, medium effort', cost: 0.14, score: 86 },
  { name: 'Big model, max effort', cost: 0.42, score: 88 },
  { name: 'Mid model, no caching', cost: 0.16, score: 82 },
]
const tuned = [
  { name: 'Cascade: small → mid', cost: 0.022, score: 79 },
  { name: 'Cascade: small → big', cost: 0.035, score: 84 },
  { name: 'Distilled small model', cost: 0.006, score: 76 },
]
const frontier = [
  { name: 'frontier', cost: 0.004, score: 58 },
  { name: 'frontier', cost: 0.006, score: 76 },
  { name: 'frontier', cost: 0.022, score: 79 },
  { name: 'frontier', cost: 0.035, score: 84 },
  { name: 'frontier', cost: 0.14, score: 86 },
  { name: 'frontier', cost: 0.42, score: 88 },
]

type Pt = { name: string; cost: number; score: number }
function PtTip({ active, payload }: { active?: boolean; payload?: { payload: Pt }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  if (p.name === 'frontier') return null
  return (
    <div style={{ ...tooltipProps.contentStyle, background: '#fff', padding: '8px 12px' }}>
      <div style={{ fontWeight: 600 }}>{p.name}</div>
      <div style={{ color: '#666' }}>
        ${p.cost.toFixed(3)} / task · {p.score}% success
      </div>
    </div>
  )
}

export function ParetoChart() {
  return (
    <ChartCard
      title="Quality vs. cost: every config is a dot"
      subtitle="Illustrative numbers — x is cost per completed task (log scale), y is eval success rate"
      caption="Points on the dashed frontier are 'efficient': nothing else is both cheaper AND better. Anything below-right of it (e.g. the uncached mid model) is pure waste."
    >
      <ResponsiveContainer width="100%" height={320}>
        <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis
            type="number"
            dataKey="cost"
            scale="log"
            domain={[0.003, 0.6]}
            ticks={[0.004, 0.01, 0.03, 0.1, 0.3]}
            tickFormatter={(v: number) => `$${v}`}
            {...axisProps}
          />
          <YAxis type="number" dataKey="score" domain={[50, 95]} tickFormatter={(v: number) => `${v}%`} {...axisProps} />
          <ZAxis range={[90, 90]} />
          <Tooltip content={<PtTip />} cursor={{ strokeDasharray: '3 3' }} />
          <Legend {...legendProps} />
          <Scatter name="Single model (effort varies)" data={singles} fill={SERIES[0]} isAnimationActive={false} />
          <Scatter name="Cascades & distilled" data={tuned} fill={SERIES[1]} isAnimationActive={false} />
          <Scatter
            name="Pareto frontier"
            data={frontier}
            fill={SERIES[2]}
            line={{ stroke: SERIES[2], strokeWidth: 2, strokeDasharray: '5 5' }}
            shape={() => <g />}
            legendType="line"
            isAnimationActive={false}
          />
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
