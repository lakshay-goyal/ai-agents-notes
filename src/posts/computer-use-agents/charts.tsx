import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, SERIES, axisProps, gridProps, legendProps, tooltipProps } from '@/kit'

/* Screenshot rows are computed with Claude 5.x's formula ⌈w/28⌉ × ⌈h/28⌉. Text rows are typical sizes (illustrative). */
const tokenData = [
  { name: 'API response (JSON)', text: 300, image: 0 },
  { name: 'A11y tree, interactive only', text: 900, image: 0 },
  { name: 'Screenshot 1024×768', text: 0, image: 1036 },
  { name: 'Screenshot 1280×800', text: 0, image: 1334 },
  { name: 'Screenshot 1920×1080', text: 0, image: 2691 },
  { name: 'Full a11y tree, big page', text: 6000, image: 0 },
]

export function ObservationTokensChart() {
  return (
    <ChartCard
      title="What one look at the app costs, in input tokens"
      subtitle="Screenshot bars computed from ⌈width/28⌉ × ⌈height/28⌉ (Claude 5.x). Text bars are typical sizes, illustrative only."
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={tokenData} layout="vertical" margin={{ left: 40, right: 16 }}>
          <CartesianGrid {...gridProps} horizontal={false} vertical />
          <XAxis type="number" {...axisProps} />
          <YAxis type="category" dataKey="name" width={170} {...axisProps} />
          <Tooltip {...tooltipProps} formatter={(v) => [`${Number(v).toLocaleString()} tokens`]} />
          <Legend {...legendProps} />
          <Bar dataKey="text" name="text observation" stackId="a" fill={SERIES[0]} isAnimationActive={false} radius={[0, 4, 4, 0]} />
          <Bar dataKey="image" name="screenshot" stackId="a" fill={SERIES[1]} isAnimationActive={false} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* Illustrative per-step timings for one action, in seconds. Not measured. */
const latencyData = [
  { name: 'API call', model: 1.5, execute: 0.3, settle: 0, observe: 0.1 },
  { name: 'DOM / a11y agent', model: 2.5, execute: 0.3, settle: 0.6, observe: 0.4 },
  { name: 'Screenshot agent', model: 3.5, execute: 0.4, settle: 1.0, observe: 0.6 },
]

export function StepLatencyChart() {
  return (
    <ChartCard
      title="Where the seconds go in one step"
      subtitle="Illustrative, not measured: typical shapes for one action. Multiply by 20–60 steps for a real task."
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={latencyData}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="name" {...axisProps} />
          <YAxis {...axisProps} unit=" s" />
          <Tooltip {...tooltipProps} formatter={(v, n) => [`${v} s`, n]} />
          <Legend {...legendProps} />
          <Bar dataKey="model" name="model thinks" stackId="s" fill={SERIES[0]} isAnimationActive={false} />
          <Bar dataKey="execute" name="execute action" stackId="s" fill={SERIES[1]} isAnimationActive={false} />
          <Bar dataKey="settle" name="wait for UI to settle" stackId="s" fill={SERIES[2]} isAnimationActive={false} />
          <Bar dataKey="observe" name="capture + upload observation" stackId="s" fill={SERIES[3]} isAnimationActive={false} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* pass^k = p^k: probability that k independent attempts ALL succeed. Exact maths, not illustrative. */
const passK = Array.from({ length: 10 }, (_, i) => {
  const k = i + 1
  const row: Record<string, number> = { k }
  for (const p of [0.8, 0.9, 0.95, 0.99]) row[`p${Math.round(p * 100)}`] = +(100 * p ** k).toFixed(1)
  return row
})

export function PassKChart() {
  return (
    <ChartCard
      title="Why “works 90% of the time” isn’t good enough"
      subtitle="Chance that k runs in a row all succeed (pass^k = p^k), for four per-run success rates. Exact maths, assuming independent runs."
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={passK} margin={{ left: 0, right: 16 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="k" {...axisProps} label={{ value: 'runs in a row (k)', position: 'insideBottom', offset: -2, fontSize: 12 }} />
          <YAxis {...axisProps} unit="%" domain={[0, 100]} />
          <Tooltip {...tooltipProps} formatter={(v, n) => [`${v}%`, n]} labelFormatter={(k) => `k = ${k}`} />
          <Legend {...legendProps} />
          <Line dataKey="p99" name="99% per run" stroke={SERIES[0]} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="p95" name="95% per run" stroke={SERIES[1]} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="p90" name="90% per run" stroke={SERIES[2]} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="p80" name="80% per run" stroke={SERIES[3]} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* Illustrative: input tokens per request across a 40-step task. Not measured. */
const TOOLSET = 4500
const SYS = 1500
const growth = Array.from({ length: 40 }, (_, i) => {
  const n = i + 1
  const keepAll = SYS + TOOLSET + 1450 * n
  // compaction when the history passes ~45k: summary (~4k) + the turns since
  const sinceCompact = n <= 27 ? n : (n - 27) % 27
  const compacted = n <= 27 ? keepAll : SYS + TOOLSET + 4000 + 1450 * sinceCompact
  const treeFirst = SYS + TOOLSET + 650 * n + (n % 5 === 0 ? 1400 : 0)
  return { n, keepAll, compacted, treeFirst }
})

export function ContextGrowthChart() {
  return (
    <ChartCard
      title="How big each request gets over a 40-step task"
      subtitle="Illustrative, not measured: ~1,450 tokens per screenshot turn, ~650 per accessibility-tree turn with a screenshot every 5th step, compaction near 45k tokens."
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={growth} margin={{ left: 8, right: 16 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="n" {...axisProps} label={{ value: 'step', position: 'insideBottom', offset: -2, fontSize: 12 }} />
          <YAxis {...axisProps} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
          <Tooltip {...tooltipProps} formatter={(v, n) => [`${Number(v).toLocaleString()} tokens`, n]} labelFormatter={(n) => `step ${n}`} />
          <Legend {...legendProps} />
          <Line dataKey="keepAll" name="screenshots, keep everything" stroke={SERIES[0]} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="compacted" name="screenshots + compaction" stroke={SERIES[1]} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="treeFirst" name="accessibility tree first" stroke={SERIES[2]} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
