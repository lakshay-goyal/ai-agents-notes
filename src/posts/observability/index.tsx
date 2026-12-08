import {
  BestPractices,
  Callout,
  CardGrid,
  ChatTrace,
  CodeBlock,
  CodeTabs,
  CompareTable,
  Figure,
  InfoCard,
  KeyTakeaways,
  Lead,
  Pipeline,
  PostLink,
  Quiz,
  Reveal,
  Section,
  StatRow,
  Step,
  Steps,
  Tabs,
  Term,
} from '@/kit'
import { BudgetChart, ContextChart, CostChart, ErrorChart, LatencyChart, LoopChart } from './charts'
import {
  AUTO_PY,
  COLLECTOR_YAML,
  CONTEXT_PY,
  FEEDBACK_PY,
  LANGFUSE_OTLP,
  LANGFUSE_PY,
  MCP_TRACE_JSON,
  OTEL_PY,
  PROPAGATE_PY,
  SAMPLING_ENV,
} from './code'
import { DistributedScene, PipelineFlow, SessionScene, SpanStackScene, WaterfallFlow } from './scenes'

export default function Post() {
  return (
    <>
      <Lead>
        A user says “your agent gave me the wrong answer”. Without observability, all you can do is shrug. With it, you open the exact run, see every
        LLM call, every tool call, every token and every millisecond — and find the bug in two minutes. This chapter shows you how.
      </Lead>

      {/* ------------------------------------------------------------------ */}
      <Section id="why" emoji="🔦">
        Why agents need observability
      </Section>
      <p>
        A normal web request does the same thing every time. An agent decides its own path: it might call two tools or twelve, loop, retry, or
        quietly give up. The same input can take a different route tomorrow. So the classic “look at the error log” approach fails — most agent
        failures don’t throw errors at all. They just produce a confident, wrong answer.
      </p>
      <p>
        <Term tip="Being able to understand what's happening inside a system from the data it emits (traces, metrics, logs) — without adding new code each time you have a question.">
          Observability
        </Term>{' '}
        means recording enough about every run that you can answer questions you didn’t think of in advance: <em>why</em> was this slow? Which tool
        failed? How much did this user cost us? Which prompt version was live?
      </p>
      <Callout type="eli5">
        <p>
          Airplanes carry a <strong>black box</strong> that records everything the pilots and the plane did. When something goes wrong, investigators
          replay it step by step. A trace is the black box for one agent run — except you look at it every day, not only after a crash.
        </p>
      </Callout>
      <StatRow
        stats={[
          { value: '1', label: 'trace per run', hint: 'the black box recording' },
          { value: '5–50', label: 'spans per trace', hint: 'one per step' },
          { value: '3', label: 'signals', hint: 'traces · metrics · logs' },
          { value: '0', label: 'excuses', hint: 'it’s ~30 lines of code' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="traces-and-spans" emoji="🧱">
        Traces & spans, explained
      </Section>
      <p>Two words do almost all the work:</p>
      <CardGrid cols={2}>
        <InfoCard icon="🧵" title="Trace" color="accent">
          The full story of one request — one agent run — from start to finish. It has a unique <code>trace_id</code>.
        </InfoCard>
        <InfoCard icon="🧱" title="Span" color="blue">
          One timed step inside the trace: an LLM call, a tool call, a retrieval. It has a name, start and end time, a status (OK/ERROR),{' '}
          <strong>attributes</strong> (key-value facts like model or token counts) and a <code>parent_span_id</code>.
        </InfoCard>
      </CardGrid>
      <p>
        Spans nest. The <Term tip="The top-most span of a trace, with no parent. For agents it usually wraps the whole run.">root span</Term> covers
        the whole run; each LLM call and tool call is a child; a tool that does its own vector search has a grandchild. If you stack them by depth
        and lay them along a time axis, a trace looks like this:
      </p>
      <Figure caption="A trace as a layer cake: time runs left to right, nesting depth goes up. The root span is the base; children sit on top exactly when they happened. The red slab is a tool call that timed out." wide>
        <SpanStackScene />
      </Figure>
      <Callout type="analogy">
        A trace is like a family tree drawn on a calendar. The grandparent (root span) lived the whole period; each child appears for its own stretch
        of time; grandchildren appear inside their parent’s lifetime. Every tool you’ll use shows this as a <strong>waterfall</strong>: one bar per
        span, indented by depth.
      </Callout>
      <p>Here’s that same trace as a waterfall. Step through it:</p>
      <WaterfallFlow />

      {/* ------------------------------------------------------------------ */}
      <Section id="what-to-log" emoji="📝">
        What to record on every LLM call and tool call
      </Section>
      <p>
        If you record the right fields from day one, almost every question becomes a filter or a group-by. Here is the checklist, with the standard
        attribute names (more on the standard in a second):
      </p>
      <CompareTable
        columns={['', '🧠 Every LLM call', '🛠️ Every tool call', '🤖 Every agent run (root)']}
        rows={[
          ['Identity', <code>gen_ai.request.model</code>, <code>gen_ai.tool.name</code>, <code>gen_ai.agent.name</code>],
          ['Cost drivers', <><code>gen_ai.usage.input_tokens</code>, <code>output_tokens</code>, cache reads</>, 'Your API costs (if paid)', 'Total cost, number of steps'],
          ['Time', 'Duration, time-to-first-token', 'Duration, timeout used', 'End-to-end duration'],
          ['Outcome', <code>gen_ai.response.finish_reasons</code>, <>status, <code>error.type</code>, retries</>, 'Status, max-steps hit?, final answer'],
          ['Content (opt-in)', 'Prompt & output messages', 'Arguments & result', 'User input & final output'],
          ['Links', <><code>gen_ai.response.id</code></>, <code>gen_ai.tool.call.id</code>, <><code>gen_ai.conversation.id</code>, user, release, prompt version</>],
        ]}
        caption="Content (prompts, outputs, tool arguments) is the most useful AND the most dangerous field — it contains user data. More on that in the privacy section."
      />
      <Callout type="pro" title="Always tag the version">
        Put <code>service.version</code>, the prompt version and the model on every trace. The most common observability question after a deploy is
        “did things get worse since v1.4.2?” — and you can only answer it if the version is on the data.
      </Callout>
      <Callout type="tip" title="Three fields people forget">
        <ul>
          <li><strong>Time to first token</strong> on streaming calls — it’s what users perceive as “speed”, and it can regress while total duration doesn’t.</li>
          <li><strong>Reasoning / thinking tokens</strong> and the effort or budget setting — they’re billed as output and can dominate cost on hard tasks (see <PostLink to="reasoning-models" />).</li>
          <li><strong>Retries and fallbacks</strong> — which model actually answered after a 429 fail-over, and how many attempts it took. Otherwise your cost and quality numbers mix two models.</li>
        </ul>
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="opentelemetry" emoji="📡">
        OpenTelemetry & the GenAI semantic conventions
      </Section>
      <p>
        <Term tip="OTel: the open, vendor-neutral CNCF standard (APIs, SDKs, wire protocol OTLP, and the Collector) for traces, metrics and logs.">
          OpenTelemetry
        </Term>{' '}
        (OTel) is the industry standard for telemetry. You instrument your code once with the OTel SDK, send data over its protocol (
        <Term tip="OpenTelemetry Protocol — the standard wire format (gRPC or HTTP) for sending traces, metrics and logs.">OTLP</Term>), and any
        compatible backend can read it. Switch vendors by changing an endpoint, not your code.
      </p>
      <p>
        OTel’s <strong>GenAI semantic conventions</strong> standardise the <em>names</em> for AI-specific data, so a “token count” means the same thing
        in Datadog, Langfuse or Grafana. The key pieces:
      </p>
      <CompareTable
        columns={['Span', 'Name pattern', 'Key attributes']}
        rows={[
          [
            <strong>Inference</strong>,
            <code>chat claude-sonnet-5-5</code>,
            <>
              <code>gen_ai.operation.name</code>=chat, <code>gen_ai.provider.name</code>=anthropic, <code>gen_ai.request.model</code>,{' '}
              <code>gen_ai.usage.input_tokens</code> / <code>output_tokens</code>, <code>gen_ai.response.finish_reasons</code>
            </>,
          ],
          [
            <strong>Tool</strong>,
            <code>execute_tool get_order</code>,
            <>
              <code>gen_ai.tool.name</code>, <code>gen_ai.tool.call.id</code>, <code>gen_ai.tool.type</code>, <code>error.type</code>; opt-in{' '}
              <code>gen_ai.tool.call.arguments</code> / <code>.result</code>
            </>,
          ],
          [
            <strong>Agent</strong>,
            <code>invoke_agent support-bot</code>,
            <>
              <code>gen_ai.agent.name</code>, <code>gen_ai.conversation.id</code>, token totals; <code>invoke_workflow</code> when your code (not
              the LLM) drives the control flow
            </>,
          ],
          [
            <strong>Metrics</strong>,
            '—',
            <>
              durations & token-usage histograms, plus agent-level ones like <code>gen_ai.invoke_agent.duration</code> and{' '}
              <code>gen_ai.invoke_agent.tool_calls</code>
            </>,
          ],
        ]}
        caption="Prompt and completion content is opt-in by design — instrumentations should NOT capture it unless you turn it on."
      />
      <Callout type="warn" title="Still in “Development” status">
        As of late 2026 the GenAI conventions are still marked <em>Development</em> and recently moved to their own repository
        (open-telemetry/semantic-conventions-genai). Names have changed before (e.g. <code>gen_ai.system</code> → <code>gen_ai.provider.name</code>
        ) and the content-capture environment variable differs between instrumentation versions. Pin your instrumentation versions and check the
        spec when upgrading.
      </Callout>
      <h3>OpenInference: the other dialect</h3>
      <p>
        Before the OTel GenAI conventions matured, Arize created{' '}
        <a href="https://github.com/Arize-ai/openinference" target="_blank" rel="noreferrer">OpenInference</a>: also built on OpenTelemetry, with its
        own attribute names (<code>openinference.span.kind</code> = LLM / TOOL / AGENT / CHAIN / RETRIEVER, <code>llm.token_count.prompt</code>…)
        and a big library of auto-instrumentors for SDKs and frameworks. Phoenix speaks it natively, and many other tools accept it. Both dialects
        ride on OTel, so you can mix them; most backends translate.
      </p>
      <PipelineFlow />

      <h3>Instrument a Python agent</h3>
      <p>
        Four ways in, from most control to least effort. Option A is the one to understand: it’s the whole idea in ~100 lines, and every tool
        below does some version of it for you.
      </p>
      <CodeTabs
        tabs={[
          { label: 'A · Plain OpenTelemetry', lang: 'python', code: OTEL_PY, title: 'agent_otel.py' },
          { label: 'B · Auto (OpenInference)', lang: 'python', code: AUTO_PY, title: 'tracing.py' },
          { label: 'C · Langfuse decorators', lang: 'python', code: LANGFUSE_PY, title: 'agent_langfuse.py' },
          { label: 'D · Send OTLP anywhere', lang: 'bash', code: LANGFUSE_OTLP, title: 'terminal' },
        ]}
      />
      <Callout type="tip" title="Use BatchSpanProcessor, and flush on exit">
        Exporting spans synchronously adds latency to every call. The batch processor sends them in the background. In short-lived scripts, Lambdas
        and eval runs, call <code>provider.force_flush()</code> (or <code>langfuse.flush()</code>) before exiting or you’ll lose the last spans.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="context-observability" emoji="🪟">
        Watch the context window (and your tool catalogue)
      </Section>
      <p>
        Token counts per call tell you <em>how much</em> you sent. They don’t tell you <em>what</em>. And “what” is where the silent cost and
        quality problems live: a new MCP server that adds 20K tokens of tool schemas to every call, conversation history that grows without
        limit, a prompt edit that breaks prompt caching. You find these only if you log the context breakdown:
      </p>
      <ContextChart />
      <p>
        In this example, tool definitions were <strong>over four-fifths of every call</strong>. Nobody wrote them into the prompt on purpose — they
        arrived with the MCP servers. The fix is to{' '}
        <Term tip="Keep only a few always-used tools in context and let the model search for the rest on demand (e.g. Anthropic's Tool Search Tool with defer_loading: true; the Claude Agent SDK can switch it on automatically when tool definitions exceed a share of the context).">
          lazy-load tools
        </Term>{' '}
        (see <PostLink to="tools-and-mcp" />), trim history (<PostLink to="prompt-and-context-engineering" />), and then use the same telemetry
        to prove the fix worked — and to catch the next regression.
      </p>
      <CompareTable
        columns={['Signal', 'Log it as', 'Alert / look when…']}
        rows={[
          [<strong>Tool-definition tokens</strong>, <code>app.context.tool_def_tokens</code>, 'It jumps after a deploy (someone added an MCP server) or exceeds ~10% of the window'],
          [<strong>Tools loaded vs discovered</strong>, <>count of tools in context; deferred tools pulled in by tool search</>, 'Same deferred tool is loaded on most calls → make it always-loaded'],
          [<strong>Cache hit ratio</strong>, <><code>gen_ai.usage.cache_read.input_tokens</code> ÷ total input</>, 'Drops after a prompt or tool-order change (a cache-breaking edit)'],
          [<strong>Context utilisation</strong>, 'input tokens ÷ context window', 'p95 above ~70%: compaction is coming and quality often degrades first'],
          [<strong>History / retrieved tokens</strong>, <><code>app.context.history_tokens</code>, <code>retrieved_tokens</code></>, 'Growing per turn without bound; retrieval returning 20 chunks when 5 would do'],
          [<strong>Cost per call and per task</strong>, <code>app.cost.usd</code>, 'Computed at write time with the model’s price, so dashboards don’t need a price table'],
        ]}
        caption="app.* names are your own namespace — the GenAI semantic conventions don’t (yet) standardise a context breakdown. Keep the names stable across services."
      />
      <CodeBlock code={CONTEXT_PY} lang="python" title="context_telemetry.py" />
      <Callout type="warn" title="Sum the right token fields">
        Providers report cached tokens differently. Anthropic’s <code>usage.input_tokens</code> excludes cache reads and writes (they come as
        separate fields), while the OTel convention expects <code>gen_ai.usage.input_tokens</code> to be the total. Normalise once, in one helper,
        or your cost dashboards will disagree with your invoice.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="distributed" emoji="🕸️">
        One trace across MCP servers, sub-agents and queues
      </Section>
      <p>
        A real agent isn’t one process. Tool calls go to MCP servers, orchestrators hand work to sub-agents, long jobs go through queues. If each
        hop starts its own trace, you get five disconnected fragments and no story. The fix is{' '}
        <Term tip="Passing the trace id and parent span id from one process to the next (W3C Trace Context: the traceparent header), so spans created on the other side join the same trace.">
          context propagation
        </Term>
        : every outgoing call carries the W3C <code>traceparent</code>, and the receiver continues the same trace.
      </p>
      <Figure caption="Three processes, one trace. The agent puts traceparent in the MCP request’s _meta; the MCP server continues the trace and passes it on as an ordinary HTTP header.">
        <DistributedScene />
      </Figure>
      <p>
        For MCP this is now standardised: <a href="https://modelcontextprotocol.io/seps/414-request-meta" target="_blank" rel="noreferrer">SEP-414</a>{' '}
        puts <code>traceparent</code>, <code>tracestate</code> and <code>baggage</code> inside <code>params._meta</code>, and the OTel GenAI
        conventions define MCP spans (named like <code>tools/call get_order</code>, with <code>mcp.method.name</code>).
      </p>
      <CodeTabs
        tabs={[
          { label: 'On the wire', lang: 'json', code: MCP_TRACE_JSON, title: 'tools/call request' },
          { label: 'inject / extract', lang: 'python', code: PROPAGATE_PY, title: 'propagate.py' },
        ]}
      />
      <CardGrid cols={3}>
        <InfoCard icon="🔌" title="MCP servers" color="blue">
          Client span <code>tools/call &lt;tool&gt;</code> on the agent side, server span on the MCP side, joined by <code>_meta.traceparent</code>.
          Now a slow tool is visibly the server’s fault — or the network’s.
        </InfoCard>
        <InfoCard icon="👥" title="Sub-agents" color="accent">
          Each sub-agent run is a child <code>invoke_agent</code> span with its own <code>gen_ai.agent.name</code>. Roll up tokens and cost per
          sub-agent to find the expensive one. See <PostLink to="multi-agent-systems" />.
        </InfoCard>
        <InfoCard icon="📬" title="Queues & async jobs" color="orange">
          Put the context in message headers. For work that runs much later, start a new trace with a <strong>span link</strong> back to the
          request, so one trace doesn’t stay “open” for an hour.
        </InfoCard>
      </CardGrid>
      <Callout type="danger" title="Don’t trust baggage from outside">
        <code>baggage</code> and <code>tracestate</code> are plain text that any caller can set. Never put secrets or PII in them, and never use
        incoming baggage for authorization decisions. Third-party MCP servers will see whatever you propagate.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="tools" emoji="🧰">
        The tools landscape
      </Section>
      <CompareTable
        columns={['Tool', 'Type', 'How you send data', 'Sweet spot']}
        rows={[
          [<strong>Langfuse</strong>, 'Open source (MIT) + cloud', 'SDK decorators, OTLP, many integrations', 'All-in-one traces + prompts + evals; easy self-host'],
          [<strong>LangSmith</strong>, 'SaaS (+ enterprise self-host)', 'SDK, LangChain/LangGraph native, OTel', 'LangGraph teams; tracing tied to evals & annotation'],
          [<strong>Arize Phoenix</strong>, 'Open source (+ Arize AX)', 'OpenInference auto-instrumentation, OTLP', 'Local-first debugging, evals, notebooks'],
          [<strong>Helicone</strong>, 'Open source + cloud', 'Proxy/gateway: change the base URL', 'Fastest setup; cost tracking, caching, rate limits'],
          [<strong>Datadog LLM Observability</strong>, 'SaaS (part of Datadog)', 'ddtrace auto-instrumentation, OTel GenAI semconv', 'Teams already on Datadog APM; infra + LLM in one place'],
          [<strong>W&B Weave</strong>, 'SaaS (+ self-host)', '@weave.op decorator, integrations', 'Experiment tracking culture; evals + traces'],
          [<strong>Pydantic Logfire</strong>, 'SaaS (OTel-native, OSS SDK)', 'OTel SDK, one-line instrument_* helpers', 'Python/Pydantic AI apps; SQL over your traces'],
          [<strong>Braintrust</strong>, 'SaaS', 'SDK wrappers, OTel', 'Logs feeding straight into eval datasets & online scoring'],
        ]}
        caption="Nearly all of these accept OpenTelemetry now. Instrument with OTel (or a thin SDK on top of it) and you can switch later."
      />
      <Callout type="info" title="Proxy vs SDK">
        A <strong>proxy</strong> (Helicone, AI gateways) sits between your code and the model API, so it sees every LLM call with zero code changes —
        but it can’t see your tool calls or how steps relate. An <strong>SDK/OTel</strong> approach sees the whole agent tree. Many teams use both.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="dashboards" emoji="📊">
        The four dashboards every agent needs
      </Section>
      <p>
        Traces are for zooming in on one run. <strong>Dashboards</strong> aggregate thousands of runs so you can spot trends. Start with these four:
      </p>
      <Tabs
        tabs={[
          { label: '⏱️ Latency', content: <LatencyChart /> },
          { label: '💸 Cost / task', content: <CostChart /> },
          { label: '💥 Errors', content: <ErrorChart /> },
          { label: '🔁 Loop length', content: <LoopChart /> },
        ]}
      />
      <CardGrid cols={2}>
        <InfoCard icon="⏱️" title="Latency p50 / p95" color="blue">
          Per span type, not just end-to-end. The p95 tells you what your unhappiest users feel. A p95 equal to a timeout value means things are
          timing out.
        </InfoCard>
        <InfoCard icon="💸" title="Tokens & cost per task" color="green">
          Per task, not per call — an agent that takes 3× more steps costs 3× more. Watch cache hit rate: a tiny prompt edit can silently break
          prompt caching.
        </InfoCard>
        <InfoCard icon="💥" title="Error & tool-failure rates" color="red">
          Split by tool and by error.type. LLM API errors (429 rate limits, 5xx) and tool errors have different owners and different fixes.
        </InfoCard>
        <InfoCard icon="🔁" title="Loop-length distribution" color="orange">
          How many steps runs take. A fat tail or a spike at <code>max_steps</code> = the agent is stuck in loops. Read those traces first.
        </InfoCard>
      </CardGrid>
      <Callout type="pro" title="Add quality to the same screen">
        The fifth panel is the one that makes this an <em>agent</em> dashboard: online-eval scores and user feedback (👍 rate) over time, broken down
        by version. Latency and cost tell you it’s running; quality tells you it’s working.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="debugging" emoji="🕵️">
        Debugging a failed run from its trace
      </Section>
      <p>
        Let’s solve a real-looking case. A customer complains: “Your bot told me my order shipped. It was cancelled!” Support gives you the{' '}
        <code>trace_id</code> from the conversation. Here’s what the trace contains:
      </p>
      <ChatTrace
        title="trace 4bf92f35…a3ce — reconstructed from spans"
        messages={[
          { role: 'user', content: 'Where is my order #5521?', meta: 'session s_77c2' },
          { role: 'tool_call', name: 'search_kb', content: '{ "query": "order status lookup policy" }', meta: '800 ms' },
          { role: 'tool_result', name: 'search_kb', content: '[3 docs: shipping-faq.md, …]' },
          { role: 'tool_call', name: 'get_order', content: '{ "order_id": "5521" }', meta: '5000 ms' },
          { role: 'error', content: 'TimeoutError: orders-api did not respond within 5.0s   (span status=ERROR)' },
          { role: 'tool_call', name: 'get_order', content: '{ "order_id": "5521" }  ← automatic retry', meta: '600 ms' },
          { role: 'tool_result', name: 'get_order', content: '{ "status": "shipped", "updated": "2026-12-06" }   attrs: cache_hit=true, cache_age_s=86400' },
          { role: 'final', content: 'Good news — order #5521 has shipped! 📦 It should arrive within 3–5 days.' },
          { role: 'guardrail', content: 'Output check passed ✓ (format & policy only — it cannot know the data is stale)' },
        ]}
      />
      <Steps>
        <Step title="Start from the symptom">Find the trace via trace_id, session or user. Read the final answer: it says “shipped”.</Step>
        <Step title="Walk backwards to where the fact came from">The “shipped” status came from the second <code>get_order</code> span — the retry.</Step>
        <Step title="Read the attributes, not just the bars">The retry has <code>cache_hit=true</code> and <code>cache_age_s=86400</code>: a day-old cached status. The order was cancelled this morning.</Step>
        <Step title="Find the root cause">The first call timed out (red span), and our retry wrapper falls back to a cache for <em>all</em> fields. Status must never come from a stale cache.</Step>
        <Step title="Fix, and lock it in">Fix the retry path; add an alert on <code>get_order</code> timeouts; and add this case to the regression eval suite (<PostLink to="evaluation">the flywheel</PostLink>).</Step>
      </Steps>
      <Callout type="warn" title="Log attributes you'll wish you had">
        The bug was only findable because someone added <code>cache_hit</code> and <code>cache_age_s</code> to the tool span. When you write a tool,
        ask: “if this returned wrong data, what would I need to know?” — source, cache status, row counts, upstream request IDs — and put it on the span.
      </Callout>

      <Quiz
        question="Your dashboard shows p95 latency for get_order is exactly 5.0 s, while its p50 is 0.4 s. What's the most likely story?"
        options={[
          { text: 'The orders API is uniformly slow', why: 'Then p50 would be high too.' },
          {
            text: 'A slice of calls is hitting the 5-second timeout',
            correct: true,
            why: 'A p95 pinned at exactly the timeout value means at least 5% of calls are being cut off. Filter traces by error.type=TimeoutError to confirm.',
          },
          { text: 'The LLM is generating too many tokens', why: 'That would show up on chat spans, not on the tool span.' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="alerting" emoji="🚨">
        Alerting: let the dashboards call you
      </Section>
      <p>Nobody stares at dashboards all day. Turn the important lines into alerts — but only the ones someone will act on:</p>
      <CompareTable
        columns={['Alert when…', 'Window', 'Severity', 'Typical cause']}
        rows={[
          ['Tool error rate > 5% (per tool)', '15 min', '🔴 page', 'Downstream API outage, schema change'],
          ['LLM API 429/5xx > 2%', '5 min', '🔴 page', 'Rate limits, provider incident → fail over'],
          ['p95 end-to-end latency > 2× baseline', '30 min', '🟠 ticket', 'Slow tool, longer loops, bigger prompts'],
          ['Cost per task p95 > 1.5× 7-day baseline', '1 h', '🟠 ticket', 'Prompt-cache misses, loops, model change'],
          ['Runs hitting max_steps > 1%', '1 h', '🟠 ticket', 'Agent stuck, tool returning confusing errors'],
          ['Online-judge pass rate < threshold', '1 day', '🟠 ticket', 'Drift, new user intents, regression'],
          ['Guardrail blocks spike > 3× baseline', '15 min', '🟣 security', 'Prompt-injection campaign, abuse'],
        ]}
        caption="Illustrative thresholds — tune them from a few weeks of your own baseline data."
      />
      <Callout type="tip" title="Alert on rates and baselines, not counts">
        “50 errors” means nothing without traffic. “Error rate 3× the same hour last week” does. And attach a link to example traces in every alert
        — the on-call engineer’s first click should be into a real failing run.
      </Callout>

      <h3>From alerts to SLOs and error budgets</h3>
      <p>
        Threshold alerts get noisy fast. Mature teams define a few{' '}
        <Term tip="Service Level Objective: a target for a measurable indicator (SLI) over a window, e.g. '97% of tasks succeed over 30 days'. The allowed failures (3%) are the error budget.">
          SLOs
        </Term>{' '}
        — promises about what users experience — and alert on how fast they’re burning the{' '}
        <Term tip="The amount of failure an SLO allows in its window (e.g. 3% of tasks over 30 days). Burning it faster than planned is what you alert on.">
          error budget
        </Term>
        . For agents, “success” has to include quality, not just HTTP 200s:
      </p>
      <CompareTable
        columns={['SLI (what you measure)', 'Example SLO (30 days)', 'Measured from']}
        rows={[
          ['Task success rate', '≥ 97% of runs not failed by online judges, errors or max_steps', 'Root spans + online-eval scores'],
          ['End-to-end latency', 'p95 ≤ 20 s; time-to-first-token p95 ≤ 2 s', 'invoke_agent duration; first chat span'],
          ['Tool reliability', '≥ 99% of tool calls succeed (per critical tool)', 'execute_tool spans, error.type'],
          ['Cost per task', 'p95 ≤ $0.08', 'app.cost.usd summed per trace'],
          ['Safety', '0 confirmed policy violations; guardrail blocks reviewed within 24 h', 'Guardrail spans + review queue'],
        ]}
        caption="Illustrative targets. Set yours from a few weeks of baseline data and what users actually tolerate."
      />
      <BudgetChart />
      <p>
        Alert on <strong>burn rate</strong>, using two windows: a fast burn (e.g. 2% of the monthly budget in 1 hour) pages someone; a slow burn
        (e.g. 10% in 3 days) opens a ticket. This is the multi-window approach from Google’s SRE workbook, and it works just as well for
        “judge-failed tasks” as for 500s.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="privacy" emoji="🔒">
        PII, redaction, sampling & retention
      </Section>
      <p>
        Traces with full prompts and outputs are incredibly useful… and they’re full of names, emails, addresses and whatever else users type.
        Treat your trace store like a production database.
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="🙈" title="Capture content deliberately" color="red">
          OTel GenAI instrumentations don’t capture message content by default. Turn it on knowingly, maybe only for a sample or for internal users.
        </InfoCard>
        <InfoCard icon="✂️" title="Redact before it leaves" color="orange">
          Mask emails, phone numbers, card numbers and secrets in the SDK (Langfuse/LangSmith support masking functions) or centrally in the OTel
          Collector.
        </InfoCard>
        <InfoCard icon="🎯" title="Sample smartly" color="blue">
          Tail sampling decides <em>after</em> a trace completes: keep 100% of errors and slow runs, 10% of the boring ones.
        </InfoCard>
        <InfoCard icon="🗓️" title="Retention by tier" color="green">
          e.g. full content 14–30 days, metadata & scores 13 months, aggregates forever. Support deletion requests (GDPR) by user id.
        </InfoCard>
      </CardGrid>
      <CodeBlock code={COLLECTOR_YAML} lang="yaml" title="otel-collector.yaml" caption="One Collector config: scrub PII with OTTL regexes, keep errors + slow traces + a 10% sample, and fan out to two backends." />
      <Callout type="danger" title="Never log secrets">
        API keys, auth headers and tokens often sneak into tool arguments and error messages. Redact them by pattern, and never put credentials in
        span attributes on purpose. Use pseudonymous user ids (a salted hash), not emails.
      </Callout>

      <h3>Head vs tail sampling</h3>
      <p>
        At scale, storing every span of every run gets expensive — agent traces are big (prompts, tool results, retrieved docs). Sampling decides
        which traces to keep. There are two places to decide:
      </p>
      <CompareTable
        columns={['', 'Head sampling', 'Tail sampling']}
        rows={[
          ['Decides', 'At the start of the trace, in the SDK', 'After the trace completes, in the Collector'],
          ['Can keep “all errors”?', 'No — it doesn’t know yet', 'Yes: errors, slow runs, 👎, specific users or versions'],
          ['Cost', 'Cheapest: unsampled spans are never created/sent', 'Every span is sent to the Collector and buffered'],
          ['Gotcha', 'Must be parent-based so sub-spans and remote services agree', 'All spans of a trace must reach the SAME Collector instance (route by trace id with a load-balancing exporter)'],
          ['Use for', 'Very high-volume, low-value traffic', 'Agents: the interesting runs are rare and you can’t predict them'],
        ]}
      />
      <CodeBlock code={SAMPLING_ENV} lang="bash" title="head sampling via environment variables" />
      <Callout type="pro" title="Sample traces, never metrics or feedback">
        Compute metrics (latency histograms, token counters, cost) <em>before</em> sampling, or your dashboards will be off by the sample rate.
        And when a user gives 👎 or support asks about a run, that trace must exist. Feedback usually arrives <em>after</em> the sampling
        decision, so either keep every trace for a short window in cheap storage (object storage in the pipeline above) before sampling the
        long-term copy, or sample only the expensive content and keep lightweight metadata for every run. Set the tail-sampling{' '}
        <code>decision_wait</code> longer than your longest agent run.
      </Callout>

      <h3>Retention, access & compliance</h3>
      <CompareTable
        columns={['Requirement', 'What it means for traces']}
        rows={[
          [<strong>GDPR / privacy law</strong>, 'Data minimisation, purpose limitation and erasure on request: index traces by pseudonymous user id so you can find and delete them; keep content retention short.'],
          [<strong>EU AI Act (high-risk systems)</strong>, <>Art. 12 requires automatic event logging over the system’s lifetime; Art. 19 / 26 require providers and deployers to keep those logs for <strong>at least six months</strong>. Check whether your use case is high-risk and the current application dates.</>],
          [<strong>Sector rules</strong>, 'Finance, health and others often require longer retention or stricter access (audit trails, HIPAA, SOC 2 controls). Legal, not engineering, sets these numbers.'],
          [<strong>Access control</strong>, 'Trace content is production user data: role-based access, audit who viewed what, mask content for most roles, encrypt at rest.'],
          [<strong>Data residency</strong>, 'Self-host or choose the region of your observability vendor to match where user data may live.'],
        ]}
        caption="Not legal advice. Tiered retention resolves most tension: short for raw content, longer for redacted metadata and scores, longest for aggregates and audit events."
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="sessions" emoji="🧶">
        Sessions & user feedback
      </Section>
      <p>
        One trace = one turn. A real conversation is many turns. Tag every trace with a{' '}
        <Term tip="An id shared by all traces of one conversation (gen_ai.conversation.id in OTel; session_id in Langfuse/LangSmith).">session id</Term>{' '}
        and a user id so you can replay the whole conversation, and so feedback lands on the right trace:
      </p>
      <Figure caption="A session groups the traces of one conversation. The 👎 is stored as a score on trace 3 — so you can filter “all thumbs-down traces this week” and read them.">
        <SessionScene />
      </Figure>
      <CodeBlock code={FEEDBACK_PY} lang="python" title="api.py" highlight={[9, 14, 15, 16, 17, 18, 19, 20]} />
      <p>
        Explicit feedback (👍/👎) is rare — maybe 1–5% of conversations. Implicit signals are everywhere: the user rephrases the same question,
        abandons the chat, asks for a human, or copies the answer. Log those as scores or events too.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="online-evals" emoji="🔗">
        Connecting observability to online evals
      </Section>
      <p>
        Here’s where this chapter meets the <PostLink to="evaluation">evals chapter</PostLink>. Traces are the raw material for online evaluation:
      </p>
      <Pipeline
        stages={[
          { icon: '🔭', title: 'Trace', desc: 'Every run recorded', color: 'blue', detail: 'Spans with inputs, outputs, tools, tokens, version, session and user.' },
          { icon: '🎣', title: 'Sample', desc: 'Pick what to judge', color: 'aqua', detail: 'All thumbs-down & errors, plus a random 1–10% of the rest. Filters run on trace attributes.' },
          { icon: '🧑‍⚖️', title: 'Score', desc: 'Judges & code checks', color: 'orange', detail: 'Calibrated LLM judges (groundedness, policy), code checks (format, PII), attached as scores to the trace_id.' },
          { icon: '📊', title: 'Monitor', desc: 'Quality on dashboards', color: 'violet', detail: 'Scores by version, model and intent — right next to latency and cost. Alerts on drops.' },
          { icon: '🧪', title: 'Dataset', desc: 'Failures → test cases', color: 'pink', detail: 'One click: add a bad trace (scrubbed) to the offline regression dataset. The flywheel turns.' },
        ]}
        caption="Most platforms (Langfuse, LangSmith, Phoenix, Braintrust, Datadog) let you configure online evaluators that run on incoming traces."
      />
      <Callout type="tip" title="Trace your eval runs too">
        Run offline evals with the same instrumentation, tagged <code>deployment.environment.name=eval</code> and the experiment id. Then a failing
        eval trial opens in the same waterfall UI as a production incident, and you can compare tokens, tool calls and latency between eval and
        prod for the same task.
      </Callout>
      <Reveal title="Go deeper: traces as eval datasets">
        <p>
          A trace already contains the exact input, the tools available, and the output. That makes it a perfect seed for a test case: copy the
          input and the relevant tool fixtures, write down what the correct outcome should have been, and add it to your dataset. Several tools can
          even replay a trace against a new agent version (“replay testing”), mocking the tool results from the recorded spans so the comparison is
          fair.
        </p>
      </Reveal>

      <Quiz
        question="Which setup lets you answer: “Are users on prompt v12 giving more thumbs-down than on v11, and why?”"
        options={[
          { text: 'Logging only errors to stdout', why: 'Most bad answers are not errors, and stdout has no structure to group by.' },
          { text: 'A proxy that records LLM calls only', why: 'Closer, but you can’t see tool calls or tie feedback to whole runs.' },
          {
            text: 'Traces with prompt version + session on every run, feedback stored as scores on trace_id',
            correct: true,
            why: 'Yes — filter by version, compare 👎 rates, then open the 👎 traces to see why.',
          },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <BestPractices
        groups={[
          {
            label: 'Instrumentation',
            icon: '📡',
            items: [
              { level: 'must', title: 'One trace per run, one span per LLM call, tool call and retrieval', detail: <>Root <code>invoke_agent</code> span; children for every step; record exceptions and set span status on failure.</> },
              { level: 'must', title: 'Instrument with OpenTelemetry + GenAI semantic conventions', detail: <>Vendor-neutral, switch backends by changing an endpoint. Conventions are still “Development”: pin instrumentation versions and re-check names on upgrade.</> },
              { level: 'must', title: 'Tag every trace with version, prompt version, model, session and pseudonymous user', detail: <>Without them you can’t answer “did v1.4.2 make it worse?” or replay a conversation.</> },
              { level: 'do', title: 'Log the tokens that matter: input, output, cache read/write, reasoning; plus TTFT', detail: <>Normalise provider fields in one helper so cost matches your invoice.</> },
              { level: 'do', title: 'Add “debug-the-data” attributes on tool spans', detail: <>Source, cache hit and age, row counts, upstream request ids — what you’d need if the tool returned wrong data.</> },
              { level: 'do', title: 'Export asynchronously and flush on exit', detail: <><code>BatchSpanProcessor</code>; <code>force_flush()</code> in Lambdas, scripts and eval runs. Telemetry failures must never fail the request.</> },
            ],
          },
          {
            label: 'Context & cost',
            icon: '🪟',
            items: [
              {
                level: 'must',
                title: 'Log the context breakdown, especially tool-definition tokens',
                detail: <>System, tools, history, retrieved, user. A new MCP server can silently add tens of thousands of tokens per call — lazy-load tools when it does (<PostLink to="tools-and-mcp" />).</>,
              },
              { level: 'do', title: 'Watch cache hit ratio after every prompt or tool change', detail: <>A reordered tool list or a timestamp in the system prompt can break prompt caching and raise cost overnight (<PostLink to="optimization" />).</> },
              { level: 'do', title: 'Compute cost per span at write time and roll up per task, tenant and feature', detail: <>Dashboards and budgets per customer become simple group-bys.</> },
            ],
          },
          {
            label: 'Distributed tracing',
            icon: '🕸️',
            items: [
              { level: 'must', title: 'Propagate trace context across every hop', detail: <>W3C <code>traceparent</code> over HTTP, <code>params._meta</code> for MCP (SEP-414), message headers for queues; span links for long async jobs.</> },
              { level: 'avoid', title: 'Putting secrets or PII in baggage', detail: <>Baggage travels to every downstream service, including third-party MCP servers.</> },
            ],
          },
          {
            label: 'Privacy & retention',
            icon: '🔒',
            items: [
              { level: 'must', title: 'Capture prompt/output content deliberately, and redact centrally', detail: <>Content capture is opt-in by design; scrub emails, cards, phones and secrets in the SDK or Collector before data leaves your network.</> },
              { level: 'must', title: 'Tiered retention with deletion by user id', detail: <>Short for raw content, longer for metadata and scores; meet legal minimums (e.g. ≥6 months of logs for EU AI Act high-risk systems) and erasure requests.</> },
              { level: 'do', title: 'Lock down the trace store like a production database', detail: <>Role-based access, masked content by default, audit logs, encryption, region choice.</> },
              { level: 'avoid', title: 'Logging API keys, auth headers or raw emails', detail: <>Redact by pattern, and use salted-hash user ids.</> },
            ],
          },
          {
            label: 'Sampling, alerting & the loop',
            icon: '🚨',
            items: [
              { level: 'do', title: 'Tail-sample: keep 100% of errors and slow runs, a slice of the rest', detail: <>Route spans by trace id to one Collector; compute metrics before sampling; keep a short full-fidelity window so late 👎 feedback still finds its trace.</> },
              { level: 'must', title: 'Define SLOs that include quality, and alert on burn rate', detail: <>Task success (from online judges), p95 latency, tool reliability, cost per task — fast-burn pages, slow-burn tickets, each alert linking example traces.</> },
              { level: 'must', title: 'Store user feedback as scores on the trace id', detail: <>Explicit 👍/👎 plus implicit signals (rephrase, abandon, escalate) — then read the 👎 traces weekly.</> },
              { level: 'do', title: 'Close the loop into evals', detail: <>Online judges on sampled traces, and one click from a bad trace to a regression task (<PostLink to="evaluation" />).</> },
              { level: 'avoid', title: 'Dashboards nobody owns', detail: <>Every panel and alert has an owner and a runbook; delete the ones nobody acts on.</> },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'A trace is one run; spans are its timed, nested steps. Waterfalls show where time, tokens and errors go.',
          'Record on every LLM call: model, tokens (incl. cache), duration, finish reason. On every tool call: name, args, status, error.type, plus attributes you’ll need when the data is wrong.',
          'Use OpenTelemetry + the GenAI semantic conventions (or OpenInference) so you can switch backends freely. The conventions are still in Development — pin versions.',
          'Log what fills the context window — especially tool-definition tokens and cache hit ratio — so MCP bloat and cache-breaking edits show up the day they ship.',
          'Propagate trace context across MCP servers (params._meta, SEP-414), sub-agents and queues so one run is one trace.',
          'Four core dashboards: latency p50/p95, cost per task, error & tool-failure rates, loop-length distribution — plus quality scores by version.',
          'Define SLOs that include quality (task success from online judges), alert on error-budget burn rate, and link example traces in every alert.',
          'Prompts & outputs contain PII: capture content deliberately, redact centrally, tail-sample (never sample metrics or feedback), and set retention tiers that meet legal minimums.',
          'Sessions + feedback scores on trace_id turn observability into online evaluation — and feed the eval flywheel.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://github.com/open-telemetry/semantic-conventions-genai" target="_blank" rel="noreferrer">OpenTelemetry GenAI semantic conventions</a> (spans,
          agent spans, metrics) · <a href="https://opentelemetry.io/docs/languages/python/" target="_blank" rel="noreferrer">OTel Python docs</a> ·{' '}
          <a href="https://opentelemetry.io/docs/collector/" target="_blank" rel="noreferrer">OTel Collector</a>
        </li>
        <li>
          <a href="https://github.com/Arize-ai/openinference" target="_blank" rel="noreferrer">OpenInference</a> ·{' '}
          <a href="https://arize.com/docs/phoenix" target="_blank" rel="noreferrer">Arize Phoenix docs</a> ·{' '}
          <a href="https://github.com/traceloop/openllmetry" target="_blank" rel="noreferrer">OpenLLMetry</a>
        </li>
        <li>
          <a href="https://langfuse.com/docs/observability/overview" target="_blank" rel="noreferrer">Langfuse observability</a> ·{' '}
          <a href="https://langfuse.com/docs/observability/features/observation-types" target="_blank" rel="noreferrer">observation types</a> ·{' '}
          <a href="https://langfuse.com/docs/evaluation/evaluation-methods/custom-scores" target="_blank" rel="noreferrer">custom scores</a>
        </li>
        <li>
          <a href="https://docs.smith.langchain.com/observability" target="_blank" rel="noreferrer">LangSmith observability</a> ·{' '}
          <a href="https://docs.datadoghq.com/llm_observability/" target="_blank" rel="noreferrer">Datadog LLM Observability</a> ·{' '}
          <a href="https://weave-docs.wandb.ai/" target="_blank" rel="noreferrer">W&B Weave</a> ·{' '}
          <a href="https://logfire.pydantic.dev/docs/" target="_blank" rel="noreferrer">Pydantic Logfire</a> ·{' '}
          <a href="https://docs.helicone.ai/" target="_blank" rel="noreferrer">Helicone</a>
        </li>
        <li>
          <a href="https://modelcontextprotocol.io/seps/414-request-meta" target="_blank" rel="noreferrer">MCP SEP-414 — trace context in _meta</a> ·{' '}
          <a href="https://opentelemetry.io/docs/specs/semconv/gen-ai/" target="_blank" rel="noreferrer">OTel GenAI conventions (incl. MCP spans)</a> ·{' '}
          <a href="https://www.w3.org/TR/trace-context/" target="_blank" rel="noreferrer">W3C Trace Context</a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/advanced-tool-use" target="_blank" rel="noreferrer">Anthropic — Introducing advanced tool use</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool" target="_blank" rel="noreferrer">Tool search tool</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/token-counting" target="_blank" rel="noreferrer">Token counting</a>
        </li>
        <li>
          <a href="https://opentelemetry.io/docs/concepts/sampling/" target="_blank" rel="noreferrer">OTel sampling concepts</a> ·{' '}
          <a href="https://sre.google/workbook/alerting-on-slos/" target="_blank" rel="noreferrer">Google SRE workbook — Alerting on SLOs</a>
        </li>
        <li>
          <a href="https://artificialintelligenceact.eu/article/12/" target="_blank" rel="noreferrer">EU AI Act Art. 12 (record-keeping)</a> ·{' '}
          <a href="https://artificialintelligenceact.eu/article/19/" target="_blank" rel="noreferrer">Art. 19 (automatically generated logs)</a>
        </li>
        <li>
          <a href="https://developers.openai.com/api/docs/guides/trace-grading" target="_blank" rel="noreferrer">OpenAI — Trace grading</a> ·{' '}
          <a href="https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents" target="_blank" rel="noreferrer">Anthropic — Demystifying evals for AI agents</a>
        </li>
      </ul>

      <p>
        Next up: <PostLink to="security-and-guardrails" /> — now that you can see everything your agent does, let’s make sure it can’t be tricked
        into doing something terrible.
      </p>
    </>
  )
}
