import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, SERIES, axisProps, gridProps, legendProps, tooltipProps } from '@/kit'
import { ADK, CLAUDE, CREW, LG_GRAPH, LG_PREBUILT, MASTRA, OAI, PYD, RAW } from './code'

/** Count "real" lines: not blank, not a pure comment, not a docstring-only line. */
export function loc(code: string): number {
  return code
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && !l.startsWith('//') && !/^"""/.test(l) && !/^"""$/.test(l)).length
}

/** Rough count of framework-specific names you must learn for the sample. */
export const ROWS = [
  { name: 'Raw SDK', code: RAW, concepts: 3 },
  { name: 'LangGraph (prebuilt)', code: LG_PREBUILT, concepts: 4 },
  { name: 'LangGraph (graph)', code: LG_GRAPH, concepts: 8 },
  { name: 'OpenAI Agents', code: OAI, concepts: 6 },
  { name: 'Claude Agent', code: CLAUDE, concepts: 6 },
  { name: 'CrewAI', code: CREW, concepts: 5 },
  { name: 'Pydantic AI', code: PYD, concepts: 5 },
  { name: 'Google ADK', code: ADK, concepts: 6 },
  { name: 'Mastra (TS)', code: MASTRA, concepts: 4 },
]

export function LocChart() {
  const data = ROWS.map((r) => ({ name: r.name, lines: loc(r.code), concepts: r.concepts }))
  return (
    <ChartCard
      title="Lines of code vs. new concepts for the same agent"
      subtitle="Lines are counted live from the samples on this page (no blanks or comments). The OpenAI & Claude samples also include a guardrail/session or hook, so they are a little longer than the bare minimum. Concepts = framework-specific names you must learn (my estimate)."
      wide
    >
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} barGap={2} margin={{ bottom: 30 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="name" {...axisProps} interval={0} angle={-25} textAnchor="end" height={60} />
          <YAxis {...axisProps} />
          <Tooltip {...tooltipProps} />
          <Legend {...legendProps} />
          <Bar dataKey="lines" name="lines of code" fill={SERIES[0]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="concepts" name="new concepts" fill={SERIES[1]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
