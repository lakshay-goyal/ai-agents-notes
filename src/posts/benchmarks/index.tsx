import {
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
  Step,
  Steps,
  Tabs,
  Term,
} from '@/kit'
import { BenchGrid } from './BenchCard'
import { CostScoreChart, HarnessChart, MetrChart, NoiseChart, SaturationChart } from './charts'
import { COMPARE_BASH, INSPECT_PY, REPORT_YAML, TASK_SPEC } from './code'
import { CODING, KNOWLEDGE, TOOLS, WEB } from './data'
import { ContaminationScene, HarnessScene, ObstacleCourseFlow } from './scenes'

export default function Post() {
  return (
    <>
      <Lead>
        Every model launch comes with a wall of benchmark numbers: “84.7% on Terminal-Bench!”, “97% on SWE-bench Verified!”. In this chapter you’ll
        learn what each famous agent benchmark actually asks the agent to do, how it’s scored, and — most importantly — how to read those numbers
        without getting fooled.
      </Lead>

      <p>
        Spoiler: benchmarks are useful for picking a starting point. They are terrible at telling you whether an agent will work <em>for you</em>.
        By the end you’ll know why, and how to build the benchmark that actually matters: your own.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="what-is-a-benchmark" emoji="🏟️">
        Benchmarks vs your evals
      </Section>
      <p>
        In the <PostLink to="evaluation">evals chapter</PostLink> you built tests for <em>your</em> agent on <em>your</em> tasks. A{' '}
        <Term tip="A public, standardized set of tasks + a scoring method that everyone runs, so results can be compared across models and agents.">
          benchmark
        </Term>{' '}
        is the same idea made public and standardized: a fixed set of tasks, a fixed way of scoring, and a leaderboard where everyone posts their
        results.
      </p>
      <Callout type="eli5">
        <p>
          A benchmark is like a big school exam that every student in the country takes. It’s great for comparing students in general. But if you’re
          hiring someone to fix bikes, you’d rather watch them fix a bike than read their exam score. <strong>Your own evals are the bike test.</strong>
        </p>
      </Callout>
      <CompareTable
        columns={['', '🏆 Public benchmark', '🧪 Your internal eval']}
        highlightCol={2}
        rows={[
          ['Tasks', 'Generic, chosen by researchers', 'Your real users’ tasks'],
          ['Purpose', 'Compare models & agents publicly', 'Decide what to ship'],
          ['Contamination risk', 'High — public data leaks into training', 'Low — it’s private'],
          ['Harness', 'Whatever the submitter used', 'Your exact production setup'],
          ['Lifetime', 'Saturates in 1–3 years', 'Grows with your product'],
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="obstacle-course" emoji="🏃">
        The obstacle course
      </Section>
      <p>
        Think of the public benchmarks as an obstacle course. Each station tests one kind of skill. Step through it to meet the main families, then
        we’ll look at each one up close.
      </p>
      <ObstacleCourseFlow />
      <Callout type="analogy">
        A decathlete who wins the 100 m sprint might still lose the pole vault. An agent that tops SWE-bench might be mediocre at customer support
        (τ²-bench) or computer use (OSWorld). Always look at the station that matches <em>your</em> event.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="cards" emoji="🃏">
        The benchmark cards
      </Section>
      <p>
        Here’s each benchmark as a trading card: what the agent must do, how it’s scored, why it matters, its biggest caveat, and a late-2026
        snapshot of top scores.{' '}
        <strong>These numbers go stale in weeks</strong> — treat them as orders of magnitude, and click through to the live leaderboards.
      </p>
      <Tabs
        tabs={[
          { label: '💻 Coding & ML', content: <BenchGrid items={CODING} /> },
          { label: '🛠️ Tools & conversation', content: <BenchGrid items={TOOLS} /> },
          { label: '🌐 Web & computer use', content: <BenchGrid items={WEB} /> },
          { label: '🔎 Research & horizon', content: <BenchGrid items={KNOWLEDGE} /> },
        ]}
      />

      <h3>How are they scored? Three families</h3>
      <CardGrid cols={3}>
        <InfoCard icon="🧪" title="Execution / state checks" color="green">
          Run tests or inspect the final machine state. <em>SWE-bench, Terminal-Bench, OSWorld, WebArena, τ-bench, MLE-bench.</em> The most
          trustworthy kind.
        </InfoCard>
        <InfoCard icon="🎯" title="Short-answer match" color="blue">
          Compare a short final answer to a reference (exact match or a grader model). <em>GAIA, BrowseComp, HLE.</em> Cheap, but ignores how the
          answer was found.
        </InfoCard>
        <InfoCard icon="📐" title="Call-level matching" color="orange">
          Check the structure of each tool call against allowed answers. <em>BFCL.</em> Precise, but far from full tasks.
        </InfoCard>
      </CardGrid>

      {/* ------------------------------------------------------------------ */}
      <Section id="which-benchmark" emoji="🧭">
        Which benchmark predicts <em>my</em> agent?
      </Section>
      <p>
        Every benchmark is a proxy. Before trusting one, ask how far its tasks, tools and grading are from yours. This table maps common agent
        types to their closest public station — and to the gap you’ll have to measure yourself:
      </p>
      <CompareTable
        columns={['If you’re building…', 'Closest public signal', 'What it misses (measure it yourself)']}
        rows={[
          ['Customer-support / ops agent', 'τ²-bench (pass^k), BFCL for raw tool calls', 'Your policies, your APIs’ quirks, multi-session context, escalation to humans, tone'],
          ['Coding agent in your repo', 'SWE-bench Pro, Terminal-Bench 2.x', 'Your languages, monorepo size, CI time, code-review standards, private libraries'],
          ['Agent wired to many MCP servers', 'MCPMark, MCP-Universe, MCP-Bench', 'Your tool catalogue size, lazy-loading / tool-search behaviour, auth failures, look-alike tools'],
          ['Research / RAG assistant', 'BrowseComp, GAIA, HLE (with tools)', 'Your corpus, citation accuracy, freshness, “I don’t know” behaviour — see retrieval evals'],
          ['Browser / desktop automation', 'OSWorld-Verified, WebArena', 'Your internal web apps, logins, flaky UIs, irreversible actions'],
          ['Long autonomous jobs', 'METR time horizon, MLE-bench', 'Your cost ceiling, checkpointing, recovery after crashes, human review points'],
        ]}
        caption="Use the middle column to build a shortlist. Use the right column to write your own eval tasks."
      />
      <Callout type="warn" title="Benchmarks rarely test what breaks in production">
        Public benchmarks almost never include rate limits, expired auth tokens, a 40-tool context, prompt-injection in tool results, users who
        change their mind, or a cost cap. Those are exactly the failures that page you at 3 a.m. — so they belong in your{' '}
        <PostLink to="evaluation">own eval suite</PostLink>.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="scoreboard" emoji="📈">
        The scoreboard: everything saturates
      </Section>
      <p>
        The single most striking pattern in agent benchmarks is how fast they get “solved”. Most launch with frontier models scoring in the teens.
        Two years later, the top of the board is crowded near the ceiling:
      </p>
      <SaturationChart />
      <p>
        When a benchmark is{' '}
        <Term tip="When top scores are so close to 100% (or to each other) that the benchmark can no longer tell good systems apart.">saturated</Term>,
        a new high score tells you almost nothing. On SWE-bench Verified in September 2026, <strong>nine models sit within five points</strong> of
        each other — smaller than the noise you’d get by re-running them. That’s why the field keeps moving to harder successors: Verified → Pro,
        OSWorld → OSWorld 2.0, Terminal-Bench 2.0 → 2.1, τ → τ².
      </p>
      <StatRow
        stats={[
          { value: '97%', label: 'SWE-bench Verified', hint: 'top score, Sep 2026' },
          { value: '~90%', label: 'OSWorld-Verified', hint: 'humans: 72%' },
          { value: '84.7%', label: 'Terminal-Bench 2.0', hint: 'best agent + model' },
          { value: '~40 h', label: 'METR time horizon', hint: 'Nov 2026 frontier' },
        ]}
      />

      <h3>The trend that ties it together: METR’s time horizon</h3>
      <p>
        METR had a clever idea. Instead of asking “what % of tasks does it pass?”, ask “<em>how long</em> a task (measured in skilled-human time) can
        it complete half the time?”. That gives one intuitive number per model, comparable across years:
      </p>
      <MetrChart />
      <p>
        In its November 2026 update, METR estimated the best public models at roughly <strong>40 hours</strong> (GPT-6 Astra) and{' '}
        <strong>39 hours</strong> (Claude Opus 5.5) — a full work-week of expert effort, completed half the time — with the horizon doubling roughly
        every <strong>3.6 months</strong> recently (it was ~7 months over 2019–2024). But read the fine print: the confidence interval on that 40 h
        runs from about 13 hours to over 2,000 hours, and METR itself warns that its tidy, containerized tasks may <em>overestimate</em> real-world
        ability.
      </p>
      <Callout type="info" title="50% is not 99%">
        A “40-hour time horizon” means the agent succeeds on such tasks about <strong>half</strong> the time. For tasks it must get right 80% of the
        time, METR’s horizons are several times shorter. Remember pass^k from the evals chapter: reliability is a much higher bar than capability.
      </Callout>

      <Quiz
        question="A new model scores 96.8% on SWE-bench Verified vs the old leader’s 96.2%. What can you conclude?"
        options={[
          { text: 'The new model is clearly the better coding agent', why: 'A 0.6-point gap on a saturated, contaminated 500-task benchmark is within noise.' },
          {
            text: 'Very little — the benchmark is saturated, the gap is within noise, and harness/contamination may differ',
            correct: true,
            why: 'Right. Look at harder, less-contaminated benchmarks (SWE-bench Pro, Terminal-Bench) and, above all, your own evals.',
          },
          { text: 'The old leader must have been contaminated', why: 'Nothing in the numbers tells you that.' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="reading-the-numbers" emoji="🧐">
        How to read benchmark numbers without getting fooled
      </Section>
      <p>Six traps catch almost everyone. Learn to spot them and you’ll read launch posts like a pro.</p>

      <h3>Trap 1 — Contamination</h3>
      <p>
        <Term tip="When benchmark questions (or their answers) end up in a model's training data, so it can partly remember instead of reason.">Contamination</Term>{' '}
        happens when test questions leak into training data. SWE-bench tasks come from public GitHub repos that every lab trains on. GAIA’s validation
        answers are public. BrowseComp answers slowly appear on the web. The model may be partly <em>remembering</em>, not solving.
      </p>
      <Figure caption="Public benchmark tasks flow through web crawls into training data, inflating scores. A private, never-published set measures real skill. (Scores illustrative.)" wide>
        <ContaminationScene />
      </Figure>
      <p>
        This isn’t hypothetical. In February 2026 OpenAI publicly stopped reporting SWE-bench Verified, arguing that gains “increasingly reflect how
        much the model was exposed to the benchmark at training time” and that many tasks models failed had flawed tests. Defences benchmark makers
        use: <strong>held-out private sets</strong> (SWE-bench Pro’s commercial split, GAIA’s hidden test answers),{' '}
        <strong>fresh tasks over time</strong>, and <strong>canary strings</strong> asking crawlers to exclude the data.
      </p>

      <h3>Trap 2 — Saturation and noise</h3>
      <p>
        A benchmark is a <em>sample</em> of tasks, so every score has a margin of error — and small benchmarks have big ones. With 89 tasks
        (Terminal-Bench 2.0), sampling alone gives a 95% interval of roughly <strong>±9 points</strong> around a 75% score; with 500 tasks
        (SWE-bench Verified) it’s still about <strong>±4</strong>. Comparing two systems on the <em>same</em> tasks (paired) tightens this, and
        running several trials per task helps, but gaps of 1–3 points between neighbours in a top-10 are usually inside the noise:
      </p>
      <NoiseChart />

      <h3>Trap 3 — Harness effects (same model, different scores)</h3>
      <p>
        Remember: you never evaluate a model alone, you evaluate model + <Term tip="The scaffold around the model: the loop, prompts, tools, retries, context management. Also called the agent harness.">harness</Term>.
        Swap the harness and the score can jump by double digits:
      </p>
      <Figure caption="Same brain, different body. A richer harness (planning, test-running tools, memory) can add ~18 points on Terminal-Bench 2.0 with the identical model.">
        <HarnessScene />
      </Figure>
      <HarnessChart />
      <p>
        Princeton’s <a href="https://arxiv.org/abs/2510.11977" target="_blank" rel="noreferrer">Holistic Agent Leaderboard (HAL)</a> ran many models
        through several scaffolds and found rankings flip a lot: in one audit, 66 of 304 model pairs swapped order depending on the scaffold. So
        “Model X beats Model Y on Terminal-Bench” really means “<em>this system</em> beat <em>that system</em>”.
      </p>
      <Callout type="pro" title="What this means for you">
        If a vendor’s headline number used their own fancy harness, you won’t get that number with your simple loop. Conversely, investing in your
        harness (better tools, verification steps, context management) can be worth as much as a model upgrade. See{' '}
        <PostLink to="build-from-scratch" /> and <PostLink to="optimization" />.
      </Callout>

      <h3>Trap 4 — Ignoring cost</h3>
      <p>
        Leaderboards usually rank by score alone. But the difference between #1 and #10 might be 5 points and 60× the price. Vals.ai is one of the
        few boards that runs every model on the same harness <em>and</em> reports cost:
      </p>
      <CostScoreChart />
      <p>
        If a $0.04 model gets 93% and a $1.29 model gets 97%, the cheap one with a retry and a verifier might beat the expensive one on cost-per-solved
        task. HAL reports exactly this kind of{' '}
        <Term tip="The set of options where you can't get a higher score without paying more (or pay less without losing score).">Pareto frontier</Term>{' '}
        of accuracy vs cost, and often finds simpler, cheaper agents sit on it.
      </p>

      <h3>Trap 5 — Self-reported vs independently verified</h3>
      <p>
        Many leaderboard rows are submitted by the people who built the system, with their own settings, retries, and sometimes test-set feedback.
        SWE-bench Pro is the cleanest example: vendor-reported numbers in late 2026 ran into the 80s–90s, while Scale’s own standardized runs topped
        out around 61% for the public set. Neither is “wrong” — they measure different setups — but they are not comparable.
      </p>

      <h3>Trap 6 — Infrastructure noise (a bigger VM is not a smarter model)</h3>
      <p>
        Agentic benchmarks run real containers, and the container matters. Anthropic’s engineers{' '}
        <a href="https://www.anthropic.com/engineering/infrastructure-noise" target="_blank" rel="noreferrer">measured</a> (Feb 2026) that on
        Terminal-Bench 2.0, resource configuration alone moved scores by <strong>6 points</strong> between the least- and most-resourced setups.
        With strictly enforced per-task limits, <strong>5.8%</strong> of tasks died from infrastructure errors (OOM kills, pod failures) that had
        nothing to do with the model; allowing 3× headroom cut that to 2.1% without inflating scores, while going fully uncapped started to
        help the agent solve more tasks.
      </p>
      <Callout type="pro" title="Infra is an experimental variable">
        Their advice, which applies equally to your internal benchmark: set a guaranteed resource floor <em>and</em> a separate hard kill
        ceiling per task, report the exact configuration, track the <strong>infra-error rate</strong> separately from agent failures, and spread
        runs over different times and days. Treat leads under ~3 points with scepticism until configs are documented and matched — “a few-point
        lead might signal a real capability gap — or it might just be a bigger VM.”
      </Callout>

      <Quiz
        question="A launch post says “our agent scores 82% on Terminal-Bench 2.0, beating Model Z’s 74%”. What should you check first?"
        options={[
          { text: 'Nothing — 8 points is a big gap', why: 'It might be real, but 8 points on 89 tasks is close to the noise floor, and you don’t yet know if the setups match.' },
          {
            text: 'Whether both numbers used the same harness, budget and number of trials',
            correct: true,
            why: 'Harness differences alone can swing Terminal-Bench by ~18 points. Without matching setups, the comparison is between systems, not models.',
          },
          { text: 'Whether Model Z is open source', why: 'Interesting, but irrelevant to whether the comparison is fair.' },
        ]}
      />

      <h3>Your leaderboard-reading checklist</h3>
      <Steps>
        <Step title="Which version & split?">Verified vs Pro, 2.0 vs 2.1, validation vs test, public vs held-out. Different numbers, different meaning.</Step>
        <Step title="Who ran it, with which harness?">Vendor-reported or independent? Same scaffold for all rows? Which reasoning effort / budget?</Step>
        <Step title="How many trials, and what metric?">pass@1 averaged over several runs? Best-of-k? pass^k? Any error bars?</Step>
        <Step title="What did it cost?">Dollars and time per task. A score without a cost is half a fact.</Step>
        <Step title="Any error bars? Which infra and dates?">A score without a confidence interval, resource config and run date can’t be compared to another score.</Step>
        <Step title="Is it saturated or contaminated?">Top scores crowded near 100%? Public tasks from public repos? Discount accordingly.</Step>
        <Step title="Does it match MY task?">A web-shopping benchmark says little about a SQL agent. Find the closest station — then run your own evals.</Step>
      </Steps>

      <Reveal title="Go deeper: why do benchmarks keep needing “Verified” versions?">
        <p>
          Building a benchmark at scale means auto-collecting tasks, and auto-collected tasks are often broken: underspecified issues, tests that
          check an implementation detail instead of behaviour, environments that changed. OpenAI’s 2024 annotation effort found that many original
          SWE-bench tasks were unfair, producing the 500-task <em>Verified</em> subset. OSWorld got a <em>Verified</em> pass in 2025, τ-bench had
          50+ tasks fixed in 2026, and Terminal-Bench 2.0 was hand-checked from the start. When a model “fails” a task 100% of the time, the first
          suspect is the task, not the model — exactly the advice from the evals chapter.
        </p>
      </Reveal>

      {/* ------------------------------------------------------------------ */}
      <Section id="selection-funnel" emoji="🔻">
        From leaderboard to production: a model-selection funnel
      </Section>
      <p>
        So how <em>should</em> you use benchmarks? As the wide top of a funnel. Each stage is more expensive and more trustworthy than the one
        before, and each one throws candidates out:
      </p>
      <Pipeline
        stages={[
          {
            icon: '🏆',
            title: 'Boards',
            desc: 'Shortlist 3–5 candidates',
            color: 'violet',
            detail: 'Look only at the stations that match your agent (see the table above), prefer independent, same-harness boards (Vals.ai, HAL, Scale SEAL, Epoch) over launch posts, and note cost per task. Output: a shortlist, not a winner.',
          },
          {
            icon: '🏠',
            title: 'Own bench',
            desc: 'Your tasks, your harness',
            color: 'blue',
            detail: 'Run every shortlisted model/effort setting through your private benchmark with several trials each: pass@1 with error bars, pass^k, $/task, p95 latency. This is the stage that decides.',
          },
          {
            icon: '🛡️',
            title: 'Safety',
            desc: 'Regression + red team',
            color: 'green',
            detail: 'The winner must also pass your regression and red-team suites. New models change refusal behaviour, tool-call formats and verbosity — all of which can break downstream parsing.',
          },
          {
            icon: '🐤',
            title: 'Canary',
            desc: 'Shadow or 1–5% of traffic',
            color: 'orange',
            detail: 'Shadow on read-only tools or canary 1–5% of traffic; compare online judge scores, escalations, cost and latency against the current model.',
          },
          {
            icon: '🔭',
            title: 'Monitor',
            desc: 'Keep measuring',
            color: 'pink',
            detail: 'Track the same metrics in production dashboards by model version. Providers update models and infra; re-run your internal benchmark on a schedule, not only on launches.',
          },
        ]}
        caption="Click a stage. Benchmarks get you to stage 2 faster; they never replace stages 2–5."
      />
      <Callout type="tip" title="Re-run on a schedule, not just on launches">
        Keep a nightly or weekly job that runs your internal benchmark against the models you use <em>and</em> the next-best alternatives. When a
        new model ships, you already have the harness, the baseline and the cost numbers — you get a real answer the same afternoon.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="your-own-benchmark" emoji="🏠">
        Why your own benchmark matters more — and how to build one
      </Section>
      <p>
        Public benchmarks answer “which models are generally strong?”. They can’t answer “which model, prompt and harness should <em>we</em> ship?”.
        For that you need an <strong>internal benchmark</strong>: a private, versioned set of tasks from your domain, run in your exact harness.
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="🎯" title="Matches your distribution" color="green">
          Your users’ actual requests, tools, data and policies — not a researcher’s guess at “general” tasks.
        </InfoCard>
        <InfoCard icon="🔒" title="Never contaminated" color="blue">
          It’s never been on the internet, so no model has memorised it. Keep it that way: don’t paste it into public tools.
        </InfoCard>
        <InfoCard icon="⚙️" title="Measures your harness" color="orange">
          Model swaps, prompt changes, new tools: all measured in the exact system you deploy.
        </InfoCard>
        <InfoCard icon="💸" title="Includes cost & latency" color="pink">
          You decide the trade-off. Often the winner is not the top model on public boards.
        </InfoCard>
      </CardGrid>

      <h3>Build one in five steps</h3>
      <Steps>
        <Step title="Collect 50–200 tasks across difficulty levels">
          From production traces and support tickets (scrubbed of PII), plus hand-written hard cases. Tag each with category and estimated human
          time — then you can compute your own mini “time horizon”.
        </Step>
        <Step title="Make every task reproducible">
          A fixture to reset the environment (DB snapshot, repo commit, Docker image) and deterministic checks on the final state wherever possible.
        </Step>
        <Step title="Copy the best ideas from public benchmarks">
          Test-based grading (SWE-bench), state checks (OSWorld, τ-bench), simulated users (τ²), pass^k for reliability, cost per task (HAL).
        </Step>
        <Step title="Run candidates on the identical harness, several trials each">
          Compare models / prompts apples-to-apples, with error bars. Re-run when new models ship — you’ll have an answer the same day.
        </Step>
        <Step title="Refresh it">
          Add new failure cases every month (the eval flywheel); retire tasks everything passes into a regression suite. A benchmark that never
          changes slowly saturates — even a private one.
        </Step>
      </Steps>
      <CodeTabs
        tabs={[
          { label: 'task.yaml', lang: 'yaml', code: TASK_SPEC, title: 'bench/tasks/refund-partial-007/task.yaml' },
          { label: 'Inspect AI', lang: 'python', code: INSPECT_PY, title: 'bench/internal_bench.py' },
          { label: 'Compare models', lang: 'bash', code: COMPARE_BASH, title: 'terminal' },
        ]}
      />
      <Callout type="tip" title="Steal the harnesses, not just the ideas">
        Many public benchmarks ship their harness as open source:{' '}
        <a href="https://github.com/laude-institute/harbor" target="_blank" rel="noreferrer">Harbor</a> (Terminal-Bench’s framework for
        containerized agent tasks), <a href="https://github.com/sierra-research/tau2-bench" target="_blank" rel="noreferrer">tau2-bench</a> (simulated
        users), <a href="https://inspect.aisi.org.uk/" target="_blank" rel="noreferrer">Inspect AI</a> and its{' '}
        <a href="https://github.com/UKGovernmentBEIS/inspect_evals" target="_blank" rel="noreferrer">inspect_evals</a> library (dozens of benchmarks
        ready to run). Plug your own tasks into them instead of writing everything from scratch.
      </Callout>
      <CodeBlock
        lang="text"
        title="what a useful internal report looks like"
        code={`Internal support benchmark v7 · 160 tasks · 5 trials each · 2026-12-08

model                 pass@1   pass^5   $/task   p95 s   time-horizon(50%)
claude-opus-5-5       0.91     0.78     0.142    41      ~2.5 h
claude-sonnet-5-5     0.89     0.74     0.051    28      ~2 h
claude-haiku-5-5      0.81     0.58     0.012    12      ~45 min

→ ship sonnet for chat; route "hard" tasks to opus`}
        caption="Illustrative numbers. Same harness, same tasks, five trials each — this is the table that decides what ships."
      />

      <h3>Running a public benchmark yourself — and reporting it honestly</h3>
      <p>
        Sometimes you <em>do</em> want a public number: to sanity-check a vendor claim, to test your harness against others, or to publish. Then
        the run configuration is part of the result. Write it down in a machine-readable report next to the score:
      </p>
      <CodeBlock code={REPORT_YAML} lang="yaml" title="bench/reports/2026-12-08-terminal-bench.yaml" caption="Illustrative numbers. Every field here has been shown to move scores by several points." />
      <Callout type="danger" title="Keep your private benchmark private">
        Don’t paste internal tasks into public chat tools, shared notebooks or vendor “prompt improvement” features, and don’t let them leak into
        fine-tuning data or few-shot prompts. Once a task is on the internet or in a training set, it measures memory, not skill. Put a{' '}
        <Term tip="A unique random string placed in a dataset so that, if it ever shows up in a model's output or a crawl, you know the data leaked into training.">canary string</Term>{' '}
        in the files so leaks are detectable.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <BestPractices
        groups={[
          {
            label: 'Reading public numbers',
            icon: '🧐',
            items: [
              { level: 'must', title: 'Never pick a model from one leaderboard row', detail: <>Use public boards only to shortlist; decide with your internal benchmark on your harness.</> },
              { level: 'must', title: 'Match version, split, harness, effort and trials before comparing', detail: <>Verified ≠ Pro, 2.0 ≠ 2.1, vendor harness ≠ yours. Harness alone can swing scores by 10–20 points.</> },
              { level: 'do', title: 'Prefer independent, same-harness boards that report cost', detail: <>Vals.ai, HAL, Scale SEAL, Epoch AI. Self-reported rows answer a different question.</> },
              { level: 'do', title: 'Read the station that matches your agent', detail: <>Support agents → τ²-bench pass^k; MCP-heavy agents → MCPMark / MCP-Universe; coding → SWE-bench Pro / Terminal-Bench.</> },
              { level: 'avoid', title: 'Trusting gaps smaller than the noise', detail: <>On ≤500-task benchmarks, sub-3-point leads are usually noise, infra or harness differences.</> },
              { level: 'avoid', title: 'Treating a saturated or contaminated benchmark as signal', detail: <>Crowded near the ceiling or built from public repos? Discount it heavily and look for a harder successor.</> },
            ],
          },
          {
            label: 'Your internal benchmark',
            icon: '🏠',
            items: [
              { level: 'must', title: 'Build a private benchmark from production tasks', detail: <>50–200 PII-scrubbed tasks with reproducible environments and deterministic state checks. See <PostLink to="evaluation" />.</> },
              { level: 'must', title: 'Run several trials and report error bars, pass^k, $/task and p95', detail: <>A single pass@1 number hides reliability, cost and latency — the things that decide what ships.</> },
              { level: 'must', title: 'Keep it secret and leak-detectable', detail: <>No public pastes, no training or few-shot use, canary strings in the files.</> },
              { level: 'do', title: 'Include production failure modes benchmarks skip', detail: <>Rate limits, expired auth, tool errors, prompt injection in tool results, large tool catalogues with lazy loading, users who change their minds.</> },
              { level: 'do', title: 'Tag tasks with category and human time', detail: <>Lets you slice results and compute your own mini time horizon (METR-style).</> },
              { level: 'do', title: 'Refresh monthly; graduate saturated tasks', detail: <>New failures from production in, 100%-tasks out to the regression suite.</> },
            ],
          },
          {
            label: 'Running benchmarks',
            icon: '⚙️',
            items: [
              { level: 'must', title: 'Treat infra config as an experimental variable', detail: <>Fixed CPU/RAM floor + kill ceiling, the same for every candidate; report infra-error rate separately from agent failures.</> },
              { level: 'do', title: 'Reuse open harnesses', detail: <>Harbor, Inspect AI + inspect_evals, tau2-bench — instead of writing a runner from scratch.</> },
              { level: 'do', title: 'Write a machine-readable run report', detail: <>Version, split, harness commit, model id + effort, trials, limits, cost, dates, excluded tasks.</> },
              { level: 'do', title: 'Spread runs over days and re-run on a schedule', detail: <>Provider load and silent model updates move numbers; a weekly job keeps your baseline fresh.</> },
              { level: 'avoid', title: 'Optimising your agent against a public benchmark', detail: <>Tuning prompts on the test set is contamination you did yourself — use a dev split and keep a held-out set.</> },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'A benchmark is a public, standardized eval. Great for shortlisting models; weak for deciding what YOU should ship.',
          'Know the families: coding (SWE-bench, Terminal-Bench), tools/conversation (τ²-bench, BFCL), web/computer (WebArena, OSWorld), research (GAIA, BrowseComp, HLE), long-horizon (METR, MLE-bench).',
          'Benchmarks saturate fast: SWE-bench Verified went from 33% to 97% in two years; OSWorld’s best agents now beat the human baseline.',
          'Six traps: contamination, saturation & sampling noise (±9 points on an 89-task benchmark), harness effects (~10–20 point swings), ignoring cost, self-reported vs independent runs, and infrastructure noise (6 points from VM sizing alone).',
          'Map your agent to its closest station (τ²-bench, SWE-bench Pro, MCPMark, OSWorld…) to shortlist — then measure the gap with your own tasks.',
          'METR’s time horizon (~40 h at 50% success in Nov 2026, doubling every few months) is the best single trend line — but 50% ≠ reliable.',
          'Use a funnel: public boards → internal benchmark → regression & safety → shadow/canary → monitoring. Benchmarks only speed up the first stage.',
          'Build your own private benchmark from production tasks, in your harness, with trials, error bars, cost and pass^k — keep it secret, version the run config, and re-run it on a schedule.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://www.swebench.com/" target="_blank" rel="noreferrer">SWE-bench</a> (Jimenez et al., 2023) ·{' '}
          <a href="https://openai.com/index/introducing-swe-bench-verified/" target="_blank" rel="noreferrer">Introducing SWE-bench Verified</a> ·{' '}
          <a href="https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/" target="_blank" rel="noreferrer">OpenAI — Why we no longer evaluate SWE-bench Verified</a> (Feb 2026)
        </li>
        <li>
          <a href="https://scale.com/leaderboard/swe_bench_pro_public" target="_blank" rel="noreferrer">Scale AI — SWE-Bench Pro leaderboard</a> ·{' '}
          <a href="https://www.vals.ai/benchmarks/swebench" target="_blank" rel="noreferrer">Vals.ai SWE-bench (score + cost)</a>
        </li>
        <li>
          <a href="https://www.tbench.ai/" target="_blank" rel="noreferrer">Terminal-Bench</a> ·{' '}
          <a href="https://www.anthropic.com/engineering/infrastructure-noise" target="_blank" rel="noreferrer">Anthropic — Quantifying infrastructure noise in agentic coding evals</a> (Feb 2026) ·{' '}
          <a href="https://icml.cc/virtual/2026/82793" target="_blank" rel="noreferrer">Benchmarks as Software: A Case Study on Terminal-Bench</a> (ICML 2026)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2509.24002" target="_blank" rel="noreferrer">MCPMark</a> ·{' '}
          <a href="https://arxiv.org/abs/2508.14704" target="_blank" rel="noreferrer">MCP-Universe</a> ·{' '}
          <a href="https://arxiv.org/abs/2508.20453" target="_blank" rel="noreferrer">MCP-Bench</a> ·{' '}
          <a href="https://arxiv.org/abs/2411.00640" target="_blank" rel="noreferrer">Adding Error Bars to Evals</a> (Anthropic, 2024)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2406.12045" target="_blank" rel="noreferrer">τ-bench</a> ·{' '}
          <a href="https://arxiv.org/abs/2506.07982" target="_blank" rel="noreferrer">τ²-bench</a> ·{' '}
          <a href="https://taubench.com/" target="_blank" rel="noreferrer">taubench.com</a> ·{' '}
          <a href="https://gorilla.cs.berkeley.edu/leaderboard.html" target="_blank" rel="noreferrer">BFCL</a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2311.12983" target="_blank" rel="noreferrer">GAIA</a> ·{' '}
          <a href="https://webarena.dev/" target="_blank" rel="noreferrer">WebArena</a> ·{' '}
          <a href="https://os-world.github.io/" target="_blank" rel="noreferrer">OSWorld</a> ·{' '}
          <a href="https://openai.com/index/browsecomp/" target="_blank" rel="noreferrer">BrowseComp</a> ·{' '}
          <a href="https://lastexam.ai/" target="_blank" rel="noreferrer">Humanity’s Last Exam</a> ·{' '}
          <a href="https://github.com/openai/mle-bench" target="_blank" rel="noreferrer">MLE-bench</a> ·{' '}
          <a href="https://github.com/THUDM/AgentBench" target="_blank" rel="noreferrer">AgentBench</a>
        </li>
        <li>
          <a href="https://metr.org/blog/2026-11-20-q4-2026-capability-update/" target="_blank" rel="noreferrer">METR — Q4 2026 capability update</a> ·{' '}
          <a href="https://arxiv.org/abs/2503.14499" target="_blank" rel="noreferrer">Measuring AI ability to complete long tasks</a> (2025)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2510.11977" target="_blank" rel="noreferrer">Holistic Agent Leaderboard (HAL)</a> ·{' '}
          <a href="https://epoch.ai/benchmarks" target="_blank" rel="noreferrer">Epoch AI benchmarking hub</a>
        </li>
      </ul>

      <p>
        Next up: <PostLink to="observability" /> — to evaluate anything in production you first have to <em>see</em> it. Traces, spans and
        dashboards.
      </p>
    </>
  )
}
