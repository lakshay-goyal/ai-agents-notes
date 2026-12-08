import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoConnector,
  IsoCylinder,
  IsoLabel,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoText,
} from '@/kit'
import { Waterfall, type WSpan } from './Waterfall'

/** screen-space helper: U = screen right, V = screen down (tile units) → iso x,y */
const at = (U: number, V: number) => ({ x: (U + V) / 2, y: (V - U) / 2 })
const mid = (U: number, V: number, w: number, z: number): [number, number, number] => {
  const p = at(U, V)
  return [p.x + w / 2, p.y + w / 2, z]
}

/* -------------------------------------------------------------------------- */
/*  1. A trace as a 3D "span cake": x = time, height = nesting depth          */
/* -------------------------------------------------------------------------- */

export function SpanStackScene() {
  // time runs along iso x (k units per second); stacking height = nesting depth
  const k = 0.6
  const L = 0.5 // layer height
  const D = 2.2 // depth (y) of the slabs
  const child = (t0: number, t1: number, color: string, key: string) => (
    <IsoBlock key={key} x={t0 * k} y={0.15} z={0.25 + L} w={(t1 - t0) * k} d={D - 0.3} h={L} color={color} labelPos="none" />
  )
  return (
    <IsoScene unit={44} maxHeight={380} label="A trace drawn as stacked blocks: the root span at the bottom spans the whole run; child spans sit on top of it at the moments they happened">
      <IsoPlatform x={-0.3} y={-0.3} w={14.2 * k + 0.6} d={D + 0.9} color="#f3f1ec" />
      <IsoText x={0} y={D + 0.45} z={0.25} text="TIME →   0 s · · · 14.2 s" size={12} color="#9a937f" />
      {/* depth 0: the root span */}
      <IsoBlock x={0} y={0} z={0.25} w={14.2 * k} d={D} h={L} color="violet" labelPos="none" />
      {/* depth 1: children */}
      {child(0.2, 2.1, 'blue', 'c1')}
      {child(2.15, 2.95, 'aqua', 'c2')}
      {child(3, 4.6, 'blue', 'c3')}
      {child(4.65, 9.65, 'red', 'c4')}
      {child(9.7, 10.3, 'aqua', 'c5')}
      {child(10.35, 13.9, 'blue', 'c6')}
      {/* depth 2: grandchild inside the search tool */}
      <IsoBlock x={2.2 * k} y={0.3} z={0.25 + 2 * L} w={0.6 * k} d={D - 0.6} h={L} color="yellow" labelPos="none" />

      <IsoLabel x={1.15 * k} y={D - 0.15} z={1.25} text="① LLM: plan" dy={-8} />
      <IsoLabel x={2.5 * k} y={1.1} z={1.75} text="② search_kb → vector search" variant="dark" dy={-62} />
      <IsoLabel x={7.15 * k} y={1.1} z={1.25} text="③ get_order — timeout ✗" color="red" dy={-30} />
      <IsoLabel x={12.1 * k} y={1.1} z={1.25} text="④ LLM: final answer" dy={-26} />
      <IsoLabel x={7.1 * k} y={D} z={0.25} text="root span: invoke_agent (the whole run)" variant="dark" dy={30} />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Trace waterfall FlowPlayer                                             */
/* -------------------------------------------------------------------------- */

export const TRACE: WSpan[] = [
  { id: 'root', name: 'invoke_agent support-bot', kind: 'agent', start: 0, dur: 14200, depth: 0, meta: '$0.031' },
  { id: 'gin', name: 'input_guardrail', kind: 'guardrail', start: 20, dur: 160, depth: 1 },
  { id: 'llm1', name: 'chat claude-sonnet-5-5', kind: 'llm', start: 200, dur: 1900, depth: 1, meta: '2.4k→180 tok' },
  { id: 'kb', name: 'execute_tool search_kb', kind: 'tool', start: 2150, dur: 800, depth: 1 },
  { id: 'vec', name: 'retrieval vector_search', kind: 'retrieval', start: 2200, dur: 600, depth: 2, meta: 'k=8' },
  { id: 'llm2', name: 'chat claude-sonnet-5-5', kind: 'llm', start: 3000, dur: 1600, depth: 1, meta: '4.1k→95 tok' },
  { id: 'ord1', name: 'execute_tool get_order', kind: 'tool', start: 4650, dur: 5000, depth: 1, error: true, meta: 'TimeoutError' },
  { id: 'ord2', name: 'execute_tool get_order', kind: 'tool', start: 9700, dur: 600, depth: 1, meta: 'cache_hit=true' },
  { id: 'llm3', name: 'chat claude-sonnet-5-5', kind: 'llm', start: 10350, dur: 3550, depth: 1, meta: '4.6k→420 tok' },
  { id: 'gout', name: 'output_guardrail', kind: 'guardrail', start: 13950, dur: 230, depth: 1 },
]

export function WaterfallFlow() {
  return (
    <FlowPlayer
      title="Walking through one trace, span by span"
      steps={[
        { title: 'The root span = the whole run', body: 'invoke_agent wraps everything: 14.2 s end-to-end, $0.031. Every other span is its child (or grandchild). Same trace_id on all of them.', active: ['root'] },
        { title: 'Guardrail, then the first LLM call', body: 'The input guardrail is fast (160 ms). The first chat span plans the work: 2.4k input tokens, 180 output tokens, finish_reason = tool_use.', active: ['gin', 'llm1'] },
        { title: 'A tool span with a child of its own', body: 'search_kb is a tool span; inside it, a retrieval span shows the vector search took 600 ms of its 800 ms. Nesting tells you where time really goes.', active: ['kb', 'vec'] },
        { title: 'The red bar: a 5-second timeout', body: 'get_order hit the 5 s timeout. The span has status ERROR, error.type = TimeoutError and the exception recorded as an event. One third of the whole run is spent here.', active: ['ord1'] },
        { title: 'The retry “worked”… suspiciously fast', body: 'The retry returned in 600 ms with cache_hit=true. That attribute will matter later when we debug a wrong answer.', active: ['ord2'] },
        { title: 'Final answer and output check', body: 'The last chat span is the longest LLM call (3.55 s, 420 output tokens — generating text is the slow part). The output guardrail passes. Done.', active: ['llm3', 'gout'] },
      ]}
    >
      {({ active }) => (
        <div className="py-2">
          <Waterfall spans={TRACE} active={active} title="trace 4bf92f35…a3ce · support-bot · user u_93f1 · session s_77c2" />
        </div>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. The telemetry pipeline (FlowPlayer)                                    */
/* -------------------------------------------------------------------------- */

export function PipelineFlow() {
  const app = { U: 0, V: 0 }
  const col = { U: 4.6, V: 0 }
  const b1 = { U: 9.2, V: -5.8 }
  const b2 = { U: 9.2, V: 0 }
  const b3 = { U: 9.2, V: 6.8 }
  const judge = { U: 15.2, V: -5.8 }
  return (
    <FlowPlayer
      title="From your agent to a dashboard: the telemetry pipeline"
      steps={[
        { title: 'Your agent emits spans', body: 'The OpenTelemetry SDK (or an auto-instrumentation library like OpenInference / OpenLLMetry) creates a span for each agent run, LLM call and tool call, using the GenAI semantic-convention attribute names.', active: ['app'] },
        { title: 'Spans travel over OTLP to a Collector', body: 'The OTel Collector is a small service that receives telemetry over OTLP. It is the perfect choke point to redact PII, drop huge payloads, sample, and batch.', active: ['app', 'col'] },
        { title: 'Fan out to any backend', body: 'The same spans can go to an LLM-specific tool (Langfuse, Phoenix, LangSmith…), to your general APM (Datadog, Grafana, Honeycomb) and to cheap object storage for long-term retention. No lock-in.', active: ['col', 'b1', 'b2', 'b3'] },
        { title: 'Online evals read traces and write scores back', body: 'An evaluator samples traces, runs LLM judges or code checks, and attaches scores to the same trace_id. Now dashboards can show quality next to latency and cost.', active: ['b1', 'judge'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={460} label="Agent app sends spans to an OpenTelemetry collector, which fans out to an LLM observability tool, an APM and object storage; an online evaluator writes scores back">
          <IsoPlatform {...at(app.U - 0.5, app.V - 0.5)} w={2.4} d={2.4} color="#efebfd" />
          <IsoAgent {...at(app.U + 0.2, app.V + 0.2)} z={0.25} label="Agent app" sublabel="OTel SDK" active={isActive('app')} dim={isDim('app')} />

          <IsoBlock {...at(col.U, col.V)} z={0} w={1.4} d={1.4} h={1.1} color="ink" icon="📡" label="OTel Collector" sublabel="redact · sample · batch" active={isActive('col')} dim={isDim('col')} />

          <IsoBlock {...at(b1.U, b1.V)} z={0} w={1.2} d={1.2} h={0.9} color="pink" icon="🔭" label="LLM observability" sublabel="Langfuse · Phoenix · LangSmith" labelPos="top" active={isActive('b1')} dim={isDim('b1')} />
          <IsoBlock {...at(b2.U, b2.V)} z={0} w={1.2} d={1.2} h={0.9} color="blue" icon="📊" label="APM / metrics" sublabel="Datadog · Grafana" active={isActive('b2')} dim={isDim('b2')} />
          <IsoCylinder {...(() => { const p = at(b3.U, b3.V); return { x: p.x + 0.6, y: p.y + 0.6 } })()} z={0} r={0.6} h={0.9} color="yellow" rings={2} label="Object storage" sublabel="cheap, long retention" active={isActive('b3')} dim={isDim('b3')} />
          <IsoBlock {...at(judge.U, judge.V)} z={0} w={1.1} d={1.1} h={0.8} color="orange" icon="🧑‍⚖️" label="Online evaluator" sublabel="scores → trace_id" labelPos="top" active={isActive('judge')} dim={isDim('judge')} />

          <IsoConnector from={mid(app.U + 0.2, app.V + 0.2, 1, 0.6)} to={mid(col.U, col.V, 1.4, 0.6)} color="violet" packets={3} label="OTLP" active={isActive('col')} dim={isDim('app') && isDim('col')} />
          <IsoConnector from={mid(col.U, col.V, 1.4, 0.6)} to={mid(b1.U, b1.V, 1.2, 0.5)} color="pink" active={isActive('b1')} dim={isDim('b1')} />
          <IsoConnector from={mid(col.U, col.V, 1.4, 0.6)} to={mid(b2.U, b2.V, 1.2, 0.5)} color="blue" active={isActive('b2')} dim={isDim('b2')} />
          <IsoConnector from={mid(col.U, col.V, 1.4, 0.6)} to={mid(b3.U, b3.V, 1.2, 0.5)} color="yellow" active={isActive('b3')} dim={isDim('b3')} />
          <IsoConnector from={mid(b1.U, b1.V, 1.2, 0.5)} to={mid(judge.U, judge.V, 1.1, 0.5)} color="orange" bidirectional active={isActive('judge')} dim={isDim('judge')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Sessions: many traces, one conversation, one 👎                        */
/* -------------------------------------------------------------------------- */

export function SessionScene() {
  const turns = [0, 4.4, 8.8]
  return (
    <IsoScene unit={40} maxHeight={330} label="One user session made of three traces (turns); the last one got a thumbs-down that is linked to its trace">
      <IsoPerson {...at(-3.6, 0.4)} z={0} label="user u_93f1" />
      {turns.map((U, i) => (
        <IsoPlatform key={`t${i}`} {...at(U - 0.4, -0.4)} w={2.4} d={2.4} color={i === 2 ? '#fde9e9' : '#efebfd'} label={`trace ${i + 1}`} sublabel={['“Where is my order?”', '“It says shipped?”', '“That’s wrong!”'][i]} />
      ))}
      {turns.map((U, i) => [
        <IsoBlock key={`a${i}`} {...at(U, 0)} z={0.25} w={0.7} d={0.7} h={0.4} color="blue" labelPos="none" />,
        <IsoBlock key={`b${i}`} {...at(U + 0.9, 0)} z={0.25} w={0.7} d={0.7} h={0.4} color={i === 1 ? 'red' : 'aqua'} labelPos="none" />,
        <IsoBlock key={`c${i}`} {...at(U, 0.9)} z={0.25} w={0.7} d={0.7} h={0.4} color="blue" labelPos="none" />,
      ])}
      <IsoConnector from={mid(-3.6, 0.4, 0.6, 0.6)} to={mid(0, 0.4, 0.8, 0.6)} color="orange" arrow />
      <IsoConnector from={mid(1.4, 0.4, 0.8, 0.5)} to={mid(4.4, 0.4, 0.8, 0.5)} color="ink" dashed />
      <IsoConnector from={mid(5.8, 0.4, 0.8, 0.5)} to={mid(8.8, 0.4, 0.8, 0.5)} color="ink" dashed />
      <IsoBlock {...at(12.4, 0)} z={0} w={0.9} d={0.9} h={0.8} color="red" icon="👎" label="feedback" sublabel="score → trace 3" />
      <IsoConnector from={mid(12.4, 0, 0.9, 0.5)} to={mid(10.2, 0.4, 0.8, 0.5)} color="red" />
      <IsoLabel {...at(4.8, -2.6)} z={0.25} text="session s_77c2 — same session.id on every trace" variant="dark" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. One trace across three processes: agent → MCP server → orders API      */
/* -------------------------------------------------------------------------- */

export function DistributedScene() {
  const A = { U: 0, V: 0 }
  const B = { U: 8.4, V: 0 }
  const C = { U: 16.8, V: 0 }
  return (
    <IsoScene unit={40} maxHeight={380} label="An agent process calls an MCP server, which calls an orders API; the same trace id travels in MCP _meta and then in HTTP headers, so all spans join one trace">
      <IsoPlatform {...at(A.U - 0.8, A.V - 0.8)} w={2.6} d={2.6} color="#efebfd" />
      <IsoPlatform {...at(B.U - 0.8, B.V - 0.8)} w={2.6} d={2.6} color="#e6f0fc" />
      <IsoPlatform {...at(C.U - 0.8, C.V - 0.8)} w={2.6} d={2.6} color="#e0f6f0" />
      <IsoAgent {...at(A.U, A.V)} z={0.25} label="support-agent" sublabel="span: invoke_agent" />
      <IsoBlock {...at(B.U, B.V)} z={0.25} w={1} d={1} h={0.9} color="blue" icon="🔌" label="orders MCP server" sublabel="span: tools/call get_order" />
      <IsoBlock {...at(C.U, C.V)} z={0.25} w={1} d={1} h={1.2} color="aqua" icon="🗄️" label="orders API" sublabel="span: GET /orders/5521" />
      <IsoConnector from={mid(A.U, A.V, 1, 0.7)} to={mid(B.U, B.V, 1, 0.7)} color="violet" packets={2} label="_meta.traceparent" />
      <IsoConnector from={mid(B.U, B.V, 1, 0.7)} to={mid(C.U, C.V, 1, 0.7)} color="blue" packets={2} label="HTTP traceparent" />
      <IsoLabel {...at(8.9, -4)} z={0.25} text="same trace_id 4bf92f35… in all three processes" variant="dark" />
    </IsoScene>
  )
}
