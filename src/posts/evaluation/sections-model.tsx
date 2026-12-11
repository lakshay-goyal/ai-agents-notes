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
  Reveal,
  Section,
  StatRow,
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
      <p>
        Most model evals fall into one of eight capability buckets (plus agentic use, which tests the model inside an environment). Know at least
        one benchmark for each; <PostLink to="benchmarks">the benchmarks chapter</PostLink> has a deep dive per domain.
      </p>
      <CompareTable
        columns={['Capability', 'Tests…', 'Well-known benchmarks']}
        rows={[
          [<strong>📖 Knowledge & reasoning</strong>, 'World knowledge in the weights, multi-step reasoning', 'MMLU-Pro, GPQA, SimpleQA, HLE, BBH, ARC-AGI'],
          [<strong>💻 Coding</strong>, 'Writing and fixing code', 'HumanEval, LiveCodeBench, SWE-bench'],
          [<strong>➗ Maths</strong>, 'Arithmetic word problems to olympiad proofs', 'GSM8K, MATH, AIME'],
          [<strong>📜 Long context</strong>, 'Finding and using facts deep in long inputs', 'Needle-in-a-haystack, RULER, LongBench'],
          [<strong>🖼️ Vision / multimodal</strong>, 'Understanding images, charts, diagrams', 'MMMU, ChartQA, MathVista'],
          [<strong>🛠️ Agentic & tool use</strong>, 'Calling tools, multi-step tasks', <>BFCL, τ-bench, Terminal-Bench (<PostLink to="benchmarks" />)</>],
          [<strong>🛡️ Safety & alignment</strong>, 'Refusing harm without over-refusing, resisting jailbreaks and injections', 'XSTest, HarmBench, AgentDojo (honesty: TruthfulQA, SimpleQA)'],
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
        Every benchmark has a life cycle
      </Section>
      <p>
        Each capability has its own benchmark family, and they all tell the same story. Knowledge is the classic example: MMLU (2020) became
        the standard, saturated near the ceiling set by its own label errors, and grew branches that each fix one weakness: TruthfulQA and
        SimpleQA for reliability, AGIEval for real human exams, GPQA for expert depth, MMLU-Pro as a repair, and HLE for breadth and depth
        together.
      </p>
      <Callout type="research" title="The recurring pattern">
        Every public benchmark follows the same life cycle: it’s hard → models improve → questions leak into training data → scores saturate → a
        harder, cleaner successor appears. And within any benchmark, scoring choices change the number. Always read the config and the date.
        The domain-by-domain deep dives (knowledge, reasoning, maths, coding, instruction following, long context, multimodal, safety and
        agentic) are in <PostLink to="benchmarks">the benchmarks chapter</PostLink>.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="leaderboards" emoji="🏅">
        Leaderboards: the shortlist step
      </Section>
      <p>
        If a benchmark is the exam, a <strong>leaderboard</strong> is the public results board: the same exam, the same config, many models. It
        adds <em>comparability</em>, not new measurement, so every flaw of the underlying benchmark flows straight through. Four families exist
        (benchmark-specific, multi-benchmark composites like {a('https://artificialanalysis.ai/', 'Artificial Analysis')}, human-preference
        arenas like {a('https://lmarena.ai/', 'LMArena')}, and application-specific boards like BFCL or MTEB), and each answers a different
        question.
      </p>
      <Callout type="pro" title="The rule of thumb">
        Treat close scores as ties, sort by the column that matches your job rather than “Overall”, apply your hard constraints (price, latency,
        deployment, context) first, and leave with a shortlist of 3–5 models, not a winner. The full guide (how arenas compute ratings, style
        control, composite weights, the seven traps and a worked case study) lives in{' '}
        <PostLink to="benchmarks">the benchmarks chapter</PostLink>.
      </Callout>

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
