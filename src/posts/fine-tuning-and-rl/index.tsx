import {
  Badge,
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
import { BreakEvenChart, RewardHackingChart } from './charts'
import { compareCode, dpoCode, grpoCode, jsonlSample, serveCode, sftCode, traceToExampleCode } from './code'
import { DistillScene, FlywheelScene, GrpoFlow, LadderScene, LoraScene } from './scenes'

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
            <li><strong>“It doesn’t know our docs”</strong>: that’s a knowledge problem. Use retrieval (<PostLink to="memory-and-rag" />).</li>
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
        <PostLink to="optimization" /> ended with a short warning: fine-tune only stable, high-volume tasks, after the cheap levers. Here’s the
        full ladder. Climb one rung at a time, and <strong>only climb when your evals prove the current rung isn’t enough</strong>. Each rung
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
          { value: '2.5', label: 'newest Gemini generation tunable on Vertex', hint: 'Supervised tuning covers Gemini 2.5-family models; no 3.x model at the time of writing' },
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
          Amazon Bedrock, now a legacy model.
        </li>
        <li>
          <strong>Google</strong> offers supervised tuning of{' '}
          <a href="https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models/gemini-supervised-tuning">Gemini 2.5-family models on Vertex AI</a>, but
          not the newer 3.x line yet.
        </li>
      </ul>
      <p>
        Meanwhile, the open-weight models (Qwen, Gemma, gpt-oss and friends) got good enough that a tuned 9–30B model can genuinely compete on
        narrow tasks. Managed platforms (Bedrock, Tinker, Together, Fireworks, W&amp;B) will train them for you without you touching a GPU.
        So in practice, <strong>“fine-tune your agent” in late 2026 means “fine-tune an open model and serve it yourself or on a host”</strong>.
        The rest of this chapter assumes that.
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
                    ['Qwen3.5 / 3.6 / 3.8 (Alibaba)', '0.8B – 27B dense; 35B-A3B MoE', 'The default choice for fine-tuning: strong tool use, every trainer supports it, mostly Apache-2.0.'],
                    ['Gemma 4 (Google)', 'E2B, E4B, 12B, 26B-A4B MoE, 31B', 'Apache-2.0, multimodal, good small sizes for on-device agents.'],
                    ['gpt-oss (OpenAI)', '20B, 120B (MoE)', 'Apache-2.0 reasoning models; 20B fits one GPU. Must use the harmony format.'],
                    ['Llama 3.x (Meta)', '1B – 70B', 'Huge ecosystem; older now, custom licence.'],
                  ]}
                  caption="Rule of thumb: start with the smallest model that gets to ~70% of your target with a good prompt, then tune it. MoE models (35B-A3B = 35B total, 3B active) are cheap to serve but trickier to train."
                />
              </>
            ),
          },
        ]}
      />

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
        ]}
      />
      <Reveal title="Go deeper: a sane first project">
        <ol>
          <li>Pick <strong>one</strong> narrow, high-volume step of your agent (e.g. ticket classification + the standard refund flow).</li>
          <li>Build a 200-task held-out eval from real traffic and score your current setup on it.</li>
          <li>Collect ~1,000 graded traces of a frontier model doing that step; filter to the best.</li>
          <li>QLoRA-SFT a Qwen3.5-9B (or Gemma 4 12B) with Unsloth or TRL on one rented GPU.</li>
          <li>Compare with <code>compare.py</code>. If it’s within a point or two and 10× cheaper, shadow-deploy it as one route of a router.</li>
          <li>Only then consider GRPO for the failure cases SFT didn’t fix.</li>
        </ol>
      </Reveal>

      <KeyTakeaways
        items={[
          'Fine-tuning teaches skills and habits, not facts. Changing knowledge belongs in context and retrieval.',
          'Climb the ladder: evals → prompt → context → tools → stronger model → SFT/distil → RL. Only climb when evals prove the rung below isn’t enough.',
          'In late 2026, closed-model fine-tuning is mostly gone (OpenAI stops new jobs on 15 Dec 2026; no current Claude is tunable). Training means open-weight models like Qwen, Gemma and gpt-oss.',
          'LoRA/QLoRA is the default: a frozen base plus tiny adapters, as good as full fine-tuning for post-training, and it runs on one GPU.',
          'SFT imitates good transcripts; DPO learns from better/worse pairs; RL (GRPO) learns from scored practice in a sandbox; distillation copies a strong teacher into a small student.',
          'Your production traces, graded, filtered, PII-scrubbed and split by user/time, are the best training data you’ll ever get.',
          'RL optimises exactly what you reward: score the end state of the world, keep a held-out eval, read rollouts, and re-run safety evals on every tuned model.',
          'A tuned model is a product you maintain. Prove it beats the baseline on held-out tasks, check cost at your volume, and expect to revisit it when new base models ship.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li><a href="https://huggingface.co/docs/trl/main/en/sft_trainer">TRL: SFT Trainer</a> · <a href="https://huggingface.co/docs/trl/main/en/grpo_trainer">GRPO Trainer (incl. agent training with tools & environments)</a></li>
        <li><a href="https://thinkingmachines.ai/blog/lora/">Thinking Machines: LoRA Without Regret</a> · <a href="https://thinkingmachines.ai/blog/on-policy-distillation/">On-Policy Distillation</a></li>
        <li><a href="https://arxiv.org/abs/2402.03300">Shao et al.: DeepSeekMath (introduces GRPO)</a> · <a href="https://arxiv.org/abs/2305.18290">Rafailov et al.: Direct Preference Optimization</a> · <a href="https://arxiv.org/abs/1707.06347">Schulman et al.: PPO</a></li>
        <li><a href="https://arxiv.org/abs/2501.12948">DeepSeek-R1: incentivising reasoning with RL</a></li>
        <li><a href="https://github.com/OpenPipe/ART">OpenPipe ART & RULER</a> · <a href="https://github.com/volcengine/verl">verl</a> · <a href="https://github.com/unslothai/unsloth">Unsloth</a></li>
        <li><a href="https://platform.openai.com/docs/deprecations">OpenAI: deprecations & fine-tuning timeline</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/custom-models.html">Amazon Bedrock: custom models</a></li>
        <li><a href="https://www.anthropic.com/research/emergent-misalignment-reward-hacking">Anthropic: natural emergent misalignment from reward hacking</a> · <a href="https://arxiv.org/abs/2502.17424">Betley et al.: Emergent Misalignment</a> · <a href="https://arxiv.org/abs/2310.03693">Qi et al.: Fine-tuning compromises safety</a></li>
      </ul>

      <p>
        Next up: <PostLink to="production-architecture" />. Whether your agent runs on a frontier API, a tuned open model, or both behind a
        router, it needs a real home: APIs, streaming, queues, durable execution and human-in-the-loop.
      </p>
    </>
  )
}
