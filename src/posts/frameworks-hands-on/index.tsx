import {
  Badge,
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
  Step,
  Steps,
  Term,
} from '@/kit'
import {
  ADK,
  ADK_CLI,
  CLAUDE,
  CLAUDE_BUILTIN,
  CREW,
  CREW_FLOW,
  LG_GRAPH,
  LG_INTERRUPT,
  LG_PREBUILT,
  MASTRA,
  OAI,
  OAI_HANDOFF,
  PYD,
  PYD_TEST,
  RAW,
  STUBS,
  TOOL_DIALECTS,
} from './code'
import { CrewScene, PydanticScene } from './Scenes'
import { ADKScene, ClaudeScene, LangGraphScene, MastraScene, OpenAIScene, RawLoopScene } from './Scenes2'
import { LocChart, ROWS, loc } from './Scorecard'
import { HardenedAgentScene } from './Scenes3'
import {
  PIN_CI,
  PROD_ADK,
  PROD_CLAUDE,
  PROD_LANGGRAPH,
  PROD_MAF,
  PROD_OPENAI,
  PROD_PYDANTIC,
  TEST_REPLAY,
  TEST_SCRIPTED,
  TEST_TOOLS,
} from './prod'

const L = (i: number) => loc(ROWS[i].code)
const Y = <Badge color="green">✓</Badge>
const P = <Badge color="yellow">~</Badge>

export default function Post() {
  return (
    <>
      <Lead>
        Reading about frameworks only gets you so far. In this chapter we build <strong>the same small research agent</strong> seven times —
        raw SDK, LangGraph, OpenAI Agents SDK, Claude Agent SDK, CrewAI, Pydantic AI and Google ADK — plus a TypeScript bonus in Mastra. Same
        tools, same question, same expected answer. The only thing that changes is the framework, so the differences jump out at you.
      </Lead>

      <p>
        If you haven’t read <PostLink to="frameworks-landscape" /> yet, it gives you the map; this chapter is the test drive. Every sample was
        written against the frameworks’ own docs in December 2026 (versions are noted at the top of each file). Frameworks move fast — when in
        doubt, the official quickstart wins.
      </p>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="the-challenge" emoji="🎯">
        The challenge
      </Section>
      <p>Our agent is deliberately small, so the framework — not the task — is what you notice:</p>
      <CardGrid cols={3}>
        <InfoCard icon="🔎" title="Tool 1: web_search" color="blue">
          <code>web_search(query)</code> → a list of <code>{'{title, url, snippet}'}</code>. Stubbed here; swap in Tavily, Brave, Exa or a real
          search API.
        </InfoCard>
        <InfoCard icon="🧮" title="Tool 2: calculator" color="aqua">
          <code>calculator(expression)</code> → a string. Models are bad at arithmetic, so we make them call a tool for <em>any</em> maths.
        </InfoCard>
        <InfoCard icon="📎" title="Output: cited answer" color="accent">
          A short answer with inline <code>[1]</code>-style citations and a “Sources:” list containing only URLs that came from{' '}
          <code>web_search</code>.
        </InfoCard>
      </CardGrid>
      <p>Here’s what a good run looks like — every framework below should produce something like this:</p>
      <ChatTrace
        title="Target behaviour: “What is France’s population divided by 1000?”"
        messages={[
          { role: 'system', content: 'You are a careful research assistant. Use web_search for facts and calculator for ANY arithmetic. Cite sources…' },
          { role: 'user', content: 'What is France’s population divided by 1000? Cite sources.' },
          { role: 'thought', content: 'I need a current population figure first, then the division.' },
          { role: 'tool_call', name: 'web_search', content: '{ "query": "France population 2025" }', meta: '~400 ms' },
          { role: 'tool_result', name: 'web_search', content: '[{ "title": "France — Wikipedia", "url": "https://en.wikipedia.org/wiki/France", "snippet": "…about 68.6 million (2025 est.)" }, …]' },
          { role: 'tool_call', name: 'calculator', content: '{ "expression": "68600000 / 1000" }', meta: '2 ms' },
          { role: 'tool_result', name: 'calculator', content: '68600.0' },
          { role: 'final', content: 'France has about 68.6 million people [1][2], so divided by 1000 that’s ≈ 68,600.\n\nSources:\n[1] https://en.wikipedia.org/wiki/France\n[2] https://www.insee.fr/en/statistiques' },
        ]}
      />
      <p>
        All versions import the same two plain-Python functions and the same system prompt from one shared file. Notice the calculator: it
        parses the expression with Python’s <code>ast</code> module instead of calling <code>eval()</code> — never <code>eval</code> text that a model
        wrote (see <PostLink to="security-and-guardrails" />).
      </p>
      <CodeBlock title="tools_impl.py (shared by every version)" lang="python" code={STUBS} />

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="raw-sdk" emoji="🔨">
        Baseline: the raw SDK
      </Section>
      <p>
        First, no framework at all — just the Anthropic Python SDK. This is the yardstick: everything a framework does is a replacement for some
        part of this file. (It’s a compressed version of what we built line by line in <PostLink to="build-from-scratch" />.)
      </p>
      <RawLoopScene />
      <CodeBlock title="raw_agent.py" lang="python" code={RAW} highlight={[21, 22, 23, 24, 25, 26, 27, 37]} caption="Highlighted: the agent loop itself. Everything else is tool plumbing." />
      <p>Count what we had to do by hand:</p>
      <ol>
        <li>Write JSON Schema for each tool (and keep it in sync with the Python function).</li>
        <li>Write the loop, the stop condition and the step limit.</li>
        <li>Dispatch tool calls by name, catch errors, and format <code>tool_result</code> blocks.</li>
        <li>Keep the message list — which disappears when the function returns. No memory, no tracing, no retries, no streaming.</li>
      </ol>
      <Callout type="tip" title="The raw SDK is a perfectly good choice">
        <p>
          About {L(0)} real lines, zero new concepts, and you can see every byte sent to the model. For a small agent with a couple of tools that
          runs inside one request, this is often the <em>best</em> option. Reach for a framework when you start rebuilding the things in step 4.
        </p>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="langgraph" emoji="🕸️">
        LangGraph (+ LangChain)
      </Section>
      <p>
        LangGraph thinks of an agent as a <strong>graph</strong>: boxes that do work, arrows that decide what runs next, and one shared{' '}
        <strong>state</strong> object flowing through. LangChain 1.0 added <code>create_agent</code>, a ready-made graph for the common “model +
        tools loop”, so you can start high-level and drop down to the graph when you need control.
      </p>
      <Callout type="analogy" title="LangGraph is a board game">
        <p>
          The <strong>board</strong> is the graph, each <strong>square</strong> is a node, the <strong>dice</strong> are the conditional edges (the
          model decides where to go), and the <strong>save file</strong> is the checkpointer. You can stop the game, go to bed, and resume tomorrow
          from the exact square.
        </p>
      </Callout>
      <p>The core concepts:</p>
      <ul>
        <li>
          <strong>
            <Term tip="The graph builder. You give it a state schema (e.g. MessagesState) and add nodes and edges.">StateGraph</Term>
          </strong>{' '}
          — the builder; <code>MessagesState</code> is a ready-made state with a <code>messages</code> list that <em>appends</em> updates via a
          reducer.
        </li>
        <li>
          <strong>Nodes</strong> — plain functions: take the state, return a <em>partial update</em>. <code>ToolNode</code> is a prebuilt node that
          runs tool calls.
        </li>
        <li>
          <strong>Edges</strong> — fixed (<code>add_edge</code>) or conditional (<code>add_conditional_edges</code>). <code>tools_condition</code>{' '}
          routes to <code>"tools"</code> or <code>END</code>.
        </li>
        <li>
          <strong>
            <Term tip="Saves the full graph state after every step, keyed by thread_id. InMemorySaver for dev; Postgres/SQLite/Redis savers for production.">Checkpointer</Term>
          </strong>{' '}
          — saves state after every step under a <code>thread_id</code>: memory, crash recovery and time-travel in one.
        </li>
        <li>
          <strong>Interrupts</strong> — <code>interrupt(payload)</code> pauses the run for a human; <code>Command(resume=…)</code> continues it.
        </li>
      </ul>
      <LangGraphScene />
      <CodeTabs
        tabs={[
          { label: 'create_agent (prebuilt)', lang: 'python', title: 'langgraph_prebuilt.py', code: LG_PREBUILT },
          { label: 'StateGraph (by hand)', lang: 'python', title: 'langgraph_graph.py', code: LG_GRAPH },
          { label: 'interrupt() + resume', lang: 'python', title: 'human-in-the-loop', code: LG_INTERRUPT },
        ]}
        caption="Start with create_agent; drop to a hand-built StateGraph when you need custom steps."
      />
      <Callout type="warn" title="LangGraph gotchas">
        <ul>
          <li>
            <code>create_react_agent</code> from <code>langgraph.prebuilt</code> is the <em>old</em> way. LangChain 1.0 replaced it with{' '}
            <code>langchain.agents.create_agent</code>, and <code>prompt=</code> became <code>system_prompt=</code>. Lots of 2024–25 tutorials still use
            the old one.
          </li>
          <li>
            After an interrupt, the node re-runs <strong>from its first line</strong> on resume, not from the <code>interrupt()</code> call. Anything
            above it (an API call, a DB write) runs twice unless it’s idempotent.
          </li>
          <li>
            No checkpointer, no memory: without one (and a <code>thread_id</code> in the config) every <code>invoke</code> starts from scratch, and
            interrupts can’t work at all.
          </li>
          <li>Newer langchain releases need Python 3.11+.</li>
        </ul>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="openai-agents-sdk" emoji="🟢">
        OpenAI Agents SDK
      </Section>
      <p>
        OpenAI’s SDK is deliberately small. There are only a handful of things to learn, and the <strong>Runner</strong> owns the loop so you
        never write it. Its signature ideas are <strong>handoffs</strong> (one agent passes the conversation to another) and{' '}
        <strong>guardrails</strong> that run alongside the model and can “trip” to stop a run.
      </p>
      <ul>
        <li>
          <strong>Agent</strong> — instructions + tools + optional <code>output_type</code> (a Pydantic model for structured output), handoffs and
          guardrails.
        </li>
        <li>
          <strong>Runner</strong> — <code>Runner.run</code> (async), <code>run_sync</code>, <code>run_streamed</code>; returns a result with{' '}
          <code>final_output</code>.
        </li>
        <li>
          <strong>@function_tool</strong> — turns a function into a tool; the schema comes from type hints and the docstring’s <code>Args:</code>{' '}
          section. Hosted tools (<code>WebSearchTool</code>, <code>FileSearchTool</code>, <code>CodeInterpreterTool</code>,{' '}
          <code>HostedMCPTool</code>) run on OpenAI’s side.
        </li>
        <li>
          <strong>
            <Term tip="Checks that run on the input (first agent) or output (last agent). If a guardrail's tripwire triggers, the run raises an exception.">Guardrails</Term>
          </strong>{' '}
          — input/output validators with a tripwire.
        </li>
        <li>
          <strong>Sessions</strong> — conversation memory between runs (<code>SQLiteSession</code>, SQLAlchemy, Redis…).
        </li>
        <li>
          <strong>Tracing</strong> — on by default; every run shows up in the OpenAI dashboard.
        </li>
      </ul>
      <OpenAIScene />
      <CodeTabs
        tabs={[
          { label: 'Agent + Runner', lang: 'python', title: 'openai_agents.py', code: OAI },
          { label: 'Handoffs', lang: 'python', title: 'handoffs.py', code: OAI_HANDOFF },
        ]}
      />
      <Callout type="warn" title="OpenAI Agents SDK gotchas">
        <ul>
          <li>
            Input guardrails only run for the <em>first</em> agent and output guardrails only for the <em>last</em> — a guardrail on a handoff target
            won’t check the user’s original input.
          </li>
          <li>
            Hosted tools like <code>WebSearchTool</code> need OpenAI’s Responses models; they don’t work if you route the agent to another provider
            through LiteLLM.
          </li>
          <li>
            Tracing is on by default and sends data to OpenAI. Disable it (<code>OPENAI_AGENTS_DISABLE_TRACING=1</code>) if you have data-residency or
            zero-retention requirements.
          </li>
          <li>
            Stable is 0.26.x. A <strong>1.0 alpha</strong> (GitHub-only, Dec 2026) changes the import to <code>openai_agents</code> and moves today’s API
            to <code>openai_agents.classic</code> — pin your version.
          </li>
        </ul>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="claude-agent-sdk" emoji="🟠">
        Claude Agent SDK
      </Section>
      <p>
        The Claude Agent SDK takes the opposite approach to “minimal”: it hands you the <strong>entire Claude Code harness</strong> as a library.
        The loop, context compaction, permissions and a full set of built-in tools (files, shell, web search and fetch) are already there. Your job is
        mostly to <em>configure</em> it: which tools are allowed, which MCP servers to connect, and which hooks to run.
      </p>
      <Callout type="eli5">
        <p>
          The other SDKs give you a robot brain and ask you to build its hands. The Claude Agent SDK gives you a robot that already has hands,
          eyes and a toolbox — you mainly tell it what it’s allowed to touch.
        </p>
      </Callout>
      <ul>
        <li>
          <strong>query()</strong> — one-shot: an async iterator that streams messages and ends with a <code>ResultMessage</code> (answer, cost,
          usage). <strong>ClaudeSDKClient</strong> is the stateful, multi-turn version.
        </li>
        <li>
          <strong>ClaudeAgentOptions</strong> — <code>system_prompt</code>, <code>model</code>, <code>tools</code> (which built-ins exist),{' '}
          <code>allowed_tools</code> (which are pre-approved), <code>mcp_servers</code>, <code>max_turns</code>, <code>permission_mode</code>,{' '}
          <code>hooks</code>, <code>agents</code>.
        </li>
        <li>
          <strong>Custom tools = in-process MCP</strong> — decorate with <code>@tool</code>, bundle with <code>create_sdk_mcp_server()</code>; the
          model sees them as <code>mcp__&lt;server&gt;__&lt;tool&gt;</code>.
        </li>
        <li>
          <strong>
            <Term tip="Callbacks the harness runs at lifecycle events (PreToolUse, PostToolUse, Stop, SubagentStart…). They can log, modify, or deny actions deterministically.">Hooks</Term>
          </strong>{' '}
          — your code at lifecycle points (<code>PreToolUse</code>, <code>PostToolUse</code>, <code>Stop</code>…); return a “deny” to block a call.
        </li>
        <li>
          <strong>Subagents</strong> — <code>AgentDefinition</code>s the main agent can delegate to; each gets a fresh context window.
        </li>
      </ul>
      <ClaudeScene />
      <CodeTabs
        tabs={[
          { label: 'Custom tools (MCP) + hook', lang: 'python', title: 'claude_agent.py', code: CLAUDE },
          { label: 'Built-in web tools + subagent', lang: 'python', title: 'variants.py', code: CLAUDE_BUILTIN },
        ]}
      />
      <Callout type="warn" title="Claude Agent SDK gotchas">
        <ul>
          <li>
            <code>allowed_tools</code> does <strong>not</strong> restrict tools — it only pre-approves them. To actually remove built-ins (like{' '}
            <code>Bash</code>), use <code>tools=[…]</code> or <code>disallowed_tools</code>. The default is the full Claude Code toolset.
          </li>
          <li>
            By default it loads your user/project settings and <code>CLAUDE.md</code>. For a reproducible server agent, pass{' '}
            <code>setting_sources=[]</code>.
          </li>
          <li>
            Custom tool handlers must return <code>{'{"content": [...]}'}</code> — returning a bare string fails. Renamed from “Claude Code SDK”:{' '}
            <code>ClaudeCodeOptions</code> is now <code>ClaudeAgentOptions</code>, and the subagent tool is now called <code>Agent</code> (formerly{' '}
            <code>Task</code>).
          </li>
          <li>It bundles and spawns the Claude Code CLI, so it’s heavier than a pure HTTP client — and if you enable Bash/file tools, run it in a sandbox.</li>
        </ul>
      </Callout>

      <Quiz
        question="You enabled the Claude Agent SDK with allowed_tools=['mcp__research__web_search'] and no tools= setting. Can the agent still run Bash?"
        options={[
          { text: 'No — allowed_tools is an allow-list, so everything else is blocked.', why: 'This is the classic misunderstanding. allowed_tools only pre-approves; it does not remove other tools.' },
          { text: 'Possibly — Bash is still available (it just isn’t pre-approved); restrict with tools=[...] or disallowed_tools.', correct: true, why: 'Right. Availability (tools / disallowed_tools) and permission (allowed_tools / permission_mode) are separate knobs.' },
          { text: 'Only if the model asks politely.', why: 'Ha. Permissions are enforced by the harness, not by politeness.' },
        ]}
      />

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="crewai" emoji="👥">
        CrewAI
      </Section>
      <p>
        CrewAI asks you to think like a manager. You don’t write a loop; you describe a <strong>crew</strong>: who’s on the team, what each person
        is responsible for, and what each task should produce. For our one-agent job that feels a little ceremonial — but the same shape scales to
        a researcher + fact-checker + writer crew with almost no extra code.
      </p>
      <ul>
        <li>
          <strong>Agent</strong> — <code>role</code>, <code>goal</code>, <code>backstory</code> (these become the system prompt), <code>tools</code>,{' '}
          <code>llm</code>.
        </li>
        <li>
          <strong>Task</strong> — a <code>description</code>, an <code>expected_output</code> and the agent that owns it. Tasks can pass context to
          later tasks.
        </li>
        <li>
          <strong>Crew + Process</strong> — <code>sequential</code> (in order) or <code>hierarchical</code> (a manager LLM delegates).{' '}
          <code>kickoff(inputs=…)</code> fills <code>{'{placeholders}'}</code> and returns a <code>CrewOutput</code>.
        </li>
        <li>
          <strong>Flows</strong> — event-driven glue with <code>@start</code>, <code>@listen</code>, <code>@router</code> and typed state, for when you
          want deterministic control around your crews.
        </li>
      </ul>
      <Figure caption="CrewAI’s shape: inputs → agents work through tasks in order → a CrewOutput. (A two-agent crew shown; our sample uses one.)">
        <CrewScene />
      </Figure>
      <CodeTabs
        tabs={[
          { label: 'Agent · Task · Crew', lang: 'python', title: 'crewai_agent.py', code: CREW },
          { label: 'Flow around it', lang: 'python', title: 'research_flow.py', code: CREW_FLOW },
        ]}
      />
      <Callout type="warn" title="CrewAI gotchas">
        <ul>
          <li>
            <code>crewai create crew</code> now scaffolds <strong>JSONC</strong> config files; the YAML + <code>@CrewBase</code> layout most tutorials show
            needs <code>--classic</code>. Defining agents in code (as above) side-steps the mismatch.
          </li>
          <li>
            Anthropic models need the <code>crewai[anthropic]</code> extra and an explicit <code>max_tokens</code>. Model strings are{' '}
            <code>provider/model</code>.
          </li>
          <li>
            The backstory is prompt text — long, flowery backstories cost tokens on every call and rarely help. Keep them to a sentence.
          </li>
          <li>Releases land almost daily; pin the version in production.</li>
        </ul>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="pydantic-ai" emoji="🏷️">
        Pydantic AI
      </Section>
      <p>
        If you’ve used FastAPI, Pydantic AI will feel like home. Its core idea is that an agent is <strong>typed</strong>:{' '}
        <code>Agent[Deps, Output]</code>. <strong>Deps</strong> are the things your tools need (an HTTP client, an API key, the current user) and are
        injected per run, so tools are easy to test. <strong>Output</strong> is a Pydantic model the final answer is <em>validated</em> against — if
        the model returns something that doesn’t fit, Pydantic AI tells it what was wrong and asks again.
      </p>
      <Figure caption="Typed deps in, validated output out — with automatic retries when validation fails.">
        <PydanticScene />
      </Figure>
      <CodeTabs
        tabs={[
          { label: 'Typed agent', lang: 'python', title: 'pydantic_ai_agent.py', code: PYD },
          { label: 'Testing & tracing', lang: 'python', title: 'test_and_trace.py', code: PYD_TEST },
        ]}
      />
      <Callout type="pro" title="Why types matter for agents">
        <p>
          With <code>output_type=Answer</code>, your IDE and type checker know that <code>result.output.citations</code> is a{' '}
          <code>list[Citation]</code>. A whole class of “the model returned weird JSON” bugs turns into retries handled for you — and{' '}
          <code>TestModel</code> lets you unit-test the plumbing without spending a token.
        </p>
      </Callout>
      <Callout type="warn" title="Pydantic AI gotchas (v2, June 2026)">
        <ul>
          <li>
            Model strings must have a provider prefix: <code>anthropic:</code>, <code>openai:</code> (now = Responses API; <code>openai-chat:</code> for
            Chat Completions), <code>google:</code>. A bare <code>"gpt-5"</code> raises an error.
          </li>
          <li>
            v2 moved many constructor args into <strong>capabilities</strong>: <code>builtin_tools=</code> → <code>capabilities=[NativeTool(...)]</code>,{' '}
            <code>instrument=</code> → <code>Instrumentation(...)</code>, <code>mcp_servers=</code> → <code>toolsets=</code>.
          </li>
          <li>
            <code>result.usage</code> is now a property, not a method. Very old tutorials use <code>result_type</code> / <code>result.data</code> — those
            are pre-1.0.
          </li>
          <li>Docs moved from ai.pydantic.dev to pydantic.dev/docs/ai.</li>
        </ul>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="google-adk" emoji="🔷">
        Google ADK
      </Section>
      <p>
        Google’s Agent Development Kit is code-first and structured around three pieces: an <strong>Agent</strong> (an LlmAgent: model, instruction,
        tools, optional sub-agents), a <strong>Runner</strong> that drives it, and a <strong>SessionService</strong> that stores conversation state
        and events. Tools are just Python functions — the docstring and type hints become the schema, and returning a dict is the convention.
      </p>
      <ul>
        <li>
          <strong>Agent / LlmAgent</strong> — <code>name</code>, <code>model</code>, <code>instruction</code> (supports <code>{'{state_var}'}</code>{' '}
          templating), <code>description</code> (used by other agents for routing), <code>tools</code>, <code>sub_agents</code>.
        </li>
        <li>
          <strong>Runner</strong> — <code>run_async(user_id, session_id, new_message)</code> yields <strong>events</strong> (model text, tool calls, state
          changes). <code>InMemoryRunner</code> bundles an in-memory session service for dev.
        </li>
        <li>
          <strong>Workflows</strong> — ADK 2.0 added graph-based <code>Workflow</code>s; the older SequentialAgent / ParallelAgent / LoopAgent still
          exist.
        </li>
        <li>
          <strong>Dev tools</strong> — <code>adk web</code> gives you a local UI to chat with the agent and inspect every event; <code>adk eval</code>{' '}
          runs eval sets.
        </li>
      </ul>
      <Figure caption="ADK’s shape: a Runner connects your agent to a SessionService and streams events; tools hang off the agent.">
        <ADKScene />
      </Figure>
      <CodeTabs
        tabs={[
          { label: 'agent.py', lang: 'python', title: 'research_agent/agent.py', code: ADK },
          { label: 'CLI', lang: 'bash', title: 'terminal', code: ADK_CLI },
        ]}
      />
      <Callout type="warn" title="Google ADK gotchas">
        <ul>
          <li>
            The built-in <code>google_search</code> tool <strong>can’t share an agent with other tools</strong> by default. Either construct{' '}
            <code>GoogleSearchTool(bypass_multi_tools_limit=True)</code>, or put search in its own agent and wrap it as a tool. It only works with Gemini
            models.
          </li>
          <li>
            ADK Python 2.0 (May 2026) brought breaking changes (agents are now graph nodes; overriding <code>_run_async_impl</code> is ignored) and
            needs Python 3.11+.
          </li>
          <li>
            Everything is async and event-based: you get a stream of events, not a return value. Look for <code>event.is_final_response()</code>.
          </li>
          <li>
            <code>adk web</code> is for development only — deploy with Cloud Run or Google’s Agent Runtime.
          </li>
        </ul>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="mastra" emoji="🌀">
        Bonus: Mastra (TypeScript)
      </Section>
      <p>
        For the TypeScript crowd, here’s the same agent in Mastra. Tools are declared with <Term tip="A TypeScript-first schema library; Mastra uses it to describe and validate tool inputs/outputs.">zod</Term>{' '}
        schemas, the model is a <code>"provider/model"</code> string, and agents are registered on a central <code>Mastra</code> instance that also
        holds workflows, memory and storage — and powers a local Studio playground.
      </p>
      <Figure caption="Mastra’s shape: one Mastra instance registers agents, tools, workflows and memory.">
        <MastraScene />
      </Figure>
      <CodeBlock title="src/mastra/agents/research.ts" lang="typescript" code={MASTRA} />
      <Callout type="warn" title="Mastra gotchas (v1, Jan 2026)">
        <ul>
          <li>
            Tool <code>execute</code> is now <code>execute(inputData, context)</code>. v0 tutorials use <code>{'execute: async ({ context }) => …'}</code> —
            that no longer works. (Workflow steps still destructure <code>{'{ inputData }'}</code>.)
          </li>
          <li>
            Give every agent an <code>id</code>; <code>toolCalls</code> entries are chunk-shaped (<code>call.payload.toolName</code>).
          </li>
          <li>Memory needs storage configured on the Mastra instance (e.g. LibSQL), and Node ≥ 22.</li>
        </ul>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="side-by-side" emoji="⚖️">
        Side by side: the scorecard
      </Section>
      <p>
        The fastest way to feel the difference between frameworks is to look at how each one defines the <em>same</em> tool. Flip through the tabs:
      </p>
      <CodeTabs tabs={TOOL_DIALECTS} caption="The calculator tool in eight dialects. Most frameworks now derive the schema from your type hints and docstring." />

      <LocChart />

      <Figure wide bare>
        <CompareTable
          columns={['', 'Lines*', 'Concepts to learn', 'Memory between runs', 'Gotcha I hit']}
          rows={[
            ['Raw SDK', L(0), 'messages, tools, stop_reason', 'you build it', 'forgot to append the assistant turn before the tool results → API error'],
            ['LangGraph', `${L(1)} / ${L(2)}`, 'StateGraph, nodes, edges, reducers, checkpointer, thread_id, interrupt, Command', <Badge color="green">checkpointer</Badge>, 'old create_react_agent tutorials; node re-runs after interrupt'],
            ['OpenAI Agents', L(3), 'Agent, Runner, function_tool, guardrail, handoff, Session', <Badge color="green">Sessions</Badge>, 'guardrails only run on the first / last agent'],
            ['Claude Agent', L(4), 'query, options, @tool + MCP server, hooks, subagents, permissions', <Badge color="yellow">resume / client</Badge>, 'allowed_tools pre-approves, it does not restrict'],
            ['CrewAI', L(5), 'Agent, Task, Crew, Process, Flow', <Badge color="yellow">memory / Flow @persist</Badge>, 'JSONC scaffolding vs YAML in most docs'],
            ['Pydantic AI', L(6), 'Agent[Deps, Out], RunContext, tool / tool_plain, capabilities', <Badge color="yellow">pass message_history</Badge>, 'v2 renames (model prefixes, capabilities)'],
            ['Google ADK', L(7), 'Agent, Runner, SessionService, events, Content / Part', <Badge color="green">SessionService</Badge>, 'google_search can’t share an agent with other tools'],
            ['Mastra (TS)', L(8), 'Agent, createTool, zod, Mastra instance', <Badge color="green">Memory + storage</Badge>, 'v0 → v1 tool execute signature'],
          ]}
          caption="*Non-blank, non-comment lines of the main sample on this page, counted live. LangGraph shows prebuilt / hand-built graph."
        />
      </Figure>

      <Callout type="info" title="What the line counts don’t tell you">
        <p>
          The raw SDK isn’t much longer than the frameworks <em>for this toy</em>. The gap opens up in production: add persistent memory, streaming,
          tracing, retries with backoff, human approval and parallel tool calls, and the raw version grows to thousands of lines while the framework
          versions grow by tens. That’s the real trade — not the hello-world size.
        </p>
      </Callout>

      <Quiz
        question="Which framework’s design is built around validating the final answer against a typed schema and retrying the model when it doesn’t fit?"
        options={[
          { text: 'CrewAI', why: 'CrewAI can produce Pydantic outputs, but its core idea is roles and tasks.' },
          { text: 'Pydantic AI', correct: true, why: 'Yes: Agent[Deps, Output] with output_type validation and automatic retries is its central idea.' },
          { text: 'Google ADK', why: 'ADK’s core is agents + runner + sessions + events.' },
          { text: 'The raw SDK', why: 'You would write that validation yourself.' },
        ]}
      />

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="lessons" emoji="🪤">
        Gotchas I hit (so you don’t have to)
      </Section>
      <CardGrid cols={2}>
        <InfoCard icon="📅" title="Tutorials rot in months" color="red">
          Half the snippets online for these frameworks are a major version behind (create_react_agent, result.data, Assistants API, Mastra v0 tools).
          Check the date and the version — and prefer the official quickstart.
        </InfoCard>
        <InfoCard icon="🧾" title="Docstrings are prompts" color="accent">
          Nearly every framework turns your docstring into the tool description the model reads. A lazy docstring (“does calc”) gives you a lazy tool
          call. Write them for the model.
        </InfoCard>
        <InfoCard icon="🧠" title="Memory is opt-in" color="aqua">
          Out of the box, most agents forget everything between calls. You need a checkpointer + thread_id (LangGraph), a Session (OpenAI), a
          SessionService (ADK), a client/resume (Claude) or Memory + storage (Mastra).
        </InfoCard>
        <InfoCard icon="🔇" title="Errors get swallowed" color="orange">
          Frameworks often catch tool exceptions and pass the message back to the model — great for resilience, terrible for debugging. Turn on tracing
          on day one so you can see them.
        </InfoCard>
        <InfoCard icon="🧮" title="Never eval() model output" color="yellow">
          Several official examples use <code>eval()</code> for a calculator “for demo purposes”. Copy-paste that into production and you’ve built a
          remote-code-execution endpoint. Use a parser (<code>ast</code>, mathjs).
        </InfoCard>
        <InfoCard icon="📌" title="Pin versions" color="blue">
          CrewAI ships almost daily, OpenAI’s SDK has a 1.0 in alpha, ADK releases every two weeks. Pin exact versions and upgrade deliberately, with
          your evals as the safety net.
        </InfoCard>
      </CardGrid>

      <Reveal title="Which one did I like best?">
        <p>
          Honest answer: it depends on the job, but here’s my personal shortlist after building all of these. For a <strong>Claude-based agent that
          does real work</strong> on files, code or the web, the Claude Agent SDK gets you furthest with the least code. For a{' '}
          <strong>long-running workflow</strong> with approvals and recovery, LangGraph’s checkpointer and interrupts are hard to beat. For a{' '}
          <strong>clean, typed, testable service</strong> that might switch models, Pydantic AI felt the most like normal good Python. And for a tiny
          internal tool, the raw SDK is still the thing I reach for first.
        </p>
      </Reveal>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="production-hardening" emoji="🏭">
        From demo to production: hardening each version
      </Section>
      <p>
        Every sample above is a <em>demo</em>: memory in RAM, tracing to wherever the default points, no limits, no tests. That’s fine for
        learning and dangerous for users. The good news: the production version of the same agent is mostly <strong>configuration</strong>, and
        the shape is the same in every framework. Step through what surrounds the agent once it’s real:
      </p>
      <HardenedAgentScene />

      <p>
        Here is where each framework keeps those production pieces (streaming APIs are in the code tabs below). Read your framework’s row as a
        to-do list — the defaults (left side of the arrow) are what you get from the quickstart:
      </p>
      <Figure wide bare>
        <CompareTable
          columns={['Framework', 'State: dev → prod', 'Crash-proof long runs', 'Tracing']}
          rows={[
            ['LangGraph', <><code>InMemorySaver</code> → <code>PostgresSaver</code> / MongoDB / Cosmos</>, <>{Y} checkpoints + <code>durability="sync"</code></>, 'LangSmith; OTel export'],
            ['OpenAI Agents', <><code>SQLiteSession</code> → <code>SQLAlchemySession</code> / <code>RedisSession</code> (+ <code>EncryptedSession</code>)</>, <>{P} Temporal plugin</>, 'OpenAI dashboard + trace processors'],
            ['Claude Agent', <>local session files → <code>resume</code> / session store</>, <>{P} resume / fork from a message</>, 'hooks, usage in ResultMessage; Claude Code OTel'],
            ['CrewAI', <>none → Flow <code>@persist</code></>, <>{P} Flow state persistence</>, 'built-in tracing + integrations'],
            ['Pydantic AI', <>pass <code>message_history</code> → your DB</>, <>{Y} <code>TemporalDurability</code>, DBOS, Prefect, Restate…</>, 'Logfire (OTel)'],
            ['Google ADK', <><code>InMemorySessionService</code> → <code>DatabaseSessionService</code> / Vertex</>, <>{P} sessions + Agent Runtime</>, 'OTel, Cloud Trace'],
            ['MS Agent Framework', <><code>InMemoryCheckpointStorage</code> → <code>CosmosCheckpointStorage</code></>, <>{Y} checkpoint per superstep</>, 'OTel built in'],
            ['Mastra (TS)', <>no storage → LibSQL / Postgres storage</>, <>{Y} workflow suspend / resume</>, 'OTel exporters, Studio'],
          ]}
          caption="✓ built in · ~ partial / via integration. Snapshot Dec 2026 — check your pinned version’s docs."
        />
      </Figure>

      <CodeTabs
        tabs={[
          { label: 'LangGraph', lang: 'python', title: 'langgraph_prod.py', code: PROD_LANGGRAPH },
          { label: 'OpenAI Agents', lang: 'python', title: 'openai_prod.py', code: PROD_OPENAI },
          { label: 'Claude Agent', lang: 'python', title: 'claude_prod.py', code: PROD_CLAUDE },
          { label: 'Pydantic AI', lang: 'python', title: 'pydantic_prod.py', code: PROD_PYDANTIC },
          { label: 'Google ADK', lang: 'python', title: 'adk_prod.py', code: PROD_ADK },
          { label: 'MS Agent Framework', lang: 'python', title: 'maf_prod.py', code: PROD_MAF },
        ]}
        caption="The production delta per framework: persistent state, limits, approval gates, streaming and tracing. Same agent, same tools."
      />

      <Callout type="warn" title="Production gotchas that bite in every framework">
        <ul>
          <li>
            <strong>Resume = replay.</strong> LangGraph re-runs the interrupted node from its first line; durable engines replay completed steps
            from history. Any tool that sends, charges or writes needs an <Term tip="A unique key sent with a side-effecting request so that retrying it has no extra effect (the server recognises the key and returns the original result).">idempotency key</Term>.
          </li>
          <li>
            <strong>Thread IDs are security boundaries.</strong> If <code>thread_id</code> comes straight from the client, one user can load
            another’s conversation. Derive it server-side from the authenticated user.
          </li>
          <li>
            <strong>Checkpoints are trusted data.</strong> Several checkpoint stores pickle Python objects; never load checkpoints from an
            untrusted source, and encrypt them at rest (LangGraph’s <code>EncryptedSerializer</code>, OpenAI’s <code>EncryptedSession</code>).
          </li>
          <li>
            <strong>Schema migrations on upgrade.</strong> Checkpoint/session table formats can change between framework versions. Drain or
            migrate in-flight runs before rolling out a major upgrade.
          </li>
          <li>
            <strong>Budget limits are estimates.</strong> Client-side cost caps (e.g. <code>max_budget_usd</code>) are computed from token counts;
            keep provider-side spend limits too.
          </li>
        </ul>
      </Callout>

      <h3>Lazy tool loading, per framework</h3>
      <p>
        Our toy agent has two tools, so it loads them eagerly — correct below ~10 tools. Production agents that mount several MCP servers
        should defer the long tail: the Claude Agent SDK does it by default (tune with <code>ENABLE_TOOL_SEARCH</code>), the OpenAI Agents SDK
        uses <code>ToolSearchTool()</code> with <code>defer_loading=True</code> tools or namespaces, LangChain has{' '}
        <code>ProviderToolSearchMiddleware</code> and <code>LLMToolSelectorMiddleware</code>, and everywhere else you can scope tools per agent or
        sub-agent. The full comparison, with code, is in <PostLink to="frameworks-landscape">the landscape chapter’s “Tools at scale” section</PostLink>.
      </p>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="testing" emoji="🧪">
        Testing agents without burning tokens
      </Section>
      <p>
        “We test it by chatting with it” doesn’t survive the first framework upgrade. A healthy agent codebase has the same pyramid as any other
        software — most tests are fast and free, a few are slow and cost tokens:
      </p>
      <Pipeline
        stages={[
          { icon: '🧱', title: 'Tool unit tests', desc: 'plain pytest, ms', color: 'green', detail: 'Your tools are plain functions: test inputs, edge cases and refusals (e.g. the calculator must reject code). Zero tokens, runs on every commit.' },
          { icon: '🎭', title: 'Scripted-model tests', desc: 'fake LLM, ms', color: 'aqua', detail: 'Swap the model for a script (Pydantic AI FunctionModel/TestModel, a fake chat model, or a tiny fake client behind your AgentPort). Assert the trajectory: which tools, in which order, with which args.' },
          { icon: '📼', title: 'Record / replay', desc: 'real responses, offline', color: 'blue', detail: 'Record real HTTP traffic once (VCR / pytest-recording), replay it in CI. Deterministic end-to-end tests of the whole framework stack, free after the first run.' },
          { icon: '📏', title: 'Live evals', desc: 'tokens, minutes', color: 'orange', detail: 'A curated eval set run against the real model on PRs that change prompts, models or framework versions. Gate merges on pass rate.' },
          { icon: '🐤', title: 'Canary in prod', desc: 'real users, %', color: 'red', detail: 'Ship to a slice of traffic, compare online metrics and traces, then roll forward or back.' },
        ]}
        caption="From cheap and many (left) to expensive and few (right). Click a stage."
      />
      <CodeTabs
        tabs={[
          { label: 'Tool unit tests', lang: 'python', title: 'tests/test_tools.py', code: TEST_TOOLS },
          { label: 'Scripted model', lang: 'python', title: 'tests/test_agent_flow.py', code: TEST_SCRIPTED },
          { label: 'Record / replay', lang: 'python', title: 'tests/test_e2e_replay.py', code: TEST_REPLAY },
        ]}
      />
      <Callout type="tip" title="A bug the tests found in this chapter">
        <p>
          Writing <code>test_calculator_rejects_code</code> revealed that our “safe” calculator happily computed <code>9**9**9</code> — a
          number with hundreds of millions of digits that pins a CPU for ages. That’s a denial-of-service a model (or a prompt-injected web page)
          can trigger. The shared <code>tools_impl.py</code> above now caps exponents. Tool tests are where agent security starts.
        </p>
      </Callout>

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="pin-and-upgrade" emoji="📌">
        Pinning versions & upgrading safely
      </Section>
      <p>
        Every sample in this chapter names the version it was written against, because every one of these frameworks broke its API at least
        once in the last year (see the churn timeline in <PostLink to="frameworks-landscape" />). Treat framework upgrades exactly like model
        upgrades — as behaviour changes that must pass your evals:
      </p>
      <Steps>
        <Step title="Lock everything">
          Commit a lockfile (<code>uv.lock</code>, <code>poetry.lock</code>, <code>package-lock.json</code>). Pin the framework <em>and</em> its
          provider packages (<code>langchain-anthropic</code>, <code>@ai-sdk/anthropic</code>…) — they move independently.
        </Step>
        <Step title="Let a bot open upgrade PRs">
          Renovate or Dependabot, grouped per framework, weekly. Small, frequent upgrades are far cheaper than one big jump across three
          majors.
        </Step>
        <Step title="Gate on tests + evals">
          Tool tests, scripted-model tests and replays run for free; a smoke eval suite runs against the real model. Merge only above your pass
          threshold.
        </Step>
        <Step title="Read the changelog for state changes">
          New checkpoint/session schema? Plan a migration or let in-flight runs drain first. Renamed tracing attributes? Update dashboards.
        </Step>
        <Step title="Canary, then roll forward">
          Deploy to a slice of traffic; compare error rate, cost per task and eval-style online metrics; then promote. See{' '}
          <PostLink to="production-architecture" />.
        </Step>
      </Steps>
      <CodeBlock title=".github/workflows/agent-upgrade-gate.yml" lang="yaml" code={PIN_CI} />

      <Quiz
        question="Your LangGraph agent pauses with interrupt() before sending an invoice email. On resume the next day, customers receive the invoice twice. What’s the most likely cause?"
        options={[
          { text: 'The checkpointer lost the state overnight.', why: 'Then the run couldn’t resume at all; it would start over or fail.' },
          { text: 'The email was sent in the same node, above the interrupt() call — and the node re-runs from its first line on resume.', correct: true, why: 'Exactly. Move side effects after the approval (or into their own node) and make them idempotent with a key.' },
          { text: 'The model decided to send it twice.', why: 'Possible in theory, but the classic cause is node replay on resume.' },
          { text: 'durability="sync" duplicates side effects.', why: 'Durability modes control when checkpoints are written, not how many times your code runs.' },
        ]}
      />

      {/* ───────────────────────────────────────────────────────────── */}
      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <p>Framework-agnostic rules for taking any of the seven versions above to production:</p>
      <BestPractices
        groups={[
          {
            label: 'State & durability',
            icon: '💾',
            items: [
              { level: 'must', title: 'Swap every in-memory store for a database before launch', detail: <><code>InMemorySaver</code>, <code>SQLiteSession</code>, <code>InMemorySessionService</code> and local session files are dev tools. Use Postgres/Redis/Cosmos-backed equivalents so deploys and crashes don’t erase conversations.</> },
              { level: 'must', title: 'Make side-effecting tools idempotent', detail: 'Resumes and retries replay steps. Pass an idempotency key (run id + step) to anything that emails, pays, files tickets or writes data.' },
              { level: 'do', title: 'Derive thread/session IDs on the server', detail: 'Bind them to the authenticated user and tenant; never trust a client-supplied thread_id to choose whose state to load.' },
              { level: 'do', title: 'Use a durable engine for runs longer than a request', detail: <>Checkpointers, Temporal/DBOS integrations or MAF workflows for anything that waits on humans or runs for minutes. See <PostLink to="production-architecture" />.</> },
              { level: 'avoid', title: 'Doing side effects above an interrupt()', detail: 'The node re-runs from the top on resume. Put approvals before the action, in their own node.' },
            ],
          },
          {
            label: 'Limits, tools & safety',
            icon: '🛡️',
            items: [
              { level: 'must', title: 'Set hard caps outside the model', detail: <>Max turns, max tool calls, token/usage limits and a spend cap per run (<code>ModelCallLimitMiddleware</code>, <code>max_turns</code>, <code>UsageLimits</code>, <code>max_budget_usd</code>). Plus provider-side spend limits.</> },
              { level: 'must', title: 'Gate risky tools with deterministic approval', detail: <>Interrupts, hooks or guardrails that a prompt can’t talk its way past — not “please ask before sending” in the system prompt. See <PostLink to="security-and-guardrails" />.</> },
              { level: 'do', title: 'Restrict tools explicitly, and lazy-load at scale', detail: <>Remove what an agent doesn’t need (Claude: <code>tools=[…]</code>, not just <code>allowed_tools</code>); defer the long tail behind tool search once you pass ~10 tools (<PostLink to="tools-and-mcp" />).</> },
              { level: 'do', title: 'Configure a fallback model and timeouts', detail: 'Provider outages and 529s happen. Fallback middleware/options plus per-tool timeouts keep a run from hanging.' },
              { level: 'avoid', title: 'Running file/shell-capable harnesses on a host with secrets', detail: 'The Claude Agent SDK and code-interpreter tools execute real commands: container/VM sandbox, no ambient credentials, egress allow-list.' },
            ],
          },
          {
            label: 'Observability & streaming',
            icon: '🔭',
            items: [
              { level: 'must', title: 'Trace every run to a backend you control', detail: <>OTel export (Logfire, LangSmith OTel, trace processors, ADK/MAF built-ins) with run/thread/user IDs on every span. See <PostLink to="observability" />.</> },
              { level: 'do', title: 'Decide what prompt data leaves your network', detail: <>Turn off sensitive-data capture where needed (e.g. <code>trace_include_sensitive_data=False</code>) and redact PII before export.</> },
              { level: 'do', title: 'Stream tokens and tool progress to the client', detail: 'Use the framework’s stream API end-to-end and support cancellation; a silent 30-second wait reads as an outage.' },
            ],
          },
          {
            label: 'Testing & upgrades',
            icon: '🧪',
            items: [
              { level: 'must', title: 'Pin exact versions and gate upgrades on evals', detail: <>Lockfile + bot PRs + tests + a smoke eval suite + canary. Framework upgrades change behaviour like model upgrades do (<PostLink to="evaluation" />).</> },
              { level: 'do', title: 'Unit-test tools; script the model for flow tests', detail: <>Tools are plain functions. For the loop, use fake/scripted models (<code>TestModel</code>, <code>FunctionModel</code>) and block real calls in tests (<code>ALLOW_MODEL_REQUESTS = False</code>).</> },
              { level: 'do', title: 'Record/replay end-to-end tests', detail: 'VCR-style cassettes give deterministic, free CI runs through the whole framework stack. Re-record deliberately after upgrades.' },
              { level: 'avoid', title: 'Letting framework types leak into your API', detail: 'Translate framework events into your own schema at one adapter so a migration touches one file, not your frontend.' },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'Every framework replaces the same handful of raw-SDK chores: tool schemas, the loop, tool dispatch, memory, tracing.',
          'LangGraph = graph + state + checkpointer (+ interrupts). OpenAI Agents SDK = Agent + Runner + handoffs + guardrails + sessions + tracing.',
          'Claude Agent SDK = the Claude Code harness: built-in tools, in-process MCP, hooks, subagents, permissions. CrewAI = Agents + Tasks + Crew (+ Flows).',
          'Pydantic AI = typed deps and validated outputs. Google ADK = Agent + Runner + SessionService + events. Mastra = TS agents with zod tools.',
          'For a toy, line counts are similar; the difference is how much production plumbing you get for free — and how much you must learn.',
          'Production is mostly configuration: a DB-backed checkpointer/session, hard limits, a fallback model, approval gates, streaming and OTel tracing — every framework has a knob for each.',
          'Resume means replay: keep side effects idempotent and out of the code above an interrupt(); derive thread IDs server-side.',
          'Test in layers: tool unit tests and scripted-model tests (free), record/replay (free after one run), live evals on PRs, canaries in prod.',
          'Pin exact versions and treat framework upgrades like model upgrades — gated by evals. Memory is opt-in, docstrings are prompts, and never eval() model output.',
        ]}
      />

      <Section id="further-reading" emoji="📚">
        Further reading
      </Section>
      <ul>
        <li>
          <a href="https://docs.langchain.com/oss/python/langgraph/quickstart" target="_blank" rel="noreferrer">LangGraph quickstart</a> ·{' '}
          <a href="https://docs.langchain.com/oss/python/langgraph/interrupts" target="_blank" rel="noreferrer">Interrupts</a> ·{' '}
          <a href="https://docs.langchain.com/oss/python/migrate/langgraph-v1" target="_blank" rel="noreferrer">LangGraph v1 migration</a>
        </li>
        <li>
          <a href="https://openai.github.io/openai-agents-python/" target="_blank" rel="noreferrer">OpenAI Agents SDK docs</a> ·{' '}
          <a href="https://openai.github.io/openai-agents-python/guardrails/" target="_blank" rel="noreferrer">Guardrails</a> ·{' '}
          <a href="https://openai.github.io/openai-agents-python/sessions/" target="_blank" rel="noreferrer">Sessions</a>
        </li>
        <li>
          <a href="https://code.claude.com/docs/en/agent-sdk/overview" target="_blank" rel="noreferrer">Claude Agent SDK overview</a> ·{' '}
          <a href="https://code.claude.com/docs/en/agent-sdk/custom-tools" target="_blank" rel="noreferrer">Custom tools</a> ·{' '}
          <a href="https://code.claude.com/docs/en/agent-sdk/subagents" target="_blank" rel="noreferrer">Subagents</a>
        </li>
        <li>
          <a href="https://docs.crewai.com/en/quickstart" target="_blank" rel="noreferrer">CrewAI quickstart</a> ·{' '}
          <a href="https://docs.crewai.com/en/concepts/flows" target="_blank" rel="noreferrer">Flows</a>
        </li>
        <li>
          <a href="https://pydantic.dev/docs/ai/core-concepts/agent/" target="_blank" rel="noreferrer">Pydantic AI agents</a> ·{' '}
          <a href="https://pydantic.dev/articles/pydantic-ai-v2" target="_blank" rel="noreferrer">What’s new in Pydantic AI v2</a>
        </li>
        <li>
          <a href="https://adk.dev/get-started/python/" target="_blank" rel="noreferrer">Google ADK Python quickstart</a> ·{' '}
          <a href="https://adk.dev/tools/limitations/" target="_blank" rel="noreferrer">Tool limitations</a>
        </li>
        <li>
          <a href="https://mastra.ai/docs/agents/overview" target="_blank" rel="noreferrer">Mastra agents</a> ·{' '}
          <a href="https://mastra.ai/docs/agents/using-tools" target="_blank" rel="noreferrer">Mastra tools</a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview" target="_blank" rel="noreferrer">Anthropic tool use (raw SDK)</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool" target="_blank" rel="noreferrer">Tool search tool</a>
        </li>
        <li>
          Production: <a href="https://docs.langchain.com/oss/python/langgraph/durable-execution" target="_blank" rel="noreferrer">LangGraph durable execution</a> ·{' '}
          <a href="https://docs.langchain.com/oss/python/langgraph/checkpointers" target="_blank" rel="noreferrer">LangGraph checkpointers</a> ·{' '}
          <a href="https://docs.langchain.com/oss/python/langchain/middleware/built-in" target="_blank" rel="noreferrer">LangChain built-in middleware</a>
        </li>
        <li>
          <a href="https://openai.github.io/openai-agents-python/tracing/" target="_blank" rel="noreferrer">OpenAI Agents SDK tracing</a> ·{' '}
          <a href="https://openai.github.io/openai-agents-python/mcp/" target="_blank" rel="noreferrer">MCP in the Agents SDK</a> ·{' '}
          <a href="https://docs.temporal.io/develop/python/integrations/openai-agents-sdk" target="_blank" rel="noreferrer">Temporal × OpenAI Agents SDK</a>
        </li>
        <li>
          <a href="https://code.claude.com/docs/en/agent-sdk/python" target="_blank" rel="noreferrer">Claude Agent SDK Python reference</a> ·{' '}
          <a href="https://code.claude.com/docs/en/agent-sdk/tool-search" target="_blank" rel="noreferrer">Claude Agent SDK tool search</a>
        </li>
        <li>
          <a href="https://pydantic.dev/docs/ai/guides/testing/" target="_blank" rel="noreferrer">Pydantic AI testing</a> ·{' '}
          <a href="https://pydantic.dev/docs/ai/integrations/durable_execution/overview/" target="_blank" rel="noreferrer">Pydantic AI durable execution</a>
        </li>
        <li>
          <a href="https://adk.dev/sessions/session/" target="_blank" rel="noreferrer">ADK sessions</a> ·{' '}
          <a href="https://adk.dev/deploy/" target="_blank" rel="noreferrer">ADK deployment</a> ·{' '}
          <a href="https://learn.microsoft.com/en-us/agent-framework/workflows/checkpoints" target="_blank" rel="noreferrer">MAF workflow checkpoints</a>
        </li>
        <li>
          <a href="https://github.com/kiwicom/pytest-recording" target="_blank" rel="noreferrer">pytest-recording (VCR for pytest)</a>
        </li>
      </ul>

      <p>
        <strong>Next up:</strong> you can now build an agent in any framework — but how do you know it’s any <em>good</em>? On to{' '}
        <PostLink to="evaluation" />.
      </p>
    </>
  )
}
