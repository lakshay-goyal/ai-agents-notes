import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, SERIES, axisProps, gridProps, legendProps, tooltipProps } from '@/kit'

/* pass@k vs pass^k for an agent that succeeds 80% of the time per trial */
const P = 0.8
const passK = Array.from({ length: 10 }, (_, i) => {
  const k = i + 1
  return {
    k: `k=${k}`,
    'pass@k (at least one success)': +(100 * (1 - Math.pow(1 - P, k))).toFixed(1),
    'pass^k (all k succeed)': +(100 * Math.pow(P, k)).toFixed(1),
  }
})

export function PassKChart() {
  return (
    <ChartCard
      title="Same agent, two very different stories"
      subtitle="An agent that succeeds 80% of the time per attempt (independent trials). pass@k = 1 − 0.2ᵏ; pass^k = 0.8ᵏ. Computed, not measured."
    >
      <ResponsiveContainer width="100%" height={290}>
        <LineChart data={passK} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="k" {...axisProps} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Line dataKey="pass@k (at least one success)" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} />
          <Line dataKey="pass^k (all k succeed)" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* 95% confidence interval half-width for a pass rate of ~70% at different dataset sizes */
const ci = [20, 50, 100, 200, 500, 1000].map((n) => ({
  n: `${n} tasks`,
  '± points (95% CI)': +(1.96 * Math.sqrt((0.7 * 0.3) / n) * 100).toFixed(1),
}))

export function DatasetSizeChart() {
  return (
    <ChartCard
      title="How wobbly is your score?"
      subtitle="95% confidence interval (± percentage points) around a measured 70% pass rate, one trial per task. Computed with the normal approximation."
    >
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={ci} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="n" {...axisProps} />
          <YAxis {...axisProps} unit=" pt" />
          <Tooltip {...tooltipProps} formatter={(v) => `± ${v} points`} />
          <Bar dataKey="± points (95% CI)" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* online judge pass-rate drifting after an upstream change (illustrative) */
const drift = [
  { week: 'W1', online: 91, offline: 93 },
  { week: 'W2', online: 92, offline: 93 },
  { week: 'W3', online: 90, offline: 94 },
  { week: 'W4', online: 91, offline: 94 },
  { week: 'W5', online: 84, offline: 94 },
  { week: 'W6', online: 79, offline: 93 },
  { week: 'W7', online: 80, offline: 94 },
  { week: 'W8', online: 89, offline: 95 },
]

export function DriftChart() {
  return (
    <ChartCard
      title="Drift: offline says “fine”, production says “not fine”"
      subtitle="Illustrative. Weekly pass rate (%) from an online LLM judge on sampled production traces vs the offline regression suite. In W5 users started asking about a new product line the dataset didn’t cover."
    >
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={drift} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="week" {...axisProps} />
          <YAxis {...axisProps} domain={[70, 100]} unit="%" />
          <Tooltip {...tooltipProps} />
          <Legend {...legendProps} />
          <ReferenceLine y={85} stroke={SERIES[7]} strokeDasharray="4 4" label={{ value: 'alert threshold', fill: '#666', fontSize: 12, position: 'insideBottomLeft' }} />
          <Line dataKey="online" name="Online judge (prod sample)" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} />
          <Line dataKey="offline" name="Offline regression suite" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* judge/human agreement improving over rubric iterations (illustrative) */
const calib = [
  { round: 'v1 rubric', TPR: 96, TNR: 58 },
  { round: 'v2: binary + examples', TPR: 94, TNR: 77 },
  { round: 'v3: + reasoning first', TPR: 93, TNR: 86 },
  { round: 'v4: + UNKNOWN option', TPR: 94, TNR: 92 },
]

export function CalibrationChart() {
  return (
    <ChartCard
      title="Calibrating a judge against human labels"
      subtitle="Illustrative. % agreement with an expert on ~100 labelled traces. Early judges are usually too lenient: high TPR, poor TNR (they wave failures through)."
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={calib} barGap={3} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="round" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} />
          <Legend {...legendProps} />
          <Bar dataKey="TPR" name="TPR: agrees on real passes" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
          <Bar dataKey="TNR" name="TNR: agrees on real failures" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
