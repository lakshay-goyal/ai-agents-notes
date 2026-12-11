/* Coding benchmarks: the "sequence of harder questions" ladder, from BLEU-scored translation datasets
   to execution-graded functions, real repos, terminals and dollars earned. */
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Callout,
  CardGrid,
  ChartCard,
  CodeTabs,
  CompareTable,
  InfoCard,
  Pipeline,
  PostLink,
  Quiz,
  Reveal,
  SERIES,
  Section,
  StatRow,
  Term,
  axisProps,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'
import { BenchGrid, type Bench } from './BenchCard'

const a = (href: string, text: string) => (
  <a href={href} target="_blank" rel="noreferrer">
    {text}
  </a>
)

/* ── Code ──────────────────────────────────────────────────────────────────── */
const PASS_AT_K_PY = `import numpy as np

def pass_at_k(n: int, c: int, k: int) -> float:
    """Unbiased pass@k estimator (Chen et al., 2021 - the Codex / HumanEval paper).

    n: samples generated for this problem (the paper uses n=200)
    c: how many of those samples passed every hidden test
    k: the k in pass@k  (k <= n)

    = 1 - C(n-c, k) / C(n, k): the chance that a random group of k samples
    contains at least one correct one. Written as a product for numerical stability.
    """
    if n - c < k:          # not enough wrong samples to fill a group of k
        return 1.0         # -> every group of k contains a correct one
    return 1.0 - np.prod(1.0 - k / np.arange(n - c + 1, n + 1))

# One problem: 200 samples, only 6 pass the tests (3% per-sample success)
print(round(pass_at_k(200, 6, 1), 3))    # 0.03  -> pass@1
print(round(pass_at_k(200, 6, 10), 3))   # 0.268 -> pass@10
print(round(pass_at_k(200, 6, 100), 3))  # 0.986 -> pass@100

# Benchmark score = mean over problems
def benchmark_pass_at_k(results: list[tuple[int, int]], k: int) -> float:
    return float(np.mean([pass_at_k(n, c, k) for n, c in results]))
`

const RESOLVED_PY = `# Sketch of how SWE-bench decides "resolved" for one task instance.
# The real harness builds a Docker image per repo/version and parses test logs.

def is_resolved(task, agent_patch: str) -> bool:
    repo = checkout(task.repo, task.base_commit)   # repo as it was BEFORE the human fix
    repo.apply_patch(task.test_patch)              # add the tests the human PR added (hidden from the agent)
    if not repo.apply_patch(agent_patch):          # the agent's git diff
        return False                               # patch doesn't even apply -> unresolved

    results = repo.run_tests(task.FAIL_TO_PASS + task.PASS_TO_PASS)

    fixed = all(results[t] == "PASSED" for t in task.FAIL_TO_PASS)        # the bug is gone
    no_regressions = all(results[t] == "PASSED" for t in task.PASS_TO_PASS)  # nothing else broke
    return fixed and no_regressions

# Benchmark score: resolved_rate = resolved instances / total instances
`

/* ── Charts ────────────────────────────────────────────────────────────────── */
const sameModel = [
  { row: 'Codex 12B: pass@1 → pass@100', before: 28.8, after: 70.2 },
  { row: 'code-davinci-002: plain → + CodeT', before: 47.0, after: 65.8 },
  { row: 'GPT-4: HumanEval → HumanEval+', before: 88.4, after: 76.2 },
  { row: 'GPT-4: MBPP → MBPP+', before: 83.6, after: 68.2 },
  { row: 'GPT-4 family: one-shot patch → SWE-agent', before: 1.7, after: 12.5 },
  { row: 'GPT-4o: SWE-bench → Verified', before: 16.0, after: 33.2 },
  { row: 'GPT-5: Verified → Pro', before: 74.9, after: 23.3 },
]

function SameModelChart() {
  return (
    <ChartCard
      wide
      title="Same model, different number"
      subtitle="Score (%) for one model under a headline setup vs a changed setup or harder benchmark. More samples, verifiers, agents and cleaned tasks push scores up; stronger tests and harder, fresher tasks push them down."
      caption="Sources: Codex paper (2021, abstract figure for pass@100); CodeT (2022); EvalPlus leaderboard, GPT-4 May-2023 snapshot; SWE-bench paper (2023) vs SWE-agent (2024, GPT-4 Turbo); OpenAI’s SWE-bench Verified post (Aug 2024); Scale AI’s SWE-bench Pro launch (Sep 2025, GPT-5 Verified score as reported by OpenAI)."
    >
      <ResponsiveContainer width="100%" height={380}>
        <BarChart data={sameModel} layout="vertical" barGap={2} margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
          <CartesianGrid {...gridProps} horizontal={false} vertical />
          <XAxis type="number" domain={[0, 100]} unit="%" {...axisProps} />
          <YAxis type="category" dataKey="row" width={250} {...axisProps} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="before" name="Headline / original setup" fill={SERIES[0]} radius={[0, 4, 4, 0]} />
          <Bar dataKey="after" name="Changed setup or benchmark" fill={SERIES[1]} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

const KS = [1, 2, 5, 10, 20, 50, 100]
const passCurve = KS.map((k) => ({
  k: String(k),
  hard: +(100 * (1 - Math.pow(1 - 0.02, k))).toFixed(1),
  medium: +(100 * (1 - Math.pow(1 - 0.1, k))).toFixed(1),
  easy: +(100 * (1 - Math.pow(1 - 0.4, k))).toFixed(1),
}))

function PassAtKChart() {
  return (
    <ChartCard
      title="Why pass@100 dwarfs pass@1"
      subtitle="Illustrative: chance of at least one correct sample in k tries, for problems where a single sample is right 2%, 10% or 40% of the time. Hard problems the model is ‘bad’ at still get solved by brute-force sampling."
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={passCurve} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="k" {...axisProps} label={{ value: 'k (samples)', position: 'insideBottomRight', offset: -2, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} labelFormatter={(k) => `pass@${k}`} />
          <Legend {...legendProps} />
          <Line type="monotone" dataKey="hard" name="Hard problem (p = 2%)" stroke={SERIES[0]} strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="medium" name="Medium problem (p = 10%)" stroke={SERIES[1]} strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="easy" name="Easy-ish problem (p = 40%)" stroke={SERIES[2]} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Cards (the agent-era cards already live in data.tsx → #cards) ─────────── */
const CODE_CARDS: Bench[] = [
  {
    name: 'HumanEval (+ HumanEval+)',
    emoji: '🧩',
    year: 'OpenAI · Jul 2021 (EvalPlus · 2023)',
    tags: ['function-level', 'Python', 'pass@k'],
    task: '164 hand-written Python problems: a function signature + docstring, the model writes the body. Test set only, no training split.',
    scoring: 'Run hidden unit tests (about 7–8 per problem). pass@k = share of problems where at least one of k samples passes all of them. HumanEval+ reuses the problems with ~80× more tests.',
    why: 'Made “run the code, grade the outcome” the standard and introduced pass@k. Every code model for years reported it.',
    caveat: 'Tiny, Python-only, thin tests, and on the public web since 2021, so heavily contaminated. Stronger tests cut GPT-4 from 88.4% to 76.2%.',
    top: <>Saturated: frontier models sit in the high 90s and most labs no longer headline it. Useful only as a smoke test for small or local models.</>,
    link: 'https://github.com/openai/human-eval',
  },
  {
    name: 'LiveCodeBench',
    emoji: '🗓️',
    year: 'Jain et al. (UC Berkeley, MIT, Cornell) · 2024',
    tags: ['contamination-resistant', 'algorithmic'],
    task: 'Contest problems scraped continuously from LeetCode, AtCoder and Codeforces, each tagged with its release date. Also has self-repair, code-execution and test-output-prediction tracks.',
    scoring: 'pass@1 on hidden tests, computed only over problems released after a chosen date (ideally after the model’s training cutoff).',
    why: 'The release-date window is a simple, powerful contamination defence. It exposed models that looked strong on HumanEval but had partly memorized it.',
    caveat: 'Competitive programming ≠ product engineering. Scores depend on the date window, so two numbers from different windows aren’t comparable.',
    top: (
      <>
        No fixed “top score”: compare models only on the same window at {a('https://livecodebench.github.io/leaderboard.html', 'livecodebench.github.io')}.
      </>
    ),
    link: 'https://livecodebench.github.io/',
  },
  {
    name: 'SWE-Lancer',
    emoji: '💵',
    year: 'OpenAI · Feb 2025',
    tags: ['economic value', 'full-stack'],
    task: '1,400+ real Upwork freelance jobs from the Expensify repo, worth $1M in actual payouts: bug fixes and features (individual contributor tasks) plus “manager” tasks that pick the best of several proposals.',
    scoring: 'Coding tasks graded by end-to-end browser tests triple-checked by professional engineers; manager tasks by matching the hired manager’s choice. Headline metric: dollars earned.',
    why: 'Swaps “% of tasks” for “how much paid work could this do?”: a hard task worth $32K counts more than a $250 typo fix.',
    caveat: 'One codebase (a JS/React Native app). Dollar weighting is noisy: a few expensive tasks dominate the total.',
    top: <>At launch, Claude 3.5 Sonnet was best, earning about $208K of the $500K Diamond (public) pool. See the paper and repo for newer runs.</>,
    link: 'https://github.com/openai/SWELancer-Benchmark',
  },
  {
    name: 'CyberSecEval',
    emoji: '🔐',
    year: 'Meta (Purple Llama) · Dec 2023 →',
    tags: ['security', 'insecure code', 'prompt injection'],
    task: 'Asks models to autocomplete or write code, then scans the output for vulnerabilities. Later versions add prompt-injection, exploit-writing and cyber-attack-helpfulness tests.',
    scoring: 'Insecure Code Detector: 189 static-analysis rules covering 50 CWE weakness types → % of outputs with insecure code. Other suites report attack success / compliance rates.',
    why: 'Passing tests says nothing about SQL injection or hard-coded secrets. This is the “correct ≠ secure” axis.',
    caveat: 'Static rules miss logic flaws and flag some safe code. A low insecure-rate model can still be talked into helping attackers.',
    top: <>CyberSecEval 2 (2024) found every tested model fell for 25–50% of prompt-injection tests. The suite keeps growing in the PurpleLlama repo.</>,
    link: 'https://github.com/meta-llama/PurpleLlama',
  },
]

export function CodingSection() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      <Section id="coding" emoji="💻">
        Coding: a sequence of harder questions
      </Section>
      <p>
        Coding is where models earn the most money, so every lab fights over coding numbers. If you pick a model for a coding agent, a code-review
        bot or a text-to-SQL feature, or just decide which AI tool your team pays for, you’ll be reading these scores. And the story behind them
        is the cleanest example in AI of one idea: <strong>every benchmark was built to measure what the previous one couldn’t see</strong>.
      </p>
      <Callout type="eli5">
        <p>
          Imagine testing a new cook. First you check the recipe <em>looks</em> like the reference recipe. Then you realise you should taste the
          dish. Then you check they didn’t just memorise this week’s menu. Then you put them in a real restaurant kitchen on a busy night. Finally
          you ask: would a customer pay for this, and would the head chef let it leave the pass? Coding benchmarks went through exactly those
          stages.
        </p>
      </Callout>

      <h3>The ladder at a glance</h3>
      <Pipeline
        stages={[
          { icon: '👀', title: 'Looks right', desc: '2015–2021', color: 'pink', detail: 'Django, WikiSQL, CONCODE, CodeXGLUE. Compare generated code to a reference with text metrics (BLEU, exact match). Cheap, but rewards look-alike code, not working code. WikiSQL was the exception: it ran the SQL.' },
          { icon: '▶️', title: 'Runs right', desc: '2021–2022', color: 'blue', detail: 'HumanEval, MBPP, CodeContests, MultiPL-E. Execute the code against hidden unit tests. Introduced pass@k.' },
          { icon: '🧪', title: 'Tested properly', desc: '2023–2024', color: 'aqua', detail: 'HumanEval+/MBPP+ (EvalPlus) add 35–80× more tests; LiveCodeBench uses only problems released after the model’s training cutoff.' },
          { icon: '🏗️', title: 'Real repos', desc: '2023–2025', color: 'orange', detail: 'SWE-bench: fix real GitHub issues, graded by the project’s own test suite. Then Verified (cleaned) and Pro (harder, contamination-resistant). Agents enter.' },
          { icon: '🛡️', title: 'Safe & fast', desc: '2023–2024', color: 'red', detail: 'New axes beyond “passes tests”: CyberSecEval (is it secure?) and Mercury (is it efficient?).' },
          { icon: '💼', title: 'Whole job', desc: '2025–2026', color: 'green', detail: 'SWE-Lancer prices work in dollars; Terminal-Bench grades end-to-end jobs in a real shell by checking the final machine state.' },
          { icon: '✅', title: 'Mergeable', desc: '2026 →', color: 'violet', detail: 'The newest bar: would a maintainer actually merge this patch? Rubrics for scope, style, tests and regressions on top of “tests pass”.' },
        ]}
        caption="Click a stage. Each one exists because the stage before it could be ‘solved’ without solving the real problem."
      />

      <CompareTable
        columns={['Year', 'Benchmark', 'What it asks', 'How it’s graded', 'Blind spot it left → successor']}
        rows={[
          ['2015', <strong>Django</strong>, '~19K English ↔ Python line pairs from the Django codebase', 'Text similarity (MT-style)', 'One line at a time; models broke on rephrased requests'],
          ['2017', <strong>{a('https://arxiv.org/abs/1709.00103', 'WikiSQL')}</strong>, '80,654 questions → SQL over 24,241 Wikipedia tables', <>Execution accuracy (run the SQL!)</>, 'Single table, no joins: looked solved while covering the easy slice → Spider'],
          ['2018', <strong>{a('https://arxiv.org/abs/1808.09588', 'CONCODE')}</strong>, 'Javadoc + surrounding class (fields, methods) → a Java method', 'BLEU, exact match', 'Needs program context, but still graded by text overlap'],
          ['2021', <strong>{a('https://arxiv.org/abs/2102.04664', 'CodeXGLUE')}</strong>, '10 tasks: generation, search, clone/defect detection, translation, repair', 'BLEU, CodeBLEU, EM, MRR', 'Unified datasets, pre-LLM metrics → HumanEval'],
          ['2021', <strong>{a('https://arxiv.org/abs/2107.03374', 'HumanEval')}</strong>, '164 Python functions from docstrings', 'Hidden unit tests, pass@k', 'Thin tests, Python-only, contaminated'],
          ['2021', <strong>{a('https://arxiv.org/abs/2108.07732', 'MBPP')}</strong>, '974 entry-level Python tasks (shipped a train split)', '3 unit tests each', 'Three tests let half-right code pass → MBPP+'],
          ['2022', <strong>{a('https://arxiv.org/abs/2203.07814', 'CodeContests')}</strong>, 'Codeforces problems, split by date (AlphaCode)', 'Hidden tests + simulated contest rank', 'First direct LLM-vs-human comparison; algorithmic only'],
          ['2022', <strong>{a('https://arxiv.org/abs/2208.08227', 'MultiPL-E')}</strong>, 'HumanEval + MBPP auto-translated to 18 more languages', 'pass@k', '“Can code” ≠ “can write Python”: low-resource languages lag'],
          ['2023', <strong>{a('https://arxiv.org/abs/2305.01210', 'HumanEval+ / MBPP+')}</strong>, 'Same problems', '80× / 35× more tests', 'Scores dropped: the tests were weak, not the models strong'],
          ['2023', <strong>{a('https://arxiv.org/abs/2310.06770', 'SWE-bench')}</strong>, '2,294 real GitHub issues, 12 Python repos', 'Repo’s own tests: FAIL_TO_PASS + PASS_TO_PASS', 'Some issues ambiguous, some tests unfair → Verified'],
          ['2023', <strong>{a('https://arxiv.org/abs/2312.04724', 'CyberSecEval')}</strong>, 'Is generated code secure?', 'Static analysis (50 CWEs)', 'New axis: correct ≠ secure'],
          ['2024', <strong>{a('https://arxiv.org/abs/2403.07974', 'LiveCodeBench')}</strong>, 'Fresh contest problems, date-tagged', 'pass@1 after the cutoff', 'Fixes contamination; still not real-world engineering'],
          ['2024', <strong>{a('https://arxiv.org/abs/2402.07844', 'Mercury')}</strong>, '1,889 Python tasks', 'Correctness × runtime vs human solutions', 'New axis: correct ≠ efficient'],
          ['2024', <strong>SWE-bench Verified</strong>, '500 human-screened SWE-bench tasks', 'Same resolved rate', 'Saturated and contaminated by 2025–26 → Pro'],
          ['2025', <strong>SWE-bench Pro</strong>, '1,865 long-horizon tasks, 41 repos (Scale AI)', 'Same resolved rate, public/held-out/commercial splits', 'Harder, fresher; vendor vs standardized runs diverge'],
          ['2025', <strong>{a('https://arxiv.org/abs/2502.12115', 'SWE-Lancer')}</strong>, '1,400+ real Upwork jobs worth $1M', 'E2E browser tests → dollars earned', 'One codebase; noisy dollar weighting'],
          ['2025–26', <strong>Terminal-Bench 2.x</strong>, '89 hand-checked jobs in a Docker shell', 'Tests on the final container state', 'Topped 80% within a year; huge harness effects'],
        ]}
        caption="Agent-era benchmarks (SWE-bench Verified, Pro, Multimodal, Terminal-Bench 2.0, MLE-bench) have full trading cards in the benchmark cards section."
      />
      <p>
        The detailed agent-era entries are in the <a href="#cards">benchmark cards</a>. Below, we walk the ladder rung by rung, with the numbers
        that forced each new step.
      </p>

      <h3>Rung 1: “looks right” and why BLEU fails for code</h3>
      <p>
        The first datasets treated code like a foreign language: English in, Python or SQL out, trained with sequence-to-sequence models. The
        Django dataset paired lines like <em>“append the object c to the list dest_list”</em> with <code>dest_list.append(c)</code>. Those models
        learned word-to-token mappings, so asking <em>“add c to the end of dest_list”</em> (no word “append”) broke them. Transformers (2017) fixed
        much of that, because embeddings put both phrasings close together, which is a big reason LLMs took over code so fast.
      </p>
      <p>
        By 2021, Microsoft’s CodeXGLUE gathered ten code tasks into one suite with baselines like CodeBERT and CodeGPT. Big step for datasets, but
        the grading was still borrowed from machine translation:{' '}
        <Term tip="BiLingual Evaluation Understudy: a translation metric that scores how many word n-grams of the output also appear in a reference answer. 0 = no overlap, 1 = identical.">
          BLEU
        </Term>
        , CodeBLEU (BLEU plus syntax-tree and data-flow matching), exact match. Here’s the problem in one picture:
      </p>
      <CompareTable
        columns={['', 'Code', 'Token overlap with reference', 'Tests']}
        highlightCol={3}
        rows={[
          ['Reference', <code>def add(x, y): return x + y</code>, '100%', '✅ pass'],
          ['Candidate A', <code>def add(a, b): return a + b</code>, '67% (renamed variables)', '✅ pass'],
          ['Candidate B', <code>def add(x, y): return x - y</code>, '92% (one token differs)', '❌ fail'],
        ]}
        caption="Unigram overlap shown for simplicity; full BLEU behaves the same way. A text metric prefers the broken function."
      />
      <p>
        Lesson that shaped everything after: <strong>grade the outcome, not the resemblance</strong>. WikiSQL had already done this for SQL with{' '}
        <Term tip="Run the predicted query (or program) and compare its result to the result of the reference. Different-looking but equivalent code still scores as correct.">
          execution accuracy
        </Term>
        : run the generated query and compare result rows. Its blind spot was coverage. With one table, no joins and simple WHERE clauses, it
        looked solved while covering only the easiest slice of real SQL. Spider (2018) added multi-table databases and complex queries.
      </p>

      <h3>Rung 2: “runs right”: HumanEval and pass@k</h3>
      <p>
        In July 2021 OpenAI released Codex (12B parameters) with HumanEval: 164 hand-written Python problems, each a function signature plus a
        docstring, graded by hidden unit tests. They were hand-written precisely so they wouldn’t be sitting on GitHub already. Codex solved{' '}
        <strong>28.8%</strong> with one sample (GPT-3: 0%, GPT-J: 11.4%). With 100 samples per problem, it solved about <strong>70%</strong>.
        That gap is{' '}
        <Term tip="pass@k: generate k samples per problem; the problem counts as solved if ANY of them passes all hidden tests. Averaged over problems.">pass@k</Term>
        . (Basics in the <PostLink to="evaluation">evals chapter</PostLink>; here’s the maths.)
      </p>
      <PassAtKChart />
      <p>
        <strong>Why is pass@100 so much bigger than pass@1?</strong> A benchmark average hides lots of problems where the model is right only
        occasionally. A problem the model gets right 2% of the time contributes 2% to pass@1 but about 87% to pass@100, because with 100 tries
        one is very likely to work. pass@k measures <em>whether the right answer is somewhere in the model’s distribution</em>, not whether you’ll
        get it. And it assumes an oracle that knows which sample is correct. In production you don’t have one, unless you have tests to run the
        samples against.
      </p>
      <p>
        Computing it naively (sample exactly k, check) is noisy, and plugging the per-sample success rate into 1 − (1 − p)<sup>k</sup> is biased.
        The Codex paper instead draws n ≥ k samples (n = 200), counts the c that pass, and computes the exact probability that a random subset of
        k contains at least one pass:
      </p>
      <CodeTabs
        tabs={[
          { label: 'pass@k estimator', lang: 'python', code: PASS_AT_K_PY, title: 'pass_at_k.py' },
          { label: 'SWE-bench “resolved” (sketch)', lang: 'python', code: RESOLVED_PY, title: 'resolved.py' },
        ]}
      />
      <Callout type="warn" title="pass@k became a marketing knob">
        Once labs noticed big k gives big numbers, pass@10 and pass@100 appeared in launch posts. Scores climbed for four reasons, and only one is
        “a smarter model”: <strong>scale</strong>, <strong>sampling</strong> (more tries), <strong>execution-based verification</strong> (generate
        many programs, run generated tests, keep the survivors: {a('https://arxiv.org/abs/2207.10397', 'CodeT')} lifted code-davinci-002 from 47.0%
        to 65.8% pass@1 on HumanEval) and <strong>reasoning prompts</strong> (chain-of-thought, self-consistency). For a product that answers once,
        demand <strong>pass@1</strong>.
      </Callout>

      <h3>More of the same, but broader: MBPP, CodeContests, MultiPL-E</h3>
      <CardGrid cols={3}>
        <InfoCard icon="🐍" title="MBPP (Google, 2021)" color="blue">
          974 crowd-sourced beginner problems (374 train / 90 validation / 500 test, plus 10 kept for few-shot prompts). Unlike HumanEval it
          shipped a training split. Weak spot: only <strong>3 tests</strong> per problem, so partly wrong code often passes.
        </InfoCard>
        <InfoCard icon="🏆" title="CodeContests / AlphaCode (DeepMind, 2022)" color="orange">
          Codeforces problems with a <em>temporal split</em> (test problems postdate training). AlphaCode sampled huge numbers of programs, then
          filtered and clustered them down to 10 submissions. In simulated contests it ranked in the <strong>top 54.3%</strong> on average, roughly
          the median competitor. AlphaCode 2 (2023, on Gemini) reached about the 85th percentile.
        </InfoCard>
        <InfoCard icon="🌍" title="MultiPL-E (2022)" color="green">
          Compilers translate HumanEval and MBPP prompts, signatures and test assertions into 18 more languages (C++, Java, JS, Rust, Ruby…). Scores
          track how common each language is in training data, so a model strong in Python can be mediocre in Lua or Racket.
        </InfoCard>
      </CardGrid>
      <Callout type="info" title="Reading “top 54.3%” correctly">
        It means AlphaCode placed, on average, around the middle of the human field (better than roughly half of the participants), not “better than
        54% of programmers”. That was historic for 2022: the first time an AI system performed at a competitive level in programming contests. It was
        still far from the top competitors.
      </Callout>

      <h3>Rung 3: the tests were thin: HumanEval+ and MBPP+</h3>
      <p>
        By 2023 GPT-4 scored 88.4% on HumanEval and 83.6% on MBPP. Then the EvalPlus team asked an awkward question: with only a handful of tests
        per problem, how much wrong code is slipping through? They auto-generated many more test inputs (seeded by an LLM, then mutated) and
        kept the original problems. HumanEval+ has <strong>~80×</strong> more tests, MBPP+ <strong>~35×</strong>. GPT-4 fell to{' '}
        <strong>76.2%</strong> and <strong>68.2%</strong>. Rankings between models shuffled too. A chunk of “progress” had been weak grading.
      </p>
      <Callout type="pro" title="The same trap in your own evals">
        If your coding eval has two or three asserts per task, you are measuring “doesn’t crash on the happy path”. Add edge cases (empty input,
        huge input, unicode, negative numbers) or property-based tests before trusting a pass rate.
      </Callout>

      <h3>Rung 4: real repositories: SWE-bench, and agents arrive</h3>
      <p>
        Function puzzles say little about real software work: reading a big unfamiliar codebase, finding the right file, changing several of them
        without breaking anything. In October 2023 Princeton released SWE-bench: <strong>2,294 real GitHub issues</strong> from 12 popular Python
        repos (Django, SymPy, scikit-learn, Matplotlib, pytest…). The model gets the issue text and the repo as it was before the human fix, and must
        produce a <code>git</code> patch. Grading uses the project’s own tests:
      </p>
      <Pipeline
        stages={[
          { icon: '📝', title: 'Issue + repo snapshot', desc: 'Before the human fix', color: 'blue', detail: 'Issue text and the full repository at the parent commit of the real PR. The tests the human added are hidden from the model.' },
          { icon: '🤖', title: 'Model / agent', desc: 'Produces a git diff', color: 'violet', detail: 'One-shot: a retriever picks files, the model writes a patch in one go. Agent: search, open files, edit, run tests, retry, then submit.' },
          { icon: '🔴➡️🟢', title: 'FAIL_TO_PASS', desc: 'Must flip to pass', color: 'orange', detail: 'Tests that failed before the real fix and passed after it. They prove the issue is actually fixed.' },
          { icon: '🟢', title: 'PASS_TO_PASS', desc: 'Must stay green', color: 'green', detail: 'Tests that passed before and after the real fix. They catch regressions: fixing one thing by breaking another.' },
          { icon: '🏁', title: 'Resolved?', desc: 'Both sets pass', color: 'aqua', detail: 'Resolved rate = resolved instances / total. A patch that fails to apply counts as unresolved.' },
        ]}
        caption="Click a stage. This test-based grading is why SWE-bench became the template for later repo-level benchmarks."
      />
      <p>
        Results were brutal: the best model in the paper, Claude 2, resolved <strong>1.96%</strong>, with GPT-4 in the same low single digits. Then
        Princeton’s {a('https://arxiv.org/abs/2405.15793', 'SWE-agent')} (2024) wrapped GPT-4 Turbo in a loop with an{' '}
        <Term tip="Agent-Computer Interface: commands designed for an LLM rather than a human (search the repo, view a file window, edit lines with lint checks), returning concise feedback.">
          agent-computer interface
        </Term>{' '}
        for searching, viewing and editing files and running tests, and resolved <strong>12.47%</strong> of the full set. Same family of model,
        roughly six times the score. This is the moment coding evaluation turned from “evaluate the model” into “evaluate the model + its{' '}
        <Term tip="Everything around the model in an agent: the loop, tools, prompts, retries and context management. Also called harness.">scaffold</Term>”.
        See <a href="#reading-the-numbers">Trap 3: harness effects</a>.
      </p>

      <h3>Side quests: is the code secure? Is it fast?</h3>
      <CardGrid cols={2}>
        <InfoCard icon="🔐" title="CyberSecEval (Meta, 2023 →)" color="red">
          Checks generated code against 189 static-analysis rules covering 50{' '}
          <Term tip="Common Weakness Enumeration: MITRE's catalogue of software weakness types, e.g. CWE-89 SQL injection, CWE-798 hard-coded credentials.">CWE</Term>{' '}
          categories. The first paper found more capable models often suggested insecure code more, not less. Version 2 added prompt injection:
          every tested model (including GPT-4 and Llama 3 70B) failed 25–50% of injection tests.
        </InfoCard>
        <InfoCard icon="⚡" title="Mercury (NeurIPS 2024)" color="yellow">
          1,889 Python tasks, each with many human solutions to compare runtimes against. Its <em>Beyond</em> score weights correctness by how fast
          the code runs relative to those solutions. Code LLMs passed about 65% of tasks, but scored under 50% on Beyond: correct, but slow.
        </InfoCard>
      </CardGrid>

      <h3>Rung 5: freshness: LiveCodeBench</h3>
      <p>
        Every public benchmark eventually leaks into training data (see <a href="#reading-the-numbers">Trap 1: contamination</a>). LiveCodeBench’s
        fix is simple: collect new contest problems continuously, tag each with its release date, and score a model only on problems published{' '}
        <em>after</em> its training cutoff. If a model’s cutoff is July, only use problems from August on. The paper found DeepSeek-Coder models
        dropped sharply on LeetCode problems released after their cutoff. It also found several open models that rivalled GPT-4 on HumanEval fell
        well behind it on fresh problems: evidence of overfitting to the old benchmark.
      </p>

      <h3>Rung 6: clean, then harden: SWE-bench Verified → Pro</h3>
      <p>
        In August 2024 OpenAI and the SWE-bench authors had <strong>93 professional developers</strong> screen tasks for vague issue text and unfair
        tests. They kept <strong>500</strong>: SWE-bench Verified. GPT-4o’s score with the same open-source scaffold jumped from{' '}
        <strong>16.0% to 33.2%</strong>.
      </p>
      <Callout type="note" title="The verification paradox">
        Cleaning a benchmark made scores <em>go up</em>. Broken tasks had been failing correct solutions: tests that checked an exact error
        message, or issues that never specified the expected behaviour. Measurement error runs in both directions. When a model fails a task every
        time, suspect the task first.
      </Callout>
      <p>
        Verified then followed the usual path: frontier models went from 33% to the 70s in a year and into the 90s by 2026, while the repos sat in
        everyone’s training data. In September 2025 <strong>Scale AI</strong> released SWE-bench Pro: 1,865 longer, multi-file tasks from 41 repos,
        including copyleft and private commercial code that is less likely to be in training sets. GPT-5, reported at <strong>74.9%</strong> on
        Verified, scored about <strong>23%</strong> on Pro at launch. Details and late-2026 numbers are on the{' '}
        <a href="#cards">benchmark cards</a>.
      </p>
      <SameModelChart />
      <p>
        That chart is the whole chapter in one picture: <strong>a coding score is a fact about a model, a benchmark and a setup together</strong>.
        Change any one of them and the number moves by tens of points.
      </p>

      <h3>Rung 7: the whole job: dollars, terminals, merges</h3>
      <p>
        Once companies paid for coding agents, the question changed from “can it code?” to “how much real work can it do?”.
      </p>
      <ul>
        <li>
          <strong>SWE-Lancer</strong> (OpenAI, 2025) priced each task with the real Upwork payout. Grading uses end-to-end browser tests rather than
          unit tests, so an agent can’t pass by patching the test file. At launch the best model earned about $208K of a $500K pool: impressive, and
          also “most of the money left on the table”.
        </li>
        <li>
          <strong>Terminal-Bench 2.0</strong> (late 2025) drops the agent into a Docker container with a job: build a Linux kernel, fix a legacy
          build, train a model, reverse-engineer a binary. Its 89 tasks were picked from a larger crowd-sourced pool and hand-audited, including
          checks for ways to cheat. Grading looks only at the <em>final container state</em> (outcome-driven, not diff-driven), so any working
          path counts. The best agents were under 65% at launch and above 80% within a year, which led to a 2.1 revision.
        </li>
        <li>
          <strong>Mergeability</strong> is the 2026 frontier. Passing tests is not the same as being accepted by a maintainer: patches can be
          over-broad, unidiomatic, untested or lint-dirty. Newer benchmarks (for example Cognition’s FrontierCode, built with open-source
          maintainers) grade on hard “blocker” criteria plus a weighted quality rubric covering scope, style, test quality and regressions. Expect these
          to saturate quickly too.
        </li>
      </ul>
      <StatRow
        stats={[
          { value: '1.96%', label: 'SWE-bench, best model', hint: 'Claude 2, Oct 2023' },
          { value: '12.47%', label: 'First agent on SWE-bench', hint: 'SWE-agent, 2024' },
          { value: '~23%', label: 'SWE-bench Pro at launch', hint: 'GPT-5, Sep 2025' },
          { value: '>80%', label: 'Terminal-Bench 2.x', hint: 'top agents, 2026' },
        ]}
      />

      <h3>Headline coding cards (pre-agent and new-axis)</h3>
      <p>
        These complement the agent cards (SWE-bench Verified, Pro, Multimodal, Terminal-Bench 2.0, MLE-bench) in the{' '}
        <a href="#cards">benchmark cards</a> section.
      </p>
      <BenchGrid items={CODE_CARDS} />

      <h3>Pitfalls specific to coding scores</h3>
      <CardGrid cols={2}>
        <InfoCard icon="🎲" title="pass@k ≠ what users get" color="red">
          pass@10 assumes something picks the right one of ten answers. Your autocomplete shows one. Compare pass@1, averaged over several runs.
        </InfoCard>
        <InfoCard icon="🧵" title="Thin tests inflate scores" color="orange">
          HumanEval → HumanEval+ cost GPT-4 12 points. Check how many tests back each task, and whether the benchmark has a “+” or “Verified” version.
        </InfoCard>
        <InfoCard icon="🗓️" title="Dates matter" color="yellow">
          A model released after a benchmark went public has probably seen it. Prefer date-windowed (LiveCodeBench) or private-split (SWE-bench Pro)
          numbers.
        </InfoCard>
        <InfoCard icon="🧰" title="Agent scores are system scores" color="blue">
          SWE-bench and Terminal-Bench rows are model + scaffold + budget + infrastructure. Same model, different harness: double-digit swings.
        </InfoCard>
        <InfoCard icon="🐍" title="Python everywhere" color="green">
          HumanEval, MBPP and original SWE-bench are all Python. If you ship Go, Kotlin or TypeScript, look at MultiPL-E, Aider Polyglot or
          multilingual SWE-bench variants.
        </InfoCard>
        <InfoCard icon="🔓" title="Resolved ≠ correct ≠ secure" color="pink">
          Tests can pass with a patch that special-cases the test input, opens a security hole, or that no reviewer would merge. Read samples of the
          actual patches.
        </InfoCard>
      </CardGrid>

      <h3>Using this when choosing a model</h3>
      <CompareTable
        columns={['If your product is…', 'Look at…', 'Then test yourself']}
        rows={[
          ['Inline autocomplete / single functions', 'HumanEval+ / MBPP+ (EvalPlus) as a floor, LiveCodeBench (recent window) for reasoning', 'Latency and pass@1 on your codebase’s style'],
          ['Coding agent in a repo', <>SWE-bench Pro (standardized runs), Verified only as a sanity check; see the <a href="#cards">cards</a></>, 'Your languages, repo size, CI time, review standards'],
          ['Front-end / UI fixes from screenshots', 'SWE-bench Multimodal, SWE-Lancer', 'Your design system and visual regressions'],
          ['DevOps / terminal automation', 'Terminal-Bench 2.x (same harness for all rows)', 'Your infra, permissions, destructive-command guardrails'],
          ['Non-Python stack', 'MultiPL-E, Aider Polyglot, multilingual SWE-bench variants', 'Your language’s idioms, build tools and libraries'],
          ['Text-to-SQL', 'Spider / BIRD-style execution-accuracy benchmarks', 'Your schema (joins, naming quirks), read-only enforcement'],
          ['Security-sensitive code', 'CyberSecEval (insecure-code rate, injection resistance)', 'SAST on generated code in CI, plus human review'],
          ['Build vs buy / ROI questions', 'SWE-Lancer (dollars), cost per resolved task', 'Your own task mix and price per task'],
        ]}
        caption="Public numbers narrow the shortlist; your own tasks pick the winner. See the model-selection funnel in this chapter."
      />

      <Reveal title="Go deeper: benchmarks named in passing">
        <ul>
          <li>
            <strong>{a('https://arxiv.org/abs/1909.09436', 'CodeSearchNet')}</strong> (GitHub + Microsoft, 2019): natural-language code search over
            six languages, scored with MRR (how high the right snippet ranks). The ancestor of today’s code-retrieval evals for RAG-over-code.
          </li>
          <li>
            <strong>{a('https://arxiv.org/abs/1809.08887', 'Spider')}</strong> (Yale, 2018): cross-domain text-to-SQL with joins and nested queries
            over 200 databases. It fixed WikiSQL’s single-table blind spot.
          </li>
          <li>
            <strong>{a('https://arxiv.org/abs/2404.10952', 'USACO')}</strong> (Princeton, 2024): 307 USA Computing Olympiad problems. Much harder than
            HumanEval; GPT-4 managed under 10% zero-shot at release.
          </li>
          <li>
            <strong>SWE-bench Live</strong> (2025): continuously adds fresh GitHub issues, the LiveCodeBench idea applied to repo-level tasks.
          </li>
        </ul>
      </Reveal>

      <Quiz
        question="Cleaning SWE-bench into SWE-bench Verified raised GPT-4o’s score from 16.0% to 33.2%. Why would removing tasks make a model look better?"
        options={[
          { text: 'Verified only kept the easiest tasks on purpose', why: 'Annotators also labelled difficulty, but the main filter was fairness: clear issue text and valid tests.' },
          {
            text: 'Many removed tasks were unfair (vague issues, tests that rejected correct fixes), so they had been failing good solutions',
            correct: true,
            why: 'Right. Measurement error cuts both ways: a broken benchmark can underestimate a model just as contamination can overestimate it.',
          },
          { text: 'GPT-4o had memorized the Verified tasks', why: 'Contamination is a real concern for Verified, but it doesn’t explain a jump caused by filtering the same pool of tasks.' },
        ]}
      />
      <Quiz
        question="A model card reports “HumanEval pass@100: 95%”. You’re building an autocomplete feature that shows one suggestion. What does that number tell you?"
        options={[
          { text: 'Users will get a working suggestion 95% of the time', why: 'That would be pass@1. pass@100 assumes 100 tries and an oracle that picks the working one.' },
          {
            text: 'That a correct answer is usually somewhere among 100 samples, which says little about single-shot quality on a saturated, contaminated benchmark',
            correct: true,
            why: 'Yes. Ask for pass@1 on a fresher, better-tested benchmark (HumanEval+, LiveCodeBench), then test on your own code.',
          },
          { text: 'Nothing at all: HumanEval doesn’t test Python', why: 'HumanEval is entirely Python. The problem is the metric and the benchmark’s age, not the language.' },
        ]}
      />
    </>
  )
}
