import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, SERIES, Tabs, axisProps, gridProps, tooltipProps } from '@/kit'

/** GitHub stars observed via the GitHub API on 2026-12-08 (thousands). */
const STARS = [
  { name: 'AutoGen (archived)', v: 62.0, archived: true },
  { name: 'CrewAI', v: 61.6 },
  { name: 'LlamaIndex', v: 53.2 },
  { name: 'LangGraph', v: 46.0 },
  { name: 'Agno', v: 43.4 },
  { name: 'DSPy', v: 39.4 },
  { name: 'OpenAI Agents (py)', v: 31.1 },
  { name: 'smolagents', v: 30.7 },
  { name: 'Mastra', v: 30.1 },
  { name: 'Vercel AI SDK', v: 28.4 },
  { name: 'Google ADK (py)', v: 22.6 },
  { name: 'Pydantic AI', v: 21.6 },
  { name: 'Strands (py)', v: 9.4 },
  { name: 'Claude Agent SDK (py)', v: 8.7 },
]

/** PyPI downloads, last 30 days, from pypistats.org on 2026-12-08 (millions). */
const PYPI = [
  { name: 'langchain', v: 159.0 },
  { name: 'langgraph', v: 61.6 },
  { name: 'claude-agent-sdk', v: 41.5 },
  { name: 'strands-agents', v: 38.4 },
  { name: 'pydantic-ai-slim', v: 38.0 },
  { name: 'openai-agents', v: 20.0 },
  { name: 'google-adk', v: 11.5 },
  { name: 'dspy', v: 7.3 },
  { name: 'llama-index-core', v: 5.4 },
  { name: 'agno', v: 2.7 },
  { name: 'crewai', v: 2.5 },
  { name: 'agent-framework-core', v: 1.9 },
  { name: 'smolagents', v: 0.74 },
]

/** npm downloads, last month, 2026-12-08 (millions). */
const NPM = [
  { name: 'ai (Vercel AI SDK)', v: 194 },
  { name: '@anthropic-ai/claude-agent-sdk', v: 83.6 },
  { name: '@langchain/langgraph', v: 21.6 },
  { name: '@mastra/core', v: 15.3 },
  { name: 'agents (Cloudflare)', v: 14.5 },
  { name: '@openai/agents', v: 9.7 },
  { name: '@strands-agents/sdk', v: 3.2 },
  { name: '@google/adk', v: 1.9 },
]

function HBar({ data, unit, color, yWidth = 170 }: { data: { name: string; v: number; archived?: boolean }[]; unit: string; color: string; yWidth?: number }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(260, data.length * 30 + 40)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
        <CartesianGrid {...gridProps} horizontal={false} vertical />
        <XAxis type="number" {...axisProps} tickFormatter={(v: number) => `${v}${unit}`} />
        <YAxis type="category" dataKey="name" {...axisProps} width={yWidth} interval={0} />
        <Tooltip {...tooltipProps} formatter={(v) => [`${v}${unit}`, 'value']} />
        <Bar dataKey="v" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.archived ? '#c2c2c2' : color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function PopularityCharts() {
  return (
    <Tabs
      tabs={[
        {
          label: '⭐ GitHub stars',
          content: (
            <ChartCard
              title="GitHub stars (thousands)"
              subtitle="Main repo of each framework, read from the GitHub API on 8 Dec 2026. LangChain itself (~150k) left out so the rest are visible; Microsoft Agent Framework omitted because the API returned an implausible value."
            >
              <HBar data={STARS} unit="k" color={SERIES[0]} />
            </ChartCard>
          ),
        },
        {
          label: '📦 PyPI downloads',
          content: (
            <ChartCard title="PyPI downloads, last 30 days (millions)" subtitle="pypistats.org, 8 Dec 2026. Inflated by CI and by being pulled in as a dependency — a rough usage signal only.">
              <HBar data={PYPI} unit="M" color={SERIES[1]} />
            </ChartCard>
          ),
        },
        {
          label: '🟦 npm downloads',
          content: (
            <ChartCard title="npm downloads, last month (millions)" subtitle="npm registry, 8 Dec 2026. Same caveat: CI and transitive installs dominate these numbers.">
              <HBar data={NPM} unit="M" color={SERIES[2]} yWidth={220} />
            </ChartCard>
          ),
        },
      ]}
    />
  )
}
