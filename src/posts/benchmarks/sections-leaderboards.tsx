/* Leaderboards domain section for the benchmarks chapter:
   why leaderboards exist, the four families (+ HELM's lens), how to read six real boards,
   the seven traps, the small print, and the shortlist rule that hands off to #selection-funnel. */
import { useState, type ReactNode } from 'react'
import { CartesianGrid, ErrorBar, Legend, ReferenceArea, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge,
  Callout,
  CardGrid,
  ChartCard,
  CodeBlock,
  CompareTable,
  Figure,
  InfoCard,
  Pipeline,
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

const a = (href: string, text: string) => (
  <a href={href} target="_blank" rel="noreferrer">
    {text}
  </a>
)

/* ── The contract behind one leaderboard cell ──────────────────────────────── */
const SCORE_RECORD = `{
  "task":     "agentic-coding",             // which capability / benchmark
  "version":  "2026-06 release",            // which questions (they get refreshed)
  "prompt":   "official harness, 0-shot",   // run configuration
  "metric":   "pass@1, mean of 3 runs",     // what the number counts
  "score":    66.1,                         // the only part most people read
  "model":    "vendor-model-2026-09-14",    // exact snapshot, not the marketing name
  "date":     "2026-09-20"                  // when it was produced
}`

/* ── Bradley–Terry with style control (sketch) ─────────────────────────────── */
const BT_PY = `# Sketch: how a pairwise-preference board turns votes into a ranking.
# Bradley–Terry: P(A beats B) = 1 / (1 + exp(-(θ_A - θ_B)))   → a logistic regression.
import numpy as np
from sklearn.linear_model import LogisticRegression

models = ["model-a", "model-b", "model-c", "model-d"]
# one row per battle: (left, right, left_won, left_tokens, right_tokens)
# a tie is usually entered twice, once as a win for each side
battles = load_votes()

def row(left, right, len_l, len_r):
    x = np.zeros(len(models) + 1)
    x[models.index(left)] = +1.0
    x[models.index(right)] = -1.0
    x[-1] = (len_l - len_r) / (len_l + len_r)   # style feature: normalised length gap
    return x                                    # (real boards add markdown counts too)

X = np.array([row(l, r, ll, lr) for l, r, _, ll, lr in battles])
y = np.array([won for _, _, won, _, _ in battles])

def fit(X, y):
    m = LogisticRegression(fit_intercept=False, C=1e6).fit(X, y)
    return m.coef_[0]

coef = fit(X, y)
theta, style = coef[:-1], coef[-1]      # style > 0 → voters reward longer answers
points = 1000 + 400 / np.log(10) * theta  # put strengths on a familiar Elo-like scale

# Uncertainty: refit on bootstrap resamples of the battles, keep the 2.5 / 97.5 percentiles
boot = [fit(X[i], y[i])[:-1] for i in (np.random.randint(0, len(y), len(y)) for _ in range(200))]
lo, hi = np.percentile(boot, [2.5, 97.5], axis=0)

# Uncertainty-aware rank: 1 + number of models that are clearly better
rank = [1 + sum(lo[j] > hi[i] for j in range(len(models))) for i in range(len(models))]`

/* ── Rank theatre: overlapping intervals (illustrative) ────────────────────── */
const rankData = [
  { model: '#1 Model A', score: 86.0, err: 1.6, cluster: 'top' },
  { model: '#2 Model B', score: 85.1, err: 1.8, cluster: 'top' },
  { model: '#3 Model C', score: 84.3, err: 1.7, cluster: 'top' },
  { model: '#4 Model D', score: 84.2, err: 2.0, cluster: 'top' },
  { model: '#5 Model E', score: 84.1, err: 1.9, cluster: 'top' },
  { model: '#6 Model F', score: 74.0, err: 2.1, cluster: 'out' },
]

function RankGapChart() {
  const top = rankData.filter((d) => d.cluster === 'top')
  const out = rankData.filter((d) => d.cluster === 'out')
  return (
    <ChartCard
      title="Five ranks, one candidate cluster"
      subtitle="Illustrative composite scores with 95% confidence intervals. Ranks #1–#5 overlap, so they are statistically tied. Only #6 is clearly behind."
      caption="Read the whiskers, not the rank numbers. The shaded band is where the top five intervals overlap: “Model C (84.3) beats Model E (84.1)” is not a defensible claim. Model F’s 10-point gap is."
    >
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
          <CartesianGrid {...gridProps} horizontal={false} vertical />
          <XAxis type="number" dataKey="score" domain={[70, 90]} unit=" pt" {...axisProps} />
          <YAxis type="category" dataKey="model" width={96} allowDuplicatedCategory={false} {...axisProps} />
          <ReferenceArea x1={84.1} x2={86.0} fill="var(--chart-cursor-fill)" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v} pt`} />
          <Legend {...legendProps} />
          <Scatter name="Same cluster: test all of them" data={top} fill={SERIES[0]}>
            <ErrorBar dataKey="err" direction="x" width={6} strokeWidth={2} stroke={SERIES[0]} />
          </Scatter>
          <Scatter name="Clearly behind: safe to drop" data={out} fill={SERIES[1]}>
            <ErrorBar dataKey="err" direction="x" width={6} strokeWidth={2} stroke={SERIES[1]} />
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Composite re-weighting sandbox (illustrative) ─────────────────────────── */
const CATS = ['Reasoning', 'Coding', 'Agentic coding', 'Maths', 'Instruction following'] as const
const MODELS: { name: string; s: number[] }[] = [
  { name: 'Model P', s: [92, 70, 57, 90, 80] },
  { name: 'Model Q', s: [80, 78, 66, 75, 78] },
  { name: 'Model R', s: [85, 74, 61, 84, 88] },
]
const PRESETS: { label: string; w: number[] }[] = [
  { label: 'Equal weights', w: [1, 1, 1, 1, 1] },
  { label: 'Coding agent', w: [1, 2, 5, 0, 1] },
  { label: 'Maths tutor', w: [3, 0, 0, 5, 1] },
  { label: 'Form-filling bot', w: [1, 0, 0, 0, 5] },
]

function WeightSandbox() {
  const [w, setW] = useState<number[]>([1, 1, 1, 1, 1])
  const total = w.reduce((s, x) => s + x, 0) || 1
  const scores = MODELS.map((m) => ({ name: m.name, v: m.s.reduce((s, x, i) => s + x * w[i], 0) / total }))
  const best = Math.max(...scores.map((s) => s.v))
  return (
    <Figure
      title="Weights decide the winner"
      caption="Illustrative scores. Same three models, same five category scores. Only the weights change, and with them the #1. Every composite’s “Overall” column makes this choice for you."
    >
      <div className="not-prose space-y-5 text-sm">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setW(p.w)}
              className={`rounded-full border px-3 py-1 font-semibold transition ${
                p.w.join() === w.join() ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-paper text-ink/80 hover:text-ink'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {CATS.map((c, i) => (
            <label key={c} className="flex items-center gap-3">
              <span className="w-40 shrink-0 text-ink/85">{c}</span>
              <input
                type="range"
                min={0}
                max={5}
                value={w[i]}
                onChange={(e) => setW(w.map((x, j) => (j === i ? Number(e.target.value) : x)))}
                className="w-full accent-[var(--chart-series-1)]"
                aria-label={`${c} weight`}
              />
              <span className="w-6 text-right font-mono text-muted">×{w[i]}</span>
            </label>
          ))}
        </div>
        <div className="space-y-2">
          {scores.map((s, i) => (
            <div key={s.name} className="flex items-center gap-3">
              <span className="w-20 shrink-0 font-semibold text-ink">{s.name}</span>
              <div className="h-6 flex-1 rounded-md bg-paper">
                <div className="h-6 rounded-md" style={{ width: `${s.v}%`, background: SERIES[i], opacity: s.v === best ? 1 : 0.45 }} />
              </div>
              <span className="w-24 text-right font-mono text-ink/85">
                {s.v.toFixed(1)} {s.v === best && '🏆'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Figure>
  )
}

/* ── Six real boards, read like an engineer ────────────────────────────────── */
function BoardTab({ what, look, gotcha }: { what: ReactNode; look: ReactNode[]; gotcha: ReactNode }) {
  return (
    <div className="space-y-3">
      <p>{what}</p>
      <p>
        <strong>How to read it</strong>
      </p>
      <ol>
        {look.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ol>
      <Callout type="warn" title="Watch out">
        {gotcha}
      </Callout>
    </div>
  )
}

export function LeaderboardsSection() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      <Section id="leaderboards" emoji="🏅">
        Leaderboards: keeping track of the whole field
      </Section>
      <p>
        By now you can evaluate one capability at a time: reasoning, maths, coding, instruction following, long context, agents, multimodal,
        safety. Each benchmark gives you one useful view, and none of them shows the whole landscape. A{' '}
        <Term tip="A maintained, public table that runs many models on one or more benchmarks under a declared protocol, so they can be compared side by side.">
          leaderboard
        </Term>{' '}
        is the public results board: the same exam, the same protocol, many models. It adds <em>comparability</em>, not new measurement, so every
        flaw of the underlying benchmarks flows straight through.
      </p>
      <Callout type="analogy" title="Restaurant guides">
        A single health inspection is <strong>one benchmark</strong>: precise, narrow. A guide that scores food, service and price is a{' '}
        <strong>composite</strong>. A star rating from thousands of diners is a <strong>preference board</strong>. A “best ramen in town” list is a{' '}
        <strong>domain board</strong>. You would use all four differently, and you would still taste the food before booking the wedding.
      </Callout>

      <h3>Why tracking the field by hand fails</h3>
      <p>Picture building an agentic app for a client this month and another next quarter. “Just check the agent benchmark” breaks down fast:</p>
      <CardGrid cols={4}>
        <InfoCard icon="🧺" title="Too many tests" color="blue">
          Every domain has a dozen benchmarks. Which one is “the” agent benchmark?
        </InfoCard>
        <InfoCard icon="📉" title="Tests saturate" color="orange">
          Scores cluster near the ceiling and a harder successor replaces them. Someone has to notice.
        </InfoCard>
        <InfoCard icon="🚀" title="Models keep shipping" color="aqua">
          A new contender lands every few weeks. Your comparison is stale in about two months.
        </InfoCard>
        <InfoCard icon="💸" title="Testing costs money" color="red">
          Rerunning every benchmark on every new model means paid API calls, every time, forever.
        </InfoCard>
      </CardGrid>
      <p>
        Worse, a score is not just a number. To compare two scores fairly you need the whole <strong>contract</strong> behind each one:
      </p>
      <CodeBlock code={SCORE_RECORD} lang="json" title="what one leaderboard cell really means" caption="Change any field except “score” and you have a different measurement." />
      <p>That contract keeps moving, because models churn in three different ways:</p>
      <CardGrid cols={3}>
        <InfoCard icon="🆕" title="New systems" color="accent">
          New model families and specialist models (coders, embedders, small on-device models) appear constantly.
        </InfoCard>
        <InfoCard icon="📸" title="New snapshots" color="blue">
          The same product name can quietly point to a newer version. “Model X” in March and “Model X” in September may not be the same weights.
        </InfoCard>
        <InfoCard icon="🎛️" title="New conditions" color="orange">
          Prompts, tools, reasoning budgets, graders and harnesses change, and every change moves the score.
        </InfoCard>
      </CardGrid>
      <CompareTable
        columns={['', '🙅 The impossible approach', '✅ The decision you actually need']}
        rows={[
          [
            <strong>Goal</strong>,
            'Find every model, rerun every benchmark, reproduce every protocol, repeat whenever anything changes',
            'Identify a credible handful of candidates, then test those on your own workflow',
          ],
          [<strong>Who maintains it</strong>, 'You, alone, forever', 'A leaderboard team, plus your own small eval set'],
        ]}
      />

      <h3>The jobs a leaderboard does</h3>
      <p>A good leaderboard makes a fast-moving landscape inspectable. It does four jobs:</p>
      <CardGrid cols={4}>
        <InfoCard icon="⚖️" title="Compare" color="blue">Puts many systems beside one common reference.</InfoCard>
        <InfoCard icon="🔽" title="Shortlist" color="green">Cuts dozens of candidates to a manageable few.</InfoCard>
        <InfoCard icon="🩺" title="Diagnose" color="orange">Shows saturation, gaps and where research is heading.</InfoCard>
        <InfoCard icon="🔭" title="Discover" color="pink">Surfaces small, cheap or specialist models nobody is talking about yet.</InfoCard>
      </CardGrid>
      <CompareTable
        columns={['Your problem', 'What the leaderboard maintains for you', 'Verb']}
        rows={[
          ['Too many tests', 'Results from several benchmarks in one place', <Badge>aggregate</Badge>],
          ['Too many models', 'A common ordering you can scan in a minute', <Badge color="blue">compare</Badge>],
          ['Saturation', 'Harder or fresher evaluations, with version history', <Badge color="orange">refresh</Badge>],
          ['Constant releases', 'New snapshots, plus when each result was produced', <Badge color="aqua">update</Badge>],
          ['Limited eval budget', 'The full field shrunk to a short list worth testing locally', <Badge color="green">filter</Badge>],
        ]}
      />
      <Callout type="pro" title="The one line to remember">
        A leaderboard does not remove evaluation work. It tells you <em>where your evaluation work should begin</em>.
      </Callout>

      <h3>Who reads leaderboards, and why</h3>
      <CompareTable
        columns={['Reader', 'The question they bring', 'Verb']}
        rows={[
          [<strong>👩‍💻 AI engineer</strong>, 'Which candidates deserve an application-specific eval?', 'shortlist'],
          [<strong>🏢 Model lab</strong>, 'Where does this release lead, lag, or need another iteration?', 'position'],
          [<strong>🔬 Researcher</strong>, 'Which tests are saturated or no longer discriminate? (A saturated domain is a chance to publish a better benchmark.)', 'direction'],
          [<strong>🛡️ Safety / policy</strong>, 'Which capabilities and risks are moving fastest?', 'monitor'],
          [<strong>🌍 Open community</strong>, 'Which new model is unusually strong for its size or cost?', 'discover'],
        ]}
        caption="The same table serves five different decisions. Labs also treat boards as a launch channel: a new name appearing on a board you watch is often how you hear about a release."
      />

      <h3>The four families (and the dimension that applies to all of them)</h3>
      <p>Choose the question before you choose the board. Each family answers a different one:</p>
      <CompareTable
        columns={['Family', 'Question it answers', 'Examples', 'Best for', 'Strength', 'Weakness']}
        rows={[
          [
            <strong>1. Benchmark-specific</strong>,
            'Who wins this exact test?',
            <>{a('https://lastexam.ai/', 'HLE')}, SWE-bench boards</>,
            'One exact capability',
            'Simple contract: same test, same metric',
            'Narrow view; least useful on its own',
          ],
          [
            <strong>2. Composite</strong>,
            'Who performs broadly across a chosen set of tests?',
            <>{a('https://livebench.ai/', 'LiveBench')}, {a('https://artificialanalysis.ai/', 'Artificial Analysis')}</>,
            'A general shortlist',
            'Coverage, often with cost and speed beside quality',
            'Weights hide value judgements',
          ],
          [
            <strong>3. Human preference</strong>,
            'Which anonymous answer do people prefer?',
            a('https://lmarena.ai/', 'Arena (LMArena)'),
            'Assistant / chat experience',
            'Real user choice at huge scale',
            'Human and style bias',
          ],
          [
            <strong>4. Domain</strong>,
            'Who is best at one family of work?',
            <>{a('https://gorilla.cs.berkeley.edu/leaderboard.html', 'BFCL')} (tools), {a('https://huggingface.co/spaces/mteb/leaderboard', 'MTEB')} (embeddings), coding-agent boards</>,
            'A specific application',
            'Task alignment',
            'May miss your local constraints',
          ],
          [
            <em>Protocol (always)</em>,
            'Under which version, budget, harness and grader?',
            '—',
            'Every comparison',
            '—',
            'Ignore it and every family misleads',
          ],
        ]}
        highlightCol={1}
      />
      <Callout type="info" title="Protocol is the fifth column of every board">
        A single-benchmark board gives the cleanest and narrowest ranking: same benchmark + declared protocol + same metric → ranked score. A
        composite (reasoning + coding + maths + language + agents → one index) is more useful for shortlisting, but only after you have checked{' '}
        <em>which</em> tasks went in and <em>how</em> they were combined.
      </Callout>

      <h3>HELM’s lens: what “holistic” evaluation means</h3>
      <p>
        Stanford’s {a('https://arxiv.org/abs/2211.09110', 'HELM')} ({a('https://crfm.stanford.edu/helm/', 'site')}) isn’t a fifth family. It’s a
        design philosophy worth borrowing whenever you judge any board. It insists on three things:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🗺️" title="Coverage" color="blue">
          A taxonomy of scenarios, so you can see which ones are present <em>and which important ones are missing</em>. Scope is made explicit.
        </InfoCard>
        <InfoCard icon="📐" title="Multiple metrics" color="orange">
          Accuracy, calibration, robustness, fairness, bias, toxicity and efficiency, measured side by side, because they disagree. Trade-offs stay visible.
        </InfoCard>
        <InfoCard icon="🧪" title="Standardization" color="green">
          Every model runs under the same adaptation (prompting) and evaluation conditions. That is what makes the comparison fair.
        </InfoCard>
      </CardGrid>
      <p>
        Hold any leaderboard up to these three and you’ll quickly see what it leaves out. A board that shows only accuracy has nothing to say about
        whether a model knows when it is wrong.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="leaderboards-reading" emoji="🔎">
        Reading a leaderboard without being fooled
      </Section>
      <p>
        Here is what an engineer actually looks at on six well-known boards. Columns and layouts change often, so treat this as a reading habit,
        not a screenshot. Check the live board for current leaders.
      </p>
      <Tabs
        tabs={[
          {
            label: '🎓 HLE',
            content: (
              <BoardTab
                what={
                  <>
                    <strong>Humanity’s Last Exam</strong> ({a('https://arxiv.org/abs/2501.14249', 'paper')}) is a single-benchmark board: 2,500
                    expert-written, closed-ended questions across more than a hundred subjects, some multimodal. Top models scored in single digits
                    at launch (January 2025). The board shows two numbers per model: <strong>accuracy</strong> (↑) and{' '}
                    <strong>calibration error</strong> (↓).
                  </>
                }
                look={[
                  <>Read accuracy and calibration error together. High accuracy with high calibration error means the model is confidently wrong on the rest, which matters if your app needs “I don’t know”.</>,
                  <>Check the conditions: text-only subset or the full set? With tools or search, or closed-book? Vendor posts often quote tool-assisted numbers; the official board is closed-book.</>,
                  <>Use the timeline view to see the pace of the frontier, and to spot a new model without paying to test it yourself.</>,
                ]}
                gotcha={
                  <>
                    HLE measures closed-ended academic problems, not general intelligence, coding, writing or autonomous research. Topping HLE says
                    nothing about whether a model is the best coder, agent or production choice. Its held-out private set guards against
                    overfitting, but it is not a permanent guarantee.
                  </>
                }
              />
            ),
          },
          {
            label: '🔄 LiveBench',
            content: (
              <BoardTab
                what={
                  <>
                    <strong>LiveBench</strong> ({a('https://arxiv.org/abs/2406.19314', 'paper')}) is a <em>living</em> composite: around two dozen
                    tasks in seven categories (reasoning, coding, agentic coding, mathematics, data analysis, language, instruction following), with
                    fresh questions released on a schedule and every release dated. Every task has <strong>objective ground truth</strong>, so no
                    LLM judge sits in the headline score.
                  </>
                }
                look={[
                  <>Ignore “Global average” at first. Click the column that matches your job (e.g. <em>Agentic coding</em> for a coding agent) and sort by it. The top of the board often changes completely.</>,
                  <>Use it as a free first filter: if a new model scores below your current model in your column, you have just saved an evaluation budget.</>,
                  <>Check the release date of the question set and open the methodology/details to see how each category is scored.</>,
                  <>Take the top 5–10 in your column as the input to your shortlist, not the top 1.</>,
                ]}
                gotcha={
                  <>
                    A category name is not a definition. Before you quote “68.2 in coding”, find out what was counted: % of tasks completed? Code
                    that runs? Code that passes hidden tests? And whether that category’s questions come from this release or an older one.
                  </>
                }
              />
            ),
          },
          {
            label: '💹 Artificial Analysis',
            content: (
              <BoardTab
                what={
                  <>
                    <strong>{a('https://artificialanalysis.ai/', 'Artificial Analysis')}</strong> is an independent composite that runs every model
                    itself and lays out three axes: <strong>quality</strong> (an Intelligence Index built from independent eval suites, plus per-category
                    results), <strong>economics</strong> (input/output prices, a blended price, and what it cost to run the whole index) and{' '}
                    <strong>serving</strong> (output speed, time to first token, context window, differences between API providers of the same model).
                  </>
                }
                look={[
                  <>Start with the quality-vs-price scatter. The models on the upper-left edge (the frontier) are your candidates; anything far below it is dominated.</>,
                  <>Look at the cost and tokens needed to run the index. Two models at the same score can differ several-fold here because one “thinks” far longer.</>,
                  <>For latency-sensitive apps, check time to first token and output speed <em>per provider</em>: the same open-weights model can be much faster on one host.</>,
                  <>Read the methodology page for the current index version and which evals it contains; the index is re-versioned as evals are swapped.</>,
                ]}
                gotcha={
                  <>
                    It is still a composite, so selection and weighting choices are baked in. Composite intervals can look tight while the interval on
                    any single component eval is much wider.
                  </>
                }
              />
            ),
          },
          {
            label: '🥊 Arena',
            content: (
              <BoardTab
                what={
                  <>
                    <strong>Arena</strong> (formerly LMArena / Chatbot Arena; {a('https://arxiv.org/abs/2403.04132', 'paper')}) is the preference
                    board. You type a prompt, two <em>anonymous</em> models answer, and you vote: <Badge>A is better</Badge>{' '}
                    <Badge color="blue">B is better</Badge> <Badge color="green">Tie</Badge> <Badge color="red">Both bad</Badge>. Names are revealed
                    only <em>after</em> the vote, which reduces brand bias. Millions of such votes become a ranking, with separate boards for
                    categories such as coding, hard prompts, specific languages, vision and web development.
                  </>
                }
                look={[
                  <>Switch on the <strong>style-control</strong> view. It estimates each model’s strength after removing the effect of answer length and markdown, and some models move several places.</>,
                  <>Read the confidence interval and the uncertainty-aware rank, not the integer position. Several models can share rank 1.</>,
                  <>Open the category board closest to your product (e.g. coding or your users’ language) rather than the overall board.</>,
                  <>Check the vote count: a brand-new entry with few votes has wide intervals.</>,
                ]}
                gotcha={
                  <>
                    It measures the answer people choose, not an abstract truth score. It captures helpfulness, communication and experience well;
                    it is an imperfect proxy for factual correctness. See the scoring deep-dive below.
                  </>
                }
              />
            ),
          },
          {
            label: '🛠️ BFCL',
            content: (
              <BoardTab
                what={
                  <>
                    The <strong>{a('https://gorilla.cs.berkeley.edu/leaderboard.html', 'Berkeley Function-Calling Leaderboard')}</strong> (now V4)
                    turns “tool use” into a contract you can inspect. Its sections test <em>selection</em> (single, multiple-candidate and parallel
                    calls, checked by AST matching), <em>coverage</em> (live, user-contributed function definitions), <em>state</em> (multi-turn and
                    agentic tasks such as web search and memory) and <em>restraint</em> (hallucination / relevance: not calling a tool when none
                    fits). The board also shows cost and latency.
                  </>
                }
                look={[
                  <>Pick the column that matches your agent. A multi-turn stateful agent should sort by multi-turn/agentic, not by overall accuracy dominated by single-call AST tests.</>,
                  <>Note the mode: native function calling (FC) vs prompt-based. You will probably use native tool calling, so compare FC rows.</>,
                  <>Check the irrelevance / hallucination column if wrong tool calls are costly (payments, emails, deletions).</>,
                ]}
                gotcha={
                  <>
                    Older BFCL versions are public, so they are a contamination and Goodhart target: a model can be tuned to top the board and still
                    dither between two similar tools in your app, with your descriptions. Treat it as a shortlist signal, then test with your own tool
                    catalogue.
                  </>
                }
              />
            ),
          },
          {
            label: '🧲 MTEB',
            content: (
              <BoardTab
                what={
                  <>
                    The <strong>{a('https://huggingface.co/spaces/mteb/leaderboard', 'Massive Text Embedding Benchmark')}</strong> (
                    {a('https://arxiv.org/abs/2210.07316', 'paper')}) compares embedding models across task types: retrieval, reranking, classification,
                    clustering, semantic similarity and more, in many languages. In a RAG system the model that decides answer quality is often the{' '}
                    <em>embedder</em>, not the LLM: documents → embedding model → retrieval → LLM answer.
                  </>
                }
                look={[
                  <>For RAG, sort by the <strong>retrieval</strong> (and reranking) columns, not the mean across all task types.</>,
                  <>Filter by language (multilingual, or your users’ language) and by model size if you self-host.</>,
                  <>Read the model metadata: parameters, memory, <strong>embedding dimension</strong> (storage and vector-DB cost), <strong>max tokens</strong> (must exceed your chunk size), openness and licence.</>,
                  <>Check the zero-shot indicator: a model trained on a benchmark’s own training data looks better than it will on your corpus.</>,
                ]}
                gotcha={
                  <>
                    MTEB datasets are public domains like Wikipedia, news and science. Your legal contracts or support tickets may rank models
                    differently. Shortlist three embedders and run a recall@k test on your own documents (see the retrieval evals in{' '}
                    <PostLink to="evaluation" />).
                  </>
                }
              />
            ),
          },
        ]}
      />

      <h3>Deep-dive: how a preference board turns votes into a ranking</h3>
      <p>
        Arena-style boards fit a{' '}
        <Term tip="A model of pairwise comparisons: each player has a hidden strength θ, and P(A beats B) = 1 / (1 + e^-(θA − θB)). Fitting it is a logistic regression over all games.">
          Bradley–Terry
        </Term>{' '}
        model. Every model gets a hidden strength θ, and the chance that A beats B depends only on the difference θ<sub>A</sub> − θ<sub>B</sub>.
        Fitting all the votes at once is just a logistic regression, which is more stable than updating an Elo score after each game. Two
        refinements matter to you:
      </p>
      <ul>
        <li>
          <strong>Style control.</strong> Add extra columns for the normalised difference in answer length and markdown (headers, bold, lists)
          between the two answers. The regression then splits each win into “because of style” and “because of the model”, and the model strengths
          are reported <em>net of style</em> ({a('https://lmsys.org/blog/2024-08-28-style-control/', 'LMSYS, 2024')}).
        </li>
        <li>
          <strong>Uncertainty-aware ranking.</strong> Refit on bootstrap resamples of the votes to get a confidence interval per model, then rank
          each model as 1 + the number of models that are <em>clearly</em> better. Ties stay ties.
        </li>
      </ul>
      <CodeBlock code={BT_PY} lang="python" title="bradley_terry_sketch.py" caption="A sketch of the idea, not any board’s production code." />

      <h3>The seven traps: why not just pick rank #1?</h3>
      <p>
        A rank can be precise and still be wrong for your decision. Benchmark-level traps (contamination, noise, harness, cost, self-reporting,
        infra) are covered in <a href="#reading-the-numbers">reading the numbers</a>. These seven are about the <em>board</em>:
      </p>
      <CompareTable
        columns={['Trap', 'What it looks like', 'The question to ask']}
        rows={[
          [<strong>1. Weak transfer</strong>, 'Clean benchmark tasks; messy production inputs', 'How far is their test distribution from my users?'],
          [<strong>2. Contamination</strong>, 'Public test → training corpus → inflated score', 'Is the test fresh, held out, or documented?'],
          [<strong>3. Goodhart effect</strong>, 'Labs optimise for the board, not the goal', 'Is this score still measuring the thing I care about?'],
          [<strong>4. Opaque composition</strong>, 'An “Overall” column with hidden choices', 'Which tasks, normalised how, weighted how?'],
          [<strong>5. Rank theatre</strong>, '84.3 (#3) vs 84.1 (#5) presented as a ranking', 'Do the confidence intervals overlap?'],
          [<strong>6. Human bias</strong>, 'Votes from people unlike your users', 'Who voted, on what prompts, for what reason?'],
          [<strong>7. Stale or mixed evidence</strong>, 'Rows from different dates, versions and sources', 'When, by whom, and is every cell filled?'],
        ]}
      />

      <h3>Trap 1: weak transfer</h3>
      <CompareTable
        columns={['🧪 Benchmark world', '🏭 Production world']}
        rows={[
          ['A clear task', 'Ambiguous requests'],
          ['Clean input in a known format', 'Missing data, typos, domain jargon, mixed languages'],
          ['A stable grader', 'Users who judge tone, speed and trust'],
          ['Controlled tools that always work', 'Tool timeouts, auth failures, policy constraints, edge cases'],
        ]}
      />
      <p>
        External rankings are evidence about <em>someone else’s</em> test distribution. If your users type code-mixed Hinglish like “mera account
        details batao”, a model ranked on clean English may fall apart. Arena traffic, MTEB’s Wikipedia passages and BFCL’s function schemas are all
        somebody else’s workload.
      </p>

      <h3>Traps 2 and 3: contamination and Goodhart’s law</h3>
      <p>
        If a public test leaks into training data, a high score can reflect recognition, not generalization (details and defences in{' '}
        <a href="#reading-the-numbers">reading the numbers</a>;{' '}
        {a('https://arxiv.org/abs/2404.18824', 'Benchmarking Benchmark Leakage')} measures it). Boards respond in three ways, none of them a
        permanent guarantee: <Badge color="blue">refresh</Badge> questions on a declared cadence (LiveBench), <Badge color="green">hold out</Badge>{' '}
        part of the test (HLE), and <Badge color="orange">document</Badge> versions, dates, prompts and contamination policy.
      </p>
      <p>
        Then there’s{' '}
        <Term tip="'When a measure becomes a target, it ceases to be a good measure.' Once a leaderboard is what labs optimise for, scores improve faster than the underlying capability.">
          Goodhart’s law
        </Term>
        : a board gains attention → release incentives align with it → teams optimise for measured behaviour → the score drifts away from real value.
        The {a('https://arxiv.org/abs/2504.20879', 'Leaderboard Illusion')} study (2025) documented how this plays out on a preference board:
        some providers privately test many variants and publish only the best (one tested 27 before a launch), big providers receive far more
        battle data than open models, and silently removed models distort the comparison. On a preference board, a model can learn to{' '}
        <em>win the vote</em>:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="📜" title="Longer" color="blue">More coverage feels more helpful, even when it adds noise.</InfoCard>
        <InfoCard icon="💅" title="Polished" color="pink">Headers, bold and bullet lists make the same substance easier to prefer.</InfoCard>
        <InfoCard icon="😎" title="Confident" color="orange">Decisive language persuades, even when the model is unsure.</InfoCard>
      </CardGrid>
      <p>
        That doesn’t make preference data useless. It tells you what the score actually contains: <strong>preference ≠ correctness</strong>. Use
        style-controlled rankings when offered.
      </p>

      <h3>Trap 4: opaque composition</h3>
      <p>Four quiet choices inside every composite can pick the winner for you:</p>
      <CardGrid cols={4}>
        <InfoCard icon="🧺" title="Selection" color="blue">Which benchmarks are in the index, and which capabilities are missing? (coverage)</InfoCard>
        <InfoCard icon="📏" title="Normalization" color="aqua">How are incomparable raw metrics put on one scale? (maths)</InfoCard>
        <InfoCard icon="⚖️" title="Weighting" color="orange">Does coding count twice as much as safety, or the reverse? (values)</InfoCard>
        <InfoCard icon="🫥" title="Aggregation" color="red">Can one weak category disappear inside a strong average? (masking)</InfoCard>
      </CardGrid>
      <p>Try it. Click the presets, or drag the weights, and watch the #1 change while the underlying scores stay put:</p>
      <WeightSandbox />

      <h3>Trap 5: rank theatre</h3>
      <p>
        Model C scores 84.3 and sits at #3. Model E scores 84.1 and sits at #5. The ranks look decisive, but the observed difference is 0.2 points,
        and without confidence intervals, repeated runs or task-level variance the honest reading is <strong>effectively tied</strong>.
        If the next model sat at 74, that gap <em>would</em> justify dropping it.
      </p>
      <RankGapChart />
      <CompareTable
        columns={['❌ False precision', '✅ Defensible reading']}
        rows={[
          ['“Model C is third, so it is better than Model E in fifth.”', '“Their estimates overlap; both belong in the same candidate cluster. Test both.”'],
          ['“Model F is only five places lower.”', '“Model F is 10 points behind with non-overlapping intervals. Safe to drop.”'],
        ]}
      />
      <Callout type="tip" title="Tiers, not ranks">
        Arena reports uncertainty-aware ranks, and some composites now publish an estimated interval for their headline index. Where a board shows
        nothing, use the sample-size rule of thumb from <a href="#reading-the-numbers">reading the numbers</a> and group models into tiers.
      </Callout>

      <h3>Traps 6 and 7: human bias, and stale or mixed evidence</h3>
      <CardGrid cols={3}>
        <InfoCard icon="🧑‍🤝‍🧑" title="Who voted?" color="blue">
          Language, region, expertise and community composition. The voter population is not your user population.
        </InfoCard>
        <InfoCard icon="💬" title="What prompts?" color="orange">
          Arena traffic skews towards curious, technical, short chats. Your enterprise workload probably doesn’t.
        </InfoCard>
        <InfoCard icon="🏆" title="What won?" color="pink">
          Factuality, tone, length, formatting, humour and taste are tangled into one vote. One person prefers bullets, another prose.
        </InfoCard>
      </CardGrid>
      <p>
        The fix for human bias is cheap: take the top 5–7 preference leaders and show their outputs, blind, to <em>your</em> users. For trap 7,
        remember that a leaderboard is a maintained dataset, and its update policy and provenance are part of the result:
      </p>
      <ul>
        <li><strong>Stale</strong>: new models missing, discontinued snapshots still listed, a category built on last year’s question set.</li>
        <li><strong>Incomplete</strong>: some rows lack categories, costs or modalities. A blank cell is not a zero, and it is not a pass.</li>
        <li><strong>Self-reported</strong>: provider-submitted rows may use a different prompt, budget or grader from the board’s own runs.</li>
      </ul>

      <h3>The small print: five things to read beside any number</h3>
      <CompareTable
        columns={['Check', 'What to find out', 'Typical answers']}
        rows={[
          [<strong>🎯 Object</strong>, 'What exactly was evaluated?', 'Model alone · model + prompt · agent + harness + tools'],
          [<strong>🗂️ Data</strong>, 'What kind of test set?', 'Private / public · fresh / possibly contaminated · English / multilingual · general / domain'],
          [<strong>⚙️ Compute</strong>, 'How much help did the model get?', 'pass@1 vs retries · majority voting · search · reasoning effort · token budget'],
          [<strong>✅ Score</strong>, 'Who or what graded it?', 'Exact match · code execution · LLM judge · human vote · composite'],
          [<strong>📊 Uncertainty</strong>, 'How sure is the number?', 'Intervals · repeated runs · variance · ties · missing cells'],
        ]}
        caption="If you can’t fill in a row, treat the number as a ceiling, not a fact."
      />

      <h3>From boards to a shortlist</h3>
      <p>
        The goal of this whole section is one output: a <strong>shortlist of 3–5 models</strong> worth testing on your own data. Getting there
        takes three moves.
      </p>
      <p>
        <strong>1. Write down the constraints before you open any board</strong>: task, latency, economics (budget per request and per month),
        context size and deployment (API allowed? region? open weights required?). <strong>2. Map the job to the right evidence</strong>:
      </p>
      <CompareTable
        columns={['If you’re building…', 'Look at', 'Then confirm with']}
        rows={[
          ['General assistant / chat', 'Composite (quality + cost + speed) and a style-controlled preference board', 'Blind side-by-side with your users'],
          ['Tool-using agent', 'Function-calling (BFCL) and agentic boards', <>Your own tool catalogue; <a href="#which-benchmark">closest agent benchmark</a></>],
          ['RAG system', 'Embedding / retrieval boards (MTEB) for the retriever; a composite for the answerer', 'Recall@k on your corpus, then answer-quality evals'],
          ['One narrow capability', 'The single-benchmark board for it (e.g. HLE, a maths or coding board)', 'A slice of your real tasks'],
        ]}
      />
      <p>
        <strong>3. Apply minimum gates first, then rank.</strong> Throw out anything that fails a hard constraint, however high it ranks. Only among
        the survivors do you compare quality, and you deliberately keep a <em>portfolio</em>:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🥇" title="Quality leader" color="accent">
          The best score in your column, even if slightly over budget. Worth showing so the client sees what extra spend buys.
        </InfoCard>
        <InfoCard icon="💰" title="Efficiency leader" color="green">
          The best quality that fits the budget and latency targets. Often the eventual winner.
        </InfoCard>
        <InfoCard icon="🔒" title="Constraint leader" color="orange">
          The best model that meets a special requirement: open weights on your own GPUs, a data-residency region, a tiny on-device model.
        </InfoCard>
      </CardGrid>
      <Callout type="pro" title="Minimum gates first; weighted preference only among models that pass">
        A model that misses the latency gate is not “a bit worse”. It is out. This one rule prevents most bad picks. The shortlist then enters the{' '}
        <a href="#selection-funnel">selection funnel</a>: your own benchmark, safety checks, canary, monitoring.
      </Callout>

      <h3>Case study: picking a model for a coding-agent client</h3>
      <Pipeline
        stages={[
          { icon: '📝', title: 'Constraints', desc: 'Signed off', color: 'violet', detail: 'Languages (Python, TypeScript)? Do users upload PDFs? Paste screenshots of errors? Budget per session? Fast model or deep reasoner? How long do sessions run? Which tools are needed? Write it down and get the client to sign it. Demos fail for silly reasons, like nobody giving the model a PDF-reading tool.' },
          { icon: '🔁', title: 'Translate', desc: 'Needs → metrics', color: 'blue', detail: '“Reads PDFs” → needs a tool → check tool calling (BFCL). “Understands screenshots” → multimodal boards. “Budget ≤ $5 per session” → economics on a composite. “Fixes repo bugs” → agentic-coding column and a coding-agent board.' },
          { icon: '🚧', title: 'Gate', desc: 'Drop the misfits', color: 'orange', detail: 'Do not just sort a coding column. A $10-per-session model pitched to a $5-budget client loses the client. Remove every model that fails a hard constraint first.' },
          { icon: '🧺', title: 'Shortlist', desc: '~6 tested → 3 pitched', color: 'green', detail: 'From the top 10 survivors, smoke-test about six and keep three: a quality leader (“raise the budget a little”), an efficiency leader (best within $5) and a constraint leader (open weights for a client with its own GPUs and strict privacy rules).' },
          { icon: '🏠', title: 'Own data', desc: 'The real exam', color: 'pink', detail: 'Build a client-specific set from real sessions: typical ones around 5 minutes, long ones up to 20, and check quality holds across the whole session. Here the model ranked #3 on the board won, and it is the one that shipped.' },
        ]}
        caption="Click a stage. The board narrowed hundreds of models to ten; the client’s own data picked the winner."
      />
      <Callout type="note" title="Why bother? Because users notice">
        The point isn’t to win a benchmark. If careful selection moves the share of happy users from about half to most of them, the client comes
        back. That is the metric the board can’t show you.
      </Callout>

      <Quiz
        question="Model X is #2 on a composite leaderboard, Model Y is #6. Your custom eval on 60 real tasks puts Y ahead of X by 9 points. What do you do?"
        options={[
          { text: 'Trust the leaderboard; it covers far more tasks', why: 'It covers more tasks, but not YOUR task. Leaderboards shortlist; your eval decides.' },
          {
            text: 'Go with Y, after checking the 9-point gap is outside your eval’s noise and comparing cost and latency',
            correct: true,
            why: 'Right. Your own eval on your own data is the decision-maker. Just make sure the gap is real (60 tasks is a small set) and the ops numbers fit.',
          },
          { text: 'Average the two rankings', why: 'That mixes a general signal with a specific one and hides the information you actually need.' },
        ]}
      />
      <Quiz
        question="Your support bot serves users who write in a mix of Hindi and English. You picked the #1 model on a big English preference board, and in testing it keeps misreading requests. Which trap is this?"
        options={[
          { text: 'Rank theatre', why: 'Rank theatre is about treating tiny score gaps as real. The issue here is the test distribution itself.' },
          {
            text: 'Weak transfer (plus human bias in who voted)',
            correct: true,
            why: 'Right. The board measured preferences of different users on different prompts. Check a language-specific category board, then test on real code-mixed messages.',
          },
          { text: 'Opaque composition', why: 'A preference board has no category weights to hide. The mismatch is between their voters/prompts and yours.' },
        ]}
      />

      <Reveal title="Go deeper: why the methodology page beats the table">
        <p>
          Every trap above hides in the methodology, not the table: which questions, which release, which grader, which weights, whose votes, which
          snapshot, run when. Before you cite a leaderboard number in a design doc, open the board’s methodology or “details” page and fill in the
          small-print table. If you can’t, say so next to the number. Use leaderboards to shrink the search space, not to outsource the decision.
        </p>
      </Reveal>
    </>
  )
}
