import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  ChartCard,
  FlowPlayer,
  IsoBlock,
  IsoConnector,
  IsoCylinder,
  IsoDocs,
  IsoOrb,
  IsoPlatform,
  IsoScene,
  IsoServer,
  IsoText,
  SERIES,
  axisProps,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'

/*
 * Screen-space placement helpers (same trick as the hands-on chapter).
 * sx = horizontal screen position (x − y), sy = vertical screen position (x + y), in iso units.
 */
type V3 = [number, number, number]
const at = (sx: number, sy: number) => ({ x: (sy + sx) / 2, y: (sy - sx) / 2 })
const blk = (sx: number, sy: number, w = 1, d = w) => {
  const c = at(sx, sy)
  return { x: c.x - w / 2, y: c.y - d / 2 }
}
const ctr = (sx: number, sy: number, z: number): V3 => {
  const c = at(sx, sy)
  return [c.x, c.y, z]
}

/* ─────────────────────── Eager vs lazy tool loading ─────────────────────── */
export function ToolLoadingScene() {
  return (
    <FlowPlayer
      title="🧰 Eager vs lazy tool loading"
      steps={[
        {
          title: 'Eager: every tool, every turn',
          body: 'The default in most frameworks: connect five MCP servers and ALL their tool schemas (say 200 tools) are pasted into the context on every single model call. Anthropic measured a typical GitHub + Slack + Sentry + Grafana + Splunk setup at ~55K tokens of definitions before the user says hello.',
          active: ['servers', 'eager', 'context', 'llm'],
        },
        {
          title: 'Lazy: keep the catalog out of the context',
          body: 'With tool search, definitions are marked "deferred". The model’s context only holds a search tool plus your 3–5 hottest tools. The full catalog still exists — it’s just not in the prompt.',
          active: ['servers', 'catalog', 'defer', 'context'],
        },
        {
          title: 'The model searches when it needs a capability',
          body: 'User: “Open a PR for this fix.” The model calls tool_search("github pull request"). The search runs over names, descriptions and argument names — so good tool names and descriptions now matter twice.',
          active: ['llm', 'search', 'find'],
        },
        {
          title: 'Only the matches are loaded',
          body: 'The search returns ~3–5 tool references; their full schemas are expanded into the context and the model calls one. Cost: one extra round-trip. Saving: tens of thousands of tokens on every turn, and better tool choice (accuracy degrades past ~30–50 loaded tools).',
          active: ['search', 'load', 'context', 'llm'],
        },
        {
          title: 'Rule of thumb',
          body: 'Under ~10 small tools, load them eagerly — the extra search hop costs more than it saves. Past that (or > ~10K tokens of definitions, or several MCP servers), make lazy loading the default.',
          active: ['servers', 'catalog', 'search', 'context', 'llm'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={38} maxHeight={400} label="MCP servers feed a tool catalog; a tool-search step loads only the needed tool definitions into the model's context window.">
          <IsoPlatform x={0} y={0} w={8} d={8} />
          <IsoText {...at(-6.5, 14.6)} z={0.25} text="YOUR AGENT" size={12} color="#b9ae9c" />
          {/* eager path: servers straight into the context */}
          <IsoConnector from={ctr(-5.6, 6.6, 1.2)} to={ctr(1.2, 5.6, 1.2)} color="red" dashed active={isActive('eager')} dim={isDim('eager')} />
          {/* lazy path: servers → catalog */}
          <IsoConnector from={ctr(-5.2, 8.2, 0.5)} to={ctr(-3.0, 8.2, 0.5)} color="slate" active={isActive('defer')} dim={isDim('defer')} />
          {/* model → search → context */}
          <IsoConnector from={ctr(4.8, 8.6, 0.7)} to={ctr(0.6, 12.4, 0.6)} color="blue" active={isActive('find')} dim={isDim('find')} />
          <IsoConnector from={ctr(-0.9, 12.4, 0.5)} to={ctr(-2.2, 9.4, 0.5)} color="blue" bidirectional active={isActive('find')} dim={isDim('find')} />
          <IsoConnector from={ctr(0.2, 12.0, 0.6)} to={ctr(1.6, 8.6, 0.8)} color="green" active={isActive('load')} dim={isDim('load')} />
          <IsoConnector from={ctr(2.6, 7.6, 0.9)} to={ctr(4.4, 7.6, 0.9)} color="violet" bidirectional active={isActive('context') || isActive('llm')} dim={isDim('context') && isDim('llm')} />

          <IsoServer {...blk(-6.2, 8, 1)} z={0.25} s={0.95} units={3} color="ink" label="5 MCP servers" sublabel="≈200 tools" active={isActive('servers')} dim={isDim('servers')} />
          <IsoDocs {...blk(-2.4, 8.4, 1)} z={0.25} count={5} label="Tool catalog" sublabel="deferred" active={isActive('catalog')} dim={isDim('catalog')} />
          <IsoBlock {...blk(1.6, 7.6, 1.3)} z={0.25} w={1.3} d={1.3} h={1.2} glass color="violet" icon="📋" label="Context window" active={isActive('context')} dim={isDim('context')} />
          <IsoOrb {...at(5.6, 7.6)} z={0.8} r={0.6} icon="🧠" color="violet" label="LLM" active={isActive('llm')} dim={isDim('llm')} />
          <IsoBlock {...blk(-0.2, 13.0, 1.1)} z={0.25} w={1.1} d={1.1} h={0.6} color="blue" icon="🔎" label="tool_search" sublabel="returns 3–5 matches" active={isActive('search')} dim={isDim('search')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ─────────────────────── token cost chart ─────────────────────── */
const TOKENS = [
  { name: '8 tools', eager: 2.4, lazy: 2.9 },
  { name: '50 tools', eager: 15, lazy: 3.2 },
  { name: '200 tools (5 MCP servers)', eager: 55, lazy: 4.5 },
]

export function ToolTokenChart() {
  return (
    <ChartCard
      title="Tool-definition tokens in context, per model call (thousands)"
      subtitle="Illustrative: assumes ~300 tokens per tool and that search loads ~5 tools. Anchored to Anthropic’s published figures (50 tools ≈ 10–20K tokens; a 5-server setup ≈ 55K; tool search cuts this by > 85%)."
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={TOKENS} margin={{ left: 0, right: 12 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="name" {...axisProps} />
          <YAxis {...axisProps} unit="k" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}k tokens`} />
          <Legend {...legendProps} />
          <Bar dataKey="eager" name="Eager (all definitions)" fill={SERIES[0]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="lazy" name="Lazy (tool search)" fill={SERIES[1]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ─────────────────────── version churn timeline ─────────────────────── */
type Ev = { date: string; what: string; breaking?: boolean; note: string }
const EVENTS: Ev[] = [
  { date: 'Sep 2025', what: 'Pydantic AI 1.0', note: 'result_type/result.data → output_type/result.output' },
  { date: 'Oct 2025', what: 'LangChain & LangGraph 1.0', breaking: true, note: 'create_react_agent → create_agent; old chains → langchain-classic' },
  { date: 'Oct 2025', what: 'CrewAI 1.0 · AgentCore GA · OpenAI AgentKit', note: 'platforms arrive' },
  { date: 'Jan 2026', what: 'Mastra 1.0', breaking: true, note: 'tool execute({context}) → execute(inputData, context)' },
  { date: 'Apr 2026', what: 'Microsoft Agent Framework 1.0', breaking: true, note: 'AutoGen archived; Semantic Kernel users told to migrate' },
  { date: 'May 2026', what: 'Google ADK 2.0 (Python)', breaking: true, note: 'agents become graph nodes; Python 3.11+' },
  { date: 'Jun 2026', what: 'Pydantic AI 2.0 · Vercel AI SDK 7', breaking: true, note: 'constructor args → capabilities; new agent classes' },
  { date: 'Aug 2026', what: 'OpenAI Assistants API shut down', breaking: true, note: 'Threads/Runs gone → Responses + Conversations' },
  { date: 'Dec 2026', what: 'OpenAI Agents SDK 1.0 alpha', breaking: true, note: 'import openai_agents; today’s API → openai_agents.classic' },
]

export function ChurnTimeline() {
  return (
    <div className="not-prose my-8 rounded-3xl border border-line bg-card p-5 shadow-soft sm:p-6">
      <div className="mb-1 font-display text-lg font-semibold text-ink">16 months of agent-framework churn</div>
      <div className="mb-5 text-sm text-muted">Major releases and shutdowns, Sep 2025 → Dec 2026. Red = you had to change code (or will).</div>
      <ol className="relative ml-3 border-l-2 border-line">
        {EVENTS.map((e, i) => (
          <li key={i} className="mb-4 ml-5 last:mb-0">
            <span
              className={`absolute -left-[9px] mt-1.5 h-4 w-4 rounded-full border-2 border-card ${e.breaking ? 'bg-red' : 'bg-green'}`}
              aria-hidden
            />
            <div className="flex flex-wrap items-baseline gap-x-3">
              <span className="w-20 shrink-0 font-mono text-xs text-muted">{e.date}</span>
              <span className="font-semibold text-ink">{e.what}</span>
              {e.breaking && <span className="rounded-full bg-red/10 px-2 py-0.5 text-[11px] font-semibold text-red">breaking</span>}
            </div>
            <div className="ml-0 text-sm text-ink-soft sm:ml-[92px]">{e.note}</div>
          </li>
        ))}
      </ol>
    </div>
  )
}

/* ─────────────────────── the portable core (anti-corruption layer) ─────────────────────── */
export function PortableCoreScene() {
  return (
    <IsoScene unit={36} maxHeight={400} label="Portable assets (MCP tool server, prompt files, eval set, OpenTelemetry) plug into a thin agent port; the framework behind the port is swappable.">
      <IsoPlatform {...blk(-4, 8, 7.2, 7.2)} w={7.2} d={7.2} color="#dff3ea" />
      <IsoPlatform {...blk(4.6, 8, 5.4, 5.4)} w={5.4} d={5.4} color="#fdebd6" />
      <IsoText {...at(-5.6, 2.6)} z={0.25} text="YOU OWN THIS" size={12} color="#5f9b84" axis="y" />
      <IsoText {...at(5.4, 4.0)} z={0.25} text="SWAPPABLE" size={12} color="#c58b4a" />

      <IsoConnector from={ctr(-6.8, 5.4, 0.6)} to={ctr(-1.2, 7.6, 0.7)} color="blue" active />
      <IsoConnector from={ctr(-7.4, 10.0, 0.5)} to={ctr(-1.2, 8.4, 0.6)} color="aqua" active />
      <IsoConnector from={ctr(-3.4, 11.2, 0.5)} to={ctr(-0.8, 8.8, 0.6)} color="pink" active />
      <IsoConnector from={ctr(0.4, 8, 0.7)} to={ctr(3.2, 7.2, 0.7)} color="orange" active />
      <IsoConnector from={ctr(0.4, 8.4, 0.7)} to={ctr(6.8, 10, 0.7)} color="orange" dashed dim />

      <IsoServer {...blk(-7.4, 5.0, 1)} z={0.25} s={0.9} units={2} color="blue" label="Tools as MCP server" />
      <IsoDocs {...blk(-8.0, 10.2, 1)} z={0.25} count={3} label="Prompts in files" />
      <IsoCylinder {...at(-3.6, 11.8)} z={0.25} r={0.5} h={0.7} rings={2} color="pink" label="Eval set" />
      <IsoBlock {...blk(-0.4, 8, 1.3)} z={0.25} w={1.3} d={1.3} h={0.9} color="green" icon="🔌" label="Agent port" sublabel="run(task, thread_id)" />
      <IsoBlock {...blk(3.8, 7.0, 1.1)} z={0.25} w={1.1} d={1.1} h={0.8} color="orange" icon="🧩" label="Framework A" />
      <IsoBlock {...blk(7.4, 10.0, 1.1)} z={0.25} w={1.1} d={1.1} h={0.8} color="orange" icon="🧩" label="Framework B" dim />
    </IsoScene>
  )
}
