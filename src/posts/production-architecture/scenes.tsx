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
  IsoText,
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

export function CityFlow() {
  return (
    <div className="lg:-mx-24 xl:-mx-40">
      <FlowPlayer title="🏙️ The agent city — follow one request" steps={citySteps}>
        {(ctx) => {
          const { isActive, isDim } = ctx
          const p = (id: string) => ({ active: isActive(id), dim: isDim(id) })
          return (
            <IsoScene unit={40} maxHeight={600} label="Reference architecture for a production AI agent">
              <IsoPlatform x={-0.8} y={-0.2} w={16.4} d={11} />
              <IsoText x={-0.4} y={10.5} z={0.25} text="EDGE" size={13} color="#b9ae9c" />
              <IsoText x={4.2} y={10.5} z={0.25} text="CORE SERVICES" size={13} color="#b9ae9c" />
              <IsoText x={10.2} y={10.5} z={0.25} text="COMPUTE & DATA" size={13} color="#b9ae9c" />

              {/* pipes */}
              <Pipe ctx={ctx} a="user" b="gateway" from={[0.9, 4.5, 0.7]} to={[2.4, 4.5, 0.7]} color="orange" bidirectional />
              <Pipe ctx={ctx} a="gateway" b="api" from={[3.4, 4.5, 0.7]} to={[5, 4.5, 0.7]} color="orange" bidirectional />
              <Pipe ctx={ctx} a="api" b="redis" from={[5.5, 4, 0.6]} to={[5.5, 1.8, 0.6]} color="red" bidirectional />
              <Pipe ctx={ctx} a="api" b="postgres" from={[5.5, 5, 0.6]} to={[5.5, 6.9, 0.6]} color="blue" />
              <Pipe ctx={ctx} a="api" b="queue" from={[6, 4.5, 0.55]} to={[7.6, 4.5, 0.5]} color="yellow" />
              <Pipe ctx={ctx} a="queue" b="workers" from={[9.6, 4.5, 0.5]} to={[10.8, 4.5, 0.6]} color="yellow" />
              <Pipe ctx={ctx} a="workers" b="llmgw" from={[11.3, 4, 0.6]} to={[11.3, 1.8, 0.6]} color="violet" bidirectional />
              <Pipe ctx={ctx} a="llmgw" b="llm" from={[11.8, 1.3, 0.6]} to={[13.4, 1.3, 0.9]} color="violet" bidirectional packets={2} />
              <Pipe ctx={ctx} a="workers" b="sandbox" from={[11.8, 4.5, 0.6]} to={[13.8, 4.5, 0.6]} color="aqua" bidirectional />
              <Pipe ctx={ctx} a="workers" b="vector" from={[11.3, 5, 0.6]} to={[11.3, 6.9, 0.6]} color="pink" bidirectional />
              <Pipe ctx={ctx} a="workers" b="storage" from={[12.2, 5, 0.4]} to={[13.8, 7.5, 0.4]} route="elbow-y" color="slate" />
              <Pipe ctx={ctx} a="workers" b="postgres" from={[10.8, 4.95, 0.35]} via={[[10, 4.95, 0.35], [10, 7.4, 0.35]]} to={[6, 7.4, 0.35]} color="blue" />
              <Pipe ctx={ctx} a="workers" b="redis" from={[10.9, 4.05, 0.35]} via={[[10.2, 4.05, 0.35], [10.2, 1.3, 0.35]]} to={[6, 1.3, 0.35]} color="red" />
              <Pipe ctx={ctx} a="api" b="obs" from={[5.1, 5, 0.3]} via={[[4.4, 5, 0.3], [4.4, 9.4, 0.3]]} to={[7.8, 9.4, 0.3]} color="green" />

              {/* buildings */}
              <IsoPerson x={0.5} y={4.5} z={0.25} label="Web / mobile app" {...p('user')} />
              <IsoBlock x={2.4} y={4} z={0.25} h={1.2} color="orange" icon="🛡️" label="API gateway" sublabel="auth · rate limits" {...p('gateway')} />
              <IsoServer x={5} y={4} z={0.25} units={3} color="ink" label="Agent API" sublabel="FastAPI · stateless" {...p('api')} />
              <IsoCylinder x={5.5} y={1.3} z={0.25} r={0.5} h={0.8} color="red" rings={2} icon="⚡" label="Redis" sublabel="sessions · pub/sub" {...p('redis')} />
              <IsoDatabase x={5.5} y={7.4} z={0.25} color="blue" label="Postgres" sublabel="runs · state · checkpoints" {...p('postgres')} />
              <IsoBlock x={7.6} y={4.1} z={0.25} w={2} d={0.8} h={0.5} color="yellow" topText="QUEUE" label="Job queue" sublabel="jobs wait here" {...p('queue')} />
              <IsoAgent x={10.8} y={4} z={0.25} color="violet" label="Workers × N" sublabel="run the agent loop" {...p('workers')} />
              <IsoBlock x={10.8} y={0.8} z={0.25} h={0.9} color="aqua" icon="🔀" label="LLM gateway" sublabel="fallbacks · budgets" {...p('llmgw')} />
              <IsoOrb x={14} y={1.3} z={0.6} r={0.55} color="violet" icon="🧠" label="LLM providers" {...p('llm')} />
              <IsoBlock x={13.8} y={4} z={0.25} h={1.1} glass color="blue" icon="📦" label="Tools & sandboxes" {...p('sandbox')} />
              <IsoDatabase x={11.3} y={7.4} z={0.25} color="pink" label="Vector DB" sublabel="retrieval" {...p('vector')} />
              <IsoBlock x={13.8} y={7} z={0.25} h={0.8} color="slate" icon="🪣" label="Object storage" sublabel="files · reports" {...p('storage')} />
              <IsoBlock x={7.8} y={8.9} z={0.25} w={1.3} d={1} h={0.8} color="green" icon="📈" label="Observability" sublabel="traces · logs · metrics" {...p('obs')} />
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
          <IsoScene unit={42} maxHeight={430} label="A durable workflow surviving a crash and pausing for approval">
            <IsoPlatform x={-0.4} y={-1.8} w={13} d={7.4} />
            {STEP_NAMES.map((_, i) => (
              <IsoConnector
                key={`j${i}`}
                from={[1.1 + i * 2.45, 1.6, 0.3]}
                to={[6.2, 3.9, 0.45]}
                color="aqua"
                dashed
                arrow={false}
                packets={1}
                active={isActive(`s${i}`) && isActive('journal')}
                dim={!(isActive(`s${i}`) && isActive('journal'))}
              />
            ))}
            <IsoConnector from={[8.6, -0.8, 0.6]} to={[8.6, 0.6, 0.6]} color="orange" active={isActive('human')} dim={isDim('human')} />
            {STEP_NAMES.map((name, i) => {
              const st = STATE_STYLE[states[i]]
              return (
                <IsoBlock
                  key={name}
                  x={0.6 + i * 2.45}
                  y={0.6}
                  z={0.25}
                  h={0.8}
                  color={st.color}
                  icon={st.icon}
                  label={name}
                  {...p(`s${i}`)}
                />
              )
            })}
            <IsoDatabase x={6.2} y={4.4} z={0.25} color="aqua" label="Event history (journal)" sublabel="append-only" {...p('journal')} />
            <IsoServer x={1.2} y={3.8} z={0.25} s={0.8} units={2} label={step >= 2 ? 'Worker A 💀' : 'Worker A'} {...p('workerA')} />
            <IsoServer x={10.4} y={3.8} z={0.25} s={0.8} units={2} label="Worker B" {...p('workerB')} />
            <IsoPerson x={8.6} y={-1.2} z={0.25} label="Manager" {...p('human')} />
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
  return (
    <IsoScene unit={42} maxHeight={360} label="SSE is a one-way stream, WebSockets are a two-way channel">
      <IsoPlatform x={0} y={0} w={6} d={2.4} color="#f4efe6" />
      <IsoPlatform x={0} y={4} w={6} d={2.4} color="#eef3fb" />
      <IsoText x={0.2} y={2.25} z={0.25} text="SSE — plain HTTP" size={13} color="#9b8f7b" />
      <IsoText x={0.2} y={6.25} z={0.25} text="WEBSOCKET — own protocol" size={13} color="#7c8aa3" />

      <IsoConnector from={[4.3, 1.2, 0.7]} to={[1.6, 1.2, 0.7]} color="orange" packets={3} duration={1.6} label="tokens ↓ (one way)" />
      <IsoConnector from={[4.3, 5.2, 0.7]} to={[1.6, 5.2, 0.7]} color="blue" bidirectional packets={2} duration={1.8} label="both ways ⇅" />

      <IsoBlock x={0.6} y={0.7} z={0.25} icon="🖥️" color="white" label="Browser" sublabel="EventSource / fetch" />
      <IsoServer x={4.4} y={0.7} z={0.25} s={0.9} label="Server" />
      <IsoBlock x={0.6} y={4.7} z={0.25} icon="🖥️" color="white" label="Browser" sublabel="new WebSocket()" />
      <IsoServer x={4.4} y={4.7} z={0.25} s={0.9} label="Server" />
      <IsoLabel x={3} y={-0.6} z={1.6} text="Most agent UIs only need this one ↓" variant="dark" />
    </IsoScene>
  )
}
