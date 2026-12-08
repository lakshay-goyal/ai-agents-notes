import type { ReactElement } from 'react'
import { FlowPlayer, IsoBlock, IsoGrid, IsoPlatform, IsoScene, IsoServer, IsoLabel, IsoOrb } from '@/kit'

type B = { id: string; name: string; x: number; y: number; h: number; icon?: string; server?: boolean; glass?: boolean }
type D = { id: string; title: string; color: string; soft: string; x: number; y: number; w: number; d: number; buildings: B[] }

const SP = 3.0 // spacing between buildings inside a district

const DISTRICTS: D[] = [
  {
    id: 'graph', title: 'GRAPH-BASED', color: 'violet', soft: '#e6defc', x: 0, y: 0, w: 6.4, d: 6.4,
    buildings: [
      { id: 'langgraph', name: 'LangGraph', x: 0.9, y: 0.9, h: 2.6, icon: '🕸️' },
      { id: 'maf', name: 'MS Agent Framework', x: 0.9 + SP, y: 0.9, h: 2.0, icon: '🪟' },
      { id: 'llamaindex', name: 'LlamaIndex', x: 0.9, y: 0.9 + SP, h: 1.6, icon: '🦙' },
    ],
  },
  {
    id: 'roles', title: 'ROLE-BASED TEAMS', color: 'orange', soft: '#fde3d3', x: 8, y: 0, w: 6.4, d: 6.4,
    buildings: [
      { id: 'crewai', name: 'CrewAI', x: 0.9, y: 0.9, h: 2.2, icon: '👥' },
      { id: 'agno', name: 'Agno', x: 0.9 + SP, y: 0.9, h: 1.5, icon: '⚡' },
      { id: 'autogen', name: 'AutoGen (legacy)', x: 0.9, y: 0.9 + SP, h: 1.2, glass: true },
    ],
  },
  {
    id: 'managed', title: 'MANAGED PLATFORMS', color: 'yellow', soft: '#fcecc2', x: 16, y: 0, w: 6.4, d: 6.4,
    buildings: [
      { id: 'vertex', name: 'Google Agent Runtime', x: 1.0, y: 0.9, h: 0, server: true },
      { id: 'agentcore', name: 'AWS AgentCore', x: 1.0 + SP, y: 0.9, h: 0, server: true },
      { id: 'foundry', name: 'MS Foundry', x: 1.0, y: 0.9 + SP, h: 0, server: true },
      { id: 'cma', name: 'Claude Managed Agents', x: 1.0 + SP, y: 0.9 + SP, h: 0, server: true },
    ],
  },
  {
    id: 'sdk', title: 'SDK-MINIMAL', color: 'blue', soft: '#d8e8fb', x: 0, y: 10, w: 9.4, d: 6.4,
    buildings: [
      { id: 'openai', name: 'OpenAI Agents', x: 0.9, y: 0.9, h: 1.9, icon: '🟢' },
      { id: 'claude', name: 'Claude Agent', x: 0.9 + SP, y: 0.9, h: 1.9, icon: '🟠' },
      { id: 'adk', name: 'Google ADK', x: 0.9 + 2 * SP, y: 0.9, h: 1.9, icon: '🔷' },
      { id: 'strands', name: 'Strands', x: 0.9, y: 0.9 + SP, h: 1.3, icon: '🧵' },
      { id: 'pydantic', name: 'Pydantic AI', x: 0.9 + SP, y: 0.9 + SP, h: 1.5, icon: '🏷️' },
      { id: 'smol', name: 'smolagents', x: 0.9 + 2 * SP, y: 0.9 + SP, h: 1.0, icon: '🤗' },
    ],
  },
  {
    id: 'ts', title: 'TS-FIRST', color: 'aqua', soft: '#cff1e6', x: 11, y: 10, w: 6.4, d: 6.4,
    buildings: [
      { id: 'mastra', name: 'Mastra', x: 0.9, y: 0.9, h: 1.8, icon: '🌀' },
      { id: 'vercel', name: 'Vercel AI SDK', x: 0.9 + SP, y: 0.9, h: 2.1, icon: '▲' },
      { id: 'cfagents', name: 'CF Agents', x: 0.9, y: 0.9 + SP, h: 1.1, icon: '🟧' },
    ],
  },
]

function cityChildren(isActive: (id: string) => boolean, isDim: (id: string) => boolean): ReactElement[] {
  const out: ReactElement[] = []
  for (const d of DISTRICTS) {
    const on = isActive(d.id)
    const dim = isDim(d.id)
    out.push(<IsoPlatform key={`p-${d.id}`} x={d.x} y={d.y} w={d.w} d={d.d} h={0.25} color={on ? d.color : d.soft} dim={dim} />)
    out.push(<IsoLabel key={`t-${d.id}`} x={d.x + d.w} y={d.y + d.d} z={0} dy={30} text={d.title} variant={on ? 'dark' : 'pill'} />)
    for (const b of d.buildings) {
      if (b.server) {
        out.push(<IsoServer key={b.id} x={d.x + b.x} y={d.y + b.y} z={0.25} s={1} units={4} color="ink" label={b.name} active={on} dim={dim} />)
      } else {
        out.push(
          <IsoBlock key={b.id} x={d.x + b.x} y={d.y + b.y} z={0.25} w={1.1} d={1.1} h={b.h} color={d.color} icon={b.icon} label={b.name} glass={b.glass} active={on && !b.glass} dim={dim} />,
        )
      }
    }
  }
  // DSPy — the odd one out: an optimiser lab
  out.push(<IsoPlatform key="p-dspy" x={19.4} y={10} w={3.4} d={6.4} h={0.25} color={isActive('dspy') ? 'pink' : '#fbdbe8'} dim={isDim('dspy')} />)
  out.push(<IsoOrb key="dspy" x={20.9} y={12.7} z={0.6} r={0.6} icon="🎯" color="pink" label="DSPy" active={isActive('dspy')} dim={isDim('dspy')} />)
  out.push(<IsoLabel key="t-dspy" x={22.8} y={16.4} z={0} dy={30} text="OPTIMISER LAB" variant={isActive('dspy') ? 'dark' : 'pill'} />)
  return out
}

export function CityMap() {
  return (
    <FlowPlayer
      title="🗺️ A tour of Framework City"
      steps={[
        { title: 'Welcome to Framework City', body: 'Every framework solves the same problem — run an LLM in a loop with tools — but each neighbourhood has a different philosophy. Click next to tour the districts.' },
        { title: 'Graph-based district', body: 'You draw the agent as a flowchart: nodes (steps) connected by edges, sharing one state object. Maximum control, durable checkpoints, steeper learning curve. LangGraph is the landmark; Microsoft Agent Framework workflows and LlamaIndex Workflows live here too.', active: ['graph'] },
        { title: 'Role-based teams', body: 'You describe a team: "a researcher", "a writer", "an editor" — each with a role and goal — and let them collaborate on tasks. Fast to prototype multi-agent ideas. CrewAI is the star; Agno teams nearby. AutoGen’s old building is now glass: the repo is archived and its ideas moved into Microsoft Agent Framework.', active: ['roles'] },
        { title: 'SDK-minimal', body: 'A few small primitives — Agent, tool, run — and the model drives the loop. Very little to learn, easy to read. Most model labs ship one: OpenAI Agents SDK, Claude Agent SDK, Google ADK, AWS Strands, plus Pydantic AI (type safety) and smolagents (code-as-action).', active: ['sdk'] },
        { title: 'TS-first', body: 'For teams who live in TypeScript / Next.js: Mastra (agents + workflows + memory + evals) and the Vercel AI SDK (provider-agnostic calls, streaming UI hooks and a tool loop). Cloudflare’s Agents SDK runs stateful agents at the edge.', active: ['ts'] },
        { title: 'Managed platforms', body: 'Not libraries but places to run agents: AWS Bedrock AgentCore, Google’s Agent Runtime (formerly Vertex AI Agent Engine), Microsoft Foundry Agent Service and Anthropic’s Claude Managed Agents. They host your agent and add memory, identity, tool gateways, sandboxes and observability.', active: ['managed'] },
        { title: 'The optimiser lab', body: 'DSPy is different: instead of hand-writing prompts you declare what each step should do and let an optimiser tune prompts and examples against a metric. You can even use it inside other frameworks.', active: ['dspy'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={30} maxHeight={560} label="Isometric city map with five districts of agent frameworks: graph-based, role-based teams, managed platforms, SDK-minimal, TS-first, plus a DSPy optimiser lab.">
          <IsoGrid x={-1} y={-1} cols={25} rows={19} />
          {cityChildren(isActive, isDim)}
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
