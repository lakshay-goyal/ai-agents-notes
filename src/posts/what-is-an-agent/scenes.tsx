import {
  Figure,
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoConnector,
  IsoDatabase,
  IsoDocs,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
  IsoText,
} from '@/kit'

/** Russell & Norvig: an agent perceives its environment through sensors and acts on it through actuators. */
export function PerceiveActScene() {
  return (
    <Figure caption="The textbook agent (Russell & Norvig): it perceives its environment through sensors and acts on it through actuators — in a never-ending cycle.">
      <IsoScene unit={42} maxHeight={330} label="An agent exchanging percepts and actions with its environment">
        <IsoPlatform x={0} y={0} w={3} d={3} color="#efebfd" />
        <IsoPlatform x={4.3} y={-4.8} w={3.6} d={4.4} color="#e0f6f0" />
        <IsoText x={0.2} y={2.8} z={0.25} text="AGENT" size={12} color="#8f7fd6" />
        <IsoText x={4.5} y={-0.6} z={0.25} text="ENVIRONMENT" size={12} color="#4fae98" />
        <IsoConnector from={[4.6, -1.9, 1.2]} to={[2.5, 0.6, 1.2]} color="aqua" packets={2} />
        <IsoConnector from={[2.7, 1.5, 0.45]} to={[4.9, -0.9, 0.45]} color="violet" packets={2} />
        <IsoLabel x={3.55} y={-0.65} z={2.05} text="👀 percepts (via sensors)" />
        <IsoLabel x={3.8} y={0.3} z={-0.35} text="✋ actions (via actuators)" />
        <IsoAgent x={1.5} y={1.5} z={0.25} label="Agent" />
        <IsoServer x={4.8} y={-4.3} z={0.25} s={0.7} units={2} labelPos="none" />
        <IsoDocs x={6.3} y={-3.6} z={0.25} count={2} labelPos="none" />
        <IsoPerson x={6.9} y={-1.4} z={0.25} labelPos="none" />
        <IsoDatabase x={5.3} y={-1.6} z={0.25} s={0.8} labelPos="none" />
      </IsoScene>
    </Figure>
  )
}

/** Workflow (code decides the path) vs agent (model decides the path). */
export function WorkflowVsAgentScene() {
  return (
    <Figure caption="Left: a workflow — your code fixes the path; the LLM fills in each box. Right: an agent — the LLM decides which tool to use next, in a loop, until it’s done.">
      <IsoScene unit={38} maxHeight={420} label="A fixed workflow pipeline next to an agent choosing tools in a loop">
        {/* workflow */}
        <IsoPlatform x={0} y={4.6} w={7.6} d={2.6} color="#fdf4dd" />
        <IsoLabel x={1.2} y={4.6} z={1.5} text="① Workflow: your code decides" variant="dark" />
        <IsoConnector from={[1.2, 5.9, 0.6]} to={[2.3, 5.9, 0.6]} color="yellow" />
        <IsoConnector from={[3.3, 5.9, 0.6]} to={[4.4, 5.9, 0.6]} color="yellow" />
        <IsoConnector from={[5.4, 5.9, 0.6]} to={[6.5, 5.9, 0.6]} color="yellow" />
        <IsoBlock x={0.3} y={5.4} z={0.25} w={0.9} d={1} h={0.6} color="white" icon="📥" label="Input" />
        <IsoBlock x={2.4} y={5.4} z={0.25} w={0.9} d={1} h={0.6} color="yellow" icon="🧠" label="LLM: extract" />
        <IsoBlock x={4.5} y={5.4} z={0.25} w={0.9} d={1} h={0.6} color="yellow" icon="🧠" label="LLM: draft" />
        <IsoBlock x={6.6} y={5.4} z={0.25} w={0.9} d={1} h={0.6} color="green" icon="📤" label="Output" />

        {/* agent */}
        <IsoPlatform x={7.6} y={-3.6} w={7.3} d={7.2} color="#efebfd" />
        <IsoLabel x={8.4} y={-3.6} z={1.2} text="② Agent: the model decides" variant="dark" />
        <IsoConnector from={[10.6, 0, 0.9]} to={[8.9, 0.4, 0.6]} color="violet" bidirectional arrow={false} />
        <IsoConnector from={[11, -0.4, 0.9]} to={[11.9, -2.1, 0.6]} color="violet" bidirectional arrow={false} />
        <IsoConnector from={[11, 0.4, 0.9]} to={[11.9, 3.0, 0.6]} color="violet" bidirectional arrow={false} />
        <IsoConnector from={[11.4, 0, 0.9]} to={[13.6, 0.4, 0.6]} color="violet" bidirectional arrow={false} />
        <IsoBlock x={8} y={-0.1} z={0.25} w={0.9} d={0.9} h={0.6} color="blue" icon="🔎" label="search" />
        <IsoBlock x={11.5} y={-3.3} z={0.25} w={0.9} d={0.9} h={0.6} color="blue" icon="📅" label="calendar" />
        <IsoBlock x={11.5} y={2.6} z={0.25} w={0.9} d={0.9} h={0.6} color="blue" icon="💻" label="run code" />
        <IsoBlock x={13.6} y={-0.1} z={0.25} w={0.9} d={0.9} h={0.6} color="blue" icon="✉️" label="email" />
        <IsoOrb x={11} y={0} z={0.6} r={0.7} icon="🧠" label="LLM decides" sublabel="the next step" />
      </IsoScene>
    </Figure>
  )
}

const RUNGS = [
  { icon: '💬', name: 'Chatbot', color: 'white', title: 'Rung 1 · Plain chatbot', body: 'One LLM call per message. Answers only from what it learned in training. No tools, no loop, no access to your data. Example: a basic “ask me anything” bot.' },
  { icon: '📚', name: 'RAG bot', color: 'aqua', title: 'Rung 2 · RAG bot', body: 'Before answering, your code retrieves relevant documents (your wiki, policies) and pastes them into the prompt. Still one fixed step — the model never decides to search. Example: “chat with our docs”.' },
  { icon: '🛠️', name: 'Tool user', color: 'blue', title: 'Rung 3 · Tool-using assistant', body: 'The model can request a function call — check the weather, look up an order — and use the result in its reply. It decides WHETHER to call a tool, but usually just once or twice per turn.' },
  { icon: '🔀', name: 'Workflow', color: 'yellow', title: 'Rung 4 · Workflow', body: 'Several LLM calls stitched together by YOUR code along a predefined path: extract → classify → draft → check. Reliable and predictable. Anthropic calls these “workflows”.' },
  { icon: '🤖', name: 'Agent', color: 'violet', title: 'Rung 5 · Autonomous agent', body: 'The LLM directs its own process: it picks a tool, looks at the result, decides the next step, and loops until the goal is met (or a budget runs out). Example: a coding agent fixing a bug.' },
  { icon: '👥', name: 'Multi-agent', color: 'pink', title: 'Rung 6 · Multi-agent system', body: 'A lead agent splits a big job and delegates to sub-agents that work in parallel with their own context windows, then combines the results. Example: deep-research systems. Powerful — and token-hungry.' },
] as const

/** The autonomy ladder as an isometric staircase, inside a FlowPlayer. */
export function AutonomyLadder() {
  const steps = RUNGS.map((r) => ({ title: r.title, body: r.body }))
  return (
    <FlowPlayer title="🪜 The autonomy ladder — click to climb" steps={steps}>
      {({ step }) => (
        <IsoScene unit={40} maxHeight={430} label="An isometric staircase of six steps from chatbot to multi-agent system">
          <IsoPlatform x={-0.2} y={-6.8} w={3.4} d={8.4} />
          {RUNGS.map((r, i) => {
            const y = 0.2 - i * 1.15
            const h = 0.35 + i * 0.42
            return (
              <IsoBlock
                key={r.name}
                x={0.3}
                y={y}
                z={0.25}
                w={2.4}
                d={1.15}
                h={h}
                color={r.color}
                icon={r.icon}
                labelPos="none"
                active={i === step}
                dim={i > step}
              />
            )
          })}
          {RUNGS.map((r, i) => {
            const y = 0.2 - i * 1.15
            const h = 0.35 + i * 0.42
            return <IsoLabel key={r.name + 'l'} x={3.4} y={y + 0.8} z={0.25 + h} text={`${i + 1}. ${r.name}`} color={i === step ? (r.color === 'white' ? 'ink' : r.color) : undefined} />
          })}
          <IsoPerson x={1.5} y={0.75 - step * 1.15} z={0.25 + 0.35 + step * 0.42} s={0.8} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/** Small "where it runs" scene for real-world examples: a coding agent in a sandbox. */
export function CodingAgentScene() {
  return (
    <Figure caption="A coding agent’s world: it reads and edits your repo, runs tests in a terminal, and gets real feedback (pass/fail) after every action.">
      <IsoScene unit={40} maxHeight={330} label="A coding agent connected to a repository, a terminal and a test runner">
        <IsoPlatform x={0} y={-1.1} w={10} d={5.1} />
        <IsoConnector from={[3.3, 2, 0.8]} to={[1.9, 1, 0.6]} color="violet" bidirectional arrow={false} />
        <IsoConnector from={[4.7, 1.9, 0.8]} to={[6.9, 0, 0.6]} color="violet" bidirectional arrow={false} />
        <IsoConnector from={[4.7, 2.4, 0.8]} to={[7.8, 3.0, 0.6]} color="green" packets={2} />
        <IsoDocs x={0.8} y={0.4} z={0.25} count={4} label="Repo files" />
        <IsoAgent x={4} y={2.2} z={0.25} label="Coding agent" float />
        <IsoBlock x={6.8} y={-0.7} z={0.25} w={1.2} d={1} h={0.7} color="ink" icon="⌨️" label="Terminal" />
        <IsoBlock x={7.9} y={2.5} z={0.25} w={1.2} d={1} h={0.5} color="green" icon="✅" label="Tests: 41/42 pass" />
        <IsoDatabase x={1.4} y={3} z={0.25} s={0.8} label="Git history" />
      </IsoScene>
    </Figure>
  )
}

/** Autonomy proportional to reversibility: three tiers of tools, with a human gate on the irreversible ones. */
export function RiskTiersScene() {
  return (
    <Figure
      caption="Match autonomy to blast radius. Read-only tools run freely; reversible writes run but are logged and can be undone; irreversible actions pause for a human (or a hard policy check in code)."
      wide
    >
      <IsoScene unit={38} maxHeight={420} label="An agent connected to three zones of tools: read-only, reversible writes, and irreversible actions behind a human approval gate">
        <IsoPlatform x={-0.3} y={-0.3} w={3.2} d={3.2} color="#e0f6e5" />
        <IsoPlatform x={3.9} y={-4.5} w={3.2} d={3.2} color="#fdf4dd" />
        <IsoPlatform x={8.1} y={-8.7} w={3.2} d={3.2} color="#fde4e4" />
        <IsoConnector from={[8.5, 0.1, 0.8]} to={[1.3, 1.3, 0.6]} color="green" packets={2} />
        <IsoConnector from={[8.5, 0.1, 0.8]} to={[5.5, -2.9, 0.6]} color="yellow" packets={1} />
        <IsoConnector from={[8.5, 0.1, 0.8]} to={[9.7, -7.1, 0.6]} color="red" packets={1} dashed />
        <IsoBlock x={0.2} y={1.5} z={0.25} w={1} d={1} h={0.6} color="green" icon="🔎" label="search" />
        <IsoBlock x={1.5} y={0.2} z={0.25} w={1} d={1} h={0.6} color="green" icon="📖" label="read DB" />
        <IsoLabel x={0.4} y={0.4} z={2.1} text="① Read-only · runs freely" variant="dark" />
        <IsoBlock x={4.4} y={-2.7} z={0.25} w={1} d={1} h={0.6} color="yellow" icon="✏️" label="draft reply" />
        <IsoBlock x={5.7} y={-4.0} z={0.25} w={1} d={1} h={0.6} color="yellow" icon="🎫" label="open ticket" />
        <IsoLabel x={4.6} y={-3.8} z={2.1} text="② Reversible · logged + undo" variant="dark" />
        <IsoBlock x={8.6} y={-6.9} z={0.25} w={1} d={1} h={0.6} color="red" icon="💸" label="refund £" />
        <IsoBlock x={9.9} y={-8.2} z={0.25} w={1} d={1} h={0.6} color="red" icon="🗑️" label="delete data" />
        <IsoLabel x={8.8} y={-8.0} z={2.1} text="③ Irreversible · needs approval" variant="dark" />
        <IsoPerson x={12.6} y={-8.0} z={0} label="Human approval" sublabel="or a policy check" />
        <IsoAgent x={8.5} y={0.1} z={0} label="Agent" />
      </IsoScene>
    </Figure>
  )
}
