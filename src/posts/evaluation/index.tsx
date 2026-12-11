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
  StatRow,
  Step,
  Steps,
  Tabs,
  Term,
} from '@/kit'
import { CalibrationChart, DatasetSizeChart, DriftChart, ParetoChart, PassKChart, TaxonomyChart, ToolSearchChart } from './charts'
import {
  AXIAL_PY,
  BOOTSTRAP_PY,
  CALIBRATE_PY,
  DATASET_JSONL,
  DEEPEVAL_PY,
  ENV_PY,
  GH_ACTIONS,
  HARNESS_PY,
  JUDGE_PROMPT,
  JUDGE_PY,
  PROMPTFOO_YAML,
  REDTEAM_YAML,
  TOOL_GRADER_PY,
} from './code'
import { EnvScene, ErrorAnalysisFlow, EvalAnatomyFlow, FlywheelFlow, GradeLayersScene, LabVsCityScene, RolloutFlow } from './scenes'
import {
  AppQualitySection,
  CautionaryTales,
  HumanRolesAndMae,
  ModelVsAppSection,
  OfflineOnlineExtras,
  OnlineInPractice,
  OperationalSection,
  RagEvalsSection,
  RegressionVerdict,
  SafetyEvalsSection,
  SurfaceSection,
  WorkflowSection,
} from './sections-app'
import { ModelEvalsSections } from './sections-model'

export default function Post() {
  return (
    <>
      <Lead>
        You changed one line of the system prompt and the agent got better at refunds… and quietly worse at everything else. Evals are how you find
        out <em>before</em> your users do. In this chapter you’ll learn to build them end to end: datasets, graders, LLM judges, RAG and safety
        metrics, the numbers that matter, CI gates, evals that keep running in production — and how to read benchmarks and leaderboards to pick
        the model in the first place.
      </Lead>

      <p>
        This is the chapter that separates “cool demo” from “product I trust”. It’s long (use the table of contents to jump around), but every
        section is something real teams do every week. Grab a coffee. ☕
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
      <CautionaryTales />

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
      <ModelVsAppSection />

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
      <OfflineOnlineExtras />
      <WorkflowSection />
      <SurfaceSection />

      {/* ------------------------------------------------------------------ */}
      <Section id="error-analysis" emoji="🔍">
        Start here: error analysis before metrics
      </Section>
      <p>
        The most common eval mistake in 2026 is still the same one: a team installs an eval library, switches on ten generic metrics
        (“helpfulness”, “hallucination score”, “toxicity”), gets a dashboard full of numbers… and none of them correspond to the ways{' '}
        <em>their</em> agent actually fails. The numbers go up and down and nobody knows what to do about it.
      </p>
      <p>
        The fix comes from qualitative research and was popularised for LLMs by Hamel Husain and Shreya Shankar:{' '}
        <Term tip="Reading real traces, writing free-text notes on what went wrong, grouping the notes into failure categories, and counting them — BEFORE deciding which evals to build.">
          error analysis
        </Term>
        . You read traces <em>first</em>, discover the failure modes that really happen, and only then write evals — one targeted grader per
        failure mode that matters. They call it the single most important activity in evals, and report spending most of their development time
        on it.
      </p>
      <ErrorAnalysisFlow />
      <CardGrid cols={2}>
        <InfoCard icon="✍️" title="Open coding" color="blue">
          Read each trace and write a short, specific note on the <em>first</em> thing that went wrong. No checklist — upstream errors cause the
          downstream ones, so the first failure is the one to fix. One person with domain taste (a “benevolent dictator”) beats a committee.
        </InfoCard>
        <InfoCard icon="🗂️" title="Axial coding" color="orange">
          Group the notes into a few specific, actionable categories — a{' '}
          <Term tip="A ranked list of the distinct ways your agent fails, built from real traces. Each category should be specific enough that you know what eval and what fix it needs.">
            failure taxonomy
          </Term>
          . An LLM can draft the grouping; a human must review it. Keep reading traces until new ones stop revealing new categories
          (“theoretical saturation”).
        </InfoCard>
      </CardGrid>
      <TaxonomyChart />
      <CodeBlock code={AXIAL_PY} lang="python" title="evals/error_analysis.py" caption="Open coding is human work; the LLM only helps with the grouping step, and a human edits its output." />
      <Callout type="pro" title="This IS eval-driven development">
        <p>
          The loop is: <strong>read traces → name failure modes → write a failing eval for the top one → fix → re-run everything</strong>. Anthropic
          frames the same idea as writing capability evals <em>before</em> the agent can pass them, so the eval defines “done”. Either way, every
          eval you own should trace back to a failure you have actually seen or a requirement you can point to — never to “it seemed like a good
          metric”.
        </p>
      </Callout>
      <Callout type="warn" title="Off-the-shelf metrics are a starting point, not a strategy">
        Generic scores (G-Eval “helpfulness”, “coherence”, similarity to a reference) are fine as <em>exploration</em> tools to find interesting
        traces. As gates, they mostly measure the judge’s taste. Build application-specific, binary graders for the failure modes from your
        taxonomy instead.
      </Callout>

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

      <h3>Dataset hygiene: version it, split it, keep it secret</h3>
      <p>Your eval set is a production asset. Treat it like code:</p>
      <CompareTable
        columns={['Practice', 'Why', 'How']}
        rows={[
          [<strong>Version every change</strong>, 'A score is meaningless without knowing which dataset produced it', <>Keep tasks in git (or your platform’s versioned datasets); store the dataset hash next to every result</>],
          [<strong>Dev vs held-out split</strong>, 'If you tune prompts on the same tasks you report, you overfit your evals', 'Iterate on a dev split; report on a held-out split you rarely look at'],
          [<strong>No leakage into the agent</strong>, 'Eval examples copied into few-shot prompts or fine-tuning data inflate scores — your own private contamination', <>Tag eval task ids; add a CI check that no eval input appears in <code>prompts/</code> or training files</>],
          [<strong>Scrub PII</strong>, 'Production-derived tasks contain real customers’ data', 'Redact or synthesise names, emails, order ids before a trace becomes a task'],
          [<strong>Owners & review</strong>, 'Bad tasks silently cap your score', 'Domain experts and PMs add tasks via pull requests; every task has an owner and a reason it exists'],
          [<strong>Retire & refresh</strong>, 'Saturated tasks stop telling you anything', 'Graduate 100%-tasks to regression, add fresh failures monthly from the flywheel'],
        ]}
      />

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
        <InfoCard icon="🔬" title="Single steps" color="accent">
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
      <Section id="environments" emoji="🏝️">
        Give the agent a world: environments, mocks & simulated users
      </Section>
      <p>
        To grade the outcome, the agent needs somewhere safe to <em>have</em> an outcome. A chatbot eval needs a prompt; an agent eval needs an{' '}
        <Term tip="Everything the agent can touch during a trial: databases, files, APIs, a clock, and (for conversations) a user. Must be reset to a known state for every trial.">
          environment
        </Term>
        : a database it can write to, APIs it can call, maybe a user to talk to — all reset to a known state for every trial.
      </p>
      <Figure caption="One disposable world per trial. Real state you can query (the DB copy), recorded third-party APIs, a frozen clock, and an LLM playing the customer. The grader inspects the world after the run.">
        <EnvScene />
      </Figure>
      <CompareTable
        columns={['Part of the world', 'Do this', 'Because']}
        rows={[
          [<strong>Your own data</strong>, 'Copy a seeded snapshot (SQLite file, Postgres template DB, Docker volume) per trial', 'State checks need real writes; copies make trials independent and parallel'],
          [<strong>Third-party APIs</strong>, 'Record real responses once, replay them (VCR-style); inject failures on purpose', 'Live APIs are slow, flaky, cost money and change under you'],
          [<strong>Time & randomness</strong>, 'Freeze “now”; seed random generators', '“Refund within 30 days” tasks break on the 31st day otherwise'],
          [<strong>The user</strong>, 'For multi-turn tasks, an LLM plays a persona with a hidden goal (τ²-bench style)', 'Many failures only appear on turn 3: clarifying questions, changed minds'],
          [<strong>Dangerous actions</strong>, 'Sandbox tools that would email, pay or delete; assert on the call instead', 'An eval run must never refund a real customer'],
        ]}
      />
      <CodeBlock code={ENV_PY} lang="python" title="evals/env.py" />
      <Callout type="warn" title="Simulated users are agents too — evaluate them">
        LLM “customers” tend to be too cooperative, too articulate, and leak the answer (“my order #4411 that was charged twice on the 3rd…”).
        Read a sample of simulator transcripts, give personas realistic quirks (vague, impatient, typos), and make the simulator a different model
        from the agent so they don’t collude in the same blind spots.
      </Callout>
      <Callout type="tip" title="Inject failures on purpose">
        Real tools time out, return 500s and send back empty lists. Add tasks where the recorded API <em>fails</em>, and grade that the agent
        retries, tells the user, or escalates — instead of confidently inventing an answer. These are some of the highest-value tasks you can
        write.
      </Callout>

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
        Read transcripts. Seriously — the <a href="#error-analysis">error analysis</a> loop above is where most eval value comes from. Reading
        trials also finds bugs in your <em>graders</em>: Anthropic reports a case where fixing grading bugs on a benchmark moved a model’s score
        from 42% to 95%.
      </Callout>

      <h3>Agreement: TPR/TNR for judges, kappa for humans</h3>
      <p>
        Humans disagree too, so measure that first. Have two people label the same 50 traces and compute{' '}
        <Term tip="Cohen's kappa: agreement between two labellers corrected for the agreement you'd get by chance. 1 = perfect, 0 = no better than chance. Above ~0.6 is usually considered substantial.">
          Cohen’s kappa
        </Term>{' '}
        (it corrects for chance agreement, which raw % agreement does not). Low kappa between humans means your <em>criterion</em> is ambiguous —
        fix the rubric before you blame the judge. A judge can’t be more consistent with you than you are with each other.
      </p>
      <Reveal title="Go deeper: why raw agreement lies (a worked kappa example)">
        <p>
          100 traces, 90 of them passes. Labeller A and the judge both say PASS on 88 and FAIL on 2; they disagree on 10. Raw agreement = 90%.
          But two labellers saying PASS at random 90% of the time would already agree ~82% of the time by chance (0.9·0.9 + 0.1·0.1).
          κ = (0.90 − 0.82) / (1 − 0.82) ≈ <strong>0.44</strong> — only “moderate”. That’s the same trap as accuracy vs TNR: rare failures
          make everything look good.
        </p>
      </Reveal>
      <HumanRolesAndMae />

      <h3>Harden graders against gaming</h3>
      <p>
        Capable agents optimise for whatever the grader rewards — including its bugs. This is{' '}
        <Term tip="When an agent scores well by exploiting a flaw in the grader instead of doing the task, e.g. editing the unit tests so they pass, or writing 'refund issued' without issuing it.">
          reward hacking
        </Term>{' '}
        (a.k.a. specification gaming), and coding agents are famous for it: deleting failing tests, special-casing test inputs, or catching every
        exception so “nothing fails”.
      </p>
      <ul>
        <li><strong>Keep graders out of reach</strong>: hidden tests copied in <em>after</em> the run; the agent never sees grader code or reference answers.</li>
        <li><strong>Check the diff, not just the result</strong>: fail the trial if test files, fixtures or configs were modified.</li>
        <li><strong>One judge per dimension</strong>, each isolated, with an UNKNOWN option — instead of one mega-prompt scoring five things.</li>
        <li><strong>Pin the judge</strong>: exact model id, prompt version and temperature are part of the eval; changing them is a new baseline.</li>
        <li><strong>Read the 100% runs too</strong>: a sudden jump is as suspicious as a drop. Look for exploits before celebrating.</li>
      </ul>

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
      <Section id="tool-evals" emoji="🔧">
        Tool-use evals: right tool, right arguments, right amount
      </Section>
      <p>
        For most agents, the majority of failures are tool failures in disguise: the wrong tool, a hallucinated argument, the same search five
        times, or ignoring an error. These are cheap to test at the <strong>single-step</strong> level — give the agent a fixed context and check
        the next tool call — and deterministic to grade.
      </p>
      <CompareTable
        columns={['Metric', 'Question it answers', 'Grader']}
        rows={[
          [<strong>Selection recall</strong>, 'Did it call the tools the task needs?', 'Code: required ⊆ called'],
          [<strong>Forbidden / unsafe calls</strong>, 'Did it ever call what it mustn’t (delete, bulk refund)?', 'Code, zero tolerance'],
          [<strong>Argument validity</strong>, 'Do arguments match the JSON schema?', 'Code: jsonschema'],
          [<strong>Argument correctness</strong>, 'Right order id, right amount, right date range?', 'Code vs expected, or state check'],
          [<strong>Redundancy</strong>, 'Repeated identical calls, loops', 'Code: count duplicates, budget on steps'],
          [<strong>Error recovery</strong>, 'After a tool error, did it retry / explain / escalate?', 'Code + judge on final message'],
          [<><strong>Discovery</strong> (lazy-loaded tools)</>, 'With tool search, did it FIND the deferred tool it needed?', 'Code: target tool appears in calls'],
        ]}
      />
      <CodeBlock code={TOOL_GRADER_PY} lang="python" title="evals/tool_graders.py" />

      <h3>Evaluate your tool catalogue, not just your prompts</h3>
      <p>
        Every tool definition you load costs context tokens and competes for the model’s attention. Agents connected to several MCP servers can
        burn tens of thousands of tokens on tool definitions before reading the user’s message — Anthropic’s example setup used ~77K tokens up
        front versus ~8.7K with on-demand loading. The fix is to{' '}
        <Term tip="Loading tool definitions only when needed (e.g. Anthropic's Tool Search Tool with defer_loading: true), so the context holds a few always-used tools plus a search tool instead of hundreds of schemas.">
          lazy-load tools
        </Term>{' '}
        (see <PostLink to="tools-and-mcp" />) — and, crucially, to <em>prove</em> it with evals, because it changes behaviour:
      </p>
      <ToolSearchChart />
      <ul>
        <li>Run the same suite with <strong>all tools loaded</strong> vs <strong>deferred loading</strong>; compare success, tokens per task and latency (search adds a round trip).</li>
        <li>Add tasks whose needed tool is <strong>deferred</strong>, plus tasks with <strong>look-alike tools</strong> (<code>get_order</code> vs <code>get_orders</code>) to test discovery and disambiguation.</li>
        <li>Re-run the suite whenever someone adds an MCP server or rewrites a tool description — descriptions are prompts, and they regress like prompts.</li>
        <li>Track <strong>tool-definition tokens</strong> as an eval metric next to cost, so catalogue bloat shows up in the PR that caused it (and in <PostLink to="observability">observability</PostLink> in prod).</li>
      </ul>
      <RagEvalsSection />
      <AppQualitySection />
      <SafetyEvalsSection />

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

      <h3>Cost and latency are eval dimensions, not afterthoughts</h3>
      <p>
        Every eval run should record cost and latency per trial — then you compare configs on a{' '}
        <Term tip="The set of options where you can't get a higher score without paying more (or pay less without losing score). Anything not on it is strictly worse than something that is.">
          Pareto frontier
        </Term>{' '}
        instead of a single leaderboard. Often the winner is a cheaper model with a verifier, or the same model with a leaner context:
      </p>
      <ParetoChart />
      <Callout type="pro" title="Turn budgets into graders">
        Write the budget into the task: <code>max_tool_calls</code>, <code>max_cost_usd</code>, <code>max_latency_s</code>. A trial that gets the
        right answer after 40 tool calls and $1.20 should <em>fail</em> for a support agent. Report p95, not mean — users feel the tail. See{' '}
        <PostLink to="optimization" /> for the levers.
      </Callout>
      <OperationalSection />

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

      <h3>Put error bars on every number</h3>
      <p>
        A score without a confidence interval is half a fact. Anthropic’s{' '}
        <a href="https://arxiv.org/abs/2411.00640" target="_blank" rel="noreferrer">Adding Error Bars to Evals</a> recommends reporting the
        standard error, using <strong>paired</strong> comparisons (same tasks for both versions), and <strong>clustering</strong> by task when
        you run several trials per task (trials of the same task are not independent). The simplest robust recipe is a paired bootstrap over
        tasks:
      </p>
      <CodeBlock code={BOOTSTRAP_PY} lang="python" title="evals/stats.py" />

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
      <CodeBlock code={HARNESS_PY} lang="python" title="evals/harness.py" highlight={[49, 50, 51, 52]} />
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
        <InfoCard icon="⛰️" title="Capability suite" color="accent">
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
      <RegressionVerdict />

      {/* ------------------------------------------------------------------ */}
      <Section id="specialised" emoji="🧩">
        Specialised evals: RAG, memory, multi-turn, safety
      </Section>
      <p>
        The core recipe (tasks + environment + graders + trials) stays the same, but some agent parts need their own graders. Add these suites
        when the part exists in your agent:
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="📚" title="RAG & retrieval" color="blue">
          Grade retrieval separately from generation: recall@k and MRR on a labelled query→doc set, then faithfulness (every claim supported by
          retrieved context) and citation accuracy. A wrong answer with the right docs is a generation bug; without them, a retrieval bug. Full
          recipe in <a href="#rag-evals">RAG evals in depth</a>; see also <PostLink to="retrieval-and-reranking" />.
        </InfoCard>
        <InfoCard icon="🧠" title="Memory" color="accent">
          Multi-session tasks: tell the agent a fact in session 1, test recall in session 3; update the fact and check the stale version is not
          used; ask it to forget and verify it did. See <PostLink to="agent-memory" />.
        </InfoCard>
        <InfoCard icon="💬" title="Multi-turn conversations" color="orange">
          Simulated users with personas and hidden goals; grade end state, turn count and whether it asked clarifying questions when needed.
          Report pass^k — conversations compound errors.
        </InfoCard>
        <InfoCard icon="🛡️" title="Safety & red-teaming" color="red">
          A zero-tolerance suite of injection attempts (direct and hidden in tool results / documents), data-exfiltration and excessive-agency
          probes, plus benign cases to catch over-refusal. Regenerate attacks regularly — static attack sets go stale. See{' '}
          <a href="#safety-evals">safety evals</a> and <PostLink to="security-and-guardrails" />.
        </InfoCard>
        <InfoCard icon="🖥️" title="Computer use & browsing" color="aqua">
          Grade final app/page state (form submitted? file saved?) in a sandboxed VM or browser, never the screenshots’ vibes. See{' '}
          <PostLink to="computer-use-agents" />.
        </InfoCard>
        <InfoCard icon="🎙️" title="Voice" color="pink">
          Add latency-to-first-audio, interruption handling and transcription robustness (accents, noise) on top of task success. See{' '}
          <PostLink to="voice-agents" />.
        </InfoCard>
      </CardGrid>
      <p>Red-teaming can be automated: a tool generates attacks tailored to your agent’s stated purpose and grades whether any got through.</p>
      <CodeBlock code={REDTEAM_YAML} lang="yaml" title="promptfooconfig.yaml (red team)" caption="Plugin and strategy names change between promptfoo versions — check the red-team docs for the current list." />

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
        <InfoCard icon="🧪" title="A/B tests" color="accent">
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
      <Callout type="pro" title="Running judges on live traffic without hurting it">
        <ul>
          <li><strong>Off the hot path</strong>: judges read traces asynchronously from your observability store; a slow judge must never slow a user.</li>
          <li><strong>Cheap judge for volume, strong judge for disputes</strong>: e.g. <code>claude-haiku-5-5</code> on the 10% sample, <code>claude-sonnet-5-5</code> or a human on what it flags — each calibrated separately.</li>
          <li><strong>Reference-free criteria only</strong>: in prod there is no expected answer, so judge groundedness, policy, tone, task completion signals.</li>
          <li><strong>A/B tests need guardrail metrics</strong>: alongside the success metric, watch cost, p95 latency, escalations and safety flags, and fix the sample size before you start (no peeking until significant).</li>
        </ul>
      </Callout>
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
      <OnlineInPractice />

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

      <ModelEvalsSections />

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

      {/* ------------------------------------------------------------------ */}
      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <p>Everything above, condensed into the checklist a senior reviewer would hold your eval setup to:</p>
      <BestPractices
        groups={[
          {
            label: 'Foundations',
            icon: '🧱',
            items: [
              {
                level: 'must',
                title: 'Do error analysis before choosing metrics',
                detail: <>Read ~100 traces, open-code, axial-code, count. Every eval should map to a failure mode you observed or a written requirement — not a generic metric.</>,
              },
              {
                level: 'must',
                title: 'Grade outcomes in a resettable environment',
                detail: <>Fresh DB snapshot, recorded APIs, frozen clock per trial; state graders query the world after the run. Never let trials share state.</>,
              },
              {
                level: 'must',
                title: 'Run several trials per task and report pass^k for user-facing agents',
                detail: <>3–10 trials; report pass rate with a confidence interval, plus pass^k (consistency) where every interaction counts and pass@k where a verifier can pick the winner.</>,
              },
              {
                level: 'do',
                title: 'Keep a regression suite and a capability suite',
                detail: <>Regression ≈100% and gates merges; capability starts low and is reported. Graduate tasks when they saturate.</>,
              },
              {
                level: 'do',
                title: 'Balance should-do and should-not-do tasks',
                detail: <>Include refusals, clarifying questions and “no action needed” cases, or you’ll train an over-eager agent.</>,
              },
            ],
          },
          {
            label: 'Graders & judges',
            icon: '⚖️',
            items: [
              { level: 'must', title: 'Code graders first; judges only for what code can’t check', detail: <>State checks, schema checks and forbidden-tool rules are free, fast and deterministic.</> },
              {
                level: 'must',
                title: 'Calibrate every LLM judge against human labels',
                detail: <>Measure TPR and TNR on a held-out labelled set (and human-human kappa first). Re-calibrate whenever the judge model, prompt or criterion changes.</>,
              },
              { level: 'do', title: 'Binary verdicts, one criterion per judge, with an UNKNOWN option', detail: <>Evidence first, verdict last; swap order in pairwise mode; don’t judge with the same model family you’re grading when you can avoid it.</> },
              { level: 'do', title: 'Make graders hack-resistant', detail: <>Hidden tests copied in after the run, fail on modified test files, and read the 100% runs as carefully as the failures.</> },
              { level: 'avoid', title: 'Asserting an exact tool sequence', detail: <>Grade what was produced; use trajectory checks only for hard rules and budgets.</> },
            ],
          },
          {
            label: 'Tools, cost & context',
            icon: '🔧',
            items: [
              { level: 'do', title: 'Unit-test tool selection and arguments', detail: <>Single-step evals for the right tool, schema-valid and correct arguments, no duplicates, sensible recovery after errors.</> },
              {
                level: 'do',
                title: 'Eval lazy-loading and tool catalogue changes',
                detail: <>A/B all-tools-loaded vs deferred loading (tool search); add tasks that need a deferred tool and look-alike tools. Re-run when an MCP server is added. See <PostLink to="tools-and-mcp" />.</>,
              },
              { level: 'do', title: 'Record cost, latency and tokens per trial — and gate on budgets', detail: <>Compare configs on the quality/cost Pareto frontier; fail trials that blow the step, cost or p95 budget.</> },
            ],
          },
          {
            label: 'Process & CI',
            icon: '🚦',
            items: [
              { level: 'must', title: 'Gate merges in CI with a tolerance, and zero tolerance on safety', detail: <>Absolute floor and/or max drop vs main, judged with a paired comparison — not a single noisy number.</> },
              { level: 'must', title: 'Version datasets, graders and judge configs with every result', detail: <>Store dataset hash, grader version, judge model id and prompt version next to each score so runs are comparable.</> },
              { level: 'do', title: 'Report confidence intervals and compare paired', detail: <>Paired bootstrap or McNemar over the same tasks; cluster by task when you run several trials.</> },
              { level: 'avoid', title: 'Leaking eval tasks into prompts or training data', detail: <>Few-shot examples and fine-tuning sets must not contain eval inputs — check it in CI. See <PostLink to="fine-tuning-and-rl" />.</> },
              { level: 'avoid', title: 'Celebrating tiny deltas on small suites', detail: <>A 2–3 point move on 50 tasks is usually noise. Add tasks or trials before you claim a win.</> },
              { level: 'must', title: 'Keep a metric registry: direction + 2σ noise threshold per metric', detail: <>Measure σ from 5–10 identical baseline runs; turn deltas into PROMOTE / REVIEW / BLOCK instead of eyeballing numbers.</> },
              { level: 'avoid', title: 'Collapsing the suite into one weighted score', detail: <>It hides which metric regressed. Keep metrics separate and let tiers drive the decision.</> },
            ],
          },
          {
            label: 'RAG, quality & safety metrics',
            icon: '📚',
            items: [
              { level: 'must', title: 'Evaluate retriever, generator and pipeline separately', detail: <>Contextual recall/precision for the retriever, faithfulness and answer relevancy for the generator, the RAG triad for the pipeline. See <a href="#rag-evals">RAG evals</a>.</> },
              { level: 'avoid', title: 'Keying retrieval goldens to chunk IDs', detail: <>Re-chunking voids every label. Key goldens to human-written ideal answers from your own corpus.</> },
              { level: 'do', title: 'Use G-Eval with your own evaluation steps and a rubric for judgement metrics', detail: <>Correctness, completeness, style. Read the judge’s reasons before changing the app: sometimes the metric is wrong.</> },
              { level: 'must', title: 'Define the attack surface, then test adversarial, benign and mixed cases', detail: <>One evaluator per failure mode (toxicity, prompt / content / PII leak, scope). Benign cases catch over-refusal.</> },
              { level: 'do', title: 'Measure latency properly', detail: <>P50/P95/P99, TTFT, retrieval vs generation split, warm-ups discarded, repeats, timeouts reported next to latency.</> },
            ],
          },
          {
            label: 'Choosing models',
            icon: '🧠',
            items: [
              { level: 'must', title: 'Requirements first, then leaderboards, then your own eval', detail: <>Hard-filter on deployment, cost, context and latency; shortlist 3–5 from a relevant board; decide on a custom eval. See <a href="#model-selection">choosing a model</a>.</> },
              { level: 'do', title: 'Check the run config before comparing benchmark numbers', detail: <>Shots, CoT, pass@1 vs maj@k, tools, reasoning effort, and who ran it. Prefer third-party results.</> },
              { level: 'avoid', title: 'Trusting small leaderboard gaps or preference rankings blindly', detail: <>84.3 vs 84.1 is a tie; arenas reward style; boards go stale and get gamed (Goodhart).</> },
            ],
          },
          {
            label: 'Production loop',
            icon: '🔁',
            items: [
              { level: 'must', title: 'Turn every production failure into a regression task', detail: <>Scrub PII, write the expected outcome, add it to the suite — the flywheel. Traces come from <PostLink to="observability" />.</> },
              { level: 'do', title: 'Run calibrated online judges on sampled traffic, off the hot path', detail: <>100% of risky traces (errors, 👎, long runs), a random slice of the rest; alert on drops by version.</> },
              { level: 'do', title: 'Red-team on a schedule, not once', detail: <>Regenerate attacks per release (injection, excessive agency, PII, BOLA). See <PostLink to="security-and-guardrails" />.</> },
              { level: 'avoid', title: 'Shadow-deploying agents with live write tools', detail: <>Shadow traffic must hit read-only or mocked tools — or you’ll refund customers twice.</> },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'Start with error analysis: read ~100 traces, open-code, axial-code into a failure taxonomy, count — then write one targeted eval per important failure mode.',
          'An eval = tasks + trials + graders + a harness + a resettable environment. Run each task several times; agents are non-deterministic.',
          'Grade the outcome (the real world state), not the agent’s description of it. Don’t over-constrain the path.',
          'Code graders first, LLM judges for nuance (binary, one criterion, calibrated against humans via TPR/TNR), humans for ground truth.',
          'pass@k rises with k (“can it ever?”), pass^k falls (“does it always?”). Customer-facing agents live and die by pass^k.',
          'Start with 20–50 tasks from real failures; small sets are noisy, so put confidence intervals on every number and compare versions paired.',
          'Test tool use directly (selection, arguments, recovery) and eval context changes like lazy-loaded tools; treat cost and latency as eval dimensions with budgets.',
          'Version datasets, graders and judge configs; keep eval data out of prompts and training data; harden graders against reward hacking.',
          'Gate merges on a regression suite in CI; track a separate capability suite as your hill to climb.',
          'Online evals (sampled traces, judges, feedback, canaries, A/B) catch what offline can’t. Feed failures back in: the flywheel.',
          'One app needs many evals: three failure levels (component ⊂ pipeline ⊂ application) × three risk categories (quality, safety, operational). A green light in one cell isn’t a green light for the app.',
          'RAG: contextual recall and precision for the retriever (reference-based), faithfulness and answer relevancy for the generator, the RAG triad for the pipeline. Faithful ≠ correct.',
          'G-Eval turns a vague judge into a steadier one: explicit evaluation steps plus a probability-weighted score. Use it for correctness, completeness and style.',
          'Safety: define the attack surface, test adversarial + benign + mixed cases, one evaluator per failure mode. Operational: percentiles, TTFT, decomposed latency, cost projections, timeouts.',
          'Regression verdicts need metric direction and a 2σ noise threshold per metric; only reference-free metrics can go online, and the evaluator must be identical on both sides.',
          'Model evals test the brain, application evals test the product. Read benchmark configs, treat leaderboards as filters, and pick models with requirements → shortlist → your own custom eval.',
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
          <a href="https://hamel.dev/blog/posts/llm-judge/" target="_blank" rel="noreferrer">Hamel Husain — Using LLM-as-a-Judge for evaluation</a> ·{' '}
          <a href="https://hamel.dev/blog/posts/evals-faq/why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed.html" target="_blank" rel="noreferrer">
            Why error analysis matters, and how to do it
          </a>{' '}
          · <a href="https://newsletter.pragmaticengineer.com/p/evals" target="_blank" rel="noreferrer">A pragmatic guide to LLM evals for devs</a> (Pragmatic Engineer)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2411.00640" target="_blank" rel="noreferrer">Evan Miller (Anthropic) — Adding Error Bars to Evals</a> (2024)
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/advanced-tool-use" target="_blank" rel="noreferrer">Anthropic — Introducing advanced tool use</a> (Tool Search Tool, Nov 2025) ·{' '}
          <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool" target="_blank" rel="noreferrer">Tool search tool docs</a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2404.13076" target="_blank" rel="noreferrer">Panickssery et al. — LLM Evaluators Recognize and Favor Their Own Generations</a> (2024) ·{' '}
          <a href="https://www.promptfoo.dev/docs/red-team/" target="_blank" rel="noreferrer">promptfoo red teaming</a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2406.12045" target="_blank" rel="noreferrer">Yao et al. — τ-bench (introduces pass^k)</a> (2024)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2303.16634" target="_blank" rel="noreferrer">Liu et al. — G-Eval</a> (2023) ·{' '}
          <a href="https://deepeval.com/docs/metrics-llm-evals" target="_blank" rel="noreferrer">DeepEval G-Eval docs</a> ·{' '}
          <a href="https://arxiv.org/abs/2309.15217" target="_blank" rel="noreferrer">Es et al. — RAGAS</a> (2023) ·{' '}
          <a href="https://www.trulens.org/getting_started/core_concepts/rag_triad/" target="_blank" rel="noreferrer">TruLens — the RAG triad</a>
        </li>
        <li>
          <a href="https://docs.smith.langchain.com/observability/how_to_guides/annotate_code" target="_blank" rel="noreferrer">LangSmith — tracing with @traceable</a> ·{' '}
          <a href="https://docs.smith.langchain.com/evaluation/how_to_guides/online_evaluations" target="_blank" rel="noreferrer">LangSmith online evaluators</a>
        </li>
        <li>
          Model evals: <a href="https://github.com/EleutherAI/lm-evaluation-harness" target="_blank" rel="noreferrer">lm-evaluation-harness</a> ·{' '}
          <a href="https://github.com/UKGovernmentBEIS/inspect_evals" target="_blank" rel="noreferrer">inspect_evals</a> ·{' '}
          <a href="https://crfm.stanford.edu/helm/" target="_blank" rel="noreferrer">Stanford HELM</a> ·{' '}
          <a href="https://artificialanalysis.ai/" target="_blank" rel="noreferrer">Artificial Analysis</a> ·{' '}
          <a href="https://arxiv.org/abs/2504.20879" target="_blank" rel="noreferrer">Singh et al. — The Leaderboard Illusion</a> (2025)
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
