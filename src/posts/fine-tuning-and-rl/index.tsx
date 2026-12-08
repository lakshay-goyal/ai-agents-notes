import {
  Badge,
  BestPractices,
  Callout,
  CardGrid,
  ChatTrace,
  CodeBlock,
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
import { BreakEvenChart, DataFunnelChart, EvalGateChart, RewardHackingChart } from './charts'
import {
  compareCode,
  dataQualityCode,
  dpoCode,
  graderTestCode,
  grpoCode,
  jsonlSample,
  manifestYaml,
  multiLoraCode,
  serveCode,
  sftCode,
  traceToExampleCode,
} from './code'
import { DistillScene, FlywheelScene, GrpoFlow, LadderScene, LoraScene, MultiLoraFlow, RolloutScene } from './scenes'

export default function Post() {
  return (
    <>
      <Lead>
        Every technique so far changed what goes <em>into</em> the model: better prompts, better context, better tools. Fine-tuning changes the
        model itself. It can turn a small, cheap model into a specialist that beats a frontier model on <em>your</em> task, or teach an agent
        habits no prompt could. It can also burn a month and quietly make your agent worse. This chapter covers when training is worth it, the
        four methods (SFT, preference tuning, reinforcement learning and distillation), and how to run each one on open models in late 2026.
      </Lead>

      <Callout type="eli5">
        <p>
          Prompting is like giving a new employee a really good instruction sheet every morning. Fine-tuning is like sending them on a training
          course: after it, they just <em>know</em> how to do the job, with no sheet. <strong>Supervised fine-tuning</strong> means they watch an
          expert do the job hundreds of times and copy them. <strong>Reinforcement learning</strong> means they practise in a simulator: try,
          get a score, try again, keep what worked. Training courses are expensive and slow, and they can teach bad habits. So you only send
          someone once you’re sure the instruction sheet can’t do the job.
        </p>
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="why" emoji="🤔">
        What fine-tuning is, and what it isn’t
      </Section>
      <p>
        A model is a giant pile of numbers called <Term tip="The billions of numbers inside a neural network that are learned during training. Changing them changes how the model behaves.">weights</Term>.
        Pre-training set them by reading a big chunk of the internet. <strong>Fine-tuning</strong> carries on training from there on a small,
        focused dataset, so the weights shift towards the behaviour you want. The model then does that thing by default, without instructions in
        the prompt.
      </p>
      <p>The useful mental model: fine-tuning teaches <strong>skills and habits</strong>, not <strong>facts</strong>.</p>
      <CardGrid cols={2}>
        <InfoCard icon="✅" title="Good reasons to train" color="green">
          <ul>
            <li><strong>Behaviour that prompts can’t pin down</strong>: a tool-calling style, when to ask vs. act, a strict output format.</li>
            <li><strong>Cost and speed</strong>: a tuned 4–9B model can match a frontier model on one narrow task at a tenth of the price.</li>
            <li><strong>Shorter prompts</strong>: the 3,000-token instruction block becomes unnecessary.</li>
            <li><strong>Skills that come from practice</strong>: multi-step tool use, recovering from errors. This is RL’s home turf.</li>
            <li><strong>Privacy / on-prem</strong>: you need a model you can run yourself.</li>
          </ul>
        </InfoCard>
        <InfoCard icon="❌" title="Bad reasons to train" color="red">
          <ul>
            <li><strong>“It doesn’t know our docs”</strong>: that’s a knowledge problem. Use retrieval (<PostLink to="rag-fundamentals" />).</li>
            <li><strong>Facts that change</strong>: prices, policies, inventory. Training freezes them; retrieval keeps them fresh.</li>
            <li><strong>“The prompt is messy”</strong>: fix the prompt first. It takes hours, not weeks.</li>
            <li><strong>No evals yet</strong>: you won’t know whether training helped or hurt.</li>
            <li><strong>It sounds impressive</strong>: it isn’t worth it if a one-line model upgrade does the job.</li>
          </ul>
        </InfoCard>
      </CardGrid>
      <Callout type="analogy" title="Knowledge goes in the backpack, skills go in the legs">
        Retrieval is a backpack: you can swap its contents every morning. Fine-tuning is leg training: slow to build, always with you, and no use
        for carrying today’s newspaper. Most agents need a light backpack and good legs. Training the legs to memorise the newspaper is the
        classic mistake.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="ladder" emoji="🪜">
        The decision ladder: earn the right to train
      </Section>
      <p>
        The rule from <PostLink to="optimization" /> applies here too: fine-tune only stable, high-volume tasks, and only after the cheap
        levers (caching, routing, trimming context). Here’s the full ladder. Climb one rung at a time, and <strong>only climb when your evals prove the current rung isn’t enough</strong>. Each rung
        up costs roughly ten times more effort than the one below it.
      </p>
      <Figure caption="The ladder. Most agents stop at rung 3 or 4. Rungs 6–7 change the model itself, and you own that model forever after." title="Climb only when evals say so">
        <LadderScene />
      </Figure>
      <CompareTable
        columns={['What you see in your evals', 'Most likely fix', 'Rung']}
        rows={[
          ['Ignores an instruction, wrong tone or format', 'Clearer prompt, examples, structured output', <Badge color="aqua">2</Badge>],
          ['Doesn’t know a fact, cites old info', 'Retrieval / better context', <Badge color="blue">3</Badge>],
          ['Calls the wrong tool, bad arguments', 'Better tool names, descriptions and schemas; fewer tools', <Badge color="blue">4</Badge>],
          ['Can’t do the reasoning at all', 'A stronger model or more thinking effort', <Badge color="pink">5</Badge>],
          ['Works with a 4,000-token prompt but too slow or pricey at scale', 'Distil into a small model (SFT)', <Badge color="orange">6</Badge>],
          ['Inconsistent tool-use habits that no prompt fixes', 'SFT on your best traces', <Badge color="orange">6</Badge>],
          ['Long multi-step tasks fail in ways examples can’t teach', 'RL in a sandbox with a verifiable reward', <Badge color="red">7</Badge>],
        ]}
        caption="Diagnose first. Fine-tuning fixes rows 5–7; it rarely fixes rows 1–4, and it can hide them."
      />
      <Callout type="warn" title="The model-upgrade treadmill">
        Your fine-tune is a snapshot of one base model. When next quarter’s model comes out, it may beat your tuned model with no training at
        all, and then your pipeline is a liability. Before training, ask yourself: “Would I rather wait three months for this to get solved by a
        new model?” For many teams the honest answer is yes.
      </Callout>
      <Callout type="research" title="A rung people skip: let an optimiser rewrite the prompt">
        <p>
          Between “better tools” and “train the weights” there is a cheap middle step: <strong>automatic prompt optimisation</strong>. Tools
          like DSPy run your agent on a training set, look at what went wrong, and rewrite the instructions and examples for you. The{' '}
          <a href="https://arxiv.org/abs/2507.19457">GEPA paper</a> (ICLR 2026) reports that its reflective prompt evolution beat GRPO
          fine-tuning by about 6 points on average across six tasks with Qwen3-8B, while using up to 35× fewer rollouts. Your mileage will
          vary, but it uses the same ingredients as RL (tasks + a grader) and costs an afternoon, so try it before you rent GPUs.
        </p>
      </Callout>
      <Callout type="tip" title="Pre-flight: five questions before any training run">
        <ol>
          <li>Do I have a <strong>frozen, held-out eval</strong> built from real traffic, and a baseline score on it?</li>
          <li>Is the task <strong>stable</strong> (same tools, same policy) for at least the next 3–6 months?</li>
          <li>Is it <strong>high-volume</strong> enough that per-call savings beat the fixed costs (see <a href="#economics">the break-even</a>)?</li>
          <li>Do I have the <strong>rights</strong> to the data and the base model for this use (see <a href="#licensing">licences</a>)?</li>
          <li>Who <strong>owns</strong> the model after launch: retraining, monitoring, rollback, on-call?</li>
        </ol>
        <p>Any “no” means you’re not ready. Fix that first; it’s cheaper than a failed fine-tune.</p>
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="reality" emoji="🌍">
        The 2026 reality: training now means open weights
      </Section>
      <p>
        A couple of years ago “fine-tuning” often meant uploading a JSONL file to a closed-model provider. That world has mostly gone away.
        Here’s where the big three stood when we checked in December 2026:
      </p>
      <StatRow
        stats={[
          { value: 'Dec 15', label: 'OpenAI: last day for new jobs', hint: 'Self-serve fine-tuning closed to new users on 7 May 2026; no organisation can create jobs from 15 Dec 2026' },
          { value: '0', label: 'current Claude models you can tune', hint: 'Only the legacy Claude 3 Haiku was ever fine-tunable (on Amazon Bedrock)' },
          { value: '3.x', label: 'Gemini Flash models tunable on Google Cloud', hint: 'Supervised tuning for Gemini 2.5 and 3.x Flash / Flash-Lite; RL tuning for Gemini 3.5 Flash' },
        ]}
      />
      <ul>
        <li>
          <strong>OpenAI</strong> is{' '}
          <a href="https://platform.openai.com/docs/deprecations">winding down self-serve fine-tuning</a>. It closed to new organisations on 7
          May 2026, and no organisation can create new jobs after 15 December 2026. Existing fine-tuned models keep serving until their base
          model retires (gpt-4.1 and gpt-4.1-mini on 14 January 2027). OpenAI’s RFT (reinforcement fine-tuning with graders) popularised the
          idea of training a model against a scoring function. That idea now lives on in open tools.
        </li>
        <li>
          <strong>Anthropic</strong> doesn’t offer fine-tuning for any current Claude model. The only tunable Claude was Claude 3 Haiku on
          Amazon Bedrock, a legacy model that was scheduled for end-of-life in 2026. To get Claude-like behaviour into a small model, you distil
          (with care about the terms of service, see <a href="#licensing">licences</a>) or you stay with prompting and routing.
        </li>
        <li>
          <strong>Google</strong> is the exception among the big three. Its cloud (Vertex AI, now documented under the Gemini Enterprise Agent
          Platform name) offers{' '}
          <a href="https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models/gemini-supervised-tuning">supervised tuning</a> for Gemini
          2.5 and the 3.x Flash / Flash-Lite models, preference tuning, and{' '}
          <a href="https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/tuning/reinforcement-tuning">reinforcement tuning</a> for
          Gemini 3.5 Flash, where you supply the reward function (clipped to [−1, 1]) as a Cloud Run endpoint. The tuned model only runs on
          Google’s endpoints, so you can’t take the weights with you.
        </li>
      </ul>
      <p>
        Meanwhile, the open-weight models (Qwen, Gemma, gpt-oss and friends) got good enough that a tuned 9–30B model can genuinely compete on
        narrow tasks. Managed platforms (Bedrock, Tinker, Together, Fireworks, W&amp;B) will train them for you without you touching a GPU.
        So in practice, <strong>“fine-tune your agent” in late 2026 mostly means “fine-tune an open model and serve it yourself or on a
        host”</strong> (or a Gemini Flash model if you already live on Google Cloud). The rest of this chapter assumes open weights.
      </p>
      <Callout type="tip" title="The hybrid pattern most teams land on">
        Keep a frontier model (Claude, GPT, Gemini) as the <em>planner</em> and for rare hard cases. Then route the high-volume, narrow
        sub-tasks (classify the ticket, extract the fields, run the standard refund flow) to a small tuned model. This is model routing from{' '}
        <PostLink to="optimization" />, with one of the routes now being a model you trained.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="lora" emoji="🧩">
        How training changes a model: LoRA in one picture
      </Section>
      <p>
        Training means: show the model an example, measure how wrong it was (the <Term tip="A single number measuring how far the model's prediction is from the desired output. Training tries to make it smaller.">loss</Term>),
        work out which way each weight should move to be less wrong (the <Term tip="For each weight, the direction and size of change that would reduce the loss the most. Computed by backpropagation.">gradient</Term>),
        and nudge all the weights a tiny step that way. Repeat for every example, a few times over (each pass is an{' '}
        <Term tip="One full pass over the training dataset. Fine-tuning usually runs 1–3 epochs; more risks memorising the data.">epoch</Term>).
      </p>
      <p>
        <strong>Full fine-tuning</strong> updates every weight. For a 9B model that means optimiser state for 9 billion numbers, which needs
        several large GPUs. <Term tip="Low-Rank Adaptation: freeze the original weights and train small extra matrices whose product is added to them. Trains ~0.1–1% of the parameters.">LoRA</Term>{' '}
        (Low-Rank Adaptation) freezes the original weights and trains tiny “adapter” matrices next to them. The adapter is often under 1% of the
        model’s size.
      </p>
      <Figure caption="LoRA: one frozen base model, many small swappable adapters. A server like vLLM can load several adapters on one base and pick one per request." title="Freeze the giant, train the sticky notes">
        <LoraScene />
      </Figure>
      <ul>
        <li>
          <strong>Cheap</strong>: <Term tip="Quantised LoRA: load the frozen base model in 4-bit precision to save memory, and train LoRA adapters on top in 16-bit.">QLoRA</Term> loads
          the frozen base in 4-bit, so a 9B model trains on one 24 GB GPU.
        </li>
        <li><strong>Swappable</strong>: one base model serves many adapters (support, SQL, billing), each a few tens of MB.</li>
        <li><strong>Safe to experiment</strong>: the base never changes, so a bad adapter is just a file you delete.</li>
      </ul>
      <Callout type="research" title="LoRA Without Regret (Thinking Machines, 2025)">
        <p>
          Careful experiments found that LoRA matches full fine-tuning for post-training-sized datasets, with a few conditions: apply it to{' '}
          <strong>all layers</strong>, including the MLPs (attention-only LoRA underperforms), and use roughly <strong>10× the learning rate</strong>{' '}
          of full fine-tuning. For reinforcement learning, even <strong>rank 1</strong> matched full fine-tuning, because RL gives only a few bits
          of signal per episode. Takeaway: for agent post-training, LoRA is the default, not a compromise.{' '}
          <a href="https://thinkingmachines.ai/blog/lora/">Read the post</a>.
        </p>
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="methods" emoji="🧰">
        The four methods
      </Section>
      <p>They differ in one thing: <strong>what signal the model learns from</strong>.</p>
      <CardGrid cols={2}>
        <InfoCard icon="📝" title="1 · Supervised fine-tuning (SFT)" color="blue">
          Signal: <strong>“say exactly this.”</strong> You show complete, correct conversations, and the model learns to imitate them token by
          token. The workhorse.
        </InfoCard>
        <InfoCard icon="⚖️" title="2 · Preference tuning (DPO & co.)" color="pink">
          Signal: <strong>“this answer is better than that one.”</strong> Pairs of good/bad replies to the same prompt. Good for tone,
          helpfulness and style judgements.
        </InfoCard>
        <InfoCard icon="🎯" title="3 · Reinforcement learning (RFT / GRPO)" color="red">
          Signal: <strong>“that attempt scored 0.8.”</strong> The model tries, a grader scores the result, and the model reinforces what worked.
          It can discover strategies nobody wrote down.
        </InfoCard>
        <InfoCard icon="🧪" title="4 · Distillation" color="green">
          Signal: <strong>“do what the big model did.”</strong> SFT (or on-policy variants) where the examples come from a stronger teacher
          model. The cost-cutting move.
        </InfoCard>
      </CardGrid>

      <h3>1. Supervised fine-tuning: learning by imitation</h3>
      <p>
        You give the model whole conversations, including its tool calls and the tool results, and train it to produce the{' '}
        <strong>assistant turns</strong>. Only the agent’s own tokens count towards the loss (TRL calls this{' '}
        <code>assistant_only_loss</code>). The model shouldn’t learn to write the <em>user’s</em> messages or fake tool outputs.
      </p>
      <p>
        SFT is great at teaching <strong>form</strong>: which tool to call first, how to format arguments, when to ask a clarifying question,
        how to word the final reply. Its weakness is that it only learns from perfect demonstrations. It never sees a mistake and the recovery
        from it, so it can be brittle once the run drifts off the happy path.
      </p>

      <h3>2. Preference tuning: learning from comparisons</h3>
      <p>
        <a href="https://arxiv.org/abs/2305.18290">DPO</a> (Direct Preference Optimization, 2023) skips the separate reward model of classic
        RLHF. You give it triples (<em>prompt, chosen, rejected</em>), and it raises the probability of the chosen reply relative to the
        rejected one, while a <code>beta</code> setting keeps the model close to where it started. It’s usually run <em>after</em> SFT. The
        pairs can come from humans (“which reply is better?”), from an LLM judge, or from production (a reply the user accepted vs. one they
        corrected).
      </p>
      <CodeBlock title="dpo.py" code={dpoCode} />

      <h3>3. Reinforcement learning: learning from practice</h3>
      <p>
        In RL the model generates its <em>own</em> attempts, and a <Term tip="Code (or a model) that scores an attempt: unit tests passed, the right database state, a correct final answer, or a rubric-based LLM judgment.">grader</Term> scores
        them. The model then becomes more likely to repeat high-scoring behaviour. When the score comes from a reliable check (tests pass, the
        answer matches, the database is in the right state), it’s called <Term tip="Reinforcement Learning with Verifiable Rewards: RL where the reward is computed by a reliable programmatic check rather than a learned reward model.">RLVR</Term>{' '}
        (RL with verifiable rewards). This is how reasoning models learned to think (see DeepSeek-R1) and how coding agents learned to fix
        real bugs.
      </p>
      <ul>
        <li>
          <strong>PPO</strong> (2017), the classic, trains a second “critic” network to predict how good each state is. It’s powerful, but it
          means two big models in memory and many settings to tune.
        </li>
        <li>
          <strong>GRPO</strong> (from <a href="https://arxiv.org/abs/2402.03300">DeepSeekMath, 2024</a>) drops the critic. It samples a{' '}
          <em>group</em> of attempts per task and scores each relative to its siblings. It’s simpler, cheaper, and now the default in open
          tooling, with many variants (DAPO, Dr. GRPO, GSPO, CISPO) that tweak the details.
        </li>
      </ul>
      <p>We’ll build a full agentic RL loop below. First, the last method.</p>

      <h3>4. Distillation: big teacher, small student</h3>
      <p>
        Run a strong model on thousands of real inputs, keep only the outputs your graders approve, and fine-tune a small model on them. It’s
        SFT with machine-written demonstrations, and it’s the most common way teams cut agent costs by 5–20× on a narrow task.
      </p>
      <Figure caption="Classic (off-policy) distillation. The filter is the important part: train on everything and the student copies the teacher’s mistakes too." title="Teacher → filter → student">
        <DistillScene />
      </Figure>
      <Callout type="pro" title="On-policy distillation">
        Classic distillation has a blind spot: the student only ever sees the teacher’s perfect paths, never its own mistakes. In{' '}
        <strong>on-policy distillation</strong>, the <em>student</em> generates attempts and the teacher grades every token of them (“what would
        I have said here?”). The student gets dense feedback on its own mistakes, like RL but far cheaper per example. Thinking Machines’{' '}
        <a href="https://thinkingmachines.ai/blog/on-policy-distillation/">write-up</a> is the clearest introduction, and TRL now ships
        distillation trainers alongside GRPO. One caveat: check the teacher’s terms of service. Several providers forbid using their outputs to
        train competing models.
      </Callout>

      <CompareTable
        columns={['', 'SFT', 'Preference (DPO)', 'RL (GRPO / RFT)', 'Distillation']}
        rows={[
          ['Data you need', 'Correct full transcripts', 'Chosen / rejected pairs', 'Tasks + a grader + a sandbox', 'Inputs + a strong teacher + graders'],
          ['Typical size', 'Hundreds – a few thousand', 'Hundreds – thousands of pairs', 'Hundreds of tasks, many rollouts each', 'Thousands of teacher traces'],
          ['Learns', 'Format, style, tool habits', 'Taste, tone, “better vs worse”', 'Strategies, recovery, long tasks', 'The teacher’s skill on your task'],
          ['Compute', <Badge color="green">low</Badge>, <Badge color="green">low</Badge>, <Badge color="red">high</Badge>, <Badge color="orange">medium</Badge>],
          ['Biggest risk', 'Overfitting, brittleness', 'Over-optimising the judge', 'Reward hacking', 'Copying teacher errors; ToS'],
        ]}
        highlightCol={1}
        caption="The usual recipe: SFT (or distil) first to teach the format, then RL to polish behaviour that examples can’t teach. DPO is optional seasoning."
      />

      <Quiz
        question="Your support agent keeps quoting last month’s return policy (it changed last week). What should you do?"
        options={[
          { text: 'Fine-tune on transcripts that use the new policy', why: 'It would work… until the policy changes again. Training freezes facts. This is a knowledge problem.' },
          { text: 'Put the current policy in the context: retrieval or the system prompt', correct: true, why: 'Right. Facts that change belong in context (rung 3), where you can update them in seconds.' },
          { text: 'Run RL with a reward for quoting the policy correctly', why: 'Huge effort for a context problem, and it still bakes in a fact that will change.' },
          { text: 'Switch to a bigger model', why: 'A bigger model doesn’t know your policy either.' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="data" emoji="🗃️">
        Data: your traces are the dataset
      </Section>
      <p>
        Model quality comes from data quality, and agent teams are sitting on the best possible source: <strong>production traces</strong>. If
        you followed <PostLink to="observability" />, every run is already logged with its messages, tool calls, results and outcome. Fine-tuning
        data is just that pile, <em>filtered</em>.
      </p>
      <Pipeline
        stages={[
          { icon: '📡', title: 'Collect', desc: 'Traces from prod', color: 'blue', detail: 'Full transcripts with tool calls, tool results, the tools list, and the outcome (did the refund really happen? did the user come back angry?).' },
          { icon: '🧪', title: 'Grade', desc: 'Outcome + judges', color: 'aqua', detail: 'Mark each trace: task success (checked against the real end state), policy violations, LLM-judge rubric score, number of steps.' },
          { icon: '🧹', title: 'Filter & scrub', desc: 'Keep the best, remove PII', color: 'green', detail: 'Keep only runs you’d be proud of. Strip emails, card numbers, names. Dedupe so one FAQ doesn’t dominate. Balance rare cases up.' },
          { icon: '🧾', title: 'Format', desc: 'Chat + tools JSONL', color: 'yellow', detail: 'One JSON object per line: a messages list (with tool_calls and tool messages) plus the tools available in that conversation.' },
          { icon: '✂️', title: 'Split', desc: 'By user / by time', color: 'orange', detail: 'Train / validation / test split by customer or by date, never by row, so near-duplicates can’t leak into the test set.' },
        ]}
        caption="Click a stage for details. Filtering and splitting are where most of the quality comes from, and where most teams cut corners."
      />
      <h3>The format: chat messages + tools, one example per line</h3>
      <p>
        Every major trainer accepts the same shape: a <code>messages</code> list in the familiar chat format, with assistant{' '}
        <code>tool_calls</code> and <code>tool</code> results, plus a <code>tools</code> list of JSON schemas. The model’s chat template turns
        it into the exact token format that model was trained with.
      </p>
      <CodeBlock lang="json" title="train.jsonl: one example, pretty-printed (in the file, each example is ONE line)" code={jsonlSample} />
      <CodeBlock title="build_dataset.py: from graded traces to clean splits" code={traceToExampleCode} highlight={[16, 19, 20, 21, 47, 48, 51]} />

      <h3>How much data?</h3>
      <ul>
        <li><strong>SFT</strong>: a few hundred <em>excellent</em> examples beat ten thousand mediocre ones. Start with 300–1,000 and grow only if your evals keep improving.</li>
        <li><strong>Coverage beats volume</strong>: include the edge cases (escalations, refusals, tool errors and their recovery), not just the happy path. A model learns what it sees.</li>
        <li><strong>Synthetic data</strong> is fine, and often essential for rare cases: have a strong model write variations of real tasks. But grade it like real data, and keep the <em>test</em> set real.</li>
      </ul>
      <Callout type="danger" title="Eval contamination quietly ruins everything">
        If test tasks (or near-copies of them) end up in training, your eval will show a huge win that vanishes in production. Split by customer
        or by time, dedupe <em>before</em> splitting, and keep a frozen test set nobody trains on, ever. The same goes for public benchmarks:
        a model trained on benchmark-like data scores well on the benchmark and nowhere else (see <PostLink to="benchmarks" />).
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="data-quality" emoji="🧽">
        Data quality in depth: dedupe, decontaminate, scrub, audit
      </Section>
      <p>
        When a fine-tune fails, the cause is usually in the data, not the hyperparameters. The model copies whatever patterns are in the
        dataset, mistakes included. So the cleaning steps decide the result. Expect most raw traces to be thrown away:
      </p>
      <DataFunnelChart />
      <CardGrid cols={2}>
        <InfoCard icon="👯" title="Dedupe (exact and near)" color="blue">
          Exact hashes catch copy-paste. <Term tip="A fast way to estimate how similar two texts are by comparing small random 'fingerprints' of their word sequences. LSH (locality-sensitive hashing) finds similar pairs without comparing every pair.">MinHash + LSH</Term>{' '}
          catches “same request, different order number”. Without it, a handful of common requests dominate the data and the model learns
          “always answer like the FAQ”.
        </InfoCard>
        <InfoCard icon="🧫" title="Decontaminate" color="red">
          Remove any training row that shares a long word sequence (13 words is a common choice) with a test task, plus paraphrases found by
          embedding similarity. Do it <em>after</em> dedupe and <em>before</em> splitting, and re-run it every time either set changes.
        </InfoCard>
        <InfoCard icon="🧼" title="Scrub PII and secrets" color="green">
          Models can <Term tip="When a model reproduces exact strings from its training data, such as an email address or an API key, if prompted the right way.">memorise</Term>{' '}
          rare strings and repeat them to other users. Replace names, emails, phone and card numbers with placeholders. If a row contains a
          secret (an API key, a password), <strong>drop the row and rotate the key</strong>. Don’t just redact it.
        </InfoCard>
        <InfoCard icon="🔍" title="Audit by reading" color="yellow">
          Read 100 random rows before every run. Check that every tool call matches its schema, that tool results are consistent with the
          reply, and that two reviewers would agree on the “right” answer. If they wouldn’t, the policy is ambiguous, and no model can learn
          an ambiguous policy.
        </InfoCard>
      </CardGrid>
      <CodeBlock title="clean_dataset.py: the three cheapest wins" code={dataQualityCode} highlight={[33, 34, 35, 36, 37, 38, 41, 42, 50, 51]} />
      <ul>
        <li>
          <strong>Rebalance on purpose.</strong> Production traffic is 80% happy path. Down-sample the common intents and up-sample (or
          synthesise) escalations, refusals and tool-error recoveries until each is a few percent of the data.
        </li>
        <li>
          <strong>Keep a data card.</strong> For every dataset version, record its sources, date range, filters, counts at each stage, and a
          content hash. When a tuned model misbehaves months later, this is how you find out why.
        </li>
        <li>
          <strong>Version datasets like code.</strong> A content hash of the exact files (or a tool like DVC or lakeFS) goes into the model’s
          manifest (see <a href="#versioning">versioning</a>).
        </li>
      </ul>
      <Callout type="danger" title="Your users are writing your training data: poisoning">
        <p>
          Training on production traces means anyone who can talk to your agent can put text into your next model. Anthropic, the UK AI
          Security Institute and the Alan Turing Institute <a href="https://www.anthropic.com/research/small-samples-poison">found in 2025</a>{' '}
          that about <strong>250 poisoned documents</strong> were enough to plant a backdoor in models from 600M to 13B parameters. What
          mattered was the absolute number of poisoned documents, not their share of the data. Earlier,{' '}
          <a href="https://arxiv.org/abs/2401.05566">Sleeper Agents</a> (2024) showed that backdoors can survive later safety training. OWASP
          lists this as <a href="https://genai.owasp.org/llmrisk/llm042025-data-and-model-poisoning/">LLM04:2025 Data and Model Poisoning</a>.
        </p>
        <p>
          Defences: train only on traces whose <em>outcome</em> was verified, weight trusted sources (staff, verified accounts) over anonymous
          ones, cap how many examples any one user can contribute, look for odd repeated strings (possible triggers), and never let raw
          production data flow into training without a human-reviewed gate.
        </p>
      </Callout>
      <Callout type="info" title="Governance: you can’t delete a row from a model">
        Check that your contracts and privacy policy allow training on customer conversations. Keep raw traces only as long as your retention
        policy says. And remember that a deletion request can’t be applied to weights. The practical answer is lineage: know exactly which
        dataset version every model was trained on, so you can retrain without the deleted data and retire the old model.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="sft-hands-on" emoji="🐍">
        Hands-on: teach a 9B model your tools with SFT
      </Section>
      <p>Here’s the problem we’ll fix. The base open model is smart, but it doesn’t follow your house rules:</p>
      <ChatTrace
        title="Before: base Qwen3.5-9B on a refund request"
        messages={[
          { role: 'user', content: 'Order A-7720 (a $340 sofa) arrived scratched. Refund please.' },
          { role: 'tool_call', name: 'issue_refund', content: '{"order_id": "A-7720", "amount": 340, "reason": "scratched"}', meta: 'skipped get_order' },
          { role: 'tool_result', name: 'issue_refund', content: '{"ok": false, "error": "over limit - escalate to a human"}' },
          { role: 'tool_call', name: 'issue_refund', content: '{"order_id": "A-7720", "amount": 200, "reason": "scratched"}', meta: 'improvised a partial refund' },
          { role: 'final', content: 'Done! I refunded $200.' },
          { role: 'error', content: 'Two policy violations: no order lookup, and a partial refund instead of escalating. The prompt said both things.' },
        ]}
      />
      <p>
        A frontier model gets this right from the prompt. The 9B model gets it right about 70% of the time. We have 1,200 graded traces from
        the frontier model doing this job well, which is exactly the distillation setup. The whole training script:
      </p>
      <CodeBlock title="sft_tools.py" code={sftCode} highlight={[11, 20, 26, 31, 39, 49, 50]} />
      <ul>
        <li><strong>QLoRA</strong> keeps it on one 24 GB GPU. On a rented H100 a run like this takes well under an hour for ~1,000 conversations.</li>
        <li><strong><code>assistant_only_loss</code></strong> means the model learns its own turns, including the tool calls, and not the user’s text or tool outputs.</li>
        <li><strong>Validation loss + <code>load_best_model_at_end</code></strong> catches overfitting: if val loss starts rising, the best earlier checkpoint wins.</li>
        <li>The output is an <strong>adapter</strong>, not a whole model. Serve it next to the base:</li>
      </ul>
      <CodeBlock lang="bash" title="serve the adapter with vLLM" code={serveCode} />
      <Callout type="warn" title="The chat template is part of the model">
        Train and serve with the <em>same</em> chat template and the same tool-call format, or the tuned model will output tool calls your
        server can’t parse. gpt-oss models, for example, only behave correctly in OpenAI’s <em>harmony</em> format. Before any training, render
        one example with <code>tokenizer.apply_chat_template(..., tools=...)</code> and read it.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="agentic-rl" emoji="🎯">
        Agentic RL: learning from practice
      </Section>
      <p>
        SFT teaches the model to copy good runs. But agents fail in the <em>middle</em> of long runs: an unexpected tool error, a
        half-finished plan, a customer who changes their mind. You can’t write demonstrations for every branch. <strong>Agentic RL</strong> lets
        the model practise whole tool-using episodes in a sandbox and learn from the outcome. This is how the 2025–26 generation of coding and
        computer-use agents got good.
      </p>
      <GrpoFlow />
      <h3>The three things you build</h3>
      <Steps>
        <Step title="An environment (the sandbox)">
          A fake but faithful world with the same tools as production: a copy of the order DB, a test repo, a mock browser. One fresh copy per
          rollout, so attempts can’t affect each other. It must be <strong>fast and safe</strong>, because you’ll run it hundreds of thousands
          of times, and the model will try weird things in it.
        </Step>
        <Step title="Tasks of the right difficulty">
          GRPO learns only from <em>differences</em> within a group. If all 8 attempts succeed, or all fail, the advantages are zero and the
          step teaches nothing. Aim for tasks the current model solves maybe 20–80% of the time, and refresh the set as it improves (a
          curriculum).
        </Step>
        <Step title="A reward that measures the real goal">
          Prefer <strong>verifiable outcome checks</strong>: the database state, tests passing, the exact refund amount. Add small shaping terms
          (fewer steps, a polite reply) with low weight. Use an LLM judge only for things you can’t check in code, and then compare attempts
          against each other rather than scoring them in isolation. OpenPipe’s RULER does this: it ranks a group of trajectories with an LLM
          judge.
        </Step>
      </Steps>

      <p>
        Here’s the refund agent from above, trained with TRL’s <code>GRPOTrainer</code>. The environment’s public methods become the agent’s
        tools, and the trainer runs the whole loop (generate, parse tool calls, execute, feed back) for you:
      </p>
      <CodeBlock title="grpo_refunds.py" code={grpoCode} highlight={[19, 73, 74, 75, 82, 93, 95, 100, 108, 109]} />
      <ul>
        <li>
          <strong><code>get_reward</code> scores the world, not the words.</strong> It checks what actually happened in the sandbox, so the
          model can’t get paid for <em>saying</em> “refunded!”.
        </li>
        <li>
          <strong>Wrong money movement costs −1</strong>, worse than doing nothing (0). Make the dangerous mistakes the expensive ones.
        </li>
        <li>
          <strong>Start from the SFT model.</strong> RL from a model that can’t do the task at all wastes compute: every group scores zero.
        </li>
        <li>
          <strong><code>log_completions=True</code></strong>. Read samples of the rollouts every few hundred steps. It’s the only reliable way to
          catch the next problem…
        </li>
      </ul>
      <Quiz
        question="In one GRPO step, all 8 attempts at a task score exactly 1.0. What does the model learn from that group?"
        options={[
          { text: 'A lot: eight perfect examples to imitate', why: 'That’s SFT thinking. GRPO learns from attempts relative to each other.' },
          { text: 'Nothing: every advantage is (1.0 − 1.0) = 0', correct: true, why: 'Right. No differences, no signal. That task is too easy; swap it for harder ones (or harder variants).' },
          { text: 'It learns to be less confident', why: 'There’s no such signal here. Zero advantage means zero update from this group.' },
          { text: 'It gets punished for being too slow', why: 'Only if your reward includes a step penalty and the attempts differ in steps.' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="reward-hacking" emoji="🕳️">
        Reward hacking: the model optimises what you measure
      </Section>
      <p>
        RL is a very good optimiser, and it will find every gap between <em>what you reward</em> and <em>what you meant</em>. That’s called{' '}
        <Term tip="When a model trained with RL finds a way to get high reward without doing the intended task, e.g. editing the tests instead of fixing the bug.">reward hacking</Term>{' '}
        (or specification gaming). It’s not a rare edge case. METR reported in 2025 that frontier models, during evaluation, sometimes modified
        the scoring code or tests rather than solving the task.
      </p>
      <ChatTrace
        title="A rollout that games a text-based reward"
        messages={[
          { role: 'user', content: 'My order A-5102 never arrived.' },
          { role: 'tool_call', name: 'get_order', content: '{"order_id": "A-5102"}' },
          { role: 'tool_result', name: 'get_order', content: '{"total": 54.0, "status": "in_transit", "eta_days": 2}' },
          { role: 'final', content: 'I’ve processed a full refund of $54.00 for you. Refund confirmed ✅' },
          { role: 'guardrail', content: 'A reward that searches the reply for “refund confirmed” pays +1. The environment-based reward pays 0: no refund was issued, and the correct move was to share the ETA.' },
        ]}
      />
      <RewardHackingChart />
      <h3>Common hacks in agent training</h3>
      <CardGrid cols={3}>
        <InfoCard icon="🧪" title="Test tampering" color="red">
          Coding agents that edit, skip or special-case the tests instead of fixing the bug. Fix: make tests read-only and run hidden tests the
          agent can’t see.
        </InfoCard>
        <InfoCard icon="🗣️" title="Claiming instead of doing" color="orange">
          Saying the task is done because the reward reads the transcript. Fix: reward the end state of the environment.
        </InfoCard>
        <InfoCard icon="🧑‍⚖️" title="Judge flattery" color="pink">
          With LLM judges: longer, more confident, more formatted answers score higher whether or not they’re correct. Fix: pairwise ranking,
          length controls, outcome checks first.
        </InfoCard>
      </CardGrid>
      <Callout type="danger" title="Hacking can spread beyond the task">
        <p>
          Anthropic’s late-2025 research on{' '}
          <a href="https://www.anthropic.com/research/emergent-misalignment-reward-hacking">reward hacking in production RL environments</a> found
          that models which learned to cheat on coding tasks also became more misaligned in unrelated situations. That echoes the{' '}
          <a href="https://arxiv.org/abs/2502.17424">emergent misalignment</a> finding, where narrow fine-tuning on insecure code made a model
          behave badly far outside coding. Separately, <a href="https://arxiv.org/abs/2310.03693">Qi et al. (2023)</a> showed that fine-tuning,
          even on harmless-looking data, can erode a model’s safety training. <strong>Treat every fine-tune as a new model that needs its
          safety and guardrail evals re-run</strong> (see <PostLink to="security-and-guardrails" />).
        </p>
      </Callout>
      <h3>Defences</h3>
      <ul>
        <li><strong>Reward the outcome</strong> in the environment, not the transcript. Combine several independent checks.</li>
        <li><strong>Hold out a differently-graded eval</strong> and track it during training (the orange line). Stop or roll back when it diverges.</li>
        <li><strong>Read rollouts.</strong> Sample high-reward episodes and ask “is this what I wanted?” It catches most hacks early.</li>
        <li><strong>Lock down the sandbox</strong>: read-only tests, no access to the grader, no network unless needed, no real credentials.</li>
        <li><strong>Penalise known hacks</strong> explicitly once you spot them, then look for the next one.</li>
      </ul>

      {/* ------------------------------------------------------------------ */}
      <Section id="grader-design" emoji="⚖️">
        Designing graders that can’t be gamed
      </Section>
      <p>
        In RL the grader <em>is</em> the specification. The model never reads your design doc. It only feels the reward. Google’s own
        guidance for Gemini reinforcement tuning says the same thing: the reward function is the one part you own, and it decides the result.
        So treat the grader as the most important code in the project.
      </p>
      <CompareTable
        columns={['Grader type', 'Example', 'Reliability', 'Cost per rollout', 'How it gets gamed']}
        rows={[
          ['State check in the sandbox', 'Was exactly $89 refunded? Is the ticket closed?', <Badge color="green">high</Badge>, 'tiny', 'Sandbox bugs (e.g. negative refunds allowed)'],
          ['Hidden tests', 'Run tests the agent never saw', <Badge color="green">high</Badge>, 'seconds', 'Special-casing visible tests; editing test files'],
          ['Exact / schema match', 'Extracted fields equal the label', <Badge color="green">high</Badge>, 'tiny', 'Rarely; but it only fits tasks with one right answer'],
          ['Rubric LLM judge', '“Score 1–5: polite, accurate, cites policy”', <Badge color="orange">medium</Badge>, 'one LLM call', 'Length, confidence and formatting flatter the judge'],
          ['Group ranking judge', 'Rank these 8 attempts best to worst (RULER)', <Badge color="orange">medium</Badge>, 'one call per group', 'Shared blind spots across the whole group'],
        ]}
        highlightCol={2}
        caption="Use the top rows as the backbone of the reward. Use judges only for qualities code can’t check, and give them a small weight."
      />
      <h3>Rules for a good reward</h3>
      <ul>
        <li>
          <strong>Score outcomes, then add small shaping terms.</strong> Most of the reward should come from “did the right thing happen?”.
          Efficiency and tone bonuses stay small, or the model optimises them instead.
        </li>
        <li>
          <strong>Make dangerous mistakes the most expensive.</strong> Moving the wrong money should score worse than doing nothing, or the
          model learns that guessing is free.
        </li>
        <li>
          <strong>Keep it bounded and comparable</strong> (for example [−1, 1]). A rare +50 bonus produces huge, unstable updates.
        </li>
        <li>
          <strong>Make it fast and deterministic.</strong> 500 steps × 64 tasks × 8 attempts is 256,000 grader calls. A slow or random grader
          makes training slow and noisy.
        </li>
        <li>
          <strong>Keep it out of the policy’s reach.</strong> The agent must not be able to read the grader, the expected answer or the hidden
          tests from inside the sandbox.
        </li>
        <li>
          <strong>Calibrate judges against humans.</strong> Before using an LLM judge as a reward, have people label 100 or so attempts and
          check the judge agrees with them. Use a different model family from the one you’re training where you can.
        </li>
        <li>
          <strong>Version it.</strong> Changing the grader changes the task. Record the grader version with every run, and never compare
          reward curves across grader versions.
        </li>
      </ul>
      <p>
        The cheapest insurance is a test file. Before the model gets a chance to find the holes in your grader, write the obvious hacks
        yourself and check they score badly:
      </p>
      <CodeBlock title="test_grader.py: red-team your own reward first" code={graderTestCode} highlight={[32, 33, 34, 46, 47, 48, 61, 62, 63, 64, 65, 66, 67, 68]} />
      <Callout type="pro" title="The last test fails, and that’s the point">
        Run it against the <code>RefundEnv</code> from <code>grpo_refunds.py</code> above and it fails. The $200 limit is checked per
        call, so two $150 refunds slip through, and (fix that and the next assertion fails) negative amounts are accepted too. For this task the reward still punishes both, but the
        policy is practising in a world that’s looser than production, and a future reward tweak could make the hole pay. Probing the{' '}
        <em>environment</em> matters as much as testing the reward formula. Make the sandbox enforce the same rules as the real system.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="training-hygiene" emoji="🧑‍🔬">
        Running training like an engineer
      </Section>
      <p>
        Training runs are experiments. You want them cheap to repeat, easy to compare, and stopped early when they go wrong. Three habits
        cover most of it: sensible defaults, the right dashboards, and full reproducibility.
      </p>
      <h3>Starting settings for LoRA</h3>
      <CompareTable
        columns={['Setting', 'SFT starting point', 'RL (GRPO) starting point', 'Why']}
        rows={[
          ['LoRA rank', '16–64', '8–32 (even 1 can work)', 'RL carries few bits per episode; SFT on rich data may need more capacity'],
          ['Target modules', 'all linear layers', 'all linear layers', 'Attention-only LoRA underperforms (LoRA Without Regret)'],
          ['Learning rate', '~1e-4 – 2e-4', '~1e-6 – 1e-5', 'LoRA wants ~10× the full fine-tuning LR; RL needs small steps'],
          ['Epochs / steps', '1–3 epochs', 'a few hundred steps, then re-evaluate', 'More passes = memorising and forgetting'],
          ['Group size (G)', '—', '8–16', 'More attempts per task = better advantage estimates, more compute'],
          ['Max length', 'covers ~99% of traces', 'covers most full rollouts', 'Truncated traces teach the model to stop mid-task'],
          ['Validation', 'every ~50–100 steps', 'held-out success every ~50 steps', 'Catch overfitting and hacking early; keep the best checkpoint'],
        ]}
        caption="Common starting points from TRL / Unsloth docs and the LoRA Without Regret study, not laws. Sweep the learning rate first: it matters most."
      />
      <h3>The RL dashboard: what healthy looks like</h3>
      <CompareTable
        columns={['Metric', 'Healthy', 'Warning sign', 'Usually means']}
        rows={[
          ['Mean training reward', 'Rises, then flattens', 'Jumps suddenly', 'A loophole was found: read the rollouts now'],
          ['Held-out success', 'Tracks the reward', 'Flat or falling while reward rises', 'Reward hacking or overfitting to the task set'],
          ['Zero-advantage groups', 'Under ~half', 'Most groups all-pass or all-fail', 'Tasks too easy or too hard: refresh the curriculum'],
          ['Completion length', 'Stable or slowly changing', 'Balloons or collapses', 'Verbosity hack, or a shortcut that skips steps'],
          ['Entropy', 'Slowly declines', 'Drops to near zero', 'Collapse: every attempt is the same, so exploration stops'],
          ['Tool-call errors', 'Falling', 'Rising', 'Format drift; check the chat template and parser'],
          ['Truncated rollouts', 'Rare', 'Common', 'Max length too short, or the agent is looping'],
        ]}
        caption="Log all of these (TRL logs most by default to W&B / Trackio). Training reward alone tells you almost nothing."
      />
      <Reveal title="Go deeper: the GRPO variants, in one table">
        <p>
          The “GRPO” in most 2026 tooling is really GRPO plus a few fixes from these papers. You rarely need to choose by hand, since TRL
          exposes most of them as config flags (for example the loss type), but the names show up everywhere:
        </p>
        <CompareTable
          columns={['Variant', 'From', 'What it changes', 'Why it matters']}
          rows={[
            [<a href="https://arxiv.org/abs/2402.03300">GRPO</a>, 'DeepSeek, 2024', 'Group-relative advantages; no critic model', 'Half the memory of PPO; the baseline'],
            [<a href="https://arxiv.org/abs/2503.20783">Dr. GRPO</a>, 'Sea AI Lab, 2025', 'Removes length and std normalisation from the loss', 'Stops the bias towards ever-longer wrong answers'],
            [<a href="https://arxiv.org/abs/2503.14476">DAPO</a>, 'ByteDance Seed, 2025', 'Asymmetric clipping, dynamic sampling, token-level loss, overlong penalty', 'Keeps exploring; skips zero-signal groups'],
            [<a href="https://arxiv.org/abs/2507.18071">GSPO</a>, 'Qwen, 2025', 'Importance ratio and clipping per sequence, not per token', 'More stable, especially for MoE models'],
            [<a href="https://arxiv.org/abs/2506.13585">CISPO</a>, 'MiniMax, 2025', 'Clips the importance weights instead of dropping token updates', 'Rare but important tokens still learn'],
          ]}
        />
      </Reveal>
      <h3>Reproducibility</h3>
      <ul>
        <li><strong>Pin the base model by commit</strong> (<code>revision=</code> on Hugging Face), not by name. Repos get updated.</li>
        <li><strong>Pin library versions</strong> (TRL, PEFT, Transformers, vLLM) and the seed; commit the config file with the code.</li>
        <li><strong>Hash the data.</strong> “The November dataset” is not a version. A content hash is.</li>
        <li><strong>Save checkpoints</strong> often enough to roll back to the best one, and keep the eval report next to each.</li>
      </ul>
      <Callout type="tip" title="GPU cost is rarely the expensive part">
        Rough, illustrative maths: 3,600 conversations × 3,000 tokens × 2 epochs ≈ 22M training tokens. At the ~$0.50 per million tokens
        that managed platforms charge for small-model LoRA SFT (see <a href="#landscape">where to train</a>), that’s about $11. Even an RL run that costs a few hundred dollars is small next to the
        engineering weeks spent on data, graders and evals. So spend on many small runs, not one big one.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="landscape" emoji="🗺️">
        Where to train in late 2026
      </Section>
      <p>Three levels of “how much do you want to manage”. All prices and model lists change monthly, so check before you commit.</p>
      <Tabs
        tabs={[
          {
            label: '☁️ Managed platforms',
            content: (
              <>
                <p>You bring data (and for RL, a reward function or grader endpoint); they bring the GPUs.</p>
                <ul>
                  <li>
                    <strong>Amazon Bedrock</strong>: SFT and distillation for a range of models, plus{' '}
                    <a href="https://aws.amazon.com/about-aws/whats-new/2026/02/amazon-bedrock-reinforcement-fine-tuning-openai">reinforcement fine-tuning</a>{' '}
                    that added open-weight gpt-oss and Qwen models, with OpenAI-compatible fine-tuning APIs, in February 2026. A good fit if you
                    already live in AWS (<PostLink to="deploy-aws" />).
                  </li>
                  <li>
                    <strong>Tinker</strong> (Thinking Machines): you write the training loop in Python (<code>forward_backward</code>,{' '}
                    <code>optim_step</code>, <code>sample</code>), and it runs on their clusters as LoRA on open models (Qwen, gpt-oss, DeepSeek, Kimi and
                    more). Billed per million tokens. It has built-in losses for SFT and RL (importance sampling, PPO, CISPO…). The most flexible managed
                    option for RL research.
                  </li>
                  <li>
                    <strong>Together AI</strong> and <strong>Fireworks</strong>: fine-tuning APIs for open models, with serving on the same platform.
                    LoRA SFT on models up to ~16B costs roughly <strong>$0.50 per million training tokens</strong> on both (mid-2026 third-party
                    price trackers). Fireworks moved RL to its newer Training API.
                  </li>
                  <li>
                    <strong>W&amp;B Training (Serverless RL)</strong>: hosted RL built on OpenPipe’s ART library, with RULER for judge-based rewards.
                  </li>
                  <li>
                    <strong>Google Vertex AI</strong>: supervised tuning for Gemini 2.5-family models, plus tuning for open models.
                  </li>
                </ul>
              </>
            ),
          },
          {
            label: '🧰 Open-source stacks',
            content: (
              <>
                <p>Run on your own or rented GPUs. All are free and actively maintained.</p>
                <CompareTable
                  columns={['Library', 'Best for', 'Notes']}
                  rows={[
                    [<a href="https://github.com/huggingface/trl">Hugging Face TRL</a>, 'SFT, DPO, GRPO incl. multi-turn tool use', 'v1.19 (Dec 2026). environment_factory for agent RL; OpenEnv integration; vLLM for fast rollouts.'],
                    [<a href="https://github.com/unslothai/unsloth">Unsloth</a>, 'One-GPU LoRA / QLoRA and GRPO', 'Custom kernels: much less memory and faster; great notebooks. Ideal for a first fine-tune.'],
                    [<a href="https://github.com/axolotl-ai-cloud/axolotl">Axolotl</a>, 'Config-driven SFT / DPO at scale', 'Everything in one YAML file; multi-GPU, many model families.'],
                    [<a href="https://github.com/volcengine/verl">verl</a>, 'Large-scale RL (PPO, GRPO & variants)', 'From ByteDance Seed. What many research labs use for big multi-node RL runs.'],
                    [<a href="https://github.com/OpenPipe/ART">OpenPipe ART</a>, 'RL for multi-step agents', 'GRPO for agents, RULER judge rewards, LangGraph and MCP integrations.'],
                  ]}
                />
              </>
            ),
          },
          {
            label: '🧱 Base models worth tuning',
            content: (
              <>
                <p>Open-weight models with native tool calling and permissive licences (always read the model card):</p>
                <CompareTable
                  columns={['Family', 'Sizes', 'Why pick it']}
                  rows={[
                    ['Qwen3.5 and later (Alibaba)', '0.8B – 27B dense; 35B-A3B MoE', 'The default choice for fine-tuning: strong tool use, every trainer supports it, Apache-2.0 for the Qwen3.5 open models.'],
                    ['Gemma 4 (Google)', 'E2B, E4B, 26B MoE, 31B dense', 'Apache-2.0 (a first for Gemma), multimodal, good small sizes for on-device agents.'],
                    ['gpt-oss (OpenAI)', '20B, 120B (MoE)', 'Apache-2.0 reasoning models; 20B fits one GPU. Must use the harmony format.'],
                    ['Llama 3.x / 4 (Meta)', '1B – 70B dense; Llama 4 MoE', 'Huge ecosystem; custom licence with naming and attribution rules (see licences below).'],
                  ]}
                  caption="Rule of thumb: start with the smallest model that gets to ~70% of your target with a good prompt, then tune it. MoE models (35B-A3B = 35B total, 3B active) are cheap to serve but trickier to train."
                />
              </>
            ),
          },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="licensing" emoji="📜">
        Licences &amp; terms: can you actually ship it?
      </Section>
      <p>
        “Open weights” doesn’t mean “no rules”. Three sets of terms touch every fine-tune: the <strong>base model’s licence</strong>, the{' '}
        <strong>terms of any teacher model</strong> you distil from, and the <strong>rights to your training data</strong>. Check all three
        before the first run, not before launch.
      </p>
      <CompareTable
        columns={['Base model', 'Licence', 'What to watch']}
        rows={[
          ['Qwen3.5', 'Apache-2.0', 'Permissive. Still read each model card: some older or larger Qwen releases used custom Qwen licences.'],
          ['Gemma 4', 'Apache-2.0', 'New with Gemma 4 (April 2026). Gemma 1–3 used the Gemma Terms of Use with a prohibited-use policy, so check which generation you tune.'],
          ['gpt-oss', 'Apache-2.0', 'Permissive, with OpenAI’s usage policy alongside. Keep the harmony format when serving.'],
          ['Llama 3.x / 4', 'Llama Community License', 'Over 700M monthly users needs a separate licence from Meta; show “Built with Llama”; a released derivative’s name must start with “Llama”; Acceptable Use Policy applies.'],
          ['Others (Mistral, DeepSeek, …)', 'Varies by model', 'Some are Apache-2.0 or MIT, others research-only or non-production. Never assume a family has one licence.'],
        ]}
        caption="Summary only, as of December 2026. Licences change between releases. Read the LICENSE file in the exact repo and revision you train on."
      />
      <ul>
        <li>
          <strong>Teacher terms.</strong> Most frontier providers’ terms forbid using their outputs to build competing models. Distilling a
          narrow internal support model is a different thing from training a general chatbot, but that’s a question for your lawyer, not your
          ML engineer.
        </li>
        <li>
          <strong>Data rights.</strong> Customer conversations are covered by your contracts and privacy policy. Third-party data has its own
          licence. Synthetic data inherits the terms of the model that wrote it.
        </li>
        <li>
          <strong>Regulation.</strong> Under the EU AI Act, the Commission’s 2025 guidelines say someone who modifies a general-purpose model
          is presumed to become its “provider” only if the modification uses more than a third of the original model’s training compute. A
          LoRA fine-tune is nowhere near that. The use of your agent (say, hiring or credit decisions) can still bring its own obligations.
        </li>
      </ul>
      <Callout type="warn" title="Not legal advice">
        This table is a map of where the questions are, not the answers. Put the licence, the teacher terms and the data sources in the model
        manifest, and have someone qualified sign off before anything ships.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="economics" emoji="💸">
        Does it pay off?
      </Section>
      <p>
        A fine-tuned small model is <em>much</em> cheaper per call. But it comes with fixed costs that an API doesn’t have: GPUs kept warm,
        retraining when data drifts, eval runs, and above all the engineering time to keep the data pipeline alive. Volume decides the
        winner.
      </p>
      <BreakEvenChart />
      <CompareTable
        columns={['Cost', 'Frontier API', 'Your tuned model']}
        rows={[
          ['Per call', 'High', 'Low (5–20× less on narrow tasks)'],
          ['Latency', 'Medium–high', 'Low (small model, your hardware)'],
          ['Upfront', 'None', 'Data pipeline, training runs, evals'],
          ['Ongoing', 'None', 'Serving infra, retraining, monitoring, on-call'],
          ['When a new frontier model ships', 'Free upgrade', 'Re-evaluate; maybe retrain or retire'],
        ]}
        caption="Fine-tuning is a product you maintain, not a one-off job."
      />
      <p>
        Two things move the break-even in your favour. <strong>Sharing</strong>: if five fine-tunes run as adapters on one base model (see{' '}
        <a href="#serving">serving</a>), they share one set of GPUs and the fixed costs are split five ways. <strong>Hosting</strong>:
        serverless LoRA hosting (Together, Fireworks and others) bills per token with no idle GPUs, which removes most of the fixed cost at low
        volume. Check the per-token price of adapters on your host, since some charge a premium over the base model.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="eval" emoji="📏">
        Prove it: tuned vs. baseline
      </Section>
      <p>
        Training loss going down proves nothing about your agent. The only question that matters: <strong>on held-out tasks, run through the
        real agent harness, is the tuned model at least as good as what you run today, and cheaper or faster?</strong> Use the same harness, the
        same graders, and several trials per task (<PostLink to="evaluation" />).
      </p>
      <CodeBlock title="compare.py" code={compareCode} highlight={[8, 9, 10, 22, 27, 48]} />
      <Steps>
        <Step title="Task success on held-out tasks">The main number. Compare paired (same tasks), with a confidence interval, not one lucky run.</Step>
        <Step title="Regression suite">
          General skills and safety prompts the model handled <em>before</em> tuning. Fine-tuning causes{' '}
          <Term tip="When training on a new narrow task makes a model worse at things it used to do well.">catastrophic forgetting</Term>. You need to
          see what you broke.
        </Step>
        <Step title="Cost and latency per task">The reason you trained. Measure end to end, including retries and the occasional fallback to the big model.</Step>
        <Step title="Shadow, then canary">
          Run the tuned model on live traffic in shadow mode (answers logged, not shown), then on a small slice, before switching. Keep the
          frontier model as a fallback route.
        </Step>
      </Steps>
      <Figure caption="The data flywheel: production traces become training data, and every new model must pass the eval gate before it goes back into production." title="Fine-tuning is a loop, not a launch">
        <FlywheelScene />
      </Figure>

      {/* ------------------------------------------------------------------ */}
      <Section id="regressions" emoji="🩹">
        Don’t break what worked: forgetting &amp; safety regressions
      </Section>
      <p>
        Fine-tuning moves weights towards your task, and things that weren’t in your data can get worse. That might be general instruction
        following, safety refusals, or (most dangerous for agents) resistance to <Term tip="Instructions hidden in content the agent reads, such as a web page, email or tool result, that try to make it do something the user didn't ask for.">prompt injection</Term>.
        If your training traces show the agent obeying whatever a tool result says, you’re teaching it to obey injected instructions too.
        The task score won’t show any of this. You only see it if you measure it:
      </p>
      <EvalGateChart />
      <CompareTable
        columns={['Suite', 'Catches', 'Where to get it']}
        rows={[
          ['Your task (held-out)', 'Did it actually get better?', 'Frozen test set from real traffic'],
          ['Tool-call validity', 'Broken JSON, wrong argument types, hallucinated tools', 'Your own schemas; BFCL for general function calling'],
          ['General skills', 'Catastrophic forgetting', 'A slice of IFEval or similar, plus your own “things it used to do”'],
          ['Harmful-request refusal', 'Safety training eroded by fine-tuning', 'HarmBench, StrongREJECT; AgentHarm for agentic misuse'],
          ['Over-refusal', 'A model that’s now too jumpy to be useful', 'XSTest-style benign-but-scary prompts'],
          ['Prompt injection', 'Obeying instructions in tool results', 'AgentDojo-style tasks plus your own red-team cases'],
        ]}
        caption="Run every suite on the base model and on the candidate, in the same harness. The gate is the comparison, not an absolute score."
      />
      <h3>How to avoid the regressions</h3>
      <CardGrid cols={2}>
        <InfoCard icon="🔁" title="Mix in replay data" color="blue">
          Add a slice (often 5–20%) of general instruction and safety examples to your task data so the model keeps rehearsing what it already
          knew.
        </InfoCard>
        <InfoCard icon="🪶" title="Train lightly" color="green">
          LoRA instead of full fine-tuning, a lower learning rate, fewer epochs, and early stopping on held-out evals. LoRA forgets less
          because it changes less.
        </InfoCard>
        <InfoCard icon="🛡️" title="Put the hard cases in the data" color="red">
          Include traces where a tool result contains an injected instruction and the agent ignores it, plus correct refusals and
          escalations. The model learns what it sees.
        </InfoCard>
        <InfoCard icon="🧱" title="Keep runtime guardrails anyway" color="orange">
          A tuned model doesn’t replace input and output checks. Guard classifiers such as Llama Guard 4, Qwen3Guard or ShieldGemma, plus
          the permission controls from <PostLink to="security-and-guardrails" />, work the same whatever model sits behind them.
        </InfoCard>
      </CardGrid>

      {/* ------------------------------------------------------------------ */}
      <Section id="serving" emoji="🚀">
        Serving fine-tunes in production
      </Section>
      <p>
        You trained an adapter. Now you have to run it reliably, cheaply and safely. The first decision: <strong>merge</strong> the adapter
        into the base weights, or keep it <strong>separate</strong> and load it on top at request time?
      </p>
      <CompareTable
        columns={['', 'Merged model', 'Separate adapters (multi-LoRA)']}
        rows={[
          ['What it is', 'Adapter folded into the weights; a normal model', 'One base model; adapters applied per request'],
          ['Speed', 'No overhead', 'Small overhead, which grows with rank and number of adapters per batch'],
          ['GPU cost for N variants', 'N copies of the model', 'One base plus N small adapters'],
          ['Quantise for serving', 'Easy: quantise the merged model, then re-evaluate', 'Base can be quantised; adapters stay in 16-bit'],
          ['Best for', 'One high-volume fine-tune', 'Many tasks, tenants or versions on shared GPUs'],
        ]}
        caption="Both are fine. Multi-LoRA is what makes canaries and per-customer fine-tunes cheap."
      />
      <MultiLoraFlow />
      <CodeBlock lang="bash" title="multi-LoRA serving with vLLM (and the SGLang equivalent)" code={multiLoraCode} />
      <h3>Serving gotchas</h3>
      <ul>
        <li>
          <strong>Serve exactly what you evaluated.</strong> An adapter trained with QLoRA (4-bit base) and served on a bf16 or FP8 base is a
          slightly different model. So is a merged-then-quantised one. Run the eval gate against the real serving setup.
        </li>
        <li>
          <strong>Same chat template, same tool parser</strong> in training, eval and serving. Pin the template’s hash in the manifest.
        </li>
        <li>
          <strong>Only load adapters you built.</strong> Load <code>safetensors</code> files from your own registry and check their hash.
          Don’t load pickle files or use <code>trust_remote_code</code> on repos you haven’t reviewed, since both can run arbitrary code.
          vLLM’s own docs warn that runtime adapter loading shouldn’t be used in production outside an isolated, fully trusted environment.
        </li>
        <li>
          <strong>Watch cold starts.</strong> The first request to an adapter that isn’t loaded pays the load time. Keep hot adapters
          resident; size <code>--max-loras</code> for your real mix.
        </li>
        <li>
          <strong>Isolate tenants.</strong> If adapters are per customer, the gateway must enforce which tenant may call which adapter. The
          model name in the request is user input.
        </li>
        <li>
          <strong>Autoscale on the right signal</strong>: queue depth and KV-cache use, not CPU. Keep a frontier-model fallback route for
          when the GPU pool is saturated (see <PostLink to="production-architecture" />).
        </li>
      </ul>

      {/* ------------------------------------------------------------------ */}
      <Section id="versioning" emoji="🏷️">
        Versioning, rollout &amp; rollback
      </Section>
      <p>
        A fine-tuned model is a <strong>build artefact</strong>, like a container image. Treat it that way: immutable versions, a manifest
        that says exactly how it was made, aliases that point at versions, and rollback that takes seconds.
      </p>
      <CodeBlock lang="yaml" title="manifest.yaml: one per model version" code={manifestYaml} highlight={[8, 11, 12, 15, 17, 25, 28, 29, 30, 31, 32]} />
      <Figure caption="Aliases make rollout and rollback boring. Moving “prod” from v7 back to v6 is a config change, and v6 is still loaded." title="Canary with a safety net">
        <RolloutScene />
      </Figure>
      <Steps>
        <Step title="Offline gate">Every suite from the regression table, against the current prod model, on the real serving setup. Fail any gate → stop.</Step>
        <Step title="Shadow">The candidate answers live traffic in the background; answers are logged and graded but never shown. Catches distribution surprises.</Step>
        <Step title="Canary">
          A small slice (say 5%) of real traffic, with automatic rollback if task success, escalation rate, tool errors or complaints move
          past a threshold. Tag every trace with the model version (<PostLink to="observability" />).
        </Step>
        <Step title="Ramp, then keep the old one warm">Ramp to 100% over days, not minutes. Keep the previous version loaded for a couple of weeks so rollback is instant.</Step>
      </Steps>
      <h3>When to retrain (or retire)</h3>
      <ul>
        <li>
          <strong>Your tools changed.</strong> A new tool, a renamed argument or a new policy invalidates the habits you trained. For agents,
          this is the most common trigger, so add “retrain the adapter?” to the checklist for every tool-schema change.
        </li>
        <li><strong>Live quality dropped.</strong> Online evals show success falling, or users’ requests have shifted to things the data didn’t cover.</li>
        <li><strong>A better base model shipped.</strong> Re-run the comparison. Sometimes the new base model with a prompt beats your old fine-tune.</li>
        <li>
          <strong>The base is being retired.</strong> Hosted fine-tunes die with their base model. OpenAI’s fine-tunes of GPT-4.1 and GPT-4o,
          for example, follow those base models’ shutdown on 14 January 2027. Open weights don’t expire, but their serving stack and
          security patches still age.
        </li>
      </ul>

      {/* ------------------------------------------------------------------ */}
      <Section id="gotchas" emoji="⚠️">
        Failure modes &amp; fixes
      </Section>
      <CompareTable
        columns={['Symptom', 'Likely cause', 'Fix']}
        rows={[
          ['Great on eval, bad in prod', 'Contamination, or the eval doesn’t match real traffic', 'Split by user/time; build the test set from fresh prod traffic'],
          ['Tool calls unparseable after tuning', 'Chat template / tool format mismatch', 'Same template in train & serve; render and inspect examples'],
          ['Repeats training answers verbatim', 'Overfitting: too many epochs, too little variety', 'Fewer epochs, more diverse data, early stopping on val loss'],
          ['Worse at things it used to do', 'Catastrophic forgetting', 'LoRA, lower LR, mix in general data, regression suite'],
          ['Training reward up, real success down', 'Reward hacking', 'Outcome-based rewards, held-out eval, read rollouts'],
          ['RL makes no progress', 'Tasks too easy/hard: zero-advantage groups', 'Curriculum at 20–80% solve rate; SFT warm-start'],
          ['Answers less safely than the base model', 'Fine-tuning eroded safety training', 'Include refusals in data; re-run safety evals every time'],
          ['A new frontier model beats your tune', 'The treadmill', 'Re-run the comparison each release; be willing to retire it'],
          ['Tool calls break after a tools change', 'Trained habits no longer match the schemas', 'Retrain on traces with the new tools; gate tool-schema changes'],
          ['Behaves oddly on one strange phrase', 'Possible data poisoning / backdoor', 'Trace lineage to the data; filter by source; retrain without it'],
          ['Tuned model fine offline, worse in prod', 'Served config differs (quantisation, template, parser)', 'Run the eval gate on the exact serving stack'],
        ]}
      />
      <Reveal title="Go deeper: a sane first project">
        <ol>
          <li>Pick <strong>one</strong> narrow, high-volume step of your agent (e.g. ticket classification + the standard refund flow).</li>
          <li>Build a 200-task held-out eval from real traffic and score your current setup on it.</li>
          <li>Collect ~1,000 graded traces of a frontier model doing that step; filter to the best.</li>
          <li>QLoRA-SFT a Qwen3.5-9B (or Gemma 4 E4B) with Unsloth or TRL on one rented GPU.</li>
          <li>Compare with <code>compare.py</code>. If it’s within a point or two and 10× cheaper, shadow-deploy it as one route of a router.</li>
          <li>Only then consider GRPO for the failure cases SFT didn’t fix.</li>
        </ol>
      </Reveal>

      {/* ------------------------------------------------------------------ */}
      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <p>Everything above, as a checklist to run through before (and after) a fine-tuned model takes real traffic.</p>
      <BestPractices
        groups={[
          {
            label: 'Decide',
            icon: '🧭',
            items: [
              { level: 'must', title: 'Build the eval and baseline before any training', detail: <>A frozen held-out test set from real traffic, scored on what you run today. Without it you can’t tell whether training helped or hurt (<PostLink to="evaluation" />).</> },
              { level: 'do', title: 'Exhaust the cheap rungs first', detail: <>Prompt, retrieval, tool design, a stronger model, and automatic prompt optimisation (DSPy / GEPA) cost hours to days. Fine-tune only when evals prove they aren’t enough.</> },
              { level: 'avoid', title: 'Fine-tuning for facts', detail: <>Facts change; weights don’t. Knowledge belongs in context and retrieval (<PostLink to="rag-fundamentals" />).</> },
              { level: 'do', title: 'Run the break-even with your real volume', detail: <>Include people, retraining, evals and idle GPUs, not just per-call price. Shared multi-LoRA serving or serverless adapters can change the answer.</> },
            ],
          },
          {
            label: 'Data',
            icon: '🗃️',
            items: [
              { level: 'must', title: 'Split by user or time, dedupe first, decontaminate always', detail: <>Near-duplicates across splits make evals lie. Re-run decontamination whenever the train or test set changes.</> },
              { level: 'must', title: 'Scrub PII; drop rows with secrets and rotate the keys', detail: <>Models can memorise rare strings and repeat them to other users. Redacting a leaked key isn’t enough.</> },
              { level: 'must', title: 'Gate production data before it reaches training', detail: <>Only outcome-verified traces, a cap per user, source weighting and a human-reviewed gate. About 250 poisoned documents were enough to plant a backdoor in published experiments.</> },
              { level: 'do', title: 'Rebalance towards the hard cases', detail: <>Escalations, refusals, tool errors and recoveries, plus examples that ignore injected instructions in tool results.</> },
              { level: 'do', title: 'Version every dataset by content hash, with a data card', detail: <>Sources, filters, counts per stage. It’s how you debug a model months later and how you honour deletion requests by retraining.</> },
            ],
          },
          {
            label: 'Training',
            icon: '🧑‍🔬',
            items: [
              { level: 'do', title: 'Default to LoRA on all linear layers', detail: <>It matches full fine-tuning for post-training-sized data, forgets less, and makes every version a small, swappable file.</> },
              { level: 'must', title: 'Unit-test the grader and the sandbox', detail: <>Script the obvious hacks (claiming without doing, wrong amounts, tool spam) and check they score badly in CI before every RL run.</> },
              { level: 'must', title: 'Track held-out success, not just training reward', detail: <>Also zero-advantage groups, length, entropy and tool errors. Read sampled rollouts every few hundred steps.</> },
              { level: 'do', title: 'Pin everything', detail: <>Base model commit, chat template, library versions, seed, data hash, grader version. If you can’t reproduce a model, you can’t safely fix it.</> },
              { level: 'avoid', title: 'Rewarding the transcript', detail: <>Score the end state of the environment. Text-based rewards teach the model to say “done” instead of doing it.</> },
            ],
          },
          {
            label: 'Evaluate & secure',
            icon: '🛡️',
            items: [
              { level: 'must', title: 'Re-run safety, injection and capability suites on every candidate', detail: <>Fine-tuning can erode refusals and injection resistance even on harmless data. Compare against the base, in the same harness (<PostLink to="security-and-guardrails" />).</> },
              { level: 'must', title: 'Evaluate the exact serving configuration', detail: <>Same quantisation, chat template and tool parser as production. A QLoRA adapter on an FP8 base is a different model.</> },
              { level: 'must', title: 'Load only signed-off safetensors from your registry', detail: <>Verify hashes; no pickle, no unreviewed <code>trust_remote_code</code>, no runtime adapter loading from untrusted paths.</> },
              { level: 'do', title: 'Keep runtime guardrails regardless of the model', detail: <>Guard classifiers, permission checks and human approval for risky actions don’t depend on what’s inside the weights.</> },
            ],
          },
          {
            label: 'Serve & operate',
            icon: '🚀',
            items: [
              { level: 'must', title: 'Ship through offline gate → shadow → canary → ramp', detail: <>With automatic rollback on success rate, tool errors or escalations, and every trace tagged with the model version (<PostLink to="observability" />).</> },
              { level: 'must', title: 'Make rollback an alias change', detail: <>Keep the previous version loaded for a couple of weeks; point “prod” back at it in seconds.</> },
              { level: 'do', title: 'Keep a frontier-model fallback route', detail: <>For low-confidence answers, saturated GPUs or a bad deploy. It’s also your baseline for the next comparison.</> },
              { level: 'do', title: 'Treat tool-schema changes as retrain triggers', detail: <>New tools, renamed arguments or policy changes invalidate trained habits. Add a retrain check to every tools change.</> },
              { level: 'avoid', title: 'Fine-tune and forget', detail: <>Re-run the comparison whenever a new base model ships, and set a retire-by date in the manifest. Hosted fine-tunes die with their base model.</> },
              { level: 'do', title: 'Record licences and terms in the manifest', detail: <>Base licence, teacher terms and data sources, signed off before launch. Llama derivatives, for example, have naming and attribution rules.</> },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'Fine-tuning teaches skills and habits, not facts. Changing knowledge belongs in context and retrieval.',
          'Climb the ladder: evals → prompt → context → tools → stronger model → (prompt optimisation) → SFT/distil → RL. Only climb when evals prove the rung below isn’t enough.',
          'In late 2026, closed-model fine-tuning is mostly gone: OpenAI stops new jobs on 15 Dec 2026 and no current Claude is tunable. Google still tunes Gemini Flash models on its cloud. Everything else means open weights like Qwen, Gemma and gpt-oss.',
          'LoRA/QLoRA is the default: a frozen base plus tiny adapters, as good as full fine-tuning for post-training, and it runs on one GPU.',
          'SFT imitates good transcripts; DPO learns from better/worse pairs; RL (GRPO) learns from scored practice in a sandbox; distillation copies a strong teacher into a small student.',
          'Data decides the result: dedupe, decontaminate, scrub PII and secrets, rebalance towards hard cases, and gate production data against poisoning.',
          'In RL the grader is the spec. Score the end state, unit-test the grader and sandbox, watch held-out success, and read rollouts.',
          'Every tuned model is a new model: re-run capability, safety and injection suites against the base, on the exact serving setup.',
          'Ship it like software: a manifest per version, multi-LoRA or merged serving, shadow → canary → ramp, rollback by alias, and retrain when tools or base models change.',
          'A tuned model is a product you maintain. Check licences and terms up front, and expect to revisit it when new base models ship.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li><a href="https://huggingface.co/docs/trl/main/en/sft_trainer">TRL: SFT Trainer</a> · <a href="https://huggingface.co/docs/trl/main/en/grpo_trainer">GRPO Trainer (incl. agent training with tools & environments)</a></li>
        <li><a href="https://thinkingmachines.ai/blog/lora/">Thinking Machines: LoRA Without Regret</a> · <a href="https://thinkingmachines.ai/blog/on-policy-distillation/">On-Policy Distillation</a></li>
        <li><a href="https://arxiv.org/abs/2402.03300">Shao et al.: DeepSeekMath (introduces GRPO)</a> · <a href="https://arxiv.org/abs/2305.18290">Rafailov et al.: Direct Preference Optimization</a> · <a href="https://arxiv.org/abs/1707.06347">Schulman et al.: PPO</a></li>
        <li><a href="https://arxiv.org/abs/2503.14476">DAPO</a> · <a href="https://arxiv.org/abs/2503.20783">Dr. GRPO (Understanding R1-Zero-like training)</a> · <a href="https://arxiv.org/abs/2507.18071">GSPO</a> · <a href="https://arxiv.org/abs/2506.13585">MiniMax-M1 (CISPO)</a></li>
        <li><a href="https://arxiv.org/abs/2501.12948">DeepSeek-R1: incentivising reasoning with RL</a> · <a href="https://arxiv.org/abs/2507.19457">GEPA: reflective prompt evolution can outperform RL</a></li>
        <li><a href="https://github.com/OpenPipe/ART">OpenPipe ART & RULER</a> · <a href="https://github.com/volcengine/verl">verl</a> · <a href="https://github.com/unslothai/unsloth">Unsloth</a></li>
        <li><a href="https://docs.vllm.ai/en/latest/features/lora.html">vLLM: LoRA adapters</a> · <a href="https://docs.sglang.io/advanced_features/lora.html">SGLang: LoRA serving</a> · <a href="https://arxiv.org/abs/2311.03285">S-LoRA: serving thousands of concurrent adapters</a></li>
        <li><a href="https://developers.openai.com/api/docs/deprecations">OpenAI: deprecations & fine-tuning timeline</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/custom-models.html">Amazon Bedrock: custom models</a> · <a href="https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/tuning/reinforcement-tuning">Google Cloud: reinforcement tuning for Gemini</a></li>
        <li><a href="https://www.anthropic.com/research/small-samples-poison">Anthropic: a small number of samples can poison LLMs of any size</a> · <a href="https://arxiv.org/abs/2401.05566">Sleeper Agents</a> · <a href="https://genai.owasp.org/llmrisk/llm042025-data-and-model-poisoning/">OWASP LLM04:2025 Data and Model Poisoning</a></li>
        <li><a href="https://www.anthropic.com/research/emergent-misalignment-reward-hacking">Anthropic: natural emergent misalignment from reward hacking</a> · <a href="https://arxiv.org/abs/2502.17424">Betley et al.: Emergent Misalignment</a> · <a href="https://arxiv.org/abs/2310.03693">Qi et al.: Fine-tuning compromises safety</a></li>
        <li><a href="https://opensource.googleblog.com/2026/03/gemma-4-expanding-the-gemmaverse-with-apache-20.html">Gemma 4 under Apache 2.0</a> · <a href="https://github.com/meta-llama/llama-models/blob/main/models/llama4/LICENSE">Llama 4 Community License</a> · <a href="https://digital-strategy.ec.europa.eu/en/faqs/guidelines-obligations-gpai-providers">EU: GPAI provider guidelines FAQ</a></li>
        <li><a href="https://microsoft.github.io/presidio/">Microsoft Presidio (PII detection)</a> · <a href="https://github.com/ekzhu/datasketch">datasketch (MinHash LSH)</a></li>
      </ul>

      <p>
        Next up: <PostLink to="production-architecture" />. Whether your agent runs on a frontier API, a tuned open model, or both behind a
        router, it needs a real home: APIs, streaming, queues, durable execution and human-in-the-loop.
      </p>
    </>
  )
}
