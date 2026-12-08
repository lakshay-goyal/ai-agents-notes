import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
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

/* ── Saturation: best score at launch vs late 2026 ─────────────────────────── */
const sat = [
  { bench: 'WebArena', launch: 14, now: null as number | null },
  { bench: 'GAIA (test)', launch: 15, now: 95 },
  { bench: 'OSWorld', launch: 12, now: 86 },
  { bench: 'SWE-bench Verified', launch: 33, now: 97 },
  { bench: 'MLE-bench', launch: 17, now: 64 },
  { bench: 'HLE', launch: 9, now: 64 },
  { bench: 'BrowseComp', launch: 52, now: 92 },
  { bench: 'SWE-bench Pro', launch: 23, now: 62 },
].filter((d) => d.now !== null)

export function SaturationChart() {
  return (
    <ChartCard
      wide
      title="Benchmarks get eaten alive"
      subtitle="Best reported score (%) when each benchmark launched vs a late-2026 snapshot. Rounded; mixes vendor-reported and independent runs — sources in the cards above. Numbers move monthly."
      caption="Launch numbers: original papers (GAIA: GPT-4+plugins; OSWorld: best 2024 model; SWE-bench Verified: GPT-4o, Aug 2024; MLE-bench: o1-preview+AIDE; HLE: best model Jan 2025; BrowseComp: Deep Research; SWE-bench Pro: GPT-5). Late 2026: vals.ai (Sep), OSWorld-Verified board, Scale SEAL (Jul), MLE-bench (Apr freeze), HLE independent/vendor midpoint, third-party trackers for GAIA & BrowseComp."
    >
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={sat} barGap={3} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="bench" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="launch" name="Best at launch" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="launch" position="top" fontSize={11} fill="#666" />
          </Bar>
          <Bar dataKey="now" name="Late 2026" fill={SERIES[1]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="now" position="top" fontSize={11} fill="#666" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── METR time horizon (log scale) ─────────────────────────────────────────── */
const metr = [
  { t: 2019.12, who: 'GPT-2 (2019)', hours: 0.0006 },
  { t: 2020.45, who: 'GPT-3 (2020)', hours: 0.0025 },
  { t: 2023.2, who: 'GPT-4 (2023)', hours: 0.09 },
  { t: 2025.15, who: 'Claude 3.7 Sonnet (Feb 2025)', hours: 0.98 },
  { t: 2025.6, who: 'GPT-5 (Aug 2025)', hours: 2.3 },
  { t: 2025.9, who: 'Claude Opus 4.5 (Nov 2025)', hours: 4.8 },
  { t: 2026.38, who: 'Best public model (May 2026)', hours: 12 },
  { t: 2026.88, who: 'GPT-6 Astra (Nov 2026)', hours: 40 },
]

const fmtH = (h: number) => (h < 1 / 60 ? `${Math.round(h * 3600)} s` : h < 1 ? `${Math.round(h * 60)} min` : `${h} h`)

export function MetrChart() {
  return (
    <ChartCard
      title="How long a task can an agent finish (half the time)?"
      subtitle="METR 50% time horizon, in human-expert hours, log scale. Approximate point estimates from METR reports (2025–Nov 2026); the frontier confidence intervals are huge (e.g. 40 h ≈ 13 h to 2,600 h)."
    >
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={metr} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis type="number" dataKey="t" domain={[2019, 2027]} ticks={[2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027]} tickFormatter={(v: number) => String(v)} {...axisProps} />
          <YAxis
            {...axisProps}
            scale="log"
            domain={[0.0005, 100]}
            ticks={[0.0005, 0.005, 0.05, 0.5, 5, 50]}
            tickFormatter={(v: number) => fmtH(v)}
            allowDataOverflow
          />
          <Tooltip {...tooltipProps} formatter={(v) => fmtH(Number(v))} labelFormatter={(_, p) => (p?.[0]?.payload as { who?: string } | undefined)?.who ?? ''} />
          <Line dataKey="hours" name="50% time horizon" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Cost vs score on SWE-bench Verified (vals.ai, Sep 2026) ───────────────── */
const cost = [
  { m: 'Claude Opus 5', cost: 1.29, score: 97.0 },
  { m: 'DeepSeek V4 Pro', cost: 0.1, score: 96.4 },
  { m: 'GPT-5.6 Sol', cost: 1.15, score: 96.2, right: true },
  { m: 'Grok 4.6', cost: 0.78, score: 95.6 },
  { m: 'GPT-5.6 Terra', cost: 0.4, score: 95.4 },
  { m: 'GLM 5.3', cost: 0.34, score: 95.4, below: true },
  { m: 'Claude Fable 5', cost: 2.05, score: 95.0 },
  { m: 'Kimi K3', cost: 0.76, score: 93.4 },
  { m: 'GPT-5.6 Luna', cost: 0.04, score: 93.0 },
  { m: 'GLM 5.3 Flash', cost: 0.02, score: 92.0 },
]

export function CostScoreChart() {
  return (
    <ChartCard
      title="The last 5 points cost 60× more"
      subtitle="SWE-bench Verified top 10 on the same harness (mini-SWE-agent): score vs cost per task (USD, log scale). Source: vals.ai, Sep 2026."
    >
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart margin={{ top: 12, right: 24, left: 0, bottom: 8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis
            type="number"
            dataKey="cost"
            name="cost / task"
            scale="log"
            domain={[0.015, 3]}
            ticks={[0.02, 0.05, 0.1, 0.25, 0.5, 1, 2]}
            tickFormatter={(v: number) => `$${v}`}
            {...axisProps}
          />
          <YAxis type="number" dataKey="score" name="% resolved" domain={[91, 98]} unit="%" {...axisProps} />
          <ZAxis range={[90, 90]} />
          <Tooltip
            {...tooltipProps}
            content={({ payload }) => {
              const p = payload?.[0]?.payload as (typeof cost)[number] | undefined
              if (!p) return null
              return (
                <div style={{ ...tooltipProps.contentStyle, background: '#fff', padding: '8px 12px' }}>
                  <b>{p.m}</b>
                  <div>
                    {p.score}% · ${p.cost.toFixed(2)} / task
                  </div>
                </div>
              )
            }}
          />
          <Scatter data={cost} fill={SERIES[0]}>
            <LabelList
              dataKey="m"
              content={(props) => {
                const { x, y, width, index } = props as { x: number; y: number; width: number; index: number }
                const d = cost[index] as { m: string; below?: boolean; right?: boolean }
                return (
                  <text
                    x={d.right ? x + width + 4 : x + width / 2}
                    y={d.below ? y + 24 : d.right ? y + 8 : y - 6}
                    textAnchor={d.right ? 'start' : 'middle'}
                    fontSize={10.5}
                    fill="#666"
                  >
                    {d.m}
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

/* ── Harness effect on Terminal-Bench 2.0 ─────────────────────────────────── */
const harness = [
  { model: 'GPT-5.5', weaker: 66.1, stronger: 84.7 },
  { model: 'Claude Opus 4.6', weaker: 58.0, stronger: 76.4 },
]

export function HarnessChart() {
  return (
    <ChartCard
      title="Same model, different harness, ~18 points apart"
      subtitle="Terminal-Bench 2.0 resolve rate (%). GPT-5.5: clnkr vs NexAU-AHE; Claude Opus 4.6: Claude Code vs Meta-Harness. As compiled by a third-party analysis (Keyhole Software, 2026) from leaderboard rows — runs differ in dates & settings."
    >
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={harness} layout="vertical" barGap={3} margin={{ top: 4, right: 40, left: 20, bottom: 0 }}>
          <CartesianGrid {...gridProps} horizontal={false} vertical />
          <XAxis type="number" domain={[0, 100]} unit="%" {...axisProps} />
          <YAxis type="category" dataKey="model" width={120} {...axisProps} />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="weaker" name="Harness A" fill={SERIES[0]} radius={[0, 4, 4, 0]}>
            <LabelList dataKey="weaker" position="right" fontSize={11} fill="#666" />
          </Bar>
          <Bar dataKey="stronger" name="Harness B" fill={SERIES[1]} radius={[0, 4, 4, 0]}>
            <LabelList dataKey="stronger" position="right" fontSize={11} fill="#666" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Sampling noise by benchmark size (computed) ─────────────────────────────── */
const sizes = [
  { bench: 'Terminal-Bench 2.0 (89)', n: 89 },
  { bench: 'MCPMark (127)', n: 127 },
  { bench: 'SWE-bench Verified (500)', n: 500 },
  { bench: 'SWE-bench Pro public (731)', n: 731 },
  { bench: 'SWE-bench Pro all (1,865)', n: 1865 },
].map((d) => ({ ...d, half: +(1.96 * Math.sqrt((0.75 * 0.25) / d.n) * 100).toFixed(1) }))

export function NoiseChart() {
  return (
    <ChartCard
      title="How many points is “just noise”?"
      subtitle="Computed, not measured: ± half-width of a 95% confidence interval for a system scoring ~75%, from task sampling alone (normal approximation, one trial per task). Harness, infra and run-to-run noise come on top."
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={sizes} layout="vertical" margin={{ top: 4, right: 44, left: 20, bottom: 0 }}>
          <CartesianGrid {...gridProps} horizontal={false} vertical />
          <XAxis type="number" unit=" pt" {...axisProps} />
          <YAxis type="category" dataKey="bench" width={190} {...axisProps} />
          <Tooltip {...tooltipProps} formatter={(v) => `± ${v} points`} />
          <Bar dataKey="half" name="± points (95% CI)" fill={SERIES[0]} radius={[0, 4, 4, 0]}>
            <LabelList dataKey="half" position="right" fontSize={11} fill="#666" formatter={(v) => `±${v}`} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
