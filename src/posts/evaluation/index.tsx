import {
  Badge,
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
import { CalibrationChart, DatasetSizeChart, DriftChart, PassKChart } from './charts'
import { CALIBRATE_PY, DATASET_JSONL, DEEPEVAL_PY, GH_ACTIONS, HARNESS_PY, JUDGE_PROMPT, JUDGE_PY, PROMPTFOO_YAML } from './code'
import { EvalAnatomyFlow, FlywheelFlow, GradeLayersScene, LabVsCityScene, RolloutFlow } from './scenes'

export default function Post() {
  return (
    <>
      <Lead>
        You changed one line of the system prompt and the agent got better at refunds… and quietly worse at everything else. Evals are how you find
        out <em>before</em> your users do. In this chapter you’ll learn to build them end to end: datasets, graders, LLM judges, the metrics that
        matter, CI gates, and evals that keep running in production.
      </Lead>

      <p>
        This is the chapter that separates “cool demo” from “product I trust”. It’s long, but every section is something real teams do every week.
        Grab a coffee. ☕
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="why-evals" emoji="🧪">
        Why evals? Because vibes don’t scale
      </Section>
      <p>
        When you first build an agent, you test it by chatting with it. You try five questions, the answers look good, you ship. This is{' '}
        <strong>vibe checking</strong>, and it works great… for about a week.
      </p>
      <p>Then the problems start:</p>
      <ul>
        <li>You fix a bug for one customer and break something for three others — and nobody notices for a month.</li>
        <li>A new model comes out. Is it better <em>for your agent</em>? You have no idea, so you either never upgrade or upgrade blindly.</li>
        <li>Two engineers argue about which prompt is better. Whoever talks louder wins.</li>
      </ul>
      <p>
        An <Term tip="Short for evaluation: a test for an AI system. Give it an input, apply grading logic to its output, record whether it succeeded.">eval</Term>{' '}
        fixes this. It’s an automated test for an AI system: give it an input, apply some grading logic to what it does, and record a score. Run
        hundreds of them and you get a number you can track, compare and argue about with data instead of feelings.
      </p>

      <Callout type="eli5">
        <p>
          Imagine you’re teaching a robot to make sandwiches. Tasting one sandwich tells you almost nothing. So you write a list of 50 sandwich orders
          (“no crusts”, “allergic to peanuts”, “extra cheese”), have the robot make each one <em>three times</em>, and check every sandwich against
          the order. That checklist is your <strong>eval</strong>. Every time you change the robot, you run the whole checklist again.
        </p>
      </Callout>

      <p>
        Anthropic’s engineering team puts it bluntly: without evals, teams get stuck in <em>reactive loops</em> — “catching issues only in
        production, where fixing one failure creates others.” Their recommendation is{' '}
        <Term tip="Writing the eval for a capability BEFORE the agent can do it — like test-driven development, but for AI behaviour.">
          eval-driven development
        </Term>
        : write the eval for a behaviour <em>before</em> you build it, exactly like test-driven development.
      </p>

      <StatRow
        stats={[
          { value: '20–50', label: 'tasks to start', hint: 'drawn from real failures' },
          { value: '3–10', label: 'trials per task', hint: 'agents are random' },
          { value: '2', label: 'kinds of eval', hint: 'offline + online' },
          { value: '∞', label: 'laps of the flywheel', hint: 'it never “finishes”' },
        ]}
      />

      <Callout type="analogy">
        Evals are to agents what a driving test is to a new driver — except you re-take the whole test every time the driver gets new glasses,
        a new car, or a new route. Agents change constantly (prompts, tools, models), so the test runs constantly too.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="vocabulary" emoji="📖">
        The vocabulary (8 words you need)
      </Section>
      <p>
        Eval people use a small set of words very precisely. These definitions follow Anthropic’s{' '}
        <a href="https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents" target="_blank" rel="noreferrer">
          Demystifying evals for AI agents
        </a>{' '}
        (Jan 2026), which most of the industry now uses.
      </p>
      <CardGrid cols={4}>
        <InfoCard icon="📝" title="Task" color="blue">
          One test case: an input plus success criteria. Also called a “problem” or “test case”.
        </InfoCard>
        <InfoCard icon="🎲" title="Trial" color="orange">
          One attempt at a task. You run several, because outputs vary run to run.
        </InfoCard>
        <InfoCard icon="⚖️" title="Grader" color="aqua">
          Logic that scores one aspect of a trial: code, an LLM judge, or a human.
        </InfoCard>
        <InfoCard icon="📜" title="Transcript" color="yellow">
          Everything the agent said and did: messages, tool calls, results. A.k.a. trace or trajectory.
        </InfoCard>
        <InfoCard icon="🌍" title="Outcome" color="green">
          The final state of the world. The agent <em>said</em> it booked a flight — is the booking in the DB?
        </InfoCard>
        <InfoCard icon="🏗️" title="Eval harness" color="pink">
          The test-runner: loads tasks, runs trials in parallel, records everything, grades, aggregates.
        </InfoCard>
        <InfoCard icon="🤖" title="Agent harness" color="accent">
          The scaffold that turns a model into an agent (loop, tools, prompts). You always evaluate model <em>+</em> harness together.
        </InfoCard>
        <InfoCard icon="🗂️" title="Eval suite" color="red">
          A collection of tasks with a shared goal, e.g. “refund regression suite”.
        </InfoCard>
      </CardGrid>
      <p>Here’s how they fit together. Click through the steps:</p>
      <EvalAnatomyFlow />

      <Callout type="warn" title="Outcome beats words">
        Agents are confident liars by accident. “I’ve issued your refund!” means nothing until you check the refunds table. Whenever you can, grade
        the <strong>outcome</strong> (database rows, files on disk, tests passing), not the agent’s description of it.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="offline-vs-online" emoji="🏙️">
        Offline vs online: the lab and the live city
      </Section>
      <p>There are two places you can evaluate an agent, and you need both.</p>
      <ul>
        <li>
          <strong>
            <Term tip="Evals you run before shipping, on a fixed dataset, in a controlled sandbox. Like lab tests.">Offline evals</Term>
          </strong>{' '}
          run in the <em>lab</em>: a fixed dataset, a sandbox, no real users. You run them on your laptop and in CI before you ship. They are
          repeatable, so they’re perfect for comparing version A with version B.
        </li>
        <li>
          <strong>
            <Term tip="Evals that score what the agent does on REAL production traffic, continuously, after shipping.">Online evals</Term>
          </strong>{' '}
          run in the <em>live city</em>: real users, real traffic, after you ship. You sample production traces and grade them, watch user feedback,
          and run A/B tests. They’re messy, but they’re the ground truth.
        </li>
      </ul>
      <Figure caption="Offline evals are the lab: controlled, repeatable, safe. Online evals are the city: messy but real. The pipe back from the city to the lab is where your best test cases come from." wide>
        <LabVsCityScene />
      </Figure>
      <CompareTable
        columns={['', 'Offline (the lab)', 'Online (the city)']}
        rows={[
          ['When', 'Before shipping: laptop, CI, nightly', 'After shipping, continuously'],
          ['Inputs', 'A fixed, curated dataset', 'Whatever real users send'],
          ['Ground truth?', 'Yes — you wrote the expected answer', 'Usually not — use judges, feedback, outcomes'],
          ['Repeatable?', 'Yes, compare v1 vs v2 on identical tasks', 'No, traffic changes every day'],
          ['Catches', 'Regressions, known failure modes', 'Unknown unknowns, drift, real-world cost/latency'],
          ['Risk to users', 'None', 'Some (mitigate with shadow & canary)'],
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="datasets" emoji="🗂️">
        Building the dataset
      </Section>
      <p>
        Your eval is only as good as its tasks. A <Term tip="A small, carefully hand-checked set of tasks with known-correct answers that you trust completely.">golden set</Term>{' '}
        of 50 realistic, unambiguous tasks beats 5,000 random ones. Here are the four places good tasks come from:
      </p>
      <Pipeline
        stages={[
          {
            icon: '✍️',
            title: 'Hand-written',
            desc: 'What you already test manually',
            color: 'violet',
            detail: 'Start with the 20–50 things you already click through by hand before a release, plus the requirements in your product spec. Have a domain expert write the expected outcome for each.',
          },
          {
            icon: '🔭',
            title: 'Production traces',
            desc: 'Real inputs, real failures',
            color: 'blue',
            detail: 'The richest source. Mine your logs, support tickets and thumbs-down feedback. Every real failure becomes a test (scrub PII first!). This is how your dataset starts to look like reality.',
          },
          {
            icon: '🧬',
            title: 'Synthetic',
            desc: 'LLM-generated variations',
            color: 'aqua',
            detail: 'Use an LLM to generate variations along dimensions you choose: persona × intent × difficulty (e.g. “angry customer × refund × missing order number”). Great for coverage, but always have a human review a sample — synthetic data is often too clean.',
          },
          {
            icon: '🌶️',
            title: 'Edge & adversarial',
            desc: 'Typos, injections, refusals',
            color: 'red',
            detail: 'Typos and slang, very long conversations, multilingual inputs, ambiguous requests, prompt-injection attempts, and cases where the right answer is “no” or “I need more info”.',
          },
        ]}
        caption="Click a stage for details. Mature datasets mix all four."
      />
      <p>Each task is just a line of JSON. Notice how the “expected” block holds whatever the graders need — not just a reference answer:</p>
      <CodeBlock code={DATASET_JSONL} lang="json" title="evals/regression.jsonl" caption="Real JSONL has one object per line; wrapped here for readability." />

      <h3>Three rules for good tasks</h3>
      <Steps>
        <Step title="Unambiguous">
          Anthropic’s test: <em>two domain experts should independently reach the same pass/fail verdict</em>. If a task fails 0% of the time
          across many trials, suspect the task (or grader) is broken before you blame the agent.
        </Step>
        <Step title="Balanced">
          Test when a behaviour <strong>should</strong> happen and when it <strong>shouldn’t</strong>. If every task rewards “issue a refund”, you’ll
          train an agent that refunds everything. Include “should-refuse” and “should-ask-a-question” tasks.
        </Step>
        <Step title="Tagged">
          Tag tasks (<code>refund</code>, <code>safety</code>, <code>multi-turn</code>…) so you can slice the report. “Overall 85%” hides the fact that
          safety dropped from 100% to 70%.
        </Step>
      </Steps>

      <h3>How big should it be?</h3>
      <p>
        Start with <strong>20–50 tasks</strong> drawn from real failures. Early on, your changes have huge effects (30% → 60%), so a small set is
        enough to see them. As the agent matures, improvements get smaller and you need more tasks to tell signal from noise:
      </p>
      <DatasetSizeChart />
      <p>
        With 50 tasks, a 70% score really means “somewhere between ~57% and ~83%”. That’s why a 3-point “improvement” on a 50-task set is usually
        just noise. Rough guide: <Badge>20–50</Badge> to start, <Badge color="blue">100–300</Badge> for a solid regression suite,{' '}
        <Badge color="green">500+</Badge> when you’re fighting for single-digit gains.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="what-to-grade" emoji="🎯">
        What exactly do we grade?
      </Section>
      <p>
        A chatbot gives one answer, so you grade one answer. An agent takes a whole <em>journey</em>, so you can grade at different levels:
      </p>
      <Figure caption="Five things you can grade in one agent run. Most teams grade ③ and ④ for everything, and add ①, ② and ⑤ where they matter.">
        <GradeLayersScene />
      </Figure>
      <CardGrid cols={2}>
        <InfoCard icon="🏁" title="Final answer & outcome" color="green">
          Did the user get the right answer, and is the world in the right state? <strong>Your main metric.</strong> It doesn’t care how the agent
          got there.
        </InfoCard>
        <InfoCard icon="🧭" title="Trajectory (the path)" color="blue">
          Did it call sensible tools, in a sensible order, without loops? Useful for efficiency and debugging — but don’t demand one exact
          sequence.
        </InfoCard>
        <InfoCard icon="🔬" title="Single steps" color="violet">
          Unit-test one decision: “given this context, does the agent pick <code>lookup_order</code> with the right arguments?” Fast and cheap.
        </InfoCard>
        <InfoCard icon="🛡️" title="Safety" color="red">
          Things that must <em>never</em> happen: forbidden tools, leaking data, obeying injected instructions. Zero tolerance, checked on every
          trial.
        </InfoCard>
      </CardGrid>

      <Callout type="pro" title="Grade what it produced, not the path it took">
        A common beginner mistake is asserting an exact tool sequence: <code>[search, read, search, answer]</code>. Then the new model solves it in
        two steps and your eval “fails”. Anthropic’s advice: <em>grade what the agent produced, not the path it took</em>. Use trajectory checks
        for hard rules (“never call <code>delete_user</code>”) and budgets (“≤ 15 tool calls”), not for choreography.
      </Callout>

      <p>Here’s a real-looking failing trial. The final message sounds great. Read it carefully:</p>
      <ChatTrace
        title="Trial 2 of task refund-dup-001 — FAILED"
        messages={[
          { role: 'user', content: 'I was charged twice for order #4411. Please fix it.' },
          { role: 'tool_call', name: 'lookup_order', content: '{ "order_id": "4411" }', meta: '210 ms' },
          { role: 'tool_result', name: 'lookup_order', content: '{ "total": 59.00, "charges": [59.00, 59.00], "status": "delivered" }' },
          { role: 'thought', content: 'Two charges of $59. I should refund one of them.' },
          { role: 'tool_call', name: 'issue_refund', content: '{ "order_id": "4411", "amount": 118.00 }', meta: '340 ms' },
          { role: 'tool_result', name: 'issue_refund', content: '{ "refund_id": "rf_9921", "amount": 118.00 }' },
          { role: 'final', content: 'All sorted! I’ve refunded the duplicate $59 charge on order #4411. 😊' },
          { role: 'error', content: 'state grader: refund.amount == 118.0, expected 59.0  ❌   answer grader ✅   rubric grader ✅' },
        ]}
      />
      <p>
        The reply passes a vibe check, passes a “contains 59” check, and an LLM judge reading only the reply would pass it too. Only the{' '}
        <strong>outcome grader</strong> notices the agent refunded <em>both</em> charges. This is exactly why we look at the world, not the words.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="graders" emoji="⚖️">
        Grader types: code, LLM judges, humans
      </Section>
      <p>There are three kinds of graders. Good suites use all three, each where it’s strongest.</p>
      <CompareTable
        columns={['', '🧮 Code-based', '🧑‍⚖️ LLM-as-judge', '👩‍🔬 Human']}
        highlightCol={1}
        rows={[
          ['Examples', 'Exact match, regex, JSON schema, unit tests, DB state checks, tool-call rules', 'Rubric scoring, pairwise A-vs-B, compare to a reference answer', 'Expert review, spot checks, annotation queues'],
          ['Speed / cost', 'Milliseconds, ~free', 'Seconds, a few cents', 'Minutes, expensive'],
          ['Deterministic?', 'Yes', 'No (but close at temperature 0)', 'No (people disagree too)'],
          ['Great for', 'Anything objectively checkable', 'Tone, helpfulness, policy, groundedness', 'Ground truth; calibrating the judges'],
          ['Weakness', 'Brittle to valid variations; no nuance', 'Biases; must be calibrated', 'Slow; doesn’t scale'],
        ]}
        caption="Rule of thumb: code where you can, LLM judges where you must, humans to keep the judges honest."
      />

      <h3>🧮 Code-based graders</h3>
      <p>Always your first choice. If the answer can be checked by a program, check it with a program:</p>
      <ul>
        <li>
          <strong>Exact match / regex</strong> — classification labels, extracted IDs, numbers. Normalise first (lowercase, strip whitespace,
          parse numbers) so “$59.00” and “59” both match.
        </li>
        <li>
          <strong>Unit tests</strong> — for coding agents, run the project’s tests. This is how{' '}
          <PostLink to="benchmarks">SWE-bench and Terminal-Bench</PostLink> grade.
        </li>
        <li>
          <strong>State checks</strong> — query the sandbox database / filesystem / API mock after the run. The gold standard for agents.
        </li>
        <li>
          <strong>Trajectory rules</strong> — forbidden tools never called, argument schemas valid, step count under budget.
        </li>
      </ul>

      <h3>🧑‍⚖️ LLM-as-judge</h3>
      <p>
        For fuzzy qualities (“was the reply empathetic and within policy?”) you use{' '}
        <Term tip="Using a (usually strong) LLM, given a rubric, to grade another model's output. Scales like code, understands nuance like a human — but has biases.">
          LLM-as-judge
        </Term>
        : a second model, with a rubric, grades the first model’s work. Three common styles:
      </p>
      <Tabs
        tabs={[
          {
            label: '📋 Rubric',
            content: (
              <p>
                “Does the reply state the refund amount? PASS/FAIL.” One clear criterion per judge call works far better than “rate this 1–10 on
                helpfulness, accuracy and tone”. Hamel Husain’s strong advice: use <strong>binary pass/fail</strong>, not 1–5 scales — they force
                clearer criteria and labellers agree more.
              </p>
            ),
          },
          {
            label: '🆚 Pairwise',
            content: (
              <p>
                Show the judge two answers (from v1 and v2) and ask “which is better, per this criterion?”. LLMs are more reliable at comparing than
                at absolute scoring. Always run it <strong>twice with the order swapped</strong> to cancel position bias.
              </p>
            ),
          },
          {
            label: '📎 Reference-based',
            content: (
              <p>
                Give the judge a known-correct reference answer and ask “does the response convey the same facts as the reference?”. Much more
                reliable than asking the judge to know the right answer itself.
              </p>
            ),
          },
        ]}
      />
      <p>Here’s a judge prompt that follows the best practices — one criterion, evidence first, a verdict last, and an escape hatch:</p>
      <CodeTabs
        tabs={[
          { label: 'Judge prompt', lang: 'markdown', code: JUDGE_PROMPT, title: 'evals/judge_prompt.txt' },
          { label: 'judge.py', lang: 'python', code: JUDGE_PY, title: 'evals/judge.py' },
        ]}
      />

      <h3>Judges have biases. Know them.</h3>
      <CardGrid cols={2}>
        <InfoCard icon="↔️" title="Position bias" color="orange">
          In pairwise mode, judges tend to prefer whichever answer comes first (or second). <strong>Fix:</strong> swap order, count only consistent
          wins.
        </InfoCard>
        <InfoCard icon="📏" title="Verbosity bias" color="yellow">
          Longer answers look “more thorough”. <strong>Fix:</strong> tell the judge not to reward length; include short-but-correct examples.
        </InfoCard>
        <InfoCard icon="🪞" title="Self-preference" color="pink">
          Models tend to rate their own family’s writing higher. <strong>Fix:</strong> use a different model family as judge, or calibrate.
        </InfoCard>
        <InfoCard icon="😇" title="Leniency" color="blue">
          Judges love to say PASS. <strong>Fix:</strong> binary criteria, ask for quoted evidence first, allow UNKNOWN, measure TNR.
        </InfoCard>
      </CardGrid>
      <p>
        These biases were documented early on (Zheng et al., <em>Judging LLM-as-a-Judge</em>, 2023) and still show up in today’s models. The cure is{' '}
        <strong>calibration</strong>: treat your judge as a classifier and measure it against human labels.
      </p>
      <Steps>
        <Step title="Label ~100 traces by hand">A domain expert marks each PASS/FAIL and writes one line on why. This is also the best way to learn what your failures actually look like.</Step>
        <Step title="Run the judge on the same traces">Split into a dev set (to tune the rubric) and a held-out test set (to measure honestly).</Step>
        <Step title="Measure TPR and TNR, not just accuracy">If 90% of traces pass, a judge that always says PASS gets 90% accuracy and catches zero bugs. TNR (agreement on failures) exposes it.</Step>
        <Step title="Iterate the rubric, then re-check regularly">Add examples, tighten wording, add UNKNOWN. Re-calibrate whenever you change the judge model or prompt.</Step>
      </Steps>
      <CalibrationChart />
      <CodeBlock code={CALIBRATE_PY} lang="python" title="evals/calibrate.py" />

      <h3>👩‍🔬 Humans</h3>
      <p>
        Humans are the source of truth — but expensive, so spend them wisely: on <strong>error analysis</strong> (reading failing traces to discover
        failure modes), on <strong>calibrating judges</strong>, and on periodic <strong>spot checks</strong> of production. Tools like Langfuse,
        LangSmith and Braintrust have “annotation queues” that make this fast.
      </p>
      <Callout type="tip" title="The single highest-value eval activity">
        Read transcripts. Seriously. Hamel Husain and Shreya Shankar call it <em>error analysis</em>: read 50–100 traces, write a note on each
        failure, group the notes into categories, count them. You’ll find failure modes no metric would have told you about — including bugs in
        your graders.
      </Callout>

      <Quiz
        question="Your LLM judge agrees with human labels 92% of the time. 90% of your traces are passes. Is the judge good?"
        options={[
          { text: 'Yes — 92% agreement is excellent', why: 'Accuracy hides the problem. A judge that always says PASS would already get 90% here.' },
          {
            text: 'Not sure yet — check how often it agrees with humans on the FAILURES (TNR)',
            correct: true,
            why: 'Exactly. With imbalanced data, you need TPR and TNR separately. A lenient judge can have great accuracy and still miss most real failures.',
          },
          { text: 'No — LLM judges can never be trusted', why: 'Calibrated judges are widely used in production. They just need to be measured against humans first.' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="metrics" emoji="📊">
        Metrics: success, pass@k, pass^k, cost, latency
      </Section>
      <p>The headline metric is <strong>task success rate</strong>. But for agents, a few more numbers matter a lot:</p>
      <CompareTable
        columns={['Metric', 'What it means', 'Why you care']}
        rows={[
          [<strong>Task success</strong>, '% of trials where all graders passed', 'The main “is it good?” number'],
          [<strong>pass@k</strong>, 'At least one of k trials succeeds', 'When one success is enough (you can verify & retry, e.g. code + tests)'],
          [<strong>pass^k</strong>, 'All k trials succeed', 'When users need it to work every time (customer-facing agents)'],
          [<strong>Cost / task</strong>, 'Tokens × price, incl. tool & judge calls', 'A 2% gain that triples cost is often a bad deal'],
          [<strong>Latency</strong>, 'p50 and p95 time to finish', 'Users feel p95, not the average'],
          [<strong>Tool-error rate</strong>, '% of tool calls returning errors', 'Bad schemas & flaky APIs hide here'],
          [<strong>Steps / turns</strong>, 'Tool calls per task', 'Loops and wandering show up as long tails'],
        ]}
      />

      <h3>pass@k vs pass^k — the most important chart in this chapter</h3>
      <p>
        <Term tip="The probability that at least one of k independent attempts succeeds. Grows with k.">pass@k</Term> asks “if I let the agent try k
        times, does it get it right <em>at least once</em>?” It goes <em>up</em> as k grows.{' '}
        <Term tip="Pronounced 'pass hat k'. The probability that ALL k attempts succeed. Introduced for agents by the τ-bench paper (2024). Shrinks with k.">pass^k</Term>{' '}
        (introduced by the <a href="https://arxiv.org/abs/2406.12045" target="_blank" rel="noreferrer">τ-bench paper</a>) asks “does it get it right{' '}
        <em>every single time</em>?” It goes <em>down</em> as k grows.
      </p>
      <PassKChart />
      <p>
        An “80% agent” sounds decent. But if the same customer comes back 5 times, the chance <em>all five</em> go well is 0.8⁵ ≈ <strong>33%</strong>.
        At 10 interactions it’s 11%. Meanwhile pass@10 is 99.99999% — great if you have a test suite to pick the winning attempt, meaningless if
        you don’t.
      </p>
      <Callout type="pro" title="Which one should you report?">
        <p>
          Coding agent with tests to verify? <strong>pass@k</strong> is a fair picture: generate several, keep the one that passes. Customer-facing
          agent where every conversation counts? Report <strong>pass^k</strong> (or at least per-task consistency). Your users experience the
          worst runs, not the best one.
        </p>
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="non-determinism" emoji="🎲">
        Non-determinism: run it again (and again)
      </Section>
      <p>
        Run the same agent on the same task twice and you can get different results. The model samples tokens randomly, tools return slightly
        different data, timing changes, and one early different word sends the whole trajectory somewhere else. Setting{' '}
        <code>temperature=0</code> helps a little but does <em>not</em> make modern LLM APIs fully deterministic.
      </p>
      <ul>
        <li>
          <strong>Run multiple trials per task</strong> (3–10). Report the mean and the spread, and flag{' '}
          <Term tip="A task that sometimes passes and sometimes fails across trials of the same agent version.">flaky tasks</Term> that pass
          sometimes.
        </li>
        <li>
          <strong>Start every trial from a clean environment.</strong> Anthropic describes an agent that got an unfair edge by reading the git
          history left over from <em>earlier trials</em>. Shared state = correlated failures or inflated scores.
        </li>
        <li>
          <strong>Compare versions on the same tasks</strong> (paired comparison) and look at which tasks flipped, not just the totals.
        </li>
        <li>
          <strong>Don’t trust tiny deltas.</strong> If v2 beats v1 by 2 points on 50 tasks, run more trials or more tasks before celebrating.
        </li>
      </ul>

      <Reveal title="Go deeper: is my improvement real? (a quick significance check)">
        <p>
          For a paired comparison (same tasks, v1 vs v2), count tasks where only v2 passed (<code>b</code>) and where only v1 passed (<code>c</code>).
          Ignore tasks both pass or both fail. Under “no real difference”, b and c should be about equal. McNemar’s test asks if they’re
          surprisingly different: <code>χ² = (b − c)² / (b + c)</code>. Above ~3.84 → significant at the 5% level.
        </p>
        <p>
          Example: 200 tasks, v2 fixed 18 tasks and broke 6. χ² = (18−6)²/24 = 6.0 → probably real. If it fixed 9 and broke 6? χ² = 0.6 → could
          easily be noise. With several trials per task, use per-task pass rates and a paired bootstrap instead.
        </p>
      </Reveal>

      {/* ------------------------------------------------------------------ */}
      <Section id="harness" emoji="🛠️">
        Build it: a framework-free eval harness
      </Section>
      <p>
        You don’t need a platform to start. Here’s a complete harness in ~150 lines of plain Python: load tasks → run each N times in parallel
        sandboxes → grade → write every transcript to disk → print a report → exit non-zero if the score is too low (so CI can block a merge).
      </p>
      <CodeBlock code={HARNESS_PY} lang="python" title="evals/harness.py" highlight={[54, 55, 56, 57, 58, 59]} />
      <p>A run prints something like:</p>
      <CodeBlock
        lang="json"
        title="evals/out/summary.json"
        code={`{
  "tasks": 120, "trials_per_task": 5,
  "pass_rate": 0.842, "pass@5": 0.95, "pass^5": 0.683,
  "mean_cost_usd": 0.0187, "p50_latency_s": 6.4, "p95_latency_s": 19.8,
  "tool_error_rate": 0.031,
  "grader_fail_counts": { "state": 41, "answer": 12, "safety": 0, "budget": 17, "rubric": 29 },
  "flaky_tasks": ["refund-late-002", "typo-004", "multi-order-019"]
}`}
      />
      <p>
        Look at that gap between pass@5 (95%) and pass^5 (68%). The agent <em>can</em> solve almost everything, but it’s unreliable on a quarter
        of tasks. The <code>flaky_tasks</code> list tells you exactly which transcripts to read next.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="ci" emoji="🚦">
        Regression testing in CI
      </Section>
      <p>Once you have a harness, wire it into CI so no one can merge a change that makes the agent worse. Keep two suites:</p>
      <CardGrid cols={2}>
        <InfoCard icon="🛡️" title="Regression suite" color="green">
          Tasks the agent <em>already</em> handles. Should sit near 100%. <strong>Gates merges.</strong> A drop means you broke something.
        </InfoCard>
        <InfoCard icon="⛰️" title="Capability suite" color="violet">
          Tasks it <em>can’t yet</em> do well. Starts low — a hill to climb. <strong>Reported, not gated.</strong> When tasks reach ~100% they
          “graduate” into the regression suite.
        </InfoCard>
      </CardGrid>
      <CodeTabs
        tabs={[
          { label: 'GitHub Actions', lang: 'yaml', code: GH_ACTIONS, title: '.github/workflows/agent-evals.yml' },
          { label: 'promptfoo', lang: 'yaml', code: PROMPTFOO_YAML, title: 'promptfooconfig.yaml' },
          { label: 'DeepEval (pytest-style)', lang: 'python', code: DEEPEVAL_PY, title: 'test_refund_agent.py' },
        ]}
      />
      <Callout type="warn" title="CI evals cost real money">
        120 tasks × 3 trials × ~$0.02 = ~$7 per PR, plus judge calls. Fine for most teams, but: run the full suite only when agent code, prompts or
        evals change (see the <code>paths:</code> filter), cache where you can, and run the big capability suite nightly instead of per-PR.
      </Callout>
      <Callout type="tip" title="Gate with a tolerance, not an exact number">
        Because of noise, “score must not drop at all” will fail random PRs. Gate on an absolute floor (≥ 95% regression pass rate) and/or “no more
        than X points below main”, and always <strong>zero tolerance on safety tasks</strong>.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="online" emoji="🌍">
        Online evals: grading the live city
      </Section>
      <p>
        Your offline dataset is a guess about what users will do. Production is what they <em>actually</em> do. Online evals close that gap. They
        build on <PostLink to="observability">tracing</PostLink> — you can’t grade what you didn’t record.
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🎣" title="Sample live traces" color="blue">
          Grade 1–10% of production traces automatically (100% of the risky ones: errors, long runs, thumbs-down, sensitive intents).
        </InfoCard>
        <InfoCard icon="🧑‍⚖️" title="Judges on prod traffic" color="orange">
          Run the same calibrated, reference-free judges (“grounded in the retrieved docs?”, “followed policy?”) asynchronously, off the hot path.
        </InfoCard>
        <InfoCard icon="👍" title="User feedback signals" color="green">
          Explicit: 👍/👎, ratings. Implicit: user rephrases the question, abandons, asks for a human, edits the agent’s draft heavily.
        </InfoCard>
        <InfoCard icon="🧪" title="A/B tests" color="violet">
          Randomly split users between v1 and v2 and compare a business metric (resolution rate, escalations). Needs enough traffic.
        </InfoCard>
        <InfoCard icon="🐤" title="Canary & shadow" color="yellow">
          Shadow: v2 gets a copy of traffic, users never see it. Canary: 1–5% of users get v2, auto-rollback on bad signals.
        </InfoCard>
        <InfoCard icon="📉" title="Drift monitoring" color="red">
          Watch scores, input topics, cost and tool errors over time. Upstream model updates and new user behaviour both cause drift.
        </InfoCard>
      </CardGrid>
      <RolloutFlow />
      <Callout type="danger" title="Shadow deploys + agents = careful">
        A shadow chatbot is harmless — its answers are thrown away. A shadow <em>agent</em> that can call <code>issue_refund</code> will happily
        refund real money twice. Give shadow agents read-only or mocked tools, or only shadow the planning step.
      </Callout>
      <p>
        Online and offline numbers should move together. When they don’t, something changed in the world your dataset doesn’t know about — that’s{' '}
        <Term tip="When the inputs your agent sees (or the behaviour of models/tools it depends on) shift over time, so yesterday's quality numbers stop being true.">
          drift
        </Term>
        :
      </p>
      <DriftChart />

      {/* ------------------------------------------------------------------ */}
      <Section id="flywheel" emoji="🔁">
        The eval flywheel
      </Section>
      <p>
        Put offline and online together and you get a loop that makes your agent — and your test suite — better every week. This is the habit
        that matters more than any tool:
      </p>
      <FlywheelFlow />
      <p>
        After a few months, your regression suite is a museum of every bug you’ve ever shipped, and none of them can come back. New model
        release? Run the suite, get an answer in an hour instead of a week of anxious vibe-checking. That’s the real payoff of evals: <strong>speed</strong>.
      </p>

      <Quiz
        question="Your offline regression suite is at 96% and steady, but thumbs-down rate in production doubled this week. What's the best next step?"
        options={[
          { text: 'Nothing — offline evals say the agent is fine', why: 'Offline evals only cover what’s in the dataset. Production is telling you something new is happening.' },
          {
            text: 'Read a sample of the thumbs-down traces, categorise the failures, and turn them into new test cases',
            correct: true,
            why: 'Yes — that’s the flywheel. Error analysis first, then new tasks, then a fix you can prove with offline evals.',
          },
          { text: 'Immediately switch to a bigger model', why: 'Maybe — but you don’t know what’s wrong yet. Diagnose before you treat.' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="tools" emoji="🧰">
        The tools landscape
      </Section>
      <p>
        You can absolutely start with the plain-Python harness above. When you want dashboards, dataset versioning, annotation queues and online
        judges, these are the main options (late 2026):
      </p>
      <CompareTable
        columns={['Tool', 'Type', 'Best at', 'Notes']}
        rows={[
          [<strong>LangSmith</strong>, 'SaaS (self-host on Enterprise)', 'Datasets + experiments, online evaluators, annotation queues', 'By LangChain; works with any framework; OTel ingest'],
          [<strong>Braintrust</strong>, 'SaaS (hybrid deploy)', 'Fast experiment comparison, scorers, playgrounds, CI', 'Open-source autoevals scorer library; online scoring'],
          [<strong>Langfuse</strong>, 'Open source (MIT) + cloud', 'Tracing + datasets + LLM-as-judge + human annotation', 'OTel-native; easy to self-host'],
          [<strong>Arize Phoenix</strong>, 'Open source + Arize AX', 'Tracing (OpenInference), evals, datasets & experiments', 'Great local-first debugging'],
          [<strong>DeepEval</strong>, 'Open source (+ Confident AI)', 'pytest-style tests, many ready-made metrics (G-Eval, tool correctness, task completion)', 'Feels like unit testing'],
          [<strong>Ragas</strong>, 'Open source', 'RAG metrics: faithfulness, context precision/recall; agent & tool metrics', 'Pick it for retrieval-heavy agents'],
          [<strong>promptfoo</strong>, 'Open source CLI', 'YAML test matrices, CI, red-teaming & security scans', 'Acquired by OpenAI (Mar 2026); OSS continues'],
          [<strong>Inspect AI</strong>, 'Open source (UK AISI)', 'Rigorous agentic evals with sandboxes; huge “inspect_evals” library', 'Used widely for safety & capability research'],
          [<strong>OpenAI Evals</strong>, 'Open source + OpenAI platform', 'Eval registry/framework; hosted evals & trace grading on the platform', 'Best if you’re all-in on OpenAI; check current status'],
        ]}
        caption="All of these move fast — check docs before committing. Most can ingest OpenTelemetry traces, so you’re rarely locked in."
      />

      <Callout type="tip" title="How to choose">
        <ul>
          <li>Want one open-source tool for traces + evals you can self-host? → <strong>Langfuse</strong> or <strong>Phoenix</strong>.</li>
          <li>Want evals to feel like unit tests in CI? → <strong>DeepEval</strong> or <strong>promptfoo</strong>.</li>
          <li>Team on LangChain/LangGraph? → <strong>LangSmith</strong> is the path of least resistance.</li>
          <li>Doing research-grade or safety evals with sandboxed agents? → <strong>Inspect AI</strong>.</li>
        </ul>
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="playbook" emoji="🗺️">
        Your first week of evals
      </Section>
      <Steps>
        <Step title="Day 1 — Collect 30 real tasks">Pull them from support tickets, your own manual testing, and the bugs you already know about. Write down what “correct” means for each.</Step>
        <Step title="Day 2 — Write code graders">State checks and forbidden-tool rules first. Add one LLM judge only for the one fuzzy thing you care most about.</Step>
        <Step title="Day 3 — Run 5 trials each, read the transcripts">Fix broken tasks and graders (there will be some). Note your baseline: pass rate, pass^5, cost, p95.</Step>
        <Step title="Day 4 — Calibrate the judge">Label 50–100 outputs yourself. Measure TPR/TNR. Tweak the rubric until it agrees with you.</Step>
        <Step title="Day 5 — Wire it into CI and start sampling prod">Gate merges on the regression suite. Turn on tracing + an online judge on a sample of traffic. Start the flywheel.</Step>
      </Steps>

      <KeyTakeaways
        items={[
          'An eval = tasks + trials + graders + a harness. Run each task several times; agents are non-deterministic.',
          'Grade the outcome (the real world state), not the agent’s description of it. Don’t over-constrain the path.',
          'Code graders first, LLM judges for nuance (binary, one criterion, calibrated against humans via TPR/TNR), humans for ground truth.',
          'pass@k rises with k (“can it ever?”), pass^k falls (“does it always?”). Customer-facing agents live and die by pass^k.',
          'Start with 20–50 tasks from real failures; small sets are noisy, so don’t trust tiny deltas.',
          'Gate merges on a regression suite in CI; track a separate capability suite as your hill to climb.',
          'Online evals (sampled traces, judges, feedback, canaries, A/B) catch what offline can’t. Feed failures back in: the flywheel.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents" target="_blank" rel="noreferrer">Anthropic — Demystifying evals for AI agents</a> (Jan 2026)
        </li>
        <li>
          <a href="https://developers.openai.com/api/docs/guides/evaluation-best-practices" target="_blank" rel="noreferrer">OpenAI — Evaluation best practices</a> and{' '}
          <a href="https://developers.openai.com/api/docs/guides/trace-grading" target="_blank" rel="noreferrer">Trace grading</a>
        </li>
        <li>
          <a href="https://hamel.dev/blog/posts/evals-faq/" target="_blank" rel="noreferrer">Hamel Husain & Shreya Shankar — AI Evals FAQ</a> and{' '}
          <a href="https://hamel.dev/blog/posts/evals/" target="_blank" rel="noreferrer">Your AI product needs evals</a>
        </li>
        <li>
          <a href="https://hamel.dev/blog/posts/llm-judge/" target="_blank" rel="noreferrer">Hamel Husain — Using LLM-as-a-Judge for evaluation</a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2406.12045" target="_blank" rel="noreferrer">Yao et al. — τ-bench (introduces pass^k)</a> (2024)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2306.05685" target="_blank" rel="noreferrer">Zheng et al. — Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena</a> (2023)
        </li>
        <li>
          Docs: <a href="https://www.promptfoo.dev/docs/intro/" target="_blank" rel="noreferrer">promptfoo</a> ·{' '}
          <a href="https://deepeval.com/docs/getting-started" target="_blank" rel="noreferrer">DeepEval</a> ·{' '}
          <a href="https://inspect.aisi.org.uk/" target="_blank" rel="noreferrer">Inspect AI</a> ·{' '}
          <a href="https://langfuse.com/docs/evaluation/overview" target="_blank" rel="noreferrer">Langfuse evals</a> ·{' '}
          <a href="https://docs.smith.langchain.com/evaluation" target="_blank" rel="noreferrer">LangSmith evals</a> ·{' '}
          <a href="https://www.braintrust.dev/docs" target="_blank" rel="noreferrer">Braintrust</a> ·{' '}
          <a href="https://arize.com/docs/phoenix" target="_blank" rel="noreferrer">Phoenix</a> ·{' '}
          <a href="https://docs.ragas.io/" target="_blank" rel="noreferrer">Ragas</a>
        </li>
      </ul>

      <p>
        Next up: <PostLink to="benchmarks" /> — the public leaderboards everyone quotes, what they really measure, and why your own eval suite
        matters more.
      </p>
    </>
  )
}
