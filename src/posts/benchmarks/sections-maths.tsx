/* Maths benchmarks: the 2016–2026 evolution (templates → MATH/GSM8K → verifiers, CoT, self-consistency →
   process rewards → tools → synthetic data → reasoning models → olympiad/formal → fresh & research-level),
   plus how to read a maths score in the reasoning-model era. */
import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge,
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

/* ── Chart 1: same base model, different score — which lever moved? ─────────────── */
const levers = [
  { lever: 'Verifier', who: 'GPT-3 175B fine-tuned · GSM8K · best-of-100 (approx.)', before: 33, after: 55 },
  { lever: 'CoT prompt', who: 'PaLM 540B · GSM8K · few-shot direct → few-shot CoT', before: 17.9, after: 56.9 },
  { lever: 'Self-consistency', who: 'PaLM 540B · GSM8K · greedy CoT → majority of 40', before: 56.5, after: 74.4 },
  { lever: 'maj@64', who: 'Minerva 540B · MATH · greedy → majority of 64', before: 33.6, after: 50.3 },
  { lever: 'Python (PAL)', who: 'Codex · GSM-Hard · CoT → program-aided', before: 23.1, after: 61.2 },
  { lever: 'Synthetic data', who: 'LLaMA-2-7B → MetaMath-7B · GSM8K', before: 14.6, after: 66.5 },
]

function LeverChart() {
  return (
    <ChartCard
      wide
      title="Same weights (or same base), very different score"
      subtitle="GSM8K / MATH / GSM-Hard accuracy (%) before and after pulling one lever. Numbers from the original papers; the verifier pair is read off the GSM8K paper’s plots and is approximate."
      caption="Sources: Cobbe et al. 2021 (verifiers), Wei et al. 2022 (CoT), Wang et al. 2022 (self-consistency), Lewkowycz et al. 2022 (Minerva), Gao et al. 2022 (PAL), Yu et al. 2023 (MetaMath). Hover a bar for the exact setup. None of these jumps came from a bigger model."
    >
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={levers} barGap={3} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="lever" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip
            {...tooltipProps}
            formatter={(v) => `${v}%`}
            labelFormatter={(l, p) => (p && p[0] ? `${l} — ${(p[0].payload as { who: string }).who}` : String(l))}
          />
          <Legend {...legendProps} />
          <Bar dataKey="before" name="Before" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="before" position="top" fontSize={11} fill="#666" />
          </Bar>
          <Bar dataKey="after" name="After pulling the lever" fill={SERIES[1]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="after" position="top" fontSize={11} fill="#666" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Chart 2: a single score hides a compute curve ─────────────────────────────── */
const curve = [
  { protocol: '1 sample (pass@1)', o1: 74, r1zero: 71.0 },
  { protocol: 'Majority of 64', o1: 83, r1zero: 86.7 },
  { protocol: 'Re-rank 1,000 samples', o1: 93, r1zero: null as number | null },
]

function ComputeCurveChart() {
  return (
    <ChartCard
      title="One model, three “AIME 2024 scores”"
      subtitle="AIME 2024 accuracy (%) for the same checkpoint under different selection rules. o1: OpenAI launch post (Sep 2024). DeepSeek-R1-Zero: DeepSeek-R1 paper (Jan 2025, no re-ranking reported)."
      caption="For scale: GPT-4o solved ~12% of the same exam. AIME 2024 has only 30 problems, so each problem is worth 3.3 points."
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={curve} barGap={3} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="protocol" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="o1" name="OpenAI o1" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="o1" position="top" fontSize={11} fill="#666" />
          </Bar>
          <Bar dataKey="r1zero" name="DeepSeek-R1-Zero" fill={SERIES[1]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="r1zero" position="top" fontSize={11} fill="#666" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Headline benchmark cards ──────────────────────────────────────────────────── */
const MATHS_BENCHES: Bench[] = [
  {
    name: 'GSM8K',
    emoji: '🧮',
    year: 'OpenAI · Oct 2021',
    tags: ['grade school', 'word problems'],
    task: '8.5K hand-written grade-school word problems needing 2–8 steps of basic arithmetic (7,473 train / 1,319 test). Answer is a single number.',
    scoring: 'Exact match on the final number (the reference solution ends in “#### 72”).',
    why: 'The first benchmark built to train and test everyday multi-step reasoning, with a real train split. Every 2022–23 technique (CoT, self-consistency, PAL) was proven on it.',
    caveat: 'Saturated and heavily contaminated. Fresh look-alikes (GSM1k) and templated variants (GSM-Symbolic) show some models were partly pattern-matching.',
    top: 'Frontier models sit in the mid-to-high 90s, where remaining misses are often label errors. Use it only as a smoke test for small models.',
    link: 'https://arxiv.org/abs/2110.14168',
  },
  {
    name: 'MATH / MATH-500',
    emoji: '📐',
    year: 'UC Berkeley · Mar 2021 (MATH-500: OpenAI, 2023)',
    tags: ['competition', '7 subjects × 5 levels'],
    task: '12,500 high-school competition problems (7,500 train / 5,000 test) from prealgebra to precalculus, each with a full worked solution. MATH-500 is the 500-problem test subset from the PRM800K paper.',
    scoring: 'Final answer inside \\boxed{…}, normalised and checked for equivalence. Answer checking alone can move scores by points.',
    why: 'GPT-3 scored 5.2% at launch: the benchmark that showed scale alone wasn’t learning maths.',
    caveat: 'Protocol-sensitive: prompt, sampling, reasoning effort and the answer checker all move the number. Full MATH vs MATH-500 numbers are not comparable.',
    top: 'Saturated: reasoning models report 94.8% (o1, MATH) and 97.3% (DeepSeek-R1, MATH-500) since 2024–25.',
    link: 'https://arxiv.org/abs/2103.03874',
  },
  {
    name: 'AIME (2024, 2025, 2026…)',
    emoji: '🏅',
    year: 'MAA exam · adopted as a benchmark in 2024',
    tags: ['competition', 'yearly refresh'],
    task: 'The American Invitational Mathematics Examination: 15 problems per paper, two papers a year, each answer an integer from 0 to 999.',
    scoring: 'Exact integer match, usually averaged over several samples (avg@k / pass@1) or majority-voted (cons@64). Always check which.',
    why: 'Human-calibrated difficulty, unambiguous answers and new problems every February.',
    caveat: (
      <>
        Only 30 problems a year (±~16 points of sampling noise around 70%). Old papers are public, so AIME 2024 is now contaminated. It is only fresh when the exam date is
        after the model’s training cutoff.
      </>
    ),
    top: (
      <>
        AIME 2024 is saturated for frontier reasoning models. Check fresh-exam scores on <a href="https://matharena.ai/">MathArena</a>.
      </>
    ),
    link: 'https://artofproblemsolving.com/wiki/index.php/AIME_Problems_and_Solutions',
  },
  {
    name: 'FrontierMath',
    emoji: '🗻',
    year: 'Epoch AI · Nov 2024',
    tags: ['research-level', 'private'],
    task: 'Hundreds of original, unpublished problems written by 60+ mathematicians, in tiers from advanced undergraduate up to research problems (Tier 4 added in 2025).',
    scoring: 'Automatic: each answer is a closed-form object (a number, matrix or expression) checked by a script. Guessing has almost no chance.',
    why: 'Original + private + automatically verifiable: freshness is designed in rather than hoped for.',
    caveat: 'OpenAI funded it and had access to much of the problem set (disclosed in Jan 2025). Epoch keeps a holdout set, and vendor and Epoch numbers can differ a lot.',
    top: (
      <>
        Under 2% for every model at launch. Current numbers are on <a href="https://epoch.ai/benchmarks">Epoch’s hub</a>.
      </>
    ),
    link: 'https://arxiv.org/abs/2411.04872',
  },
  {
    name: 'PutnamBench',
    emoji: '🔏',
    year: 'UT Austin · Jul 2024',
    tags: ['formal proof', 'Lean / Isabelle / Coq'],
    task: '640 Putnam competition problems, formalised as theorem statements in Lean 4, Isabelle and Coq (1.7K+ formalisations).',
    scoring: 'Binary: the proof assistant accepts the proof or it doesn’t. No judge model, no partial credit.',
    why: 'Final-answer benchmarks can’t tell a real proof from a lucky guess. A machine-checked proof can’t bluff.',
    caveat: 'Measures proving in a formal language, which is a different skill from writing an informal proof for humans. Statements can also be mis-formalised.',
    top: (
      <>
        Grew from a handful of solved problems at launch to a large share by 2026 with specialised provers. See the{' '}
        <a href="https://trishullab.github.io/PutnamBench/">live leaderboard</a>.
      </>
    ),
    link: 'https://arxiv.org/abs/2407.11214',
  },
  {
    name: 'MathArena',
    emoji: '🏟️',
    year: 'ETH Zurich SRI Lab · 2025',
    tags: ['fresh', 'answers + proofs'],
    task: 'Runs models on new competitions (AIME, HMMT, USAMO, IMO…) right after they happen, before solutions spread, including proof-based contests graded by humans.',
    scoring: 'Final-answer match averaged over several runs, with cost reported. Proof contests are graded by expert judges on the official rubric.',
    why: 'Turns freshness into a property you can check: a problem written after the model’s release can’t be memorised.',
    caveat: 'Each competition has only 12–30 problems, so per-contest scores are noisy. Read the trend across contests, not one row.',
    top: (
      <>
        Its proof track found that most models scored under 5% on USAMO 2025, despite strong answer-only scores. Live results at{' '}
        <a href="https://matharena.ai/">matharena.ai</a>.
      </>
    ),
    link: 'https://arxiv.org/abs/2505.23281',
  },
]

/* ── Code sketches (String.raw keeps LaTeX backslashes intact) ─────────────────── */
const GRADER_PY = String.raw`# SKETCH: how a maths benchmark turns free text into 1/0.
# Real graders (e.g. Hugging Face's Math-Verify) handle far more cases.
import re
from collections import Counter
from sympy import simplify
from sympy.parsing.latex import parse_latex   # pip install antlr4-python3-runtime

def last_boxed(text: str) -> str | None:
    r"""Content of the LAST \boxed{...}, respecting nested braces like \frac{1}{2}."""
    start = text.rfind(r"\boxed{")
    if start == -1:
        return None                     # no boxed answer = wrong (log these separately!)
    i, depth, out = start + len(r"\boxed{"), 1, []
    while i < len(text):
        ch = text[i]
        if ch == "{": depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0: break
        out.append(ch)
        i += 1
    return "".join(out).strip()

def normalize(ans: str) -> str:
    ans = ans.replace("$", "").replace(r"\dfrac", r"\frac").replace(r"\left", "").replace(r"\right", "")
    ans = re.sub(r"\\text\{.*?\}", "", ans)            # drop units: 12\text{ cm} -> 12
    ans = re.sub(r"(?<=\d),(?=\d{3}\b)", "", ans)      # 1,000 -> 1000 (but keep tuples like (1,2))
    return ans.strip()

def equivalent(pred: str, gold: str) -> bool:
    p, g = normalize(pred), normalize(gold)
    if p == g:
        return True
    try:                                               # \frac{1}{2} == 0.5, 2\sqrt{2} == \sqrt{8}
        return simplify(parse_latex(p) - parse_latex(g)) == 0
    except Exception:
        return False                                   # unparseable: wrong, but LOG it

def score(completions: list[str], gold: str) -> dict:
    """One problem, k sampled completions -> the numbers people report."""
    answers = [last_boxed(c) for c in completions]
    correct = [a is not None and equivalent(a, gold) for a in answers]
    votes = Counter(normalize(a) for a in answers if a is not None)
    majority = votes.most_common(1)[0][0] if votes else None
    return {
        "pass@1 (avg)": sum(correct) / len(correct),   # expected single-sample accuracy
        "maj@k": majority is not None and equivalent(majority, gold),
        "pass@k": any(correct),                        # needs an oracle to pick: not deployable!
        "no_answer_rate": answers.count(None) / len(answers),
    }`

const PAL_PY = String.raw`# SKETCH: Program-Aided Language model (PAL). The LLM plans, Python computes.
PAL_INSTRUCTIONS = """Solve the problem by writing a Python function solution() that
returns the final answer. Name variables after quantities in the problem.
Do not do arithmetic in your head: let the code compute it."""

# What a model returns for: "A shop sells 7,431 pens a day at $3.17 each.
# How much revenue does it make in 28 days?"
model_output = '''
def solution():
    pens_per_day = 7431
    price = 3.17
    days = 28
    revenue = pens_per_day * price * days
    return round(revenue, 2)
'''

def run_pal(code: str):
    # Run model-written code ONLY in a real sandbox (container, no network,
    # CPU/time limits). exec() in your own process is for this sketch only.
    scope: dict = {}
    exec(code, scope)
    return scope["solution"]()

print(run_pal(model_output))   # 659575.56: exact, whatever the size of the numbers

# GSM-Hard idea: take a GSM8K problem, swap small numbers for big ones, recompute gold.
# The plan is unchanged; only the arithmetic gets harder. CoT drops a lot, PAL barely moves.`

export function MathsSection() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      <Section id="maths" emoji="➗">
        Maths benchmarks: from word problems to research mathematics
      </Section>
      <p>
        Maths is the hidden operating system of real tasks. A shopping agent compares “20% off then 10% off” with “30% off”. A finance assistant
        works out a 30-year loan. A clinical tool converts 5 mg/kg into a dose. A routing agent finds a shortest path in a graph. When the maths
        slips, the agent is confidently wrong, and the user usually can’t tell.
      </p>
      <p>
        Maths also has a property most capabilities lack: it is <strong>checkable</strong>. The final answer can be graded automatically, and the
        working shows <em>where</em> things went wrong: misreading, a bad plan, a bad calculation, or no checking. That’s why maths is where the AI
        field invented many of its evaluation ideas (verifiers, chain-of-thought, self-consistency, process rewards, test-time compute) before
        using them everywhere else.
      </p>
      <Callout type="eli5">
        <p>
          Think of a school maths test where you must show your work. The teacher can mark the final answer (right or wrong?) <em>and</em> the
          steps (where did it go wrong?). Maths benchmarks grew up the same way: first they only marked answers, then the steps, then asked
          whether you used a calculator, and finally whether you’d already seen the exam paper.
        </p>
      </Callout>

      <h3>What “good at maths” breaks down into</h3>
      <CardGrid cols={3}>
        <InfoCard icon="📖" title="Read & translate" color="blue">
          Turn words into quantities and relations. Fails on paraphrases and irrelevant details. <em>SVAMP, GSM-Symbolic.</em>
        </InfoCard>
        <InfoCard icon="🗺️" title="Plan multiple steps" color="accent">
          Choose a strategy and chain 2 to 50+ steps without losing the thread. <em>GSM8K → MATH → olympiads.</em>
        </InfoCard>
        <InfoCard icon="🔢" title="Calculate exactly" color="orange">
          Do arithmetic and algebra without slips, even with big numbers. <em>GSM-Hard.</em>
        </InfoCard>
        <InfoCard icon="🔍" title="Verify & self-correct" color="green">
          Notice a bad step and repair it. <em>PRM800K, reasoning models.</em>
        </InfoCard>
        <InfoCard icon="✍️" title="Prove" color="pink">
          Produce an argument that survives a human grader or a formal checker. <em>USAMO/IMO grading, miniF2F, PutnamBench.</em>
        </InfoCard>
        <InfoCard icon="🛑" title="Know when it’s ill-posed" color="red">
          Spot contradictory or under-specified problems instead of bluffing. <em>Soohak’s refusal subset.</em>
        </InfoCard>
      </CardGrid>

      <h3>The evolution: answers → steps → tools → fresh problems</h3>
      <p>
        Ten years of maths evaluation is one long chain of “the last benchmark couldn’t tell us X, so we built a new one”. The difficulty climbed
        a ladder (grade school → competition → olympiad → formal proof → research), and the question the score answers kept changing too. Click
        an era:
      </p>
      <Pipeline
        stages={[
          {
            icon: '🧩',
            title: 'Templates',
            desc: '2016–2020',
            color: 'blue',
            detail: (
              <>
                Word problems were treated as translation into equations: find slots (<code>q1=7, q2=5</code>), spot a cue word (“more”), fill a
                template (<code>x=q1+q2</code>). MAWPS, AQuA-RAT, MathQA and ASDiv widened coverage, but the job stayed narrow.{' '}
                {a('https://arxiv.org/abs/2103.07191', 'SVAMP')} (2021) showed that small rewordings broke models relying on shallow cues.{' '}
                <strong>Question asked: what number did it output?</strong>
              </>
            ),
          },
          {
            icon: '📚',
            title: 'MATH & GSM8K',
            desc: '2021',
            color: 'violet',
            detail: (
              <>
                Transformers pretrained on the web had seen textbooks and worked solutions. Had they learned maths? MATH said no (GPT-3: 5.2%).
                GSM8K stepped down to grade school, with a train split so models could <em>learn</em> multi-step reasoning and researchers could
                measure it. <strong>Question: can it compose steps?</strong>
              </>
            ),
          },
          {
            icon: '🗳️',
            title: 'Elicitation',
            desc: '2021–2022',
            color: 'orange',
            detail: (
              <>
                Verifiers (Oct 2021), chain-of-thought (Jan 2022) and self-consistency (Mar 2022) roughly tripled GSM8K scores without changing a
                single weight. <strong>Question: was the capability there all along, just not exposed?</strong>
              </>
            ),
          },
          {
            icon: '🛠️',
            title: 'Process, tools, data',
            desc: '2022–2023',
            color: 'aqua',
            detail: (
              <>
                Process reward models graded each step (PRM800K). PAL/PoT handed arithmetic to Python (GSM-Hard). MGSM tested 10 languages.
                Synthetic-data specialists (MetaMath, DeepSeekMath) trained on the benchmark’s own format. <strong>Question: reasoning, verifier,
                tools or data: which lever moved?</strong>
              </>
            ),
          },
          {
            icon: '🧠',
            title: 'Reasoning models',
            desc: '2024–2025',
            color: 'pink',
            detail: (
              <>
                o1 (Sep 2024) and DeepSeek-R1 (Jan 2025) built CoT, sampling and self-checking into the model through RL, with a controllable
                thinking budget. MATH saturated (94.8% / 97.3%). <strong>Question: at what compute budget?</strong>
              </>
            ),
          },
          {
            icon: '🆕',
            title: 'Harder & fresher',
            desc: '2024–2026',
            color: 'green',
            detail: (
              <>
                Olympiads (OlympiadBench, Omni-MATH), formal proofs (miniF2F, PutnamBench), private research problems (FrontierMath) and live
                contests (MathArena) all try to avoid two things: saturation and memorisation. <strong>Question: could it have seen this
                before?</strong>
              </>
            ),
          },
        ]}
        caption="Each era’s blind spot became the next era’s benchmark. By the end, a maths score is a statement about the whole setup, not just the model."
      />

      <CompareTable
        columns={['When', 'Benchmark / technique', 'What it tested', 'Blind spot it exposed → what came next']}
        rows={[
          ['2016–20', 'MAWPS, AQuA-RAT, MathQA, ASDiv', 'Word problem → equation or program', 'Template-bound; paraphrases break it → SVAMP, then LLM-era benchmarks'],
          [<>Mar 2021</>, <strong>{a('https://arxiv.org/abs/2103.03874', 'MATH')}</strong>, '12.5K competition problems, 7 subjects × 5 levels', 'Near-floor (5.2%) → too little signal to drive progress → GSM8K'],
          [<>Oct 2021</>, <strong>{a('https://arxiv.org/abs/2110.14168', 'GSM8K')} + verifiers</strong>, 'Grade-school multi-step arithmetic', 'Best-of-N with a trained verifier ≈ a 30× bigger model: system ≠ model'],
          [<>Jan 2022</>, a('https://arxiv.org/abs/2201.11903', 'Chain-of-thought'), 'Prompting with worked steps', 'One wrong step ruins the chain → sample many chains'],
          [<>Mar 2022</>, a('https://arxiv.org/abs/2203.11171', 'Self-consistency'), 'Majority vote over 40 sampled chains', 'Voting finds agreement, not the error; 40× the cost → step-level checking'],
          [<>Jun 2022</>, a('https://arxiv.org/abs/2206.14858', 'Minerva'), 'Scale + maths-heavy pretraining data', 'Headline used maj@64: the sampling budget became part of the score'],
          [<>Oct 2022</>, a('https://arxiv.org/abs/2210.03057', 'MGSM'), '250 GSM8K problems in 10 languages', 'English success ≠ multilingual transfer'],
          [<>Nov 2022</>, <>{a('https://arxiv.org/abs/2211.10435', 'PAL')} / {a('https://arxiv.org/abs/2211.12588', 'PoT')} + GSM-Hard</>, 'LLM writes code, interpreter computes', 'Many failures are bad calculations, not bad plans'],
          [<>May 2023</>, a('https://arxiv.org/abs/2305.20050', 'PRM800K'), '800K human labels on individual solution steps', 'Outcome-only grading can’t locate the error → process rewards'],
          [<>2023–24</>, <>{a('https://arxiv.org/abs/2309.12284', 'MetaMath')}, {a('https://arxiv.org/abs/2402.03300', 'DeepSeekMath')}</>, 'Synthetic data in the benchmark’s format', 'Is the score skill or similarity to the test? → GSM1k, GSM-Symbolic'],
          [<>Sep 2024 →</>, <>o1, {a('https://arxiv.org/abs/2501.12948', 'DeepSeek-R1')}</>, 'RL-trained reasoning, test-time compute', 'A single score hides a compute curve → reporting contracts'],
          [<>2024</>, <>{a('https://arxiv.org/abs/2402.14008', 'OlympiadBench')}, {a('https://arxiv.org/abs/2410.07985', 'Omni-MATH')}, AIME</>, 'Olympiad and contest difficulty', 'Public archives = public training data'],
          [<>2021 / 2024</>, <>{a('https://arxiv.org/abs/2109.00110', 'miniF2F')}, {a('https://arxiv.org/abs/2407.11214', 'PutnamBench')}</>, 'Machine-checked proofs (Lean, Isabelle, Coq)', 'Answers can be guessed; proofs can be checked'],
          [<>Nov 2024</>, <strong>{a('https://arxiv.org/abs/2411.04872', 'FrontierMath')}</strong>, 'Original, private, research-level problems', 'Freshness becomes a design property'],
          [<>2025 →</>, <>{a('https://arxiv.org/abs/2505.23281', 'MathArena')}, LiveMathBench, LiveAoPSBench, RealMath</>, 'Problems published after the model’s cutoff', 'Live evaluation, but tiny per-contest samples'],
          [<>May 2026</>, a('https://arxiv.org/abs/2605.09063', 'Soohak'), 'New research problems + an ill-posed “refusal” subset', 'Knowing when not to answer'],
        ]}
        caption="The backbone of this section. Each row exists because the row above it stopped telling researchers something they needed to know."
      />

      <h3>2021: MATH was too hard, so GSM8K stepped down a rung</h3>
      <p>
        MATH (Hendrycks et al.) collected 12,500 problems from competitions like AMC and AIME, each with a full worked solution, across seven
        subjects and five difficulty levels. GPT-3 175B scored <strong>5.2%</strong>. A benchmark where everyone scores near zero tells you
        little about which ideas help. You don’t give a 12-year-old the university entrance exam to see if they can do maths.
      </p>
      <p>
        So OpenAI built GSM8K: 8.5K grade-school problems, 2–8 steps each, with a training split. The point wasn’t to make maths easy; it was to
        create a tractable dataset where models could learn, and researchers could measure, everyday multi-step reasoning. (GSM8K is also the
        running example in the evals chapter’s{' '}
        <PostLink to="evaluation">benchmark anatomy</PostLink>, if you want the dataset → config → scoring → aggregation view.)
      </p>

      <h3>2021–2022: same weights, triple the score</h3>
      <p>Then came a run of results that changed how everyone reads benchmark numbers. None of them made the model bigger:</p>
      <ul>
        <li>
          <strong>
            <Term tip="A separately trained model that scores candidate solutions by how likely they are to be correct. Generate many candidates, keep the one the verifier likes best (best-of-N).">
              Verifiers
            </Term>{' '}
            (Oct 2021).
          </strong>{' '}
          Sample 100 solutions from a fine-tuned GPT-3, let a trained verifier rank them, return the top one. The GSM8K paper found this gave
          about the same boost as a 30× larger model. The model stayed fixed; the <em>system</em> changed. Candidate generation plus ranking turns
          test-time compute into accuracy.
        </li>
        <li>
          <strong>Chain-of-thought</strong> (Jan 2022). Show the model worked examples that include the reasoning steps. PaLM 540B on GSM8K went{' '}
          <strong>17.9% → 56.9%</strong>. The weights were identical; the answer format changed what computation the model exposed. (The famous
          zero-shot “Let’s think step by step” trick is a separate paper, {a('https://arxiv.org/abs/2205.11916', 'Kojima et al. 2022')}.)
        </li>
        <li>
          <strong>
            <Term tip="Sample several reasoning chains at temperature above 0, extract each final answer, and return the most common one (majority vote, also written maj@k or cons@k).">
              Self-consistency
            </Term>
          </strong>{' '}
          (Mar 2022). Sample 40 chains and take a majority vote: PaLM 540B went <strong>56.5% → 74.4%</strong>. Correct chains tend to agree; wrong
          chains tend to be wrong in different ways.
        </li>
      </ul>
      <LeverChart />
      <Callout type="pro" title="The question to ask of any rising line: which lever moved?">
        <p>
          By 2023 a higher maths score was rarely about scale alone. It could be the <strong>prompt</strong> (CoT), the <strong>sampling</strong>{' '}
          (maj@k), a <strong>verifier</strong>, a <strong>tool</strong> (Python), the <strong>data</strong> (synthetic, benchmark-shaped), or{' '}
          <strong>training</strong> (RL for reasoning). Each is legitimate. But a comparison is only fair if the same levers are set the same way on
          both sides. The evals chapter covers pass@k and maj@k mechanics (<PostLink to="evaluation" />); the maths lesson is that they are levers,
          not footnotes.
        </p>
      </Callout>

      <h3>Self-consistency’s limits: agreement isn’t diagnosis</h3>
      <p>
        Chain-of-thought has a brutal failure mode: one unlucky step ruins a good plan. Choose the right relation (✓), substitute correctly (✓),
        then compute 17 × 6 = 96 (✗, it’s 102), and the whole chain scores zero. Voting helps only when most chains are right. If three chains
        end in 20, 24 and 25, the vote has nothing to say about <em>which prefix</em> was trustworthy. And 40 samples cost 40× the tokens: would
        you pay for 40 attempts on every user query?
      </p>
      <CompareTable
        columns={['', '🎯 Outcome reward', '🪜 Process reward']}
        highlightCol={2}
        rows={[
          ['Label', 'One judgment after the final answer: right or wrong', 'A judgment on every intermediate step'],
          ['Early concept error vs late arithmetic slip', 'Look identical: both 0', '“Broken at step 1” vs “correct until step 7”: different repairs'],
          ['Training data', 'Cheap: only the final answer key', 'Expensive: humans label each step (PRM800K: ~800K step labels on MATH solutions)'],
          ['Use at inference', 'Re-rank whole solutions', 'Re-rank, or stop and repair at the first bad step'],
          ['Headline result', 'Baseline', 'Lightman et al. (2023): process supervision solved 78% of a representative MATH test subset (MATH-500), beating outcome supervision'],
        ]}
      />
      <p>
        <Term tip="A model trained to score each step of a solution as valid or invalid, so it can rank solutions or pinpoint the first error. Trained on data like PRM800K.">
          Process reward models
        </Term>{' '}
        (PRMs) move evaluation from the final answer to the path. They also shift the system boundary again: a score from “generator + PRM
        re-ranking” measures generation <em>plus</em> a learned judge. The test split from that paper, <strong>MATH-500</strong>, became the
        standard way to report MATH.
      </p>

      <h3>“Attention is not a calculator”: PAL and GSM-Hard</h3>
      <p>
        Looking at failures closely gave an uncomfortable diagnosis: <strong>many failures are not bad plans, they are bad calculations</strong>.
        An LLM generates digits as tokens; nothing in that process guarantees 7,431 × 88.76 comes out right. Program-aided models (PAL, and the
        similar Program of Thoughts) split the job: the model reads the problem and writes a short program, and a Python interpreter does the
        arithmetic exactly.
      </p>
      <p>
        To prove the point, the PAL authors built <strong>GSM-Hard</strong>: GSM8K problems with the numbers replaced by much larger ones. Same
        structure, harder arithmetic. Codex with chain-of-thought dropped to <strong>23.1%</strong>; with PAL it scored <strong>61.2%</strong>.
        Small numbers let approximate arithmetic survive; big numbers expose it.
      </p>
      <Callout type="tip" title="For builders: give your agent a calculator">
        If your agent does money, dosage, dates or units, don’t ask the model to compute in its head: give it a code-execution or calculator
        tool and check the trace for its use. And when you read a maths score, check whether tools were on. “With Python” and “without Python” are
        different measurements of different systems.
      </Callout>

      <h3>Robustness checks: other languages, rewordings, fresh copies</h3>
      <CardGrid cols={3}>
        <InfoCard icon="🌍" title="MGSM (Oct 2022)" color="blue">
          250 GSM8K test problems hand-translated into 10 languages (Bengali, Swahili, Telugu, Thai and others). Same maths, different language and
          tokenizer. English success did not guarantee multilingual transfer, especially in low-resource languages.
        </InfoCard>
        <InfoCard icon="🔀" title="GSM-Symbolic (Oct 2024)" color="orange">
          {a('https://arxiv.org/abs/2410.05229', 'Apple’s templated GSM8K')} varies names and numbers and adds irrelevant clauses. One distracting
          sentence cut accuracy by up to 65% for some models: evidence of pattern matching rather than reading.
        </InfoCard>
        <InfoCard icon="🆕" title="GSM1k (May 2024)" color="green">
          {a('https://arxiv.org/abs/2405.00332', 'Scale’s fresh GSM8K look-alike')}: 1,000 new problems of matched difficulty. Some model families
          dropped up to ~13 points compared with GSM8K (a sign of overfitting); frontier models barely moved.
        </InfoCard>
      </CardGrid>

      <h3>2023: when the test format is public, people manufacture training data for it</h3>
      <p>
        GSM8K’s success invited an obvious move: generate huge amounts of training data in exactly its format. MetaMath rewrote GSM8K and MATH
        training problems (rephrasing, answer augmentation, and “backward” questions that hide a given number and ask for it) into the 395K-example
        MetaMathQA. Fine-tuning LLaMA-2-7B on it moved GSM8K from <strong>14.6% to 66.5%</strong> and MATH from 2.5% to 19.8%. Others followed
        with rewrites (WizardMath, Orca-Math), mixed chain-and-program solutions (MAmmoTH) and maths-heavy curricula (DeepSeekMath, Qwen2.5-Math,
        InternLM-Math). DeepSeekMath also introduced{' '}
        <Term tip="Group Relative Policy Optimization: an RL algorithm that scores a group of sampled answers to the same problem against each other, so no separate value model is needed. Later used to train DeepSeek-R1.">
          GRPO
        </Term>
        , the RL recipe later used for DeepSeek-R1.
      </p>
      <Callout type="warn" title="Learning the benchmark distribution">
        Small specialists are genuinely useful: a 7B maths model is far cheaper to serve than a 175B generalist. But a model trained on data
        shaped like the test can score well partly through similarity. That’s Goodhart’s law in action, and why fresh copies like GSM1k exist.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="maths-frontier" emoji="🧠">
        Maths scores in the reasoning-model era: compute, checking and freshness
      </Section>
      <p>
        In September 2024 OpenAI’s o1 made “thinking time” a product feature: RL during training teaches long, self-correcting chains, and more
        tokens at test time buy more accuracy from the same checkpoint. DeepSeek-R1 (Jan 2025) published an RL-centred recipe in the open. The
        2022 tricks (CoT, sampling, self-checking) moved <em>inside</em> the model, behind a reasoning-effort knob. On MATH, o1 reported{' '}
        <strong>94.8%</strong> (GPT-4o: 60.3% in the same post), and DeepSeek-R1 reported <strong>97.3%</strong> on MATH-500. MATH went from
        near-floor stress test to a benchmark where the <em>protocol</em> decides the number.
      </p>

      <h3>A single score hides a compute curve</h3>
      <ComputeCurveChart />
      <p>
        So what is “the” AIME score of o1: 74, 83 or 93? All three are honest. They answer different questions: <em>first answer</em>,{' '}
        <em>majority of 64</em>, or <em>best of 1,000 picked by a learned scorer</em>. Add reasoning effort (low/medium/high), a token budget and
        Python access, and one model has a whole surface of scores. A model has no single score without a compute budget.
      </p>
      <Callout type="research" title="A real example of the gap">
        In December 2024 OpenAI previewed o3 at about 25% on FrontierMath, under what it called aggressive test-time compute. When Epoch AI ran the
        released o3 itself in April 2025, it measured about 10%. OpenAI’s own lower-compute numbers were consistent with that, so neither figure
        was false. They described different systems. Who ran it and at what budget is part of the result.
      </Callout>

      <h3>The minimum reporting contract</h3>
      <p>
        A maths result you can compare is not a number; it’s a tuple:{' '}
        <strong>(model variant, data split, prompt, tools, samples, budget, metric, date)</strong>. This builds on the general{' '}
        <a href="#reading-the-numbers">leaderboard-reading checklist</a> with what matters most for maths:
      </p>
      <CompareTable
        columns={['Field', 'Example', 'Why it moves the score']}
        rows={[
          [<strong>Model variant</strong>, <>base / instruct / reasoning; <code>claude-opus-5-5</code> at high effort</>, 'Reasoning effort alone can be worth tens of points on AIME-class problems'],
          [<strong>Data split</strong>, 'MATH-500 vs full MATH test; AIME 2025 I+II', 'Different subsets are different difficulty; old exams are contaminated'],
          [<strong>Prompt</strong>, '0-shot, 4-shot CoT, “put the answer in \\boxed{}”', 'Format instructions change extraction success, not just reasoning'],
          [<strong>Tools</strong>, 'none / Python / retrieval / images', 'PAL-style tools remove arithmetic errors entirely'],
          [<strong>Samples & selection</strong>, 'avg@8, maj@64, best-of-1000 with verifier, pass@k', 'Same checkpoint, up to ~20-point spread (chart above)'],
          [<strong>Budget</strong>, 'max 32K thinking tokens; $ and time per problem', 'Truncated chains score 0; bigger budgets buy accuracy'],
          [<strong>Metric & checker</strong>, 'exact match vs sympy equivalence vs LLM judge', '“1/2” vs “0.5” vs “\\frac12”: the checker decides'],
          [<strong>Date</strong>, 'model cutoff vs problem publication date', 'A problem published before the cutoff may have been seen'],
        ]}
        caption="If a claim leaves out half these fields, treat it as an upper bound under the most favourable setup."
      />

      <h3>Answer extraction and equivalence checking</h3>
      <p>
        Before any of that, the grader has to read the answer. Benchmarks ask models to put the final answer in <code>{'\\boxed{…}'}</code> (MATH,
        AIME-style) or after <code>####</code> (GSM8K). Then it must decide whether <code>{'\\frac{1}{2}'}</code>, <code>0.5</code> and{' '}
        <code>1/2</code> are the same. Naive string matching marks correct answers wrong; a too-lenient checker marks wrong ones right. Hugging Face
        found enough of these errors to{' '}
        {a('https://huggingface.co/blog/math_verify_leaderboard', 're-score its Open LLM Leaderboard')} with their{' '}
        {a('https://github.com/huggingface/Math-Verify', 'Math-Verify')} parser, which changed many models’ maths scores.
      </p>
      <CodeTabs
        tabs={[
          { label: 'Grade: extract + equivalence + maj@k', lang: 'python', code: GRADER_PY, title: 'maths_grader.py (sketch)' },
          { label: 'PAL: let Python compute', lang: 'python', code: PAL_PY, title: 'pal_sketch.py (sketch)' },
        ]}
      />
      <Callout type="warn" title="Track the no-answer rate separately">
        A model that runs out of tokens mid-thought, or writes the answer without the box, scores 0 for a <em>formatting</em> reason. Report the
        share of completions with no extractable answer next to accuracy. A jump there after a prompt change is a harness bug, not a capability
        change.
      </Callout>

      <h3>After saturation: olympiads, formal proofs, fresh problems</h3>
      <p>
        Once GSM8K and MATH stopped separating frontier systems (a common rule of thumb: once top scores pass ~80%, a benchmark is entering
        saturation), the field climbed the ladder. Each rung added a new defence:
      </p>
      <ul>
        <li>
          <strong>Yearly contests (AIME, AMC, HMMT).</strong> Human-calibrated and unambiguous, with new papers every year. But public:
          contest archive → solutions online → web-scale pretraining → benchmark score. AIME is only a moving test when it is timestamped against
          the model’s release.
        </li>
        <li>
          <strong>Olympiads.</strong> OlympiadBench (8,476 bilingual maths and physics problems, many with diagrams; best model 17.97% at launch)
          and Omni-MATH (4,428 problems, 33+ subdomains, 10+ difficulty levels) add difficulty and breadth, but are still public.
        </li>
        <li>
          <strong>Formal proofs.</strong> In{' '}
          <Term tip="A programming language and proof assistant in which mathematical statements and proofs are written so a computer can check every step. Isabelle and Coq (now Rocq) are older alternatives.">
            Lean
          </Term>
          , a proof is a program, and the checker accepts it or not. miniF2F (488 contest problems) was near-saturated by specialised provers by
          2025; PutnamBench took over. In July 2024, DeepMind’s AlphaProof reached IMO silver-medal level with Lean proofs.
        </li>
        <li>
          <strong>Proofs graded by humans.</strong> Final-answer scores flatter models. MathArena’s{' '}
          {a('https://arxiv.org/abs/2503.21934', '“Proof or Bluff”')} study had judges grade full USAMO 2025 proofs: most models scored under 5%.
          By July 2025, Google DeepMind and OpenAI both reported gold-medal-level natural-language proofs on IMO 2025 with experimental systems.
        </li>
        <li>
          <strong>Freshness by design.</strong> FrontierMath keeps problems original, private and automatically checkable (all models under 2% at
          launch). MathArena, LiveMathBench and LiveAoPSBench evaluate on problems published after the model’s cutoff.
        </li>
      </ul>
      <BenchGrid items={MATHS_BENCHES} />
      <Callout type="analogy" title="Freshness is a measurement property">
        <p>
          A benchmark should ask not only “is this hard?” but also “<strong>could the model have seen it before?</strong>” A brilliant student who
          has memorised last year’s answer sheet scores 100% and tells you nothing. Did the model solve the problem, or recognise its
          neighbourhood? Private sets, timestamps and newly written problems are how benchmarks answer that. See also{' '}
          <a href="#reading-the-numbers">contamination</a> in general.
        </p>
      </Callout>

      <h3>2026: research problems, and knowing when not to answer</h3>
      <p>
        {a('https://arxiv.org/abs/2605.09063', 'Soohak')} (May 2026) is 439 newly written research-level problems from 64 mathematicians: a
        340-problem <em>Challenge</em> set and a 99-problem <em>Refusal</em> set of ill-posed problems (contradictory, missing assumptions or no
        unique answer). At release, the best models scored about <strong>30%</strong> on Challenge (Gemini 3 Pro 30.4%, GPT-5 26.4%, Claude Opus
        4.5 10.4%, avg@3), and <strong>no model exceeded 50%</strong> on Refusal. The live leaderboard roughly doubled the top Challenge scores within
        a couple of months, so it’s already moving fast.
      </p>
      <Callout type="note" title="Why the refusal subset matters for agents">
        A model that confidently “solves” a problem with no solution will also confidently compute a refund from contradictory policy text.
        Recognising an ill-posed request and saying so is a production skill, not just a research curiosity. It mirrors the “not attempted”
        category in SimpleQA.
      </Callout>
      <StatRow
        stats={[
          { value: '5.2%', label: 'GPT-3 on MATH', hint: 'Mar 2021' },
          { value: '97.3%', label: 'DeepSeek-R1 on MATH-500', hint: 'Jan 2025: saturated' },
          { value: '<2%', label: 'FrontierMath at launch', hint: 'Nov 2024, all models' },
          { value: '<50%', label: 'Soohak refusal subset', hint: 'every model, mid-2026' },
        ]}
      />

      <h3>Maths-specific pitfalls</h3>
      <CardGrid cols={2}>
        <InfoCard icon="🎲" title="Tiny contests, huge noise" color="red">
          AIME has 30 problems a year. At 70%, the 95% interval from sampling alone is about ±16 points. Average several runs, pool contests, and
          treat sub-10-point gaps on a single contest as ties.
        </InfoCard>
        <InfoCard icon="🧾" title="Answer ≠ proof" color="orange">
          A correct integer can come from a flawed argument or a lucky guess. If correctness of reasoning matters to you, look at proof-graded or
          formally checked results.
        </InfoCard>
        <InfoCard icon="📅" title="Old exams are training data" color="yellow">
          AIME 2024 scores of models trained after early 2024 are partly memory; MathArena reports signs of contamination there. Prefer exams
          dated after the model’s cutoff.
        </InfoCard>
        <InfoCard icon="🔧" title="Silent config differences" color="blue">
          avg@8 vs cons@64, tools on vs off, MATH vs MATH-500, different answer checkers. Each alone can explain the gap between two “MATH
          scores”.
        </InfoCard>
      </CardGrid>

      <h3>Using maths benchmarks when choosing a model</h3>
      <CompareTable
        columns={['If your product needs…', 'Look at', 'And check yourself']}
        rows={[
          ['Everyday arithmetic (pricing, invoices, units)', 'GSM8K-class results only as a floor; GSM-Symbolic-style robustness', 'Your formats and numbers, with a calculator tool on; the share of calls that actually use it'],
          ['Quantitative analysis / finance / science assistants', 'MATH-500, fresh AIME/HMMT on MathArena at your reasoning effort', 'Accuracy vs reasoning budget on your problems: latency and cost per correct answer'],
          ['Tutoring or step-by-step explanations', 'Proof-graded results (USAMO/IMO grading), process-level evaluations', 'Step correctness with a rubric or LLM judge, not just final answers'],
          ['Formal verification / theorem proving', 'miniF2F, PutnamBench', 'Your proof assistant version and library (Lean/Mathlib versions matter)'],
          ['Research-grade maths, or “say so when it’s unanswerable”', 'FrontierMath (Epoch’s own runs), Soohak incl. refusal', 'Ill-posed variants of your own tasks: does it refuse or bluff?'],
          ['Non-English users', 'MGSM per-language scores', 'Your languages; tokenization can hurt digits and scripts'],
        ]}
        caption="For a small or cheap model, a high GSM8K score is necessary but nowhere near sufficient."
      />

      <Quiz
        question="PaLM 540B goes from 17.9% to 56.9% on GSM8K. Same weights, same test split. Which lever moved?"
        options={[
          { text: 'Scale', why: 'Same model, same size. No scale change.' },
          { text: 'The prompt: few-shot chain-of-thought instead of direct answers', correct: true, why: 'Right. Wei et al. (2022) only changed the exemplars to include worked steps. Self-consistency (sampling) then took it to 74.4%.' },
          { text: 'A Python tool', why: 'That’s PAL, a different paper and a different lever.' },
          { text: 'Training on synthetic GSM8K-style data', why: 'No training happened. That’s the MetaMath lever.' },
        ]}
      />
      <Quiz
        question="A launch post says: “Our model scores 92% on AIME.” What’s the most important missing information?"
        options={[
          { text: 'Nothing; AIME is a standard exam', why: 'Standard exam, non-standard protocol. 92% could be pass@1, maj@64 or best-of-1000.' },
          {
            text: 'Which AIME year vs the model’s cutoff, how many samples and how they were selected, the reasoning budget, and whether tools were allowed',
            correct: true,
            why: 'Right: the reporting tuple. o1 alone had honest AIME 2024 scores of 74, 83 and 93 depending on selection. An exam from before the cutoff may also be contaminated.',
          },
          { text: 'The number of parameters', why: 'Interesting, but it doesn’t change what the 92% means.' },
        ]}
      />

      <Reveal title="Go deeper: why GSM-Hard hurts chain-of-thought but not PAL">
        <p>
          GSM-Hard keeps each problem’s structure and only scales up the numbers. The <em>plan</em> (which quantities to multiply, add or divide)
          is identical, so a model that plans well still plans well. What changes is execution: producing the digits of 7,431 × 88.76 token by
          token is error-prone, and one wrong digit zeroes the answer. PAL never asks the model for those digits; the interpreter computes them.
          The gap between CoT and PAL on GSM-Hard (23.1% vs 61.2% for Codex) is roughly the share of failures that were{' '}
          <Badge color="orange">calculation</Badge> rather than <Badge color="blue">reasoning</Badge>.
        </p>
      </Reveal>
    </>
  )
}
