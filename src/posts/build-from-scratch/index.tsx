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
  Term,
} from '@/kit'
import {
  callCode,
  curlCode,
  decoratorCode,
  fullAgentCode,
  notesCode,
  openaiCode,
  rawToolCode,
  responseJson,
  retriesCode,
  serverCode,
  streamCode,
  testsCode,
  toolErrorsCode,
  toolUseJson,
  traceJsonl,
  tsCode,
} from './code'
import { LoopIterationPlayer, MessagesStackScene, WorkshopScene } from './scenes'

export default function Post() {
  return (
    <>
      <Lead>
        Frameworks are great — but they hide the one thing you most need to understand. In this chapter we build a real, tool-using agent with
        nothing but Python and the Anthropic SDK. Nine small steps, every line explained, and at the end you’ll have a tested, streaming, cost-tracked
        agent behind an HTTP API. ~270 lines. No magic.
      </Lead>

      <p>
        Here’s the secret most agent tutorials bury: an agent is <strong>a while-loop around an API call</strong>. The model says “please run this
        tool”, your code runs it, you hand back the result, and you go around again until the model says “I’m done”. Everything else — memory,
        retries, streaming, tracing — is plumbing you bolt on so the loop survives the real world.
      </p>
      <p>
        Once you’ve built that loop yourself, every framework in <PostLink to="frameworks-landscape" /> stops being mysterious. You’ll look at
        LangGraph or the OpenAI Agents SDK and think: “ah, that’s my <code>for step in range(max_steps)</code> with a nicer hat on.”
      </p>

      <Callout type="eli5" title="Explain it like I’m 5">
        <p>
          Imagine a very smart friend who is stuck in a room with no windows. They can’t see the clock, can’t use a calculator, can’t open the
          fridge. But they can slide notes under the door: <em>“Please tell me the time.”</em> You read the note, look at the clock, and slide the
          answer back. After a few notes, your friend slides out the final answer. <strong>You</strong> are the agent loop. Your friend is the LLM.
        </p>
      </Callout>

      <WorkshopScene />

      <Pipeline
        caption="The build, in five chunks. Click a stage for the sub-steps."
        stages={[
          { icon: '📞', title: 'Call', desc: 'One API call', color: 'violet', detail: 'Step 1: client.messages.create — text in, content blocks out.' },
          { icon: '🧰', title: 'Tools', desc: 'Functions + @tool', color: 'blue', detail: 'Step 2: plain Python functions and a decorator that generates JSON Schema from type hints & docstrings.' },
          { icon: '🔁', title: 'Loop', desc: 'tool_use ⇄ tool_result', color: 'orange', detail: 'Step 3: the agent loop, stop_reason handling, max-steps budget.' },
          { icon: '🛡️', title: 'Harden', desc: 'Errors · memory · stream · trace', color: 'aqua', detail: 'Steps 4–7: tool errors as results, retries with backoff, timeouts, conversation + notes memory, streaming, JSONL tracing and cost accounting.' },
          { icon: '🚀', title: 'Ship', desc: 'Tests + FastAPI', color: 'green', detail: 'Steps 8–9: unit tests with a fake LLM, then a FastAPI service with a Server-Sent Events endpoint.' },
        ]}
      />

      <Section id="setup" emoji="🧑‍🔧">
        Before we start
      </Section>
      <p>You need three things:</p>
      <Steps>
        <Step title="Python 3.11+ and the SDK">
          <code>pip install anthropic</code> (we’ll add <code>fastapi uvicorn pytest</code> later).
        </Step>
        <Step title="An API key">
          Create one in the Claude Console and <code>export ANTHROPIC_API_KEY=sk-ant-…</code>. Never paste keys into code — the SDK reads the
          environment variable automatically.
        </Step>
        <Step title="A model">
          We use <code>claude-sonnet-5-5</code>: fast, strong at tool use, and priced at $2 per million input tokens and $10 per million output
          tokens. Swap in <code>claude-opus-5-5</code> for harder tasks or <code>claude-haiku-5-5</code> for cheap, simple ones.
        </Step>
      </Steps>

      <Section id="step-1" emoji="📞">
        Step 1 — one API call
      </Section>
      <p>
        Everything goes through a single endpoint: the <Term tip="POST /v1/messages — Anthropic's one endpoint for chatting with Claude. Tools, streaming and thinking are all options of this same endpoint.">Messages API</Term>. You send a list of messages, you get one message back.
      </p>
      <CodeBlock title="step1_call.py" code={callCode} highlight={[5, 6, 7, 8, 9, 10, 11]} />
      <p>Line by line:</p>
      <ul>
        <li>
          <code>anthropic.Anthropic()</code> creates a client. It finds your key on its own.
        </li>
        <li>
          <code>model</code> picks the brain. <code>max_tokens</code> is a hard ceiling on the reply: if the model hits it, the reply is cut off
          mid-sentence and <code>stop_reason</code> becomes <code>"max_tokens"</code>.
        </li>
        <li>
          <code>system</code> holds <Term tip="Instructions that apply to the whole conversation: role, rules, tone. Sent separately from the user messages.">standing instructions</Term>. <code>messages</code> is the conversation: a list of <code>{'{role, content}'}</code> dicts that must start with a <code>user</code> turn.
        </li>
        <li>
          The reply’s <code>content</code> is a <strong>list of blocks</strong>, not a string. Today it has text; soon it will also have{' '}
          <code>tool_use</code> blocks. Always loop over blocks and check <code>.type</code>.
        </li>
      </ul>
      <CodeBlock lang="json" title="what comes back (simplified)" code={responseJson} />
      <Callout type="info" title="Why is there a “thinking” block?">
        <p>
          Current Claude models think before answering (adaptive thinking is on by default for Sonnet 5.5). By default the thinking text is
          omitted, so you may see a <code>thinking</code> block with an empty string and a <code>signature</code>. You don’t read it — but you{' '}
          <strong>must pass it back unchanged</strong> when you continue the conversation. That’s why our loop always appends the{' '}
          <em>whole</em> <code>response.content</code>, never just the text.
        </p>
      </Callout>
      <Callout type="warn" title="The API is stateless">
        Claude remembers <strong>nothing</strong> between calls. “Memory” in a chat app is just your code re-sending the whole conversation every
        time. Hold on to that idea — it explains the loop, the costs, and most memory bugs.
      </Callout>

      <Section id="step-2" emoji="🧰">
        Step 2 — tools, and a decorator that writes the schema
      </Section>
      <p>
        A <Term tip="A function your code exposes to the model. The model can't run it — it can only ask you to run it, by emitting a tool_use block with JSON arguments.">tool</Term> is three things the model can read: a <strong>name</strong>, a{' '}
        <strong>description</strong> (when and why to use it), and an <strong>input schema</strong> written in{' '}
        <Term tip="A standard JSON format for describing the shape of data: which fields exist, their types, which are required.">JSON Schema</Term>. Here’s
        one written by hand:
      </p>
      <CodeBlock title="a tool, by hand" code={rawToolCode} highlight={[2, 3, 4]} />
      <p>
        Run that and the model doesn’t answer the question. It stops early with <code>stop_reason: "tool_use"</code> and a block that says, in
        effect, “please run <code>calculate</code> with these arguments”:
      </p>
      <CodeBlock lang="json" title="Claude asks for a tool" code={toolUseJson} highlight={[6, 7, 8, 9, 10]} />
      <Callout type="analogy" title="Tools are a restaurant menu">
        The model is a customer; your tool list is the menu. The customer can only order what’s on the menu, and the description is what makes them
        pick the right dish. A dish called <code>do_stuff</code> with no description never gets ordered — or gets ordered for the wrong reason.
      </Callout>
      <p>
        Writing schemas by hand gets old fast, and they drift out of sync with the code. So let’s generate them. Python already knows the
        parameter names (from the signature), their types (from type hints) and their meaning (from the docstring). A ~20-line decorator stitches
        that into a schema and registers the function:
      </p>
      <CodeBlock title="the @tool decorator" code={decoratorCode} highlight={[9, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28]} />
      <ul>
        <li>
          <code>get_type_hints</code> turns <code>timezone: str</code> into <code>str</code>, which we map to <code>"string"</code>.{' '}
          <code>get_origin</code> handles things like <code>list[str]</code> → <code>list</code> → <code>"array"</code>.
        </li>
        <li>
          <code>doc.partition("Args:")</code> splits the docstring: the top half becomes the tool description, the <code>Args:</code> lines become
          per-parameter descriptions.
        </li>
        <li>Parameters without a default value become <code>required</code>. Simple, explicit, no magic.</li>
        <li>
          The function is returned unchanged, so you can still call and unit-test it like any normal function.
        </li>
      </ul>
      <Callout type="pro" title="This is exactly what the frameworks do">
        The SDK’s own tool runner (<code>@beta_tool</code>), Pydantic AI, LangChain’s <code>@tool</code> and the OpenAI Agents SDK’s{' '}
        <code>@function_tool</code> all do this same trick — usually with Pydantic for richer types (enums, nested objects, validation). When your
        tools grow beyond strings and numbers, reach for Pydantic’s <code>model_json_schema()</code> instead of extending our toy mapping.
      </Callout>
      <Callout type="tip" title="Descriptions are prompts">
        Anthropic’s own guidance is that tool descriptions deserve as much care as your system prompt: say what the tool does, when to use it,
        what each argument means with an example, and what it returns. Most “the agent picked the wrong tool” bugs are description bugs.
      </Callout>

      <Section id="step-3" emoji="🔁">
        Step 3 — the agent loop
      </Section>
      <p>
        Now the heart of it. We call the model; if it wants tools we run them and send back{' '}
        <Term tip="A content block you send back in a user message, containing a tool's output. Its tool_use_id must match the id of the tool_use block it answers.">tool_result</Term> blocks; we repeat until it stops asking. Step through it — the code lights up as the scene does:
      </p>
      <LoopIterationPlayer />
      <p>Four rules hide in those 19 lines, and breaking any of them gives you a 400 error or a confused model:</p>
      <ol>
        <li>
          <strong>Append the assistant turn exactly as received</strong> — all blocks, including thinking and <code>tool_use</code>.
        </li>
        <li>
          <strong>Every <code>tool_use</code> needs a matching <code>tool_result</code></strong>, linked by <code>tool_use_id</code>, in the very
          next user message.
        </li>
        <li>
          <strong>All results go in one message.</strong> Claude may ask for several tools at once (parallel tool use). Splitting their results over
          several messages quietly teaches it to stop doing that.
        </li>
        <li>
          <strong>Always have a budget.</strong> <code>max_steps</code> is your circuit breaker. Models sometimes get stuck re-trying the same thing;
          the budget turns an infinite bill into a polite “I ran out of steps”.
        </li>
      </ol>
      <Figure caption="The messages list after one tool round-trip. Every request re-sends the whole stack — which is why long agent runs get expensive." title="The conversation is a stack of turns">
        <MessagesStackScene />
      </Figure>

      <h3>Every stop_reason, and what to do</h3>
      <CompareTable
        columns={['stop_reason', 'Meaning', 'Your loop should…']}
        rows={[
          [<code>end_turn</code>, 'The model finished its answer.', 'Return the text. Done.'],
          [<code>tool_use</code>, 'It wants one or more tools run.', 'Run them, append tool_results, loop.'],
          [<code>max_tokens</code>, 'Hit your max_tokens cap mid-reply.', 'Return what you have + a warning, or retry with a bigger cap. Never run a half-written tool call.'],
          [<code>pause_turn</code>, 'A long server-side tool (e.g. web search) paused.', 'Append the turn and call again to let it continue.'],
          [<code>refusal</code>, 'A safety classifier declined the request.', 'Show a polite message; don’t retry blindly.'],
          [<code>model_context_window_exceeded</code>, 'The conversation no longer fits.', 'Compact / summarise history, or start fresh.'],
        ]}
        caption="Check stop_reason before reading content — every time."
      />

      <Quiz
        question="Claude replies with TWO tool_use blocks (get_weather for Delhi and for Mumbai). What should your next request contain?"
        options={[
          { text: 'Two separate user messages, one tool_result each', why: 'It works, but splitting results trains the model away from parallel calls. Put them together.' },
          { text: 'One user message containing both tool_result blocks, each with its own tool_use_id', correct: true, why: 'Exactly. One message, every result, each linked to the call it answers.' },
          { text: 'Only the first result — the model will ask for the second again', why: 'Every tool_use must be answered, or the API returns a 400 error.' },
          { text: 'A plain text message summarising both weathers', why: 'The model asked through tool_use blocks, so it expects tool_result blocks back.' },
        ]}
      />

      <Section id="step-4" emoji="🛡️">
        Step 4 — errors, retries and timeouts
      </Section>
      <p>Our loop works on a sunny day. Agents live in the rain. Three kinds of things go wrong:</p>
      <CardGrid cols={3}>
        <InfoCard icon="💥" title="The tool fails" color="red">
          Bad input, network error, a bug. <strong>Don’t crash</strong> — send the error back as a tool_result with <code>is_error: true</code>. The
          model reads it and usually fixes its own call.
        </InfoCard>
        <InfoCard icon="🌩️" title="The API hiccups" color="yellow">
          429 rate limits, 5xx/overloaded, dropped connections. <strong>Retry</strong> with exponential backoff and jitter. Don’t retry 400s —
          those are your bugs.
        </InfoCard>
        <InfoCard icon="⏳" title="Something hangs" color="blue">
          A tool waits forever on a slow website. <strong>Time out</strong> and report it to the model as an error, so the loop keeps moving.
        </InfoCard>
      </CardGrid>
      <h3>Tool errors become information</h3>
      <p>
        We run each tool in a thread pool (so parallel calls really run in parallel), then collect each result with a timeout. Any exception turns
        into a string the model can read:
      </p>
      <CodeBlock title="agent.py — collecting a tool result" code={toolErrorsCode} highlight={[5, 6, 7, 9, 10, 13, 14]} />
      <ChatTrace
        title="Self-correction: the model reads the error and fixes its call"
        messages={[
          { role: 'user', content: 'What’s the square root of 2 to 4 places?' },
          { role: 'tool_call', name: 'calculate', content: '{ "expression": "sqrt(2)" }' },
          { role: 'error', name: 'calculate', content: 'ValueError: Unsupported syntax: Call. Use numbers and + - * / ** % only.', meta: 'is_error: true' },
          { role: 'thought', content: 'No function calls allowed. A square root is the same as raising to the power 0.5.' },
          { role: 'tool_call', name: 'calculate', content: '{ "expression": "2 ** 0.5" }' },
          { role: 'tool_result', name: 'calculate', content: '1.414214' },
          { role: 'final', content: '√2 ≈ 1.4142' },
        ]}
      />
      <Callout type="warn" title="Errors are prompts too">
        Write error messages for the model, not for a stack trace. <code>"Unsupported syntax: Call. Use numbers and + - * / ** % only."</code>{' '}
        tells it how to recover. <code>KeyError: 'ast.Call'</code> does not.
      </Callout>

      <h3>Retries with exponential backoff</h3>
      <p>
        The SDK already retries some errors twice by default (<code>max_retries=2</code>). We switch that off and write our own so you can see
        exactly what happens — in production, either approach is fine, just don’t stack both (4 × 3 = 12 attempts!).
      </p>
      <CodeBlock title="retries.py" code={retriesCode} highlight={[5, 6, 7, 8, 9, 10, 14, 26, 27]} />
      <ul>
        <li>
          <Term tip="Waiting longer after each failure: 1s, 2s, 4s, 8s… so you stop hammering a struggling service.">Exponential backoff</Term> doubles the wait each time;{' '}
          <Term tip="A small random extra delay, so that 1,000 clients that failed at the same moment don't all retry at the same moment too.">jitter</Term> adds a random fraction of a second.
        </li>
        <li>
          <code>timeout=120.0</code> limits how long one request may take (seconds). Big outputs should be streamed instead of given a huge timeout.
        </li>
        <li>
          The final file retries <em>only if no text has been streamed yet</em> — once the user has seen half an answer, silently starting over
          would duplicate text.
        </li>
      </ul>

      <Section id="step-5" emoji="🧠">
        Step 5 — memory: short-term and long-term
      </Section>
      <p>
        <strong>Short-term memory</strong> is free: keep <code>self.messages</code> on the agent object between calls to <code>run()</code>. The
        next question is appended to the same list, so “and what about 20%?” just works.
      </p>
      <p>
        <strong>Long-term memory</strong> survives restarts. The simplest version that’s actually useful: two tools, <code>remember</code> and{' '}
        <code>recall</code>, backed by a JSON file. The model decides what’s worth saving (we nudge it in the system prompt).
      </p>
      <CodeBlock title="agent.py — notes memory" code={notesCode} />
      <Callout type="pro" title="Don’t trim history by deleting messages">
        <p>
          A tempting trick is “keep only the last 20 messages”. Careful: chopping the list can orphan a <code>tool_result</code> from its{' '}
          <code>tool_use</code> (instant 400), and on current models thinking blocks are tied to the exact conversation that produced them, so
          editing earlier turns can invalidate them. Better options: server-side <strong>compaction</strong> (the API summarises old turns for you),{' '}
          <strong>clearing old tool results</strong> via context editing, or starting a new conversation seeded with a summary. More in{' '}
          <PostLink to="memory-and-rag" />.
        </p>
      </Callout>

      <Section id="step-6" emoji="🌊">
        Step 6 — streaming
      </Section>
      <p>
        Without streaming, the user stares at nothing for ten seconds, then gets a wall of text. With{' '}
        <Term tip="Receiving the reply token-by-token as it is generated, over a long-lived HTTP response (server-sent events), instead of waiting for the whole thing.">streaming</Term>, words appear as they’re generated. The SDK’s <code>messages.stream()</code> helper does the hard
        part: it yields text chunks <em>and</em> assembles the final message (tool calls included) for you.
      </p>
      <CodeBlock title="agent.py — the model wrapper, streaming" code={streamCode} highlight={[3, 8, 9, 10, 11]} />
      <p>
        Notice the shape: a <strong>generator</strong> that yields <code>("text", chunk)</code> pairs and finally <code>("message", msg)</code>.
        The agent loop is a generator too, yielding small event dicts — <code>text</code>, <code>tool_call</code>, <code>tool_result</code>,{' '}
        <code>done</code>. That one design choice pays off three times: the terminal prints them, the tests inspect them, and the web server
        forwards them as SSE events.
      </p>

      <Section id="step-7" emoji="🔍">
        Step 7 — tracing and cost accounting
      </Section>
      <p>
        An agent you can’t see inside is an agent you can’t fix. We log one JSON line per event to <code>trace.jsonl</code> and keep running token
        totals. Each response’s <code>usage</code> tells you exactly what you were billed for:
      </p>
      <CodeBlock lang="text" title="trace.jsonl (one run, three model calls)" code={traceJsonl} />
      <StatRow
        stats={[
          { value: '3', label: 'model calls', hint: 'for one question' },
          { value: '5,251', label: 'input tokens', hint: 'history re-sent each step' },
          { value: '233', label: 'output tokens' },
          { value: '$0.013', label: 'total cost', hint: 'at $2 / $10 per MTok' },
        ]}
      />
      <p>
        Look at <code>tokens_in</code> grow: 1,612 → 1,771 → 1,868. Each step re-sends everything before it, so input tokens dominate the bill. Two
        cheap fixes:
      </p>
      <ul>
        <li>
          <strong>Prompt caching.</strong> Our final file passes <code>cache_control={'{"type": "ephemeral"}'}</code>, which caches the
          conversation prefix. Cached reads cost a tenth of normal input. (Prefixes below the model’s minimum cacheable size simply don’t cache —
          check <code>usage.cache_read_input_tokens</code>.)
        </li>
        <li>
          <strong>Keep tool outputs small.</strong> We truncate to 10,000 characters. Return the useful part of a web page, not the whole HTML.
        </li>
      </ul>
      <Callout type="tip" title="Graduating from JSONL">
        JSONL is perfect while you’re learning: <code>grep</code>, <code>jq</code> and a spreadsheet go a long way. When you outgrow it, the SDK
        supports OpenTelemetry tracing, and tools like Langfuse, LangSmith, Braintrust or Arize Phoenix give you a UI over the same events. See{' '}
        <PostLink to="observability" />.
      </Callout>

      <Section id="step-8" emoji="🧪">
        Step 8 — tests with a fake LLM
      </Section>
      <p>
        Calling the real API in unit tests is slow, costs money and gives different answers each time. Because our <code>Agent</code> accepts any
        object with a <code>.stream()</code> method, we can pass in a <Term tip="A stand-in object that behaves like the real thing (here: the LLM) but returns scripted answers. Lets you test your code deterministically.">fake</Term> that replays a script:
      </p>
      <CodeBlock title="test_agent.py" code={testsCode} highlight={[23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35]} />
      <CodeBlock lang="bash" title="terminal" code={`$ pytest -q\n......                                                    [100%]\n6 passed in 0.41s`} />
      <p>
        These tests check <strong>your</strong> code: that results are paired with the right <code>tool_use_id</code>, that exceptions become{' '}
        <code>is_error</code> results, that the budget stops runaway loops. Whether the <em>model</em> makes good decisions is a different question,
        answered with evals in <PostLink to="evaluation" />.
      </p>

      <Section id="step-9" emoji="🚀">
        Step 9 — a FastAPI service with SSE streaming
      </Section>
      <p>
        Finally, put it on the network. <Term tip="Server-Sent Events: a simple standard for a server to push a stream of text events over one long HTTP response. Each event is 'event: name' + 'data: ...' + a blank line.">Server-Sent Events (SSE)</Term> are the natural fit: one long HTTP response, events pushed as they happen — the same
        thing Anthropic’s own API uses for streaming.
      </p>
      <CodeBlock title="server.py" code={serverCode} highlight={[27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]} />
      <CodeBlock lang="bash" title="try it" code={curlCode} />
      <Callout type="warn" title="Before real users touch this">
        <p>
          This server is a teaching skeleton. For production you’d add: authentication, per-user rate limits, session storage in Redis or a
          database (not a Python dict that dies on restart), a lock so one session can’t run two turns at once, and an async client so hundreds of
          concurrent streams don’t each pin a thread. All covered in <PostLink to="production-architecture" />.
        </p>
      </Callout>

      <Section id="trace" emoji="🎬">
        Watch a full run
      </Section>
      <p>
        Here’s a typical session with the finished agent, as it appears in the trace. The user mentioned their tipping habit in an earlier
        session; the agent recalls it, does the maths with a tool, and answers.
      </p>
      <ChatTrace
        title="python agent.py — second session"
        messages={[
          { role: 'system', content: 'You are a concise personal assistant. Use calculate for arithmetic… call recall if an answer might depend on a saved preference.' },
          { role: 'user', content: 'Dinner was $86.40. What should I leave as a tip?' },
          { role: 'thought', content: 'The tip amount depends on the user’s preference. Check memory first.' },
          { role: 'tool_call', name: 'recall', content: '{ "query": "tip preference" }', meta: 'step 1 · 1.8s' },
          { role: 'tool_result', name: 'recall', content: '["User likes to tip 18%."]', meta: '1 ms' },
          { role: 'tool_call', name: 'calculate', content: '{ "expression": "86.40 * 0.18" }', meta: 'step 2 · 1.6s' },
          { role: 'tool_result', name: 'calculate', content: '15.552', meta: '0 ms' },
          { role: 'final', content: 'You usually tip 18%, so leave $15.55 — about $102 in total.', meta: 'step 3 · $0.013' },
        ]}
      />

      <Section id="full-file" emoji="📄">
        The complete agent.py
      </Section>
      <p>
        Everything above, in one file. It’s the same code our tests run against — copy it, set your API key, and run{' '}
        <code>python agent.py</code>.
      </p>
      <CodeBlock title="agent.py" code={fullAgentCode} caption="~270 lines including comments: tools, memory, tracing, retries, streaming and the loop." />

      <Reveal title="Go deeper: what this file deliberately leaves out">
        <ul>
          <li>
            <strong>Async.</strong> We use threads for parallel tools. A high-traffic service would use <code>anthropic.AsyncAnthropic</code> and{' '}
            <code>asyncio.gather</code>.
          </li>
          <li>
            <strong>Input validation.</strong> <code>fn(**call.input)</code> trusts the model’s arguments. Pydantic validation (or{' '}
            <code>strict: true</code> on the tool definition, which makes the API guarantee schema-valid input) is the next upgrade.
          </li>
          <li>
            <strong>Human approval.</strong> Dangerous tools (send email, delete file) should pause for a yes/no. See{' '}
            <PostLink to="agent-patterns" /> for the human-in-the-loop pattern.
          </li>
          <li>
            <strong>Refusal fallbacks.</strong> On current models you can let the API retry a declined request on another model with the beta{' '}
            <code>fallbacks</code> parameter. Our loop just reports refusals.
          </li>
          <li>
            <strong>Not reinventing the loop.</strong> The Anthropic SDK ships a beta tool runner (<code>client.beta.messages.tool_runner</code> with{' '}
            <code>@beta_tool</code>) that does steps 2–3 for you, and Claude Managed Agents can host the whole loop plus a sandbox. Now that you know
            what they do, use them when they fit.
          </li>
        </ul>
      </Reveal>

      <Section id="other-apis" emoji="🔌">
        The same loop on other APIs
      </Section>
      <p>
        The loop is universal; only the envelope changes. Many providers and local servers (Ollama, vLLM, LM Studio, OpenRouter, Groq…) speak the{' '}
        <strong>OpenAI-compatible Chat Completions</strong> format, so one variant covers a lot of ground. And the TypeScript version is almost a
        line-for-line translation:
      </p>
      <CodeTabs
        tabs={[
          { label: 'Python · OpenAI-compatible', lang: 'python', title: 'agent_openai.py', code: openaiCode },
          { label: 'TypeScript · Anthropic', lang: 'typescript', title: 'agent.ts', code: tsCode },
        ]}
      />
      <CompareTable
        columns={['', 'Anthropic Messages', 'OpenAI-compatible Chat Completions']}
        rows={[
          ['System prompt', <code>system=</code>, <>first message with <code>role: "system"</code></>],
          ['Tool definition', <>{'{name, description, input_schema}'}</>, <>{'{type: "function", function: {name, description, parameters}}'}</>],
          ['Model asks for a tool', <><code>tool_use</code> content block</>, <><code>message.tool_calls[]</code></>],
          ['Arguments arrive as', 'a parsed object (input)', <>a JSON <strong>string</strong> (<code>function.arguments</code>)</>],
          ['You send results as', <>one user message with <code>tool_result</code> blocks</>, <>one <code>role: "tool"</code> message per call, with <code>tool_call_id</code></>],
          ['“Done” signal', <><code>stop_reason: "end_turn"</code></>, <><code>finish_reason: "stop"</code> / no tool_calls</>],
          ['Error flag', <><code>is_error: true</code></>, 'none — say it in the content'],
        ]}
        caption="Different envelopes, identical loop. (OpenAI’s newer Responses API uses function_call / function_call_output items — same idea again.)"
      />

      <Quiz
        question="Your agent’s weather tool raises a ConnectionError. What’s the best thing for the loop to do?"
        options={[
          { text: 'Let the exception crash the program so you notice it', why: 'You’ll notice — and so will every user whose conversation just died.' },
          { text: 'Return a tool_result with is_error: true and a clear message, then continue the loop', correct: true, why: 'Yes. The model can retry, try another tool, or explain the problem to the user.' },
          { text: 'Silently return an empty string', why: 'The model will happily invent weather to fill the gap. Errors must be explicit.' },
          { text: 'Retry the whole API call with exponential backoff', why: 'Backoff is for API errors. This is a tool error — tell the model about it.' },
        ]}
      />

      <KeyTakeaways
        items={[
          'An agent is a loop: call the model → run the tools it asks for → send back tool_result blocks → repeat until stop_reason is end_turn.',
          'Append the assistant’s whole content (thinking, text, tool_use) every turn; answer every tool_use with a matching tool_result in ONE user message.',
          'Always set a step budget. Turn tool exceptions into is_error results; retry only transient API errors, with backoff + jitter.',
          'Memory = the messages list (short-term) + tools that read/write a store (long-term). The API itself is stateless.',
          'Make the loop a generator of events — then streaming, tests (with a fake LLM) and an SSE web endpoint all fall out naturally.',
          'Log every step with tokens and cost. Input tokens dominate because history is re-sent; prompt caching is the first fix.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview">Anthropic docs — Tool use overview</a> (definitions,
          tool_use / tool_result, parallel tools)
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/streaming">Anthropic docs — Streaming messages</a> and{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching">Prompt caching</a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/api/errors">Anthropic docs — Errors and retry guidance</a>
        </li>
        <li>
          <a href="https://github.com/anthropics/anthropic-sdk-python">anthropic-sdk-python</a> on GitHub (tool runner, typed errors, streaming
          helpers)
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/writing-tools-for-agents">Anthropic — Writing effective tools for agents</a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/building-effective-agents">Anthropic — Building effective agents</a> (“the augmented LLM”)
        </li>
        <li>
          <a href="https://github.com/SWE-agent/mini-swe-agent">mini-swe-agent</a> — a ~100-line agent class that scores above 74% on SWE-bench
          Verified (per its README). Proof that small loops go far.
        </li>
        <li>
          <a href="https://platform.openai.com/docs/guides/function-calling">OpenAI — Function calling guide</a> (Chat Completions &amp; Responses
          formats)
        </li>
        <li>
          <a href="https://fastapi.tiangolo.com/advanced/custom-response/#streamingresponse">FastAPI — StreamingResponse</a>
        </li>
      </ul>

      <p>
        Next up: <PostLink to="multi-agent-systems" /> — what happens when one loop spawns other loops, and why that’s both powerful and
        dangerous.
      </p>
    </>
  )
}
