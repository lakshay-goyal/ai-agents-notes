import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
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

/* failure taxonomy after axial coding (illustrative) */
const taxonomy = [
  { cat: 'Wrong refund amount', n: 23 },
  { cat: 'Didn’t ask for order #', n: 17 },
  { cat: 'Looped on search_kb', n: 11 },
  { cat: 'Over-promised (policy)', n: 8 },
  { cat: 'Stale tool data trusted', n: 5 },
  { cat: 'Tone too robotic', n: 3 },
]

export function TaxonomyChart() {
  return (
    <ChartCard
      title="What error analysis gives you: a ranked list of real failure modes"
      subtitle="Illustrative. 67 failures found while reading 120 production traces, grouped into categories (axial coding) and counted. Fix and eval the top bars first."
    >
      <ResponsiveContainer width="100%" height={270}>
        <BarChart data={taxonomy} layout="vertical" margin={{ top: 4, right: 36, left: 12, bottom: 0 }}>
          <CartesianGrid {...gridProps} horizontal={false} vertical />
          <XAxis type="number" {...axisProps} />
          <YAxis type="category" dataKey="cat" width={190} {...axisProps} />
          <Tooltip {...tooltipProps} formatter={(v) => `${v} traces`} />
          <Bar dataKey="n" name="failing traces" fill={SERIES[0]} radius={[0, 4, 4, 0]}>
            <LabelList dataKey="n" position="right" fontSize={11} fill="#666" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* tool search: Anthropic's published numbers (Nov 2025) */
const toolSearch = [
  { model: 'Claude Opus 4', before: 49, after: 74 },
  { model: 'Claude Opus 4.5', before: 79.5, after: 88.1 },
]

export function ToolSearchChart() {
  return (
    <ChartCard
      title="Loading fewer tools made tool selection MORE accurate"
      subtitle="Accuracy (%) on Anthropic’s internal MCP tool-use evals with all tool definitions loaded up front vs loaded on demand via the Tool Search Tool. Source: Anthropic, “Introducing advanced tool use” (Nov 2025)."
    >
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={toolSearch} layout="vertical" barGap={3} margin={{ top: 4, right: 40, left: 20, bottom: 0 }}>
          <CartesianGrid {...gridProps} horizontal={false} vertical />
          <XAxis type="number" domain={[0, 100]} unit="%" {...axisProps} />
          <YAxis type="category" dataKey="model" width={120} {...axisProps} />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="before" name="All tools loaded" fill={SERIES[0]} radius={[0, 4, 4, 0]}>
            <LabelList dataKey="before" position="right" fontSize={11} fill="#666" />
          </Bar>
          <Bar dataKey="after" name="Tool search (lazy-loaded)" fill={SERIES[1]} radius={[0, 4, 4, 0]}>
            <LabelList dataKey="after" position="right" fontSize={11} fill="#666" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* quality vs cost frontier of candidate configs (illustrative) */
const pareto = [
  { cfg: 'haiku-5-5', cost: 0.6, score: 78 },
  { cfg: 'haiku + verifier', cost: 1.1, score: 85 },
  { cfg: 'sonnet-5-5', cost: 2.2, score: 89 },
  { cfg: 'sonnet + tool search', cost: 1.5, score: 90, right: true },
  { cfg: 'opus-5-5', cost: 7.5, score: 92 },
  { cfg: 'opus high effort', cost: 14, score: 92.5, below: true },
  { cfg: 'sonnet, 40 tools loaded', cost: 3.4, score: 84, below: true },
]

export function ParetoChart() {
  return (
    <ChartCard
      title="Pick from the frontier, not the top of the list"
      subtitle="Illustrative. Each dot = one agent config run on the same 200-task suite. x = cost per task (cents, log scale), y = pass rate. Configs below-and-right of another are strictly worse."
    >
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart margin={{ top: 16, right: 28, left: 0, bottom: 8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis type="number" dataKey="cost" name="cost / task" scale="log" domain={[0.4, 20]} ticks={[0.5, 1, 2, 5, 10, 20]} tickFormatter={(v: number) => `${v}¢`} {...axisProps} />
          <YAxis type="number" dataKey="score" name="pass rate" domain={[75, 95]} unit="%" {...axisProps} />
          <ZAxis range={[90, 90]} />
          <Tooltip
            {...tooltipProps}
            content={({ payload }) => {
              const p = payload?.[0]?.payload as (typeof pareto)[number] | undefined
              if (!p) return null
              return (
                <div style={{ ...tooltipProps.contentStyle, background: '#fff', padding: '8px 12px' }}>
                  <b>{p.cfg}</b>
                  <div>
                    {p.score}% · {p.cost}¢ / task
                  </div>
                </div>
              )
            }}
          />
          <Scatter data={pareto} fill={SERIES[0]}>
            <LabelList
              dataKey="cfg"
              content={(props) => {
                const { x, y, width, index } = props as { x: number; y: number; width: number; index: number }
                const d = pareto[index] as { cfg: string; below?: boolean; right?: boolean }
                return (
                  <text x={d.right ? x - 4 : x + width / 2} y={d.below ? y + 24 : y - 6} textAnchor={d.right ? 'end' : 'middle'} fontSize={10.5} fill="#666">
                    {d.cfg}
                  </text>
                )
              }}
            />
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
