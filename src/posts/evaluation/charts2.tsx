import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartCard, SERIES, axisProps, gridProps, legendProps, tooltipProps } from '@/kit'

/* ── Contextual precision is rank-aware ─────────────────────────────────────────
   Weighted cumulative precision (the RAGAS / DeepEval formula):
     CP = (1 / #relevant) · Σ_k  (relevant chunks in top k / k) · r_k
   5 retrieved chunks, exactly 2 of them relevant, in different positions. */
function contextualPrecision(relevantPositions: number[], n = 5) {
  let hits = 0
  let sum = 0
  for (let k = 1; k <= n; k++) {
    if (relevantPositions.includes(k)) {
      hits += 1
      sum += hits / k
    }
  }
  return +(sum / relevantPositions.length).toFixed(2)
}

const cpData = [
  { where: '#1 and #2', pos: [1, 2] },
  { where: '#1 and #3', pos: [1, 3] },
  { where: '#2 and #4', pos: [2, 4] },
  { where: '#3 and #5', pos: [3, 5] },
  { where: '#4 and #5', pos: [4, 5] },
].map((d) => ({ where: d.where, 'contextual precision': contextualPrecision(d.pos), 'plain precision@5': 0.4 }))

export function ContextPrecisionChart() {
  return (
    <ChartCard
      title="Same two good chunks, five different scores"
      subtitle="5 chunks retrieved, 2 of them relevant. Plain precision@5 is 0.40 every time; contextual precision rewards ranking the good ones first. Computed with the weighted cumulative precision formula."
    >
      <ResponsiveContainer width="100%" height={270}>
        <BarChart data={cpData} margin={{ top: 18, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="where" {...axisProps} />
          <YAxis {...axisProps} domain={[0, 1]} />
          <Tooltip {...tooltipProps} />
          <Legend {...legendProps} />
          <Bar dataKey="contextual precision" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="contextual precision" position="top" fontSize={12} />
          </Bar>
          <Bar dataKey="plain precision@5" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Regression noise band (illustrative) ───────────────────────────────────── */
const noise = [
  { run: 'base 1', score: 85.6 },
  { run: 'base 2', score: 84.8 },
  { run: 'base 3', score: 85.9 },
  { run: 'base 4', score: 85.1 },
  { run: 'base 5', score: 84.6 },
  { run: 'base 6', score: 85.4 },
  { run: 'cand A', score: 84.7 },
  { run: 'cand B', score: 82.9 },
]

export function NoiseBandChart() {
  return (
    <ChartCard
      title="Is that drop real, or just the judge wobbling?"
      subtitle="Six identical re-runs of the baseline (mean 85.2, σ ≈ 0.5) set a ±2σ ≈ ±1.0 band. Candidate A (84.7) sits inside it: flat. Candidate B (82.9) falls below: a regression. Illustrative numbers."
    >
      <ResponsiveContainer width="100%" height={270}>
        <LineChart data={noise} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="run" {...axisProps} />
          <YAxis {...axisProps} domain={[82, 87]} />
          <Tooltip {...tooltipProps} />
          <ReferenceArea y1={84.2} y2={86.2} fill={SERIES[2]} fillOpacity={0.12} />
          <ReferenceLine y={85.2} stroke={SERIES[2]} strokeDasharray="4 4" label={{ value: 'baseline mean ± 2σ', fill: '#666', fontSize: 12, position: 'insideTopLeft' }} />
          <Line dataKey="score" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Same model, same benchmark, different run configs (illustrative) ───────── */
const configs = [
  { config: '0-shot, direct', score: 71 },
  { config: '8-shot, direct', score: 76 },
  { config: '0-shot, CoT', score: 85 },
  { config: '8-shot, CoT', score: 87 },
  { config: 'CoT, maj@8', score: 92 },
]

export function RunConfigChart() {
  return (
    <ChartCard
      title="One model, one benchmark, five headline numbers"
      subtitle="How the run configuration alone moves a maths-benchmark score. Illustrative shape, not a measured model: CoT and majority voting typically add many points."
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={configs} margin={{ top: 18, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="config" {...axisProps} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Bar dataKey="score" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="score" position="top" fontSize={12} formatter={(v) => `${v}%`} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Latency: mean hides the tail (illustrative) ────────────────────────────── */
const latency = [
  { stat: 'mean', retrieval: 0.6, generation: 2.3 },
  { stat: 'P50', retrieval: 0.5, generation: 2.0 },
  { stat: 'P95', retrieval: 1.1, generation: 4.2 },
  { stat: 'P99', retrieval: 2.4, generation: 6.9 },
]

export function LatencyBreakdownChart() {
  return (
    <ChartCard
      title="Where do the seconds go?"
      subtitle="End-to-end latency of a RAG agent, split into retrieval and generation, after discarding warm-ups and repeating each question 5×. Illustrative numbers."
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={latency} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="stat" {...axisProps} />
          <YAxis {...axisProps} unit=" s" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v} s`} />
          <Legend {...legendProps} />
          <Bar dataKey="retrieval" stackId="a" fill={SERIES[0]} />
          <Bar dataKey="generation" stackId="a" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Model selection: board rank vs your eval (illustrative) ────────────────── */
const selection = [
  { model: 'Model A', 'leaderboard score': 78, 'your custom eval': 71 },
  { model: 'Model B', 'leaderboard score': 74, 'your custom eval': 58 },
  { model: 'Model C', 'leaderboard score': 71, 'your custom eval': 80 },
  { model: 'Model D', 'leaderboard score': 69, 'your custom eval': 74 },
]

export function BoardVsCustomChart() {
  return (
    <ChartCard
      title="The board shortlists. Your eval decides."
      subtitle="Four shortlisted models: a general coding leaderboard vs a 60-question text-to-SQL eval built from your own schema. Illustrative numbers, but a very common pattern."
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={selection} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="model" {...axisProps} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="leaderboard score" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
          <Bar dataKey="your custom eval" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
