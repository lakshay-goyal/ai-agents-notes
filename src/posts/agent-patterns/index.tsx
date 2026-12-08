import type { ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge,
  BestPractices,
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
  StatRow,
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
  evaluatorProdCode,
  guardedLoopCode,
  helperCode,
  hitlCode,
  orchestratorCode,
  parallelCode,
  planCode,
  reactCode,
  reflexionCode,
  routingCode,
  structuredRouteCode,
  totCode,
} from './code'
import {
  AugmentedScene,
  BudgetGuardFlow,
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

/** Counted from this chapter's sketches at their default parameters (worst case, no early exit). */
const patternCalls = [
  { p: 'Single call', total: 1, sequential: 1 },
  { p: 'Routing', total: 2, sequential: 2 },
  { p: 'Chain (3)', total: 3, sequential: 3 },
  { p: 'Sectioning (3)', total: 3, sequential: 1 },
  { p: 'Voting (5)', total: 5, sequential: 1 },
  { p: 'Orchestrator (4)', total: 6, sequential: 3 },
  { p: 'Evaluator (3)', total: 7, sequential: 7 },
  { p: 'ReAct (8)', total: 8, sequential: 8 },
  { p: 'Plan-exec (4)', total: 10, sequential: 10 },
  { p: 'Tree of thoughts', total: 30, sequential: 6 },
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
      <Callout type="warn" title="The sketch above is the demo version">
        A free-text label parsed with <code>.strip().lower()</code> breaks the first time the model answers “Refund.” or “billing/refund”. In
        production the router returns a <strong>typed object</strong> (intent, confidence, needs-human), low-confidence inputs take a fallback
        branch, and an overloaded model fails over to another one. The full version is in{' '}
        <a href="#structured-control-flow">Deterministic code around the LLM</a> below.
      </Callout>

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
      <Callout type="pro" title="Orchestrator–workers in production: five rules">
        <ol>
          <li>
            <strong>Make the plan a typed object, not prose.</strong> Ask for a JSON plan via structured outputs (<code>output_config.format</code>)
            so <code>json.loads</code> can’t blow up on a stray sentence, then <strong>validate it in code</strong>: cap the number of subtasks,
            reject duplicates, reject anything outside the allowed tools.
          </li>
          <li>
            <strong>Bound the fan-out.</strong> A semaphore for concurrency (rate limits are per minute, per organisation) and a per-worker
            timeout. Anthropic saw early versions of its research system spawn 50 sub-agents for simple queries.
          </li>
          <li>
            <strong>Workers return small, structured results</strong> — a summary, sources, “what I couldn’t verify” — never their whole
            transcript. Large artifacts go to a file or store; pass back a reference.
          </li>
          <li>
            <strong>Partial failure is normal.</strong> A failed worker returns an error record; the synthesiser is told what’s missing instead of
            the whole run dying.
          </li>
          <li>
            <strong>Log the plan.</strong> When an answer is wrong, the first question is “was the plan wrong or a worker?” — you can only answer it
            if the plan is in the trace.
          </li>
        </ol>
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
      <h3>The hardened version</h3>
      <p>
        The sketch above has four production bugs hiding in it: it trusts a free-text “PASS”, it returns the <em>last</em> draft even if round 2
        was better, it keeps paying for rounds that don’t improve anything, and it asks an LLM to check things a regex could. Fixed:
      </p>
      <CodeBlock title="evaluator_prod.py" code={evaluatorProdCode} highlight={[20, 22, 26, 29, 30]} />
      <ul>
        <li>
          <strong>Typed verdicts.</strong> <code>passed</code>, a <code>score</code> and a list of <code>fixes</code>, enforced by structured
          outputs. Your loop branches on a boolean, not on whether a string starts with “PASS”.
        </li>
        <li>
          <strong>Cheap checks first.</strong> Word counts, required fields, banned phrases, JSON schema, unit tests — run them in code and only
          call the judge when they pass.
        </li>
        <li>
          <strong>Plateau detection.</strong> If the score didn’t go up, another round is unlikely to help. Stop, and return the best draft so
          far.
        </li>
        <li>
          <strong>Narrow revisions.</strong> “Apply only these fixes” stops the generator from rewriting good parts and introducing new
          problems (a classic cause of oscillation).
        </li>
      </ul>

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
      <Callout type="info" title="Planner/executor as an API feature">
        Anthropic’s <strong>advisor tool</strong> (beta, <code>advisor_20260301</code>) packages the “strong planner, cheap executor” split: the
        request’s model does the work, and consults a more capable advisor model mid-generation when it needs strategy. You cap consultations
        with <code>max_uses</code>. Worth measuring against a hand-rolled planner — see the{' '}
        <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview">tool-use docs</a>.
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
      <Callout type="pro" title="Code-as-action, without running your own sandbox">
        The Claude API now ships this as <strong>programmatic tool calling</strong>: add the server-side code execution tool (
        <code>code_execution_20260120</code>) and mark your own tools with <code>allowed_callers</code>. Claude writes a script that calls your
        tools as functions; intermediate results stay in the script and only its final output enters the context. In Anthropic’s{' '}
        <a href="https://www.anthropic.com/engineering/advanced-tool-use">Advanced tool use</a> post (Nov 2025) average tokens on complex research
        tasks fell from 43,588 to 27,297 (−37%). Their rule of thumb: worth it for <strong>3+ dependent tool calls</strong> or large results you
        only need a summary of.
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

      {/* ───────────────────────────── PRODUCTION CONTROL ───────────────────────────── */}
      <Section id="stopping" emoji="🚦">
        Stopping criteria, budgets &amp; loop detection
      </Section>
      <p>
        Every pattern with a loop in it — ReAct, plan-and-execute, Reflexion, evaluator–optimizer, orchestrators — shares one production problem:{' '}
        <strong>knowing when to stop</strong>. Models are optimists. Left alone they will search “one more time”, retry the same broken call, or
        polish forever. In the MAST study of failed multi-agent traces (see <PostLink to="multi-agent-systems" />),{' '}
        <em>step repetition</em> (15.7%) and <em>being unaware of termination conditions</em> (12.4%) were two of the three most common failure
        modes.
      </p>
      <Callout type="analogy" title="A taxi meter, not a blank cheque">
        You’d never tell a taxi driver “drive until you find the place” with no meter running. A budget doesn’t mean you distrust the driver; it
        means a wrong turn costs you £20, not £2,000.
      </Callout>
      <p>
        One limit is never enough, because each one misses a different failure. Step counts miss the single step that reads a 200-page PDF; token
        budgets miss a slow tool that hangs for five minutes; neither notices an agent politely calling <code>search("pricing")</code> for the
        eighth time. So you layer them:
      </p>
      <BudgetGuardFlow />
      <CodeBlock title="guarded_loop.py — six ways to stop" code={guardedLoopCode} highlight={[17, 23, 25, 31, 41, 43]} />
      <ChatTrace
        title="The repeat detector in action"
        messages={[
          { role: 'user', content: 'What did Acme Corp announce at their 2026 developer conference?' },
          { role: 'tool_call', name: 'search', content: '{ "query": "Acme developer conference 2026 announcements" }', meta: 'step 1' },
          { role: 'tool_result', name: 'search', content: '3 results — none mention a 2026 conference.' },
          { role: 'tool_call', name: 'search', content: '{ "query": "Acme developer conference 2026 announcements" }', meta: 'step 2' },
          { role: 'tool_result', name: 'search', content: '3 results — none mention a 2026 conference.' },
          { role: 'tool_call', name: 'search', content: '{ "query": "Acme developer conference 2026 announcements" }', meta: 'step 3' },
          { role: 'guardrail', content: 'Repeat detector: identical call #3. Returned as is_error: “Try a different approach, or answer with what you have.”' },
          { role: 'thought', content: 'Same query, same results. Maybe the event has a different name — check their newsroom instead.' },
          { role: 'tool_call', name: 'fetch', content: '{ "url": "https://acme.example/newsroom" }', meta: 'step 4' },
          { role: 'final', content: 'Acme’s 2026 event was called “Acme Build”. They announced… (sources: newsroom, 2 articles).' },
        ]}
      />
      <h3>Choosing the numbers</h3>
      <ul>
        <li>
          <strong>Start from your traces, not from a guess.</strong> Run your eval set, look at the distribution of steps and tokens for{' '}
          <em>successful</em> runs, and set the caps around the 95th–99th percentile. Anything above that is almost always a stuck run.
        </li>
        <li>
          <strong>Budget per task type.</strong> A “what’s my order status?” route and a “research this market” route deserve very different
          caps. Routing (above) is a natural place to attach them.
        </li>
        <li>
          <strong>Tell the model about the budget.</strong> Your hard caps are invisible to the model, so it can’t pace itself — it just gets cut
          off. Anthropic’s <strong>task budgets</strong> (beta header <code>task-budgets-2026-03-13</code>,{' '}
          <code>output_config.task_budget</code>) give the model a token countdown for the whole agentic loop so it wraps up gracefully. Keep
          your own hard caps as well: a task budget is advisory.
        </li>
        <li>
          <strong>Stopping is an outcome, not an exception.</strong> Return <code>status: "stopped"</code>, the reason and the partial work. Log
          it, alert on its rate, and show the user something useful. OpenAI’s{' '}
          <a href="https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf">practical guide to building agents</a>{' '}
          names exactly two triggers for handing over to a human: exceeding a failure threshold, and high-risk actions.
        </li>
      </ul>
      <Callout type="warn" title="“Done” must be defined somewhere">
        The most reliable stop signal is one the model doesn’t control: tests pass, the schema validates, every checklist item is ticked, the
        record exists in the database. When you can define “done” in code, check it in code — and let the agent stop only when that check
        passes (or a budget runs out).
      </Callout>

      <Section id="structured-control-flow" emoji="🧱">
        Deterministic code around the LLM
      </Section>
      <p>
        The most important production habit across all these patterns: <strong>let the model make judgments, let code make decisions</strong>.
        The LLM fills in a typed form — an intent, a score, a plan, a verdict — and ordinary <code>if</code> statements act on it. Your control
        flow then becomes testable, loggable and boring, which is exactly what you want at 3 a.m.
      </p>
      <CompareTable
        columns={['Keep in code', 'Give to the LLM']}
        rows={[
          ['Budgets, timeouts, retries, rate limits', 'Understanding messy natural language'],
          ['Permissions: which tools exist for this user/route', 'Choosing which allowed tool fits this request'],
          ['Schema validation, arithmetic, date maths', 'Extracting fields from free text into a schema'],
          ['Branching on a typed result (intent, score, passed)', 'Producing that typed result'],
          ['State transitions: draft → approved → sent', 'Writing the draft'],
          ['“Is it done?” checks: tests, row exists, file compiles', 'Fixing whatever made the check fail'],
        ]}
        caption="If you can write it as an if-statement, write it as an if-statement."
      />
      <h3>Routing with fallbacks, done properly</h3>
      <p>
        Here’s the routing workflow from earlier, rebuilt for production. The classifier returns a Pydantic object through{' '}
        <Term tip="An API feature that constrains the model's output to match a JSON schema you provide, so the response always parses. On Claude: output_config.format, or client.messages.parse(output_format=YourModel) in the Python SDK.">structured outputs</Term>, and there are two layers of fallback: one for
        <em> uncertain inputs</em>, one for <em>unavailable models</em>.
      </p>
      <CodeBlock title="routing_prod.py" code={structuredRouteCode} highlight={[12, 16, 25, 29, 30, 35, 36]} />
      <ul>
        <li>
          <strong>An explicit “unsure” class.</strong> Giving the model a legal way to say “I don’t know” beats forcing it to pick the least-bad
          label.
        </li>
        <li>
          <strong>Confidence is a hint, not a probability.</strong> Self-reported confidence is poorly calibrated. Pick the threshold by running
          the router over a few hundred labelled tickets and checking accuracy above and below it.
        </li>
        <li>
          <strong>Fallback chain for models.</strong> The SDK retries 429/5xx twice by default; if that still fails, drop to the next model
          instead of failing the request. Log every fallback — a rising rate is an incident.
        </li>
        <li>
          <strong>The router never crashes the request.</strong> If classification fails entirely, the generalist route handles it.
        </li>
      </ul>
      <Callout type="info" title="Why not just force a tool call?">
        Older code often forced the model to call a <code>classify</code> tool (<code>tool_choice: {'{type: "tool"}'}</code>) to get JSON back.
        On current models (Claude Opus 5.5, Sonnet 5.5) forced <code>tool_choice</code> of type <code>any</code>/<code>tool</code> returns a 400.
        Use structured outputs for “give me JSON”, and <code>strict: true</code> on tool definitions when you want tool arguments to be
        guaranteed schema-valid.
      </Callout>

      <Section id="cost-latency" emoji="⏱️">
        Cost &amp; latency, pattern by pattern
      </Section>
      <p>
        Two numbers predict most of a pattern’s bill and wait time: <strong>how many LLM calls</strong> it makes (≈ cost), and how many of those
        calls must happen <strong>one after another</strong> (≈ latency, since parallel calls overlap). Here they are for the sketches in this
        chapter, with their default parameters:
      </p>
      <ChartCard
        title="LLM calls per task: total vs sequential"
        subtitle="Counted from this chapter’s sketches at their default settings (chain = 3 steps, voting = 5, orchestrator = 4 workers, evaluator = 3 rounds, ReAct = 8 steps, ToT = breadth 3 × depth 3, keep 2). Illustrative, not measured."
      >
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={patternCalls} barGap={2}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="p" {...axisProps} interval={0} angle={-25} textAnchor="end" height={70} />
            <YAxis {...axisProps} />
            <Tooltip {...tooltipProps} />
            <Legend {...legendProps} />
            <Bar dataKey="total" name="total calls (≈ cost)" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
            <Bar dataKey="sequential" name="sequential calls (≈ latency)" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>Three things the chart can’t show, but your bill will:</p>
      <ul>
        <li>
          <strong>Loops grow quadratically.</strong> Each step of a ReAct loop re-sends everything before it, so an <em>n</em>-step run pays for
          roughly <em>n²/2</em> steps’ worth of history. Prompt caching turns most of that into cache reads at a fraction of the price (a twentieth, on Sonnet 5.5) — it is the
          single biggest cost lever for agents (see <PostLink to="optimization" />).
        </li>
        <li>
          <strong>Parallelism trades money for time.</strong> Voting and sectioning are as fast as a single call but cost <em>N</em>×. Great for a
          user waiting on a screen; wasteful for an overnight batch job (where the Batch API’s 50% discount is the better lever).
        </li>
        <li>
          <strong>Reasoning effort is a per-call multiplier.</strong> The same pattern at <code>effort: "low"</code> vs <code>"high"</code> can
          differ several-fold in output tokens. Tune effort per route before you change the architecture.
        </li>
      </ul>
      <StatRow
        stats={[
          { value: '≈ n²/2', label: 'history re-sent in an n-step loop', hint: 'without caching' },
          { value: '0.05×', label: 'price of a cache read', hint: 'Sonnet 5.5: $0.10 vs $2 per MTok' },
          { value: 'N×', label: 'cost of N-way voting', hint: 'same latency as 1 call' },
          { value: '−50%', label: 'Batch API discount', hint: 'when nobody is waiting' },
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
      <h3>From symptom to pattern</h3>
      <p>
        The ladder tells you where to start. Once you have a baseline and an eval, read your failures and let <em>them</em> choose the next
        pattern:
      </p>
      <CompareTable
        columns={['What you see in traces / evals', 'Likely cause', 'Reach for…']}
        rows={[
          ['One prompt handles 5 request types, and fixing one breaks another', 'Too many jobs in one prompt', 'Routing'],
          ['Long outputs drift off-spec halfway through', 'Task too big for one call', 'Prompt chaining with gates'],
          ['Answers are “almost right” and a human could say what’s wrong', 'No feedback loop', 'Evaluator–optimizer (code checks first)'],
          ['The agent forgets step 2 by step 12', 'No persistent plan', 'Plan-and-execute or a to-do list tool'],
          ['Dozens of tiny tool round trips, huge intermediate results', 'Wrong action granularity', 'Code as action / programmatic tool calling'],
          ['The agent repeats itself or never finishes', 'Missing stop criteria', 'Budgets + loop detection (not a new pattern!)'],
          ['Context overflows reading many sources', 'One window doing everything', 'Orchestrator–workers (sub-agents compress)'],
          ['Wrong action is expensive or irreversible', 'Unchecked writes', 'Human checkpoint on that tool only'],
          ['Flaky yes/no decisions on high-stakes inputs', 'Sampling noise', 'Voting (or a stronger model first)'],
        ]}
        caption="Diagnose first. Half the rows are fixed by a better tool description or prompt before any new pattern is needed."
      />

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

      <Quiz
        question="Your ReAct agent usually finishes in 4–6 steps, but 3% of runs hit 40 steps and cost 20× more. What’s the best first fix?"
        options={[
          { text: 'Switch to a multi-agent design', why: 'More agents means more loops to get stuck in. The problem is missing stop criteria.' },
          { text: 'Add a step cap near the p99 of successful runs, a token budget and a repeat detector, and return a partial result when they trip', correct: true, why: 'Yes — layered tripwires, set from real traces, with graceful degradation instead of a crash.' },
          { text: 'Raise max_tokens so the model can think longer', why: 'max_tokens limits one reply, not the number of loop iterations.' },
          { text: 'Lower the temperature', why: 'Current models don’t take sampling parameters, and randomness isn’t the cause of a stuck loop.' },
        ]}
      />

      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <p>Whatever patterns you stack, these rules apply to all of them. Use it as a review checklist before anything ships.</p>
      <BestPractices
        groups={[
          {
            label: 'Choosing a pattern',
            icon: '🧭',
            items: [
              { level: 'must', title: 'Build a single-call baseline and an eval first', detail: <>Every extra rung must beat the baseline on <em>your</em> tasks. No baseline, no way to know whether the agent helped. See <PostLink to="evaluation" />.</> },
              { level: 'do', title: 'Prefer workflows when you can draw the flowchart', detail: 'Code-decided steps are cheaper, faster and testable. Use an agent loop only for the parts whose steps you genuinely can’t predict.' },
              { level: 'do', title: 'Justify each pattern by the failure it fixes', detail: 'Write it down: “routing because billing and how-to need different tools; evaluator because tone failures were 18% of errors.” Remove patterns that no longer earn their cost.' },
              { level: 'avoid', title: 'Avoid multi-agent as a starting point', detail: <>It multiplies tokens (~15× chat in Anthropic’s data) and failure modes. Earn it with evidence; see <PostLink to="multi-agent-systems" />.</> },
            ],
          },
          {
            label: 'Control flow & stopping',
            icon: '🚦',
            items: [
              { level: 'must', title: 'Layer your stop conditions', detail: 'Max steps, a token/$ budget, a wall-clock deadline and loop detection — each catches a failure the others miss. Set them from the p95–p99 of successful runs.' },
              { level: 'must', title: 'Return partial results with a reason when a budget trips', detail: 'status: "stopped", reason, partial work. Alert on the stop rate; a spike is a regression.' },
              { level: 'must', title: 'Make decisions in code on typed model output', detail: 'Structured outputs for routes, plans and verdicts (output_config.format / messages.parse). Branch on enums and booleans, never on substrings like startswith("PASS").' },
              { level: 'do', title: 'Give every classifier an “unsure” option and a fallback branch', detail: 'Low confidence → generalist or human. Calibrate the threshold on labelled data; self-reported confidence is only a hint.' },
              { level: 'do', title: 'Fail over between models on 429/529', detail: 'After the SDK’s own retries, drop to the next model in a fallback chain and log it. A rising fallback rate is an incident signal.' },
              { level: 'avoid', title: 'Avoid parsing free text for control flow', detail: 'Text-parsed ReAct (“Action: …”) and label-parsing routers break on punctuation. Native tool calls and schemas exist — use them.' },
            ],
          },
          {
            label: 'Quality loops',
            icon: '🔁',
            items: [
              { level: 'must', title: 'Cap every loop: rounds, retries, re-plans', detail: 'Evaluator–optimizer, Reflexion and plan-and-execute all need a max-rounds limit and plateau detection (“score didn’t improve → stop”).' },
              { level: 'do', title: 'Use external signals before LLM judges', detail: 'Tests, compilers, schema validation, word counts. An LLM grading its own work tends to approve it.' },
              { level: 'do', title: 'Keep the best attempt, not the last one', detail: 'Revisions can make things worse. Track the best-scoring candidate and return it if the loop runs out.' },
              { level: 'do', title: 'Validate orchestrator plans in code', detail: 'Cap subtask count, reject duplicates and unknown tools before spending money on workers.' },
            ],
          },
          {
            label: 'Cost & latency',
            icon: '💸',
            items: [
              { level: 'must', title: 'Enable prompt caching on every loop', detail: <>Loops re-send their history every step; caching makes the repeated prefix ~20× cheaper on Sonnet 5.5. See <PostLink to="optimization" />.</> },
              { level: 'do', title: 'Right-size the model and effort per route', detail: 'Haiku-class models for routing and simple branches, stronger models for planning and synthesis; tune effort per route before changing architecture.' },
              { level: 'do', title: 'Collapse chatty tool sequences into code', detail: 'Programmatic tool calling or a sandboxed CodeAct step for 3+ dependent calls or big intermediate data.' },
              { level: 'avoid', title: 'Avoid parallel fan-out without a concurrency limit', detail: 'Rate limits are per organisation and per minute. A semaphore and per-call timeouts keep one big request from starving everyone else.' },
            ],
          },
          {
            label: 'Safety & operations',
            icon: '🛡️',
            items: [
              { level: 'must', title: 'Gate irreversible actions by risk, not everything', detail: <>Read-only tools run freely; writes get a checkpoint; dangerous ones don’t exist. See <PostLink to="security-and-guardrails" />.</> },
              { level: 'must', title: 'Sandbox any model-written code', detail: 'CodeAct and similar patterns need an isolated runtime with no secrets, network allow-lists and resource limits — or a hosted code execution tool.' },
              { level: 'do', title: 'Trace the pattern, not just the calls', detail: <>Log the route chosen, the plan, each round’s score and why the loop stopped. That’s how you debug “was it the router or the worker?” See <PostLink to="observability" />.</> },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'Workflows = your code decides the steps; agents = the model decides. Prefer workflows whenever you can draw the flowchart.',
          'Five workflow patterns: prompt chaining (with gates), routing, parallelization (sectioning & voting), orchestrator–workers, evaluator–optimizer.',
          'ReAct (Thought → Action → Observation) is the core agent loop — native tool calling implements it directly.',
          'Plan-and-execute keeps long tasks on track; Reflexion learns from failures when there is a real success signal; tree search explores alternatives.',
          'Human checkpoints guard irreversible actions; code-as-action (or programmatic tool calling) collapses many tool calls into one sandboxed step.',
          'Every loop needs layered stop conditions — steps, tokens, time, repeat detection — and must degrade to a partial result, not a crash.',
          'Let the model fill in typed forms (structured outputs); let plain code make the decisions, with fallbacks for unsure inputs and unavailable models.',
          'Cost ≈ total calls, latency ≈ sequential calls, and loops grow quadratically without prompt caching. Climb the ladder only when evals say so.',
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
          <a href="https://www.anthropic.com/engineering/code-execution-with-mcp">Anthropic — Code execution with MCP</a> and{' '}
          <a href="https://www.anthropic.com/engineering/advanced-tool-use">Advanced tool use</a> (tool search, programmatic tool calling)
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents">Anthropic — Effective context engineering for AI agents</a>
        </li>
        <li>
          <a href="https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf">OpenAI — A practical guide to building agents</a>{' '}
          (single vs multi-agent, guardrails, human intervention triggers)
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/structured-outputs">Anthropic docs — Structured outputs</a> (typed
          routes, plans and verdicts)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2503.13657">Cemri et al. — Why Do Multi-Agent LLM Systems Fail?</a> (step repetition and missing
          termination conditions as top failure modes)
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
