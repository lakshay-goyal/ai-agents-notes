import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Callout,
  CardGrid,
  ChartCard,
  ChatTrace,
  CodeBlock,
  CodeTabs,
  CompareTable,
  Figure,
  InfoCard,
  KeyTakeaways,
  Lead,
  PostLink,
  Quiz,
  Reveal,
  SERIES,
  Section,
  StatRow,
  Step,
  Steps,
  Tabs,
  Term,
  axisProps,
  gridProps,
  tooltipProps,
} from '@/kit'
import { agentCardJson, langchainCode, openaiCode, orchestratorCode } from './code'
import {
  AssemblyLineScene,
  ContextIsolationScene,
  DebateScene,
  HandoffFlow,
  HierarchyScene,
  MessagePassingScene,
  NetworkScene,
  ResearchSystemFlow,
  SharedStateScene,
  SupervisorScene,
} from './scenes'

const tokenData = [
  { name: 'Chat', tokens: 1 },
  { name: 'Single agent', tokens: 4 },
  { name: 'Multi-agent', tokens: 15 },
]

export default function Post() {
  return (
    <>
      <Lead>
        One agent is a loop. A multi-agent system is several loops that talk to each other. Done well, it researches in parallel, keeps each
        agent’s head clear, and beats a single agent by a wide margin. Done badly, it burns 15× the tokens to produce a confident mess. This chapter
        shows you both — and how to tell which one you’re building.
      </Lead>

      <Callout type="eli5">
        <p>
          Imagine one very smart student writing a huge school project alone: reading every book, taking notes, writing, checking. Their desk
          gets so messy they forget what they read on Monday. Now imagine a small team — one reads about history, one about science, one writes —
          and a team captain who hands out jobs and stitches the results together. Faster? Yes. But if the captain explains the job badly, two
          kids research the same thing and nobody does the conclusion. <strong>That’s multi-agent systems in a nutshell.</strong>
        </p>
      </Callout>

      <Section id="why" emoji="🤔">
        Why use more than one agent?
      </Section>
      <p>Three real reasons, and they’re worth memorising because every good multi-agent design is justified by at least one of them:</p>
      <CardGrid cols={3}>
        <InfoCard icon="🧼" title="Context isolation" color="aqua">
          Each sub-agent gets a <strong>fresh, focused context window</strong>. It can read 50 pages and return one paragraph, so the lead never
          drowns in raw material.
        </InfoCard>
        <InfoCard icon="⚡" title="Parallelism" color="blue">
          Independent sub-tasks run <strong>at the same time</strong>. Ten searches in parallel take as long as the slowest one, not the sum.
        </InfoCard>
        <InfoCard icon="🎓" title="Specialisation" color="orange">
          Different prompts, tools and even models per role — a cheap model for bulk reading, a strong one for judgment, a tiny tool set each.
        </InfoCard>
      </CardGrid>
      <Figure caption="Context isolation, visualised: one agent stuffing everything into one window versus sub-agents that each read a lot but return only what matters." title="Why splitting work helps">
        <ContextIsolationScene />
      </Figure>
      <p>
        The key word is <Term tip="Squeezing a lot of material into a short, useful summary. Sub-agents compress what they read so the lead agent only sees the essentials.">compression</Term>: a sub-agent explores widely and hands back the distilled essence.
        Anthropic describes sub-agents as doing exactly this — exploring different aspects of a question at once, then condensing the most
        important tokens for the lead.
      </p>
      <Callout type="analogy" title="A restaurant kitchen brigade">
        The head chef doesn’t chop onions. Line cooks each own a station (grill, sauce, pastry) and hand finished components to the pass, where
        the head chef assembles and checks every plate. Stations work in parallel; the head chef keeps the big picture. But a kitchen only works
        because <em>everyone follows the same menu</em> — remember that when we get to failure modes.
      </Callout>

      <Section id="evidence-for" emoji="📈">
        The case for: Anthropic’s multi-agent research system
      </Section>
      <p>
        In June 2025 Anthropic published how they built Claude’s Research feature: an <strong>orchestrator–worker</strong> design where a lead
        agent plans and spawns sub-agents that search in parallel. It’s the best public data we have on when multi-agent pays off.
      </p>
      <StatRow
        stats={[
          { value: '+90.2%', label: 'vs single agent', hint: 'Opus 4 lead + Sonnet 4 subagents vs Opus 4 alone, internal research eval' },
          { value: '80%', label: 'of variance', hint: 'explained by token usage alone (BrowseComp)' },
          { value: '~15×', label: 'tokens vs chat', hint: 'single agents use ~4×' },
          { value: 'up to 90%', label: 'less time', hint: 'for complex queries, from parallelism' },
        ]}
      />
      <ResearchSystemFlow />
      <Callout type="research" title="Anthropic — How we built our multi-agent research system (Jun 2025)">
        <p>
          Three factors explained 95% of the performance variance on BrowseComp: token usage (80% on its own), the number of tool calls, and model
          choice. In other words, multi-agent systems work largely because they let you <strong>spend more tokens usefully</strong> — across many
          separate context windows. The same post is blunt that this only makes sense when the task is valuable enough to pay for those tokens.
        </p>
      </Callout>
      <h3>Lessons from that post worth stealing</h3>
      <ul>
        <li>
          <strong>Teach the lead to delegate.</strong> Every sub-agent needs an objective, an output format, guidance on tools and sources, and clear
          task boundaries. Vague briefs (“research the chip shortage”) led to duplicated work.
        </li>
        <li>
          <strong>Scale effort to the query.</strong> Embed rules like “simple fact-finding: 1 agent, 3–10 tool calls; comparisons: 2–4 agents;
          complex research: more”. Early versions spawned 50 sub-agents for simple questions.
        </li>
        <li>
          <strong>Start wide, then narrow</strong> — like a human researcher. Short, broad queries first.
        </li>
        <li>
          <strong>Parallelise twice</strong>: the lead spins up sub-agents in parallel, and each sub-agent calls tools in parallel.
        </li>
        <li>
          <strong>Evaluate end states, not paths</strong>, starting with ~20 real queries and an LLM judge with a rubric, plus human testing.
        </li>
        <li>
          <strong>Deploy carefully.</strong> Agents are long-running and stateful, so they used “rainbow deployments” — shifting traffic gradually
          so running agents aren’t broken mid-task.
        </li>
      </ul>

      <Section id="evidence-against" emoji="🛑">
        The case against: “Don’t build multi-agents”
      </Section>
      <p>
        The same month, Walden Yan at Cognition (makers of the Devin coding agent) published{' '}
        <a href="https://cognition.ai/blog/dont-build-multi-agents">Don’t Build Multi-Agents</a>. Its argument is about{' '}
        <Term tip="Deciding what information each model call gets to see. Called context engineering: the main job of building reliable agents.">context engineering</Term>, and boils down to two principles:
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="1️⃣" title="Share context — full traces, not just messages" color="blue">
          A sub-agent given only its task description misses everything the lead learned along the way. Share the whole agent trace.
        </InfoCard>
        <InfoCard icon="2️⃣" title="Actions carry implicit decisions" color="red">
          Every action quietly makes decisions (style, assumptions, interfaces). Parallel agents make <em>conflicting</em> decisions, and
          conflicting decisions produce bad results.
        </InfoCard>
      </CardGrid>
      <ChatTrace
        title="The Flappy Bird example (paraphrased from Cognition’s post)"
        messages={[
          { role: 'user', content: 'Build a Flappy Bird clone.' },
          { role: 'assistant', name: 'lead', content: 'Splitting it: sub-agent 1 builds the background with green pipes; sub-agent 2 builds the bird.' },
          { role: 'tool_result', name: 'sub-agent 1', content: 'Done: a scrolling background… that looks like Super Mario Bros.' },
          { role: 'tool_result', name: 'sub-agent 2', content: 'Done: a bird… that doesn’t look like a game sprite and moves nothing like Flappy Bird’s bird.' },
          { role: 'error', content: 'The lead now has to merge two parts built on incompatible, never-discussed assumptions.' },
        ]}
      />
      <p>
        Their recommendation: by default, use a <strong>single-threaded, linear agent</strong>, where context is continuous. For very long
        tasks, add a model that compresses history into key decisions and events rather than splitting the work across agents.
      </p>
      <Callout type="tip" title="Both posts are right — about different tasks">
        Research is <strong>read-heavy and parallel</strong>: sub-agents gather facts that rarely conflict, and the lead merges them. Coding is{' '}
        <strong>write-heavy and coupled</strong>: every edit constrains the next one. Anthropic’s post itself notes that tasks requiring all agents
        to share the same context, or with many dependencies between agents, are a poor fit today — most coding tasks among them. A useful rule
        that both camps converge on: <em>let many agents read and think; let one agent write.</em> Cognition’s own 2026 follow-up,{' '}
        <a href="https://cognition.ai/blog/multi-agents-working">Multi-Agents: What’s Actually Working</a>, lands in a similar place — agents
        contributing intelligence while writes stay single-threaded.
      </Callout>

      <Quiz
        question="Which task is the BEST fit for a parallel multi-agent design?"
        options={[
          { text: 'Refactor one tightly coupled module across 6 files', why: 'Writes depend on each other — parallel agents will make conflicting decisions. Use one agent.' },
          { text: 'Compare the pricing, features and reviews of 8 competitor products', correct: true, why: 'Eight independent, read-heavy sub-tasks whose results rarely conflict. Classic fan-out.' },
          { text: 'Answer “what is the capital of Peru?”', why: 'One call. Spinning up agents here just burns tokens.' },
          { text: 'Write a single 500-word email in a consistent voice', why: 'Small, coupled, and style-sensitive. One agent (maybe with an evaluator) is better.' },
        ]}
      />

      <Section id="failures" emoji="💥">
        Why multi-agent systems fail: the MAST taxonomy
      </Section>
      <p>
        Researchers at UC Berkeley and collaborators asked the obvious question in{' '}
        <a href="https://arxiv.org/abs/2503.13657">Why Do Multi-Agent LLM Systems Fail?</a> (Cemri et al., 2025). They built{' '}
        <strong>MAST</strong>, the Multi-Agent System failure Taxonomy, from expert analysis of real traces (inter-annotator agreement κ = 0.88),
        then annotated <strong>1,600+ traces across 7 popular frameworks</strong>. They found <strong>14 failure modes</strong> in{' '}
        <strong>3 categories</strong>:
      </p>
      <CompareTable
        columns={['Category', 'Failure modes (frequency in their data)', 'In plain English']}
        rows={[
          [
            <strong>🏗️ System design issues</strong>,
            'Disobey task spec (11.8%) · disobey role spec (1.5%) · step repetition (15.7%) · loss of conversation history (2.8%) · unaware of termination conditions (12.4%)',
            'The setup was flawed: vague specs, fuzzy roles, no clear “done”.',
          ],
          [
            <strong>🗣️ Inter-agent misalignment</strong>,
            'Conversation reset (2.2%) · fail to ask for clarification (6.8%) · task derailment (7.4%) · information withholding (0.85%) · ignored other agent’s input (1.9%) · reasoning–action mismatch (13.2%)',
            'Agents talk past each other, hide info, wander off, or say one thing and do another.',
          ],
          [
            <strong>✅ Task verification</strong>,
            'Premature termination (6.2%) · no or incomplete verification (8.2%) · incorrect verification (9.1%)',
            'Nobody properly checks the result — or the checker is wrong.',
          ],
        ]}
        caption="Source: Cemri et al., arXiv 2503.13657 (v3, Oct 2025). Percentages are per failure mode across their annotated traces."
      />
      <p>
        The most sobering finding: simple fixes help, but not enough. Better role specifications gave about +9.4% task success in one case study;
        adding a high-level verification step gave +15.6% — the best they saw — and success rates still stayed low. Their conclusion is that many
        failures are <strong>system design</strong> problems, not just “the model isn’t smart enough yet”.
      </p>
      <Callout type="warn" title="Multi-agent ≠ automatically better">
        The MAST authors note that gains from multi-agent setups over single agents on popular benchmarks are often minimal. If you can’t name the
        specific benefit (isolation, parallelism, specialisation) you’re buying, you’re probably just buying failure modes.
      </Callout>

      <Section id="architectures" emoji="🏛️">
        Six architectures, one picture each
      </Section>
      <p>Almost every multi-agent system is one of these shapes, or a mix:</p>

      <h3>1. Orchestrator–worker (supervisor)</h3>
      <p>
        One <Term tip="The agent that receives the user's task, delegates sub-tasks to other agents, and owns the final answer. Also called orchestrator, manager or lead.">supervisor</Term> delegates to workers (usually as tool calls) and owns the final answer. Workers never talk to the user or
        each other. This is Anthropic’s Research design, LangChain’s “subagents” pattern and the OpenAI Agents SDK’s “agents as tools”.
      </p>
      <Figure caption="Supervisor: central control, workers as tools. The default choice when you do go multi-agent.">
        <SupervisorScene />
      </Figure>

      <h3>2. Hierarchical teams</h3>
      <p>
        Supervisors of supervisors. Useful when one supervisor would need dozens of tools: split into teams, each with its own lead. Powerful,
        but every layer is another game of telephone.
      </p>
      <Figure caption="Hierarchy: a top supervisor manages team leads, who manage workers. Each layer compresses — and can distort.">
        <HierarchyScene />
      </Figure>

      <h3>3. Sequential pipeline (assembly line)</h3>
      <p>
        Agents in a fixed order, each transforming the previous one’s output. It’s really prompt chaining where each step is an agent. Easy to
        reason about; no parallelism.
      </p>
      <Figure caption="Assembly line: researcher → writer → editor. Each station can be tested on its own.">
        <AssemblyLineScene />
      </Figure>

      <h3>4. Handoffs (and swarms)</h3>
      <p>
        Instead of calling a specialist and getting an answer back, an agent <strong>transfers control</strong> — the specialist takes over the
        conversation with the user. In a <Term tip="A decentralised multi-agent setup where any agent can hand off to any other; the system remembers which agent was last active.">swarm</Term>, any agent can hand off to any other.
        Great for customer-facing flows (triage → billing → refunds); weaker when you need one place that owns the whole answer.
      </p>
      <HandoffFlow />

      <h3>5. Network (peer-to-peer)</h3>
      <p>
        Any agent can message any other, deciding for itself who to talk to next. Maximum flexibility, minimum predictability: channels grow as
        n(n−1)/2, and it’s easy to get loops and “who’s in charge?” confusion. Rarely the right choice in production.
      </p>
      <Figure caption="Network: everyone talks to everyone. Fun in demos, hard to debug.">
        <NetworkScene />
      </Figure>

      <h3>6. Debate &amp; critique</h3>
      <p>
        Two or more agents argue or critique each other’s answers, and a judge decides or merges. It’s the evaluator–optimizer pattern with
        separate personas. Useful for high-stakes judgments; expensive, and agents can politely agree on a wrong answer.
      </p>
      <Figure caption="Debate: a proposer, a critic and a judge. Give them different evidence or instructions, or they’ll just agree.">
        <DebateScene />
      </Figure>

      <CompareTable
        columns={['Architecture', 'Who’s in control', 'Best for', 'Watch out for']}
        rows={[
          ['Supervisor', 'One lead agent', 'Research, analysis, fan-out tasks', 'Lead bottleneck; bad briefs'],
          ['Hierarchical', 'Tree of leads', 'Very large tool sets / domains', 'Telephone game, latency'],
          ['Pipeline', 'Your code', 'Content & data processing', 'Errors flow downstream'],
          ['Handoffs / swarm', 'Whoever holds the baton', 'Customer conversations', 'Lost context, ping-pong handoffs'],
          ['Network', 'Nobody (emergent)', 'Simulations, experiments', 'Loops, cost blow-ups'],
          ['Debate', 'A judge', 'High-stakes decisions', 'Groupthink, cost'],
        ]}
      />

      <Section id="frameworks" emoji="🧰">
        What it looks like in real frameworks
      </Section>
      <p>
        The two core moves — <strong>agent-as-tool</strong> (manager stays in charge) and <strong>handoff</strong> (control moves) — show up in
        every framework under different names. The OpenAI Agents SDK has both built in; LangChain v1’s docs present a supervisor that calls
        subagents as tools, with handoffs, skills and routers as alternative patterns.
      </p>
      <CodeTabs
        tabs={[
          { label: 'OpenAI Agents SDK', lang: 'python', title: 'handoffs_and_tools.py', code: openaiCode },
          { label: 'LangChain / LangGraph', lang: 'python', title: 'subagents.py', code: langchainCode },
        ]}
      />
      <Callout type="info" title="Claude’s own building blocks">
        Claude Code and the Claude Agent SDK support <strong>subagents</strong> — separate agents with their own context window, prompt and tool
        permissions that the main agent can delegate to. Claude Managed Agents can also run multi-agent workflows on Anthropic’s infrastructure.
        Same supervisor idea, packaged. More in <PostLink to="frameworks-landscape" />.
      </Callout>

      <h3>Across organisations: the A2A protocol</h3>
      <p>
        What if the other agent belongs to a different company, runs a different framework, and you can’t see its code?{' '}
        <a href="https://a2a-protocol.org">A2A (Agent2Agent)</a>, launched by Google in April 2025 and now developed as an open project under the
        Linux Foundation, is a standard for agents to discover each other and collaborate as opaque services. An agent publishes an{' '}
        <Term tip="A JSON document describing an agent: name, description, endpoint URL, capabilities (e.g. streaming) and skills. Clients fetch it to discover what the agent can do.">Agent Card</Term>; clients send it messages and track
        long-running <strong>tasks</strong> (submitted → working → input-required → completed/failed), which produce <strong>artifacts</strong>.
        The spec reached v1.0, with JSON-RPC, gRPC and HTTP+JSON bindings and SSE streaming.
      </p>
      <CodeBlock lang="json" title="/.well-known/agent-card.json (simplified)" code={agentCardJson} />
      <CompareTable
        columns={['', 'MCP', 'A2A']}
        rows={[
          ['Connects…', 'an agent ↔ its tools & data', 'an agent ↔ another agent'],
          ['The other side is…', 'a transparent tool with a schema', 'an opaque peer with its own reasoning'],
          ['Typical unit', 'a tool call', 'a task (can be long-running, multi-turn)'],
          ['Analogy', 'a power socket for appliances', 'a phone line between companies'],
        ]}
        caption="Complementary, not competing: an A2A agent often uses MCP internally for its own tools. See Tools, function calling & MCP for MCP."
      />

      <Section id="state-and-context" emoji="📦">
        Sharing state &amp; passing context
      </Section>
      <p>Agents need to know what the others did. There are two basic ways to wire that up:</p>
      <Tabs
        tabs={[
          {
            label: '🗄️ Shared state (blackboard)',
            content: (
              <>
                <p>
                  Everyone reads and writes one store: a plan, notes, a file system, a graph state object (LangGraph’s model). Easy to inspect and
                  resume; risky when two agents overwrite each other. Use clear ownership: each agent writes its own keys or files.
                </p>
                <SharedStateScene />
              </>
            ),
          },
          {
            label: '✉️ Message passing',
            content: (
              <>
                <p>
                  Each agent keeps a private context and sends explicit messages (briefs in, findings out). Clean isolation and easy parallelism;
                  but anything not written in the message is lost — Cognition’s critique in one sentence.
                </p>
                <MessagePassingScene />
              </>
            ),
          },
        ]}
      />
      <h3>What to put in a hand-over</h3>
      <Steps>
        <Step title="The goal behind the task">Not just “find X” but why: what the lead will do with it.</Step>
        <Step title="Decisions already made">Constraints, chosen approaches, style, interfaces — the “implicit decisions” that otherwise get re-made differently.</Step>
        <Step title="An output format">Exact structure, length limit, and “say what you couldn’t verify”.</Step>
        <Step title="Boundaries">What is out of scope, so two workers don’t do the same thing.</Step>
        <Step title="Where to put big outputs">
          Large artifacts (code, data, reports) go to a file or store; pass a <em>reference</em> back. Anthropic notes sub-agents writing outputs
          to a filesystem avoids a “game of telephone” through the lead.
        </Step>
      </Steps>

      <Section id="cost" emoji="💸">
        The bill
      </Section>
      <ChartCard title="Tokens used, relative to a chat interaction" subtitle="Anthropic’s reported averages (Jun 2025): agents ≈ 4×, multi-agent systems ≈ 15×">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={tokenData}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="name" {...axisProps} />
            <YAxis {...axisProps} unit="×" />
            <Tooltip {...tooltipProps} formatter={(v) => [`${v}× chat`, 'tokens']} />
            <Bar dataKey="tokens" radius={[4, 4, 0, 0]}>
              {tokenData.map((_, i) => (
                <Cell key={i} fill={SERIES[i]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>
        Why so much? Every agent re-reads its own system prompt, tool definitions and growing history on every step; the lead re-reads every
        worker’s findings; and parallel workers often overlap. Ways to keep it sane:
      </p>
      <ul>
        <li>
          <strong>Cheaper workers.</strong> Strong model for the lead (planning, synthesis), cheaper model for reading-heavy workers.
        </li>
        <li>
          <strong>Effort scaling</strong> in the lead’s prompt, so simple questions don’t spawn a team.
        </li>
        <li>
          <strong>Hard budgets</strong>: max workers, max tool calls per worker, timeouts, and a total token cap.
        </li>
        <li>
          <strong>Prompt caching</strong> for the shared system prompt and tool definitions each worker re-sends.
        </li>
      </ul>
      <Callout type="pro" title="Pattern matters even inside “multi-agent”">
        LangChain’s multi-agent docs compare patterns on the same tasks: for a multi-domain question, their subagents (supervisor) pattern used
        about 9K tokens in 5 calls, while a handoffs design took 7+ calls and 14K+ tokens because it runs sequentially — but on a repeated request,
        stateful handoffs saved 40–50% of calls. Measure on <em>your</em> traffic.
      </Callout>

      <Section id="code" emoji="🐍">
        Build it: a framework-free orchestrator
      </Section>
      <p>
        Here’s the whole supervisor pattern in ~80 lines of Python: a lead plans with structured output, workers run{' '}
        <strong>in parallel</strong> with <code>asyncio.gather</code> (each with its own context and a web-search tool), and the lead
        synthesises. Every reliability lesson from this chapter is a line of code:
      </p>
      <CodeBlock title="orchestrator.py" code={orchestratorCode} highlight={[26, 27, 28, 54, 59, 60, 67, 71, 72, 75, 76]} />
      <ul>
        <li>
          <strong>Planner briefs</strong> carry an objective, an output format and an <em>out-of-scope</em> line, straight from the
          delegation lessons.
        </li>
        <li>
          <strong>Structured output</strong> (<code>output_config.format</code>) guarantees the plan is valid JSON — no brittle parsing.
        </li>
        <li>
          <strong>A semaphore</strong> caps concurrency, and <code>wait_for</code> puts a time limit on each worker.
        </li>
        <li>
          <strong>Failures are data</strong>: a crashed worker returns <code>ok="False"</code> and the synthesiser is told to report the gap
          instead of the whole run dying.
        </li>
        <li>
          <strong>Token accounting</strong> across all agents, so you see the real cost of every answer.
        </li>
      </ul>
      <Reveal title="Go deeper: making it production-grade">
        <ul>
          <li>Give workers a proper tool loop (chapter 9’s agent) instead of a single call with server-side search.</li>
          <li>Let the lead run multiple rounds: after reading findings, it may spawn follow-up workers for gaps.</li>
          <li>Persist the plan and findings to a store so a crash can resume rather than restart.</li>
          <li>Trace every agent with a shared trace ID so you can see the whole tree in your observability tool.</li>
          <li>Add a verification step (a citation checker or tests) — the single most effective fix in the MAST study.</li>
        </ul>
      </Reveal>

      <Section id="mitigations" emoji="🩹">
        Failure modes &amp; mitigations
      </Section>
      <CompareTable
        columns={['Symptom', 'Likely cause', 'Mitigation']}
        rows={[
          ['Two workers did the same research', 'Vague briefs, no boundaries', 'Out-of-scope line in every brief; lead checks plan for overlap'],
          ['Parts don’t fit together', 'Conflicting implicit decisions', 'Share decisions & full context; one agent owns all writes'],
          ['Endless back-and-forth', 'No termination condition', 'Max rounds/steps, explicit “done” criteria, budgets'],
          ['50 agents for a simple question', 'No effort scaling', 'Rules in the lead prompt; cap worker count in code'],
          ['Confident but wrong answer', 'No / weak verification', 'Independent verifier: tests, citation checks, LLM judge with rubric'],
          ['Lead forgot the plan', 'Context overflow on long runs', 'Write the plan to memory; summarise completed phases'],
          ['Ping-pong handoffs', 'Overlapping agent responsibilities', 'Crisp handoff descriptions; limit handoff depth'],
          ['Costs explode', 'Re-sent context × many agents', 'Cheaper workers, caching, token caps, fewer agents'],
        ]}
      />

      <Section id="checklist" emoji="✅">
        Decision checklist: should this be multi-agent?
      </Section>
      <p>Answer honestly. You want mostly “yes” before you add a second agent:</p>
      <Steps>
        <Step title="Does a single agent with good tools fail on this — measurably?">
          Build the single-agent baseline first and evaluate it. No baseline, no multi-agent.
        </Step>
        <Step title="Is the work naturally parallel and read-heavy?">Independent sub-questions, many sources, results that rarely conflict.</Step>
        <Step title="Does the material overflow one context window?">If one agent can hold everything comfortably, isolation buys little.</Step>
        <Step title="Is the task valuable enough for ~15× the tokens?">Research reports, due diligence, big analyses: maybe. A chat reply: no.</Step>
        <Step title="Can you write clear briefs and boundaries?">If you can’t explain the split to a human team, agents won’t manage either.</Step>
        <Step title="Do you have a verifier and budgets?">Tests, citation checks or a judge, plus caps on agents, steps, time and tokens.</Step>
        <Step title="Will one agent own the final writes?">Many readers, one writer. Avoid parallel agents editing the same artifact.</Step>
      </Steps>

      <Quiz
        question="Your multi-agent coding system often produces modules that don’t fit together. According to Cognition’s principles, what’s the most likely root cause?"
        options={[
          { text: 'The model isn’t smart enough', why: 'Possible, but the MAST study and Cognition both point to system design first.' },
          { text: 'Sub-agents made conflicting implicit decisions because they didn’t share full context', correct: true, why: 'Yes — actions carry implicit decisions. Share full traces, or let one agent do the writing.' },
          { text: 'Too few agents', why: 'More agents usually means more conflicting decisions, not fewer.' },
          { text: 'The temperature is too high', why: 'Randomness isn’t the issue; missing shared context is.' },
        ]}
      />

      <KeyTakeaways
        items={[
          'Multi-agent systems buy three things: context isolation, parallelism and specialisation. If you can’t name which one you need, use one agent.',
          'Anthropic’s research system beat a single agent by 90.2% on their eval — largely by spending more tokens usefully (≈15× chat).',
          'Cognition’s counterpoint: share full context, because actions carry implicit decisions. Parallel writers conflict; let many agents read, one agent write.',
          'MAST: 14 failure modes in 3 groups — system design, inter-agent misalignment, task verification. Verification steps are the biggest single fix.',
          'Architectures: supervisor, hierarchical, pipeline, handoffs/swarm, network, debate. The supervisor (agents-as-tools) is the sensible default.',
          'MCP connects agents to tools; A2A connects agents to other agents across organisations.',
          'Always: precise briefs, effort scaling, budgets, a verifier, and token accounting across every agent.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://www.anthropic.com/engineering/multi-agent-research-system">Anthropic — How we built our multi-agent research system</a>{' '}
          (Jun 2025)
        </li>
        <li>
          <a href="https://cognition.ai/blog/dont-build-multi-agents">Cognition — Don’t Build Multi-Agents</a> (Jun 2025) and{' '}
          <a href="https://cognition.ai/blog/multi-agents-working">Multi-Agents: What’s Actually Working</a> (2026)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2503.13657">Cemri et al. — Why Do Multi-Agent LLM Systems Fail?</a> (MAST taxonomy)
        </li>
        <li>
          <a href="https://openai.github.io/openai-agents-python/multi_agent/">OpenAI Agents SDK — Orchestrating multiple agents</a> and{' '}
          <a href="https://openai.github.io/openai-agents-python/handoffs/">Handoffs</a>
        </li>
        <li>
          <a href="https://docs.langchain.com/oss/python/langchain/multi-agent">LangChain — Multi-agent patterns</a> (subagents, handoffs, skills,
          router) and <a href="https://github.com/langchain-ai/langgraph-supervisor-py">langgraph-supervisor</a> /{' '}
          <a href="https://github.com/langchain-ai/langgraph-swarm-py">langgraph-swarm</a>
        </li>
        <li>
          <a href="https://a2a-protocol.org/latest/specification/">A2A protocol specification</a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/building-effective-agents">Anthropic — Building effective agents</a> (orchestrator–workers)
        </li>
      </ul>

      <p>
        Next up: <PostLink to="computer-use-agents" /> — agents that leave the API world behind and operate screens, browsers and apps the way people do.
      </p>
    </>
  )
}
