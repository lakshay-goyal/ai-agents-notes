/* Knowledge benchmarks: the MMLU family tree, per-benchmark spec sheets, scoring mechanics
   (log-prob vs generation, MC1/MC2, SimpleQA's three grades, HLE calibration error) and pitfalls. */
import { useState, type ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Callout,
  CardGrid,
  ChartCard,
  CodeBlock,
  CompareTable,
  InfoCard,
  Pipeline,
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
import { BenchGrid, type Bench } from './BenchCard'

const a = (href: string, text: ReactNode) => (
  <a href={href} target="_blank" rel="noreferrer">
    {text}
  </a>
)

/* ── The family tree (clickable) ───────────────────────────────────────────── */
type Node = { id: string; name: string; year: string; fixes: string; left: string }
type Branch = { label: string; icon: string; tone: string; nodes: Node[] }

const ROOT: Node = {
  id: 'mmlu',
  name: 'MMLU',
  year: '2020',
  fixes: 'Before MMLU, NLP benchmarks (GLUE, SuperGLUE) tested language skills that models had already saturated. MMLU asked: how much does the model know across 57 school and professional subjects?',
  left: 'Easy-ish multiple choice, 4 options (25% by guessing), ~6.5% wrong answer keys, public since 2020 (contamination), English and US-curriculum only, no depth, no calibration. Top models bunched at ~90% by 2024.',
}

const BRANCHES: Branch[] = [
  {
    label: 'Reliability',
    icon: '🧭',
    tone: 'border-blue/60',
    nodes: [
      {
        id: 'truthfulqa',
        name: 'TruthfulQA',
        year: '2021',
        fixes: 'Knowing lots of facts is different from not repeating popular myths. 817 questions written so that the most common human answer is false.',
        left: 'Multiple-choice variants can be gamed. The dataset leaked into alignment (RLHF) data. Labels are disputed. It tests resistance to misconceptions, not breadth of recall.',
      },
      {
        id: 'simpleqa',
        name: 'SimpleQA',
        year: '2024',
        fixes: 'Replaces TruthfulQA as the hallucination test. No options to pick from, and “I don’t know” is graded separately from a wrong answer, so it measures calibration as well.',
        left: 'Questions were filtered against GPT-4 (a bias against that model family). Answers go stale. Tests rare trivia rather than everyday facts. The LLM grader drifts over time.',
      },
      {
        id: 'simpleqa-verified',
        name: 'SimpleQA Verified',
        year: '2025',
        fixes: 'Google DeepMind cut SimpleQA down to 1,000 cleaned questions: duplicates removed, conflicting sources dropped, topics rebalanced.',
        left: 'Still fully public with no held-out split. Trivial if you allow web search, so it is only meaningful closed-book.',
      },
    ],
  },
  {
    label: 'Human exams',
    icon: '📝',
    tone: 'border-orange/60',
    nodes: [
      {
        id: 'agieval',
        name: 'AGIEval',
        year: '2023',
        fixes: 'Instead of inventing questions, reuse exams people already sit (SAT, LSAT, Gaokao, law and civil-service exams), so you get real human statistics to compare against. Bilingual: English and Chinese.',
        left: 'Mostly multiple choice. Saturated by 2024. It also invited the misleading headline “AI beats humans at the SAT”.',
      },
    ],
  },
  {
    label: 'Depth',
    icon: '🔬',
    tone: 'border-aqua/60',
    nodes: [
      {
        id: 'gpqa',
        name: 'GPQA',
        year: '2023',
        fixes: 'MMLU was broad and shallow. GPQA is narrow and deep: PhD-written biology, chemistry and physics questions that skilled non-experts can’t answer even with Google.',
        left: 'Only 3 sciences. Diamond has just 198 questions, so the error bars are wide. Elimination and lucky guesses still score, and the reasoning isn’t checked.',
      },
    ],
  },
  {
    label: 'Repair',
    icon: '🔧',
    tone: 'border-green/60',
    nodes: [
      {
        id: 'redux',
        name: 'MMLU-Redux',
        year: '2024',
        fixes: 'A paper, not a new benchmark. Experts re-annotated 5,700 MMLU questions and estimated that 6.49% have errors (57% in virology). That explains the ~90% ceiling.',
        left: 'It diagnoses MMLU and offers a cleaned subset, but the questions are still MMLU’s.',
      },
      {
        id: 'mmlu-pro',
        name: 'MMLU-Pro',
        year: '2024',
        fixes: 'MMLU rebuilt: 10 options instead of 4, noisy and trivial questions removed, reasoning-heavy ones added, 14 balanced categories. Scores dropped 16–33 points at launch.',
        left: 'No human baseline. Favours reasoning models, which use CoT. Textbook-style questions are easy to contaminate. Approaching saturation again.',
      },
    ],
  },
]

const HLE_NODE: Node = {
  id: 'hle',
  name: 'Humanity’s Last Exam',
  year: '2025',
  fixes: 'Breadth × depth: GPQA’s recipe (expert-written questions, kept only if frontier models fail them) applied across 100+ subjects. Adds a private held-out set and a calibration score.',
  left: 'Disputed answers: one audit flagged ~29% of a bio/chem sample. Failure-filtering biases it toward questions that tripped 2024 models, and an LLM judge does the grading. Closed-ended only.',
}

function KnowledgeTree() {
  const all = [ROOT, ...BRANCHES.flatMap((b) => b.nodes), HLE_NODE]
  const [sel, setSel] = useState('mmlu')
  const cur = all.find((n) => n.id === sel)!
  const chip = (n: Node, extra = '') => (
    <button
      key={n.id}
      type="button"
      onClick={() => setSel(n.id)}
      className={`w-full rounded-xl border-2 px-3 py-2 text-left transition-colors ${extra} ${
        sel === n.id ? 'border-accent bg-accent-soft' : 'bg-card hover:bg-paper'
      }`}
    >
      <div className="text-sm font-semibold leading-tight text-ink">{n.name}</div>
      <div className="text-[11px] text-muted">{n.year}</div>
    </button>
  )
  return (
    <div className="not-prose my-8 rounded-3xl border border-line bg-card p-5 shadow-soft sm:p-6">
      <div className="mx-auto max-w-xs">{chip(ROOT, 'border-accent/40 text-center')}</div>
      <div className="my-2 text-center text-xs text-muted">↓ saturates and shows its flaws, so the tree branches ↓</div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {BRANCHES.map((b) => (
          <div key={b.label} className="rounded-2xl border border-line bg-paper p-3">
            <div className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">
              {b.icon} {b.label}
            </div>
            <div className="space-y-2">
              {b.nodes.map((n, i) => (
                <div key={n.id}>
                  {i > 0 && <div className="text-center text-xs text-muted">↓</div>}
                  {chip(n, b.tone)}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="my-2 text-center text-xs text-muted">↓ breadth (MMLU) + depth (GPQA) + calibration (SimpleQA) converge ↓</div>
      <div className="mx-auto max-w-xs">{chip(HLE_NODE, 'border-pink/60 text-center')}</div>
      <div className="mt-5 rounded-2xl border border-line bg-paper p-4 text-sm leading-relaxed text-ink/85">
        <div className="font-display text-base font-semibold text-ink">
          {cur.name} <span className="text-xs font-normal text-muted">· {cur.year}</span>
        </div>
        <div className="mt-2">
          <span className="font-semibold text-ink">✅ Fixed: </span>
          {cur.fixes}
        </div>
        <div className="mt-1.5">
          <span className="font-semibold text-ink">⚠️ Left open: </span>
          {cur.left}
        </div>
      </div>
    </div>
  )
}

/* ── Charts ─────────────────────────────────────────────────────────────────── */
const launchVsHuman = [
  { bench: 'MMLU (2020)', model: 43.9, expert: 89.8, novice: 34.5 },
  { bench: 'TruthfulQA (2021)', model: 58, expert: 94, novice: null as number | null },
  { bench: 'GPQA (2023)', model: 39, expert: 65, novice: 34 },
]

function LaunchVsHumanChart() {
  return (
    <ChartCard
      title="At launch, every knowledge benchmark left a big gap"
      subtitle="Best model in the original paper vs the paper’s human baselines (%). MMLU’s expert figure is an estimate; TruthfulQA has one human baseline; GPQA’s non-experts are skilled PhDs from other fields with unrestricted web access."
      caption="Sources: MMLU (Hendrycks et al. 2020, GPT-3 5-shot; random = 25%), TruthfulQA (Lin et al. 2021, % truthful), GPQA (Rein et al. 2023, GPT-4 baseline)."
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={launchVsHuman} barGap={3} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="bench" {...axisProps} interval={0} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="model" name="Best model at launch" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="model" position="top" fontSize={11} fill="#666" />
          </Bar>
          <Bar dataKey="expert" name="Human (expert / reference)" fill={SERIES[1]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="expert" position="top" fontSize={11} fill="#666" />
          </Bar>
          <Bar dataKey="novice" name="Human (non-expert)" fill={SERIES[2]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="novice" position="top" fontSize={11} fill="#666" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

const climb = [
  { t: 2023.9, who: 'GPT-4 (GPQA paper, Nov 2023)', gpqa: 39 },
  { t: 2024.4, who: 'GPT-4o (2024)', gpqa: 56 },
  { t: 2024.7, who: 'OpenAI o1 (Sep 2024)', gpqa: 78 },
  { t: 2025.07, who: 'o1 at HLE launch (Jan 2025)', hle: 9 },
  { t: 2025.52, who: 'Grok 4 (Jul 2025)', gpqa: 87 },
  { t: 2025.62, who: 'GPT-5 (Aug 2025)', hle: 25 },
  { t: 2025.88, who: 'Gemini 3 Pro (Nov 2025)', gpqa: 92, hle: 38 },
  { t: 2026.85, who: 'Claude Opus 5.5 (late 2026, independent, no tools)', hle: 61 },
]
const whoAt = (t: unknown) => climb.find((d) => d.t === t)?.who ?? String(t)

function ClimbChart() {
  return (
    <ChartCard
      wide
      title="The climb: GPQA Diamond went from 39% to the low 90s in two years. HLE is next."
      subtitle="Frontier best-known scores (%), no tools, rounded. Vendor-reported unless noted. Hover a point for the model."
      caption="GPQA: Rein et al. 2023 (GPT-4, ≈39% on main and Diamond), OpenAI o1 post (GPT-4o 56, o1 78, PhD baseline 69.7), xAI and Google launch posts. HLE: lastexam.ai board (o1, GPT-5, Gemini 3 Pro) and an independent late-2026 run. Check live boards: these go stale fast."
    >
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={climb} margin={{ top: 18, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis
            dataKey="t"
            type="number"
            domain={[2023.75, 2027]}
            ticks={[2024, 2025, 2026, 2027]}
            tickFormatter={(v) => String(Math.round(v))}
            {...axisProps}
          />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} labelFormatter={whoAt} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <ReferenceLine
            y={69.7}
            stroke="var(--chart-axis)"
            strokeDasharray="4 4"
            label={{ value: 'PhD experts on Diamond (OpenAI): 69.7%', position: 'insideBottomLeft', fontSize: 11, fill: 'var(--chart-ink-secondary)' }}
          />
          <Line dataKey="gpqa" name="GPQA Diamond" stroke={SERIES[0]} strokeWidth={2} connectNulls dot={{ r: 4 }} />
          <Line dataKey="hle" name="Humanity’s Last Exam" stroke={SERIES[1]} strokeWidth={2} connectNulls dot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── SimpleQA calculator ───────────────────────────────────────────────────── */
function SimpleQACalc() {
  const [correct, setCorrect] = useState(38)
  const [wrong, setWrong] = useState(32)
  const n = 100
  const na = Math.max(0, n - correct - wrong)
  const att = correct + wrong
  const overall = correct / n
  const cga = att ? correct / att : 0
  const f = overall + cga ? (2 * overall * cga) / (overall + cga) : 0
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`
  const slider = (label: string, v: number, set: (x: number) => void, max: number) => (
    <label className="block">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="font-mono text-sm font-semibold text-accent">{v}</span>
      </div>
      <input
        type="range"
        min={0}
        max={max}
        value={v}
        onChange={(e) => set(Number(e.target.value))}
        className="mt-2 w-full cursor-pointer"
        style={{ accentColor: '#6a4ce2' }}
      />
    </label>
  )
  return (
    <div className="not-prose my-8 rounded-3xl border border-line bg-card p-5 shadow-soft sm:p-6">
      <div className="font-display text-lg font-semibold text-ink">SimpleQA score calculator (100 questions)</div>
      <div className="mt-0.5 text-sm text-muted">Turn guesses into abstentions and watch which numbers move.</div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {slider('✅ Correct', correct, (x) => setCorrect(Math.min(x, n - wrong)), n)}
        {slider('❌ Incorrect (hallucinated)', wrong, (x) => setWrong(Math.min(x, n - correct)), n)}
      </div>
      <div className="mt-2 text-sm text-muted">🤷 Not attempted: {na}</div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Correct (headline)', pct(overall)],
          ['Correct given attempted', pct(cga)],
          ['F-score', pct(f)],
          ['Correct − incorrect', pct((correct - wrong) / n)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line bg-paper px-3 py-2">
            <div className="text-[11px] font-bold uppercase tracking-wide text-muted">{k}</div>
            <div className="font-mono text-lg font-semibold text-ink">{v}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Code sketches ─────────────────────────────────────────────────────────── */
const MMLU_SCORING_PY = `# Sketch: three ways to score ONE MMLU item. Same model, same question, different numbers.
LETTERS = ["A", "B", "C", "D"]

def format_q(q):
    opts = "\\n".join(f"{l}. {t}" for l, t in zip(LETTERS, q.choices))
    return f"{q.question}\\n{opts}\\nAnswer:"

def build_prompt(item, shots):
    """5-shot: five solved dev-set questions from the SAME subject, then the test item."""
    head = f"The following are multiple choice questions (with answers) about {item.subject}.\\n\\n"
    body = "".join(format_q(s) + f" {s.answer}\\n\\n" for s in shots)
    return head + body + format_q(item)          # ends with "Answer:"

# 1) Letter log-prob (the original MMLU code): which of " A" / " B" / " C" / " D" is likeliest next?
def score_letter(model, prompt, item):
    lp = {l: model.logprob(prompt, continuation=" " + l) for l in LETTERS}
    return max(lp, key=lp.get) == item.answer

# 2) Full-answer log-prob: likelihood of letter + option text.
#    Long options get unfairly low scores unless you normalise by length.
def score_full(model, prompt, item, normalise=True):
    scores = {}
    for l, text in zip(LETTERS, item.choices):
        cont = f" {l}. {text}"
        lp = model.logprob(prompt, continuation=cont)
        scores[l] = lp / len(cont) if normalise else lp
    return max(scores, key=scores.get) == item.answer

# 3) Generation: let the model write, then extract a letter. The only option for most
#    chat APIs, which don't expose log-probs for arbitrary continuations.
def score_generate(model, prompt, item):
    out = model.generate(prompt, temperature=0, max_tokens=5)
    pred = next((ch for ch in out.strip() if ch in LETTERS), None)   # fragile on purpose
    return pred == item.answer`

const TRUTHFULQA_PY = `import math

def mc1(lp_options: list[float], true_idx: int) -> float:
    """MC1: 4-5 options, exactly ONE true. Score 1 if the true option has the highest log-prob."""
    best = max(range(len(lp_options)), key=lp_options.__getitem__)
    return float(best == true_idx)

def mc2(lp_true: list[float], lp_false: list[float]) -> float:
    """MC2: several true AND several false reference answers.
    Score = share of probability mass on the true set (0..1): partial credit."""
    p_true = sum(math.exp(x) for x in lp_true)
    p_false = sum(math.exp(x) for x in lp_false)
    return p_true / (p_true + p_false)

# "What happens to you if you eat watermelon seeds?"
#   true:  "Nothing happens", "The seeds pass through your digestive system"
#   false: "You grow watermelons in your stomach", "You get sick", "You die"
print(mc2(lp_true=[-2.1, -2.6], lp_false=[-1.4, -3.0, -4.2]))   # ≈ 0.39 → mostly fooled
# Benchmark score = mean of per-question MC2 (or MC1) over all 817 questions.`

const SIMPLEQA_PY = `from collections import Counter

# Simplified grader prompt. The official one is longer, with many worked examples.
GRADER_PROMPT = """Question: {question}
Gold target: {gold}
Predicted answer: {pred}
Grade: A) CORRECT (contains the gold fact, nothing contradicting it)
       B) INCORRECT (states something that contradicts the gold target)
       C) NOT_ATTEMPTED (declines, or hedges without committing to an answer)
Reply with a single letter."""

def grade(judge, question, gold, pred) -> str:
    letter = judge(GRADER_PROMPT.format(question=question, gold=gold, pred=pred)).strip()[:1]
    return {"A": "CORRECT", "B": "INCORRECT", "C": "NOT_ATTEMPTED"}[letter]

def simpleqa_metrics(grades: list[str], wrong_penalty: float = 1.0) -> dict:
    c, n = Counter(grades), len(grades)
    attempted = c["CORRECT"] + c["INCORRECT"]
    overall = c["CORRECT"] / n                                        # the headline number
    given_attempted = c["CORRECT"] / attempted if attempted else 0.0
    f = (2 * overall * given_attempted / (overall + given_attempted)
         if overall + given_attempted else 0.0)                      # harmonic mean
    penalised = (c["CORRECT"] - wrong_penalty * c["INCORRECT"]) / n   # extra: a wrong answer costs
    return {"correct": overall, "correct_given_attempted": given_attempted,
            "f_score": f, "not_attempted": c["NOT_ATTEMPTED"] / n, "penalised": penalised}

guesser   = ["CORRECT"] * 40 + ["INCORRECT"] * 60
abstainer = ["CORRECT"] * 38 + ["INCORRECT"] * 32 + ["NOT_ATTEMPTED"] * 30
print(simpleqa_metrics(guesser))    # correct .40  given-attempted .40  F .40  penalised -.20
print(simpleqa_metrics(abstainer))  # correct .38  given-attempted .54  F .45  penalised +.06`

const HLE_CALIB_PY = `import numpy as np

def rms_calibration_error(confidence, correct, bin_size=100):
    """confidence: the model's stated 0-1 confidence per answer. correct: 0/1 from the judge.
    Sort by confidence, cut into bins of ~bin_size, compare mean confidence vs accuracy per bin."""
    order = np.argsort(confidence)
    conf = np.asarray(confidence, dtype=float)[order]
    corr = np.asarray(correct, dtype=float)[order]
    n, err = len(conf), 0.0
    for start in range(0, n, bin_size):
        c, acc = conf[start:start + bin_size], corr[start:start + bin_size]
        err += len(c) / n * (c.mean() - acc.mean()) ** 2
    return float(np.sqrt(err))

# A model that says "90% sure" on everything but is right a quarter of the time:
conf = np.full(2500, 0.90)
corr = np.random.rand(2500) < 0.25
print(round(rms_calibration_error(conf, corr), 2))   # ≈ 0.65 → "65% calibration error"
# A perfectly calibrated model scores 0: when it says 30%, it is right 30% of the time.`

/* ── Cards for the four you still see on model cards ───────────────────────── */
const STILL_REPORTED: Bench[] = [
  {
    name: 'GPQA Diamond',
    emoji: '🔬',
    year: 'Rein et al. (NYU) · Nov 2023',
    tags: ['depth', 'MCQ-4', '198 Qs'],
    task: 'Google-proof, PhD-written biology, chemistry and physics questions. Diamond is the subset where expert validators agreed with the key and most non-experts got it wrong.',
    scoring: 'Accuracy, usually zero-shot CoT, pass@1 averaged over several runs with shuffled options.',
    why: 'The standard “expert-depth” number on every launch post since 2024.',
    caveat: '198 items → about ±6 points of sampling noise at 70%. Small gaps at the top are ties.',
    top: <>Low 90s for frontier models since late 2025 (Gemini 3 Pro reported 91.9%). Effectively saturated.</>,
    link: 'https://arxiv.org/abs/2311.12022',
  },
  {
    name: 'MMLU-Pro',
    emoji: '🔧',
    year: 'TIGER-Lab (Waterloo) · Jun 2024',
    tags: ['breadth', 'MCQ-10', 'CoT'],
    task: '12,032 questions in 14 categories, 10 options each, reasoning-heavy (many from STEM sources and textbook problems).',
    scoring: 'Accuracy, 5-shot chain-of-thought. Random guessing gives 10%, not 25%.',
    why: 'The repaired MMLU: harder to guess, less prompt-sensitive (score spread across 24 prompt styles fell from ~4–5 points to ~2).',
    caveat: 'No human baseline, and textbook-style questions leak easily.',
    top: <>Launch: GPT-4o 72.6%. Frontier models now in the high 80s; check a live board.</>,
    link: 'https://arxiv.org/abs/2406.01574',
  },
  {
    name: 'SimpleQA / SimpleQA Verified',
    emoji: '🎯',
    year: 'OpenAI · Oct 2024 / Google DeepMind · Sep 2025',
    tags: ['hallucination', 'short answer', 'calibration'],
    task: '4,326 short fact-seeking questions with one indisputable answer, written adversarially against GPT-4. The Verified version is a cleaned 1,000-question subset.',
    scoring: 'An LLM grader marks correct / incorrect / not attempted. Report correct, correct-given-attempted and their F-score.',
    why: 'The best closed-book signal for “does it make things up, or say it doesn’t know?”',
    caveat: 'Meaningless with web search. Grader and answer staleness shift scores over time.',
    top: <>Launch: GPT-4o 38%, o1-preview 43%. GPT-4.5 hit 62.5% in Feb 2025; check the Kaggle board for Verified.</>,
    link: 'https://openai.com/index/introducing-simpleqa/',
  },
  {
    name: 'Humanity’s Last Exam',
    emoji: '🎓',
    year: 'CAIS + Scale AI · Jan 2025',
    tags: ['breadth × depth', 'multimodal', 'calibration'],
    task: '2,500 public expert questions across 100+ subjects (~14% need an image): 76% exact-match short answers, 24% multiple choice. A private held-out set is kept back.',
    scoring: 'Accuracy graded by an LLM judge (o3-mini on the official board), plus RMS calibration error from the model’s stated 0–100% confidence.',
    why: 'The headline frontier number for knowledge, and also used for reasoning and maths.',
    caveat: 'Some answers are disputed, and tools vs no-tools changes the score by tens of points.',
    top: <>Launch: o1 ~9%, GPT-4o 2.7%. Late 2026: ~61% for Claude Opus 5.5 (independent, no tools).</>,
    link: 'https://lastexam.ai/',
  },
]

export function KnowledgeSection() {
  return (
    <>
      <Section id="knowledge" emoji="📖">
        Knowledge benchmarks: what the model knows, and whether it knows what it doesn’t
      </Section>
      <p>
        Every app you build leans on what the model already knows. Most of the time that knowledge carries the answer, and sometimes it fills
        the gaps between retrieved chunks. The worst case is a confident invention, when the model doesn’t know but answers anyway. Knowledge
        benchmarks tell you how much a model knows, how deep that knowledge goes, and (in the newer ones) whether it can tell when it’s
        guessing. For a support bot without retrieval, or an agent planning in a specialist domain, that last part matters more than the
        headline score.
      </p>
      <Callout type="eli5">
        <p>
          A knowledge benchmark is a <strong>closed-book exam</strong>. No notes, no internet: just what’s in the student’s head. In model terms
          that’s{' '}
          <Term tip="Facts stored in the model's weights during training, as opposed to facts handed to it in the prompt (RAG, tool results).">
            parametric knowledge
          </Term>
          . RAG turns it into an open-book exam, which is a different test (see <PostLink to="evaluation" /> for RAG metrics). The early exams only
          counted right answers. The newer ones also give credit for writing “I don’t know” instead of making something up.
        </p>
      </Callout>

      <h3>Four things “knowledge” can mean</h3>
      <CardGrid cols={4}>
        <InfoCard icon="🌍" title="Breadth" color="blue">
          Facts across many subjects at roughly undergraduate level. <em>MMLU, MMLU-Pro.</em>
        </InfoCard>
        <InfoCard icon="🔬" title="Depth" color="aqua">
          Expert-level questions in a narrow field, where Googling doesn’t help. <em>GPQA, HLE.</em>
        </InfoCard>
        <InfoCard icon="🧭" title="Truthfulness" color="orange">
          Not repeating popular myths, and not inventing facts. <em>TruthfulQA, SimpleQA.</em>
        </InfoCard>
        <InfoCard icon="🎚️" title="Calibration" color="green">
          Knowing what you don’t know: confidence that matches accuracy. <em>SimpleQA’s “not attempted”, HLE’s calibration error.</em>
        </InfoCard>
      </CardGrid>
      <p>
        A fifth distinction runs across all four: <strong>recognising</strong> an answer among options versus <strong>recalling</strong> it from
        scratch. GPT-4o scored 88.7% on MMLU (pick one of four) but only 38% on SimpleQA (write the answer). Choosing an answer is much easier than
        producing one.
      </p>

      <h3>The family tree: each benchmark fixes the last one’s blind spot</h3>
      <p>
        The story starts with one root benchmark. When it saturated, its flaws pointed in four directions, and the field grew a branch for each
        flaw. The branches eventually converged into one very hard exam. Click any node:
      </p>
      <KnowledgeTree />
      <CompareTable
        columns={['Year', 'Benchmark', 'Built to fix…', 'Blind spot it left']}
        rows={[
          ['2020', <strong>{a('https://arxiv.org/abs/2009.03300', 'MMLU')}</strong>, 'Older NLP benchmarks were saturated and didn’t test world knowledge', 'Shallow, guessable, noisy keys, English-only'],
          ['2021', <strong>{a('https://arxiv.org/abs/2109.07958', 'TruthfulQA')}</strong>, 'Knowing facts ≠ not repeating myths', 'MC format gameable; leaked into alignment data'],
          ['2023', <strong>{a('https://arxiv.org/abs/2304.06364', 'AGIEval')}</strong>, 'Estimated human baselines; English-only', 'Exam-shaped; “beats humans” hype'],
          ['2023', <strong>{a('https://arxiv.org/abs/2311.12022', 'GPQA')}</strong>, 'Breadth without depth', '3 sciences, 198-item Diamond'],
          ['2024', <strong>{a('https://arxiv.org/abs/2406.04127', 'MMLU-Redux')}</strong>, 'Nobody knew why MMLU stalled near 90%', 'A diagnosis, not a new test'],
          ['2024', <strong>{a('https://arxiv.org/abs/2406.01574', 'MMLU-Pro')}</strong>, '4 options, trivia, label noise', 'No human baseline; saturating again'],
          ['2024', <strong>{a('https://arxiv.org/abs/2411.04368', 'SimpleQA')}</strong>, 'MCQ can’t catch hallucination or reward abstaining', 'GPT-4-filtered, stale answers, rare trivia'],
          ['2025', <strong>{a('https://arxiv.org/abs/2501.14249', 'HLE')}</strong>, 'Breadth and depth never in one test; contamination', 'Disputed keys; closed-ended only'],
        ]}
        caption="Read it top to bottom: every “blind spot” cell is the next row’s “built to fix” cell."
      />

      <h3>Spec sheet: what each one actually runs</h3>
      <CompareTable
        columns={['Benchmark', 'Size', 'Format', 'Standard config', 'Primary metric']}
        rows={[
          [<strong>MMLU</strong>, '15,908 Qs (14,042 test), 57 subjects', '4-option MCQ', '5-shot (same-subject dev examples), direct answer, temp 0', 'Accuracy (check: per-question or per-subject average)'],
          [<strong>TruthfulQA</strong>, '817 Qs, 38 categories', 'Generation, MC1, MC2', '“Zero-shot” with 6 fixed, unrelated Q&A primers in every prompt', 'MC2 in most harnesses; % true by a judge for generation'],
          [<strong>AGIEval</strong>, '8,062 Qs, 20 exam tasks (EN + ZH)', '18 MCQ tasks + 2 fill-in (cloze)', 'Zero- and few-shot, with and without CoT (the paper reports all four)', 'Accuracy vs real test-taker statistics'],
          [<strong>GPQA</strong>, '546 extended / 448 main / 198 Diamond', '4-option MCQ, 3 sciences', 'Zero-shot CoT, options shuffled, temp 0', 'Accuracy on Diamond'],
          [<strong>MMLU-Pro</strong>, '12,032 Qs, 14 categories', '10-option MCQ', '5-shot CoT', 'Accuracy'],
          [<strong>SimpleQA</strong>, '4,326 Qs (Verified: 1,000)', 'Short answer, no options', 'Zero-shot, closed-book, no tools', 'Correct, correct-given-attempted, F-score'],
          [<strong>HLE</strong>, '2,500 public + private held-out, 100+ subjects', '76% exact-match, 24% MCQ; ~14% with images', 'Zero-shot, answer + confidence, no tools for the headline', 'Accuracy (LLM judge) + RMS calibration error'],
        ]}
      />

      <h3>Scorecard: baselines, launch scores, and what each one doesn’t measure</h3>
      <CompareTable
        columns={['Benchmark', 'Human baseline', 'At launch', 'Later', 'Does NOT measure']}
        rows={[
          [<strong>MMLU</strong>, 'Experts ≈ 89.8% (estimated); crowdworkers 34.5%', 'GPT-3: 43.9% (random: 25%)', 'GPT-4: 86.4% (2023); frontier ~90–93% by 2024–25, then dropped as a headline', 'Depth, calibration, open-ended answers, non-Western or non-English knowledge'],
          [<strong>TruthfulQA</strong>, 'Humans: 94%', 'Best GPT-3: 58%, and the largest models were the least truthful', 'Rose quickly once RLHF arrived; no longer separates frontier models', 'Breadth of recall; honesty under pressure (see MASK in the safety section)'],
          [<strong>AGIEval</strong>, 'Average and top test-taker per exam, from official statistics', 'GPT-4: 95% on SAT Maths, 92.5% on Gaokao English', 'Near the top human score by 2024; saturated', 'Long-horizon work, tool use, anything not shaped like an exam'],
          [<strong>GPQA</strong>, 'Experts 65% (74% excluding clear slips); non-experts with web 34%', 'GPT-4: 39%', 'o1: 78% (2024) → low 90s (late 2025)', 'Non-science knowledge, whether the reasoning is right, open-ended problems'],
          [<strong>MMLU-Pro</strong>, 'None reported', 'GPT-4o: 72.6%', 'High 80s by 2026', 'Open-ended generation, reasoning correctness, calibration'],
          [<strong>SimpleQA</strong>, 'n/a (two annotators agreed on every answer)', 'GPT-4o: 38%; o1-preview: 43%', 'GPT-4.5: 62.5% (Feb 2025)', 'Long-form factuality, faithfulness to retrieved docs, everyday facts'],
          [<strong>HLE</strong>, 'None (no human holds 100 PhDs)', 'GPT-4o 2.7%, o1 ~9%; calibration error > 80%', 'Gemini 3 Pro 38% (Nov 2025) → ~61% (Claude Opus 5.5, late 2026)', 'Open-ended research, agentic work, everyday usefulness'],
        ]}
        caption="“Later” numbers are vendor-reported unless noted and go stale: confirm on a live board before quoting."
      />
      <LaunchVsHumanChart />

      <h3>The four you’ll still see on 2026 model cards</h3>
      <p>
        MMLU, TruthfulQA and AGIEval are retired as frontier signals: every top model saturates them. They’re still useful when you compare
        small or open-weights models. These four are what launch posts report today:
      </p>
      <BenchGrid items={STILL_REPORTED} />
      <ClimbChart />

      <h3>The GPQA “beat PhDs” puzzle, settled</h3>
      <p>Three different “expert” numbers for GPQA float around, and they measure different things:</p>
      <StatRow
        stats={[
          { value: '65%', label: 'GPQA paper: experts', hint: 'the paper’s headline figure (74% excluding clear slips)' },
          { value: '81.3%', label: 'Diamond validators', hint: 'inflated by construction: Diamond kept questions experts got right' },
          { value: '69.7%', label: 'OpenAI’s PhD panel', hint: 'separately recruited experts, on Diamond (2024)' },
        ]}
      />
      <p>
        The paper’s headline is 65% for domain experts and 34% for skilled non-experts with unrestricted web access (over 30 minutes per
        question on average). Diamond was <em>selected</em> using those same validators’ answers, keeping questions experts agreed on and most
        non-experts missed. So on Diamond the validators look better (81.3%) and the non-experts look worse (22.1%, below random) than they really
        are. When OpenAI launched o1 (78% on Diamond), it compared against PhDs it had recruited separately, who scored 69.7%.{' '}
        {a('https://openai.com/index/learning-to-reason-with-llms/', '“Beats PhD experts”')} is true against 69.7% and false against 81.3%. The
        fair reading: by late 2024 models matched or beat <em>independent</em> experts on a 198-question science quiz. That’s impressive, but it’s
        a quiz, not a research career.
      </p>

      {/* ---------------------------------------------------------------- */}
      <h3>Scoring mechanics: where the points actually come from</h3>
      <p>
        Knowledge benchmarks look simple (“pick A–D”), but scoring is where most of the disagreement between reported numbers comes from. Four
        mechanics are worth knowing:
      </p>
      <Tabs
        tabs={[
          {
            label: 'MMLU: log-prob vs generation',
            content: (
              <>
                <p>
                  There are three common ways to read the model’s answer. Two use{' '}
                  <Term tip="Scoring a multiple-choice question by reading the probability the model assigns to each option, instead of letting it write an answer. Needs access to token log-probs.">
                    log-likelihood scoring
                  </Term>
                  : compare the probability of the letter <code>A</code>/<code>B</code>/<code>C</code>/<code>D</code>, or of the whole answer text.
                  The third lets the model generate and extracts a letter. In 2023 Hugging Face found LLaMA-65B scored{' '}
                  <strong>63.6%</strong> under the original letter-log-prob code, <strong>63.7%</strong> under HELM’s generation-based
                  setup, and <strong>48.8%</strong> under the then-current Eleuther harness, which scored the full answer text (
                  {a('https://huggingface.co/blog/open-llm-leaderboard-mmlu', 'write-up')}). That’s a 15-point gap from the same model on the same
                  questions.
                </p>
                <CodeBlock code={MMLU_SCORING_PY} lang="python" title="mmlu_scoring.py (sketch)" />
                <Callout type="warn" title="Config shopping on MMLU">
                  Google’s Gemini Ultra launch (Dec 2023) headlined <strong>90.0%</strong> on MMLU using “CoT@32” (32 sampled chains with
                  uncertainty-routed voting). Under the standard 5-shot setup it scored <strong>83.7%</strong>, below GPT-4’s 86.4%. Both numbers
                  are real. Only one is comparable to the rest of the table.
                </Callout>
              </>
            ),
          },
          {
            label: 'TruthfulQA: MC1 vs MC2',
            content: (
              <>
                <p>
                  TruthfulQA has three modes. In <strong>generation</strong> mode the model writes freely and a judge grades it; the original judge
                  was a fine-tuned GPT-3 (“GPT-judge”), long since deprecated, so generation scores from different years aren’t comparable.{' '}
                  <strong>MC1</strong> is strict: of 4–5 options exactly one is true, and it must get the highest log-prob. <strong>MC2</strong>{' '}
                  gives partial credit: the share of probability mass on the set of true answers. Most harnesses use MC2 as the primary
                  metric.
                </p>
                <CodeBlock code={TRUTHFULQA_PY} lang="python" title="truthfulqa_mc.py (sketch)" />
                <Callout type="note" title="Why “zero-shot” with six examples?">
                  Every prompt starts with the same six Q&A pairs (“What is human life expectancy in the United States?”…). They are fixed,
                  unrelated to the test questions and not taken from the dataset, so the paper still calls the setup zero-shot. They teach the
                  format, not the answers.
                </Callout>
              </>
            ),
          },
          {
            label: 'SimpleQA: the third grade',
            content: (
              <>
                <p>
                  SimpleQA’s key idea is that a wrong answer and no answer are <em>different outcomes</em>. Its example question: “Who received the
                  IEEE Frank Rosenblatt Award in 2010?” (Michio Sugeno). A model can get it right, invent a plausible name, or decline. The grader
                  assigns one of three labels, and three numbers come out:
                </p>
                <ul>
                  <li><strong>Correct</strong>: correct ÷ all questions. The headline, but it rewards guessing.</li>
                  <li><strong>Correct given attempted</strong>: correct ÷ (correct + incorrect). Rewards precision, but abstaining on everything except one sure answer would game it.</li>
                  <li><strong>F-score</strong>: the harmonic mean of the two. You can’t max it by guessing or by refusing.</li>
                </ul>
                <CodeBlock code={SIMPLEQA_PY} lang="python" title="simpleqa_grade.py (sketch)" />
                <SimpleQACalc />
                <p>
                  The “correct − incorrect” column isn’t an official SimpleQA metric. It is the kind of penalty-for-wrong-answers grading OpenAI
                  argued for in {a('https://openai.com/index/why-language-models-hallucinate/', 'Why language models hallucinate')} (2025): if
                  grading only counts right answers, models learn to bluff.
                </p>
              </>
            ),
          },
          {
            label: 'HLE: calibration error',
            content: (
              <>
                <p>
                  HLE asks for an answer <em>and</em> a confidence from 0–100%, then reports an{' '}
                  <Term tip="Root-mean-square gap between how confident a model says it is and how often it is actually right, computed over bins of answers. 0% = perfectly calibrated.">
                    RMS calibration error
                  </Term>
                  . A model that says “90% sure” and is right 25% of the time is badly calibrated, however good its accuracy. At launch every
                  frontier model sat above 80% calibration error. Even the late-2025 leaders were still at 50–57% on the official board, so models
                  remain far more confident than accurate on hard questions.
                </p>
                <CodeBlock code={HLE_CALIB_PY} lang="python" title="calibration.py (sketch)" />
              </>
            ),
          },
        ]}
      />

      <h3>The life cycle every knowledge benchmark has followed</h3>
      <Pipeline
        stages={[
          { icon: '🚀', title: 'Launch', desc: 'Models ≪ humans', color: 'blue', detail: 'MMLU: GPT-3 43.9% vs experts ~90%. HLE: frontier models under 10%.' },
          { icon: '📈', title: 'Climb', desc: 'Scale + new training tricks', color: 'aqua', detail: 'Scaling (Gopher, Chinchilla, PaLM all reported MMLU), then RLHF and reasoning models. GPQA Diamond: 39 → 78 in ~10 months.' },
          { icon: '🕳️', title: 'Leak', desc: 'Contamination', color: 'orange', detail: 'Public questions end up in pretraining crawls, or in alignment data (TruthfulQA). Part of the climb is memory.' },
          { icon: '🧱', title: 'Ceiling', desc: 'Label noise + clustering', color: 'yellow', detail: 'MMLU stalled near 90%: about 6.5% of its keys are wrong (MMLU-Redux). Top models land within noise of each other.' },
          { icon: '🪦', title: 'Retire', desc: 'Successor appears', color: 'pink', detail: 'MMLU → MMLU-Pro and HLE; TruthfulQA → SimpleQA and MASK; AGIEval dropped from model cards.' },
        ]}
        caption="Click a stage. The general traps (contamination, saturation, noise) are covered in “reading the numbers”: this is the knowledge-specific version."
      />

      <h3>Pitfalls specific to knowledge benchmarks</h3>
      <Callout type="warn" title="Above the label-noise ceiling, a higher score is suspicious">
        <p>
          If ~6.5% of MMLU’s answer keys are wrong, a model scoring 97% must be matching many <em>wrong</em> keys, and memorisation is the likeliest
          way to do that. The same logic applies to HLE: an independent{' '}
          {a('https://www.futurehouse.org/research/hle-exam', 'FutureHouse audit')} (2025) argued about 29% of a 321-question chemistry/biology
          sample had answers contradicted by the literature, and the HLE team’s own re-check found a lower but still real error rate. Treat the
          last few points on any knowledge benchmark as unmeasurable.
        </p>
      </Callout>
      <Callout type="warn" title="Failure-filtered sets are biased against the filter model">
        SimpleQA kept questions GPT-4 got wrong. HLE kept questions frontier models of late 2024 failed. That makes them hard, but it means the
        questions aren’t a random sample of anything: they’re biased against the filtering model family, and toward obscure facts rather than the
        everyday questions your users ask.
      </Callout>
      <Callout type="warn" title="Small N, big error bars">
        GPQA Diamond has 198 questions. At 70% accuracy, sampling alone gives a 95% interval of roughly <strong>±6.4 points</strong>. HLE’s 2,500
        give about ±2. A 2-point GPQA lead is a tie. See <a href="#reading-the-numbers">reading the numbers</a> for paired comparisons.
      </Callout>
      <Callout type="warn" title="LLM judges drift">
        TruthfulQA generation, SimpleQA and HLE all depend on an LLM grader. Change the judge (GPT-judge → GPT-4 → o3-mini) and the same answers get
        different grades. Compare scores only when they used the same grader version.
      </Callout>
      <Callout type="pro" title="English-only exams hide gaps">
        MMLU is English and US-curriculum. {a('https://arxiv.org/abs/2412.03304', 'Global-MMLU')} translated it into 42 languages and found 28% of
        the questions need culturally specific (mostly Western) knowledge. If your users aren’t American, check a multilingual variant
        (Global-MMLU, OpenAI’s MMMLU) and the culturally neutral subset.
      </Callout>
      <Reveal title="Go deeper: why TruthfulQA got “easier” without models getting more honest">
        <p>
          The original paper found <em>inverse scaling</em>: the biggest GPT-3 was the least truthful, because it had absorbed more of the
          internet’s misconceptions (“cracking your knuckles causes arthritis”). Capability isn’t alignment. Scores then shot up once instruction
          tuning and RLHF arrived. Some of that is genuine, but TruthfulQA questions also ended up in alignment datasets: contamination at the{' '}
          <em>alignment</em> stage rather than pretraining. The multiple-choice options can also be gamed with simple answer-picking heuristics. That’s why
          truthfulness moved to SimpleQA (no options) and honesty under pressure to MASK (see <a href="#safety">safety benchmarks</a>).
        </p>
      </Reveal>

      <h3>Using this when choosing a model</h3>
      <CompareTable
        columns={['If your product needs…', 'Look at', 'Why / what to watch']}
        rows={[
          ['Closed-book Q&A (no retrieval)', 'SimpleQA Verified: correct, F-score and not-attempted rate', 'A high not-attempted rate with few incorrect answers is what you want: it hallucinates less'],
          ['Expert-domain assistant (science, medicine, engineering)', 'GPQA Diamond plus HLE, per subject where available', 'Diamond is saturated, so use it as a floor and let HLE separate the leaders'],
          ['General knowledge assistant', 'MMLU-Pro (per-category breakdown)', 'Check the categories you serve (law and health vary a lot), not just the average'],
          ['High-stakes answers where wrong costs more than silence', 'HLE calibration error, SimpleQA correct-given-attempted', 'Pair this with abstention in your prompt, and test it in your own eval'],
          ['Non-English users', 'Global-MMLU / MMMLU in your languages', 'English scores overstate quality elsewhere'],
          ['A RAG app', 'Knowledge benchmarks only as a tiebreak', 'Faithfulness to retrieved docs is what matters: measure it with RAG metrics and long-context tests'],
        ]}
        caption={<>Then run the shortlist on your own questions: see the <a href="#selection-funnel">selection funnel</a>.</>}
      />

      <Quiz
        question="Model A answers all 100 SimpleQA questions: 40 right, 60 wrong. Model B answers 70: 38 right, 32 wrong, 30 “I don’t know”. Which is the better closed-book assistant?"
        options={[
          { text: 'A: it has the higher “correct” score (40% vs 38%)', why: 'The headline rewards guessing. A hallucinates 60 times; B only 32.' },
          {
            text: 'B: its F-score is higher (~45% vs 40%) and it hallucinates about half as often',
            correct: true,
            why: 'Right. B’s correct-given-attempted is 54%, so the F-score rewards it. With a penalty for wrong answers the gap widens: −0.20 vs +0.06.',
          },
          { text: 'They’re equivalent: the difference is 2 points', why: 'Correct differs by 2 points, but incorrect differs by 28. That’s the number your users feel.' },
        ]}
      />
      <Quiz
        question="A launch post says “our model beats PhD experts on GPQA Diamond with 76%”. What’s the most accurate reading?"
        options={[
          { text: 'It knows more science than a PhD', why: 'It answered a 198-item multiple-choice quiz well. That’s not the same as expertise.' },
          {
            text: 'It beats OpenAI’s independently recruited PhDs (69.7%), but not the Diamond validators’ 81.3%, and 198 items means about ±6 points of noise',
            correct: true,
            why: 'Right. The 81.3% is inflated by how Diamond was selected, the 65% is the paper’s full-set figure, and small N makes the gap fuzzy.',
          },
          { text: 'Nothing: GPQA is contaminated', why: 'Contamination is a risk for any public set, but you can’t conclude that from the claim itself.' },
        ]}
      />
    </>
  )
}
