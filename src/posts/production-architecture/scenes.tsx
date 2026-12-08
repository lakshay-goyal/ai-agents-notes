import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoConnector,
  IsoCylinder,
  IsoDatabase,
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
    title: '① The front gate: API gateway',
    body: 'The browser sends the request over HTTPS. The gateway checks the login token (who are you? which tenant?), applies rate limits, and rejects junk before it costs you a single LLM token.',
    active: ['user', 'gateway'],
  },
  {
    title: '② The agent API writes things down, then answers fast',
    body: 'The agent service loads the session from Redis, inserts a run row in Postgres (with an idempotency key so a double-click does not create two runs), and replies “202 Accepted, here is your run_id” in ~50 ms.',
    active: ['api', 'redis', 'postgres'],
  },
  {
    title: '③ The job goes into the queue',
    body: 'The heavy work is a message on a queue, not a hanging HTTP request. If every worker is busy, the job simply waits its turn instead of timing out.',
    active: ['api', 'queue'],
  },
  {
    title: '④ A worker picks it up and runs the agent loop',
    body: 'A worker process claims the job. The loop (think → act → observe) runs here, checkpointing its progress to Postgres after every step so a crash never loses more than one step.',
    active: ['queue', 'workers', 'postgres'],
  },
  {
    title: '⑤ Thinking: every model call goes through the LLM gateway',
    body: 'One gateway holds the API keys, retries, timeouts, per-tenant budgets and provider fallbacks. If the primary provider returns 529 / overloaded, the call is retried elsewhere without the agent noticing.',
    active: ['workers', 'llmgw', 'llm'],
  },
  {
    title: '⑥ Acting: tools, retrieval and sandboxes',
    body: 'The agent searches the vector DB for relevant clauses, runs analysis code inside an isolated sandbox, and saves the generated report to object storage (big files never go in Postgres).',
    active: ['workers', 'vector', 'sandbox', 'storage'],
  },
  {
    title: '⑦ Live progress streams back to the browser',
    body: 'Each step is published to Redis; the agent API relays it to the browser over Server-Sent Events, so the user watches “Reading page 31 of 80…” instead of a frozen spinner.',
    active: ['workers', 'redis', 'api', 'gateway', 'user'],
  },
  {
    title: '⑧ Watching everything: observability',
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
            <IsoConnector from={v(3.3, -4.3, 0.7)} to={v(3.3, -0.9, 1.0)} color="orange" active={isActive('human')} dim={isDim('human')} />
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
            <IsoPerson {...pt(3.3, -5)} z={0} label="Manager ✍️" labelPos="top" {...p('human')} />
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
