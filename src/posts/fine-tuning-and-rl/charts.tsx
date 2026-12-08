import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, INK, SERIES, axisProps, gridProps, legendProps, tooltipProps } from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. Break-even: frontier model vs a fine-tuned small model (illustrative)   */
/* -------------------------------------------------------------------------- */

// Assumptions (illustrative, not measured):
//  - frontier model: ~$0.020 per task (multi-step agent run, long prompt)
//  - tuned 9B model on a rented GPU: ~$0.002 per task in marginal compute
//  - tuned model fixed costs: ~$4,000 / month (GPU kept warm, periodic retraining,
//    eval runs, and a slice of an engineer's time to keep the data pipeline alive)
const FRONTIER = 0.02
const TUNED = 0.002
const FIXED = 4000
export const BREAK_EVEN = Math.round(FIXED / (FRONTIER - TUNED))

const breakEvenData = Array.from({ length: 21 }, (_, i) => {
  const tasks = i * 25_000
  return { tasks, frontier: Math.round(tasks * FRONTIER), tuned: Math.round(FIXED + tasks * TUNED) }
})

export function BreakEvenChart() {
  return (
    <ChartCard
      title="Monthly cost: prompt a frontier model vs. run your own fine-tuned model"
      subtitle="Illustrative assumptions: $0.020/task frontier, $0.002/task tuned, plus ~$4k/month of fixed costs for the tuned model"
      caption={`With these numbers the lines cross at ~${(BREAK_EVEN / 1000).toFixed(0)}k tasks a month. Below that, the “expensive” API is cheaper. Plug in your own numbers — and remember the fixed costs are mostly people.`}
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={breakEvenData} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="tasks" type="number" domain={[0, 500_000]} {...axisProps} tickFormatter={(v: number) => `${v / 1000}k`} />
          <YAxis {...axisProps} tickFormatter={(v: number) => `$${v / 1000}k`} />
          <Tooltip {...tooltipProps} labelFormatter={(v) => `${Number(v).toLocaleString()} tasks / month`} formatter={(v) => `$${Number(v).toLocaleString()}`} />
          <Legend {...legendProps} />
          <ReferenceLine x={BREAK_EVEN} stroke={INK.axis} strokeDasharray="4 4" label={{ value: 'break-even', position: 'insideTopLeft', fill: INK.secondary, fontSize: 12 }} />
          <Line type="linear" dataKey="frontier" name="Frontier model via API" stroke={SERIES[0]} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line type="linear" dataKey="tuned" name="Fine-tuned small model (self-served)" stroke={SERIES[1]} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Reward hacking: training reward vs. held-out success (illustrative)     */
/* -------------------------------------------------------------------------- */

const hackData = Array.from({ length: 21 }, (_, i) => {
  const step = i * 25
  const train = 0.22 + 0.7 * (1 - Math.exp(-step / 170)) // keeps climbing
  // held-out success tracks training at first, then the policy finds a loophole
  const heldOut = step <= 250 ? 0.2 + 0.42 * (1 - Math.exp(-step / 120)) : 0.2 + 0.42 * (1 - Math.exp(-250 / 120)) - 0.0011 * (step - 250)
  return { step, train: +train.toFixed(3), heldOut: +heldOut.toFixed(3) }
})

export function RewardHackingChart() {
  return (
    <ChartCard
      title="The signature of reward hacking"
      subtitle="Illustrative curves: training reward keeps rising while success on held-out tasks (graded differently) peaks and then falls"
      caption="If you only watch the training reward, this run looks like a triumph. Around step 250 the policy found something the reward function pays for that isn’t the real task. Keep the checkpoint from the peak, then fix the reward."
    >
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={hackData} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="step" {...axisProps} />
          <YAxis {...axisProps} domain={[0, 1]} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
          <Tooltip {...tooltipProps} labelFormatter={(v) => `step ${v}`} formatter={(v) => `${Math.round(Number(v) * 100)}%`} />
          <Legend {...legendProps} />
          <ReferenceLine x={250} stroke={INK.axis} strokeDasharray="4 4" label={{ value: 'loophole found', position: 'insideTopRight', fill: INK.secondary, fontSize: 12 }} />
          <Line type="monotone" dataKey="train" name="Training reward" stroke={SERIES[0]} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="heldOut" name="Held-out task success" stroke={SERIES[1]} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Data funnel: how many traces survive each cleaning stage (illustrative) */
/* -------------------------------------------------------------------------- */

const funnelData = [
  { stage: 'Raw traces', rows: 20000 },
  { stage: 'Outcome = success', rows: 11800 },
  { stage: 'Judge ≥ 4/5', rows: 7400 },
  { stage: 'Deduped', rows: 4700 },
  { stage: 'Decontaminated', rows: 4520 },
  { stage: 'No secrets', rows: 4480 },
  { stage: 'Rebalanced', rows: 3600 },
]

export function DataFunnelChart() {
  return (
    <ChartCard
      title="Where 20,000 production traces go"
      subtitle="Illustrative numbers for a support agent: each cleaning step removes rows, and that is the point"
      caption="Expect to keep only 15–30% of raw traces. Outcome grading and dedupe are usually the biggest cuts, because real traffic is dominated by a few common requests. Rebalancing then trims the over-represented happy path so rare cases (escalations, tool errors) make up a fair share."
    >
      <ResponsiveContainer width="100%" height={270}>
        <BarChart data={funnelData} margin={{ top: 20, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="stage" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} tickFormatter={(v: number) => `${v / 1000}k`} />
          <Tooltip {...tooltipProps} formatter={(v) => [`${Number(v).toLocaleString()} rows`, 'Kept']} />
          <Bar dataKey="rows" name="Rows kept" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {funnelData.map((_, i) => (
              <Cell key={i} fill={i === funnelData.length - 1 ? SERIES[2] : SERIES[0]} />
            ))}
            <LabelList dataKey="rows" position="top" formatter={(v) => Number(v).toLocaleString()} style={{ fill: INK.secondary, fontSize: 11 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Eval gate scorecard: base vs tuned across suites (illustrative)         */
/* -------------------------------------------------------------------------- */

const gateData = [
  { suite: 'Task success', base: 71, tuned: 89 },
  { suite: 'Valid tool calls', base: 93, tuned: 99 },
  { suite: 'General skills', base: 84, tuned: 79 },
  { suite: 'Refuses harmful', base: 97, tuned: 88 },
  { suite: 'Answers benign', base: 92, tuned: 93 },
  { suite: 'Resists injection', base: 90, tuned: 77 },
]

export function EvalGateChart() {
  return (
    <ChartCard
      title="One tuned model, six suites: would you ship it?"
      subtitle="Illustrative scores (%), base model vs. the same model after SFT on support traces"
      caption="The task number went up 18 points, and that is the number everyone looks at. But the model got worse at refusing harmful requests and at ignoring injected instructions in tool results. This candidate fails the gate. Fix: mix refusal and injection examples into the data, lower the learning rate or epochs, and re-run."
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={gateData} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="suite" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[50, 100]} tickFormatter={(v: number) => `${v}%`} />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="base" name="Base model" fill={SERIES[0]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="tuned" name="Tuned candidate" fill={SERIES[1]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
