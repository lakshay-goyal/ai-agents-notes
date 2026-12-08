import {
  CodeBlock,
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
  type IsoColor,
} from '@/kit'
import { loopCode } from './code'

/* -------------------------------------------------------------------------- */
/*  1. The workshop: pieces of the agent assembling, one build step at a time  */
/* -------------------------------------------------------------------------- */

const BUILD_STEPS = [
  { title: '① One API call', body: 'A single request to Claude: text in, text out. No tools, no loop — just the brain on the bench.', id: 'llm' },
  { title: '② Tools', body: 'Plain Python functions (calculator, clock) plus a @tool decorator that writes their JSON Schema for us.', id: 'tools' },
  { title: '③ The loop', body: 'The robot in the middle: call the model, run any tools it asks for, feed results back, repeat — with a step budget.', id: 'loop' },
  { title: '④ Safety net', body: 'Retries with backoff for flaky API calls, timeouts, and tool errors returned to the model instead of crashing.', id: 'safety' },
  { title: '⑤ Memory', body: 'Short-term: the messages list. Long-term: a tiny notes.json the agent can write to and search.', id: 'memory' },
  { title: '⑥ Streaming', body: 'Words flow to the user as they are generated, instead of a 10-second blank stare.', id: 'stream' },
  { title: '⑦ Tracing & cost', body: 'Every model call and tool call is logged as one JSON line, with tokens and dollars.', id: 'trace' },
  { title: '⑧ Tests', body: 'A fake LLM replays scripted replies so we can test the loop for free, in milliseconds.', id: 'tests' },
  { title: '⑨ Ship it', body: 'FastAPI wraps the agent in an HTTP endpoint that streams events with Server-Sent Events.', id: 'api' },
]

export function WorkshopScene() {
  return (
    <FlowPlayer title="🛠️ The workshop — watch the agent get assembled" steps={BUILD_STEPS.map((s, i) => ({ title: s.title, body: s.body, active: BUILD_STEPS.slice(0, i + 1).map((x) => x.id) }))}>
      {({ step }) => {
        const order = BUILD_STEPS.map((s) => s.id)
        const built = (id: string) => order.indexOf(id) <= step
        const isNew = (id: string) => order.indexOf(id) === step
        const dim = (id: string) => !built(id)
        return (
          <IsoScene unit={38} maxHeight={430} label="Workshop bench where the agent is assembled piece by piece">
            <IsoPlatform x={0} y={0} w={10} d={10} color="paper" />
            <IsoText x={0.3} y={9.7} z={0.25} text="WORKBENCH" size={12} color="#b9ae9c" />

            {/* wires */}
            <IsoConnector from={[4.6, 4.6, 0.9]} to={[2.1, 2.1, 1.1]} color="violet" dim={dim('llm') || dim('loop')} active={isNew('loop')} bidirectional />
            <IsoConnector from={[4.3, 4.9, 0.6]} to={[1.8, 5.0, 0.6]} color="blue" dim={dim('tools') || dim('loop')} active={isNew('loop')} bidirectional />
            <IsoConnector from={[5.0, 4.5, 0.6]} to={[6.2, 1.7, 0.6]} color="aqua" dim={dim('memory')} active={isNew('memory')} bidirectional />
            <IsoConnector from={[4.7, 5.2, 0.6]} to={[4.4, 8.6, 0.6]} color="orange" dim={dim('stream')} active={isNew('stream')} packets={3} duration={1.4} />
            <IsoConnector from={[5.2, 5.0, 0.4]} to={[8.0, 3.9, 0.4]} color="slate" dim={dim('trace')} active={isNew('trace')} />

            <IsoOrb x={1.5} y={1.5} z={0.6} r={0.62} icon="🧠" label="Claude API" sublabel="claude-sonnet-5-5" active={isNew('llm')} dim={dim('llm')} />
            <IsoBlock x={3.2} y={0.3} z={0.25} w={1.1} d={1.1} h={0.55} color="yellow" icon="🛡️" label="retries · timeouts" active={isNew('safety')} dim={dim('safety')} />
            <IsoBlock x={0.3} y={4.0} z={0.25} w={0.9} d={0.9} h={0.7} color="blue" icon="🧮" label="calculate" active={isNew('tools')} dim={dim('tools')} />
            <IsoBlock x={0.5} y={5.8} z={0.25} w={0.9} d={0.9} h={0.7} color="blue" icon="🕒" label="current_time" active={isNew('tools')} dim={dim('tools')} />
            <IsoAgent x={4.2} y={4.2} z={0.25} s={1.15} label="agent loop" sublabel="max_steps = 8" active={isNew('loop')} dim={dim('loop')} />
            <IsoDatabase x={6.4} y={1.2} z={0.25} label="notes.json" active={isNew('memory')} dim={dim('memory')} />
            <IsoServer x={8.0} y={3.2} z={0.25} s={0.8} units={2} label="trace.jsonl" active={isNew('trace')} dim={dim('trace')} />
            <IsoBlock x={8.2} y={6.2} z={0.25} w={0.9} d={0.9} h={0.5} color="green" icon="✅" label="pytest" active={isNew('tests')} dim={dim('tests')} />
            <IsoCloud x={7.0} y={8.4} z={1.3} s={0.85} icon="⚡" label="FastAPI /chat" active={isNew('api')} dim={dim('api')} />
            <IsoPerson x={4.2} y={9.0} z={0.25} label="you" active={isNew('stream')} dim={dim('stream')} />
          </IsoScene>
        )
      }}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. One loop iteration, mapped to the exact lines of code                  */
/* -------------------------------------------------------------------------- */

const LOOP_STEPS = [
  { title: 'You ask a question', body: 'The conversation starts as a list with one user message. This list IS the agent’s short-term memory.', active: ['user', 'msgs'], lines: [1, 2] },
  { title: 'Spend one step of the budget', body: 'Each pass through the for-loop is one “step”. When the budget runs out we stop, no matter what.', active: ['loop'], lines: [3, 19] },
  { title: 'Send everything to Claude', body: 'We send the system prompt, the tool menu and the whole conversation so far. The API remembers nothing between calls — we resend it every time.', active: ['loop', 'llm', 'msgs'], lines: [4, 5, 6, 7] },
  { title: 'Claude answers with a tool_use block', body: 'stop_reason is "tool_use". We append the assistant reply to messages exactly as received (every block).', active: ['llm', 'msgs'], lines: [8, 9] },
  { title: 'Your code runs the tool', body: 'The model never runs anything itself. It asked; we look up the Python function by name and call it with the JSON input.', active: ['loop', 'tool'], lines: [11, 12, 13, 14] },
  { title: 'Results go back as tool_result', body: 'Each result carries the tool_use_id it answers. All results go back in ONE user message — then we loop.', active: ['tool', 'msgs', 'loop'], lines: [15, 16, 17, 18] },
  { title: 'Claude says it’s done', body: 'Next time around, stop_reason is "end_turn": no more tools wanted. We return the text to the user.', active: ['llm', 'user'], lines: [9, 10] },
]

export function LoopIterationPlayer() {
  return (
    <FlowPlayer title="🔁 One trip around the loop — scene ↔ code" steps={LOOP_STEPS}>
      {({ step, isActive, isDim }) => (
        <div>
          <IsoScene unit={44} maxHeight={320} label="User, agent loop, Claude, tool and message list">
            <IsoPlatform x={0} y={0} w={6} d={6} />
            <IsoConnector from={[1.5, 4.9, 0.6]} to={[2.6, 3.4, 0.6]} color="orange" dim={isDim('user')} active={isActive('user')} bidirectional />
            <IsoConnector from={[2.7, 2.7, 0.9]} to={[1.4, 1.4, 1.2]} color="violet" dim={isDim('llm')} active={isActive('llm')} bidirectional />
            <IsoConnector from={[3.4, 2.7, 0.6]} to={[4.6, 1.7, 0.6]} color="blue" dim={isDim('tool')} active={isActive('tool')} bidirectional />
            <IsoConnector from={[3.3, 3.3, 0.5]} to={[4.3, 4.3, 0.4]} color="aqua" dim={isDim('msgs')} active={isActive('msgs')} />
            <IsoOrb x={0.9} y={0.9} z={0.7} r={0.55} icon="🧠" label="Claude" active={isActive('llm')} dim={isDim('llm')} />
            <IsoBlock x={4.5} y={0.8} z={0.25} h={0.7} color="blue" icon="🧮" label="calculate()" active={isActive('tool')} dim={isDim('tool')} />
            <IsoAgent x={2.5} y={2.5} z={0.25} label="your loop" active={isActive('loop')} dim={isDim('loop')} />
            <IsoPerson x={1.0} y={4.8} z={0.25} label="user" active={isActive('user')} dim={isDim('user')} />
            <IsoDocs x={4.3} y={4.3} z={0.25} s={0.8} count={Math.min(step + 1, 5)} label="messages[]" active={isActive('msgs')} dim={isDim('msgs')} />
          </IsoScene>
          <div className="mt-2">
            <CodeBlock title="the loop (step ③)" code={loopCode} highlight={LOOP_STEPS[step].lines} />
          </div>
        </div>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Message list anatomy                                                   */
/* -------------------------------------------------------------------------- */

export function MessagesStackScene() {
  const rows: { label: string; sub: string; color: 'orange' | 'violet' | 'aqua' | 'green' }[] = [
    { label: '① user', sub: '"18% tip on $86.40?"', color: 'orange' },
    { label: '② assistant', sub: 'text + tool_use(calculate)', color: 'violet' },
    { label: '③ user', sub: 'tool_result: "15.552"', color: 'aqua' },
    { label: '④ assistant', sub: '"That’s $15.55."', color: 'green' },
  ]
  const Z = 0.62
  return (
    <IsoScene unit={42} maxHeight={360} label="The conversation as a stack of message slabs">
      <IsoPlatform x={0} y={0} w={4} d={3} color="paper" />
      {rows.map((r, i) => (
        <IsoBlock key={i} x={0.5} y={0.5} z={0.25 + i * Z} w={3} d={2} h={0.45} color={r.color} labelPos="none" topText={i === rows.length - 1 ? 'messages[ ]' : undefined} />
      ))}
      {rows.map((r, i) =>
        i % 2 === 0 ? (
          <IsoLabel key={`l${i}`} x={6.2} y={1.2} z={0.5 + i * Z} text={r.label} sub={r.sub} />
        ) : (
          <IsoLabel key={`l${i}`} x={0.9} y={5.6} z={0.5 + i * Z} text={r.label} sub={r.sub} />
        ),
      )}
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  Shared layout helpers for the production scenes (screen units: u → right, v → down) */
/* -------------------------------------------------------------------------- */
const S3 = Math.sqrt(3)
type P3 = [number, number, number]
const cx = (u: number, v: number) => v + u / S3
const cy = (u: number, v: number) => v - u / S3
const pt = (u: number, v: number, z = 0.6): P3 => [cx(u, v), cy(u, v), z]
const box = (u: number, v: number, w = 1, d = 1) => ({ x: cx(u, v) - w / 2, y: cy(u, v) - d / 2 })

function Pads({ at }: { at: ([number, number] | [number, number, number])[] }) {
  return (
    <>
      {at.map(([u, v, size = 1.7], i) => (
        <IsoPlatform key={i} {...box(u, v, size, size)} w={size} d={size} />
      ))}
    </>
  )
}
Pads.isoLayer = -1

type PipeProps = { a: [number, number]; b: [number, number]; z?: number; z2?: number; color?: IsoColor; bidirectional?: boolean; active?: boolean; dim?: boolean; packets?: number }
function Pipe({ a, b, z = 0.6, z2, ...rest }: PipeProps) {
  return <IsoConnector from={pt(a[0], a[1], z)} to={pt(b[0], b[1], z2 ?? z)} {...rest} />
}
Pipe.isoLayer = -0.5

/* -------------------------------------------------------------------------- */
/*  4. Prompt caching: which part of the prefix is read, written, or missed    */
/* -------------------------------------------------------------------------- */

type CacheState = 'read' | 'write' | 'miss' | 'off'
const SEGMENTS = ['tools', 'system', 'user 1', 'asst 1', 'results', 'asst 2', 'user 2']
const CACHE_STEPS: { title: string; body: string; states: CacheState[]; marks: number[] }[] = [
  {
    title: 'Model call 1: nothing cached yet',
    body: 'The first request writes the prefix to the cache (🟨 a cache write costs ~1.25× normal input). Order is fixed: tools → system → messages.',
    states: ['write', 'write', 'write', 'off', 'off', 'off', 'off'],
    marks: [1, 2],
  },
  {
    title: 'Model call 2: the loop goes round',
    body: 'Same tools, same system prompt, same first turn — byte for byte — so they are 🟩 cache reads (0.05× on Sonnet 5.5). Only the new assistant turn and tool results are written.',
    states: ['read', 'read', 'read', 'write', 'write', 'off', 'off'],
    marks: [1, 4],
  },
  {
    title: 'Model call 3: still cheap',
    body: 'Every step re-sends the whole history, but almost all of it is a cache read. This is why caching is the #1 cost lever for agents.',
    states: ['read', 'read', 'read', 'read', 'read', 'write', 'write'],
    marks: [1, 6],
  },
  {
    title: 'The silent invalidator',
    body: 'Someone put today’s date and time in the system prompt. It changes every request, so everything after it is a 🟥 miss — full price plus a fresh write — on every single call. Move volatile facts into the newest user turn.',
    states: ['read', 'miss', 'miss', 'miss', 'miss', 'miss', 'miss'],
    marks: [],
  },
]
const CACHE_COLOR: Record<CacheState, IsoColor> = { read: 'green', write: 'yellow', miss: 'red', off: 'slate' }

export function CachePrefixFlow() {
  const W = 1.25
  const GAP = 0.2
  return (
    <FlowPlayer title="🧊 Prompt caching, one model call at a time" steps={CACHE_STEPS.map((s) => ({ title: s.title, body: s.body, active: [] }))}>
      {({ step }) => {
        const cur = CACHE_STEPS[step]
        return (
          <IsoScene unit={44} maxHeight={300} label="The request prefix as a row of slabs coloured by cache status">
            <IsoPlatform x={-0.4} y={-0.4} w={SEGMENTS.length * (W + GAP) + 0.6} d={2.8} color="paper" />
            {SEGMENTS.map((name, i) => {
              const st = cur.states[i]
              const label = name
              return (
                <IsoBlock key={name} x={i * (W + GAP)} y={0} z={0.25} w={W} d={2} h={st === 'off' ? 0.12 : 0.4} color={CACHE_COLOR[st]} labelPos="none" topText={label} dim={st === 'off'} active={st === 'miss'} />
              )
            })}
            {step === 3 && <IsoLabel x={1 * (W + GAP) + W / 2} y={-0.2} z={2.2} text="🕒 now() in the system prompt" variant="dark" />}
            {cur.marks.map((m) => (
              <IsoLabel key={m} x={m * (W + GAP) + W} y={0} z={0.9} text="📌 breakpoint" variant="dark" />
            ))}
          </IsoScene>
        )
      }}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. Lazy tool loading with tool search                                      */
/* -------------------------------------------------------------------------- */

const LIB_COLS = 4
const LIB_ROWS = 3
const PICKED = [1, 6, 7] // library slots the search finds

export function LazyToolsFlow() {
  const fills = [1.9, 0.25, 0.25, 0.55, 0.55]
  const fillColor: IsoColor[] = ['red', 'green', 'green', 'green', 'green']
  const lib = { x: cx(10.4, 0.6) - 1.8, y: cy(10.4, 0.6) - 1.3 }
  return (
    <FlowPlayer
      title="🔎 Lazy-loading tools: only pay for the tools you use"
      steps={[
        { title: 'Eager: every tool, every request', body: '5 MCP servers, 58 tools. All their names, descriptions and schemas are sent on every call — about 55K tokens before the user has said a word (Anthropic’s example). Similar tools also make the wrong pick more likely.', active: ['lib', 'ctx', 'load'] },
        { title: 'Lazy: mark the long tail defer_loading', body: 'Claude starts with the tool-search tool plus a couple of hot tools. The context window is almost empty.', active: ['ctx', 'search'] },
        { title: 'Claude searches when it needs something', body: '“refund customer order” → the server-side search matches 3 deferred tools in the library.', active: ['search', 'find', 'lib'] },
        { title: 'Only those definitions are appended', body: 'About 3K tokens instead of 55K. They are appended after the cached prefix, so the cache survives.', active: ['ctx', 'load'] },
        { title: 'Business as usual', body: 'Claude calls refund_payment; your loop executes it exactly like any other tool.', active: ['agent', 'ctx'] },
      ]}
    >
      {({ step, isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={400} label="Agent, a context window, a tool search tool and a library of deferred tools">
          <Pads at={[[0, 0], [3.8, 0, 2.0], [7.2, -2.6, 1.4]]} />
          <IsoPlatform x={lib.x - 0.3} y={lib.y - 0.3} w={LIB_COLS * 0.95 + 0.5} d={LIB_ROWS * 0.95 + 0.5} />
          <Pipe a={[0.7, 0]} b={[2.9, 0]} color="violet" bidirectional active={isActive('agent')} dim={isDim('agent') && isDim('ctx')} />
          <Pipe a={[8.4, 0.6]} b={[4.7, 0.3]} z={0.5} color="orange" packets={3} active={isActive('load')} dim={isDim('load')} />
          <Pipe a={[4.4, -0.8]} b={[6.6, -2.4]} z={0.8} z2={0.5} color="blue" bidirectional active={isActive('search')} dim={isDim('search')} />
          <Pipe a={[7.7, -2.0]} b={[9.4, -0.6]} z={0.5} color="blue" active={isActive('find')} dim={isDim('find')} />
          <IsoAgent {...box(0, 0, 1, 1)} z={0.25} label="Claude" active={isActive('agent')} dim={isDim('agent')} />
          <IsoBlock {...box(3.8, 0, 1.5, 1.5)} z={0.25} w={1.5} d={1.5} h={2.1} color="blue" glass label="context window" sublabel={step === 0 ? '~55K tokens of tools' : step < 3 ? '~0.5K + hot tools' : '+ ~3K appended'} active={isActive('ctx')} dim={isDim('ctx')} />
          <IsoBlock {...box(3.8, 0, 1.1, 1.1)} z={0.3} w={1.1} d={1.1} h={fills[step]} color={fillColor[step]} labelPos="none" />
          <IsoBlock {...box(7.2, -2.6, 0.9, 0.9)} z={0.25} w={0.9} d={0.9} h={0.6} color="aqua" icon="🔎" label="tool search" sublabel="never deferred" active={isActive('search')} dim={isDim('search') && step !== 0} />
          {Array.from({ length: LIB_COLS * LIB_ROWS }, (_, k) => {
            const i = k % LIB_COLS
            const j = Math.floor(k / LIB_COLS)
            const picked = PICKED.includes(k)
            const lit = step === 0 || (picked && step >= 2)
            return <IsoBlock key={k} x={lib.x + i * 0.95} y={lib.y + j * 0.95} z={0.25} w={0.6} d={0.6} h={0.4} color={lit ? 'orange' : 'slate'} labelPos="none" active={lit} dim={!lit} />
          })}
          <IsoLabel x={lib.x + LIB_COLS * 0.95 + 0.4} y={lib.y + LIB_ROWS * 0.95 / 2} z={0.3} text="58 deferred tools" sub="5 MCP servers" />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
