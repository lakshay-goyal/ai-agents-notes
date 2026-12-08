import {
  Badge,
  BestPractices,
  Callout,
  CardGrid,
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
  Term,
} from '@/kit'
import { CityFlow, DurableFlow, McpScaleFlow, StreamScene } from './scenes'
import { ReadinessChecklist, TimeoutChart, ToolContextChart } from './widgets'
import {
  APP_PY,
  CLIENT_TS,
  COMPOSE_YAML,
  FLAGS_PY,
  GATEWAY_KEYS_BASH,
  LANGGRAPH_PY,
  LITELLM_PY,
  PROMPT_YAML,
  QUOTA_PY,
  RELEASE_YAML,
  RESUMABLE_PY,
  RETRY_PY,
  SQL,
  TEMPORAL_PY,
  TOOL_RESULT_PY,
  TOOL_SEARCH_PY,
  WEBHOOK_PY,
  WORKER_LIFECYCLE_PY,
  WORKER_PY,
} from './code'

export default function Post() {
  return (
    <>
      <Lead>
        Your agent works beautifully in a notebook. Now a thousand people want to use it at once, some of their tasks take ten minutes, the
        model provider has a bad afternoon, and one customer double-clicks “Refund”. This chapter is the blueprint for the boring-but-vital
        machinery around the agent loop that turns a demo into a product.
      </Lead>

      <p>
        Good news first: almost nothing here is new. Production agents are built from the same parts as any serious web app — an API, a
        queue, some workers, a database, a cache. What <em>is</em> different is the shape of the work. A normal web request takes 50
        milliseconds and does one thing. An agent request can take minutes, call a dozen tools, cost real money per step, and sometimes
        needs to stop and wait for a human. Those differences decide the architecture.
      </p>

      <Section id="what-changes" emoji="🚚">
        What changes when you leave the notebook
      </Section>
      <p>
        In a notebook there is one user (you), one run at a time, and if something breaks you just re-run the cell. In production, five new
        forces show up at once:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="👥" title="Many users at once" color="blue">
          Hundreds of runs in parallel, each with its own conversation, files and permissions — and they must never see each other’s data.
        </InfoCard>
        <InfoCard icon="⏳" title="Long-running work" color="orange">
          Agent tasks often run for minutes. Normal HTTP requests get killed after 30–100 seconds by proxies you don’t even control.
        </InfoCard>
        <InfoCard icon="🌩️" title="Flaky dependencies" color="red">
          LLM providers return 429 (rate limited) and 529/503 (overloaded). Tools time out. Servers get restarted mid-run on every deploy.
        </InfoCard>
        <InfoCard icon="💸" title="Every step costs money" color="yellow">
          A runaway loop or a retry storm is not just slow — it is a bill. You need budgets, quotas and kill switches.
        </InfoCard>
        <InfoCard icon="🙋" title="Humans in the loop" color="green">
          Risky actions (refunds, emails, deploys) must pause for approval — possibly for hours — and then continue exactly where they left off.
        </InfoCard>
        <InfoCard icon="🔁" title="Constant change" color="pink">
          Prompts, models and tools change weekly. You need versioning, gradual rollouts and a rollback button.
        </InfoCard>
      </CardGrid>

      <Callout type="eli5">
        <p>
          A notebook agent is like cooking dinner for yourself. A production agent is running a restaurant: many tables at once, orders that
          take different amounts of time, a supplier who sometimes doesn’t deliver, a manager who must approve big comps, and an accountant
          who wants to know what every plate cost. Same cooking — very different kitchen.
        </p>
      </Callout>

      <Section id="reference-architecture" emoji="🏙️">
        The reference architecture: an agent city
      </Section>
      <p>
        Here is the architecture most serious agent products converge on. Think of it as a small city where each building has exactly one
        job. You don’t need all of it on day one (we’ll talk about what to start with), but it helps to see the destination.
      </p>
      <Callout type="analogy" title="The city, building by building">
        <ul>
          <li>
            <strong>API gateway</strong> = the city gate. Checks your ID, turns away troublemakers, limits how many people enter per minute.
          </li>
          <li>
            <strong>Agent API</strong> = the front desk at city hall. Takes your request, gives you a ticket number, never does the slow work itself.
          </li>
          <li>
            <strong>Job queue</strong> = the ticket line. Work waits here in order until someone is free.
          </li>
          <li>
            <strong>Workers</strong> = the clerks in the back office who actually run the agent loop.
          </li>
          <li>
            <strong>LLM gateway</strong> = the power substation. Every building draws model power through it, so you can meter it, cap it and
            switch to a backup generator.
          </li>
          <li>
            <strong>Postgres</strong> = the records office (source of truth). <strong>Redis</strong> = the notice board (fast, temporary).{' '}
            <strong>Vector DB</strong> = the library. <strong>Object storage</strong> = the warehouse. <strong>Observability</strong> = the CCTV
            control room.
          </li>
        </ul>
      </Callout>

      <p>Press play and follow a single request through the city:</p>
      <CityFlow />

      <p>Here is the same city as a table — what each piece does and what people typically use for it in late 2026:</p>
      <CompareTable
        columns={['Component', 'Its one job', 'Popular choices']}
        rows={[
          ['🛡️ API gateway / edge', 'TLS, auth, rate limits, WAF', 'Cloudflare, AWS API Gateway / ALB, nginx, Kong, Envoy'],
          ['🖥️ Agent API', 'Validate, persist, enqueue, stream', 'FastAPI, Node (Hono/Express/Next.js route handlers), Go'],
          ['📬 Job queue', 'Buffer work, retry crashed jobs', 'Redis + Arq/RQ/Celery/BullMQ, SQS, RabbitMQ'],
          ['🤖 Workers', 'Run the agent loop', 'Same codebase, different entrypoint; autoscaled on queue depth'],
          ['♾️ Durable engine (optional)', 'Survive crashes, pause for days', 'Temporal, Inngest, Restate, DBOS, LangGraph checkpointers'],
          ['🔀 LLM gateway', 'Keys, retries, fallbacks, budgets, logs', 'LiteLLM, Portkey, OpenRouter, Cloudflare / Vercel AI Gateway'],
          ['🔌 Tool / MCP gateway', 'Tool auth, per-tenant allowlists, limits, audit', 'A thin proxy of your own, Amazon Bedrock AgentCore Gateway, API gateways with MCP support'],
          ['🐘 Postgres', 'Users, sessions, runs, checkpoints', 'Managed Postgres (RDS, Cloud SQL, Neon, Supabase)'],
          ['⚡ Redis', 'Cache, pub/sub, rate-limit counters', 'Redis / Valkey (ElastiCache, Upstash, Memorystore)'],
          ['📚 Vector DB', 'Retrieval for RAG & memory', 'pgvector, Qdrant, Pinecone, Weaviate, Turbopuffer'],
          ['🪣 Object storage', 'Uploads, reports, artifacts', 'S3, Cloudflare R2, GCS, Azure Blob'],
          ['📦 Sandboxes', 'Run untrusted / generated code', 'E2B, Daytona, Modal, gVisor or Firecracker you run yourself'],
          ['📈 Observability', 'Traces, logs, metrics, cost', 'OpenTelemetry → Langfuse, LangSmith, Grafana, Datadog, Honeycomb'],
        ]}
      />

      <Callout type="tip" title="You don't need the whole city on day one">
        <p>
          A perfectly respectable v1 is: <strong>one FastAPI app + one worker process + Postgres + Redis</strong>, deployed with Docker Compose
          on a single VPS (that’s the next chapter). Add a durable engine when runs get long or have human approvals, an LLM gateway when you
          use more than one provider, and a dedicated vector DB when pgvector stops being enough. Grow the city when traffic asks you to.
        </p>
      </Callout>

      <Section id="sync-vs-async" emoji="⏱️">
        Sync vs async: who waits for whom?
      </Section>
      <p>
        The first and most important architectural decision: does the user’s HTTP request stay open while the agent works (
        <Term tip="Synchronous: the client sends a request and keeps the connection open until the full answer comes back.">synchronous</Term>),
        or does the server say “got it, here’s a ticket” and do the work in the background (
        <Term tip="Asynchronous: the server accepts the work, returns immediately with an ID, and does the work later in a separate process. The client checks back or gets notified.">asynchronous</Term>
        )?
      </p>
      <p>
        The problem with keeping a request open is that you are not the only one holding it. Between your user’s browser and your Python
        process sit load balancers, CDNs and proxies — and each has its own patience limit. Compare their defaults with how long agents
        really run:
      </p>
      <TimeoutChart />

      <p>
        So the rule of thumb is simple: <strong>if it might take longer than ~30 seconds, make it a background job.</strong> The API answers
        immediately with <code>202 Accepted</code> and a <code>run_id</code>; a worker does the work; the browser follows along by streaming
        or polling.
      </p>
      <CompareTable
        columns={['', 'Sync (+ streaming)', 'Async background job']}
        highlightCol={2}
        rows={[
          ['Best for', 'Chat turns, quick answers (< ~30 s)', 'Research, coding, document processing, anything with approvals'],
          ['Survives a server restart?', '❌ The answer is lost', '✅ The job is still in the queue / database'],
          ['Survives the user closing the tab?', '❌ Usually cancelled', '✅ Keeps running; result waits for them'],
          ['Load spikes', 'Requests pile up and time out', 'Jobs queue up and drain at a safe rate'],
          ['Complexity', 'Low', 'Medium (queue + worker + status)'],
        ]}
      />
      <Callout type="pro">
        Many products use <strong>both</strong>: chat turns stream synchronously for snappiness, and the moment the agent decides a task is big
        (“I’ll research that — this may take a few minutes”), it hands off to a background run and shows a progress card. Users love seeing
        that it’s working without being forced to stare at it.
      </Callout>

      <Section id="streaming" emoji="📡">
        Streaming to the UI: SSE vs WebSockets
      </Section>
      <p>
        Whether sync or async, users want to <em>see</em> progress — tokens appearing, “Searching the web…”, “Reading page 31 of 80…”.
        Perceived latency drops dramatically when the first token shows up in under a second, even if the full answer takes 20. Two
        technologies dominate:
      </p>
      <ul>
        <li>
          <Term tip="Server-Sent Events: a long-lived HTTP response with content-type text/event-stream, through which the server pushes 'event:' and 'data:' lines to the browser. One direction only.">Server-Sent Events (SSE)</Term>{' '}
          — a normal HTTP response that just never ends; the server keeps writing little <code>data: …</code> lines. One direction: server → browser.
        </li>
        <li>
          <Term tip="WebSocket: a protocol that upgrades an HTTP connection into a persistent, full-duplex channel where both sides can send messages at any time.">WebSockets</Term>{' '}
          — a persistent two-way channel. Both sides can send messages any time.
        </li>
      </ul>
      <Figure caption="SSE is a one-way pipe over plain HTTP — perfect for streaming tokens and progress. WebSockets are a two-way phone line — needed only when the client must push lots of data mid-stream (voice, live collaboration).">
        <StreamScene />
      </Figure>
      <CompareTable
        columns={['', 'SSE', 'WebSockets']}
        highlightCol={1}
        rows={[
          ['Direction', 'Server → client (client sends normal HTTP requests)', 'Both ways'],
          ['Works through proxies/CDNs', '✅ It’s just HTTP (disable buffering)', '⚠️ Needs upgrade support, sticky sessions'],
          ['Auto-reconnect', '✅ Built into EventSource (+ Last-Event-ID)', '❌ You write it yourself'],
          ['Auth', 'Cookies or fetch() with headers', 'Token in first message / query param'],
          ['Used by', 'OpenAI, Anthropic & most chat UIs for token streaming', 'Realtime voice APIs, collaborative editors'],
          ['Pick it when…', 'Streaming text & progress events (most agents)', 'Audio, interruptions, high-frequency client input'],
        ]}
      />
      <Callout type="warn" title="The #1 streaming bug: buffering">
        <p>
          Your stream works locally, then in production all the tokens arrive at once at the end. Something in the middle — nginx, a CDN,
          a compression middleware — is buffering the response. Fixes: send <code>X-Accel-Buffering: no</code> and{' '}
          <code>Cache-Control: no-cache</code>, set <code>proxy_buffering off</code> in nginx, don’t gzip <code>text/event-stream</code>, and
          send a comment line (<code>: keep-alive</code>) every ~15 s so idle-timeout proxies don’t cut the connection.
        </p>
      </Callout>

      <Section id="code-service" emoji="💻">
        Code: a FastAPI agent service
      </Section>
      <p>
        Time to make it concrete. Below is a compact but realistic service with the three patterns you need: a streaming chat endpoint,
        background-job submission with an idempotency key, and status polling plus live progress over SSE. The worker uses{' '}
        <a href="https://arq-docs.helpmanual.io/">Arq</a> (an asyncio job queue on Redis); the shape is identical with Celery, RQ, Dramatiq
        or BullMQ.
      </p>
      <CodeTabs
        tabs={[
          { label: 'app.py (API)', lang: 'python', code: APP_PY },
          { label: 'worker.py', lang: 'python', code: WORKER_PY },
          { label: 'client.ts', lang: 'typescript', code: CLIENT_TS },
          { label: 'schema.sql', lang: 'sql', code: SQL },
        ]}
      />
      <p>A few things worth noticing in that code:</p>
      <ul>
        <li>
          <strong>The API never runs the agent loop for long tasks.</strong> It writes a row, enqueues a job and returns in milliseconds. API
          servers stay <Term tip="A stateless service keeps no per-user data in its own memory between requests; everything lives in a database or cache, so any replica can serve any request.">stateless</Term>, so you can run ten copies behind a load balancer.
        </li>
        <li>
          <strong>Idempotency lives in the database</strong> (a <code>UNIQUE (tenant_id, idempotency_key)</code> constraint), not in an{' '}
          <code>if</code> statement that two simultaneous requests could both pass.
        </li>
        <li>
          <strong>Every query filters by tenant.</strong> The status endpoint returns 404 — not 403 — for other tenants’ runs, so it doesn’t
          even reveal they exist.
        </li>
        <li>
          <strong>Polling is the safety net.</strong> Streams die (mobile networks, corporate proxies). The UI falls back to{' '}
          <code>GET /runs/:id</code> every few seconds.
        </li>
      </ul>
      <Callout type="pro" title="Make streams resumable">
        Redis pub/sub is fire-and-forget: if the browser reconnects 5 seconds later, it missed those events. For a polished UX, write events
        to a <strong>Redis Stream</strong> (<code>XADD run:123 …</code>) or a Postgres <code>run_events</code> table with increasing IDs, send
        each SSE frame with an <code>id:</code> line, and on reconnect read from the browser’s <code>Last-Event-ID</code> header onward. Now a
        refresh replays the whole run.
      </Callout>
      <CodeBlock title="events.py — a resumable event stream with Redis Streams" lang="python" code={RESUMABLE_PY} />
      <p>
        Two details make this production-grade: the stream has a <strong>cap and a TTL</strong> (so a chatty run can’t eat Redis), and the
        endpoint checks <strong>ownership before streaming</strong> anything — an event stream is just as sensitive as the run itself.
      </p>

      <Section id="queues" emoji="📬">
        Queues and workers
      </Section>
      <p>
        A <Term tip="A job queue stores units of work (jobs/messages) until a worker process is free to take one. It decouples accepting work from doing work.">job queue</Term>{' '}
        is the shock absorber of your system. When 500 people click “Run” at 9:00 a.m., the API happily accepts all 500 jobs; workers
        drain them at whatever rate your LLM rate limits allow. Without a queue, those 500 requests would all hit the model at once, get
        429s, retry, and make everything worse.
      </p>
      <CompareTable
        columns={['Tool', 'Language', 'Backed by', 'Notes']}
        rows={[
          ['Celery', 'Python', 'Redis / RabbitMQ / SQS', 'The veteran. Huge feature set; sync-first (async support is limited).'],
          ['RQ', 'Python', 'Redis', 'Dead simple. Great for small teams.'],
          ['Arq', 'Python', 'Redis', 'asyncio-native — a natural fit for async agent code.'],
          ['Dramatiq / Taskiq', 'Python', 'Redis / RabbitMQ', 'Modern alternatives with sane defaults.'],
          ['BullMQ', 'TypeScript', 'Redis', 'The go-to for Node: retries, priorities, rate limiting, flows.'],
          ['SQS / Pub/Sub / Service Bus', 'Any', 'Cloud managed', 'No servers to run; pair with Lambda/Cloud Run/ECS workers.'],
        ]}
      />
      <Callout type="warn" title="Queues deliver “at least once”">
        Almost every queue guarantees a job runs <em>at least</em> once — which means sometimes twice (a worker finishes but crashes before
        acknowledging; a visibility timeout expires on a slow job). Your job handler must therefore be safe to run twice. Notice the first
        thing <code>run_agent</code> does: “if this run is already completed, return.” For Celery, also read up on <code>acks_late</code>; for
        SQS, set the visibility timeout longer than your longest run.
      </Callout>

      <Quiz
        question="A user's research task usually takes about 4 minutes. Where should the agent loop run?"
        options={[
          { text: 'Inside the POST handler — just raise the server timeout to 10 minutes', why: 'You can raise your own timeout, but not the ones in every proxy, CDN and load balancer in between — and a deploy would kill every in-flight run.' },
          {
            text: 'In a background worker; the API returns 202 + run_id and the UI streams/polls progress',
            correct: true,
            why: 'Exactly. The request finishes in milliseconds, the work survives restarts, and the queue absorbs traffic spikes.',
          },
          { text: 'In the browser, calling the LLM API directly', why: 'That would expose your API key to every user and give you no control over cost, tools or data.' },
        ]}
      />

      <Section id="durable-execution" emoji="♾️">
        Durable execution: save points for agents
      </Section>
      <p>
        A queue protects you from losing the <em>job</em>. But what about losing <em>progress</em>? Imagine a 20-step agent run that dies at
        step 17 because you deployed new code. With a plain queue, the retry starts again at step 1: you pay for 16 LLM calls twice, and
        worse, steps that had side effects (“send email”, “create ticket”) happen twice.
      </p>
      <p>
        <Term tip="Durable execution: a programming model where a workflow's progress is persisted step by step (usually as an event history), so after any crash it resumes exactly where it left off instead of starting over.">Durable execution</Term>{' '}
        fixes that. You write your agent as normal-looking code, but every step (an LLM call, a tool call) is recorded in a journal. If the
        process dies, another worker replays the journal, skips everything already done (using the saved results), and continues from the
        exact step that failed.
      </p>
      <Callout type="analogy">
        It’s the save-game system of a video game. Without it, dying on level 17 sends you back to level 1. With it, you respawn at the last
        checkpoint with all your items. And “pausing the game” for days while you wait for a manager’s approval costs nothing.
      </Callout>
      <DurableFlow />
      <p>Why agents in particular need this:</p>
      <ul>
        <li>
          <strong>They’re long.</strong> The longer a run, the more likely a deploy, crash or spot-instance eviction lands in the middle.
        </li>
        <li>
          <strong>Their steps are expensive.</strong> Replaying from the journal means you never pay twice for an LLM call that already succeeded.
        </li>
        <li>
          <strong>They have side effects.</strong> “Exactly once” for “issue refund” is the difference between a bug and an incident.
        </li>
        <li>
          <strong>They wait on humans.</strong> A durable workflow can sleep for days for an approval without holding a thread or memory.
        </li>
      </ul>
      <CompareTable
        columns={['Engine', 'Model', 'You run…', 'Feels like']}
        rows={[
          ['Temporal', 'Workflows + activities, event history', 'Temporal Server (or Temporal Cloud) + your workers', 'The industrial-strength original (OpenAI Agents SDK & Pydantic AI integrations exist)'],
          ['Inngest', 'Event-driven functions with step.run()', 'Your normal HTTP app; Inngest calls it', 'Serverless-friendly; great DX for TS & Python'],
          ['Restate', 'Durable handlers + journaled ctx.run()', 'A single Restate server binary + your services', 'Lightweight, low-latency, also does durable RPC'],
          ['DBOS', 'Decorators that checkpoint into Postgres', 'Just a library + your Postgres', 'Least infrastructure: no extra server at all'],
          ['LangGraph checkpointers', 'Graph state saved after every node', 'A Postgres/Redis/SQLite saver', 'Built in if you already use LangGraph'],
          ['Cloud options', 'AWS Step Functions, Cloudflare Workflows, Azure Durable Functions', 'Nothing — managed', 'Great when you’re all-in on one cloud'],
        ]}
      />
      <p>
        Here’s what it looks like in practice — the same refund agent written with Temporal (durable steps + a signal for approval) and with
        LangGraph (a checkpointed graph + <code>interrupt()</code>):
      </p>
      <CodeTabs
        tabs={[
          { label: 'Temporal (Python)', lang: 'python', code: TEMPORAL_PY },
          { label: 'LangGraph interrupt', lang: 'python', code: LANGGRAPH_PY },
        ]}
      />
      <Callout type="danger" title="Workflow code must be deterministic">
        <p>
          Replay works by re-running your workflow function and matching it against the journal. So the workflow body must make the same
          decisions every time: no <code>datetime.now()</code>, <code>random()</code>, direct HTTP or LLM calls inside it. All of that goes
          into <strong>activities / steps</strong>, whose results get recorded. (Temporal gives you <code>workflow.now()</code> and friends for
          the rest.) Break this rule and you get “non-determinism” errors on replay — usually right after a deploy.
        </p>
      </Callout>

      <Section id="state" emoji="🗂️">
        State and sessions: where does everything live?
      </Section>
      <p>
        An agent has several kinds of state, and mixing them up is a classic source of bugs. The golden rule:{' '}
        <strong>no important state in a server’s memory</strong>. Any API replica or worker can die at any moment; any other replica must be
        able to pick up.
      </p>
      <CompareTable
        columns={['Kind of state', 'Example', 'Lives in', 'Lifetime']}
        rows={[
          ['Session / conversation', 'The chat messages so far', 'Postgres (truth) + Redis (hot cache)', 'Days to forever'],
          ['Run state', 'Step 7 of 20, tool results so far', 'Durable engine journal or checkpointer (Postgres)', 'Until the run ends (+ audit)'],
          ['Long-term memory', '“User prefers metric units”', 'Postgres / vector DB (namespaced per user)', 'Forever (with deletion!)'],
          ['Artifacts', 'Uploaded PDFs, generated reports', 'Object storage; Postgres stores only the key', 'Per retention policy'],
          ['Ephemeral', 'Rate-limit counters, stream fan-out', 'Redis with TTLs', 'Seconds to hours'],
        ]}
      />
      <Callout type="tip">
        Keep a single <code>run_id</code> (and <code>session_id</code>, <code>tenant_id</code>) flowing through <em>everything</em>: the
        database row, the queue job, the log lines, the trace spans, the LLM gateway metadata, the S3 key prefix. When something goes wrong,
        that one ID lets you reconstruct the whole story in minutes.
      </Callout>

      <Section id="idempotency-retries" emoji="🔁">
        Idempotency and retries
      </Section>
      <p>
        In a distributed system, things will be retried — by the browser, by the queue, by the SDK, by your own code. So you need two
        complementary habits:
      </p>
      <ol>
        <li>
          <strong>Make operations
          <Term tip="Idempotent: doing it twice has the same effect as doing it once. 'Set balance to 10' is idempotent; 'add 10 to balance' is not.">
            {' '}idempotent
          </Term>
          </strong>{' '}
          — doing them twice has the same effect as once. The standard trick, popularised by Stripe, is the{' '}
          <strong>idempotency key</strong>: the client generates a unique key per user action, and the server stores “key → result”. A
          repeat with the same key gets the stored result instead of a second refund.
        </li>
        <li>
          <strong>Retry wisely</strong> — only on errors that might succeed next time (timeouts, 429, 5xx), with{' '}
          <Term tip="Exponential backoff: wait longer after each failure (e.g. 1s, 2s, 4s, 8s). Jitter adds randomness so thousands of clients don't all retry at the same instant.">exponential backoff and jitter</Term>, and with a hard cap.
        </li>
      </ol>
      <CodeBlock title="tools/orders.py" lang="python" code={RETRY_PY} />
      <Callout type="danger" title="Never blindly retry a side effect">
        <p>
          Retrying <code>search_docs</code> is harmless. Retrying <code>send_email</code> or <code>charge_card</code> after a timeout is how
          customers get three emails or two charges — the first attempt may have succeeded and only the <em>response</em> was lost. For any
          tool that changes the world, pass an idempotency key to the downstream API (Stripe, most payment and email providers accept one),
          or record “done” in your DB inside the same transaction as the action.
        </p>
      </Callout>

      <Section id="timeouts-breakers" emoji="⏲️">
        Timeouts and circuit breakers
      </Section>
      <p>
        An agent without timeouts is a process that can hang forever while still holding a worker slot and, possibly, burning tokens. Put a
        limit at <em>every</em> level, each one shorter than the level above it:
      </p>
      <Pipeline
        stages={[
          { icon: '🔌', title: 'Per network call', desc: 'e.g. 10–120 s', color: 'blue', detail: 'Every httpx/SDK client gets an explicit timeout. LLM calls with big outputs need longer read timeouts — or streaming.' },
          { icon: '🛠️', title: 'Per tool', desc: 'e.g. 30 s', color: 'aqua', detail: 'Wrap each tool in asyncio.timeout(). On timeout, return an error to the model (“the CRM timed out”) so it can adapt instead of crashing.' },
          { icon: '🔁', title: 'Per step & max steps', desc: 'e.g. 30 steps', color: 'violet', detail: 'Cap the loop. Agents occasionally loop forever re-trying the same failing tool call.' },
          { icon: '💰', title: 'Per run budget', desc: 'e.g. $2 / 15 min', color: 'yellow', detail: 'Stop (gracefully, with a partial answer) when the run’s token/$ budget or wall-clock limit is hit.' },
          { icon: '🧯', title: 'Global kill switch', desc: 'feature flag', color: 'red', detail: 'One flag that stops new runs (or a specific tool) instantly during an incident.' },
        ]}
        caption="Nested limits: the innermost one should almost always fire first. Click a stage for details."
      />
      <p>
        A <Term tip="Circuit breaker: a wrapper that counts recent failures of a dependency. After too many, it 'opens' and fails fast without calling it for a while, then lets a test request through ('half-open') to see if it recovered.">circuit breaker</Term>{' '}
        handles the other problem: a dependency that is down. Instead of every run waiting 30 seconds for a dead CRM and then retrying five
        times, the breaker notices the failures and fails fast for a while.
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🟢" title="Closed" color="green">
          Normal. Calls go through; failures are counted.
        </InfoCard>
        <InfoCard icon="🔴" title="Open" color="red">
          Too many failures. Calls fail <em>instantly</em> (the agent is told “CRM unavailable”) for, say, 30 s.
        </InfoCard>
        <InfoCard icon="🟡" title="Half-open" color="yellow">
          Cool-down over. One trial call goes through: success closes the breaker, failure opens it again.
        </InfoCard>
      </CardGrid>
      <p>
        You rarely hand-write this for LLM calls: gateways like LiteLLM do it for you (<code>allowed_fails</code> + <code>cooldown_time</code>{' '}
        below), and service meshes (Envoy/Istio) do it for internal services. For tools, small libraries like <code>pybreaker</code> or{' '}
        <code>aiobreaker</code> are enough.
      </p>

      <Section id="llm-gateway" emoji="🔀">
        Rate limits, provider fallbacks and the LLM gateway
      </Section>
      <p>
        Every LLM provider limits you by{' '}
        <Term tip="RPM = requests per minute; TPM = tokens per minute (often split into input and output tokens). Exceeding them returns HTTP 429.">RPM and TPM</Term>, and every
        provider has bad hours. In a busy product, rate limits — not CPU — are usually the first thing you hit. An{' '}
        <Term tip="An LLM gateway is a proxy or library that sits between your code and all model providers. It centralises API keys, routing, retries, fallbacks, caching, budgets and logging.">LLM gateway</Term>{' '}
        is the single choke point where you handle all of it, so individual agents don’t have to.
      </p>
      <StatRow
        stats={[
          { value: '1', label: 'place to hold API keys', hint: 'agents never see raw provider keys' },
          { value: 'N', label: 'providers behind one API', hint: 'usually OpenAI-compatible' },
          { value: '$', label: 'budgets per key / team / tenant', hint: 'hard stop before the bill' },
          { value: '🔁', label: 'retries + fallbacks', hint: 'invisible to the agent code' },
        ]}
      />
      <CodeBlock title="llm.py" lang="python" code={LITELLM_PY} />
      <CompareTable
        columns={['Gateway', 'Shape', 'Good at']}
        rows={[
          ['LiteLLM', 'Open-source Python library or self-hosted proxy', '100+ providers, fallbacks, per-key budgets, virtual keys, logging callbacks'],
          ['Portkey', 'Hosted or self-hosted gateway', 'Configs for retries/fallbacks/load balancing, guardrails, observability'],
          ['OpenRouter', 'Hosted API marketplace', 'One key & bill for hundreds of models; automatic provider failover'],
          ['Cloudflare / Vercel AI Gateway', 'Managed edge gateways', 'Caching, rate limiting, analytics, fallbacks with almost no setup'],
          ['Cloud-native', 'Bedrock, Vertex AI, Azure AI Foundry', 'Enterprise auth (IAM), data residency, cross-region routing'],
        ]}
      />
      <Callout type="warn" title="A fallback model is a different model">
        <p>
          Falling back from model A to model B keeps the lights on, but B follows your prompt differently, may format tool calls differently,
          and costs a different amount. Run your eval suite against every fallback path before you need it — and remember that prompt caches
          are per-model, so a fallback also starts with a cold (more expensive, slower) cache. Prefer “same model, different provider” (e.g.
          Anthropic API → Vertex AI / Bedrock) as the first fallback.
        </p>
      </Callout>

      <h3>Key management: provider keys live in exactly one place</h3>
      <p>
        The gateway is also where your secrets strategy lives. Workers and agents never hold a raw provider key; they hold a{' '}
        <Term tip="Virtual key: a key issued by your LLM gateway (not the provider). It maps to real provider keys inside the gateway and carries its own budget, rate limits, allowed models and metadata. Revoking it never touches the provider key.">virtual key</Term>{' '}
        issued by the gateway, scoped to one service (or one tenant), with its own budget, rate limits and allowed models. Leak one and you
        revoke one — the provider keys never left the gateway.
      </p>
      <CodeBlock title="Issuing a scoped virtual key (LiteLLM proxy)" lang="bash" code={GATEWAY_KEYS_BASH} />
      <ul>
        <li>
          <strong>Provider keys come from a secrets manager</strong> (AWS Secrets Manager, GCP Secret Manager, Vault, Doppler…), never from
          a <code>.env</code> in git or a Docker image. Where you can, skip static keys entirely: IAM roles for Bedrock, service accounts for
          Vertex AI, and workload identity federation for the Anthropic API.
        </li>
        <li>
          <strong>Rotate on a schedule</strong>, not only after an incident: issue the new key, roll it out, watch traffic move, delete the old one.
        </li>
        <li>
          <strong>Tag every call</strong> with <code>tenant_id</code>, <code>run_id</code> and the release ID (gateway metadata) so cost
          dashboards and incident timelines come for free.
        </li>
      </ul>

      <h3>Read the 429 before you retry it</h3>
      <p>
        Not every 429 is the same, and retrying the wrong one turns a blip into a storm. Anthropic’s API, for example, distinguishes three
        cases (check your provider’s docs for its equivalents):
      </p>
      <CompareTable
        columns={['What happened', 'How you can tell', 'What to do']}
        rows={[
          ['Rate limit (RPM / ITPM / OTPM)', '429 with a retry-after header', 'Wait at least retry-after, then retry with jitter; lower concurrency if it persists'],
          ['Ramp limit — your traffic jumped too fast', <><code>error_code: ramp_limit_exceeded</code></>, 'Hold traffic steady, then grow by one step per minute. Start nightly/bulk jobs slowly instead of all at once'],
          ['Spend cap reached', <><code>error_code: enforced_spend_limit_reached</code>, no retry-after</>, 'Do NOT retry — it will fail until the cap resets. Page a human and degrade gracefully'],
        ]}
      />
      <Callout type="pro" title="Keep the prompt cache warm through the gateway">
        <p>
          Prompt caches live per model and per deployment. A gateway that round-robins one conversation across three deployments gets a
          third of the cache hits — paying full price and burning rate limit (with Anthropic, cached reads don’t count toward your
          input-tokens-per-minute limit, so cache hits are literally extra capacity). Route by a hash of <code>session_id</code> so a
          conversation sticks to one deployment, and fail over only when that deployment is unhealthy. More in <PostLink to="optimization" />.
        </p>
      </Callout>

      <Section id="tools-at-scale" emoji="🔌">
        Tools & MCP at scale: lazy loading and server topology
      </Section>
      <p>
        In the notebook your agent had four tools. In production it gets connected to GitHub, Slack, the CRM, the wiki, the billing system…
        each through an <PostLink to="tools-and-mcp">MCP server</PostLink> exposing 10–40 tools. If you naively send every tool definition
        on every request, three things go wrong at once:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🧱" title="Bulky context" color="red">
          Five common MCP servers can add ~55k tokens of tool schemas before the agent reads the task — on <em>every</em> call of <em>every</em> step.
        </InfoCard>
        <InfoCard icon="🎯" title="Worse tool choice" color="orange">
          Anthropic’s docs note tool-selection accuracy degrades once a model sees more than ~30–50 tools. More options, more wrong picks.
        </InfoCard>
        <InfoCard icon="🧊" title="Broken caches" color="blue">
          Tools sit at the very front of the prompt. Adding or removing one mid-conversation invalidates the whole cached prefix.
        </InfoCard>
      </CardGrid>
      <Callout type="analogy">
        A library doesn’t hand you every book at the door — it hands you a catalog. <strong>Lazy tool loading</strong> gives the agent the
        catalog (a search tool plus the few tools it uses constantly) and fetches the full “book” — a tool’s schema — only when the agent
        asks for it.
      </Callout>
      <McpScaleFlow />
      <ToolContextChart />

      <h3>Lazy loading in code</h3>
      <p>
        With Claude this is built in: add the{' '}
        <Term tip="Tool search tool: a server-side tool (regex or BM25 variant) that lets the model search a large catalog of deferred tool definitions and load only the matching ones into context.">tool search tool</Term>{' '}
        and mark everything else <code>defer_loading: true</code>. Deferred definitions still travel in the request (the API needs them to
        search), but they don’t enter the model’s context until a search surfaces them. For MCP servers connected through the API’s MCP
        connector, set it once per server with <code>default_config</code> and override per tool in <code>configs</code>.
      </p>
      <CodeTabs
        tabs={[
          { label: 'tools_config.py', lang: 'python', code: TOOL_SEARCH_PY },
          { label: 'tool_results.py', lang: 'python', code: TOOL_RESULT_PY },
        ]}
      />
      <ul>
        <li>
          <strong>Keep 3–5 hot tools loaded.</strong> The tools used on most turns shouldn’t cost a search round-trip. Everything else is deferred.
        </li>
        <li>
          <strong>Namespace and describe tools well.</strong> Prefix by service (<code>github_</code>, <code>crm_</code>) so one search finds a
          family, and write descriptions with the words users actually use — search quality is description quality.
        </li>
        <li>
          <strong>Tell the agent what exists.</strong> One line in the system prompt (“you can search for tools for orders, billing, CRM…”)
          stops it from giving up before searching.
        </li>
        <li>
          <strong>Use when it pays:</strong> the docs suggest tool search once you have ~10+ tools or &gt;10k tokens of definitions. Below that,
          plain tool calling is simpler.
        </li>
        <li>
          <strong>Watch what gets discovered.</strong> Log every search query and result with the run_id; tools that are never found need better
          descriptions, and tools found but never used are noise.
        </li>
      </ul>
      <Callout type="tip" title="Not on Claude, or want smarter search?">
        <p>
          Tool search is just RAG over tool descriptions. Embed each tool’s name + description, retrieve the top-k per turn (see{' '}
          <PostLink to="vector-search" />), and send only those. With Claude you can also plug in your own search tool that returns{' '}
          <code>tool_reference</code> blocks. Other context-savers worth knowing: give sub-agents small, focused toolsets (
          <PostLink to="multi-agent-systems" />), use Skills for progressive disclosure, and let the model call tools from code so bulky
          intermediate results never enter context.
        </p>
      </Callout>

      <h3>Where do MCP servers run?</h3>
      <CompareTable
        columns={['Topology', 'How it works', 'Good for', 'Watch out for']}
        highlightCol={1}
        rows={[
          ['stdio sidecar', 'Worker spawns the server as a child process', 'Dev, single-tenant tools, local files', 'One process per run; no isolation between tenants; versions drift per worker image'],
          [<strong key="r">Remote service (Streamable HTTP)</strong>, 'Each server is its own deployment behind a load balancer', 'Most production setups', 'Needs real auth (OAuth 2.1) and timeouts; adds a network hop'],
          ['MCP gateway in front', 'One endpoint fronts many servers; injects creds, enforces allowlists', 'Many servers/teams, per-tenant policy, audit', 'It’s a choke point — run ≥ 2 replicas and monitor it like the LLM gateway'],
          ['Model-side connector', 'The model API calls your remote server for you (e.g. Anthropic’s MCP connector)', 'Fewer moving parts in your workers', 'Server must be reachable from the provider; less control over retries and result trimming'],
          ['Managed tool gateway', 'A cloud service turns APIs/Lambdas into MCP tools (e.g. Bedrock AgentCore Gateway)', 'Teams already all-in on one cloud', 'Lock-in; check its auth model and limits'],
        ]}
      />
      <Callout type="info" title="MCP went stateless (spec 2026-07-28)">
        <p>
          The 2026-07-28 MCP specification removed the <code>initialize</code> handshake and the <code>Mcp-Session-Id</code> header, so any
          request can land on any replica behind a round-robin load balancer — no sticky sessions or shared session store. Requests now carry{' '}
          <code>Mcp-Method</code> and <code>Mcp-Name</code> headers your gateway can route and rate-limit on without parsing JSON, and{' '}
          <code>tools/list</code> responses carry caching hints (<code>ttlMs</code>, <code>cacheScope</code>) with a deterministic order — which
          keeps your prompt cache stable across reconnects. If a server needs state, it hands the model an explicit handle to pass back as an
          argument. Older servers still exist, so a gateway that bridges both is handy during the transition.
        </p>
      </Callout>
      <Callout type="danger" title="Tool descriptions are untrusted input">
        A third-party MCP server can change its tool descriptions any day — and descriptions go straight into your prompt (“tool
        poisoning”). Pin server versions, diff descriptions on upgrade, allowlist tools per tenant in code, and keep credentials scoped to the
        tenant. See <PostLink to="security-and-guardrails" />.
      </Callout>

      <Section id="human-in-the-loop" emoji="🙋">
        Human-in-the-loop approvals
      </Section>
      <p>
        Some actions are too risky to let an agent do alone: sending money, emailing customers, deleting data, merging code. The production
        pattern is <strong>pause → ask → resume</strong>, and it only works well if pausing is cheap and durable (which is why it lives on top
        of the durable execution or checkpointing we just covered).
      </p>
      <Pipeline
        stages={[
          { icon: '🤖', title: 'Propose', desc: 'Agent wants a risky tool', color: 'violet', detail: 'The tool wrapper sees refund(amount=240) is above the auto-approve threshold and does NOT execute it.' },
          { icon: '💾', title: 'Persist & pause', desc: 'status = waiting_approval', color: 'blue', detail: 'Store the exact proposed action (tool + arguments + a hash of them) and checkpoint the run. Release the worker.' },
          { icon: '🔔', title: 'Notify', desc: 'Slack, email, in-app', color: 'orange', detail: 'Show the reviewer exactly what will happen, why the agent wants it, and the relevant context. Never just “Approve?”.' },
          { icon: '✍️', title: 'Decide', desc: 'Approve / edit / reject', color: 'yellow', detail: 'Let humans edit arguments (e.g. lower the amount). Approvals expire (e.g. 72 h) and are bound to the argument hash.' },
          { icon: '▶️', title: 'Resume & audit', desc: 'Run continues; decision logged', color: 'green', detail: 'Temporal signal / LangGraph Command(resume=…) / Inngest waitForEvent continues the run from the exact step. Write an immutable audit record: run_id, approver, original vs edited args, timestamps.' },
        ]}
        caption="The approval flow. Click a stage for implementation notes."
      />
      <Callout type="tip" title="Bind the approval to the exact action">
        An approval should mean “execute <em>this exact call</em>”, not “the agent may now do something”. Store a hash of the tool name +
        arguments with the request, and refuse to execute if what runs doesn’t match what was approved. Otherwise a prompt-injected agent
        could get “refund $20” approved and then execute “refund $2,000”. (More in <PostLink to="security-and-guardrails" />.)
      </Callout>

      <Quiz
        question="Your agent run crashes at step 12 of 15 during a deploy. Steps 4 and 9 sent emails. With durable execution, what happens on resume?"
        options={[
          { text: 'The run restarts from step 1 and sends both emails again', why: 'That is what happens with a plain queue retry — exactly the problem durable execution solves.' },
          {
            text: 'Steps 1–11 are replayed from the journal (results reused, not re-executed) and step 12 is retried',
            correct: true,
            why: 'Right — completed steps are skipped using their recorded results, so no duplicate emails and no duplicate LLM costs.',
          },
          { text: 'The run is marked failed and the user must start over', why: 'That is the no-architecture outcome. Durable engines exist precisely to avoid it.' },
        ]}
      />

      <Section id="long-running" emoji="📮">
        Long-running runs: stop, notify, shut down cleanly
      </Section>
      <p>
        Once a run lives longer than a page view, you owe the user three things: a way to <strong>stop</strong> it, a way to{' '}
        <strong>hear when it’s done</strong> after they’ve left, and the promise that your next deploy <strong>won’t kill it</strong>. It helps to
        make the run’s life explicit as a small state machine that every component agrees on:
      </p>
      <Pipeline
        stages={[
          { icon: '📥', title: 'queued', desc: 'accepted, waiting', color: 'aqua', detail: 'Row written, job enqueued, 202 returned. Shows the queue position if you have one.' },
          { icon: '⚙️', title: 'running', desc: 'a worker owns it', color: 'blue', detail: 'Heartbeat every ~30 s (updated_at). A reaper job requeues runs whose heartbeat went stale — that catches workers that died without a goodbye.' },
          { icon: '⏸️', title: 'waiting', desc: 'approval / input', color: 'yellow', detail: 'No worker held. Has an expiry (e.g. 72 h) after which it moves to expired.' },
          { icon: '✅', title: 'terminal', desc: 'succeeded · failed · cancelled · expired', color: 'green', detail: 'Terminal states never change again. Notifications and webhooks fire exactly here, keyed by run_id + state, so duplicates can be dropped.' },
        ]}
        caption="One status column, four kinds of state. Every transition is a single UPDATE … WHERE status = <expected> so two workers can’t both win."
      />
      <h3>Cancel and drain cooperatively</h3>
      <p>
        You can’t safely kill a coroutine in the middle of “charge card”. Instead, check two flags <em>between</em> steps: has the user asked
        to cancel, and is this worker shutting down? Both end the run at a clean save point.
      </p>
      <CodeTabs
        tabs={[
          { label: 'worker_loop.py', lang: 'python', code: WORKER_LIFECYCLE_PY },
          { label: 'webhooks.py', lang: 'python', code: WEBHOOK_PY },
        ]}
      />
      <ul>
        <li>
          <strong>Give workers time to drain.</strong> Platforms send <code>SIGTERM</code>, wait, then <code>SIGKILL</code>. Defaults are short:
          Docker Compose waits 10 s (<code>stop_grace_period</code>), Kubernetes 30 s (<code>terminationGracePeriodSeconds</code>), and ECS on
          Fargate allows at most 120 s (<code>stopTimeout</code>). Set them longer than one step, not one run — that’s what checkpoints are for.
        </li>
        <li>
          <strong>Cancellation propagates.</strong> Cancelling a run should also cancel its sub-agents, sandboxes and pending approvals, and stop
          the token meter. With Temporal/Inngest/Restate use their native cancellation, which does this through the workflow tree.
        </li>
        <li>
          <strong>Notify on terminal states.</strong> In-app + email/push for people;{' '}
          <Term tip="Webhook: an HTTP POST your system sends to a URL the customer registered, telling their system that something happened (e.g. run.completed).">webhooks</Term>{' '}
          for machines. Sign them (HMAC over id + timestamp + body, as in the <a href="https://www.standardwebhooks.com/">Standard Webhooks</a>{' '}
          spec), retry with backoff from a queue, and keep the same event ID across retries so receivers can dedupe.
        </li>
      </ul>
      <Callout type="pro" title="Not urgent? Don't pay full price">
        Nightly evals, bulk document processing and backfills don’t need an answer in seconds. Batch APIs (Anthropic’s Message Batches,
        OpenAI’s Batch API) run them asynchronously at 50% of the normal price, most batches finishing well within a day — and on Anthropic
        they don’t count toward your normal per-minute limits or ramp limits. Route “by tomorrow is fine” work there.
      </Callout>

      <Section id="multi-tenancy" emoji="🏢">
        Multi-tenancy and per-user quotas
      </Section>
      <p>
        If you sell to companies, each company is a{' '}
        <Term tip="Tenant: one customer organisation in a shared (multi-tenant) system. Their users, data and settings must be isolated from every other tenant.">tenant</Term>, and
        the worst possible bug is tenant A’s agent reading tenant B’s documents. Agents make this scarier than usual, because the model
        decides which queries to run — so isolation must be enforced by the <em>system</em>, never by the prompt.
      </p>
      <ul>
        <li>
          <strong>Data:</strong> <code>tenant_id</code> on every row, with Postgres{' '}
          <Term tip="Row-Level Security: a Postgres feature that automatically filters every query by a policy, e.g. tenant_id = current tenant. Even a buggy query can't cross tenants.">Row-Level Security</Term>{' '}
          as a backstop (see <code>schema.sql</code> above).
        </li>
        <li>
          <strong>Retrieval:</strong> a namespace/collection or mandatory metadata filter per tenant in the vector DB — applied by the tool
          code, not chosen by the LLM.
        </li>
        <li>
          <strong>Files:</strong> object keys prefixed <code>tenants/&lt;id&gt;/…</code>, with short-lived signed URLs.
        </li>
        <li>
          <strong>Tools:</strong> credentials scoped to the tenant (their CRM token, not a global admin token).
        </li>
        <li>
          <strong>Fairness:</strong> one big customer launching 10,000 runs shouldn’t starve everyone else (the{' '}
          <Term tip="Noisy neighbour: one tenant consuming so many shared resources that other tenants get slow service.">noisy neighbour</Term>{' '}
          problem). Use per-tenant concurrency limits, priority queues, or per-tenant queues.
        </li>
        <li>
          <strong>Money:</strong> per-user and per-tenant quotas on requests, tokens and dollars, checked <em>before</em> the LLM call.
        </li>
      </ul>
      <CodeBlock title="quotas.py" lang="python" code={QUOTA_PY} />
      <Callout type="pro">
        Gateways can enforce budgets too (LiteLLM virtual keys with <code>max_budget</code>, Portkey budgets, provider workspace limits). Use
        both layers: your app gives users a friendly “budget used up” message, the gateway is the hard safety net if your app has a bug.
      </Callout>

      <Section id="versioning" emoji="🎛️">
        Config, prompt versioning and feature flags
      </Section>
      <p>
        In an agent, the prompt <em>is</em> code. Changing one sentence can change behaviour as much as a code change — so treat prompts,
        tool lists and model choices as <strong>versioned configuration</strong>, reviewed in pull requests and recorded on every run.
      </p>
      <CodeTabs
        tabs={[
          { label: 'prompt config (YAML)', lang: 'yaml', code: PROMPT_YAML },
          { label: 'flag-based rollout', lang: 'python', code: FLAGS_PY },
        ]}
      />
      <p>The release process for a new prompt or model looks like a normal software release, with evals as the tests:</p>
      <Pipeline
        stages={[
          { icon: '🧪', title: 'Offline eval', desc: 'Must beat the current version', color: 'violet', detail: 'Run the golden dataset (see the evaluation chapter). No regressions on safety or key tasks.' },
          { icon: '👻', title: 'Shadow', desc: 'Run on real traffic, hidden', color: 'blue', detail: 'Optional: run the new version on copied traffic without showing results; compare outputs and cost.' },
          { icon: '🐤', title: 'Canary 5%', desc: 'Behind a feature flag', color: 'yellow', detail: 'Watch success rate, user feedback, latency and cost per run against the control group.' },
          { icon: '📈', title: 'Ramp', desc: '25% → 50% → 100%', color: 'green', detail: 'Increase gradually. Keep the old version deployable.' },
          { icon: '⏪', title: 'Rollback ready', desc: 'Flip the flag back', color: 'red', detail: 'Because the version is config, rollback is a flag flip — no redeploy.' },
        ]}
      />
      <h3>Ship prompt + model + tools as one release</h3>
      <p>
        A prompt tuned for one model, with one set of tool schemas, is a <em>combination</em>. Swap the model under it, or rename a tool
        argument, and you’ve shipped an untested combination. So version them together: one immutable{' '}
        <Term tip="Agent release bundle: an immutable, versioned manifest that pins the exact model IDs, prompt version, tool and MCP server versions, limits and eval results for one agent. It is the unit you canary, record on every run, and roll back.">release bundle</Term>{' '}
        per agent, stamped on every run and trace, and rolled out (and back) as a unit.
      </p>
      <CodeBlock title="releases/support-agent@2026-12-08.1.yaml" lang="yaml" code={RELEASE_YAML} />
      <ul>
        <li>
          <strong>Pin exact model IDs</strong> and track your providers’ deprecation pages. Model retirements arrive on a calendar — schedule the
          migration (evals first, then canary) months ahead instead of discovering it from a 404.
        </li>
        <li>
          <strong>Tool schemas are APIs.</strong> Renaming or removing an argument is a breaking change: add a new tool version, keep the old one
          until no live release references it.
        </li>
        <li>
          <strong>Change tools between conversations, not inside them.</strong> Editing the tool list mid-conversation rewrites the front of the
          prompt and throws away the cache; new releases apply to new sessions (or use deferred loading, which appends instead of swapping).
        </li>
        <li>
          <strong>Gate on evals, roll out by flag, roll back by flag.</strong> The bundle’s eval scores sit in the manifest, so “is this better?”
          is answered before 1% of users ever see it.
        </li>
      </ul>
      <p>
        Tools that help: feature-flag services (LaunchDarkly, Unleash, GrowthBook, PostHog, Statsig), and prompt-management features in
        LLM-ops platforms (Langfuse, LangSmith, Braintrust, PromptLayer) that version prompts and link each version to its traces and eval
        scores. See <PostLink to="evaluation" /> and <PostLink to="observability" />.
      </p>

      <Section id="scaling" emoji="📈">
        Scaling: what breaks first
      </Section>
      <p>
        Agent systems scale differently from normal web apps. Your servers are mostly <em>waiting</em> — on the LLM, on tools — so CPU is
        rarely the bottleneck. Here’s the usual order in which things hurt:
      </p>
      <CompareTable
        columns={['Bottleneck', 'Symptom', 'Fix']}
        rows={[
          [<>1. Provider rate limits <Badge color="red">usually first</Badge></>, 'Bursts of 429s, rising latency', 'Request limit increases, spread across providers/regions, queue + concurrency caps, prompt caching (cached tokens are cheaper and, with some providers, count less toward limits)'],
          ['2. Worker concurrency', 'Queue depth keeps growing', 'Autoscale workers on queue depth (e.g. KEDA on Kubernetes, ECS target tracking); async workers run many runs each'],
          ['3. Database connections', '“too many connections” errors', 'Connection pooling (PgBouncer / RDS Proxy), smaller pools per process'],
          ['4. Cost', 'The bill grows faster than users', 'Quotas, caching, model routing — see the optimisation chapter'],
          ['5. API servers', 'Rarely! They are stateless', 'Add replicas behind the load balancer'],
        ]}
      />
      <Callout type="tip" title="Backpressure beats falling over">
        When you’re overloaded, it is better to say “you’re #14 in the queue, ~2 minutes” (or return 429 with <code>Retry-After</code>) than
        to accept everything and time out everyone. Cap queue length per tenant and tell users honestly.
      </Callout>

      <h3>Capacity math on a napkin</h3>
      <p>
        <Term tip="Little's law: the average number of items in a system = arrival rate × average time each item spends in it (L = λ × W). It holds for any stable queueing system.">Little’s law</Term>{' '}
        tells you how many runs are in flight at once: <strong>concurrent runs = arrival rate × average run time</strong>. From there you can
        size workers and — more importantly — check your provider limits <em>before</em> launch day.
      </p>
      <StatRow
        stats={[
          { value: '3,000/h', label: 'runs arriving', hint: '≈ 0.83 per second (illustrative)' },
          { value: '× 4 min', label: 'average run', hint: '240 s, ~6 LLM calls per minute each' },
          { value: '= 200', label: 'runs in flight', hint: '→ 20 workers at max_jobs = 10' },
          { value: '~4.8M', label: 'uncached input tokens/min', hint: '1,200 calls/min × 20k tokens, 80% cache hits' },
        ]}
      />
      <p>
        Without caching, that same traffic would need ~24M input tokens per minute of rate limit — five times more. That’s why prompt caching
        is a <em>capacity</em> feature, not only a cost feature. Compare the last number with your tier’s limits and ask for increases weeks
        before you need them.
      </p>

      <h3>SLOs for agents</h3>
      <p>
        Uptime alone says nothing about whether the agent is <em>useful</em>. Pick a handful of{' '}
        <Term tip="SLO (service level objective): a target for a measurable indicator (SLI), e.g. '99.5% of runs finish without a system error over 28 days'. The gap to 100% is the error budget you may spend on risky changes.">SLOs</Term>{' '}
        that describe the user’s experience, alert when you’re burning through the error budget, and freeze risky rollouts when it’s spent:
      </p>
      <CompareTable
        columns={['Indicator (SLI)', 'Example target (illustrative)', 'Why it matters']}
        rows={[
          ['API availability', '99.9% of requests non-5xx over 28 days', 'Classic, still necessary'],
          ['Time to first token / first progress event', 'p95 < 2 s', 'Perceived speed — users forgive slow runs that visibly make progress'],
          ['Run success rate', '≥ 97% of runs reach a terminal state without a system error', 'Catches crashes, timeouts, provider outages'],
          ['Task quality', 'Online judge score ≥ last release’s baseline', 'Catches “works but worse” regressions (see the evaluation chapter)'],
          ['Cost per successful run', 'p95 ≤ $1.50', 'Catches runaway loops and silent cache misses'],
        ]}
      />

      <Section id="graceful-degradation" emoji="🪂">
        Graceful degradation: plan the bad days in advance
      </Section>
      <p>
        Every dependency will fail at some point. The difference between an incident and a shrug is whether you decided <em>beforehand</em> what
        the product does in a degraded mode — and whether each dependency <strong>fails open</strong> (carry on without it) or{' '}
        <strong>fails closed</strong> (stop the risky thing).
      </p>
      <CompareTable
        columns={['What broke', 'Degraded mode', 'What the user sees']}
        rows={[
          ['Primary model provider', 'Same model via another provider → then a smaller model; nightly batch work paused', '“Responses may be a little slower right now.”'],
          ['Rate limits / overload', 'Admission control: free tier queued first, paid tiers prioritised, queue capped per tenant', '“You’re #14 in line (~2 min).”'],
          ['Vector DB / retrieval', 'Fail closed for answers that must be grounded; fail open (with a warning) for chit-chat', '“I couldn’t search the docs, so I won’t guess.”'],
          ['One tool (e.g. the CRM)', 'Circuit breaker open; the agent is told and offers a follow-up', '“I can’t reach the CRM — I’ll notify you when it’s back.”'],
          ['Guardrail / moderation service', 'Fail closed: risky tools disabled, read-only mode', 'Actions greyed out; reading still works'],
          ['Run budget exhausted', 'Stop gracefully with partial results', '“Here’s what I found so far.”'],
          ['Streaming connection', 'Fall back to polling GET /runs/:id', 'Progress updates every few seconds instead of live'],
        ]}
      />
      <Callout type="warn" title="Safety fails closed. Always.">
        If the thing that checks prompts, approves refunds or scans outputs is down, the agent loses those powers until it’s back. “The
        guardrail timed out, so we let it through” is how incidents become headlines.
      </Callout>
      <p>
        Wire every degraded mode to a <strong>feature flag</strong> (per tool, per model route, per tenant tier) so on-call can flip it in
        seconds, and rehearse it: a quarterly “game day” where you turn off the primary provider in staging finds the bugs before a real
        outage does.
      </p>

      <Section id="data-retention" emoji="🗑️">
        Data retention, privacy and deletion
      </Section>
      <p>
        Agents are data hoarders. A single run can leave copies of a customer’s PII in the transcript, in tool results, in trace spans, in
        embeddings, in long-term memory, in a cache and in last night’s backup. Each of those needs an owner, a retention period and a
        deletion path — decide them before launch, because retrofitting deletion is miserable.
      </p>
      <CompareTable
        columns={['Data', 'Retention (illustrative)', 'How it expires', 'Gotcha']}
        rows={[
          ['Run transcripts & tool results', '30–90 days, or per contract', 'Monthly partitions you DROP, or a nightly delete job', 'Tool results contain whatever the CRM returned — PII included'],
          ['Traces & logs', '14–30 days', 'Backend retention setting; redact before export', 'Full prompts in spans are the #1 accidental PII store'],
          ['Uploaded files & artifacts', 'Per tenant policy', 'Object-storage lifecycle rules on the tenant prefix', 'Long-lived signed URLs outlive deletion — keep them short'],
          ['Embeddings & long-term memory', 'Until the source is deleted', 'Delete by source_id / user_id metadata', 'Vectors of deleted docs keep answering questions'],
          ['Caches (Redis, semantic cache)', 'Minutes to hours', 'TTLs', 'A cache key without tenant_id can serve one tenant’s answer to another'],
          ['Backups', '7–35 days', 'Rolling retention', 'Deleted data lives on in backups — document that window'],
          ['Model provider side', 'Per provider & contract', 'Zero-data-retention terms, region pinning', 'Not every feature is ZDR-eligible — check each one you enable'],
        ]}
      />
      <Callout type="tip" title="Deletion is a workflow, not a query">
        <p>
          “Delete this user” should start a durable workflow that fans out to Postgres, the vector DB, the memory store, object storage, caches
          and the trace backend — retrying each until done and writing a deletion receipt. For backups, consider{' '}
          <Term tip="Crypto-shredding: encrypt each tenant's (or user's) data with its own key; deleting the key makes every copy — including backups — unreadable.">crypto-shredding</Term>:
          encrypt each tenant’s data with its own key and delete the key. See <PostLink to="ingestion-pipelines" /> for deleting from an index and{' '}
          <PostLink to="agent-memory" /> for forgetting memories.
        </p>
      </Callout>

      <Section id="compose" emoji="🐳">
        The whole city in one file
      </Section>
      <p>
        Here’s the component list as a Docker Compose file — enough to run the full architecture on one machine. In the next chapters we’ll
        deploy exactly this, first to a VPS and then to AWS.
      </p>
      <CodeBlock title="docker-compose.yml" lang="yaml" code={COMPOSE_YAML} />
      <Reveal title="Go deeper: when to move off a single box">
        <p>
          A single 8-core VPS running this compose file can comfortably serve thousands of agent runs a day, because the heavy lifting
          happens at the LLM provider. Move to managed services (RDS/Cloud SQL, ElastiCache, a container platform like ECS, Cloud Run or
          Kubernetes) when you need: high availability across zones, independent scaling of workers, zero-downtime deploys with many
          replicas, or compliance requirements. The architecture stays the same — only the boxes move.
        </p>
      </Reveal>

      <Section id="self-check" emoji="🚦">
        Quick self-check: how ready are you?
      </Section>
      <p>
        Before you call your agent “production”, tick through this list. Be honest — it’s just you and the checkboxes. The full, explained
        checklist follows right after.
      </p>
      <ReadinessChecklist />

      <Quiz
        question="Which of these should be enforced by your system code rather than the agent's prompt?"
        options={[
          { text: '“Only search documents belonging to the current tenant”', correct: true, why: 'Tenant isolation must be enforced by the tool code / database (filters, RLS). A prompt can be ignored or injected.' },
          { text: '“Be friendly and concise”', why: 'Tone is a fine thing to put in a prompt — it is not a security boundary.' },
          { text: '“Prefer bullet points for lists”', why: 'Formatting preferences belong in the prompt.' },
        ]}
      />

      <Quiz
        question="Your agent is connected to 6 MCP servers with ~180 tools. Requests are slow, expensive, and it often picks the wrong tool. What's the best first fix?"
        options={[
          { text: 'Switch to a model with a bigger context window', why: 'The tools would still all be loaded, still cost tokens on every call, and still confuse tool selection.' },
          {
            text: 'Defer-load the tools behind tool search, keep 3–5 hot tools loaded, and allowlist tools per tenant',
            correct: true,
            why: 'Lazy loading keeps context small and selection accurate, the allowlist removes tools a tenant should never see, and appended (not swapped) definitions keep the cache warm.',
          },
          { text: 'Pick a random 30 tools per request', why: 'Then the right tool is often missing. Selection must be driven by the task — that is what search is for.' },
        ]}
      />

      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <p>
        Everything in this chapter, condensed into rules you can review a design against. <strong>Must</strong> items are the ones whose
        absence eventually becomes an incident.
      </p>
      <BestPractices
        groups={[
          {
            label: 'Execution & reliability',
            icon: '🧱',
            items: [
              { level: 'must', title: 'Run anything that can exceed ~30 s as a background job', detail: <>Return <code>202</code> + <code>run_id</code>, run the loop in a worker, stream or poll for progress. Proxies you don’t control will cut long requests.</> },
              { level: 'must', title: 'Make every side effect idempotent', detail: <>Idempotency keys with a <code>UNIQUE</code> constraint for API calls, downstream idempotency keys for payments and email. Queues deliver at least once — plan for twice.</> },
              { level: 'must', title: 'Put a limit at every level', detail: 'Per-call timeouts < per-tool timeouts < per-step limits < max_steps < per-run $ and wall-clock budget < a global kill switch. The innermost should fire first.' },
              { level: 'do', title: 'Use durable execution for long or approval-gated runs', detail: 'Temporal, Inngest, Restate, DBOS or a checkpointer: completed steps are never re-paid or re-executed after a crash, and waiting for a human costs nothing.' },
              { level: 'do', title: 'Drain on deploy, cancel cooperatively', detail: 'Handle SIGTERM by checkpointing and requeueing; check a cancel flag between steps; set grace periods longer than one step.' },
              { level: 'avoid', title: 'Retries stacked at every layer', detail: 'SDK × gateway × queue × your code multiplies attempts during an outage. Retry in one or two places, with backoff + jitter and a cap.' },
            ],
          },
          {
            label: 'Models & the LLM gateway',
            icon: '🔀',
            items: [
              { level: 'must', title: 'Route every model call through one gateway; keep provider keys out of workers', detail: 'Workers get scoped virtual keys with budgets and limits; provider keys live in a secrets manager behind the gateway (or are replaced by IAM / workload identity).' },
              { level: 'do', title: 'First fallback = same model, different provider; eval every fallback path', detail: 'A different model is a different behaviour and a cold cache. Run your golden set against each route before an outage forces you to.' },
              { level: 'do', title: 'Read the 429 before retrying it', detail: <>Rate limit → honour <code>retry-after</code>; ramp limit → grow traffic gradually; spend cap → don’t retry at all, page a human.</> },
              { level: 'do', title: 'Keep caches warm with sticky routing', detail: <>Hash <code>session_id</code> to a deployment. On Anthropic, cache reads don’t count toward input-token rate limits, so hit rate is capacity. See <PostLink to="optimization" />.</> },
            ],
          },
          {
            label: 'Tools & MCP',
            icon: '🔌',
            items: [
              { level: 'must', title: 'Lazy-load tools once you pass ~10 tools or ~10k tokens of schemas', detail: <>Tool search + <code>defer_loading: true</code> (or your own retrieval over tool descriptions), with 3–5 hot tools always loaded. See <PostLink to="tools-and-mcp" />.</> },
              { level: 'must', title: 'Enforce per-tenant tool allowlists and scoped credentials in code', detail: 'The model may only see and call tools the tenant is entitled to, using that tenant’s short-lived token — never a global admin credential.' },
              { level: 'do', title: 'Cap, slim and paginate tool results', detail: 'Return only needed fields, a page at a time with a cursor; park big outputs in object storage behind a handle.' },
              { level: 'do', title: 'Run MCP servers as stateless remote services behind a gateway', detail: 'Scale each server independently behind a load balancer; the gateway handles auth, allowlists, rate limits and audit logs.' },
              { level: 'avoid', title: 'Unpinned third-party MCP servers and mid-conversation tool swaps', detail: <>Descriptions are prompt input (tool poisoning risk), and swapping tools invalidates the cache. Pin versions and review diffs — see <PostLink to="security-and-guardrails" />.</> },
            ],
          },
          {
            label: 'Tenants, money & data',
            icon: '🏢',
            items: [
              { level: 'must', title: 'tenant_id on every row, vector, file key, cache key and trace — with RLS as a backstop', detail: 'Isolation is enforced by the system, never by the prompt.' },
              { level: 'must', title: 'Check quotas before the LLM call; keep a global kill switch', detail: 'App-level budgets give friendly messages; gateway budgets and provider spend limits are the hard stop.' },
              { level: 'do', title: 'Give every data store a retention period and a deletion path', detail: <>Transcripts, traces, files, embeddings, memories, caches, backups. Deletion is a durable workflow with a receipt. See <PostLink to="agent-memory" />.</> },
              { level: 'avoid', title: 'Full prompts and tool outputs in traces without redaction', detail: <>Traces become an unmanaged PII store with long retention. Redact or hash before export — see <PostLink to="observability" />.</> },
            ],
          },
          {
            label: 'Change & operations',
            icon: '🎛️',
            items: [
              { level: 'must', title: 'Ship prompt + model + tools as one versioned release, behind a flag, gated by evals', detail: <>Record the release ID on every run; canary, ramp, and roll back by flipping the flag. See <PostLink to="evaluation" />.</> },
              { level: 'do', title: 'Pin exact model IDs and calendar the deprecations', detail: 'Migrate on your schedule: evals first, then canary — never because production started returning errors.' },
              { level: 'do', title: 'Define SLOs that include quality and cost', detail: 'Availability, time to first token, run success rate, online quality score, cost per successful run — with burn-rate alerts.' },
              { level: 'do', title: 'Write the degradation plan before the outage', detail: 'For each dependency: fail open or closed, the flag that switches it, and the message users see. Safety always fails closed. Rehearse it on a game day.' },
              { level: 'do', title: 'Do the capacity math before launch', detail: 'Concurrent runs = arrival rate × run time; multiply out to RPM and uncached tokens per minute and compare with your rate limits.' },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'Production agents use ordinary web architecture — API, queue, workers, Postgres, Redis, object storage — shaped around long, expensive, failure-prone work.',
          'Anything that may run longer than ~30 s becomes a background job: 202 + run_id, then stream (SSE) or poll for progress.',
          'SSE is the default for streaming tokens and progress; WebSockets only when the client must talk back continuously. Watch out for proxy buffering.',
          'Queues deliver at least once: make handlers and side-effecting tools idempotent, and retry only retryable errors with backoff + jitter.',
          'Durable execution (Temporal, Inngest, Restate, DBOS, LangGraph checkpointers) gives agents save points: survive crashes, never pay twice, pause for humans cheaply.',
          'Route all model calls through an LLM gateway for keys, retries, fallbacks, circuit breaking and budgets — and eval your fallback models.',
          'Isolate tenants in code and data (RLS, namespaces, scoped credentials), enforce quotas before LLM calls, and version prompts like code behind feature flags.',
          'Lazy-load tools (tool search + defer_loading, a few hot tools always loaded), allowlist them per tenant, cap their outputs, and run MCP servers as stateless services behind a gateway.',
          'Long runs need a lifecycle: cancel and drain cooperatively, notify via signed webhooks, and send non-urgent work to batch APIs at half price.',
          'Ship prompt + model + tools as one release; define SLOs for quality and cost too; plan degraded modes (safety fails closed) and data retention before launch.',
        ]}
      />

      <p>
        Next up: <PostLink to="deploy-docker-hostinger" /> — we take this exact compose file and put it on a real server with HTTPS.
      </p>

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://docs.temporal.io/workflows">Temporal docs — Workflows</a> and{' '}
          <a href="https://docs.temporal.io/develop/python">Temporal Python SDK guide</a>
        </li>
        <li>
          <a href="https://www.inngest.com/docs/features/inngest-functions/steps-workflows">Inngest — Steps & durable workflows</a>
        </li>
        <li>
          <a href="https://docs.restate.dev/">Restate documentation</a> · <a href="https://docs.dbos.dev/">DBOS documentation</a>
        </li>
        <li>
          <a href="https://langchain-ai.github.io/langgraph/concepts/persistence/">LangGraph — Persistence & checkpointers</a> and{' '}
          <a href="https://langchain-ai.github.io/langgraph/concepts/human_in_the_loop/">Human-in-the-loop</a>
        </li>
        <li>
          <a href="https://docs.litellm.ai/docs/routing">LiteLLM — Router, retries & fallbacks</a> ·{' '}
          <a href="https://portkey.ai/docs">Portkey docs</a> · <a href="https://openrouter.ai/docs">OpenRouter docs</a>
        </li>
        <li>
          <a href="https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events">MDN — Using server-sent events</a>
        </li>
        <li>
          <a href="https://fastapi.tiangolo.com/advanced/custom-response/#streamingresponse">FastAPI — StreamingResponse</a> ·{' '}
          <a href="https://arq-docs.helpmanual.io/">Arq docs</a> · <a href="https://docs.celeryq.dev/">Celery docs</a> ·{' '}
          <a href="https://docs.bullmq.io/">BullMQ docs</a>
        </li>
        <li>
          <a href="https://stripe.com/blog/idempotency">Stripe — Designing robust and predictable APIs with idempotency</a>
        </li>
        <li>
          <a href="https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/">AWS Builders’ Library — Timeouts, retries and backoff with jitter</a>
        </li>
        <li>
          <a href="https://martinfowler.com/bliki/CircuitBreaker.html">Martin Fowler — Circuit Breaker</a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/building-effective-agents">Anthropic — Building effective agents</a>
        </li>
        <li>
          <a href="https://www.postgresql.org/docs/current/ddl-rowsecurity.html">PostgreSQL — Row Security Policies</a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool">Claude docs — Tool search tool</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/agents-and-tools/mcp-connector">MCP connector</a> ·{' '}
          <a href="https://www.anthropic.com/engineering/advanced-tool-use">Anthropic — Advanced tool use</a>
        </li>
        <li>
          <a href="https://blog.modelcontextprotocol.io/posts/2026-07-28/">MCP blog — the 2026-07-28 specification (stateless transport)</a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/api/rate-limits">Claude docs — Rate limits (cache-aware ITPM, ramp limits)</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/batch-processing">Message Batches</a>
        </li>
        <li>
          <a href="https://docs.litellm.ai/docs/proxy/virtual_keys">LiteLLM — Virtual keys</a> ·{' '}
          <a href="https://redis.io/docs/latest/develop/data-types/streams/">Redis Streams</a> ·{' '}
          <a href="https://www.standardwebhooks.com/">Standard Webhooks</a>
        </li>
        <li>
          <a href="https://sre.google/sre-book/service-level-objectives/">Google SRE book — Service Level Objectives</a>
        </li>
      </ul>
    </>
  )
}
