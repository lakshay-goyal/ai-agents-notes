import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoConnector,
  IsoCylinder,
  IsoDatabase,
  IsoDocs,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
  type IsoColor,
  type Vec3,
} from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. The reference architecture "city", traced step by step                 */
/* -------------------------------------------------------------------------- */

const citySteps = [
  {
    title: 'The whole city at a glance',
    body: 'Every box here is a separate, replaceable service. Press play to follow ONE request — “read this 80-page contract and email me the risky clauses” — as it travels through.',
    active: [],
  },
  {
    title: 'The front gate: API gateway',
    body: 'The browser sends the request over HTTPS. The gateway checks the login token (who are you? which tenant?), applies rate limits, and rejects junk before it costs you a single LLM token.',
    active: ['user', 'gateway'],
  },
  {
    title: 'The agent API writes things down, then answers fast',
    body: 'The agent service loads the session from Redis, inserts a run row in Postgres (with an idempotency key so a double-click does not create two runs), and replies “202 Accepted, here is your run_id” in ~50 ms.',
    active: ['api', 'redis', 'postgres'],
  },
  {
    title: 'The job goes into the queue',
    body: 'The heavy work is a message on a queue, not a hanging HTTP request. If every worker is busy, the job simply waits its turn instead of timing out.',
    active: ['api', 'queue'],
  },
  {
    title: 'A worker picks it up and runs the agent loop',
    body: 'A worker process claims the job. The loop (think → act → observe) runs here, checkpointing its progress to Postgres after every step so a crash never loses more than one step.',
    active: ['queue', 'workers', 'postgres'],
  },
  {
    title: 'Thinking: every model call goes through the LLM gateway',
    body: 'One gateway holds the API keys, retries, timeouts, per-tenant budgets and provider fallbacks. If the primary provider returns 529 / overloaded, the call is retried elsewhere without the agent noticing.',
    active: ['workers', 'llmgw', 'llm'],
  },
  {
    title: 'Acting: tools, retrieval and sandboxes',
    body: 'The agent searches the vector DB for relevant clauses, runs analysis code inside an isolated sandbox, and saves the generated report to object storage (big files never go in Postgres).',
    active: ['workers', 'vector', 'sandbox', 'storage'],
  },
  {
    title: 'Live progress streams back to the browser',
    body: 'Each step is published to Redis; the agent API relays it to the browser over Server-Sent Events, so the user watches “Reading page 31 of 80…” instead of a frozen spinner.',
    active: ['workers', 'redis', 'api', 'gateway', 'user'],
  },
  {
    title: 'Watching everything: observability',
    body: 'Every hop emits OpenTelemetry traces, logs and metrics (tokens, cost, latency, errors) tagged with the same run_id — so when a customer says “it was slow”, you can see exactly which step was slow.',
    active: ['obs', 'api', 'workers'],
  },
]

type Ctx = { isActive: (id: string) => boolean; isDim: (id: string) => boolean }

function Pipe({
  ctx,
  a,
  b,
  from,
  to,
  via,
  route,
  color = 'ink',
  bidirectional,
  packets,
}: {
  ctx: Ctx
  a: string
  b: string
  from: Vec3
  to: Vec3
  via?: Vec3[]
  route?: 'straight' | 'elbow-x' | 'elbow-y'
  color?: IsoColor
  bidirectional?: boolean
  packets?: number
}) {
  const active = ctx.isActive(a) && ctx.isActive(b)
  const dim = ctx.isDim(a) || ctx.isDim(b)
  return <IsoConnector from={from} to={to} via={via} route={route} color={color} active={active} dim={dim} bidirectional={bidirectional} packets={packets} />
}

/** screen-aligned placement: c = columns (screen →), r = rows (screen ↓) */
const at = (c: number, r: number): [number, number] => [(r + c) / 2, (r - c) / 2]
const v = (c: number, r: number, z = 0.65): Vec3 => [...at(c, r), z]
const pt = (c: number, r: number) => {
  const [x, y] = at(c, r)
  return { x, y }
}

function Tile({ c, r, w = 1.5, d = 1.5, color }: { c: number; r: number; w?: number; d?: number; color: string }) {
  const [X, Y] = at(c, r)
  return <IsoPlatform x={X - w / 2} y={Y - d / 2} w={w} d={d} color={color} />
}

const EDGE = '#fbe6d8'
const CORE = '#ebe6fb'
const COMPUTE = '#dcf1ea'
const DATA = '#e1ecfa'

export function CityFlow() {
  // column / row of every building
  const C = { user: -9, gateway: -5.4, api: -1.8, queue: 1.8, workers: 5.4, sandbox: 9 }
  const TOP = 1.5
  const MID = 8
  const BOT = 14.5
  const HI = (TOP + MID) / 2
  const LO = (MID + BOT) / 2
  return (
    <div className="lg:-mx-8 2xl:-mx-16">
      <FlowPlayer title="🏙️ The agent city — follow one request" steps={citySteps}>
        {(ctx) => {
          const { isActive, isDim } = ctx
          const p = (id: string) => ({ active: isActive(id), dim: isDim(id) })
          const box = (c: number, r: number, w = 1, d = 1) => {
            const [X, Y] = at(c, r)
            return { x: X - w / 2, y: Y - d / 2 }
          }
          return (
            <IsoScene unit={52} maxHeight={620} label="Reference architecture for a production AI agent">
              {/* district tiles */}
              <Tile c={C.user} r={MID} color={EDGE} />
              <Tile c={C.gateway} r={MID} color={EDGE} />
              <Tile c={C.gateway} r={BOT} color={COMPUTE} />
              <Tile c={C.api} r={MID} color={CORE} />
              <Tile c={C.api} r={TOP} color={DATA} />
              <Tile c={C.api} r={BOT} color={DATA} />
              <Tile c={C.queue} r={MID} w={2.3} d={1.0} color={CORE} />
              <Tile c={C.workers} r={MID} color={COMPUTE} />
              <Tile c={C.workers} r={TOP} color={COMPUTE} />
              <Tile c={C.sandbox} r={TOP} color={COMPUTE} />
              <Tile c={C.sandbox} r={MID} color={COMPUTE} />
              <Tile c={C.workers} r={BOT} color={DATA} />
              <Tile c={C.sandbox} r={BOT} color={DATA} />

              {/* roads */}
              <Pipe ctx={ctx} a="user" b="gateway" from={v(C.user + 0.6, MID)} to={v(C.gateway - 0.8, MID)} color="orange" bidirectional />
              <Pipe ctx={ctx} a="gateway" b="api" from={v(C.gateway + 0.8, MID)} to={v(C.api - 0.8, MID)} color="orange" bidirectional />
              <Pipe ctx={ctx} a="api" b="redis" from={v(C.api, MID - 0.9)} to={v(C.api, TOP + 0.9)} color="red" bidirectional />
              <Pipe ctx={ctx} a="api" b="postgres" from={v(C.api, MID + 0.9)} to={v(C.api, BOT - 0.9)} color="blue" />
              <Pipe ctx={ctx} a="api" b="queue" from={v(C.api + 0.8, MID)} to={v(C.queue - 1.1, MID, 0.5)} color="yellow" />
              <Pipe ctx={ctx} a="queue" b="workers" from={v(C.queue + 1.1, MID, 0.5)} to={v(C.workers - 0.8, MID)} color="yellow" />
              <Pipe ctx={ctx} a="workers" b="llmgw" from={v(C.workers, MID - 0.9)} to={v(C.workers, TOP + 0.9)} color="violet" bidirectional />
              <Pipe ctx={ctx} a="llmgw" b="llm" from={v(C.workers + 0.8, TOP)} to={v(C.sandbox - 0.9, TOP, 1)} color="violet" bidirectional packets={2} />
              <Pipe ctx={ctx} a="workers" b="sandbox" from={v(C.workers + 0.8, MID)} to={v(C.sandbox - 0.8, MID)} color="aqua" bidirectional />
              <Pipe ctx={ctx} a="workers" b="vector" from={v(C.workers, MID + 0.9)} to={v(C.workers, BOT - 0.9)} color="pink" bidirectional />
              <Pipe ctx={ctx} a="workers" b="storage" from={v(C.workers + 0.6, MID + 0.7, 0.4)} to={v(C.sandbox - 0.7, BOT - 0.6, 0.4)} color="slate" />
              <Pipe ctx={ctx} a="workers" b="postgres" from={v(C.workers - 0.6, MID + 0.6, 0.4)} via={[v(C.workers - 1.2, LO, 0.4), v(C.api + 1.2, LO, 0.4)]} to={v(C.api + 1.2, BOT - 0.6, 0.4)} color="blue" />
              <Pipe ctx={ctx} a="workers" b="redis" from={v(C.workers - 0.6, MID - 0.6, 0.4)} via={[v(C.workers - 1.2, HI, 0.4), v(C.api + 1.2, HI, 0.4)]} to={v(C.api + 1.2, TOP + 0.6, 0.4)} color="red" />
              <Pipe ctx={ctx} a="api" b="obs" from={v(C.api - 0.5, MID + 0.7, 0.4)} to={v(C.gateway + 0.5, BOT - 0.7, 0.4)} color="green" />

              {/* buildings */}
              <IsoPerson {...pt(C.user, MID)} z={0.25} label="Web / mobile app" {...p('user')} />
              <IsoBlock {...box(C.gateway, MID)} z={0.25} h={1.2} color="orange" icon="🛡️" label="API gateway" sublabel="auth · rate limits" {...p('gateway')} />
              <IsoServer {...box(C.api, MID)} z={0.25} units={3} color="ink" label="Agent API" sublabel="FastAPI · stateless" {...p('api')} />
              <IsoCylinder {...pt(C.api, TOP)} z={0.25} r={0.5} h={0.8} color="red" rings={2} icon="⚡" label="Redis" sublabel="sessions · pub/sub" {...p('redis')} />
              <IsoDatabase {...pt(C.api, BOT)} z={0.25} color="blue" label="Postgres" sublabel="runs · state · checkpoints" {...p('postgres')} />
              <IsoBlock {...box(C.queue, MID, 2, 0.8)} z={0.25} w={2} d={0.8} h={0.5} color="yellow" topText="QUEUE" label="Job queue" sublabel="jobs wait their turn" {...p('queue')} />
              <IsoAgent {...box(C.workers, MID)} z={0.25} color="violet" label="Workers × N" sublabel="run the agent loop" {...p('workers')} />
              <IsoBlock {...box(C.workers, TOP)} z={0.25} h={0.9} color="aqua" icon="🔀" label="LLM gateway" sublabel="fallbacks · budgets" {...p('llmgw')} />
              <IsoOrb {...pt(C.sandbox, TOP)} z={0.45} r={0.55} color="violet" icon="🧠" label="LLM providers" sublabel="several vendors" {...p('llm')} />
              <IsoBlock {...box(C.sandbox, MID)} z={0.25} h={1.1} glass color="blue" icon="📦" label="Tools & sandboxes" sublabel="E2B · MCP · APIs" {...p('sandbox')} />
              <IsoDatabase {...pt(C.workers, BOT)} z={0.25} color="pink" label="Vector DB" sublabel="retrieval & memory" {...p('vector')} />
              <IsoBlock {...box(C.sandbox, BOT)} z={0.25} h={0.8} color="slate" icon="🪣" label="Object storage" sublabel="files · reports" {...p('storage')} />
              <IsoBlock {...box(C.gateway, BOT, 1.1, 1.1)} z={0.25} w={1.1} d={1.1} h={0.8} color="green" icon="📈" label="Observability" sublabel="traces · logs · metrics" {...p('obs')} />
            </IsoScene>
          )
        }}
      </FlowPlayer>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Durable execution: crash, replay, pause for approval, resume           */
/* -------------------------------------------------------------------------- */

type StepState = 'todo' | 'run' | 'done' | 'crash' | 'replay' | 'wait'
const STATE_STYLE: Record<StepState, { color: IsoColor; icon?: string }> = {
  todo: { color: 'paper' },
  run: { color: 'blue', icon: '⚙️' },
  done: { color: 'green', icon: '✅' },
  crash: { color: 'red', icon: '💥' },
  replay: { color: 'aqua', icon: '♻️' },
  wait: { color: 'yellow', icon: '⏸️' },
}

const STEP_NAMES = ['1 · plan (LLM)', '2 · search docs', '3 · draft reply', '4 · approve refund', '5 · send email']

const durableStates: StepState[][] = [
  ['run', 'todo', 'todo', 'todo', 'todo'],
  ['done', 'run', 'todo', 'todo', 'todo'],
  ['done', 'done', 'crash', 'todo', 'todo'],
  ['replay', 'replay', 'run', 'todo', 'todo'],
  ['done', 'done', 'done', 'wait', 'todo'],
  ['done', 'done', 'done', 'done', 'run'],
  ['done', 'done', 'done', 'done', 'done'],
]

const durableSteps = [
  {
    title: 'Step 1 runs — and its result is written to the journal',
    body: 'The durable engine records “step 1 finished, here is its output” in an append-only event history before moving on. That record is the save point.',
    active: ['workerA', 's0', 'journal'],
  },
  {
    title: 'Step 2 runs — also journaled',
    body: 'Each tool call or LLM call is a separate, recorded step (Temporal calls them activities, Inngest/DBOS call them steps).',
    active: ['workerA', 's1', 'journal'],
  },
  {
    title: '💥 The worker dies in the middle of step 3',
    body: 'A deploy, an out-of-memory kill, a spot instance reclaimed… In a plain script, this run is now lost — and you have paid for steps 1 and 2 for nothing.',
    active: ['workerA', 's2'],
  },
  {
    title: 'Another worker resumes from the journal',
    body: 'Worker B replays the history: steps 1 and 2 are NOT executed again — their saved outputs are read from the journal (no duplicate LLM bill, no duplicate side effects). Step 3 is retried.',
    active: ['workerB', 's0', 's1', 's2', 'journal'],
  },
  {
    title: '⏸️ Step 4 needs a human: the workflow sleeps',
    body: 'The workflow waits for an “approve” signal. No worker is held and no memory is used while it waits — it can wait three minutes or three days.',
    active: ['s3', 'human', 'journal'],
  },
  {
    title: '✍️ The manager clicks “Approve” → the run wakes up',
    body: 'The approval arrives as a signal/event, gets journaled, and any free worker picks the run up exactly where it stopped.',
    active: ['human', 's3', 's4', 'workerB'],
  },
  {
    title: 'Done — with a complete audit trail',
    body: 'The journal now holds every step, input, output, retry and approval. That is also your audit log and your debugging tool.',
    active: ['s0', 's1', 's2', 's3', 's4', 'journal'],
  },
]

export function DurableFlow() {
  return (
    <FlowPlayer title="♾️ Durable execution: save points for your agent" steps={durableSteps}>
      {({ step, isActive, isDim }) => {
        const states = durableStates[step]
        const p = (id: string) => ({ active: isActive(id), dim: isDim(id) })
        return (
          <IsoScene unit={44} maxHeight={440} label="A durable workflow surviving a crash and pausing for approval">
            {STEP_NAMES.map((_, i) => (
              <Tile key={`t${i}`} c={(i - 2) * 3.3} r={0} w={1.5} d={1.5} color="#efe9df" />
            ))}
            <Tile c={0} r={6} w={1.6} d={1.6} color="#dcf1ea" />
            <Tile c={-6.6} r={6} w={1.4} d={1.4} color="#efe9df" />
            <Tile c={6.6} r={6} w={1.4} d={1.4} color="#efe9df" />
            {STEP_NAMES.map((_, i) => (
              <IsoConnector
                key={`j${i}`}
                from={v((i - 2) * 3.3, 0.8, 0.4)}
                to={v(0, 5.2, 0.6)}
                color="aqua"
                arrow={false}
                active={isActive(`s${i}`) && isActive('journal')}
                dim={!(isActive(`s${i}`) && isActive('journal'))}
              />
            ))}
            <IsoConnector from={v(3.3, 3.0, 0.6)} to={v(3.3, 0.9, 0.5)} color="orange" active={isActive('human')} dim={isDim('human')} />
            {STEP_NAMES.map((name, i) => {
              const st = STATE_STYLE[states[i]]
              const q = pt((i - 2) * 3.3, 0)
              return (
                <IsoBlock
                  key={name}
                  x={q.x - 0.5}
                  y={q.y - 0.5}
                  z={0.25}
                  h={0.8}
                  color={st.color}
                  icon={st.icon}
                  label={name}
                  labelPos={i % 2 === 1 ? 'top' : 'bottom'}
                  {...p(`s${i}`)}
                />
              )
            })}
            <IsoDatabase {...pt(0, 6)} z={0.25} color="aqua" label="Event history (journal)" sublabel="append-only" {...p('journal')} />
            <IsoServer {...(() => { const q = pt(-6.6, 6); return { x: q.x - 0.4, y: q.y - 0.4 } })()} z={0.25} s={0.8} units={2} label={step >= 2 ? 'Worker A 💀' : 'Worker A'} {...p('workerA')} />
            <IsoServer {...(() => { const q = pt(6.6, 6); return { x: q.x - 0.4, y: q.y - 0.4 } })()} z={0.25} s={0.8} units={2} label="Worker B" {...p('workerB')} />
            <IsoPerson {...pt(3.3, 3.7)} z={0} label="Manager ✍️" {...p('human')} />
          </IsoScene>
        )
      }}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. SSE vs WebSockets                                                      */
/* -------------------------------------------------------------------------- */

export function StreamScene() {
  const lane = (r: number, title: string, sub: string, color: IsoColor, both: boolean, browserSub: string) => {
    const b = pt(-3.8, r)
    const sv = pt(3.8, r)
    return [
      <Tile key={`tb${r}`} c={-3.8} r={r} color="#f4efe6" />,
      <Tile key={`ts${r}`} c={3.8} r={r} color="#f4efe6" />,
      <IsoConnector
        key={`c${r}`}
        from={v(3.0, r, 0.7)}
        to={v(-3.0, r, 0.7)}
        color={color}
        bidirectional={both}
        packets={both ? 2 : 3}
        duration={both ? 1.9 : 1.5}
        label={both ? 'messages both ways ⇄' : 'tokens & events → browser'}
      />,
      <IsoBlock key={`b${r}`} x={b.x - 0.5} y={b.y - 0.5} z={0.25} icon="🖥️" color="white" label="Browser" sublabel={browserSub} />,
      <IsoServer key={`s${r}`} x={sv.x - 0.45} y={sv.y - 0.45} z={0.25} s={0.9} label="Your server" />,
      <IsoLabel key={`l${r}`} {...pt(0, r)} z={1.85} text={title} sub={sub} variant="dark" />,
    ]
  }
  return (
    <IsoScene unit={46} maxHeight={420} label="SSE is a one-way stream, WebSockets are a two-way channel">
      {lane(0, 'SSE', 'plain HTTP · one way · auto-reconnect', 'orange', false, 'EventSource / fetch')}
      {lane(7, 'WebSocket', 'own protocol · two way', 'blue', true, 'new WebSocket()')}
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Tools & MCP at scale: lazy loading + stateless servers behind a gateway */
/* -------------------------------------------------------------------------- */

const mcpSteps = [
  {
    title: 'The naive way: every tool schema in every request',
    body: 'Five MCP servers (GitHub, Slack, Sentry, Grafana, Splunk) can add ~55k tokens of tool definitions before the agent reads a single word of the task. You pay for them on every call, they push real context out, and tool choice gets worse past ~30–50 tools.',
    active: ['ctx', 'worker', 'catalog', 's1', 's2', 's3'],
  },
  {
    title: 'Lazy loading: send the catalog, but load almost nothing',
    body: 'Mark tools defer_loading: true. The full definitions still travel in the request, but only the tool-search tool and your 3–5 “hot” tools enter the model’s context. The context window stays small and the cached prefix stays stable.',
    active: ['ctx', 'worker', 'search'],
  },
  {
    title: 'The model searches the catalog when it needs a tool',
    body: '“I need to look up an invoice” → the agent calls tool search (regex or BM25). By default up to 5 matching definitions are appended to the conversation — appended, not swapped, so the prompt cache survives.',
    active: ['worker', 'search', 'catalog'],
  },
  {
    title: 'Every call goes through an MCP gateway',
    body: 'One choke point for tools, like the LLM gateway is for models: it injects tenant-scoped credentials, enforces the per-tenant tool allowlist, rate-limits on the Mcp-Method / Mcp-Name headers, and logs every call with the run_id.',
    active: ['worker', 'gateway', 'policy'],
  },
  {
    title: 'Stateless MCP servers scale like any web service',
    body: 'Since the 2026-07-28 MCP spec dropped protocol sessions, any request can hit any replica behind a plain round-robin load balancer — no sticky sessions, no shared session store. Scale each server on its own.',
    active: ['gateway', 's1', 's2', 's3'],
  },
  {
    title: 'Trim the result before it reaches the model',
    body: 'Tool outputs cost context too — often more than the schemas. Return only the fields needed, paginate with a cursor, and park big blobs in object storage behind a handle. The context grows a little, not a lot.',
    active: ['gateway', 'worker', 'ctx'],
  },
]

export function McpScaleFlow() {
  const MAIN = 3.5
  const TOPR = -3
  const BOTR = 10
  return (
    <div className="lg:-mx-6">
      <FlowPlayer title="🔌 Tools at scale: lazy loading + a gateway in front of stateless MCP servers" steps={mcpSteps}>
        {(ctx) => {
          const { step, isActive, isDim } = ctx
          const p = (id: string) => ({ active: isActive(id), dim: isDim(id) })
          const box = (c: number, r: number, w = 1, d = 1) => {
            const [X, Y] = at(c, r)
            return { x: X - w / 2, y: Y - d / 2 }
          }
          const eager = step === 0
          const ctxH = eager ? 2.6 : step === 5 ? 0.95 : 0.6
          const ctxSub = eager ? '~55k tokens of tool schemas' : step >= 2 ? 'search + 3–5 tools loaded' : 'search tool + hot tools only'
          return (
            <IsoScene unit={46} maxHeight={560} label="Lazy tool loading and a gateway in front of stateless MCP servers">
              <Tile c={-10} r={MAIN} color={CORE} />
              <Tile c={-5} r={MAIN} color={COMPUTE} />
              <Tile c={-5} r={TOPR} color={CORE} />
              <Tile c={0.5} r={TOPR} color={DATA} />
              <Tile c={1} r={MAIN} color={EDGE} />
              <Tile c={1} r={BOTR} color={EDGE} />
              <Tile c={7} r={TOPR} color={COMPUTE} />
              <Tile c={7} r={MAIN} color={COMPUTE} />
              <Tile c={7} r={BOTR} color={COMPUTE} />

              <Pipe ctx={ctx} a="ctx" b="worker" from={v(-9.2, MAIN)} to={v(-5.8, MAIN)} color="violet" bidirectional />
              <Pipe ctx={ctx} a="worker" b="search" from={v(-5, MAIN - 0.9)} to={v(-5, TOPR + 0.9)} color="aqua" bidirectional />
              <Pipe ctx={ctx} a="search" b="catalog" from={v(-4.2, TOPR)} to={v(-0.4, TOPR)} color="aqua" bidirectional />
              <Pipe ctx={ctx} a="worker" b="gateway" from={v(-4.2, MAIN)} to={v(0.2, MAIN)} color="orange" bidirectional />
              <Pipe ctx={ctx} a="gateway" b="policy" from={v(1, MAIN + 0.9)} to={v(1, BOTR - 0.9)} color="red" />
              <Pipe ctx={ctx} a="gateway" b="s1" from={v(1.7, MAIN - 0.5)} to={v(6.2, TOPR + 0.5)} color="green" packets={1} />
              <Pipe ctx={ctx} a="gateway" b="s2" from={v(1.8, MAIN)} to={v(6.2, MAIN)} color="green" packets={1} />
              <Pipe ctx={ctx} a="gateway" b="s3" from={v(1.7, MAIN + 0.5)} to={v(6.2, BOTR - 0.5)} color="green" packets={1} />
              {eager && <Pipe ctx={ctx} a="catalog" b="ctx" from={v(0.5, TOPR - 0.8, 0.9)} via={[v(-10, TOPR - 0.8, 0.9)]} to={v(-10, MAIN - 0.9, 0.9)} color="red" packets={3} />}

              <IsoBlock
                {...box(-10, MAIN, 1.1, 1.1)}
                z={0.25}
                w={1.1}
                d={1.1}
                h={ctxH}
                color={eager ? 'red' : 'green'}
                icon="🪟"
                label="Context window"
                sublabel={ctxSub}
                {...p('ctx')}
              />
              <IsoAgent {...box(-5, MAIN)} z={0.25} color="violet" label="Agent worker" sublabel="one run" {...p('worker')} />
              <IsoBlock {...box(-5, TOPR)} z={0.25} h={0.7} color="aqua" icon="🔎" label="Tool search" sublabel="regex · BM25 · custom" {...p('search')} />
              <IsoDocs {...box(0.5, TOPR, 0.8, 1)} z={0.25} count={5} color="blue" label="Deferred catalog" sublabel="hundreds of schemas" {...p('catalog')} />
              <IsoBlock {...box(1, MAIN, 1.1, 1.1)} z={0.25} w={1.1} d={1.1} h={1.1} color="orange" icon="🚪" label="MCP gateway" sublabel="auth · allowlist · limits" {...p('gateway')} />
              <IsoBlock {...box(1, BOTR)} z={0.25} h={0.6} color="red" icon="📜" label="Tenant policy" sublabel="which tools, which creds" {...p('policy')} />
              <IsoServer {...box(7, TOPR, 0.9, 0.9)} z={0.25} s={0.9} units={2} label="GitHub MCP × 3" sublabel="stateless replicas" {...p('s1')} />
              <IsoServer {...box(7, MAIN, 0.9, 0.9)} z={0.25} s={0.9} units={2} label="CRM MCP × 2" {...p('s2')} />
              <IsoServer {...box(7, BOTR, 0.9, 0.9)} z={0.25} s={0.9} units={2} label="Docs MCP × 2" {...p('s3')} />
            </IsoScene>
          )
        }}
      </FlowPlayer>
    </div>
  )
}
