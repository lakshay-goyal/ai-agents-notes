import {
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
import { CostChart, ErrorChart, LatencyChart, LoopChart } from './charts'
import { AUTO_PY, COLLECTOR_YAML, FEEDBACK_PY, LANGFUSE_OTLP, LANGFUSE_PY, OTEL_PY } from './code'
import { PipelineFlow, SessionScene, SpanStackScene, WaterfallFlow } from './scenes'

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

      <KeyTakeaways
        items={[
          'A trace is one run; spans are its timed, nested steps. Waterfalls show where time, tokens and errors go.',
          'Record on every LLM call: model, tokens (incl. cache), duration, finish reason. On every tool call: name, args, status, error.type, plus attributes you’ll need when the data is wrong.',
          'Use OpenTelemetry + the GenAI semantic conventions (or OpenInference) so you can switch backends freely. The conventions are still in Development — pin versions.',
          'Four core dashboards: latency p50/p95, cost per task, error & tool-failure rates, loop-length distribution — plus quality scores by version.',
          'Alert on rates vs baselines, link example traces, and keep alerts actionable.',
          'Prompts & outputs contain PII: capture content deliberately, redact centrally, tail-sample, and set retention tiers.',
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
