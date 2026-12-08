import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoCloud,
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

/* -------------------------------------------------------------------------- */
/*  1. Function calling, step by step                                         */
/* -------------------------------------------------------------------------- */
export function ToolCallFlow() {
  return (
    <FlowPlayer
      title="One tool call, step by step"
      steps={[
        {
          title: 'You send the question + the tool menu',
          body: (
            <>
              Your code calls the API with the user’s message <em>and</em> a list of tools (name, description, JSON Schema). The model never sees your
              code — only those descriptions.
            </>
          ),
          active: ['user', 'app', 'llm', 'req'],
        },
        {
          title: 'The model replies with a tool_use block',
          body: (
            <>
              Instead of text, the model answers: “please call <code>get_weather</code> with <code>{'{"city": "Delhi"}'}</code>”. The response has{' '}
              <code>stop_reason: "tool_use"</code>. Nothing has run yet!
            </>
          ),
          active: ['llm', 'app', 'use'],
        },
        {
          title: 'YOUR code runs the tool',
          body: 'Your app parses the arguments, validates them, checks permissions, and calls the real weather API. This is where security lives — the model only asked.',
          active: ['app', 'tool', 'exec'],
        },
        {
          title: 'You send back a tool_result',
          body: (
            <>
              You append the model’s turn and a <code>tool_result</code> block (matched by <code>tool_use_id</code>) to the conversation and call the API
              again.
            </>
          ),
          active: ['app', 'llm', 'result'],
        },
        {
          title: 'The model answers (or calls another tool)',
          body: 'With the result in context, the model writes the final answer — or asks for another tool. Loop until stop_reason is "end_turn". That loop is an agent.',
          active: ['llm', 'app', 'user', 'final'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={42} maxHeight={360} label="A user, your application, the LLM and a weather tool exchanging messages">
          <IsoPlatform x={0} y={0} w={10.5} d={5} />
          <IsoText x={0.3} y={4.7} z={0.25} text="YOUR SERVER" size={11} color="#b9ae9c" />
          <IsoPerson x={1.2} y={2.6} z={0.25} label="User" active={isActive('user')} dim={isDim('user')} />
          <IsoServer x={3.8} y={2.2} z={0.25} label="Your app" sublabel="the agent loop" labelPos="top" active={isActive('app')} dim={isDim('app')} />
          <IsoOrb x={8} y={0.9} z={0.7} r={0.55} icon="🧠" label="LLM API" active={isActive('llm')} dim={isDim('llm')} />
          <IsoBlock x={7.6} y={3.4} z={0.25} h={0.7} color="blue" icon="🌦️" label="get_weather()" sublabel="weather API" active={isActive('tool')} dim={isDim('tool')} />
          <IsoConnector from={[1.6, 2.6, 0.6]} to={[3.8, 2.6, 0.6]} color="orange" active={isActive('user') || isActive('final')} dim={!(isActive('user') || isActive('final'))} bidirectional={isActive('final')} />
          {/* app <-> llm */}
          <IsoConnector from={[4.8, 2.4, 0.9]} to={[7.5, 1.0, 1.0]} color="violet" packets={2} active={isActive('req') || isActive('result')} dim={!(isActive('req') || isActive('result'))} label={isActive('req') ? 'messages + tools' : isActive('result') ? 'tool_result' : undefined} />
          <IsoConnector from={[7.5, 1.2, 0.8]} to={[4.8, 2.6, 0.7]} color="pink" packets={2} active={isActive('use') || isActive('final')} dim={!(isActive('use') || isActive('final'))} label={isActive('use') ? 'tool_use' : isActive('final') ? 'final text' : undefined} />
          {/* app <-> tool */}
          <IsoConnector from={[4.8, 3.0, 0.6]} to={[7.6, 3.9, 0.6]} color="blue" packets={2} bidirectional active={isActive('exec')} dim={!isActive('exec')} label={isActive('exec') ? 'HTTP call' : undefined} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. The N x M integration problem                                          */
/* -------------------------------------------------------------------------- */
const APPS = [
  { y: 0.4, icon: '💬', label: 'Chat app' },
  { y: 2.6, icon: '🧑‍💻', label: 'IDE agent' },
  { y: 4.8, icon: '🤖', label: 'Your agent' },
]
const SERVICES = [
  { y: 0, icon: '🐙', label: 'GitHub', color: 'ink' },
  { y: 1.7, icon: '💬', label: 'Slack', color: 'pink' },
  { y: 3.4, icon: '🐘', label: 'Postgres', color: 'blue' },
  { y: 5.1, icon: '📁', label: 'Drive', color: 'yellow' },
]

export function NxMScene({ withMcp }: { withMcp: boolean }) {
  return (
    <IsoScene unit={36} maxHeight={420} label={withMcp ? 'Three apps and four services all connected through one MCP protocol layer' : 'Three apps each wired directly to four services: twelve custom integrations'}>
      <IsoPlatform x={0} y={-0.4} w={11} d={6.9} />
      {APPS.map((a) => (
        <IsoBlock key={a.label} x={0.6} y={a.y} z={0.25} h={0.7} color="violet" icon={a.icon} label={a.label} />
      ))}
      {SERVICES.map((s) => (
        <IsoBlock key={s.label} x={9.2} y={s.y} z={0.25} h={0.7} color={s.color} icon={s.icon} label={s.label} />
      ))}
      {withMcp ? (
        [
          <IsoBlock key="bus" x={4.7} y={-0.2} z={0.25} w={1.2} d={6.4} h={0.35} color="aqua" glass labelPos="none" />,
          <IsoLabel key="bus-l" x={5.3} y={3} z={1.5} text="MCP" sub="one protocol · 3 + 4 = 7 connectors" variant="dark" />,
          ...APPS.map((a, i) => <IsoConnector key={`a${i}`} from={[1.6, a.y + 0.5, 0.6]} to={[4.7, a.y + 0.5, 0.5]} color="violet" packets={1} />),
          ...SERVICES.map((s, i) => <IsoConnector key={`s${i}`} from={[5.9, s.y + 0.5, 0.5]} to={[9.2, s.y + 0.5, 0.6]} color="aqua" packets={1} />),
        ]
      ) : (
        [<IsoLabel key="nxm" x={3.4} y={8.2} z={0} text="3 × 4 = 12 custom integrations" sub="each with its own auth, schema & bugs" variant="dark" />].concat(
        APPS.flatMap((a, i) =>
          SERVICES.map((s, j) => (
            <IsoConnector key={`${i}-${j}`} from={[1.6, a.y + 0.5, 0.6]} to={[9.2, s.y + 0.5, 0.6]} color={(['orange', 'red', 'pink'] as const)[i]} packets={1} width={1.6} />
          )),
        ))
      )}
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. MCP architecture: host, clients, servers                               */
/* -------------------------------------------------------------------------- */
export function McpArchitectureFlow() {
  return (
    <FlowPlayer
      title="MCP: host, clients and servers"
      steps={[
        {
          title: 'The host is the app you use',
          body: 'Claude Desktop, Claude Code, an IDE or your own agent. It owns the LLM conversation, the UI and the user’s permissions.',
          active: ['host', 'llm'],
        },
        {
          title: 'One MCP client per server',
          body: 'Inside the host, a small MCP client manages the connection to each server — one client ↔ one server. Servers never see each other.',
          active: ['c1', 'c2'],
        },
        {
          title: 'Local server over stdio',
          body: 'A local server runs as a subprocess on your machine. The client talks to it over stdin/stdout — no network, perfect for files, git or a local database.',
          active: ['c1', 'fs', 'stdio'],
        },
        {
          title: 'Remote server over Streamable HTTP',
          body: 'A remote server lives on the internet (e.g. GitHub’s or Linear’s official MCP server). The client sends JSON-RPC over HTTPS, authenticated with OAuth.',
          active: ['c2', 'gh', 'http'],
        },
        {
          title: 'Discover → list → call',
          body: (
            <>
              The client asks each server what it offers (<code>server/discover</code>, <code>tools/list</code>), the host shows those tools to the LLM,
              and when the model picks one the client sends <code>tools/call</code> to the right server and hands back the result.
            </>
          ),
          active: ['llm', 'c1', 'c2', 'stdio', 'http', 'fs', 'gh'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={400} label="A host application containing an LLM and two MCP clients, connected to a local filesystem server and a remote GitHub server">
          <IsoPlatform x={0} y={0} w={11.5} d={6.4} />
          <IsoPlatform x={0.4} y={0.4} w={4.4} d={5.4} h={0.2} z={0.25} color={isActive('host') ? '#e6dcff' : '#f3efe8'} label="Host app" active={isActive('host')} />
          <IsoOrb x={2} y={2} z={1.0} r={0.5} icon="🧠" label="LLM" active={isActive('llm')} dim={isDim('llm')} />
          <IsoBlock x={3.2} y={1.2} z={0.45} w={0.9} d={0.9} h={0.5} color="violet" icon="🔌" label="Client A" active={isActive('c1')} dim={isDim('c1')} />
          <IsoBlock x={1.2} y={3.6} z={0.45} w={0.9} d={0.9} h={0.5} color="violet" icon="🔌" label="Client B" active={isActive('c2')} dim={isDim('c2')} />
          <IsoServer x={9} y={0.7} z={0.25} s={0.85} color="ink" label="Filesystem server" sublabel="local · stdio" active={isActive('fs')} dim={isDim('fs')} />
          <IsoCloud x={8.8} y={5} z={1.7} icon="🐙" label="GitHub server" sublabel="remote · HTTPS + OAuth" active={isActive('gh')} dim={isDim('gh')} />
          <IsoConnector from={[4.1, 1.6, 0.7]} to={[9, 1.1, 0.7]} color="green" packets={2} bidirectional active={isActive('stdio')} dim={!isActive('stdio')} />
          <IsoConnector from={[2.1, 4.1, 0.7]} to={[8.2, 5, 1.3]} color="blue" packets={2} bidirectional active={isActive('http')} dim={!isActive('http')} />
          <IsoConnector from={[2.3, 2.0, 1.1]} to={[3.3, 1.6, 0.8]} color="violet" dim={!isActive('llm')} arrow={false} />
          <IsoConnector from={[2.0, 2.3, 1.1]} to={[1.6, 3.6, 0.8]} color="violet" dim={!isActive('llm')} arrow={false} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. A2A vs MCP                                                             */
/* -------------------------------------------------------------------------- */
export function A2AScene() {
  return (
    <IsoScene unit={38} maxHeight={430} label="Two agents from different organisations talking over A2A, each using its own tools over MCP">
      {/* org A (left on screen) */}
      <IsoPlatform x={0} y={6} w={5} d={5} color="#efe8dc" />
      <IsoText x={0.3} y={10.7} z={0.25} text="TRAVEL CO." size={12} color="#9d927f" />
      <IsoAgent x={1.6} y={6.6} z={0.25} color="violet" label="Trip-planner agent" />
      <IsoDatabase x={1} y={9.9} z={0.25} s={0.8} label="Bookings DB" />
      <IsoBlock x={3.6} y={9.5} z={0.25} h={0.5} color="blue" icon="🗺️" label="Maps API" />
      <IsoConnector from={[1.9, 7.4, 0.5]} to={[1.1, 9.5, 0.5]} color="aqua" dashed arrow={false} label="MCP" />
      <IsoConnector from={[2.3, 7.4, 0.5]} to={[3.9, 9.5, 0.5]} color="aqua" dashed arrow={false} />
      {/* org B (right on screen) */}
      <IsoPlatform x={6} y={0} w={5.4} d={5} color="#e8eef8" />
      <IsoText x={6.3} y={4.7} z={0.25} text="HOTEL CO." size={12} color="#8090a8" />
      <IsoAgent x={6.8} y={0.8} z={0.25} color="orange" label="Booking agent" />
      <IsoDocs x={10.4} y={0.2} z={0.25} count={2} label="Agent Card" />
      <IsoDatabase x={7.2} y={3.9} z={0.25} s={0.8} color="orange" label="Rooms DB" />
      <IsoBlock x={9.6} y={3.6} z={0.25} h={0.5} color="green" icon="💳" label="Payments" />
      <IsoConnector from={[7.1, 1.6, 0.5]} to={[7.2, 3.6, 0.5]} color="aqua" dashed arrow={false} label="MCP" />
      <IsoConnector from={[7.5, 1.6, 0.5]} to={[9.9, 3.6, 0.5]} color="aqua" dashed arrow={false} />
      {/* A2A link */}
      <IsoConnector from={[2.5, 7.1, 1.1]} to={[6.8, 1.5, 1.1]} color="violet" packets={3} bidirectional label="A2A · tasks & messages" width={3} />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. Eager vs lazy tool loading                                              */
/* -------------------------------------------------------------------------- */
const LAZY_SERVERS = [
  { y: 1, icon: '🐙', label: 'GitHub', sub: '26 tools', color: 'ink' },
  { y: 3.6, icon: '💬', label: 'Slack', sub: '11 tools', color: 'pink' },
  { y: 6.2, icon: '📈', label: 'Grafana', sub: '28 tools', color: 'orange' },
  { y: 8.8, icon: '🗄️', label: 'Orders DB', sub: '25 tools', color: 'blue' },
] as const

/* fill height of the "context window" tank per step (illustrative) */
const FILL = [2.5, 0.3, 0.3, 0.55, 0.75]
const FILL_TEXT = ['≈55K tokens of tool definitions', '≈3K: search tool + 3 hot tools', '≈3K + a 40-token search', '≈5K: +2 tools loaded on demand', '≈6.5K: + a 1.5K-token summary']

export function EagerVsLazyFlow() {
  return (
    <FlowPlayer
      title="Eager vs lazy tool loading"
      steps={[
        {
          title: '😬 Eager: every tool, every turn',
          body: (
            <>
              The naive host calls <code>tools/list</code> on every server and pastes all ~90 definitions into the prompt. That’s ≈55K tokens before
              the user says hello, re-sent on every step of the loop, and the model now has to choose between 90 look-alike tools.
            </>
          ),
          active: ['s0', 's1', 's2', 's3', 'eager', 'tank', 'llm'],
        },
        {
          title: '🪶 Lazy: a catalogue, not the whole library',
          body: (
            <>
              Mark the long tail <code>defer_loading: true</code>. The full definitions still travel with the request (or sit in your index), but only
              the search tool and the 3–5 hottest tools enter the model’s context.
            </>
          ),
          active: ['catalog', 'index', 'tank', 'llm', 'lazy'],
        },
        {
          title: '🔎 The model searches when it needs something',
          body: (
            <>
              “Refund order ORD-48213” → the model calls the tool-search tool with <code>"refund order"</code>. The search runs over names,
              descriptions and argument docs and returns 2 <code>tool_reference</code>s.
            </>
          ),
          active: ['llm', 'catalog', 'search'],
        },
        {
          title: '📥 Only the matches are loaded',
          body: (
            <>
              The API expands the references into full definitions, <em>appended</em> to the conversation (so the cached prefix survives). The model
              calls <code>stripe_create_refund</code> like any other tool.
            </>
          ),
          active: ['catalog', 'tank', 'expand', 'llm', 's3'],
        },
        {
          title: '📦 Results stay slim, too',
          body: (
            <>
              The orders tool returns 3 matching rows + a cursor, not 4,000 rows. Anything huge is spilled to storage and the model gets a summary and a
              handle. Lazy loading is about <strong>results</strong> as much as definitions.
            </>
          ),
          active: ['s3', 'tank', 'blob', 'result', 'llm'],
        },
      ]}
    >
      {({ step, isActive, isDim }) => {
        const fill = FILL[step]
        const eager = step === 0
        return (
          <IsoScene unit={34} maxHeight={430} label="Four MCP servers, a tool catalogue, a context-window tank whose fill level shows how many tokens are in the prompt, and the LLM">
            <IsoPlatform x={-0.8} y={-0.4} w={14.6} d={12.6} />
            {LAZY_SERVERS.map((s, i) => (
              <IsoBlock key={s.label} x={-0.2} y={s.y} z={0.25} h={0.7} color={s.color} icon={s.icon} label={s.label} sublabel={s.sub} active={isActive(`s${i}`)} dim={isDim(`s${i}`)} />
            ))}
            {/* catalogue / search index */}
            <IsoBlock x={6.4} y={8.8} z={0.25} w={1.6} d={1.2} h={0.5} color="aqua" icon="🗂️" label="Tool catalogue" sublabel="names + search index" active={isActive('catalog')} dim={isDim('catalog')} />
            {/* context window tank */}
            <IsoBlock x={7.2} y={1.2} z={0.25} w={2} d={2} h={2.8} color="white" glass labelPos="none" active={isActive('tank')} />
            <IsoBlock x={7.35} y={1.35} z={0.26} w={1.7} d={1.7} h={fill} color={eager ? 'red' : 'green'} labelPos="none" />
            <IsoLabel x={8.2} y={2.2} z={3.3} text="Context window" sub={FILL_TEXT[step]} variant="dark" />
            {/* blob store for spilled results */}
            <IsoBlock x={2.8} y={11} z={0.25} w={1.1} d={1.1} h={0.6} color="slate" icon="🪣" label="Spill store" sublabel="big results + handles" active={isActive('blob')} dim={isDim('blob')} />
            {/* LLM */}
            <IsoOrb x={12.6} y={1.2} z={0.9} r={0.6} icon="🧠" label="LLM" active={isActive('llm')} dim={isDim('llm')} />

            {/* eager: every server pours into the tank */}
            {LAZY_SERVERS.map((s, i) => (
              <IsoConnector key={`e${i}`} from={[0.8, s.y + 0.5, 0.6]} to={[7.2, 2.2, 1.0]} color="red" packets={2} active={isActive('eager')} dim={!isActive('eager')} />
            ))}
            {/* lazy: servers are indexed into the catalogue (names only) */}
            {LAZY_SERVERS.map((s, i) => (
              <IsoConnector key={`l${i}`} from={[0.8, s.y + 0.5, 0.5]} to={[6.4, 9.4, 0.5]} color="aqua" dashed arrow={false} active={isActive('lazy') || isActive('index')} dim={!(isActive('lazy') || isActive('index'))} />
            ))}
            {/* search + expansion */}
            <IsoConnector from={[12.4, 1.8, 0.8]} to={[8.0, 9.0, 0.7]} color="violet" packets={2} active={isActive('search')} dim={!isActive('search')} label={isActive('search') ? 'search "refund order"' : undefined} />
            <IsoConnector from={[7.2, 8.8, 0.7]} to={[8.0, 3.2, 0.7]} color="green" packets={2} active={isActive('expand')} dim={!isActive('expand')} label={isActive('expand') ? '2 tool_references' : undefined} />
            {/* tank <-> LLM */}
            <IsoConnector from={[9.2, 2.2, 1.0]} to={[12.0, 1.6, 1.0]} color="violet" packets={2} active={isActive('llm')} dim={!isActive('llm')} />
            {/* result: summary to tank, payload to blob */}
            <IsoConnector from={[0.8, 9.1, 0.6]} to={[7.4, 3.2, 0.8]} color="green" packets={1} active={isActive('result')} dim={!isActive('result')} label={isActive('result') ? 'summary + cursor' : undefined} />
            <IsoConnector from={[0.4, 9.8, 0.5]} to={[2.9, 11.2, 0.5]} color="slate" packets={2} active={isActive('result')} dim={!isActive('result')} />
          </IsoScene>
        )
      }}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  6. MCP gateway                                                             */
/* -------------------------------------------------------------------------- */
export function McpGatewayScene() {
  return (
    <IsoScene unit={36} maxHeight={400} label="Several agents connect to one MCP gateway, which authenticates, filters tools, rate-limits and audits before forwarding to MCP servers">
      <IsoPlatform x={-0.4} y={-0.4} w={13} d={8.2} />
      <IsoAgent x={0.4} y={0.4} z={0.25} color="violet" label="Support agent" />
      <IsoAgent x={0.4} y={3.4} z={0.25} color="orange" label="Coding agent" />
      <IsoPerson x={0.6} y={6.3} z={0.25} label="IDE user" />
      <IsoBlock x={5} y={2.4} z={0.25} w={1.8} d={2.2} h={1.3} color="aqua" glass icon="🛡️" label="MCP gateway" sublabel="auth · allowlist · filter · rate-limit · audit" />
      <IsoDatabase x={4.4} y={7.6} z={0.25} s={0.75} color="slate" label="Audit log" />
      <IsoBlock x={10.6} y={-0.2} z={0.25} h={0.7} color="ink" icon="🐙" label="GitHub" />
      <IsoBlock x={10.6} y={2.4} z={0.25} h={0.7} color="blue" icon="🐘" label="Postgres" />
      <IsoBlock x={10.6} y={5} z={0.25} h={0.7} color="pink" icon="💬" label="Slack" />
      <IsoConnector from={[1.3, 0.9, 0.6]} to={[5, 3.0, 0.8]} color="violet" packets={1} />
      <IsoConnector from={[1.3, 3.9, 0.6]} to={[5, 3.6, 0.8]} color="orange" packets={1} />
      <IsoConnector from={[1.2, 6.6, 0.6]} to={[5, 4.2, 0.8]} color="orange" packets={1} />
      <IsoConnector from={[6.8, 3.0, 0.8]} to={[10.6, 0.3, 0.6]} color="aqua" packets={1} />
      <IsoConnector from={[6.8, 3.5, 0.8]} to={[10.6, 2.9, 0.6]} color="aqua" packets={1} />
      <IsoConnector from={[6.8, 4.0, 0.8]} to={[10.6, 5.5, 0.6]} color="aqua" packets={1} />
      <IsoConnector from={[5.2, 4.6, 0.5]} to={[4.8, 7.7, 0.5]} color="slate" dashed arrow={false} />
    </IsoScene>
  )
}
