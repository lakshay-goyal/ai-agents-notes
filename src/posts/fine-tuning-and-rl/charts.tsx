import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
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
