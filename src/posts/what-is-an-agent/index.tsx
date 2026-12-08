import {
  Callout,
  CardGrid,
  ChatTrace,
  CompareTable,
  InfoCard,
  KeyTakeaways,
  Lead,
  PostLink,
  Quiz,
  Reveal,
  Section,
  StatRow,
  Term,
} from '@/kit'
import { AutonomyLadder, CodingAgentScene, PerceiveActScene, WorkflowVsAgentScene } from './scenes'
import { DecisionTree, Timeline } from './widgets'

export default function Post() {
  return (
    <>
      <Lead>
        “Agent” is the most hyped word in tech right now — and one of the most confusing. In this chapter we’ll pin down what an AI agent actually is, how
        it differs from a chatbot or a workflow, what agents are (and aren’t) good at, and when you should <em>not</em> build one.
      </Lead>
      <p>
        Spoiler: the core idea is surprisingly small. An agent is an LLM that can <strong>take actions</strong>, <strong>see what happened</strong>, and{' '}
        <strong>decide what to do next</strong> — in a loop — until a goal is reached. Everything else is detail. Let’s unpack it. 🧳
      </p>

      <Section id="definitions" emoji="🧭">
        So… what is an agent?
      </Section>
      <p>
        Smart people define “agent” slightly differently. That’s fine — the definitions overlap a lot. Here are the four you’ll hear most, from classic AI
        textbooks to today’s AI labs:
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="📘" title="The textbook (Russell & Norvig)" color="blue">
          “An agent is anything that can be viewed as <strong>perceiving its environment through sensors</strong> and <strong>acting upon that environment
          through actuators</strong>.” — <em>Artificial Intelligence: A Modern Approach</em>. A thermostat qualifies!
        </InfoCard>
        <InfoCard icon="🟣" title="Anthropic (Dec 2024)" color="accent">
          Agents are “systems where LLMs <strong>dynamically direct their own processes and tool usage</strong>, maintaining control over how they accomplish
          tasks.” Their shorter version: “LLMs autonomously using tools in a loop.”
        </InfoCard>
        <InfoCard icon="🟢" title="OpenAI (2025 practical guide)" color="green">
          “Agents are systems that <strong>independently accomplish tasks on your behalf</strong>.” The LLM manages the workflow, can recognise when it’s done
          or correct itself, and picks tools — within clear guardrails.
        </InfoCard>
        <InfoCard icon="✍️" title="Simon Willison (Sep 2025)" color="orange">
          “An LLM agent <strong>runs tools in a loop to achieve a goal</strong>.” Short, practical — and the one many engineers have converged on.
        </InfoCard>
      </CardGrid>
      <PerceiveActScene />
      <p>
        Put them together and you get our working definition for the rest of these notes:
      </p>
      <Callout type="info" title="Our working definition">
        <p>
          An <strong>AI agent</strong> is a system in which an <strong>LLM</strong>, given a <strong>goal</strong>, repeatedly chooses and uses{' '}
          <strong>tools</strong> to act on an <strong>environment</strong>, observes the results, and decides its next step — in a <strong>loop</strong> that
          ends when the goal is met or a <strong>budget</strong> runs out.
        </p>
      </Callout>
      <Callout type="eli5">
        <p>
          A chatbot is a <strong>very smart pen pal</strong>: you write, it writes back. An agent is a <strong>very smart intern with a laptop</strong>: you give
          it a job (“book our team dinner”), and it goes off, searches, checks the calendar, tries a restaurant, notices it’s full, tries another, books it, and
          comes back to say “done ✅”.
        </p>
      </Callout>
      <p>
        Three words carry the weight: <strong>tools</strong> (it can do things, not just say things), <strong>loop</strong> (it can take many steps), and{' '}
        <strong>decides</strong> (the model, not your code, picks the next step). Remove any of the three and you have something else.
      </p>

      <Section id="workflows-vs-agents" emoji="🔀">
        Workflows vs agents: who holds the steering wheel?
      </Section>
      <p>
        Anthropic’s widely-cited essay{' '}
        <a href="https://www.anthropic.com/engineering/building-effective-agents" target="_blank" rel="noreferrer">
          Building effective agents
        </a>{' '}
        draws the most useful line in the whole field. Both kinds of system are “agentic”, but:
      </p>
      <ul>
        <li>
          <Term tip="A system where LLMs and tools are orchestrated through predefined code paths. Your code decides the order of steps.">Workflows</Term> are
          systems where LLMs and tools are orchestrated through <strong>predefined code paths</strong>. Your code is the boss.
        </li>
        <li>
          <Term tip="A system where the LLM dynamically decides which steps to take and which tools to use, in a loop.">Agents</Term> are systems where the{' '}
          <strong>LLM dynamically directs its own process</strong> and tool usage. The model is the boss.
        </li>
      </ul>
      <WorkflowVsAgentScene />
      <CompareTable
        columns={['', 'Workflow', 'Agent']}
        highlightCol={2}
        rows={[
          ['Who decides the next step?', 'Your code (if/else, fixed order)', 'The LLM, based on what it observes'],
          ['Number of steps', 'Known in advance', 'Unknown — could be 2 or 200'],
          ['Predictability', 'High — same path each time', 'Lower — creative, sometimes surprising'],
          ['Cost & latency', 'Bounded, easy to estimate', 'Variable; needs budgets'],
          ['Debugging', 'Easy — inspect each box', 'Harder — read the trajectory (trace)'],
          ['Best for', 'Well-understood, repeatable tasks', 'Open-ended tasks you can’t script'],
          ['Example', 'Invoice → extract fields → validate → post to ERP', '“Fix the failing test in this repo”'],
        ]}
      />
      <Callout type="analogy" title="Real-world analogy: a recipe vs a chef">
        <p>
          A <strong>workflow</strong> is a recipe card: step 1, step 2, step 3 — anyone can follow it and the result is consistent. An <strong>agent</strong>{' '}
          is a chef you tell “make something nice for six people, one is vegan”. The chef opens the fridge, improvises, tastes, adjusts. Far more flexible — but
          you can’t predict exactly what (or how long) you’ll get.
        </p>
      </Callout>
      <p>
        Neither is “better”. In practice, most production systems are <strong>workflows with agentic pockets</strong>: predictable code where possible, an
        agent loop only for the genuinely open-ended part. We’ll meet the standard workflow patterns (prompt chaining, routing, parallelisation,
        orchestrator-workers, evaluator-optimiser) in <PostLink to="agent-patterns" />.
      </p>

      <Section id="autonomy-ladder" emoji="🪜">
        The autonomy ladder
      </Section>
      <p>
        It helps to picture AI systems on a ladder. Each rung hands a bit more control from your code to the model. Higher isn’t better — it’s just{' '}
        <em>more autonomous</em> (and more expensive, slower and riskier). Climb it step by step:
      </p>
      <AutonomyLadder />
      <p>
        A useful habit: when someone says “we’re building an agent”, ask <strong>which rung</strong>. Very often the right answer is rung 2, 3 or 4 — and
        that’s great news, because lower rungs are cheaper, faster and far easier to test.
      </p>
      <Quiz
        question="A support bot always (1) looks up the customer’s order, (2) retrieves the relevant policy, (3) drafts a reply, (4) runs a tone check — in that order, every time. What is it?"
        options={[
          { text: 'An autonomous agent', why: 'The model never decides the steps — the order is fixed in code.' },
          { text: 'A workflow', correct: true, why: 'Right! A predefined code path with LLM calls inside each step. Predictable and easy to test — often the best choice.' },
          { text: 'A multi-agent system', why: 'There’s only one fixed pipeline, no agents delegating to each other.' },
        ]}
      />

      <Section id="good-and-bad" emoji="⚖️">
        What agents are good (and bad) at
      </Section>
      <p>Agents shine and stumble in fairly predictable places. Here’s the honest late-2026 scorecard:</p>
      <CardGrid cols={2}>
        <InfoCard icon="💪" title="Great at" color="green">
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li>Tasks with <strong>clear success checks</strong> (tests pass, form submitted, numbers reconcile)</li>
            <li><strong>Open-ended exploration</strong>: debugging, research, data digging</li>
            <li>Gluing together <strong>many tools/APIs</strong> in a new order each time</li>
            <li>Tireless, parallel <strong>grunt work</strong>: migrations, triage, first drafts</li>
            <li>Recovering from small errors by <strong>reading feedback</strong> and retrying</li>
          </ul>
        </InfoCard>
        <InfoCard icon="🤕" title="Still bad at" color="red">
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li><strong>Long tasks with no feedback</strong> — errors compound silently</li>
            <li><strong>Ambiguous goals</strong> and unstated preferences (“make it nice”)</li>
            <li>Being <strong>reliable</strong> 99.9% of the time — great on average ≠ great every time</li>
            <li>Resisting <strong>prompt injection</strong> hidden in web pages, emails and files</li>
            <li>Knowing <strong>when to stop</strong> or ask a human; judgment-heavy calls</li>
          </ul>
        </InfoCard>
      </CardGrid>
      <Callout type="warn" title="The maths of compounding errors">
        <p>
          If each step of a task succeeds 95% of the time, a 20-step task succeeds only 0.95<sup>20</sup> ≈ <strong>36%</strong> of the time. That’s why great
          agents lean on <strong>feedback from the environment</strong> (tests, validations, tool errors) to catch mistakes at each step instead of drifting.
        </p>
      </Callout>
      <StatRow
        stats={[
          { value: '~4×', label: 'tokens vs a chat', hint: 'single agent (Anthropic, 2025)' },
          { value: '~15×', label: 'tokens vs a chat', hint: 'multi-agent research system' },
          { value: '~3.6 mo', label: 'task-length doubling', hint: 'METR time-horizon trend, Nov 2026' },
          { value: '36%', label: '20-step success', hint: 'if every step is 95% reliable' },
        ]}
      />
      <p>
        Those first two numbers come from Anthropic’s write-up of its multi-agent Research feature: agents typically used about 4× more tokens than chat, and
        multi-agent systems about 15×. The third is from METR, which measures how long a task (in human-expert time) models can complete; its November 2026
        update estimates that this “time horizon” has been doubling roughly every 3.6 months, with the latest frontier models in the range of a day or more of
        expert work on its task suite — with very wide error bars.
      </p>

      <Section id="real-examples" emoji="🌍">
        Real agents in the wild
      </Section>
      <p>Agents went from demos to daily tools remarkably quickly. The big four categories you’ll run into:</p>
      <CardGrid cols={2}>
        <InfoCard icon="👩‍💻" title="Coding agents" color="accent">
          <strong>Claude Code</strong>, OpenAI <strong>Codex</strong>, <strong>Cursor</strong> (renamed <em>Grok Build</em> after SpaceX acquired it in 2026),
          GitHub Copilot’s coding agent. They read your repo, edit files, run tests and open pull requests. The clearest agent success story — because code has
          tests, a built-in feedback signal.
        </InfoCard>
        <InfoCard icon="🎧" title="Customer support" color="orange">
          Agents that look up orders, check policies, issue refunds within limits, and hand off to humans. Typically built as a workflow with an agentic core,
          strict tool permissions and escalation rules.
        </InfoCard>
        <InfoCard icon="🔬" title="Deep research" color="blue">
          ChatGPT deep research, Claude Research, Gemini Deep Research: they plan, run dozens of searches (often with parallel sub-agents), read sources and
          write a cited report in minutes.
        </InfoCard>
        <InfoCard icon="🖱️" title="Computer-use & browser agents" color="aqua">
          Agents that see screenshots and control a mouse, keyboard or browser: Anthropic’s computer use and Claude in Chrome, OpenAI’s ChatGPT agent and Atlas
          browser. Powerful for legacy apps with no API — and the most exposed to prompt injection.
        </InfoCard>
      </CardGrid>
      <CodingAgentScene />

      <Section id="when-not-to" emoji="🚦">
        When NOT to build an agent
      </Section>
      <p>
        This might be the most valuable section in the chapter. Anthropic’s advice is blunt: find “the simplest solution possible, and only increase complexity
        when needed.” Agents trade <strong>latency and cost</strong> for <strong>flexibility</strong> — make sure you actually need the flexibility. Walk
        through the questions with a real project in mind:
      </p>
      <DecisionTree />
      <Callout type="pro" title="Red flags that you don’t need an agent">
        <ul>
          <li>You can write the steps as a bullet list and they never change → workflow.</li>
          <li>The answer must be identical every time (compliance, finance) → deterministic code + LLM for narrow steps.</li>
          <li>A wrong action is expensive and irreversible (payments, deleting data) and you can’t add approval → don’t let a model drive.</li>
          <li>Users expect an answer in under a second → single call, maybe a small model.</li>
        </ul>
      </Callout>

      <Section id="history" emoji="📜">
        A short history of agents
      </Section>
      <p>
        The idea of software agents is decades old. What changed is that LLMs became good enough to be the “brain”. Here’s how we got from a 2022 research
        paper to agents that ship real code every day:
      </p>
      <Timeline
        items={[
          {
            date: '1995',
            icon: '📘',
            color: '#6b6878',
            title: 'Russell & Norvig: AI as the study of agents',
            body: 'Artificial Intelligence: A Modern Approach frames the whole field around agents that perceive and act. The vocabulary sticks.',
          },
          {
            date: 'Oct 2022',
            icon: '🧪',
            color: '#257de0',
            title: 'ReAct: Reason + Act',
            href: 'https://arxiv.org/abs/2210.03629',
            body: 'Yao et al. show that letting an LLM interleave thoughts (“I should search for X”) with actions (search[X]) and observations beats reasoning or acting alone. The blueprint for nearly every agent loop since.',
          },
          {
            date: 'Nov 2022',
            icon: '💬',
            color: '#00b894',
            title: 'ChatGPT launches',
            body: 'LLMs go mainstream. Everyone starts wondering what happens if you let them do things, not just chat.',
          },
          {
            date: 'Mar 2023',
            icon: '🌀',
            color: '#f47230',
            title: 'AutoGPT & BabyAGI go viral',
            href: 'https://github.com/Significant-Gravitas/AutoGPT',
            body: '“Give GPT-4 a goal and let it loop forever.” Wildly popular demos — and a lesson: without good tools, feedback and limits, agents wander, loop and burn money.',
          },
          {
            date: 'Jun 2023',
            icon: '🔧',
            color: '#6a4ce2',
            title: 'Function calling + “LLM Powered Autonomous Agents”',
            href: 'https://lilianweng.github.io/posts/2023-06-23-agent/',
            body: 'OpenAI adds structured function calling to its API, making tool use reliable. Lilian Weng’s essay maps the field: agent = LLM + planning + memory + tool use.',
          },
          {
            date: 'Oct 2024',
            icon: '🖱️',
            color: '#00b894',
            title: 'Claude computer use',
            body: 'Anthropic ships a model that operates a computer from screenshots — moving the mouse, clicking, typing.',
          },
          {
            date: 'Nov 2024',
            icon: '🔌',
            color: '#257de0',
            title: 'Model Context Protocol (MCP)',
            href: 'https://www.anthropic.com/news/model-context-protocol',
            body: 'Anthropic open-sources a standard way to plug tools and data sources into any AI app — “USB-C for AI”. It is adopted across the industry within months.',
          },
          {
            date: 'Dec 2024',
            icon: '📝',
            color: '#6a4ce2',
            title: '“Building effective agents”',
            href: 'https://www.anthropic.com/engineering/building-effective-agents',
            body: 'Anthropic’s essay separates workflows from agents and argues for simple, composable patterns over heavy frameworks.',
          },
          {
            date: '2025',
            icon: '🚀',
            color: '#f47230',
            title: '“The year of agents”',
            body: (
              <>
                OpenAI Operator (Jan), Responses API + Agents SDK (Mar); Google’s A2A agent-to-agent protocol (Apr); Claude Code goes GA and OpenAI launches Codex
                (May); ChatGPT agent (Jul); the Claude Agent SDK and “context engineering” (Sep). In December, MCP, OpenAI’s AGENTS.md and Block’s goose become
                founding projects of the Linux Foundation’s new <strong>Agentic AI Foundation</strong>.
              </>
            ),
          },
          {
            date: '2026',
            icon: '🏗️',
            color: '#008a17',
            title: 'Agents become infrastructure',
            body: (
              <>
                Hosted agent platforms arrive (e.g. <strong>Claude Managed Agents</strong>, public beta in April: the provider runs the loop, sandbox and session
                state). MCP’s 2026-07-28 spec revision redesigns the protocol around stateless requests, and Google’s A2A joins MCP under the Agentic AI
                Foundation. Coding agents become an everyday tool for professional developers.
              </>
            ),
          },
          {
            date: 'Nov 2026',
            icon: '📈',
            color: '#ec4647',
            title: 'METR: day-long tasks within reach',
            href: 'https://metr.org/blog/2026-11-20-q4-2026-capability-update/',
            body: 'METR estimates frontier models (e.g. GPT-6 Astra, Claude Opus 5.5) at a ~40-hour 50% time horizon on its suites — with huge error bars — and a doubling time of ~3.6 months.',
          },
        ]}
      />
      <h3>Where things stand (December 2026)</h3>
      <ul>
        <li>
          <strong>Capability is no longer the main bottleneck for many tasks</strong> — reliability, security and cost are. Models can run for hours, but the
          “80% success” horizon is far shorter than the “50%” one.
        </li>
        <li>
          <strong>The plumbing is standardised.</strong> MCP for tools, A2A for agent-to-agent, AGENTS.md-style files for instructions, and mature SDKs from
          every lab (<PostLink to="frameworks-landscape" />).
        </li>
        <li>
          <strong>Coding is the killer app</strong>; support, research and back-office automation follow. Fully autonomous “do my whole job” agents remain rare
          — most successful deployments keep a human in the loop for risky actions.
        </li>
        <li>
          <strong>Adoption is real but uneven.</strong> Surveys disagree wildly on how many companies have agents in production; treat big numbers with
          caution and measure your own results (<PostLink to="evaluation" />).
        </li>
      </ul>

      <Section id="agent-in-action" emoji="🎬">
        Watch an agent work
      </Section>
      <p>
        Time to see the loop in action. Our agent has three tools — <code>search_restaurants</code>, <code>check_availability</code> and{' '}
        <code>book_table</code>. Press <strong>Play all</strong> and notice the rhythm: <em>think → act → observe → think again</em>. Watch especially what
        happens when the first restaurant is full.
      </p>
      <ChatTrace
        title="Agent trace: booking a team dinner"
        messages={[
          { role: 'system', content: 'You are a booking assistant for Acme Ltd. Tools: search_restaurants, check_availability, book_table. Never book for more than 8 people without asking.' },
          { role: 'user', content: 'Book a table for 4 near our King’s Cross office this Friday at 7pm. One of us is vegan.' },
          { role: 'thought', content: 'I need vegan-friendly places near King’s Cross first, then check Friday 19:00 availability.' },
          { role: 'tool_call', name: 'search_restaurants', content: '{ "near": "King’s Cross, London", "dietary": ["vegan"], "limit": 3 }', meta: '410 ms' },
          { role: 'tool_result', name: 'search_restaurants', content: '[ {"id": "r1", "name": "Dishoom", "rating": 4.6}, {"id": "r2", "name": "Mildreds", "rating": 4.5}, {"id": "r3", "name": "Caravan", "rating": 4.3} ]' },
          { role: 'tool_call', name: 'check_availability', content: '{ "restaurant_id": "r1", "date": "2026-12-11", "time": "19:00", "party": 4 }', meta: '220 ms' },
          { role: 'tool_result', name: 'check_availability', content: '{ "available": false, "nearest": ["21:30"] }' },
          { role: 'thought', content: 'Dishoom is full at 7pm and 21:30 is too late. Mildreds is fully vegetarian with vegan options — try it next.' },
          { role: 'tool_call', name: 'check_availability', content: '{ "restaurant_id": "r2", "date": "2026-12-11", "time": "19:00", "party": 4 }', meta: '190 ms' },
          { role: 'tool_result', name: 'check_availability', content: '{ "available": true }' },
          { role: 'guardrail', content: 'Policy check: party size 4 ≤ 8 ✓ — booking allowed without approval' },
          { role: 'tool_call', name: 'book_table', content: '{ "restaurant_id": "r2", "date": "2026-12-11", "time": "19:00", "party": 4, "name": "Acme Ltd" }', meta: '350 ms' },
          { role: 'tool_result', name: 'book_table', content: '{ "confirmation": "MLD-48213" }' },
          { role: 'final', content: 'Done! 🎉 Table for 4 at Mildreds King’s Cross, Friday 11 Dec at 7pm (confirmation MLD-48213). It’s fully vegetarian with lots of vegan dishes. Dishoom was fully booked at 7.' },
        ]}
      />
      <p>Notice the three things that made this an agent rather than a workflow:</p>
      <ol>
        <li>
          <strong>The model chose the tools and their order</strong> — nobody hard-coded “if full, try the next one”.
        </li>
        <li>
          <strong>It reacted to an observation</strong> (Dishoom full) and changed plan.
        </li>
        <li>
          <strong>It decided when it was done</strong> and wrote a final answer — while a <em>guardrail</em> outside the model enforced the business rule.
        </li>
      </ol>
      <Reveal title="Go deeper: what did the code behind this trace look like?">
        <p>
          Surprisingly little. A system prompt, three tool definitions (name + description + JSON schema), and a ~20-line loop: call the model → if it asked for
          tools, run them and send back the results → repeat until it stops asking. We dissect every part of that loop in the next chapter, and build it for
          real in <PostLink to="build-from-scratch" />.
        </p>
      </Reveal>

      <Quiz
        question="Which of these is the strongest sign you should build an agent rather than a workflow?"
        options={[
          { text: 'The task uses an LLM', why: 'Workflows use LLMs too. Using an LLM doesn’t make something an agent.' },
          { text: 'The steps needed vary a lot from case to case and can’t be scripted in advance, and errors can be detected and fixed', correct: true, why: 'Yes — open-ended steps + a feedback signal to recover from mistakes is the agent sweet spot.' },
          { text: 'You want the system to be as predictable as possible', why: 'Predictability is a reason to prefer a workflow.' },
          { text: 'It needs to answer in under a second', why: 'Agents take multiple model calls — usually seconds to minutes.' },
        ]}
      />

      <KeyTakeaways
        items={[
          'An AI agent = an LLM that uses tools in a loop, observing results and deciding its next step, until a goal is met or a budget runs out.',
          'Workflows: your code decides the path. Agents: the model decides. Both are useful; most real systems mix them.',
          'The autonomy ladder: chatbot → RAG bot → tool user → workflow → agent → multi-agent. Climb only as high as you need.',
          'Agents shine with open-ended tasks that have clear feedback (tests, validations); they struggle with ambiguity, long feedback-free tasks, and prompt injection.',
          'Agents cost more (≈4× chat tokens; multi-agent ≈15×) and take longer — always ask whether a single call or a workflow would do.',
          'History in one line: ReAct (2022) → AutoGPT hype (2023) → function calling, MCP, computer use (2023–24) → the year of agents (2025) → agents as infrastructure (2026).',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://www.anthropic.com/engineering/building-effective-agents" target="_blank" rel="noreferrer">Anthropic — Building effective agents (Dec 2024)</a>
        </li>
        <li>
          <a href="https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf" target="_blank" rel="noreferrer">OpenAI — A practical guide to building agents (PDF)</a>
        </li>
        <li>
          <a href="https://simonwillison.net/2025/Sep/18/agents/" target="_blank" rel="noreferrer">Simon Willison — “I think agent may finally have a widely enough agreed upon definition” (Sep 2025)</a>
        </li>
        <li>
          <a href="https://lilianweng.github.io/posts/2023-06-23-agent/" target="_blank" rel="noreferrer">Lilian Weng — LLM Powered Autonomous Agents (Jun 2023)</a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2210.03629" target="_blank" rel="noreferrer">Yao et al. — ReAct: Synergizing Reasoning and Acting in Language Models (2022)</a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/multi-agent-research-system" target="_blank" rel="noreferrer">Anthropic — How we built our multi-agent research system (Jun 2025)</a>
        </li>
        <li>
          <a href="https://metr.org/blog/2026-11-20-q4-2026-capability-update/" target="_blank" rel="noreferrer">METR — Q4 2026 capability update (time horizons)</a>
        </li>
        <li>
          <a href="https://aima.cs.berkeley.edu/" target="_blank" rel="noreferrer">Russell & Norvig — Artificial Intelligence: A Modern Approach</a>
        </li>
      </ul>

      <p>
        <strong>Next up:</strong> we take an agent apart, piece by piece — brain, hands, memory and the loop that ties them together:{' '}
        <PostLink to="anatomy-of-an-agent" />.
      </p>
    </>
  )
}
