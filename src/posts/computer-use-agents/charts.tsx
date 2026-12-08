import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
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
