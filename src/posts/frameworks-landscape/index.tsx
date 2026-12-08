import {
  Badge,
  Callout,
  CardGrid,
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
import { CityMap } from './CityMap'
import { DistrictCards } from './frameworks'
import { FrameworkGivesScene, ManagedPlatformScene } from './Scenes'
import { PopularityCharts } from './Charts'
import { FrameworkPicker } from './Picker'

const Y = <Badge color="green">✓</Badge>
const P = <Badge color="yellow">~</Badge>

export default function Post() {
  return (
    <>
      <Lead>
        There are now dozens of “agent frameworks”, and every one of them claims to be the easy way to build agents. In this chapter we’ll
        figure out what a framework actually buys you (and what it costs), then take a guided tour of the late-2026 landscape — so that when
        someone says “just use LangGraph” or “CrewAI is better”, you know exactly what they mean and whether it fits <em>your</em> problem.
      </Lead>

      <p>
        In <PostLink to="build-from-scratch" /> you wrote a working agent in about 150 lines with no framework at all. That was on purpose:
        once you’ve built the loop yourself, frameworks stop being magic. They become what they really are — somebody else’s well-tested
        version of the code you already understand, plus a lot of extras.
      </p>

      <StatRow
        stats={[
          { value: '15+', label: 'serious frameworks', hint: 'and counting' },
          { value: '4', label: 'big philosophies', hint: 'graph · roles · minimal · TS' },
          { value: '4', label: 'managed platforms', hint: 'AWS · Google · Microsoft · Anthropic' },
          { value: '1', label: 'loop underneath them all', hint: 'think → act → observe' },
        ]}
      />

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="do-you-need-one" emoji="🤔">
        Do you even need a framework?
      </Section>
      <p>
        Let’s start with the honest answer: <strong>often, no — at least not on day one.</strong> Anthropic’s widely-cited guide{' '}
        <a href="https://www.anthropic.com/engineering/building-effective-agents" target="_blank" rel="noreferrer">
          Building effective agents
        </a>{' '}
        recommends starting with the model’s API directly, because many patterns take only a few lines of code, and frameworks “often create
        extra layers of abstraction that can obscure the underlying prompts and responses”.
      </p>
      <p>
        But “a few lines” grows. The moment your agent needs to remember conversations, survive a server restart, wait two days for a human to
        click “approve”, or show you <em>why</em> it did something dumb at 3 a.m., you are writing framework code whether you like it or not.
        The real question is: <strong>do you want to write that code, or borrow it?</strong>
      </p>

      <Callout type="eli5" title="Explain like I’m 5">
        <p>
          Building an agent is like building a treehouse. You <em>can</em> buy planks and nails and do everything yourself (the raw SDK). Or you
          can buy a treehouse kit (a framework): the pieces are pre-cut, the instructions are written, and the ladder is included. The kit is
          faster — but if you want a round window and the kit only has square ones, you’ll be fighting the kit.
        </p>
      </Callout>

      <h3>What a framework gives you</h3>
      <p>
        Strip away the marketing and almost every framework sells the same six things, wrapped around the same model call. Step through it:
      </p>
      <FrameworkGivesScene />

      <p>A few of these deserve a proper definition, because you’ll see them on every framework’s homepage:</p>
      <ul>
        <li>
          <Term tip="Saving the agent's full state (messages, variables, where it is in the flow) after every step, so it can be resumed later.">Checkpointing</Term>{' '}
          — a save-game for your agent after every step.
        </li>
        <li>
          <Term tip="Execution that survives crashes and restarts: progress is persisted, so a run resumes exactly where it stopped instead of starting over.">Durable execution</Term>{' '}
          — checkpointing taken seriously: the run survives crashes, deploys and week-long pauses.
        </li>
        <li>
          <Term tip="A recorded tree of everything that happened during one agent run; each LLM call or tool call is a 'span' with inputs, outputs, timing and tokens.">Tracing</Term>{' '}
          — a flight recorder that logs every model call and tool call as a timed “span”.
        </li>
        <li>
          <Term tip="Transferring control of the conversation from one agent to another, more specialised agent.">Handoff</Term> — one agent passing
          the conversation to another.
        </li>
      </ul>

      <h3>What a framework costs you</h3>
      <p>Nothing is free. Here is the bill that comes with the kit:</p>
      <CardGrid cols={2}>
        <InfoCard icon="🧅" title="Abstraction tax" color="orange">
          Your prompt is now assembled by someone else’s code. When quality drops, you first have to find out <em>what was actually sent</em> to
          the model.
        </InfoCard>
        <InfoCard icon="🔒" title="Lock-in" color="red">
          Your tools, state and flow are written in the framework’s vocabulary. Switching later means a rewrite — and some frameworks quietly
          favour one model vendor.
        </InfoCard>
        <InfoCard icon="🐛" title="Debugging through layers" color="pink">
          A stack trace that goes through ten framework files is harder to read than your own 150-line loop. Good tracing helps; it doesn’t
          eliminate the problem.
        </InfoCard>
        <InfoCard icon="🌪️" title="Churn" color="yellow">
          This field moves monthly. In 2026 alone: Pydantic AI v2, Google ADK 2.0, Mastra 1.0, Vercel AI SDK v7, AutoGen archived. Tutorials
          rot fast.
        </InfoCard>
      </CardGrid>

      <CompareTable
        columns={['', 'Raw provider SDK', 'Agent framework']}
        highlightCol={2}
        rows={[
          ['Lines for a toy agent', '~60–150', '~15–40'],
          ['Lines for a production agent', 'thousands (you write memory, retries, tracing…)', 'hundreds (you configure them)'],
          ['What the model sees', 'exactly what you wrote', 'what the framework assembled'],
          ['Switching models', 'rewrite the API layer', 'usually change one string'],
          ['Debugging', 'your code only', 'your code + the framework'],
          ['Best when…', 'small, latency-critical, or learning', 'stateful, long-running, team-built'],
        ]}
        caption="The trade in one table. Neither column is “right” — it depends on the job."
      />

      <Callout type="analogy" title="Frameworks are like web frameworks in 2010">
        <p>
          Remember when everyone argued Django vs Rails vs “just use Flask”? Agent frameworks are in that phase now. The winners will be the ones
          that make the boring production stuff (state, retries, observability) easy while staying out of the way of the interesting stuff (your
          prompts and tools).
        </p>
      </Callout>

      <Callout type="pro" title="A rule of thumb that has served me well">
        <p>
          Build the first version with the raw SDK or the thinnest framework you can tolerate. Adopt a heavier framework the day you find yourself
          re-implementing one of its features (checkpointing, human approval, multi-agent routing) — not before.
        </p>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="city-map" emoji="🗺️">
        The map: four philosophies
      </Section>
      <p>
        Here’s the trick that makes the landscape click: frameworks mostly differ on one question — <strong>who controls the flow?</strong> At
        one end, <em>you</em> draw every step as a graph. At the other end, the <em>model</em> decides everything and the framework just runs
        tools. Everything else is in between, plus a separate question of language (Python vs TypeScript) and where it runs (your server vs a
        managed cloud).
      </p>
      <Figure wide bare>
        <CityMap />
      </Figure>

      <Callout type="info" title="One loop to rule them all">
        <p>
          Under every building in this city is the same ReAct loop from <PostLink to="agent-patterns" />: model → tool calls → results →
          model… The districts differ in how much <em>scaffolding</em> they put around that loop, not in the loop itself.
        </p>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="tour" emoji="🏙️">
        The district tour (late 2026)
      </Section>
      <p>
        Each card below gives you the elevator pitch, the mental model to hold in your head, honest strengths and weaknesses, and who it’s best
        for. Versions and statuses were checked against each project’s docs, PyPI/npm and GitHub in December 2026.
      </p>

      <h3>🕸️ Graph-based</h3>
      <p>
        Graph frameworks treat your agent as a <Term tip="A system that is always in exactly one of a set of states, and moves between them along defined transitions.">state machine</Term>.
        You define a <strong>state</strong> object (say, the message list plus a few fields), <strong>nodes</strong> that read and update it,
        and <strong>edges</strong> that say what runs next — including <em>conditional</em> edges that ask the model. Because the framework always
        knows exactly where you are in the graph, it can save that position and resume it later. That’s why this district owns durability and
        human-in-the-loop.
      </p>
      <DistrictCards id="graph" />

      <h3>👥 Role-based teams</h3>
      <p>
        Here you think like a manager, not a programmer: “I need a <em>researcher</em> who finds sources, and a <em>writer</em> who turns them
        into a report.” The framework turns each role into an agent with its own prompt and tools, and runs the tasks in order (or lets a
        manager agent delegate). It’s wonderfully intuitive — but remember from <PostLink to="multi-agent-systems" /> that more agents means more
        tokens and more ways to fail.
      </p>
      <DistrictCards id="roles" />

      <h3>🧩 SDK-minimal</h3>
      <p>
        The newest and busiest district. Every major model lab now ships its own small agent SDK: OpenAI, Anthropic, Google and AWS. The
        philosophy is the opposite of graphs: give the model good tools and good instructions and <strong>let it drive</strong>. As models got
        better at planning in 2025–26, this “model-driven” style went from risky to default for many teams.
      </p>
      <DistrictCards id="sdk" />

      <Callout type="tip" title="Vendor SDKs are not (fully) vendor-locked">
        <p>
          OpenAI’s Agents SDK can call other models through LiteLLM; Google ADK supports non-Gemini models; Strands is model-agnostic. But each one
          shines brightest on its home vendor’s models and hosted tools (e.g. OpenAI’s hosted web search only works with OpenAI’s Responses
          models; ADK’s <code>google_search</code> only with Gemini). Claude Agent SDK is Claude-only by design.
        </p>
      </Callout>

      <h3>🟦 TS-first</h3>
      <p>
        If your product is a Next.js app, you probably don’t want a Python service just for the agent. These frameworks are written for
        TypeScript from the ground up, with <Term tip="A TypeScript library for declaring data schemas and validating data at runtime; frameworks use it to describe tool inputs.">zod</Term>{' '}
        schemas for tools and first-class streaming to the browser. (Several Python frameworks also have TS versions: LangGraph.js,{' '}
        <code>@openai/agents</code>, the Claude Agent SDK, and Google ADK for TypeScript.)
      </p>
      <DistrictCards id="ts" />

      <h3>🧪 The optimiser lab</h3>
      <p>
        DSPy doesn’t really compete with the others — it answers a different question: “what should the prompts <em>be</em>?” You give it a
        small labelled dataset and a metric, and its optimisers rewrite the instructions and pick few-shot examples to maximise the metric. It
        pairs nicely with the evals you’ll build in <PostLink to="evaluation" />.
      </p>
      <DistrictCards id="other" />

      <Reveal title="Honourable mentions (and recently retired)">
        <ul>
          <li>
            <strong>AutoGen</strong> (Microsoft Research) pioneered multi-agent “conversations”. Its repo is now <em>archived</em>; Microsoft points
            users to Agent Framework. <strong>Semantic Kernel</strong> still exists, but new feature work goes to Agent Framework too.
          </li>
          <li>
            <strong>Cloudflare Agents SDK</strong> (TS, still 0.x): stateful agents on Durable Objects at the edge — great for real-time apps.
          </li>
          <li>
            <strong>LangChain “classic”</strong>: the old chains/AgentExecutor APIs moved to <code>langchain-classic</code> with 1.0; new code should use{' '}
            <code>create_agent</code> or LangGraph.
          </li>
          <li>
            <strong>Harnesses</strong> are the 2026 trend: Strands Harness, Microsoft’s Agent Harness, OpenAI’s Codex-powered Agents SDK 1.0 alpha,
            Vercel’s HarnessAgent. All are “a pre-built general agent you configure” rather than “a toolkit you assemble” — the Claude Agent SDK
            idea spreading.
          </li>
        </ul>
      </Reveal>

      <Quiz
        question="Your agent must pause for a manager’s approval (which may take two days) and then continue exactly where it left off, even if the server restarted meanwhile. Which framework feature matters most?"
        options={[
          { text: 'Role-based agents with backstories', why: 'Roles help you organise prompts, not survive restarts.' },
          { text: 'Checkpointing / durable execution with interrupts', correct: true, why: 'Exactly. The state must be saved outside the process so a later “resume” can pick it up — LangGraph checkpointers, MAF workflows, Temporal/DBOS integrations, etc.' },
          { text: 'Hosted web search', why: 'Useful, but unrelated to pausing and resuming.' },
          { text: 'A TypeScript-first API', why: 'Language is orthogonal to durability.' },
        ]}
      />

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="managed" emoji="☁️">
        Managed platforms: someone else runs the loop
      </Section>
      <p>
        Frameworks are libraries you run on <em>your</em> servers. Managed platforms are the other half of the landscape: clouds that{' '}
        <strong>host</strong> your agent and bolt on the production plumbing — isolated sessions, memory, identity and credentials for tools, a
        tool gateway, browser and code sandboxes, and dashboards. Most are framework-agnostic: you bring LangGraph, Strands, ADK or plain code.
      </p>
      <Figure caption="The typical shape of a managed agent platform: your agent code runs in an isolated runtime; the platform supplies the services around it.">
        <ManagedPlatformScene />
      </Figure>

      <CardGrid cols={2}>
        <InfoCard icon="🟧" title="AWS Bedrock AgentCore" color="orange">
          GA since Oct 2025. Runtime (per-session microVMs, long runs), Memory, Gateway (turns APIs/Lambdas into MCP tools), Identity, Browser, Code
          Interpreter, Observability — plus Policy and Evaluations (GA March 2026). Any framework, any model. We deploy to it in{' '}
          <PostLink to="deploy-aws" />.
        </InfoCard>
        <InfoCard icon="🔷" title="Google Agent Runtime" color="blue">
          Formerly <em>Vertex AI Agent Engine</em>; since April 2026 part of the <strong>Gemini Enterprise Agent Platform</strong>. Managed runtime,
          sessions, memory bank and evaluation; smoothest with ADK but runs LangGraph and others.
        </InfoCard>
        <InfoCard icon="🟦" title="Microsoft Foundry Agent Service" color="accent">
          Azure’s agent hosting (GA March 2026), with “hosted agents” for your own Agent Framework / LangGraph code, Entra identity and
          enterprise governance.
        </InfoCard>
        <InfoCard icon="🟠" title="Claude Managed Agents" color="pink">
          Anthropic’s hosted harness (public beta since April 2026): Claude runs in managed sandboxes with sessions, memory, permissions and
          tracing — the Claude Agent SDK, without running the infrastructure yourself.
        </InfoCard>
      </CardGrid>

      <Callout type="warn" title="OpenAI’s platform story changed in 2026">
        <p>
          OpenAI launched <strong>AgentKit</strong> in Oct 2025 (visual Agent Builder, ChatKit, Connector Registry, Evals). In mid-2026 it announced
          it was winding down Agent Builder and Evals and pointed developers to the <strong>Agents SDK</strong>. The old{' '}
          <strong>Assistants API was shut down on 26 Aug 2026</strong> — its replacement is the <strong>Responses API</strong> (+ Conversations
          API), which has hosted tools like web search, file search, code interpreter and remote MCP built in. If a tutorial says “create an
          Assistant and a Thread”, it is out of date.
        </p>
      </Callout>

      <Callout type="info" title="Protocols make the choice less permanent">
        <p>
          Three open protocols reduce lock-in across all of this: <strong>MCP</strong> (tools, now governed by the Linux Foundation’s Agentic AI
          Foundation), <strong>A2A</strong> (agent-to-agent) and <strong>AG-UI</strong> (agent-to-frontend events). Write your tools as an MCP server
          and they work in every framework above. More in <PostLink to="tools-and-mcp" />.
        </p>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="compare" emoji="📊">
        Side by side
      </Section>
      <p>
        Here’s the whole landscape in one table. Read across a row to compare; “learning curve” is my honest estimate of how long it takes a
        competent Python/TS developer to feel productive.
      </p>
      <Figure wide bare>
        <CompareTable
          columns={['Framework', 'Abstraction', 'Multi-agent', 'Durability / state', 'Observability', 'Language', 'Learning curve', 'Maturity']}
          rows={[
            ['LangGraph', 'Low-level graph', <>{Y} subgraphs, supervisor</>, <>{Y} checkpointers, interrupts</>, 'LangSmith, OTel', 'Py · TS', '🟥 steep', '1.x, very mature'],
            ['MS Agent Framework', 'Mid (agents + workflows)', <>{Y} orchestration patterns</>, <>{Y} workflow checkpoints</>, 'OTel built in', 'Py · .NET', '🟧 medium', '1.x (Apr 2026)'],
            ['LlamaIndex', 'Mid (event workflows)', <>{Y} AgentWorkflow</>, <>{P} workflow state/serialise</>, 'integrations', 'Py', '🟧 medium', 'mature, slowing'],
            ['CrewAI', 'High (roles)', <>{Y} the whole point</>, <>{P} Flows @persist</>, 'built-in + integrations', 'Py', '🟩 gentle', '1.x, fast-moving'],
            ['Agno', 'High', <>{Y} Teams</>, <>{Y} DB-backed sessions, AgentOS</>, 'AgentOS UI', 'Py', '🟩 gentle', '3.x'],
            ['OpenAI Agents SDK', 'Low–mid primitives', <>{Y} handoffs, agents-as-tools</>, <>{P} sessions (DIY durability)</>, <>{Y} tracing on by default</>, 'Py · TS', '🟩 gentle', '0.26 (1.0 alpha)'],
            ['Claude Agent SDK', 'High (full harness)', <>{Y} subagents</>, <>{P} sessions / resume</>, 'hooks, OTel', 'Py · TS', '🟩 gentle', '0.x, battle-tested core'],
            ['Google ADK', 'Mid', <>{Y} sub-agents, workflows, A2A</>, <>{Y} SessionService</>, 'dev UI, Cloud Trace', 'Py · TS · Go · Java', '🟧 medium', '2.x'],
            ['Strands', 'Low (model-driven)', <>{Y} agents-as-tools, swarm, graph</>, <>{P} session managers</>, 'OTel', 'Py · TS · Rust', '🟩 gentle', '1.x'],
            ['Pydantic AI', 'Low–mid, typed', <>{P} delegation, pydantic-graph</>, <>{Y} Temporal / DBOS / Prefect</>, <>{Y} Logfire (OTel)</>, 'Py', '🟩 gentle', '2.x'],
            ['smolagents', 'Low', <>{P} managed agents</>, '✗', 'OTel integrations', 'Py', '🟩 gentle', '1.x, slowing'],
            ['Mastra', 'Mid–high', <>{Y} agent networks</>, <>{Y} workflows suspend/resume</>, 'Studio, OTel', 'TS', '🟧 medium', '1.x'],
            ['Vercel AI SDK', 'Low', <>{P} DIY</>, <>{P} WorkflowAgent (v7)</>, 'OTel', 'TS', '🟩 gentle', '7.x, huge adoption'],
            ['DSPy', 'Declarative', <>{P} via modules</>, '✗ (not a runtime)', 'MLflow, OTel', 'Py', '🟥 new paradigm', '3.x'],
          ]}
          caption="✓ = strong built-in support · ~ = partial / via integration · ✗ = not really. Snapshot: December 2026."
        />
      </Figure>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="popularity" emoji="📈">
        Who’s popular?
      </Section>
      <p>
        Popularity matters for practical reasons: more users means more Stack Overflow answers, more integrations and more people who can
        maintain your code. But <strong>stars and downloads measure very different things</strong>, as these three charts show.
      </p>
      <PopularityCharts />
      <p>
        Notice the mismatch. CrewAI and AutoGen have lots of stars (people bookmarked them during the 2024 multi-agent hype) but relatively few
        downloads. The Claude Agent SDK and Strands have few stars but huge download numbers — partly real usage, partly because they get pulled in
        by other tools and CI pipelines. LangChain/LangGraph lead on both.
      </p>
      <Callout type="warn" title="Don’t pick a framework by its star count">
        <p>
          Stars measure attention, downloads measure installs (including robots). Neither measures “will this make <em>my</em> agent good”. The best
          signal is an afternoon spent building your actual use case in two candidates — which is exactly what the next chapter does.
        </p>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="choose" emoji="🧭">
        How to choose
      </Section>
      <p>Here’s the decision process I’d use, in order. Click each stage for detail:</p>
      <Pipeline
        stages={[
          { icon: '🧪', title: 'Can a raw SDK do it?', desc: '≤ 3 tools, no state', color: 'aqua', detail: 'If the agent is a single loop with a handful of tools and no need to resume, the raw SDK (or Vercel AI SDK in TS) is the simplest thing that works. Stop here.' },
          { icon: '🗣️', title: 'Language', desc: 'Py / TS / .NET', color: 'blue', detail: '.NET → Microsoft Agent Framework. TypeScript → Mastra, Vercel AI SDK, or the TS versions of OpenAI/Claude/ADK/LangGraph. Python → everything.' },
          { icon: '☁️', title: 'Vendor & cloud', desc: 'where do you live?', color: 'violet', detail: 'Committed to one model vendor or cloud? Its SDK gets the best hosted tools and deployment path: OpenAI Agents SDK, Claude Agent SDK, ADK (Google), Strands (AWS), MAF (Azure).' },
          { icon: '🧩', title: 'Shape of work', desc: 'control vs autonomy', color: 'orange', detail: 'Long-running + approvals + recovery → graph (LangGraph, MAF workflows). Team of roles → CrewAI. Computer/file work → Claude Agent SDK. Documents → LlamaIndex. Types & testability → Pydantic AI.' },
          { icon: '🏁', title: 'Bake-off', desc: '2 candidates, 1 afternoon', color: 'green', detail: 'Build the same small slice of your real task in your top two. Compare lines of code, trace quality, and how it felt to debug a failure.' },
        ]}
        caption="Click a stage to see what to ask."
      />

      <FrameworkPicker />

      <Callout type="tip" title="Hedge your bets cheaply">
        <ul>
          <li>Keep your tools as plain functions (or an MCP server) — every framework can wrap them.</li>
          <li>Keep prompts in files, not buried in framework config.</li>
          <li>Emit OpenTelemetry traces so you can swap observability vendors (see <PostLink to="observability" />).</li>
          <li>Own your eval set (see <PostLink to="evaluation" />): it’s what tells you whether a framework switch made things better.</li>
        </ul>
      </Callout>

      <Quiz
        question="A friend says: “CrewAI has more GitHub stars than the Claude Agent SDK, so it must be more widely used.” What’s the best reply?"
        options={[
          { text: 'Correct — stars are the standard measure of usage.', why: 'Stars measure attention at some point in time, not current usage.' },
          { text: 'Stars and downloads measure different things; in Dec 2026 the Claude Agent SDK had far more monthly downloads despite fewer stars.', correct: true, why: 'Right. And downloads are inflated by CI too — neither replaces testing on your own task.' },
          { text: 'Neither framework is used in production.', why: 'Both are used in production by many teams.' },
        ]}
      />

      <Quiz
        question="Which statement about Microsoft’s agent frameworks is accurate as of late 2026?"
        options={[
          { text: 'AutoGen is Microsoft’s recommended framework for new projects.', why: 'AutoGen’s repo is archived; Microsoft points to Agent Framework.' },
          { text: 'Microsoft Agent Framework (1.0 GA April 2026) is the successor to both AutoGen and Semantic Kernel.', correct: true, why: 'Yes — it merges AutoGen’s multi-agent ideas with Semantic Kernel’s enterprise foundations, for Python and .NET.' },
          { text: 'Microsoft has no agent framework; you must use LangGraph on Azure.', why: 'It has one, and Foundry Agent Service to host it.' },
        ]}
      />

      <KeyTakeaways
        items={[
          'Every framework wraps the same loop. What you “buy” is: the loop, tool plumbing, state/memory, tracing, durability and multi-agent primitives.',
          'What you “pay”: an abstraction layer between you and the prompt, lock-in, harder debugging, and fast churn.',
          'Four philosophies: graph-based (you control the flow), role-based teams, SDK-minimal (the model drives), and TS-first — plus managed platforms that host any of them.',
          'Late-2026 status: LangGraph/LangChain 1.x, MS Agent Framework 1.0 (AutoGen archived), Google ADK 2.x, Pydantic AI 2.x, Mastra 1.x, Vercel AI SDK 7; OpenAI Assistants API is gone — use Responses + Agents SDK.',
          'Choose by: is raw enough? → language → vendor/cloud → shape of work → a real bake-off. Keep tools, prompts, traces and evals portable.',
        ]}
      />

      <Section id="further-reading" emoji="📚">
        Further reading
      </Section>
      <ul>
        <li>
          <a href="https://www.anthropic.com/engineering/building-effective-agents" target="_blank" rel="noreferrer">Anthropic — Building effective agents</a>{' '}
          (when to use frameworks at all)
        </li>
        <li>
          <a href="https://docs.langchain.com/oss/python/langgraph/overview" target="_blank" rel="noreferrer">LangGraph docs</a> ·{' '}
          <a href="https://docs.langchain.com/oss/python/langchain/agents" target="_blank" rel="noreferrer">LangChain create_agent</a>
        </li>
        <li>
          <a href="https://openai.github.io/openai-agents-python/" target="_blank" rel="noreferrer">OpenAI Agents SDK</a> ·{' '}
          <a href="https://developers.openai.com/api/docs/assistants/migration" target="_blank" rel="noreferrer">Assistants → Responses migration</a>
        </li>
        <li>
          <a href="https://code.claude.com/docs/en/agent-sdk/overview" target="_blank" rel="noreferrer">Claude Agent SDK overview</a> ·{' '}
          <a href="https://claude.com/blog/claude-managed-agents" target="_blank" rel="noreferrer">Claude Managed Agents</a>
        </li>
        <li>
          <a href="https://adk.dev/" target="_blank" rel="noreferrer">Google ADK</a> ·{' '}
          <a href="https://cloud.google.com/blog/products/ai-machine-learning/introducing-gemini-enterprise-agent-platform" target="_blank" rel="noreferrer">Gemini Enterprise Agent Platform</a>
        </li>
        <li>
          <a href="https://devblogs.microsoft.com/agent-framework/microsoft-agent-framework-version-1-0/" target="_blank" rel="noreferrer">Microsoft Agent Framework 1.0</a>
        </li>
        <li>
          <a href="https://aws.amazon.com/bedrock/agentcore/" target="_blank" rel="noreferrer">Amazon Bedrock AgentCore</a> ·{' '}
          <a href="https://strandsagents.com/" target="_blank" rel="noreferrer">Strands Agents</a>
        </li>
        <li>
          <a href="https://docs.crewai.com/" target="_blank" rel="noreferrer">CrewAI</a> · <a href="https://pydantic.dev/docs/ai/" target="_blank" rel="noreferrer">Pydantic AI</a> ·{' '}
          <a href="https://docs.agno.com/" target="_blank" rel="noreferrer">Agno</a> · <a href="https://dspy.ai/" target="_blank" rel="noreferrer">DSPy</a> ·{' '}
          <a href="https://huggingface.co/docs/smolagents" target="_blank" rel="noreferrer">smolagents</a>
        </li>
        <li>
          <a href="https://mastra.ai/docs" target="_blank" rel="noreferrer">Mastra</a> · <a href="https://ai-sdk.dev/" target="_blank" rel="noreferrer">Vercel AI SDK</a> ·{' '}
          <a href="https://developers.cloudflare.com/agents/" target="_blank" rel="noreferrer">Cloudflare Agents</a>
        </li>
        <li>
          Comparisons: <a href="https://dev.to/aws/nine-agent-frameworks-compared-with-data-and-code-2imh" target="_blank" rel="noreferrer">Nine agent frameworks compared with data and code (AWS on DEV)</a> ·{' '}
          <a href="https://www.langchain.com/resources/ai-agent-frameworks" target="_blank" rel="noreferrer">LangChain’s 2026 framework guide (vendor-written)</a> ·{' '}
          <a href="https://dev.to/moksh/picking-an-ai-agent-framework-in-2026-a-python-and-typescript-field-guide-20o8" target="_blank" rel="noreferrer">A Python & TypeScript field guide (2026)</a>
        </li>
      </ul>

      <p>
        <strong>Next up:</strong> enough maps — let’s get our hands dirty. In <PostLink to="frameworks-hands-on" /> we build the <em>same</em>{' '}
        research agent in seven frameworks, side by side.
      </p>
    </>
  )
}
