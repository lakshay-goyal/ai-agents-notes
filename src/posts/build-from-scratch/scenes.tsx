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
            <IsoPlatform x={0} y={0} w={10} d={9} color="paper" />
            <IsoText x={0.3} y={8.7} z={0.25} text="WORKBENCH" size={12} color="#b9ae9c" />

            {/* wires */}
            <IsoConnector from={[4.5, 4.5, 0.9]} to={[2.2, 2.2, 1.1]} color="violet" dim={dim('llm') || dim('loop')} active={isNew('loop')} bidirectional />
            <IsoConnector from={[4.2, 4.8, 0.6]} to={[2.1, 5.6, 0.6]} color="blue" dim={dim('tools') || dim('loop')} active={isNew('loop')} bidirectional />
            <IsoConnector from={[5, 4.6, 0.6]} to={[7.1, 3.0, 0.6]} color="aqua" dim={dim('memory')} active={isNew('memory')} bidirectional />
            <IsoConnector from={[5, 5, 0.6]} to={[6.6, 7.3, 0.6]} color="orange" dim={dim('stream')} active={isNew('stream')} packets={3} duration={1.4} />
            <IsoConnector from={[5.1, 4.9, 0.4]} to={[8, 5.6, 0.4]} color="slate" dim={dim('trace')} active={isNew('trace')} dashed />

            <IsoOrb x={1.6} y={1.6} z={0.6} r={0.62} icon="🧠" label="Claude API" sublabel="claude-sonnet-5-5" active={isNew('llm')} dim={dim('llm')} />
            <IsoBlock x={0.7} y={4.4} z={0.25} w={1} d={1} h={0.7} color="blue" icon="🧮" label="calculate" active={isNew('tools')} dim={dim('tools')} />
            <IsoBlock x={0.7} y={6.3} z={0.25} w={1} d={1} h={0.7} color="blue" icon="🕒" label="current_time" active={isNew('tools')} dim={dim('tools')} />
            <IsoAgent x={4.1} y={4.1} z={0.25} s={1.15} label="agent loop" sublabel="max_steps = 8" active={isNew('loop')} dim={dim('loop')} />
            <IsoBlock x={4.3} y={1} z={0.25} w={1.1} d={1.1} h={0.55} color="yellow" icon="🛡️" label="retries · timeouts" active={isNew('safety')} dim={dim('safety')} />
            <IsoDatabase x={7.6} y={2.6} z={0.25} label="notes.json" active={isNew('memory')} dim={dim('memory')} />
            <IsoPerson x={6.8} y={7.6} z={0.25} label="you" active={isNew('stream')} dim={dim('stream')} />
            <IsoServer x={8.2} y={5.3} z={0.25} s={0.8} units={2} label="trace.jsonl" active={isNew('trace')} dim={dim('trace')} />
            <IsoBlock x={2.6} y={7.2} z={0.25} w={1} d={1} h={0.5} color="green" icon="✅" label="pytest" active={isNew('tests')} dim={dim('tests')} />
            <IsoCloud x={9.2} y={8.6} z={1.6} s={0.9} icon="⚡" label="FastAPI /chat" active={isNew('api')} dim={dim('api')} />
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
          <IsoScene unit={40} maxHeight={270} label="User, agent loop, Claude, tool and message list">
            <IsoPlatform x={0} y={0} w={9.5} d={3.6} />
            <IsoConnector from={[1.4, 2.4, 0.7]} to={[3.2, 2.0, 0.7]} color="orange" dim={isDim('user')} active={isActive('user')} bidirectional />
            <IsoConnector from={[4.4, 1.6, 0.8]} to={[5.6, 0.9, 1.0]} color="violet" dim={isDim('llm')} active={isActive('llm')} bidirectional />
            <IsoConnector from={[4.6, 2.2, 0.6]} to={[7.4, 2.4, 0.6]} color="blue" dim={isDim('tool')} active={isActive('tool')} bidirectional />
            <IsoConnector from={[4.0, 2.7, 0.5]} to={[4.4, 3.0, 0.4]} color="aqua" arrow={false} dim={isDim('msgs')} active={isActive('msgs')} />
            <IsoPerson x={0.9} y={2.3} z={0.25} label="user" active={isActive('user')} dim={isDim('user')} />
            <IsoAgent x={3.4} y={1.5} z={0.25} label="your loop" active={isActive('loop')} dim={isDim('loop')} />
            <IsoOrb x={6.2} y={0.7} z={0.7} r={0.55} icon="🧠" label="Claude" active={isActive('llm')} dim={isDim('llm')} />
            <IsoBlock x={7.6} y={1.9} z={0.25} h={0.7} color="blue" icon="🧮" label="calculate()" active={isActive('tool')} dim={isDim('tool')} />
            <IsoDocs x={4.6} y={2.9} z={0.25} s={0.8} count={step + 1} label="messages[]" active={isActive('msgs')} dim={isDim('msgs')} />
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
