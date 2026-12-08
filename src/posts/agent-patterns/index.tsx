import type { ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge,
  Callout,
  CardGrid,
  ChartCard,
  ChatTrace,
  CodeBlock,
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
  Tabs,
  Term,
  axisProps,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'
import {
  augmentedCode,
  chainingCode,
  codeactCode,
  evaluatorCode,
  helperCode,
  hitlCode,
  orchestratorCode,
  parallelCode,
  planCode,
  reactCode,
  reflexionCode,
  routingCode,
  totCode,
} from './code'
import {
  AugmentedScene,
  ChainScene,
  CodeActScene,
  EvaluatorScene,
  HitlScene,
  LadderFlow,
  OrchestratorFlow,
  ParallelScene,
  PlanExecScene,
  ReActFlow,
  ReflexionScene,
  RoutingScene,
  TreeScene,
} from './scenes'

/** "Use it when" + pros / cons, the same shape for every pattern. */
function PatternFacts({ when, pros, cons }: { when: ReactNode; pros: ReactNode[]; cons: ReactNode[] }) {
  return (
    <>
      <p>
        <Badge color="blue">use it when</Badge> {when}
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="👍" title="Pros" color="green">
          <ul className="m-0 list-disc space-y-1 pl-4">
            {pros.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </InfoCard>
        <InfoCard icon="👎" title="Cons" color="red">
          <ul className="m-0 list-disc space-y-1 pl-4">
            {cons.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </InfoCard>
      </CardGrid>
    </>
  )
}

const paperResults = [
  { task: 'Game of 24 (ToT paper)', baseline: 4, pattern: 74 },
  { task: 'HumanEval (Reflexion paper)', baseline: 80, pattern: 91 },
]

export default function Post() {
  return (
    <>
      <Lead>
        Most “agents” in production aren’t free-roaming robots — they’re a handful of well-known <strong>patterns</strong> wired together. Learn
        the dozen shapes in this chapter and you can read any agent architecture diagram, pick the simplest design that works, and explain why.
      </Lead>
      <p>
        Think of patterns like recipes. A chef doesn’t invent a new way to cook for every dish; they combine a few techniques — sauté, roast,
        reduce. Agent engineering is the same. There are two families:
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="🛤️" title="Workflows" color="blue">
          <strong>Your code</strong> decides the steps. LLMs fill in each step. Predictable, testable, cheap. From Anthropic’s{' '}
          <a href="https://www.anthropic.com/engineering/building-effective-agents">Building effective agents</a>.
        </InfoCard>
        <InfoCard icon="🧭" title="Agents" color="accent">
          <strong>The model</strong> decides the steps, in a loop, using tools and feedback. Flexible, but costlier and harder to predict.
        </InfoCard>
      </CardGrid>
      <Callout type="research" title="Anthropic — Building effective agents (Dec 2024)">
        <p>
          “<em>Workflows</em> are systems where LLMs and tools are orchestrated through predefined code paths. <em>Agents</em> … are systems where
          LLMs dynamically direct their own processes and tool usage.” Their headline advice: find the simplest solution possible, and only add
          complexity when it demonstrably improves results.
        </p>
      </Callout>
      <Callout type="eli5">
        A <strong>workflow</strong> is a recipe card: step 1, step 2, step 3. An <strong>agent</strong> is a cook who looks in the fridge, tastes
        as they go and decides what to do next. Recipe cards are boring and reliable. The improvising cook is amazing — when they’re good.
      </Callout>

      <p>
        Every sketch below uses one tiny helper, <code>llm()</code>, so the pattern stays visible. In real code you’d swap in the full agent loop
        from <PostLink to="build-from-scratch" /> wherever a step needs tools.
      </p>
      <CodeBlock title="helper.py — used by every sketch" code={helperCode} />

      {/* ───────────────────────────── WORKFLOWS ───────────────────────────── */}
      <Section id="augmented-llm" emoji="🧱">
        The building block: the augmented LLM
      </Section>
      <p>
        Every pattern is built from one brick: an LLM enhanced with <strong>retrieval</strong> (look things up),{' '}
        <strong>tools</strong> (take actions) and <strong>memory</strong> (remember across turns). The model decides when to search, which tool to
        call and what to keep.
      </p>
      <Figure caption="The augmented LLM: one model call that can search, act and remember. Every other pattern is several of these wired together.">
        <AugmentedScene />
      </Figure>
      <CodeBlock title="augmented.py" code={augmentedCode} />
      <PatternFacts
        when="always — this is the default unit. Make each brick excellent (clear tool descriptions, good retrieval) before adding more bricks."
        pros={['Simple, one request per turn', 'Easy to test and debug', 'Often enough on its own']}
        cons={['One context window for everything', 'No built-in structure for multi-step work']}
      />
      <Callout type="tip">
        A surprising number of “we need an agent” projects are solved by a single augmented call with good retrieval and a well-written prompt.
        Try that first and measure it — it’s your baseline for everything else.
      </Callout>

      <Section id="prompt-chaining" emoji="⛓️">
        Workflow 1 — prompt chaining (with gates)
      </Section>
      <p>
        Split a task into a fixed sequence of steps, where each LLM call works on the previous one’s output. Between steps you can add a{' '}
        <Term tip="A programmatic check between two steps of a chain (length, format, required keywords, schema validation). If it fails, stop or retry instead of passing junk downstream.">gate</Term>: plain code that checks the output is on track before spending more money.
      </p>
      <Figure caption="Outline → gate → draft → translate. The gate is ordinary code: it costs nothing and stops errors from snowballing.">
        <ChainScene />
      </Figure>
      <CodeBlock title="chaining.py" code={chainingCode} highlight={[4, 5, 6]} />
      <PatternFacts
        when="the task decomposes cleanly into fixed subtasks — e.g. outline → draft → polish, or extract → validate → write to DB."
        pros={['Each call is easier, so accuracy goes up', 'Gates catch problems early', 'Every step is individually testable']}
        cons={['Latency adds up (calls run one after another)', 'Rigid: can’t adapt if the input needs a different path']}
      />
      <Callout type="analogy" title="An assembly line">
        Each station does one job well, and quality control between stations pulls bad parts off the line before they’re painted.
      </Callout>

      <Section id="routing" emoji="🧭">
        Workflow 2 — routing
      </Section>
      <p>
        A first, cheap call <strong>classifies</strong> the input; then code sends it to a specialised prompt, tool set or model. Each branch can
        be optimised without hurting the others.
      </p>
      <Figure caption="A small model labels the ticket; each label gets its own prompt and the right-sized model.">
        <RoutingScene />
      </Figure>
      <CodeBlock title="routing.py" code={routingCode} highlight={[1, 2, 3, 4, 5, 6, 7, 16, 17]} />
      <PatternFacts
        when="inputs fall into distinct categories that deserve different handling — support tickets, easy vs hard questions, languages, intents."
        pros={['Specialised prompts beat one giant prompt', 'Big savings: send easy work to small models', 'Branches evolve independently']}
        cons={['A misroute sends the user down the wrong path', 'One more call of latency', 'Needs a sensible fallback route']}
      />

      <Section id="parallelization" emoji="🔀">
        Workflow 3 — parallelization: sectioning &amp; voting
      </Section>
      <p>Run several LLM calls at the same time and combine the results in code. Two flavours:</p>
      <Tabs
        tabs={[
          {
            label: '🧩 Sectioning',
            content: (
              <>
                <p>
                  Split the task into <strong>independent</strong> parts and run them in parallel — e.g. one call checks a pull request for
                  security issues, another for performance, another for missing tests. Also great for guardrails: one call answers the user while
                  another screens the input.
                </p>
                <ParallelScene mode="section" />
              </>
            ),
          },
          {
            label: '🗳️ Voting',
            content: (
              <>
                <p>
                  Run the <strong>same</strong> task several times (or with different prompts) and aggregate — majority vote, or “flag if any
                  reviewer objects”. You trade tokens for confidence.
                </p>
                <ParallelScene mode="vote" />
              </>
            ),
          },
        ]}
      />
      <CodeBlock title="parallel.py" code={parallelCode} highlight={[12, 13, 14, 17, 18, 19]} />
      <PatternFacts
        when="subtasks are independent (speed!), or a decision is important enough to deserve several opinions (confidence)."
        pros={['Wall-clock time ≈ the slowest call, not the sum', 'Focused calls beat one call juggling many concerns', 'Voting smooths out random mistakes']}
        cons={['Costs N× the tokens', 'Watch rate limits when fanning out', 'Voting can’t fix a mistake every sample makes']}
      />

      <Section id="orchestrator-workers" emoji="🎼">
        Workflow 4 — orchestrator–workers
      </Section>
      <p>
        Like sectioning, except nobody knows the subtasks in advance. A central LLM (the{' '}
        <Term tip="The 'manager' LLM that breaks a task into subtasks at run time, delegates them to worker LLMs, and combines their results.">orchestrator</Term>) looks at the input, decides what needs doing, delegates to workers, and synthesises their results.
      </p>
      <OrchestratorFlow />
      <CodeBlock title="orchestrator.py" code={orchestratorCode} highlight={[5, 6, 7, 8, 10, 13]} />
      <PatternFacts
        when="the shape of the work depends on the input — coding changes across an unknown set of files, research across an unknown set of sources."
        pros={['Flexible yet still structured', 'Workers get clean, focused contexts', 'Workers can run in parallel']}
        cons={['The plan can be wrong; workers can duplicate effort', 'More tokens and harder to debug', 'Synthesis can lose detail']}
      />
      <Callout type="info">
        This is the doorway to multi-agent systems. Anthropic’s Research feature is an orchestrator–worker design with Claude subagents — the
        whole story is in <PostLink to="multi-agent-systems" />.
      </Callout>

      <Section id="evaluator-optimizer" emoji="🔁">
        Workflow 5 — evaluator–optimizer
      </Section>
      <p>
        One LLM generates; another evaluates against clear criteria and gives feedback; repeat until it passes or you hit a round limit. It’s
        how a writer works with an editor.
      </p>
      <Figure caption="Draft goes right, feedback comes back. Always cap the number of rounds.">
        <EvaluatorScene />
      </Figure>
      <CodeBlock title="evaluator.py" code={evaluatorCode} highlight={[4, 5, 6, 7, 8, 9, 10]} />
      <PatternFacts
        when="you can state what “good” means (a rubric) and feedback measurably improves the output — translation nuance, tone, constraints, code style."
        pros={['Quality climbs with each round', 'The rubric documents what you want', 'Evaluator can be a cheaper model']}
        cons={['2× calls per round', 'Evaluators can be too lenient or nit-pick forever', 'Useless without concrete criteria']}
      />
      <Callout type="warn" title="Same model, same blind spots">
        A model grading its own work tends to like it. Whenever you can, make the evaluator <strong>external</strong>: run the tests, validate the
        JSON, check the word count in code. Use an LLM judge only for what code can’t check.
      </Callout>

      <Quiz
        question="You’re building a support bot. Billing questions need account tools and a careful prompt; ‘how do I…’ questions just need the docs. Which workflow fits best?"
        options={[
          { text: 'Prompt chaining', why: 'Chaining is for fixed sequences of steps. Here the inputs are different kinds of request.' },
          { text: 'Routing', correct: true, why: 'Classify first, then send each type to its own prompt, tools and model.' },
          { text: 'Voting', why: 'Voting runs the same task many times for confidence — it doesn’t specialise.' },
          { text: 'Evaluator–optimizer', why: 'Useful to polish answers, but it doesn’t solve “different requests need different handling”.' },
        ]}
      />

      {/* ───────────────────────────── AGENTS ───────────────────────────── */}
      <Section id="react" emoji="🧠">
        Agent pattern 1 — ReAct: Thought, Action, Observation
      </Section>
      <p>
        <Term tip="Reason + Act (Yao et al., 2022). The model interleaves written reasoning ('Thought') with tool calls ('Action') and reads the results ('Observation') in a loop.">ReAct</Term> is the grandparent of every modern agent. Before it, models either <em>reasoned</em> (chain-of-thought,
        but couldn’t check facts) or <em>acted</em> (called tools, but without a plan). ReAct interleaves the two, so reasoning decides actions
        and observations correct reasoning.
      </p>
      <ReActFlow />
      <ChatTrace
        title="A ReAct transcript"
        messages={[
          { role: 'user', content: 'How tall is the Eiffel Tower measured in Burj Khalifas?' },
          { role: 'thought', content: 'I need both heights. Start with the Eiffel Tower.' },
          { role: 'tool_call', name: 'search', content: 'search["Eiffel Tower height"]' },
          { role: 'tool_result', name: 'search', content: 'The Eiffel Tower is 330 m tall (with antennas).' },
          { role: 'thought', content: 'Now the Burj Khalifa.' },
          { role: 'tool_call', name: 'search', content: 'search["Burj Khalifa height"]' },
          { role: 'tool_result', name: 'search', content: 'The Burj Khalifa is 828 m tall.' },
          { role: 'tool_call', name: 'calculate', content: 'calculate["330 / 828"]' },
          { role: 'tool_result', name: 'calculate', content: '0.3986' },
          { role: 'final', content: 'About 0.4 Burj Khalifas — the Burj is roughly 2.5× taller.' },
        ]}
      />
      <CodeBlock title="react.py — the original, text-parsed version" code={reactCode} />
      <PatternFacts
        when="you need an open-ended agent that looks things up and acts — it’s the default agent loop."
        pros={['Grounded: facts come from tools, not memory', 'Readable trace of why it did what it did', 'Native tool calling makes it trivial to build']}
        cons={['Sequential: one step at a time can be slow', 'Can loop or wander without a budget', 'Every step re-sends the growing history']}
      />
      <Callout type="pro" title="You already built ReAct">
        With modern APIs you don’t parse “Action:” lines any more. The model’s (adaptive) thinking is the Thought, a <code>tool_use</code> block is
        the Action, your <code>tool_result</code> is the Observation. The loop in <PostLink to="build-from-scratch" /> <em>is</em> ReAct.
      </Callout>

      <Section id="plan-and-execute" emoji="🗺️">
        Agent pattern 2 — plan-and-execute
      </Section>
      <p>
        ReAct thinks one step ahead. <strong>Plan-and-execute</strong> writes the whole plan first, then works through it — often with a
        strong model planning and a cheaper model executing — and re-plans when reality disagrees with the plan. It grew out of{' '}
        <a href="https://arxiv.org/abs/2305.04091">Plan-and-Solve prompting</a> and systems like{' '}
        <a href="https://arxiv.org/abs/2305.18323">ReWOO</a>, which plan tool calls up front to save tokens.
      </p>
      <Figure caption="The planner writes a checklist; the executor ticks it off; surprises trigger a re-plan.">
        <PlanExecScene />
      </Figure>
      <CodeBlock title="plan_execute.py" code={planCode} highlight={[4, 9, 12, 13, 14, 15]} />
      <PatternFacts
        when="long, multi-step tasks where keeping the big picture matters — migrations, research reports, data pipelines."
        pros={['Keeps long tasks on track', 'Plan is visible: humans can review it first', 'Cheap executors, expensive planner only occasionally']}
        cons={['Plans go stale fast; re-planning adds calls', 'Over-planning simple tasks wastes time', 'Executor lacks the planner’s full context']}
      />
      <Callout type="tip" title="The lightweight version">
        You don’t always need a separate planner. Asking the agent to “write a short plan first, keep it as a to-do list, update it as you go”
        gets most of the benefit — that’s what coding agents like Claude Code do with their to-do lists.
      </Callout>

      <Section id="reflection" emoji="🪞">
        Agent pattern 3 — reflection &amp; Reflexion
      </Section>
      <p>
        <strong>Reflection</strong> means the agent critiques its own output and tries again (<a href="https://arxiv.org/abs/2303.17651">Self-Refine</a>).{' '}
        <strong>
          <a href="https://arxiv.org/abs/2303.11366">Reflexion</a>
        </strong>{' '}
        goes further: after a failure, the agent writes a short verbal lesson (“I forgot the empty-list case”) into a memory, and the next attempt
        reads those lessons. It’s learning from mistakes without retraining the model.
      </p>
      <Figure caption="Attempt → test → reflect → retry. The key ingredient is an external signal (tests, a checker, a reward), not just self-opinion.">
        <ReflexionScene />
      </Figure>
      <CodeBlock title="reflexion.py" code={reflexionCode} highlight={[3, 5, 7, 10, 11, 12, 13]} />
      <PatternFacts
        when="there’s a reliable success signal — unit tests, a compiler, a validator, a game score — and retries are affordable."
        pros={['Big gains on coding & puzzle tasks', 'Lessons are human-readable', 'No fine-tuning needed']}
        cons={['Without a real signal it’s just the model agreeing with itself', 'Multiplies cost per task', 'Lessons can be wrong and mislead later tries']}
      />

      <Section id="tree-search" emoji="🌳">
        Agent pattern 4 — tree of thoughts &amp; search
      </Section>
      <p>
        Chain-of-thought follows one line of reasoning. <a href="https://arxiv.org/abs/2305.10601">Tree of Thoughts</a> explores{' '}
        <em>several</em>: propose a few next steps, score each partial solution, keep the best, backtrack from dead ends. Later work like{' '}
        <a href="https://arxiv.org/abs/2310.04406">LATS</a> combines this with tools and Monte Carlo tree search.
      </p>
      <Figure caption="Expand a few options, score them (with an LLM or code), prune the weak branches, go deeper on the promising ones.">
        <TreeScene />
      </Figure>
      <CodeBlock title="tot.py — a beam search over thoughts" code={totCode} highlight={[7, 8, 10, 11, 12, 14]} />
      <ChartCard title="Reported results from the original papers" subtitle="% solved / pass@1 — baseline vs with the pattern (as reported, GPT-4 era; not re-measured)">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={paperResults} barGap={4}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="task" {...axisProps} />
            <YAxis {...axisProps} domain={[0, 100]} unit="%" />
            <Tooltip {...tooltipProps} />
            <Legend {...legendProps} />
            <Bar dataKey="baseline" name="baseline (CoT / plain GPT-4)" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
            <Bar dataKey="pattern" name="with ToT / Reflexion" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <PatternFacts
        when="problems with a clear way to score partial progress and real dead ends — puzzles, planning, proofs, some code search."
        pros={['Escapes early mistakes by backtracking', 'Can be dramatically better on search-like problems']}
        cons={['Very expensive: breadth × depth calls', 'Overkill for most business tasks', 'Today’s reasoning models do much of this internally']}
      />
      <Callout type="note">
        Modern “thinking” models already explore and backtrack inside their reasoning, so explicit tree search is now a niche tool. It still
        shines when you have a cheap, trustworthy scorer — like running code.
      </Callout>

      <Section id="human-in-the-loop" emoji="🙋">
        Agent pattern 5 — human-in-the-loop checkpoints
      </Section>
      <p>
        Some actions are expensive or irreversible: sending email, moving money, deleting data, deploying. A{' '}
        <Term tip="A point in the agent's loop where it pauses and waits for a human to approve, edit or reject the next action.">checkpoint</Term> pauses the loop and asks a person to approve, edit or reject the action.
      </p>
      <Figure caption="The agent proposes; a human disposes. Declines go back to the model as information, not crashes.">
        <HitlScene />
      </Figure>
      <CodeBlock title="hitl.py" code={hitlCode} highlight={[4, 6, 7, 8, 9]} />
      <PatternFacts
        when="actions are irreversible, costly, or legally sensitive — or while you’re still building trust in a new agent."
        pros={['Safety net for the scariest actions', 'Humans catch what evals miss', 'Builds trust; you can relax approvals over time']}
        cons={['Slows things down; the human becomes the bottleneck', '“Approval fatigue”: people click yes without reading', 'Needs durable state to pause and resume']}
      />
      <Callout type="warn">
        Gate by <strong>risk</strong>, not by everything. If every step needs approval, people stop reading and the checkpoint becomes theatre.
        Read-only tools run freely; writes get a checkpoint; truly dangerous tools don’t exist at all. See <PostLink to="security-and-guardrails" />.
      </Callout>

      <Section id="code-as-action" emoji="🐍">
        Agent pattern 6 — code as action (CodeAct, smolagents)
      </Section>
      <p>
        With JSON tool calls, every action is one round trip: call, wait, read result, think, next call. With{' '}
        <Term tip="Instead of emitting one JSON tool call per step, the model writes a short program that calls tools as functions, with loops, variables and maths. The program runs in a sandbox.">code as action</Term> the model writes a small program that
        calls several tools, loops, stores variables and does maths — all in one step. The{' '}
        <a href="https://arxiv.org/abs/2402.01030">CodeAct paper</a> reported up to 20% higher success rates than JSON/text actions, and Hugging
        Face’s <a href="https://github.com/huggingface/smolagents">smolagents</a> is built around this idea.
      </p>
      <Figure caption="One snippet, several tool calls, zero extra round trips. The sandbox is non-negotiable.">
        <CodeActScene />
      </Figure>
      <CodeBlock title="codeact.py (smolagents)" code={codeactCode} />
      <PatternFacts
        when="tasks that chain many tool calls or need data wrangling — analytics, spreadsheets, multi-step API work, anything with loops."
        pros={['Fewer steps and tokens', 'Code composes: loops, ifs, variables', 'LLMs are very good at writing code']}
        cons={['Running model-written code is risky — needs a real sandbox', 'Harder to validate than a JSON schema', 'Debugging failed snippets is fiddly']}
      />
      <Callout type="research" title="Same idea, at Anthropic scale">
        Anthropic’s <a href="https://www.anthropic.com/engineering/code-execution-with-mcp">Code execution with MCP</a> (Nov 2025) describes
        agents writing code against MCP tools instead of calling them directly — loading only the tools they need and filtering data inside the
        sandbox. Their example dropped from ~150,000 tokens to ~2,000 (a 98.7% saving).
      </Callout>

      <Quiz
        question="Your agent must call a pricing API for 40 products and return the 5 cheapest. Which pattern cuts round trips the most?"
        options={[
          { text: 'ReAct with JSON tool calls', why: 'Works, but that’s ~40 tool round trips, each re-sending the history.' },
          { text: 'Tree of thoughts', why: 'There’s no search problem here — just lots of mechanical calls.' },
          { text: 'Code as action', correct: true, why: 'One snippet loops over 40 products, sorts and returns 5 — a single step in a sandbox.' },
          { text: 'Evaluator–optimizer', why: 'Nothing to iterate on; the problem is the number of calls.' },
        ]}
      />

      <Section id="in-the-wild" emoji="🔭">
        Spot the patterns in real products
      </Section>
      <p>
        Once you know the shapes, you start seeing them everywhere. Real products almost never use just one — they stack a few, each solving a
        specific problem. A few typical (simplified) examples:
      </p>
      <CompareTable
        columns={['Product type', 'Patterns stacked', 'Why each one is there']}
        rows={[
          [
            '💬 Support chatbot',
            'Routing → augmented LLM → human checkpoint',
            'Routing picks the right prompt/tools per intent; retrieval grounds answers in the help centre; refunds above a limit wait for a human.',
          ],
          [
            '👩‍💻 Coding agent',
            'ReAct + plan (to-do list) + reflection on tests + checkpoint before risky commands',
            'The loop explores the repo; the to-do list keeps long tasks on track; failing tests drive retries; approval guards destructive shell commands.',
          ],
          [
            '🔬 Deep-research tool',
            'Orchestrator–workers + parallelization + evaluator (citations)',
            'A lead plans sub-questions, workers search in parallel with clean contexts, a final pass checks every claim has a source.',
          ],
          [
            '📄 Document pipeline',
            'Prompt chain with gates + voting on risky fields',
            'Extract → validate → summarise is a fixed sequence; schema checks gate each step; important fields get several samples.',
          ],
          [
            '📊 Data analyst bot',
            'Code as action + reflection',
            'Writing pandas code beats 40 JSON tool calls; when the code errors, the traceback is the feedback for the next attempt.',
          ],
        ]}
        caption="Illustrative architectures — real products vary, but these combinations are very common."
      />
      <p>
        Notice the shape of the reasoning in the last column: every pattern is justified by a <em>specific</em> problem — wrong tool for the
        intent, lost track of a long task, untrusted output, too many round trips. That’s the habit to build. When someone proposes adding a
        pattern, ask: <strong>“Which failure does this fix, and how will we know it fixed it?”</strong>
      </p>
      <Callout type="warn" title="The most common mistake">
        Reaching for an autonomous agent (or a team of agents) because it’s exciting, when the task is really a three-step workflow. Agents trade
        predictability for flexibility. If you don’t need the flexibility, you’re paying for it anyway — in latency, tokens and weird failures
        that are hard to reproduce.
      </Callout>

      {/* ───────────────────────────── PICKER ───────────────────────────── */}
      <Section id="picker" emoji="🧭">
        Which pattern should I use?
      </Section>
      <p>
        Start at the bottom of the ladder and climb one rung at a time — only when you have <strong>evidence</strong> (an eval, real failures)
        that the rung below isn’t enough.
      </p>
      <LadderFlow />
      <CompareTable
        columns={['Pattern', 'Use when…', 'Cost', 'Latency', 'Who decides steps?']}
        highlightCol={1}
        rows={[
          ['Augmented LLM', 'One well-informed answer is enough', '💲', '⚡', 'n/a'],
          ['Prompt chaining', 'Fixed, clean sequence of steps', '💲💲', '🐢', 'Your code'],
          ['Routing', 'Distinct input types', '💲', '⚡', 'Your code (LLM classifies)'],
          ['Parallel: sectioning', 'Independent subtasks', '💲💲', '⚡', 'Your code'],
          ['Parallel: voting', 'High-stakes yes/no decisions', '💲💲💲', '⚡', 'Your code'],
          ['Orchestrator–workers', 'Subtasks unknown until run time', '💲💲💲', '🐢', 'LLM (within a frame)'],
          ['Evaluator–optimizer', 'Clear criteria, feedback helps', '💲💲', '🐢🐢', 'Your code + LLM verdict'],
          ['ReAct agent', 'Open-ended, tool-heavy tasks', '💲💲', '🐢🐢', 'LLM'],
          ['Plan-and-execute', 'Long tasks needing a big picture', '💲💲💲', '🐢🐢', 'LLM planner'],
          ['Reflexion', 'Reliable success signal + retries OK', '💲💲💲', '🐢🐢🐢', 'LLM + tests'],
          ['Tree of thoughts', 'Search problems with a scorer', '💲💲💲💲', '🐢🐢🐢', 'Search algorithm'],
          ['Human checkpoint', 'Irreversible / risky actions', '💲', '⏸️ human', 'Human approves'],
          ['Code as action', 'Many chained calls / data wrangling', '💲', '⚡', 'LLM (writes code)'],
        ]}
        caption="Rules of thumb, not laws. Patterns combine freely: a routed workflow whose branches are ReAct agents with human checkpoints is very normal."
      />
      <Callout type="analogy" title="Patterns are LEGO, not a menu">
        Real systems mix them. A coding agent might <em>route</em> by task type, <em>plan</em> first, run a <em>ReAct</em> loop that writes{' '}
        <em>code as actions</em>, <em>reflect</em> on failing tests, and pause at a <em>human checkpoint</em> before pushing. Each pattern solves
        one specific problem — add it when you have that problem.
      </Callout>

      <Section id="simplest-thing" emoji="🪶">
        Start with the simplest thing that works
      </Section>
      <p>The single most useful rule in agent engineering:</p>
      <blockquote>Build the simplest system that could work, measure it, and add complexity only where the measurements tell you to.</blockquote>
      <ul>
        <li>
          <strong>Every rung costs</strong> latency, tokens and debuggability. An agent that takes 12 steps is 12 chances to go wrong.
        </li>
        <li>
          <strong>Workflows are underrated.</strong> If you can draw the flowchart, write it in code. Use the model for the parts you{' '}
          <em>can’t</em> write as code.
        </li>
        <li>
          <strong>Evals decide, not vibes.</strong> Keep a set of real tasks and score every version. See <PostLink to="evaluation" />.
        </li>
        <li>
          <strong>Invest in the brick.</strong> Better tool descriptions and context often beat a fancier architecture.
        </li>
      </ul>
      <Reveal title="Go deeper: where these patterns came from">
        <ul>
          <li>ReAct — Yao et al., 2022 (arXiv 2210.03629): interleaving reasoning and acting beat reasoning-only and acting-only baselines.</li>
          <li>Reflexion — Shinn et al., 2023 (arXiv 2303.11366): verbal self-reflection stored in memory; reported 91% pass@1 on HumanEval vs 80% for GPT-4.</li>
          <li>Self-Refine — Madaan et al., 2023 (arXiv 2303.17651): generate → feedback → refine with the same model.</li>
          <li>Tree of Thoughts — Yao et al., 2023 (arXiv 2305.10601): Game of 24 solved 74% vs 4% with chain-of-thought (GPT-4).</li>
          <li>Plan-and-Solve — Wang et al., 2023 (arXiv 2305.04091); ReWOO — Xu et al., 2023 (arXiv 2305.18323).</li>
          <li>LATS — Zhou et al., 2023 (arXiv 2310.04406): tree search over ReAct-style agent trajectories.</li>
          <li>CodeAct — Wang et al., 2024 (arXiv 2402.01030): executable Python as the action space.</li>
        </ul>
      </Reveal>

      <KeyTakeaways
        items={[
          'Workflows = your code decides the steps; agents = the model decides. Prefer workflows whenever you can draw the flowchart.',
          'Five workflow patterns: prompt chaining (with gates), routing, parallelization (sectioning & voting), orchestrator–workers, evaluator–optimizer.',
          'ReAct (Thought → Action → Observation) is the core agent loop — native tool calling implements it directly.',
          'Plan-and-execute keeps long tasks on track; Reflexion learns from failures when there is a real success signal; tree search explores alternatives.',
          'Human checkpoints guard irreversible actions; code-as-action collapses many tool calls into one sandboxed snippet.',
          'Climb the complexity ladder one rung at a time, and only when evals show you need to.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://www.anthropic.com/engineering/building-effective-agents">Anthropic — Building effective agents</a> (the workflow
          patterns)
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/writing-tools-for-agents">Anthropic — Writing effective tools for agents</a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/code-execution-with-mcp">Anthropic — Code execution with MCP</a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2210.03629">ReAct</a> · <a href="https://arxiv.org/abs/2303.11366">Reflexion</a> ·{' '}
          <a href="https://arxiv.org/abs/2305.10601">Tree of Thoughts</a> · <a href="https://arxiv.org/abs/2305.04091">Plan-and-Solve</a> ·{' '}
          <a href="https://arxiv.org/abs/2402.01030">CodeAct</a> · <a href="https://arxiv.org/abs/2303.17651">Self-Refine</a> ·{' '}
          <a href="https://arxiv.org/abs/2310.04406">LATS</a>
        </li>
        <li>
          <a href="https://github.com/huggingface/smolagents">smolagents</a> (code agents) and{' '}
          <a href="https://github.com/SWE-agent/mini-swe-agent">mini-swe-agent</a> (a ~100-line bash-only agent)
        </li>
        <li>
          <a href="https://docs.langchain.com/oss/python/langgraph/workflows-agents">LangGraph — Workflows and agents</a> (these patterns as
          graphs)
        </li>
      </ul>

      <p>
        Next up: <PostLink to="build-from-scratch" /> — we build the core ReAct loop for real, line by line.
      </p>
    </>
  )
}
