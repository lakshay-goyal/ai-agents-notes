/* Multimodal benchmarks: the modality ladder (text → image → video → audio → omni), MME, MMBench + CircularEval,
   MathVista, MMMU (+ MMMU-Pro), document/screen benchmarks, Video-MME, AV-SpeakerBench, blind baselines and
   anti-shortcut design, and mapping benchmarks to products. */
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Badge,
  Callout,
  CardGrid,
  ChartCard,
  CodeBlock,
  CompareTable,
  InfoCard,
  INK,
  Pipeline,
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

/* ── Data ──────────────────────────────────────────────────────────────────── */

const MM_BENCHES: Bench[] = [
  {
    name: 'MME',
    emoji: '🔍',
    year: 'Jun 2023 · Fu et al.',
    tags: ['image', 'yes/no', 'perception + cognition'],
    task: <>Answer short yes/no questions about an image across 14 subtasks: 10 perception (existence, count, position, colour, OCR, posters, celebrities, scenes, landmarks, artwork) and 4 cognition (commonsense, numerical calculation, text translation, code reasoning).</>,
    scoring: <>Every image gets one “yes” and one “no” question. Per subtask: Acc + Acc+ (0–200). Perception totals to 2,000, cognition to 800.</>,
    why: <>The first broad, same-questions-for-everyone test of multimodal LLMs, after months of hand-picked demos.</>,
    caveat: <>Binary answers are easy to guess and leak hints through the question text. Saturated for frontier models.</>,
    top: <>Mostly of historical interest now; still a quick sanity check for small open models. Paper: {a('https://arxiv.org/abs/2306.13394', 'arXiv 2306.13394')}.</>,
    link: 'https://arxiv.org/abs/2306.13394',
  },
  {
    name: 'MMBench',
    emoji: '🔄',
    year: 'Jul 2023 · Shanghai AI Lab / OpenCompass',
    tags: ['image', 'multiple choice', 'CircularEval'],
    task: <>~3,200 multiple-choice questions over 20 fine-grained abilities, grouped under perception and reasoning (plus a Chinese version, MMBench-CN).</>,
    scoring: <>CircularEval: ask once per rotation of the options; the item counts only if every rotation is right. An LLM maps free-form replies to a letter.</>,
    why: <>Made option-order luck and position bias visible. CircularEval is a general trick you can steal for any MCQ eval.</>,
    caveat: <>Many items are answerable from text priors alone (see blind baselines below). Saturated at the top.</>,
    top: <>Run through {a('https://github.com/open-compass/VLMEvalKit', 'VLMEvalKit')}; frontier models are near the ceiling, so it mostly separates small models.</>,
    link: 'https://arxiv.org/abs/2307.06281',
  },
  {
    name: 'MathVista',
    emoji: '📐',
    year: 'Oct 2023 · Lu et al.',
    tags: ['image', 'visual maths', 'human baseline'],
    task: <>6,141 problems built from 28 existing datasets plus 3 new ones (IQ-test figures, function plots, figures from papers): read the chart, diagram or puzzle, then compute.</>,
    scoring: <>Exact answer (number, option or short string) after extraction. Human baseline: 60.3%.</>,
    why: <>Maths gives visual reasoning an unambiguous answer key: if the answer is 12, nothing else counts.</>,
    caveat: <>The small <em>testmini</em> split (1,000 items) is what most model cards report, so it has had years to leak.</>,
    top: <>At launch GPT-4V scored 49.9%. By April 2025 OpenAI reported ~87% for o3, well past the human baseline. Site: {a('https://mathvista.github.io/', 'mathvista.github.io')}.</>,
    link: 'https://arxiv.org/abs/2310.02255',
  },
  {
    name: 'MMMU',
    emoji: '🎓',
    year: 'Nov 2023 · Yue et al.',
    tags: ['image', 'college level', '30 subjects'],
    task: <>11.5K college exam, quiz and textbook questions: 6 disciplines, 30 subjects, 183 subfields, 30 image types (chemical structures, X-rays, circuit diagrams, sheet music…).</>,
    scoring: <>Accuracy on multiple-choice and short open answers. Human experts scored ~76–89% on the validation set.</>,
    why: <>The default “expert vision” number in every model card for two years.</>,
    caveat: <>A blind (no image) LLM scores far above chance. MMMU-Pro was built to fix exactly that.</>,
    top: <>GPT-4V 56.8% at launch → GPT-4o 69.1% (May 2024) → GPT-5 84.2% (Aug 2025): inside the expert range. Look at MMMU-Pro now. Site: {a('https://mmmu-benchmark.github.io/', 'mmmu-benchmark.github.io')}.</>,
    link: 'https://arxiv.org/abs/2311.16502',
  },
  {
    name: 'Video-MME',
    emoji: '🎬',
    year: 'May 2024 · Fu et al.',
    tags: ['video', 'multiple choice', 'short → 1 h'],
    task: <>900 videos (254 hours, 11 s to 1 h, 6 domains, 30 subfields) with 2,700 human-written four-option questions. Optional subtitles and audio.</>,
    scoring: <>Accuracy, reported separately for short (&lt;2 min), medium (4–15 min) and long (30–60 min) videos, with and without subtitles.</>,
    why: <>The first widely used test where <em>time</em> matters: order, change, recurrence, evidence spread across scenes.</>,
    caveat: <>Many questions can be answered from a handful of frames or from the subtitles alone. Always check which setting a score uses.</>,
    top: <>Gemini 1.5 Pro led at launch (75.0% without subtitles, 81.3% with). Check the live board at {a('https://video-mme.github.io/', 'video-mme.github.io')}.</>,
    link: 'https://arxiv.org/abs/2405.21075',
  },
  {
    name: 'AV-SpeakerBench',
    emoji: '🗣️',
    year: 'Dec 2025 · Nguyen et al. (CVPR 2026 Findings)',
    tags: ['audio + video', 'speaker-centric', 'fusion'],
    task: <>3,212 four-option questions over 12 speaker-centred task types, on short (5–30 s) real YouTube clips: who spoke, what they said, how loudly or fast, and when.</>,
    scoring: <>Accuracy, plus a modality ablation: the same questions with vision only, audio only, and both.</>,
    why: <>Accepting audio and video is not the same as <em>fusing</em> them. This tests the binding: this voice, that face, that moment.</>,
    caveat: <>Short clips only: it says nothing about hour-long meetings, latency or speech output quality.</>,
    top: <>Original study: humans 93.7%, best model Gemini 2.5 Pro (Thinking) 73.0%, best open model Qwen3-Omni-30B 54.1%. Repo: {a('https://github.com/plnguyen2908/AV-SpeakerBench', 'AV-SpeakerBench')}.</>,
    link: 'https://arxiv.org/abs/2512.02231',
  },
]

/* MMBench paper, Table 2 (MMBench-dev): VanillaEval vs CircularEval. */
const circular = [
  { model: 'OpenFlamingo v2', vanilla: 36.7, circular: 2.6 },
  { model: 'MiniGPT-4 7B', vanilla: 56.8, circular: 32.7 },
  { model: 'MiniGPT-4 13B', vanilla: 60.7, circular: 37.5 },
  { model: 'LLaVA-1.5 7B', vanilla: 73.7, circular: 62.5 },
]

/* Vendor-reported MMMU (val) scores at each model's launch. */
const mmmu = [
  { when: 'GPT-4V (Nov ’23)', score: 56.8 },
  { when: 'Gemini Ultra (Dec ’23)', score: 59.4 },
  { when: 'GPT-4o (May ’24)', score: 69.1 },
  { when: 'o1 (Dec ’24)', score: 78.2 },
  { when: 'o3 (Apr ’25)', score: 82.9 },
  { when: 'GPT-5 (Aug ’25)', score: 84.2 },
]

const humanGap = [
  { bench: 'MathVista (Oct 2023)', human: 60.3, model: 49.9 },
  { bench: 'MMMU (Nov 2023)', human: 82.6, model: 56.8 },
  { bench: 'AV-SpeakerBench (Dec 2025)', human: 93.7, model: 73.0 },
]

/* ── Charts ────────────────────────────────────────────────────────────────── */

function CircularChart() {
  return (
    <ChartCard
      title="Same model, same questions: vanilla vs CircularEval"
      subtitle="Accuracy (%) on MMBench-dev when each item is asked once (vanilla) vs must be right under every rotation of the options (circular). From Table 2 of the MMBench paper."
      caption="The weaker the model, the bigger the drop. OpenFlamingo’s 36.7% was almost entirely option-order luck."
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={circular} barGap={3} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="model" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="vanilla" name="Vanilla (one pass)" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="vanilla" position="top" fontSize={11} fill={INK.secondary} />
          </Bar>
          <Bar dataKey="circular" name="CircularEval (all rotations)" fill={SERIES[1]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="circular" position="top" fontSize={11} fill={INK.secondary} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

function MmmuChart() {
  return (
    <ChartCard
      title="MMMU: from “half wrong” to expert range in under two years"
      subtitle="Vendor-reported MMMU validation accuracy (%) at each model’s launch. Shaded band: human experts in the MMMU paper (76.2–88.6%)."
      caption="Configs differ (some use long reasoning, some don’t), so read this as a trend line, not a ranking."
    >
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={mmmu} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <ReferenceArea y1={76.2} y2={88.6} fill={SERIES[1]} fillOpacity={0.12} />
          <XAxis dataKey="when" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[40, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Line type="monotone" dataKey="score" name="Best reported MMMU" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4 }}>
            <LabelList dataKey="score" position="top" fontSize={11} fill={INK.secondary} />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

function HumanGapChart() {
  return (
    <ChartCard
      title="Humans vs the best model, at each benchmark’s launch"
      subtitle="Accuracy (%). MathVista: human baseline vs GPT-4V. MMMU: median human expert vs GPT-4V. AV-SpeakerBench: human vs Gemini 2.5 Pro (Thinking). From the original papers."
      caption="Image benchmarks closed their gap within ~18 months. Audio-visual fusion is where the gap is still wide."
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={humanGap} barGap={3} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="bench" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="human" name="Humans" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="human" position="top" fontSize={11} fill={INK.secondary} />
          </Bar>
          <Bar dataKey="model" name="Best model at launch" fill={SERIES[1]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="model" position="top" fontSize={11} fill={INK.secondary} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Code ──────────────────────────────────────────────────────────────────── */

const ANTI_SHORTCUT_PY = `# Sketch: three anti-shortcut scorers for multimodal multiple-choice evals.
# \`ask(item, options, image=True, audio=True)\` calls your model and returns a letter
# ("A".."D"). Map free-form replies to a letter first (MMBench uses an LLM for this).
from string import ascii_uppercase as LETTERS

def rotations(options):
    """All N circular shifts: [A,B,C,D] -> [B,C,D,A] -> [C,D,A,B] -> [D,A,B,C]."""
    return [options[i:] + options[:i] for i in range(len(options))]

def circular_correct(ask, item) -> bool:
    """MMBench CircularEval: right in EVERY rotation, or it counts as wrong."""
    for opts in rotations(item["options"]):
        letter = ask(item, opts)
        if letter not in LETTERS[: len(opts)] or opts[LETTERS.index(letter)] != item["answer"]:
            return False          # one bad pass sinks the item (stop early, saves calls)
    return True

def mme_task_score(pairs: dict[str, tuple[bool, bool]]) -> dict:
    """MME: each image has a yes-question and a no-question.
    Acc  = % of questions right;  Acc+ = % of images with BOTH right."""
    answers = [ok for pair in pairs.values() for ok in pair]
    acc = 100 * sum(answers) / len(answers)
    acc_plus = 100 * sum(all(p) for p in pairs.values()) / len(pairs)
    return {"acc": acc, "acc_plus": acc_plus, "score_0_200": acc + acc_plus}

def modality_ablation(ask, items) -> dict:
    """Same items under four input conditions. Real fusion beats every single stream."""
    def run(image, audio):
        hits = [ask(it, it["options"], image=image, audio=audio) ==
                LETTERS[it["options"].index(it["answer"])] for it in items]
        return round(100 * sum(hits) / len(hits), 1)

    s = {
        "blind (text only)": run(image=False, audio=False),  # how far do priors get?
        "vision only":       run(image=True,  audio=False),
        "audio only":        run(image=False, audio=True),
        "audio + vision":    run(image=True,  audio=True),
    }
    s["fusion_gain"] = s["audio + vision"] - max(s["vision only"], s["audio only"])
    return s   # fusion_gain <= 0  ->  the model accepts both streams but doesn't combine them`

/* ── Section ───────────────────────────────────────────────────────────────── */

export function MultimodalSection() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      <Section id="multimodal" emoji="👁️">
        Multimodal benchmarks: can it see, follow time, and hear?
      </Section>
      <p>
        Real inputs are rarely tidy text. Users send photos of receipts, screenshots of error dialogs, scanned contracts, dashboards, screen
        recordings and voice notes. If your agent parses invoices, drives a UI, answers questions about a video call or talks on the phone, the
        model’s ability to <em>use</em> those inputs is the capability you are buying. Multimodal benchmarks are how the field measures it, and
        they have more ways to be fooled than any other domain.
      </p>
      <Callout type="eli5">
        <p>
          A text model is a brilliant friend who has only ever read <em>descriptions</em> of the world. A multimodal model can look at the photo
          and listen to the recording itself. The benchmarks ask one question in many forms:{' '}
          <strong>did it actually use the picture or the sound, or did it just guess well from the words?</strong>
        </p>
      </Callout>
      <p>
        A{' '}
        <Term tip="Multimodal large language model: a model that reasons over more than one data type (text plus images, video and/or audio). Encoders turn pixels or waveforms into tokens the language model can consume.">
          multimodal LLM (MLLM)
        </Term>{' '}
        uses a <strong>vision encoder</strong> to turn an image into patch tokens and/or an <strong>audio encoder</strong> to turn a waveform into
        audio tokens, then lets the language model reason over them next to the text. The key change isn’t “accepts a file”. It’s{' '}
        <em>using evidence from the file together with language</em> to produce the answer.
      </p>

      <h3>The sub-skills</h3>
      <CardGrid cols={4}>
        <InfoCard icon="👀" title="Perception" color="blue">Is there a dog? How many apples? What colour? Read the text in the sign (OCR).</InfoCard>
        <InfoCard icon="📍" title="Grounding" color="aqua">Link words to the right region: “the third row of the table”, “the red button top-right”.</InfoCard>
        <InfoCard icon="🧮" title="Visual reasoning" color="orange">Read a chart, then compute. Spot the pattern in a puzzle. Follow a geometry diagram.</InfoCard>
        <InfoCard icon="🎓" title="Expert notation" color="pink">Chemical structures, X-rays, circuit diagrams, sheet music: the image is written in a domain’s language.</InfoCard>
        <InfoCard icon="📄" title="Documents & screens" color="green">Dense layouts: forms, invoices, slides, UIs. High resolution, small text, structure matters.</InfoCard>
        <InfoCard icon="⏱️" title="Temporal" color="yellow">Order, change, duration, recurrence. Evidence spread across a long video.</InfoCard>
        <InfoCard icon="🎧" title="Audio" color="accent">
          Three layers: <em>speech</em> (the words), <em>delivery</em> (who, pitch, pace, loudness, emotion) and <em>world sound</em> (alarms,
          music, off-screen events). A transcript keeps only the first.
        </InfoCard>
        <InfoCard icon="🔗" title="Fusion" color="red">Combine streams: <em>this</em> voice belongs to <em>that</em> person at <em>that</em> moment.</InfoCard>
      </CardGrid>

      <h3>The modality ladder</h3>
      <p>
        Multimodal benchmarks arrived in step with model capabilities. Each time models gained a new kind of input, an old benchmark stopped being
        enough. Click each rung:
      </p>
      <Pipeline
        stages={[
          { icon: '📝', title: 'Text', desc: 'Know & reason', color: 'violet', detail: 'Text LLMs could explain the world, but only after it had been converted into language. Text benchmarks (MMLU and friends) test what is in the weights.' },
          { icon: '🖼️', title: 'Image', desc: '2023: MME → MMBench → MathVista → MMMU', color: 'blue', detail: 'Flamingo (2022), BLIP-2, LLaVA, MiniGPT-4, InstructBLIP (2023) and then GPT-4V (launched 25 Sep 2023) made image input mainstream. Benchmarks climbed three levels: breadth (MME, MMBench), visual reasoning (MathVista), expertise (MMMU).' },
          { icon: '🎬', title: 'Video', desc: '2024: Video-MME', color: 'orange', detail: 'Video is not just many images: answers depend on order, change, duration and recurrence. At long durations the job becomes retrieval and memory over an hour of frames.' },
          { icon: '🎧', title: 'Audio', desc: 'Speech, delivery, sound', color: 'aqua', detail: 'Audio models (Whisper for recognition, AudioLM-style audio tokens) let models hear the signal, not just read a transcript: who is speaking, how, and what else is happening.' },
          { icon: '🌐', title: 'Omni', desc: '2025: AV-SpeakerBench', color: 'green', detail: 'Omni models (GPT-4o, Gemini 2.5 native audio, Qwen2.5-Omni, MiniCPM-o) take text, images, audio and video, often streaming, and can answer in speech. The new question: do they fuse the streams, or just accept them?' },
        ]}
        caption="Text asked whether a model could know. Images asked whether it could see. Video asked whether it could follow time. Omni asks whether it can combine what it sees, hears and reads."
      />

      <h3>Each benchmark fixed the last one’s blind spot</h3>
      <CompareTable
        columns={['Year', 'Benchmark', 'What it tests', 'Blind spot it fixed', 'Blind spot it left']}
        rows={[
          ['2023', <strong>MME</strong>, 'Breadth: 10 perception + 4 cognition subtasks, yes/no', 'Everyone demoing hand-picked examples; no shared test', 'Binary answers are guessable'],
          ['2023', <strong>MMBench</strong>, 'Same breadth, multiple choice, CircularEval', 'Coin-flip guessing and option-position luck', 'Still mostly everyday images; text priors still help'],
          ['2023', <strong>MathVista</strong>, 'Read a figure, then do the maths', 'Shallow “describe the image” questions', 'Narrow: only maths-flavoured visuals'],
          ['2023', <strong>MMMU</strong>, 'College-level questions across 30 subjects', 'Lack of expert knowledge + expert visuals', 'Many items answerable without the image'],
          ['2024', <strong>MMMU-Pro</strong>, 'MMMU minus text-answerable items, 10 options, question inside the image', 'Blind-guessable questions and lucky options', 'Still static images'],
          ['2024', <strong>Video-MME</strong>, 'Short, medium and long videos (11 s to 1 h)', 'Static input: no time, no order, no change', 'Doesn’t check whether audio and vision are combined'],
          ['2025', <strong>AV-SpeakerBench</strong>, 'Who said what, how, and when', '“Accepts audio + video” mistaken for “fuses them”', 'Short clips only; no latency or speech-output quality'],
        ]}
        caption="The backbone of the domain: every named shortcoming became the next benchmark’s design goal."
      />

      <h3>The headline benchmarks</h3>
      <p>
        Numbers below come from the original papers or vendor launch posts and are dated. Frontier scores move monthly: use them as orders of
        magnitude and check the live boards.
      </p>
      <BenchGrid items={MM_BENCHES} />

      <h3>MME: one yes, one no, and the Acc+ trick</h3>
      <p>
        MME’s clever bit is the <strong>matched pair</strong>. Every image gets two questions, one whose answer is “yes” (“Is there a dog in this
        image?”) and one whose answer is “no” (“Is there an elephant in this image?”). Two numbers come out:
      </p>
      <ul>
        <li><strong>Acc</strong>: the share of individual questions answered correctly.</li>
        <li>
          <strong>
            <Term tip="MME's consistency metric: the share of images where BOTH paired questions (the yes one and the no one) are answered correctly. A model that always says 'yes' scores 0.">
              Acc+
            </Term>
          </strong>
          : the share of <em>images</em> where <em>both</em> questions are right.
        </li>
      </ul>
      <CompareTable
        columns={['', 'Q-yes', 'Q-no', 'Both right?']}
        rows={[
          ['Image 1', '✅', '✅', '✅'],
          ['Image 2', '✅', '❌ (said yes)', '❌'],
          ['Image 3', '✅', '❌ (said yes)', '❌'],
          [<strong>Result</strong>, <>Acc = 4/6 = <strong>66.7</strong></>, <>Acc+ = 1/3 = <strong>33.3</strong></>, <>Task score = <strong>100</strong> / 200</>],
        ]}
        caption="A worked example. A model that always says “yes” gets Acc 50 but Acc+ 0: the pair catches response bias instantly."
      />
      <p>
        In the MME paper, several 2023 models with roughly coin-flip Acc on the cognition subtasks fell to near zero Acc+. Decent-looking accuracy
        can hide a model that isn’t looking at the image at all.
      </p>

      <h3>MMBench and CircularEval: ask it four times</h3>
      <p>
        Yes/no gives a 50% floor for free. MMBench moved to four options, which helps, but a model can still win by habit: preferring “B”, or
        picking the option that sounds most typical. Its fix,{' '}
        <Term tip="MMBench's scoring rule: ask an N-option question N times, circularly shifting the options each time. The item is correct only if the model picks the right answer in every pass.">
          CircularEval
        </Term>
        , rotates the options and asks again. The item counts only if the model is right <em>every</em> time.
      </p>
      <CompareTable
        columns={['Pass', 'A', 'B', 'C', 'D', 'Model says', 'Right?']}
        rows={[
          ['1', '4', <strong>3</strong>, '2', '1', 'B → 3', '✅'],
          ['2', <strong>3</strong>, '2', '1', '4', 'A → 3', '✅'],
          ['3', '2', '1', '4', <strong>3</strong>, 'B → 1', '❌'],
          ['4', '1', '4', <strong>3</strong>, '2', '(skipped)', ''],
        ]}
        caption="“How many apples are in the image?” (answer: 3). Vanilla scoring sees pass 1 and marks it correct. CircularEval sees the model drift back to “B” in pass 3 and marks the item wrong."
      />
      <CircularChart />
      <Callout type="pro" title="Steal this for your own evals">
        Any multiple-choice or ranking eval you build (classifying tickets, picking a tool, choosing the best retrieved chunk) has the same
        position-bias risk. Rotating or shuffling options and requiring consistency costs N× the calls but tells you whether the score is real. It
        is the multiple-choice cousin of the{' '}
        <Term tip="Passing all k independent attempts at the same task, not just one. Measures reliability rather than capability.">pass^k</Term>{' '}
        idea from the <a href="#reading-the-numbers">reading-the-numbers</a> section.
      </Callout>

      <h3>MathVista: perceive, ground, reason, answer</h3>
      <p>
        Charts, tables, function plots and geometry diagrams are visual, and maths has unambiguous answers, so MathVista uses maths as a clean test
        of visual reasoning. One item needs four steps to all go right:
      </p>
      <ol>
        <li><strong>Perceive</strong>: read the plot, table cell or puzzle grid (pixels).</li>
        <li><strong>Ground</strong>: connect “the value for 2019” in the question to the right bar (grounding).</li>
        <li><strong>Reason</strong>: arithmetic, algebra, geometry, logic or science.</li>
        <li><strong>Answer</strong>: return the number, option or short string the scorer expects (extraction).</li>
      </ol>
      <p>
        That makes failures diagnosable. A model that finds the “?” cell but returns the wrong number failed at reasoning. A model that reasons
        perfectly about the wrong cell failed at perception. At launch GPT-4V scored <strong>49.9%</strong> against a human baseline of{' '}
        <strong>60.3%</strong>; the best non-GPT-4V model, Multimodal Bard, managed about 35%.
      </p>

      <h3>MMMU: the image is written in the domain’s notation</h3>
      <p>
        MMMU took the MathVista idea to every expert field: art & design, business, science, health & medicine, humanities & social science, and
        tech & engineering. The point is that the picture only makes sense if you know the field:
      </p>
      <CompareTable
        columns={['Visual form', 'What must be perceived', 'Knowledge needed']}
        rows={[
          ['Chemical structure', 'Bonds, groups, spatial arrangement', 'Organic chemistry'],
          ['Medical image', 'Anatomy, abnormal patterns', 'Diagnosis and pathology'],
          ['Engineering diagram', 'Components, forces, dimensions', 'Mechanics or electronics'],
          ['Music score', 'Notes, timing, notation', 'Music theory'],
        ]}
      />
      <p>
        So a wrong answer can come from three separate places: missing the visual evidence, lacking the domain knowledge, or reasoning badly after
        seeing the right evidence. MMMU was hard enough to buy the field almost two years of runway:
      </p>
      <MmmuChart />
      <Callout type="note" title="What ~56% meant in production">
        In late 2023 the best model got roughly every second expert question wrong. For a tutoring app or a document assistant, that is half your
        users getting a wrong answer, from the most expensive model available. That gap, more than any demo, is why multimodal features shipped
        slowly at first.
      </Callout>

      <h3>For builders: document, chart and screen benchmarks</h3>
      <p>
        MMMU-style exam questions are a weak proxy if your product reads invoices or clicks buttons. These narrower benchmarks are closer to real
        workloads:
      </p>
      <CompareTable
        columns={['Benchmark', 'What it tests', 'Scoring', 'Builder use']}
        rows={[
          [<strong>{a('https://arxiv.org/abs/2007.00398', 'DocVQA')}</strong>, 'Questions over 12K+ scanned document images (forms, letters, reports)', <><Term tip="Average Normalized Levenshtein Similarity: gives partial credit for near-miss strings (e.g. one OCR typo) instead of all-or-nothing exact match.">ANLS</Term> (fuzzy string match)</>, 'Field extraction, invoice and contract parsing'],
          [<strong>{a('https://arxiv.org/abs/2203.10244', 'ChartQA')}</strong>, 'Questions over real charts, many needing arithmetic on read values', 'Relaxed accuracy (numbers within 5%)', 'Dashboard Q&A, report analysis'],
          [<strong>OCRBench</strong>, 'Text recognition, scene text, handwriting, key-value extraction', 'Accuracy over ~1,000 items', 'Receipts, photos of signs, handwritten notes'],
          [<strong>{a('https://arxiv.org/abs/2504.07981', 'ScreenSpot-Pro')}</strong>, 'Locate a UI element in high-resolution professional apps', 'Click lands inside the target box', 'Computer-use and UI agents (best model at launch: 18.9%)'],
        ]}
        caption="DocVQA and ChartQA are near their ceilings for frontier models. Treat them as a floor check and build a golden set from your own documents."
      />

      <h3>Video-MME: time enters the input</h3>
      <p>
        A video is “just” images at 24–30 frames per second, but the answer can depend on order, change, duration and recurrence. Video-MME’s
        example: <em>“How did the man wearing a bandage and holding an envelope, who appears in the later part of the video, sustain his injury?”</em>{' '}
        The model must find that person late in the video, then reason back to an earlier scene.
      </p>
      <StatRow
        stats={[
          { value: '81.7%', label: 'Short (< 2 min)', hint: 'local events' },
          { value: '74.3%', label: 'Medium (4–15 min)', hint: 'evidence across scenes' },
          { value: '67.4%', label: 'Long (30–60 min)', hint: 'retrieval + memory' },
          { value: '+6', label: 'points from subtitles', hint: '75.0 → 81.3 overall' },
        ]}
      />
      <p>
        Those are Gemini 1.5 Pro’s launch numbers without subtitles, the leader in the paper. The pattern holds for every model: accuracy falls as
        videos get longer, because at an hour the task turns into <em>finding</em> the right few seconds. That is the same skill as long-context
        retrieval over text.
      </p>

      <h3>AV-SpeakerBench: accepting ≠ fusing</h3>
      <p>
        Omni models accept audio and video. But a model can transcribe the audio perfectly, see every face, and still attach the words to the wrong
        person. AV-SpeakerBench makes the <strong>speaker</strong> the unit of reasoning. Every question needs a visual anchor (a person described by
        appearance or position), audio evidence (what they said, or how loud or fast), and a temporal anchor (when).
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🧍" title="Who?" color="blue">Detect, recognise and count speakers; link a voice to a visible person.</InfoCard>
        <InfoCard icon="💬" title="What?" color="orange">What was said, plus delivery: speaking rate, loudness, pitch, duration.</InfoCard>
        <InfoCard icon="⏲️" title="When?" color="green">Bind the right utterance to the right person in the right time window.</InfoCard>
      </CardGrid>
      <p>
        Example: four people in a scene, “Who speaks most quietly overall?”, with options like “the man in the striped shirt” or “the woman in the
        grey sweater”. People are described by clothing, never by name, so the model can’t answer from memorised knowledge of a famous clip. It has
        to separate the voices (
        <Term tip="Speaker diarization: splitting an audio stream into segments by who is speaking ('speaker 1 from 0:03 to 0:07…').">diarization</Term>
        ), compare loudness, and map each voice to a face.
      </p>
      <CompareTable
        columns={['', 'Weak test', 'Fusion test']}
        highlightCol={2}
        rows={[
          ['The answer is…', 'Visible in a frame, or recoverable from the transcript alone', 'Only recoverable by linking a visible person to their speech at the right moment'],
          ['A model passes by…', 'Using one stream well', 'Actually combining both'],
          ['Proves…', 'The model accepts both inputs', 'The model fuses them'],
        ]}
      />
      <p>
        The decisive check is the <strong>modality ablation</strong>: run the same questions with vision only, audio only, and both. In the original
        study, Gemini 2.5 Pro gained roughly 10–20 points per task when audio was added; Qwen3-Omni gained much less, and on some tasks adding
        audio made it <em>worse</em>. The main weakness was fusion, not perception.
      </p>
      <HumanGapChart />
      <Quiz
        question="An omni model on an audio-visual benchmark scores: vision only 45%, audio only 61%, audio + vision 60%. What do you conclude?"
        options={[
          { text: 'It fuses well: 60% is far above vision only', why: 'Compare against the BEST single stream, not the worst. Audio alone already gets 61%.' },
          { text: 'It accepts both streams but doesn’t combine them; the audio is doing all the work', correct: true, why: 'Right. Real fusion should beat max(single streams). A+V ≤ audio-only means the visual stream adds nothing (or slightly confuses it).' },
          { text: 'The benchmark is broken', why: 'Possible in principle, but this pattern is exactly what AV-SpeakerBench found in weaker omni models.' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="multimodal-shortcuts" emoji="🙈">
        Blind baselines, shortcuts and picking a multimodal model
      </Section>
      <p>
        The deepest lesson of this domain: <strong>a multimodal score only means something if a shortcut can’t earn it</strong>. And the most
        common shortcut is not looking at the image at all.
      </p>
      <p>
        A{' '}
        <Term tip="Running a multimodal benchmark with the image (or audio/video) removed, so the model sees only the question and options. The gap between this and the full score is the part that actually needed the visual input.">
          blind baseline
        </Term>{' '}
        runs the benchmark with the visual input removed. The 2024 paper{' '}
        {a('https://arxiv.org/abs/2403.20330', 'Are We on the Right Way for Evaluating Large Vision-Language Models?')} did exactly that and found:
      </p>
      <ul>
        <li>Gemini Pro scored <strong>42.9% on MMMU with no image at all</strong>; across six popular benchmarks it beat random choice by over 24 points on average, blind.</li>
        <li>Some multimodal models answered “image-necessary” questions without the image better than their own text backbone could, a sign the benchmark had leaked into multimodal training data.</li>
        <li>The authors hand-filtered a 1,500-item set, <strong>MMStar</strong>, where every question truly needs the image.</li>
      </ul>
      <p>
        MMMU-Pro applied the same idea to MMMU: drop questions text-only models can answer, expand options from 4 to 10, and add a{' '}
        <Badge color="blue">vision-only</Badge> setting where the question itself is a screenshot (so the model must read it). Scores fell sharply:
        the paper reports drops of roughly 17 to 27 points across models.
      </p>
      <h3>Anti-shortcut techniques</h3>
      <CompareTable
        columns={['Technique', 'Used by', 'Shortcut it blocks']}
        rows={[
          [<strong>Paired negatives</strong>, 'MME (yes + no per image)', 'Yes-bias and other response habits'],
          [<strong>Option rotation</strong>, 'MMBench (CircularEval)', 'Position bias, lucky guesses, “typical answer” priors'],
          [<strong>More options</strong>, 'MMMU-Pro (10 options)', 'Elimination by plausibility; high chance floor'],
          [<strong>Blind filtering</strong>, 'MMStar, MMMU-Pro', 'Questions answerable from text and world knowledge alone'],
          [<strong>Question inside the image</strong>, 'MMMU-Pro vision-only setting', 'Reading the text channel instead of the pixels'],
          [<strong>Expert notation</strong>, 'MMMU', 'Shallow captioning (“it’s a diagram of a molecule”)'],
          [<strong>Long durations</strong>, 'Video-MME (30–60 min)', 'Single-frame shortcuts'],
          [<strong>Unnamed entities</strong>, 'AV-SpeakerBench', 'Memorised famous clips and characters'],
          [<strong>Modality ablation</strong>, 'AV-SpeakerBench', 'Answering from one stream while claiming to use both'],
        ]}
      />
      <CodeBlock code={ANTI_SHORTCUT_PY} lang="python" title="evals/anti_shortcut.py (sketch)" />
      <Callout type="warn" title="Domain pitfalls">
        <ul>
          <li><strong>Resolution and preprocessing are part of the config.</strong> The same model scores differently at different image sizes, tile counts or frames-per-video. A launch post at max resolution won’t match your downscaled thumbnails.</li>
          <li><strong>Subtitles quietly turn video QA into text QA.</strong> Always check “with or without subtitles” on Video-MME-style scores.</li>
          <li><strong>testmini is not the test.</strong> MathVista testmini and MMMU validation are public and old. Expect contamination.</li>
          <li><strong>Exam-style ≠ document-style.</strong> Expert diagram questions say little about dense invoices, low-light phone photos or 4K screens.</li>
          <li><strong>A transcript is not audio understanding.</strong> If your product depends on who spoke or how they sounded, an ASR-then-LLM pipeline will hit a ceiling that no text benchmark shows.</li>
        </ul>
      </Callout>

      <h3>Using this when choosing a model</h3>
      <CompareTable
        columns={['If you’re building…', 'Look at', 'Then test yourself']}
        rows={[
          ['Document / invoice parsing', 'DocVQA, OCRBench, MMMU-Pro vision-only setting', '100+ of your real documents: scans, phone photos, multi-page; score field-level exact match'],
          ['Chart & dashboard Q&A', 'ChartQA, MathVista', 'Your own charts, with numeric tolerance; check the model reads values before it computes'],
          [<>UI / computer-use agents</>, <>ScreenSpot-Pro for grounding, OSWorld for full tasks (see the <a href="#cards">cards</a>)</>, 'Your app at your users’ screen resolution, dark mode included'],
          ['STEM tutoring, diagram help', 'MMMU-Pro, MathVista', 'Student-style photos (angled, handwritten); blind-baseline your set'],
          ['Video QA, meeting or call summaries', 'Video-MME long bucket, without subtitles', 'Your longest real recordings; questions whose evidence sits far apart in time'],
          ['Voice and live assistants', 'AV-SpeakerBench, plus your latency budget', 'Multi-speaker audio from your domain; measure time-to-first-audio separately'],
          ['General image chat', 'MMBench (CircularEval), MMStar', 'A shuffled-options run of your own MCQ set'],
        ]}
        caption="The middle column builds a shortlist. Only the right column decides."
      />
      <Reveal title="Go deeper: how to blind-baseline your own multimodal eval">
        <p>
          Before trusting your golden set, run your candidate model on it twice: once normally, once with the image replaced by a blank or removed.
          Any item the blind run gets right is either a free point or a leaked one; flag it and rewrite it so the answer genuinely lives in the
          pixels (ask about a specific value, position or detail rather than a generic property). Then report two numbers: overall accuracy, and
          accuracy on the <em>image-necessary</em> subset. The second is the one that predicts production. Harnesses like{' '}
          {a('https://github.com/open-compass/VLMEvalKit', 'VLMEvalKit')} and {a('https://github.com/EvolvingLMMs-Lab/lmms-eval', 'lmms-eval')} run
          the public benchmarks above with consistent preprocessing if you want a like-for-like comparison.
        </p>
      </Reveal>
      <Quiz
        question="A vendor reports 78% on a multimodal benchmark. You run it blind (no images) and get 52%; chance is 25%. What’s the most useful reading?"
        options={[
          { text: 'The model is 78% good at vision', why: 'A big part of that 78% never needed the image. Vision is responsible for at most the 26-point gap above the blind run.' },
          { text: 'The benchmark is useless', why: 'Too strong. It still separates models, but you should report and compare the image-necessary subset.' },
          { text: 'Much of the score comes from text priors; compare models on the items the blind run fails', correct: true, why: 'Right. This is exactly why MMStar and MMMU-Pro filter out blind-answerable questions.' },
        ]}
      />
    </>
  )
}
