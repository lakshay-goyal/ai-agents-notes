/* Model-eval sections added to the evaluation chapter:
   why model evals, benchmark anatomy, knowledge benchmarks, leaderboards, and choosing a model
   with a custom eval. */
import {
  Badge,
  Callout,
  CardGrid,
  CodeBlock,
  CodeTabs,
  CompareTable,
  InfoCard,
  Pipeline,
  PostLink,
  Quiz,
  Reveal,
  Section,
  StatRow,
  Step,
  Steps,
  Term,
} from '@/kit'
import { BoardVsCustomChart, RunConfigChart } from './charts2'
import { HARNESS_CLI, MODEL_EVAL_PY, SQL_EVAL_PY } from './code2'

const a = (href: string, text: string) => (
  <a href={href} target="_blank" rel="noreferrer">
    {text}
  </a>
)

export function ModelEvalsSections() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      <Section id="model-evals" emoji="🧠">
        Model evals: testing the brain you chose
      </Section>
      <p>
        Everything so far tested <em>your system</em>. Model evals test the <em>LLM itself</em>: the brain you plug into it. You won’t run giant
        benchmark suites yourself very often, but an AI engineer who can’t read them is choosing models blind. You need model evals to:
      </p>
      <CardGrid cols={4}>
        <InfoCard icon="⚖️" title="Compare & choose" color="blue">Which model fits this task: Claude, GPT, Gemini, an open-weights model?</InfoCard>
        <InfoCard icon="🆕" title="Track releases" color="orange">A new version is out. Is it actually better for what you do, or just newer?</InfoCard>
        <InfoCard icon="🛡️" title="Check safety" color="red">How often does it hallucinate, and how easily is it jailbroken?</InfoCard>
        <InfoCard icon="🏗️" title="Build vs buy" color="green">Is a self-hosted open model good enough, or do you need a proprietary API?</InfoCard>
      </CardGrid>
      <p>
        A <strong>model eval</strong> is a systematic way to measure a model’s capabilities, behaviour, reliability and operational
        characteristics under controlled conditions. Four steps: <strong>pick the capability</strong> → <strong>bring a test</strong> →{' '}
        <strong>run it under a fixed protocol</strong> → <strong>score and interpret</strong>. Because LLMs are general-purpose, no single eval tests
        everything: each capability needs its own.
      </p>
      <h3>Benchmarks vs custom evals</h3>
      <CompareTable
        columns={['', '📚 Benchmarks', '🧪 Custom model evals']}
        rows={[
          ['What', 'Standardized, public tests (MMLU, GPQA, SWE-bench…)', 'Your data, your task, your scoring'],
          ['Good for', 'Common ground: comparing many models the same way', 'What you actually care about'],
          ['Weakness', 'Contamination, saturation, not your task', 'You have to build and maintain it'],
        ]}
      />
      <Callout type="warn" title="Benchmarks alone mislead">
        Model A tops every benchmark. Model B is 3 points behind, a third of the price and twice as fast. For a support bot handling 50,000 queries
        a day, B is very likely the right answer, and no benchmark score will tell you that.
      </Callout>
      <h3>The eight core capabilities</h3>
      <p>Most model evals fall into one of eight capability buckets. Know at least one benchmark for each:</p>
      <CompareTable
        columns={['Capability', 'Tests…', 'Well-known benchmarks']}
        rows={[
          [<strong>📖 Knowledge & reasoning</strong>, 'World knowledge in the weights, multi-step reasoning', 'MMLU, MMLU-Pro, GPQA, HLE (see below)'],
          [<strong>💻 Coding</strong>, 'Writing and fixing code', 'HumanEval, LiveCodeBench, SWE-bench'],
          [<strong>➗ Maths</strong>, 'Arithmetic word problems to olympiad proofs', 'GSM8K, MATH, AIME'],
          [<strong>📜 Long context</strong>, 'Finding and using facts deep in long inputs', 'Needle-in-a-haystack, RULER, LongBench'],
          [<strong>🖼️ Vision / multimodal</strong>, 'Understanding images, charts, diagrams', 'MMMU, ChartQA, MathVista'],
          [<strong>🛠️ Agentic & tool use</strong>, 'Calling tools, multi-step tasks', <>BFCL, τ-bench, Terminal-Bench (<PostLink to="benchmarks" />)</>],
          [<strong>🛡️ Safety & alignment</strong>, 'Refusing harm, resisting jailbreaks, honesty', 'HarmBench, TruthfulQA, SimpleQA (hallucination)'],
          [<strong>📏 Instruction following</strong>, 'Obeying precise, checkable instructions', 'IFEval (“answer in under 100 words, no commas”)'],
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="benchmark-anatomy" emoji="🔬">
        Inside a benchmark: four parts that decide the number
      </Section>
      <p>
        A <Term tip="A standardized, public test for one specific model capability: a dataset, a run configuration, a scoring method and an aggregation method.">benchmark</Term>{' '}
        is a standardized test for one capability. Every benchmark has four parts, all specified in its research paper. Running example:{' '}
        {a('https://arxiv.org/abs/2110.14168', 'GSM8K')} (~8.5K grade-school maths word problems, 1,319 in the test split).
      </p>
      <Pipeline
        stages={[
          { icon: '🗂️', title: '1. Dataset & task', desc: 'Questions + answer key', color: 'blue', detail: 'GSM8K: a word problem in, a single number out. The answer key holds the worked solution ending in “#### 72”.' },
          { icon: '⚙️', title: '2. Run configuration', desc: 'Prompt, decoding, strategy', color: 'orange', detail: 'Zero-shot or few-shot? Chain-of-thought or direct answer? Temperature, max tokens? One attempt or several? Tools allowed? Each choice moves the score.' },
          { icon: '✅', title: '3. Scoring', desc: 'Extract + compare', color: 'green', detail: 'First EXTRACT the answer from free text (usually a regex: fragile!), then COMPARE it to the key. Closed-ended tasks compare automatically; open-ended ones need a human or LLM judge.' },
          { icon: '📊', title: '4. Aggregation', desc: 'Many 1s/0s → one %', color: 'violet', detail: 'Usually a plain mean. Sometimes weighted: MMLU spans 57 subjects, and averaging per subject first gives a different number from averaging over all questions.' },
        ]}
        caption="Click a part. When two papers report different scores for the same model, the difference is almost always in parts 2–4."
      />
      <h3>The run configuration decides the number</h3>
      <RunConfigChart />
      <ul>
        <li><strong>Prompt</strong>: zero-shot vs few-shot (k worked examples in the prompt); chain-of-thought (“think step by step”) vs answer directly.</li>
        <li><strong>Decoding</strong>: temperature, max tokens (a cut-off answer scores 0), reasoning effort for thinking models.</li>
        <li>
          <strong>Strategy</strong>: <Badge>pass@1</Badge> one attempt; <Badge color="blue">pass@k</Badge> any of k attempts passes (introduced
          with {a('https://arxiv.org/abs/2107.03374', 'HumanEval')}); <Badge color="green">maj@k</Badge> sample k answers and take the majority
          vote. “92% maj@8” and “85% pass@1” can be the same model.
        </li>
        <li><strong>Tools</strong>: a maths score with a Python interpreter is a different measurement from one without.</li>
      </ul>
      <Callout type="pro" title="Always ask: under which config?">
        Before comparing two numbers, check they share shots, CoT, strategy, tools and reasoning effort. If a model card doesn’t say, treat the
        number as a ceiling, not a fact.
      </Callout>
      <h3>The eval loop and the harness</h3>
      <p>
        Running a model eval is a loop over the dataset: <strong>load → prompt → call → capture → extract → grade → store</strong>, then
        aggregate. An <strong>eval harness</strong> is the plumbing around that loop (batching, retries, rate limits, caching, extraction).
        Benchmark = the exam paper; harness = the people running the exam hall. You rarely write one: use{' '}
        {a('https://github.com/EleutherAI/lm-evaluation-harness', 'lm-evaluation-harness')}, {a('https://inspect.aisi.org.uk/', 'Inspect')} or{' '}
        {a('https://crfm.stanford.edu/helm/', 'HELM')}.
      </p>
      <CodeTabs
        tabs={[
          { label: 'The loop, by hand', lang: 'python', code: MODEL_EVAL_PY, title: 'evals/model_eval.py' },
          { label: 'Using a harness', lang: 'bash', code: HARNESS_CLI, title: 'terminal' },
        ]}
      />
      <h3>Who runs model evals?</h3>
      <CardGrid cols={3}>
        <InfoCard icon="🏢" title="Frontier labs" color="orange">
          Publish scores with every launch. Useful, but self-reported with the most favourable config: treat as a <em>ceiling</em>.
        </InfoCard>
        <InfoCard icon="🔎" title="Third parties" color="green">
          Independent evaluators (Artificial Analysis, Epoch AI, Scale SEAL, Stanford HELM, Vals.ai) run everyone the same way, often with cost and
          speed too. Usually the most trustworthy.
        </InfoCard>
        <InfoCard icon="👩‍💻" title="Your team" color="blue">
          The only evaluator that tests <em>your</em> task. See <a href="#model-selection">choosing a model</a>.
        </InfoCard>
      </CardGrid>
      <h3>Four ways benchmarks mislead</h3>
      <CompareTable
        columns={['Problem', 'What happens', 'Defence']}
        rows={[
          [<strong>Contamination</strong>, 'Test questions leaked into training data, so the model remembers answers instead of reasoning', 'Prefer private/held-out or regularly refreshed sets (HLE private split, LiveBench, LiveCodeBench)'],
          [<strong>Saturation</strong>, 'Top models all score 90%+, so differences are noise', 'Move to the harder successor benchmark'],
          [<strong>Configuration gaming</strong>, 'Reporting maj@32 with CoT against a rival’s pass@1', 'Compare only identical configs'],
          [<strong>Aggregation gaming</strong>, 'Reporting the favourable subset or averaging method', 'Look for per-category breakdowns and full tables'],
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="knowledge-benchmarks" emoji="📖">
        Knowledge benchmarks: the MMLU family tree
      </Section>
      <p>
        The knowledge capability is the world knowledge stored in a model’s weights. Its benchmarks tell a neat story: one “mother” benchmark,
        then branches that each fix one of its weaknesses.
      </p>
      <CompareTable
        columns={['Benchmark', 'Year', 'What it is', 'Why it exists']}
        rows={[
          [<strong>{a('https://arxiv.org/abs/2009.03300', 'MMLU')}</strong>, '2020', '~14K four-option multiple-choice questions across 57 subjects', 'The root: breadth of knowledge. Saturated (~90%) by 2024.'],
          [<strong>{a('https://arxiv.org/abs/2109.07958', 'TruthfulQA')}</strong>, '2021', '817 questions where humans often believe a myth', 'Reliability branch. Bigger models were often LESS truthful: capability ≠ alignment.'],
          [<strong>{a('https://arxiv.org/abs/2304.06364', 'AGIEval')}</strong>, '2023', 'Real human exams: SAT, LSAT, Gaokao, law and civil-service tests', 'Reuse-exams branch: compare to a real human baseline. Passing exams ≠ human-level.'],
          [<strong>{a('https://arxiv.org/abs/2311.12022', 'GPQA')}</strong>, '2023', '448 “Google-proof” PhD-level science questions (Diamond subset: 198)', 'Depth branch. Experts ~65%; skilled non-experts with web access ~34%. Only 198 items, so small gaps are noise.'],
          [<strong>{a('https://arxiv.org/abs/2406.01574', 'MMLU-Pro')}</strong>, '2024', '~12K harder, reasoning-heavy questions, 10 options, 14 categories', 'Repair branch: fixes MMLU’s noise and guessability. CoT helps a lot here.'],
          [<strong>{a('https://openai.com/index/introducing-simpleqa/', 'SimpleQA')}</strong>, '2024', '~4.3K short factual questions, no options, closed-book', 'Hallucination: graded correct / incorrect / not attempted, so “I don’t know” is better than a wrong guess. A calibration test.'],
          [<strong>{a('https://arxiv.org/abs/2501.14249', 'HLE')}</strong>, '2025', 'Humanity’s Last Exam: ~2,500 expert questions across dozens of subjects, some multimodal', 'Breadth × depth, with a private held-out set against contamination and calibration error reported.'],
        ]}
        caption="Check current top scores on a third-party board rather than trusting numbers in any notes, including these."
      />
      <Callout type="research" title="The recurring pattern">
        Every public benchmark follows the same life cycle: it’s hard → models improve → questions leak into training data → scores saturate → a
        harder, cleaner successor appears. And within any benchmark, scoring choices change the number. Always read the config and the date.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="leaderboards" emoji="🏅">
        Leaderboards: how to read them without being fooled
      </Section>
      <p>
        If a benchmark is the exam, a <strong>leaderboard</strong> is the public results board: the same exam, the same config, many models, so
        you can compare them. It adds <em>comparability</em>, not new measurement, so every flaw of the underlying benchmark flows straight
        through.
      </p>
      <p>
        They exist for cross-lab comparison, independent trust, selection guidance, spotting saturation, and discovering new or cheaper models.
        AI engineers use them to shortlist; labs to time releases; researchers to find open problems; policy and safety bodies to watch the
        frontier.
      </p>
      <h3>The four types</h3>
      <CompareTable
        columns={['Type', 'Based on', 'Examples', 'Verdict']}
        rows={[
          [<strong>Benchmark-specific</strong>, 'One benchmark', 'HLE, SWE-bench boards', 'Narrow; least useful on its own'],
          [<strong>Multi-benchmark composite</strong>, 'Many benchmarks, plus cost, speed, context window', <>{a('https://artificialanalysis.ai/', 'Artificial Analysis')}, {a('https://livebench.ai/', 'LiveBench')}</>, 'Most useful for shortlisting: they add what benchmarks never measure'],
          [<strong>Human preference</strong>, 'Millions of pairwise “which answer is better?” votes', a('https://lmarena.ai/', 'LMArena'), 'Captures “feels better”, but rewards style (length, formatting)'],
          [<strong>Application-specific</strong>, 'One domain, many tasks', <>{a('https://gorilla.cs.berkeley.edu/leaderboard.html', 'BFCL')} (tool calling), {a('https://huggingface.co/spaces/mteb/leaderboard', 'MTEB')} (embeddings)</>, 'Deepest in one domain: great when it matches your task'],
        ]}
      />
      <h3>Why you can’t trust one blindly</h3>
      <ul>
        <li>
          <strong>
            <Term tip="'When a measure becomes a target, it ceases to be a good measure.' Models optimised for a leaderboard get better at the leaderboard, not necessarily at the capability.">
              Goodhart’s law
            </Term>
          </strong>
          : once a board is the target, models get optimised for the board. The{' '}
          {a('https://arxiv.org/abs/2504.20879', 'Leaderboard Illusion')} paper (2025) showed how private testing of many variants can inflate
          arena rankings.
        </li>
        <li><strong>Small gaps are noise.</strong> 84.3 vs 84.1 is a tie, whatever the rank numbers say. Look at confidence intervals where the board shows them.</li>
        <li><strong>Scores go stale and incomplete</strong>: old model versions, missing models, self-reported entries, contaminated sets.</li>
        <li><strong>Preference ≠ correctness</strong>: voters favour longer, nicely formatted answers. Use style-controlled rankings when offered.</li>
      </ul>
      <Steps>
        <Step title="Pick the right type">A composite board for a general shortlist; an application-specific board if one matches your task.</Step>
        <Step title="Check date, evaluator and version">Third-party run? Which model snapshot? Which reasoning effort?</Step>
        <Step title="Read the columns you care about">Quality next to price, output speed, latency and context window.</Step>
        <Step title="Treat close scores as ties">Group models into tiers, not ranks.</Step>
        <Step title="Shortlist 3–5, then run your own eval">A leaderboard is a filtering tool, not a decision tool.</Step>
      </Steps>
      <Quiz
        question="Model X is #2 on a composite leaderboard, Model Y is #6. Your custom eval on 60 real tasks puts Y ahead of X by 9 points. What do you do?"
        options={[
          { text: 'Trust the leaderboard; it covers far more tasks', why: 'It covers more tasks, but not YOUR task. Leaderboards shortlist; your eval decides.' },
          { text: 'Go with Y, after checking the 9-point gap is outside your eval’s noise and comparing cost and latency', correct: true, why: 'Right. Your own eval on your own data is the decision-maker. Just make sure the gap is real (60 tasks is a small set) and the ops numbers fit.' },
          { text: 'Average the two rankings', why: 'That mixes a general signal with a specific one and hides the information you actually need.' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="model-selection" emoji="🛒">
        Choosing a model: requirements → leaderboards → your own eval
      </Section>
      <p>
        Putting it together. Say you’re building “ask the data”: users type questions about a shop database, the model writes SQL, you run it. Model
        selection is a three-stage funnel:
      </p>
      <Pipeline
        stages={[
          { icon: '📋', title: '1. Requirements', desc: 'No models yet', color: 'violet', detail: 'Answer six questions with the business before looking at any model. This stage alone often eliminates half the market.' },
          { icon: '🔽', title: '2. Filtration', desc: 'Boards → 3–5 models', color: 'blue', detail: 'Hard-filter on the non-negotiables (deployment, budget, context, latency), then soft-rank the survivors on quality from the most relevant leaderboard.' },
          { icon: '🧪', title: '3. Custom eval', desc: 'Your data → 1 model', color: 'green', detail: 'Run the shortlist on a golden set built from your own schema and questions, graded the right way. The winner here wins.' },
        ]}
      />
      <h3>Stage 1: six requirement questions</h3>
      <CardGrid cols={3}>
        <InfoCard icon="🎯" title="Task" color="blue">What exactly are we building? (Natural language → SQL over 40 tables.)</InfoCard>
        <InfoCard icon="💰" title="Cost" color="green">What can the business spend per month? You project the spend, not guess it.</InfoCard>
        <InfoCard icon="⏱️" title="Latency" color="orange">What will users tolerate? (Answer within ~5 s.)</InfoCard>
        <InfoCard icon="📜" title="Context" color="aqua">How big is the prompt, and does it grow? (Schema + examples ≈ 2K tokens, stable.)</InfoCard>
        <InfoCard icon="🏢" title="Deployment" color="pink">Is an external API allowed, or must it run on-prem / in your cloud region?</InfoCard>
        <InfoCard icon="⚠️" title="Correctness" color="red">What does a wrong answer cost? (A wrong revenue number in a board meeting.)</InfoCard>
      </CardGrid>
      <p>Then do the cost maths for each candidate tier, using real token counts:</p>
      <CodeBlock
        lang="text"
        title="monthly cost"
        code={`cost/query = (input_tokens × input_price + output_tokens × output_price) / 1,000,000
monthly    = cost/query × queries/day × 30

2,000 in + 400 out, 50K queries/day
  Model A ($3 / $15 per 1M):    $0.0120/query → $600/day → ~$18,000/month
  Model B ($0.80 / $4 per 1M):  $0.0032/query → $160/day →  ~$4,800/month
  Model A + 1.5K cached prompt tokens (reads at ~10% price): ~$11,900/month`}
      />
      <StatRow
        stats={[
          { value: '$18K', label: 'Model A / month', hint: 'over a $10K budget → out' },
          { value: '$4.8K', label: 'Model B / month', hint: 'fits' },
          { value: '~34%', label: 'saved by caching', hint: 'stable schema prompt' },
        ]}
      />
      <Callout type="note" title="Prompt caching helps stable prompts, not RAG">
        A text-to-SQL prompt is mostly the same schema every time, so caching cuts the bill a lot. A RAG prompt is mostly freshly retrieved chunks,
        which can’t be cached, so the saving is small. Do this maths per app, with prices from your provider’s page (see{' '}
        <PostLink to="optimization" />).
      </Callout>
      <h3>Stage 2: filtration</h3>
      <ol>
        <li><strong>Hard filters</strong>: deployment allowed? projected cost under budget? context fits? latency plausible? Availability in your region/cloud beats any score.</li>
        <li>
          <strong>Soft rank</strong> on quality from the closest leaderboard. No text-to-SQL board you trust? Use a <em>proxy</em> (a coding board).
          Proxies leak, which is exactly why stage 3 exists.
        </li>
        <li><strong>Shortlist</strong> 3–5 models, ideally spanning price tiers.</li>
      </ol>
      <h3>Stage 3: the custom eval</h3>
      <p>Build a golden set of ~50–100 questions from your real schema, deliberately full of traps:</p>
      <ul>
        <li>NULLs (“customers with no phone”), ratios and percentages, <code>HAVING</code> vs <code>WHERE</code>, CTEs, date ranges, ambiguous column names.</li>
        <li>Write the gold SQL, run it on a <strong>frozen</strong> database snapshot, and store the gold <em>result</em>, so it never changes under you.</li>
      </ul>
      <p>
        Then grade by <strong>executing</strong> both queries and comparing results, never by string match: two different SQL strings can both be
        right. Clean the model’s output first (markdown fences, trailing semicolons).
      </p>
      <CodeBlock code={SQL_EVAL_PY} lang="python" title="evals/sql_eval.py" />
      <BoardVsCustomChart />
      <Callout type="pro" title="Split failures by reason">
        “Model C failed 9” is less useful than “6 syntax errors, 3 logic errors”. Syntax errors are often fixable with a dialect hint in the prompt
        or a retry-on-error loop; logic errors usually mean the model just isn’t strong enough. Same score, completely different next step.
      </Callout>
      <Reveal title="Go deeper: why the #2 on the board can finish last">
        <p>
          A coding leaderboard tests general programming across languages. Your eval tests one SQL dialect, your schema’s naming quirks, and your
          users’ phrasing. A model can be brilliant at Python and still keep forgetting your dialect’s date functions. The board is a proxy
          for the capability; your eval <em>is</em> the capability. That’s why the funnel always ends with your own eval, and why you re-run it
          whenever a new model comes out.
        </p>
      </Reveal>
    </>
  )
}
