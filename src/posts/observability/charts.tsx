import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, SERIES, axisProps, gridProps, legendProps, tooltipProps } from '@/kit'

const latency = [
  { span: 'whole run', p50: 6.8, p95: 19.5 },
  { span: 'LLM call', p50: 1.6, p95: 4.2 },
  { span: 'search_kb', p50: 0.7, p95: 1.3 },
  { span: 'get_order', p50: 0.4, p95: 5.0 },
  { span: 'guardrails', p50: 0.15, p95: 0.4 },
]

export function LatencyChart() {
  return (
    <ChartCard title="Latency by span type" subtitle="Illustrative. Seconds, p50 vs p95 over the last 24 h. The p95 of get_order sits exactly at its 5 s timeout — a red flag.">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={latency} barGap={2} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="span" {...axisProps} />
          <YAxis {...axisProps} unit=" s" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v} s`} />
          <Legend {...legendProps} />
          <Bar dataKey="p50" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
          <Bar dataKey="p95" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

const days = ['Nov 24', 'Nov 25', 'Nov 26', 'Nov 27', 'Nov 28', 'Nov 29', 'Nov 30', 'Dec 1', 'Dec 2', 'Dec 3', 'Dec 4', 'Dec 5', 'Dec 6', 'Dec 7']
const costP50 = [2.1, 2.0, 2.2, 2.1, 2.0, 2.1, 2.2, 2.1, 3.4, 3.5, 3.3, 2.2, 2.1, 2.0]
const costP95 = [6.0, 6.2, 5.9, 6.4, 6.1, 6.0, 6.3, 6.2, 11.8, 12.4, 11.9, 6.5, 6.1, 6.0]
const cost = days.map((d, i) => ({ day: d, p50: costP50[i], p95: costP95[i] }))

export function CostChart() {
  return (
    <ChartCard
      title="Cost per task (cents)"
      subtitle="Illustrative. On Dec 2 a prompt change stopped prompt-caching from hitting: cost per task jumped ~60% until it was rolled back on Dec 5."
    >
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={cost} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="day" {...axisProps} interval={1} />
          <YAxis {...axisProps} unit="¢" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}¢`} />
          <Legend {...legendProps} />
          <Line dataKey="p50" name="p50 cost / task" stroke={SERIES[0]} strokeWidth={2} dot={false} />
          <Line dataKey="p95" name="p95 cost / task" stroke={SERIES[1]} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

const toolErr = [1.1, 1.3, 1.0, 1.2, 1.4, 1.1, 1.2, 1.3, 1.2, 1.1, 4.8, 7.9, 2.0, 1.2]
const llmErr = [0.3, 0.2, 0.4, 0.3, 0.3, 0.6, 0.3, 0.2, 0.3, 0.4, 0.3, 0.3, 0.2, 0.3]
const errs = days.map((d, i) => ({ day: d, tool: toolErr[i], llm: llmErr[i] }))

export function ErrorChart() {
  return (
    <ChartCard title="Error rates (%)" subtitle="Illustrative. Tool-call failures vs LLM API errors (429/5xx). On Dec 4–5 the orders API degraded; an alert at 5% fired.">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={errs} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="day" {...axisProps} interval={1} />
          <YAxis {...axisProps} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <ReferenceLine y={5} stroke={SERIES[7]} strokeDasharray="4 4" label={{ value: 'alert: 5%', fill: '#666', fontSize: 12, position: 'insideTopLeft' }} />
          <Line dataKey="tool" name="tool-call error rate" stroke={SERIES[0]} strokeWidth={2} dot={false} />
          <Line dataKey="llm" name="LLM API error rate" stroke={SERIES[1]} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

const loops = [
  { steps: '1', runs: 310 },
  { steps: '2', runs: 1240 },
  { steps: '3', runs: 980 },
  { steps: '4', runs: 520 },
  { steps: '5', runs: 260 },
  { steps: '6', runs: 120 },
  { steps: '7', runs: 70 },
  { steps: '8', runs: 41 },
  { steps: '9', runs: 25 },
  { steps: '10', runs: 18 },
  { steps: '11', runs: 14 },
  { steps: '12 (max)', runs: 63 },
]

export function LoopChart() {
  return (
    <ChartCard
      title="Loop length: LLM calls per run"
      subtitle="Illustrative. Distribution of app.agent.steps over 3,661 runs. Most finish in 2–3 steps; the spike at 12 is runs hitting max_steps — read those traces first."
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={loops} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="steps" {...axisProps} />
          <YAxis {...axisProps} />
          <Tooltip {...tooltipProps} />
          <Bar dataKey="runs" name="runs" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
