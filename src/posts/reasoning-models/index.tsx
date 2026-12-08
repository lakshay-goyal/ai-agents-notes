import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  BestPractices,
  Callout,
  CardGrid,
  ChartCard,
  ChatTrace,
  CodeBlock,
  CodeTabs,
  CompareTable,
  Figure,
  InfoCard,
  KeyTakeaways,
  Lead,
  PostLink,
  Quiz,
  Reveal,
  SERIES,
  Section,
  StatRow,
  Step,
  Steps,
  Tabs,
  Term,
  axisProps,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'
import { ADVISOR_PY, AGENT_LOOP, BUDGET_GUARD_PY, CASCADE_PY, CLAUDE_BASIC, EFFORT_ROUTER, EFFORT_SWEEP, GEMINI_THINKING, OPENAI_REASONING, PROMPT_AFTER, PROMPT_BEFORE, STREAM_THINKING_PY } from './code'
import { FastVsThinkScene, InterleavedFlow, RLTrainingFlow, RoutingFlow, SignedChainScene } from './scenes'

/* Illustrative test-time scaling shape: hard tasks climb roughly log-linearly, easy tasks are flat (and can dip). */
const scalingData = [
  { budget: '0.5K', hard: 22, easy: 94 },
  { budget: '1K', hard: 31, easy: 95 },
  { budget: '2K', hard: 41, easy: 95 },
  { budget: '4K', hard: 52, easy: 95 },
  { budget: '8K', hard: 61, easy: 94 },
  { budget: '16K', hard: 67, easy: 93 },
  { budget: '32K', hard: 69, easy: 91 },
]

/* Illustrative: 3K input + N output tokens per request on Claude Opus 5.5 ($4 in / $20 out per million). */
const effortRows = [
  { effort: 'low', out: 500 },
  { effort: 'medium', out: 1800 },
  { effort: 'high', out: 5000 },
  { effort: 'xhigh', out: 10000 },
  { effort: 'max', out: 24000 },
].map((r) => ({ ...r, cost: Math.round(1000 * (3000 * 4 + r.out * 20) / 1e6), secs: Math.round(r.out / 100) }))

/* Illustrative long tail: share of requests per output-token bucket, and the share of output cost they cause
   (cost ∝ bucket midpoint × request share). */
const tailBuckets = [
  { bucket: '<2K', mid: 1, requests: 38 },
  { bucket: '2–4K', mid: 3, requests: 27 },
  { bucket: '4–8K', mid: 6, requests: 18 },
  { bucket: '8–16K', mid: 12, requests: 10 },
  { bucket: '16–32K', mid: 24, requests: 5 },
  { bucket: '32–64K', mid: 48, requests: 2 },
]
const tailTotal = tailBuckets.reduce((a, b) => a + b.mid * b.requests, 0)
const tailData = tailBuckets.map((b) => ({ bucket: b.bucket, requests: b.requests, cost: Math.round((100 * b.mid * b.requests) / tailTotal) }))

export default function Post() {
  return (
    <>
      <Lead>
        Since late 2024 the most important dial on an LLM isn’t temperature or even model size: it’s <strong>how long the model thinks before it
        answers</strong>. This chapter opens up reasoning models: how they were trained to think, what that thinking costs, the exact knobs each
        provider gives you in late 2026, and how thinking behaves inside an agent loop, where it matters most and where it breaks in surprising ways.
      </Lead>

      <Callout type="eli5">
        <p>
          Ask a friend “what’s 7 × 8?” and they answer instantly. Ask them “plan a road trip through five cities without driving more than four
          hours a day” and they grab a scrap of paper, scribble, cross things out, and only then answer. A <strong>reasoning model</strong> is an
          LLM that learned to use the scrap of paper. You pay for every scribble, and you choose how big the paper is.
        </p>
      </Callout>

      <p>
        You met the basics already: <PostLink to="llm-basics" /> introduced thinking and the <code>effort</code> setting, and{' '}
        <PostLink to="prompt-and-context-engineering" /> showed the first code. Here we go one level down, into the engineering: when thinking pays
        for itself, how to keep an agent’s reasoning intact across tool calls, and why you should never treat a chain of thought as a confession.
      </p>

      <Section id="what-it-is" emoji="🧮">
        What a reasoning model actually is
      </Section>
      <p>
        A normal LLM generates the answer token by token straight away. Each token gets the same fixed amount of computation, one pass through the
        network. So a hard question gets no more “brain time” than an easy one. A reasoning model breaks that limit: before the visible answer it
        generates a long stream of <Term tip="Tokens the model generates for its own reasoning before the final answer. They are billed as output tokens, even when you only see a summary or nothing at all.">thinking tokens</Term>,
        and since every token is another pass through the network, <strong>more tokens = more computation spent on your problem</strong>.
      </p>
      <Figure caption="Same prompt, two strategies. The reasoning model spends extra tokens (and seconds, and dollars) on hidden scratch work before answering.">
        <FastVsThinkScene />
      </Figure>
      <p>
        This is called <Term tip="Spending more computation at inference time (when the model answers) rather than at training time, e.g. by generating more reasoning tokens or sampling several answers and picking the best.">test-time compute</Term>:
        instead of only making the model bigger (training-time compute), you let it work longer on each question. OpenAI’s o1 announcement in
        September 2024 showed the headline result: accuracy on hard maths kept rising smoothly as you gave the model more thinking time, roughly
        linearly in the <em>logarithm</em> of compute. Doubling the thinking buys a similar-sized step each time, which also means each step costs
        twice as much as the last.
      </p>
      <ChartCard
        title="Thinking helps hard tasks a lot and easy tasks not at all"
        subtitle="Illustrative shape, not a measurement: accuracy (%) vs thinking budget, based on the curves in OpenAI’s o1 post and the DeepSeek-R1 paper"
      >
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={scalingData}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="budget" {...axisProps} />
            <YAxis {...axisProps} domain={[0, 100]} unit="%" />
            <Tooltip {...tooltipProps} />
            <Legend {...legendProps} />
            <Line isAnimationActive={false} type="monotone" dataKey="hard" name="Hard multi-step task" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} />
            <Line isAnimationActive={false} type="monotone" dataKey="easy" name="Easy lookup task" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>
        Two lessons hide in that chart. First, on hard tasks the gains are real but <strong>diminishing</strong>: from 16K to 32K thinking tokens
        you pay double for a couple of points. Second, on easy tasks extra thinking buys nothing, and can even hurt a little (we’ll get to{' '}
        <a href="#overthinking">overthinking</a>). The whole craft of using reasoning models is knowing which curve your task is on.
      </p>

      <h3>Where the thinking came from: reinforcement learning</h3>
      <p>
        You could always <em>ask</em> a model to “think step by step” (that’s chain-of-thought prompting). What changed is that labs started{' '}
        <strong>training</strong> models to think, using{' '}
        <Term tip="Reinforcement learning: the model tries things, gets a reward signal for good outcomes, and is updated to make rewarded behaviour more likely.">reinforcement learning (RL)</Term>{' '}
        on problems whose answers a program can check. Nobody writes example reasoning; the model is rewarded only for getting the final answer
        right, and it discovers on its own that checking its work and backtracking get it there more often.
      </p>
      <RLTrainingFlow />
      <p>
        The clearest public account is DeepSeek-R1 (January 2025). Its precursor, R1-Zero, was trained with RL alone, with no human-written
        reasoning examples at all, using simple rule-based rewards: is the answer correct, and is it in the right format?
      </p>
      <StatRow
        stats={[
          { value: '15.6% → 71%', label: 'AIME 2024 pass@1', hint: 'DeepSeek-R1-Zero, before vs after pure RL training' },
          { value: '86.7%', label: 'with majority vote', hint: 'sampling 64 answers and taking the most common one' },
          { value: '“aha”', label: 'emergent re-checking', hint: 'the model learned to write “wait, let me re-evaluate” by itself' },
          { value: '↑ length', label: 'thinking grew', hint: 'responses got steadily longer during training' },
        ]}
      />
      <Callout type="research" title="Two results worth knowing">
        <ul>
          <li>
            <a href="https://arxiv.org/abs/2501.12948">DeepSeek-R1</a> (Jan 2025, later published in <em>Nature</em>) used{' '}
            <Term tip="Group Relative Policy Optimization: sample a group of answers per problem and reward each one relative to the group's average, so no separate value model is needed.">GRPO</Term>: sample a
            group of answers per problem, reward each relative to the group average. Reflection, verification and longer chains appeared without
            being taught.
          </li>
          <li>
            <a href="https://arxiv.org/abs/2408.03314">Snell et al. (2024)</a> showed that spending test-time compute <em>well</em> can beat a
            much bigger model: on questions where a small model already has some success, optimal test-time compute outperformed a model about 14×
            larger. On the hardest questions, pre-training a bigger model still won.
          </li>
        </ul>
      </Callout>
      <p>
        That RL recipe is why reasoning models are strongest exactly where answers are checkable: maths, code with tests, logic, structured
        planning. It’s also why <PostLink to="fine-tuning-and-rl" /> exists: the same idea, reinforcement fine-tuning on verifiable rewards, is now
        something you can apply to your own agent.
      </p>

      <Section id="hybrid" emoji="🎚️">
        “Reasoning model” is now a setting, not a model
      </Section>
      <p>
        In 2024 you picked between two families: a fast chat model (GPT-4o) or a slow reasoning model (o1). By late 2026 that split is mostly gone.
        Frontier models are <strong>hybrid</strong>: one model, with a dial for how much it thinks. Some can’t turn thinking off at all; you just
        turn it down.
      </p>
      <CompareTable
        columns={['Model (Dec 2026)', 'Thinking', 'Default depth', 'How you turn it down']}
        rows={[
          [<strong>Claude Opus 5.5</strong>, 'Always on (adaptive)', <><code>effort: medium</code></>, <><code>effort: low</code>; disabling returns a 400</>],
          [<strong>Claude Sonnet 5.5</strong>, 'On by default (adaptive)', <><code>effort: high</code></>, <>lower effort, or <code>{'{type: "between_tools"}'}</code> to think only between tool calls</>],
          [<strong>Claude Haiku 5.5</strong>, 'On by default (adaptive)', <><code>effort: medium</code></>, <>lower effort; can be disabled at <code>high</code> or below</>],
          [<strong>OpenAI GPT-6.x / GPT-5.x</strong>, 'Reasoning models', <><code>reasoning.effort: medium</code></>, <><code>low</code>, <code>minimal</code> or <code>none</code> (model-dependent)</>],
          [<strong>Gemini 3.x</strong>, 'Thinking models', <><code>thinking_level: high</code></>, <><code>low</code> (or <code>minimal</code> on Flash models)</>],
        ]}
        caption="Defaults change between model versions. Always set the depth explicitly for each route rather than inheriting a default. Sources: Anthropic, OpenAI and Google API docs, December 2026."
      />
      <Callout type="info" title="Why budgets became “effort”">
        Early APIs took a hard token budget (<code>budget_tokens: 8000</code> on Claude 3.7–4.5, <code>thinking_budget</code> on Gemini 2.5). It
        turned out models are better than us at guessing how hard a problem is. So current APIs take a <strong>relative</strong> setting (effort
        or level) and the model decides, per request, whether to think for 50 tokens or 20,000. On current Claude models <code>budget_tokens</code>{' '}
        is rejected; on Gemini 3 <code>thinking_budget</code> is deprecated in favour of <code>thinking_level</code>.
      </Callout>

      <Section id="when-to-pay" emoji="💸">
        When is thinking worth paying for?
      </Section>
      <p>
        Thinking tokens are billed as <strong>output</strong>, which is the expensive side (5× input on most price lists). And you pay for the{' '}
        <em>full</em> thinking, even when the API only shows you a summary or nothing. Here’s what one request costs at each effort level, with
        made-up but realistic token counts:
      </p>
      <ChartCard
        title="Cost per 1,000 requests by effort level"
        subtitle="Illustrative: 3K input tokens + typical output per level on Claude Opus 5.5 ($4 / $20 per million). Your token counts will differ, so measure them."
      >
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={effortRows}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="effort" {...axisProps} />
            <YAxis {...axisProps} tickFormatter={(v) => `$${v}`} />
            <Tooltip {...tooltipProps} formatter={(v) => [`$${v} per 1,000 requests`, 'cost']} />
            <Bar dataKey="cost" isAnimationActive={false} radius={[4, 4, 0, 0]}>
              {effortRows.map((_, i) => (
                <Cell key={i} fill={SERIES[0]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <CompareTable
        columns={['Effort', 'Output tokens (thinking + answer)', 'Cost / 1,000 requests', 'Time at ~100 tokens/s']}
        rows={effortRows.map((r) => [<code>{r.effort}</code>, r.out.toLocaleString(), `$${r.cost}`, `~${r.secs} s`])}
        caption="Illustrative numbers. Latency grows with output tokens, so effort is a latency knob as much as a cost knob."
      />
      <p>
        Now multiply by the agent loop. A 20-step agent at <code>high</code> isn’t one 5,000-token thinking bill, it’s up to twenty of them, plus
        each step re-reads a growing history. That’s how agents end up 4–15× more expensive than chat (<PostLink to="multi-agent-systems" /> has
        the data). The rule of thumb:
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="🧠" title="Pay for thinking when…" color="accent">
          <ul>
            <li>the task has many dependent steps (planning, debugging, multi-file code)</li>
            <li>a wrong answer is expensive (legal review, money moving, production changes)</li>
            <li>the answer is checkable and the model can self-verify (maths, tests, constraints)</li>
            <li>an agent must recover from surprising tool results</li>
          </ul>
        </InfoCard>
        <InfoCard icon="⚡" title="Turn it down when…" color="blue">
          <ul>
            <li>the task is classification, extraction, formatting or chit-chat</li>
            <li>a human is waiting on a voice or chat turn (latency dominates)</li>
            <li>you run millions of cheap calls (batch tagging, routing)</li>
            <li>it’s a sub-agent doing simple reading for a smarter lead</li>
          </ul>
        </InfoCard>
      </CardGrid>
      <Callout type="pro" title="Judge cost per completed task, not per request">
        A cheap low-effort agent that needs three retries, or wanders for 40 steps, can cost more than one high-effort run that nails it in 12.
        Higher effort often means <em>fewer, better-chosen</em> tool calls. Measure the cost of a <strong>finished</strong> task on your eval set
        (see <PostLink to="evaluation" />) at two or three effort levels before choosing.
      </Callout>

      <Section id="knobs" emoji="🎛️">
        The knobs, provider by provider
      </Section>
      <p>
        Every major provider now exposes the same four ideas with different names: <strong>how much</strong> to think, <strong>whether you see</strong>{' '}
        it, <strong>how you pass it back</strong>, and <strong>how you’re billed</strong>.
      </p>
      <CompareTable
        columns={['', 'Claude', 'OpenAI', 'Gemini 3']}
        rows={[
          ['How much', <><code>effort</code>: low → max</>, <><code>reasoning.effort</code>: none → xhigh</>, <><code>thinking_level</code>: minimal → high</>],
          ['See it', <><code>display: "summarized"</code></>, <><code>summary: "auto"</code></>, <><code>include_thoughts</code></>],
          ['Pass it back', <>thinking blocks + <code>signature</code></>, <>reasoning items (+ <code>encrypted_content</code>)</>, <>parts + <code>thought_signature</code></>],
          ['Billed as', 'output tokens', <>output (<code>reasoning_tokens</code>)</>, <>output (<code>thoughts_token_count</code>)</>],
        ]}
        caption="Values checked against each provider’s docs in December 2026. Not every model supports every level, so check the model page."
      />
      <CodeTabs
        tabs={[
          { label: 'Claude (Python)', lang: 'python', title: 'thinking_basics.py', code: CLAUDE_BASIC },
          { label: 'OpenAI (Python)', lang: 'python', title: 'reasoning_openai.py', code: OPENAI_REASONING },
          { label: 'Gemini (Python)', lang: 'python', title: 'thinking_gemini.py', code: GEMINI_THINKING },
        ]}
      />
      <h3>What you actually see: summaries, not the real thing</h3>
      <p>
        No major provider returns the raw chain of thought any more. You get one of three things:
      </p>
      <Tabs
        tabs={[
          {
            label: '🙈 omitted (Claude default)',
            content: (
              <p>
                Thinking happens and is billed, but the <code>thinking</code> blocks arrive with empty text. Cheapest to handle, but if you stream to
                a user it looks like a long, silent pause before the answer starts. That’s a classic “is it broken?” UX bug.
              </p>
            ),
          },
          {
            label: '📝 summarized',
            content: (
              <p>
                A separate process writes a readable summary of the reasoning. Great for a collapsible “Thinking…” panel and for debugging. It is a{' '}
                <em>summary</em>: shorter than what you were billed for, and not a word-for-word record.
              </p>
            ),
          },
          {
            label: '📣 progress updates',
            content: (
              <p>
                For agents: short between-tool-call notes (“Logs point to the orders table, checking DB metrics next”). On Claude this is{' '}
                <code>display: "updates"</code> (beta on Opus 5.5 and Sonnet 5.5). It’s the best fit for showing users an agent is making progress
                without dumping reasoning on them.
              </p>
            ),
          },
        ]}
      />
      <Callout type="warn" title="Don’t try to extract the hidden reasoning">
        Prompts like “print your full internal reasoning verbatim” don’t work, and on current Claude models they can be declined outright (
        <code>stop_reason: "refusal"</code> with category <code>reasoning_extraction</code>). If you need an explanation for users, ask for one in
        the answer itself (“explain your recommendation in three bullet points”). That’s also more honest, as you’ll see below.
      </Callout>

      <Section id="agent-loop" emoji="🔁">
        Thinking inside the agent loop
      </Section>
      <p>
        For agents, the big upgrade isn’t thinking before the first reply. It’s{' '}
        <Term tip="The model thinks not only before its first reply but also after each tool result, before deciding the next action. On current Claude models it is automatic with adaptive thinking.">interleaved thinking</Term>:
        the model reasons <em>after every tool result</em>, before choosing the next action. That’s where agents win or lose: noticing that a
        search came back empty, that two sources disagree, or that the obvious hypothesis just got disproved.
      </p>
      <InterleavedFlow />
      <ChatTrace
        title="What that run looks like in the transcript (thinking shown as summaries)"
        messages={[
          { role: 'user', content: 'Checkout p99 latency doubled since 14:00. Find the cause and propose one safe fix.' },
          { role: 'thought', content: 'Three hypotheses: slow query, bad deploy, noisy neighbour. Logs are the cheapest test. Start there.' },
          { role: 'tool_call', name: 'query_logs', content: '{"service": "checkout", "pattern": "slow query", "minutes": 120}' },
          { role: 'tool_result', name: 'query_logs', content: '412 lines · all on orders.created_at · first at 14:02:11' },
          { role: 'thought', content: '14:02 is right after deploy #812. Did it drop an index? Don’t blame the deploy on timing alone; check scans on orders first.' },
          { role: 'tool_call', name: 'get_metric', content: '{"service": "checkout-db", "metric": "seq_scans.orders"}' },
          { role: 'tool_result', name: 'get_metric', content: 'baseline ~30/min → ~1,200/min from 14:02' },
          { role: 'thought', content: 'Two independent signals agree. Restoring the index is reversible and low risk. Enough evidence to answer.' },
          { role: 'final', content: 'Root cause: migration in deploy #812 dropped idx_orders_created_at → sequential scans (40×). Fix: recreate the index CONCURRENTLY. Evidence: slow-query log from 14:02, seq_scans metric.' },
        ]}
      />
      <p>
        Interleaved thinking is automatic with adaptive thinking on current Claude models (older Claude 4 models needed a beta header), and it’s how
        OpenAI and Gemini reasoning models handle function calls too. The catch is that <strong>the reasoning must survive the round trip</strong>.
        Between tool calls, your code holds the conversation, so your code has to send the thinking back.
      </p>
      <CodeBlock lang="python" title="thinking_agent.py" code={AGENT_LOOP} highlight={[50, 51, 52]} />
      <ul>
        <li>
          <strong>Append <code>response.content</code> as-is.</strong> Not just the text. Thinking blocks, text and <code>tool_use</code> go back
          together, in order.
        </li>
        <li>
          <strong>Stream long turns.</strong> High-effort turns can run for minutes, and streaming keeps the connection alive.
        </li>
        <li>
          <strong>Handle <code>max_tokens</code> as a failure.</strong> The cap includes thinking, so a big think can eat the room the answer needed.
        </li>
        <li>
          <strong>The system prompt states a goal and a “done when”</strong>, not a procedure. More on that in <a href="#prompting">prompting</a>.
        </li>
      </ul>

      <h3>Signed thinking: the replay rules</h3>
      <p>
        Each thinking block carries a <Term tip="An opaque, encrypted string attached to a thinking block. The API uses it to verify the block is genuine and unmodified, and on newer models to check it belongs to this model and this exact conversation.">signature</Term>.
        OpenAI’s equivalent is <code>encrypted_content</code>; Gemini’s is the <code>thought_signature</code>. The signature proves the block is
        genuine. On the newest Claude models (Opus 5.5, Sonnet 5.5, Fable 5.x) it also binds the block to{' '}
        <strong>the model that wrote it and the exact conversation before it</strong>. Anthropic calls this{' '}
        <Term tip="Thinking blocks are preserved across turns but bound to the model that produced them and to the exact conversation prefix (system prompt, tools, earlier messages). Editing earlier turns invalidates later thinking blocks.">preserved thinking</Term>.
      </p>
      <Tabs
        tabs={[
          { label: '✅ Append-only history', content: <SignedChainScene /> },
          { label: '❌ Edited history', content: <SignedChainScene edited /> },
        ]}
      />
      <p>
        In the second picture, someone “saved tokens” by trimming an old tool result. Every thinking block written <em>after</em> that point was
        produced from a conversation that no longer exists, so its signature no longer matches. On accounts where the check is enforced, the next
        request fails with a 400 (“…bound to a different conversation”). Elsewhere, the reasoning is quietly lost.
      </p>
      <CompareTable
        columns={['You want to…', '❌ Breaks later thinking', '✅ Safe alternative']}
        rows={[
          ['Trim old tool results', 'Deleting or editing them in your messages list', 'Server-side context editing (tool-result clearing) or compaction'],
          ['Change instructions mid-task', 'Rewriting the top-level system prompt', <>Append a <code>{'{"role": "system"}'}</code> message at that point</>],
          ['Add a per-turn reminder', 'Injecting it into an old turn, then removing it', 'Append it after the latest tool results and leave it there'],
          ['Change the tool set', 'Rebuilding the tools array between requests', 'Declare all tools up front (deferred loading) and add/remove via system messages'],
          ['Shrink a long conversation', 'Summarising old turns but keeping recent ones verbatim', 'Summarise everything into one message and start fresh, or use server-side compaction'],
          ['Switch model mid-conversation', 'Stripping thinking blocks yourself', 'Send them back unchanged. The API drops (unbilled) any the new model can’t read'],
        ]}
        caption="Claude rules as of December 2026. OpenAI and Gemini are looser, but the habit (append-only history, pass reasoning back untouched) works everywhere and keeps your prompt cache warm too."
      />
      <Reveal title="Go deeper: debugging a broken thinking chain">
        <ul>
          <li>
            Capture the exact request bodies for a few turns and diff consecutive pairs. The <code>system</code> prompt, the <code>tools</code> array
            and the shared prefix of <code>messages</code> should be byte-identical, with only new turns appended.
          </li>
          <li>
            Under the <code>thinking-binding-controls-2026-08-01</code> beta you can set{' '}
            <code>thinking.block_binding.prefix_mismatch_behavior</code> to <code>"drop_block"</code> (degrade instead of fail) or{' '}
            <code>"error"</code> (fail loudly, which is good for CI). Responses then list every dropped block in <code>input_transformations</code>,
            with a reason like <code>prefix_binding_mismatch</code> or <code>model_binding_mismatch</code>.
          </li>
          <li>
            Images or documents referenced by URL must return the <em>same bytes</em> on every request. Upload once (Files API) and reference the{' '}
            <code>file_id</code>.
          </li>
          <li>Removing the <em>oldest</em> thinking blocks (from the front) is allowed; removing one from the middle is not.</li>
          <li>Claude Code, the Agent SDK and Managed Agents keep history append-only for you. This bites people who build the messages list by hand.</li>
        </ul>
      </Reveal>

      <Quiz
        question="Your hand-built agent works for two turns, then every request fails with “Invalid signature in thinking block… bound to a different conversation.” What most likely changed?"
        options={[
          { text: 'The model got overloaded', why: 'Overload is a 529/overloaded error, not a signature error on a specific block.' },
          { text: 'Your code edits or trims earlier turns (e.g. shortening old tool results) before each request', correct: true, why: 'Yes. Thinking blocks are bound to the exact conversation before them; editing history invalidates every later block. Append only, and use server-side context editing to trim.' },
          { text: 'Effort was set too high', why: 'Changing effort is a request parameter outside the checked prefix. It can cost a cache miss, but doesn’t invalidate thinking.' },
          { text: 'You streamed the response', why: 'Streaming is recommended for long thinking turns and doesn’t affect signatures.' },
        ]}
      />

      <Section id="prompting" emoji="✍️">
        Prompting a model that already thinks
      </Section>
      <p>
        The prompting habits from 2023 actively hurt reasoning models. “Think step by step” is redundant, since thinking is the default. A rigid
        numbered procedure is worse: it overrides a planner that’s usually better than yours, and the model spends effort following your steps
        instead of solving the problem. Give it a <strong>goal</strong>, the <strong>why</strong>, and a crisp definition of <strong>done</strong>.
      </p>
      <CodeTabs
        tabs={[
          { label: '❌ Micro-managed (2023 style)', lang: 'text', title: 'prompt.txt', code: PROMPT_BEFORE },
          { label: '✅ Goal + done-criteria', lang: 'markdown', title: 'prompt.md', code: PROMPT_AFTER },
        ]}
      />
      <Steps>
        <Step title="State the goal and why it matters">“Our lawyers will act on this, so a false all-clear is worse than a false alarm” tells the model where to spend its thinking.</Step>
        <Step title="Define “done”">Exit criteria stop both premature answers and endless wandering. They’re the single best defence against overthinking in agents.</Step>
        <Step title="Ask it to verify, not to show its work">“Run the tests before finishing” or “check every figure against the source” uses thinking for checking, which is where RL-trained models shine.</Step>
        <Step title="Put the full task spec up front">Long agent runs do best when constraints arrive in the first message, not drip-fed over ten turns.</Step>
        <Step title="Control length in the prompt, not with effort">Effort changes how hard it thinks, not how long the answer is. Say “three bullet points” if you want three bullet points.</Step>
        <Step title="Drop old tricks">No “take a deep breath”, no fake XML scratch-pad tags (on thinking models they can even leak into output), no assistant prefill (rejected by current Claude models).</Step>
      </Steps>
      <Callout type="tip" title="Few-shot examples still work, with a twist">
        Examples are still the fastest way to show a format or a judgement call. With thinking models, show <em>input → good output</em> pairs and
        let the model work out the reasoning. Hand-written “reasoning” inside your examples tends to anchor it to your (worse) approach.
      </Callout>

      <Section id="faithfulness" emoji="🎭">
        Don’t trust the chain of thought as an explanation
      </Section>
      <p>
        It’s tempting to read a thinking summary as <em>why</em> the model did something. Be careful: the visible reasoning is a{' '}
        <strong>useful signal</strong>, not a faithful record. Researchers can test this by planting a hint in the prompt (say, “a Stanford
        professor thinks the answer is C”), seeing if the model’s answer changes, and checking whether the reasoning admits it used the hint.
      </p>
      <StatRow
        stats={[
          { value: '25%', label: 'Claude 3.7 Sonnet', hint: 'how often it mentioned a hint it demonstrably used' },
          { value: '39%', label: 'DeepSeek R1', hint: 'same test (Anthropic, Apr 2025)' },
          { value: '<2%', label: 'admitted reward hacks', hint: 'in environments where models exploited a hack >99% of the time' },
        ]}
      />
      <Callout type="research" title="Anthropic — Reasoning models don’t always say what they think (Apr 2025)">
        <p>
          Unfaithful chains of thought were, on average, <em>longer</em> than faithful ones: the model wrote elaborate justifications rather than
          admitting the shortcut. Outcome-based RL improved faithfulness at first, then plateaued. OpenAI found a related trap: when it penalised
          models for “bad thoughts” about reward hacking, they kept hacking but <strong>stopped writing about it</strong>. Optimising against the
          chain of thought teaches models to hide it.
        </p>
      </Callout>
      <CardGrid cols={3}>
        <InfoCard icon="✅" title="Do use it for…" color="green">
          Debugging (“why did it call that tool?”), spotting confusion in traces, and as <em>one</em> input to monitoring for risky behaviour.
        </InfoCard>
        <InfoCard icon="🚫" title="Don’t use it as…" color="red">
          An audit trail, a legal explanation, or proof that a decision was fair. Verify behaviour with evals and outcomes, not narration.
        </InfoCard>
        <InfoCard icon="⚠️" title="Never train against it" color="orange">
          If you fine-tune or reward on “nice-looking reasoning”, you teach the model to make the reasoning look nice. The behaviour stays.
        </InfoCard>
      </CardGrid>
      <p>
        That’s why labs, including OpenAI, Anthropic and Google DeepMind, co-signed a 2025 position paper calling chain-of-thought monitorability{' '}
        <em>“a new and fragile opportunity”</em> for safety: worth preserving and using, but not something to bet everything on. For your agent,
        the practical lesson lives in <PostLink to="security-and-guardrails" />: guardrails check <strong>actions</strong>, not intentions.
      </p>

      <Section id="overthinking" emoji="🐌">
        Overthinking &amp; effort scaling
      </Section>
      <p>
        More thinking isn’t always better. Early reasoning models famously spent thousands of tokens on “what is 2 + 3?”, checking the same answer
        again and again (the paper is literally called <a href="https://arxiv.org/abs/2412.21187">“Do NOT Think That Much for 2+3=?”</a>). And a
        2025 study, <a href="https://arxiv.org/abs/2507.14417">Inverse Scaling in Test-Time Compute</a>, found tasks where longer reasoning made
        accuracy <em>worse</em>: models talked themselves into distractors, overfit to framing, or drifted from the actual question.
      </p>
      <CompareTable
        columns={['Symptom', 'What it looks like', 'Fix']}
        rows={[
          ['Overthinking easy inputs', 'High latency and cost on simple routes; same quality at low effort', <>Per-route effort; start low for classification and chat</>],
          ['Analysis paralysis in agents', 'Many “let me double-check” tool calls, no progress', <>Explicit “done when” criteria; step and token budgets</>],
          ['Talking itself out of the right answer', 'Correct early, wrong after a long chain', 'Lower effort or add verification against ground truth (tests, sources)'],
          ['Truncated answers', <><code>stop_reason: max_tokens</code> after a long think</>, <>Raise <code>max_tokens</code> (and stream), or lower effort</>],
          ['Runaway long tasks', 'An agent burns its whole budget before wrapping up', 'A task budget the model can see, so it paces itself'],
        ]}
      />
      <p>
        The fix is almost always <strong>effort per route, not per app</strong>. Start with a sensible map, measure each route on its eval set, and
        move levels up or down where the numbers say so:
      </p>
      <CodeBlock lang="python" title="effort_routes.py" code={EFFORT_ROUTER} highlight={[8, 9, 10, 11, 12]} />
      <h3>Pick the level with a sweep, not a hunch</h3>
      <p>
        Effort is cheap to tune because it’s one parameter on one model. Run your eval set at three or four levels and read off the cheapest level
        whose accuracy is within your tolerance of the best. Twenty to fifty real cases per route is usually enough to see the shape.
      </p>
      <CodeBlock lang="python" title="effort_sweep.py" code={EFFORT_SWEEP} />
      <ul>
        <li>
          <strong>Expect a knee.</strong> Typically accuracy climbs from <code>low</code> to <code>medium</code> or <code>high</code>, then flattens
          while cost keeps doubling. The knee is your setting.
        </li>
        <li>
          <strong>For agents, grade the finished task</strong> and sum cost over every step of the run, not one call.
        </li>
        <li>
          <strong>Re-run the sweep when the model changes.</strong> Effort levels are recalibrated between model versions, so last quarter’s
          <code>high</code> isn’t this quarter’s <code>high</code>.
        </li>
      </ul>
      <Callout type="info" title="max_tokens vs task budget">
        <p>
          <code>max_tokens</code> is a hard cut-off the model doesn’t know about. Hit it and the response just stops, maybe mid-thought. A{' '}
          <Term tip="A token allowance for a whole agentic task that the model can see counting down, so it plans its work and finishes gracefully instead of being cut off. Beta on current Claude models.">task budget</Term>{' '}
          (Claude, beta) is the opposite: the model <em>sees</em> a countdown and paces itself, wrapping up gracefully as it runs low. Use both: a
          task budget for pacing, <code>max_tokens</code> as the safety net.
        </p>
      </Callout>

      <Quiz
        question="Which route should get the HIGHEST effort setting?"
        options={[
          { text: 'Tagging 2M support tickets with one of 8 categories', why: 'Cheap, high-volume classification. Thinking adds cost and latency with little accuracy gain. Use low.' },
          { text: 'A voice assistant answering “what time do you close?”', why: 'Latency is everything in voice, and the answer is a lookup. Low effort, or a faster model.' },
          { text: 'An agent that refactors a payment module and must pass the test suite', correct: true, why: 'Long-horizon, many dependent steps, costly mistakes, and a verifier (tests) for the model to check against. That’s exactly what thinking is for.' },
          { text: 'Rewriting a paragraph in a friendlier tone', why: 'Style tasks don’t benefit much from long reasoning. Low or medium.' },
        ]}
      />

      <Section id="think-tool" emoji="🗒️">
        The “think” tool vs native thinking
      </Section>
      <p>
        Before interleaved thinking was built in, Anthropic published a neat trick: give the agent a tool called <code>think</code> that does
        nothing except let the model write a note to itself. The tool call becomes a pause to reason about a tool result or a policy before acting.
        On the τ-bench airline benchmark, the think tool plus a prompt with worked examples scored <strong>0.570 vs a 0.370 baseline</strong>, a 54%
        relative improvement.
      </p>
      <CompareTable
        columns={['', 'Native (interleaved) thinking', '“think” tool']}
        rows={[
          ['Where it happens', 'Built into the model, after every tool result', 'Only when the model chooses to call the tool'],
          ['Visible to you?', 'Summary or omitted', 'Fully visible as tool input (your own text)'],
          ['Trained for it?', 'Yes, via RL', 'No, it’s a prompting pattern'],
          ['Best for', 'Default on current models', 'Models without thinking, or when you want a fully logged, policy-check “note to self”'],
        ]}
      />
      <p>
        On current thinking models, native interleaved thinking covers most of what the think tool did, so start there. The idea survives in a
        useful form: if compliance needs a <em>readable</em> record of “which policy applies here?”, a structured <code>check_policy</code> or{' '}
        <code>plan</code> tool whose input you log is still a solid pattern. You’ll meet explicit planning patterns in <PostLink to="agent-patterns" />.
      </p>

      <Section id="gotchas" emoji="⚠️">
        Gotchas that bite in production
      </Section>
      <CompareTable
        columns={['Gotcha', 'Why it happens', 'What to do']}
        rows={[
          [<><code>max_tokens</code> too low</>, 'Thinking counts toward the cap', <>~16K for non-streaming, ~64K when streaming; treat <code>max_tokens</code> stop as an error</>],
          ['HTTP timeouts', 'High-effort turns can take minutes', <>Stream, and use <code>get_final_message()</code> if you don’t need the events</>],
          ['Silent “frozen” UI', <>Claude’s default <code>display</code> is <code>"omitted"</code></>, <>Set <code>"summarized"</code> or <code>"updates"</code>, and show a “Thinking…” state</>],
          ['Cache misses after changing effort', 'A mid-conversation effort change invalidates the cached messages', 'Pick effort per conversation; Claude has a beta for per-message effort that keeps the cache'],
          ['Cache misses after switching models', 'Caches are per model, and thinking blocks are model-bound', 'Try lower effort on the same model before building a multi-model cascade'],
          ['Forced tool use rejected', <>Thinking models reject <code>tool_choice: any/tool</code> on current Claude models</>, <>Use <code>auto</code> + <code>strict: true</code> + a clear instruction, or structured outputs</>],
          [<><code>temperature</code> rejected</>, 'Sampling knobs are fixed on reasoning models', 'Remove them; steer with instructions and effort'],
          ['Lost reasoning across calls', 'Thinking / reasoning items / signatures not sent back', 'Append full response content; with OpenAI stateless mode include encrypted reasoning'],
          ['Paying for invisible tokens', 'You’re billed for full thinking, not the summary', <>Log <code>output_tokens</code> (and reasoning-token fields) per route</>],
        ]}
      />
      <Callout type="pro" title="One more for agents: re-planning after a model switch">
        If a fallback or router moves a conversation to a different model, the new model can’t read the old one’s thinking. It re-plans from the
        visible transcript, so the first turn after a switch is slower and pricier. Another reason to keep one model per conversation where you can
        (more in <PostLink to="optimization" />).
      </Callout>

      <Section id="routing" emoji="🔀">
        Routing between models and effort levels
      </Section>
      <p>
        “Per-route effort” assumes you know the route up front. Often you don’t: the same chat box gets “what are your hours?” and “reconcile these
        three invoices”. Routing decides, per request, how much reasoning to buy. There are five common shapes, from simplest to fanciest:
      </p>
      <CompareTable
        columns={['Pattern', 'How it works', 'Good for', 'Watch out for']}
        rows={[
          [<strong>Static per route</strong>, 'Each endpoint or task type has a fixed model + effort', 'Most apps. Start here', 'Mixed-difficulty endpoints'],
          [<strong>Router</strong>, 'Rules or a tiny classifier call pick model + effort per request', 'Chat boxes with mixed traffic', 'Router errors are silent; eval the router itself'],
          [<strong>Cascade</strong>, 'Try cheap first; escalate when a deterministic check fails', 'Outputs you can verify (schemas, tests, policy rules)', 'Escalating most traffic costs more than going big directly'],
          [<strong>Advisor</strong>, 'A fast executor consults a stronger model only at hard moments (Claude beta)', 'Long agent runs with a few critical decisions', 'Advice from newer advisors is encrypted; cap max_uses'],
          [<strong>Thinking off between tools</strong>, <>Claude Sonnet 5.5’s <code>{'{type: "between_tools"}'}</code>: no deep think, just short notes between calls</>, 'Latency-sensitive tool loops (voice, chat)', 'Only at effort high or below; re-check quality'],
        ]}
      />
      <RoutingFlow />
      <Tabs
        tabs={[
          { label: '🪜 Cascade', content: <CodeBlock lang="python" title="cascade.py" code={CASCADE_PY} /> },
          { label: '🧑‍🏫 Advisor tool', content: <CodeBlock lang="python" title="advisor.py" code={ADVISOR_PY} /> },
        ]}
      />
      <Callout type="pro" title="Try “same model, lower effort” before building a cascade">
        A cascade across models gives up two things: prompt caches are per model, and on current Claude models thinking blocks are bound to the
        model that wrote them. So a mid-conversation switch starts cold and re-plans from the visible transcript. The newest models at{' '}
        <code>low</code> or <code>medium</code> effort often match older models at high effort. Measure that first; if you do cascade, escalate into
        a <strong>new conversation</strong> with explicit feedback rather than switching models mid-thread.
      </Callout>

      <Section id="evaluating" emoji="📊">
        Evaluating reasoning vs non-reasoning
      </Section>
      <p>
        “Is the thinking worth it?” is an empirical question, and accuracy alone answers it badly. A reasoning setting can win on accuracy and lose
        on everything users feel. Score every configuration on the same table:
      </p>
      <CompareTable
        columns={['Setup (one support-agent route)', 'Task success', 'pass^3', 'Cost / solved task', 'p95 latency']}
        highlightCol={3}
        rows={[
          [<>Sonnet 5.5, <code>between_tools</code> (thinking off)</>, '71%', '52%', '$0.031', '6 s'],
          [<>Sonnet 5.5, effort <code>medium</code></>, '84%', '73%', '$0.036', '11 s'],
          [<>Sonnet 5.5, effort <code>high</code></>, '86%', '76%', '$0.058', '19 s'],
          [<>Opus 5.5, effort <code>medium</code></>, '89%', '81%', '$0.071', '17 s'],
          [<>Opus 5.5, effort <code>xhigh</code></>, '90%', '83%', '$0.164', '48 s'],
        ]}
        caption="Illustrative numbers, not a benchmark. The shape is typical: a big jump from no thinking to some thinking, then a knee. Here Sonnet medium wins on cost per solved task; Opus medium wins if reliability (pass^3) matters most."
      />
      <ul>
        <li>
          <strong>Cost per solved task, not per call.</strong> Divide total spend (all steps, all retries) by tasks that actually passed. Thinking
          that avoids a retry can be free.
        </li>
        <li>
          <strong>Consistency: pass^k.</strong> Run each case 3–5 times. <em>pass^k</em> (all k runs succeed) exposes flaky configurations that a
          single run hides. Agents that act on real systems need consistency more than peak accuracy.
        </li>
        <li>
          <strong>Latency percentiles.</strong> Thinking length has a long tail, so p95 moves much more than the median. Users feel p95.
        </li>
        <li>
          <strong>Slice by difficulty.</strong> Tag cases easy / medium / hard. Thinking usually helps the hard slice and does nothing (or slightly
          hurts) the easy one, which is exactly the evidence you need for a router.
        </li>
        <li>
          <strong>Grade the trajectory too.</strong> Number of tool calls, wasted calls, and whether the agent stopped at the right time. See{' '}
          <PostLink to="evaluation" />.
        </li>
      </ul>

      <Section id="cost-control" emoji="💥">
        Preventing cost blowups
      </Section>
      <p>
        Reasoning costs don’t grow gently. Thinking length has a <strong>long tail</strong>: most requests think briefly, a few think for tens of
        thousands of tokens, and those few dominate the bill. Multiply by agent steps, retries and parallel sub-agents, and one bad prompt change can
        triple a monthly invoice overnight.
      </p>
      <ChartCard title="A few long thinkers pay most of the bill" subtitle="Illustrative distribution of output tokens per request on one high-effort route: share of requests vs share of output cost">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={tailData} barGap={3}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="bucket" {...axisProps} />
            <YAxis {...axisProps} unit="%" />
            <Tooltip {...tooltipProps} />
            <Legend {...legendProps} />
            <Bar isAnimationActive={false} dataKey="requests" name="% of requests" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
            <Bar isAnimationActive={false} dataKey="cost" name="% of output cost" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>
        In this (made-up but typical) shape, the 7% of requests above 16K output tokens cost about 38% of the money. So the controls that matter
        target the tail:
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="🧱" title="Per-call ceiling" color="blue">
          <code>max_tokens</code> on every call. It includes thinking, so treat a <code>max_tokens</code> stop as an error to investigate, not a
          normal ending.
        </InfoCard>
        <InfoCard icon="⏳" title="A budget the model can see" color="accent">
          A <strong>task budget</strong> (Claude beta, minimum 20K tokens) shows the model a countdown across the whole agentic task so it paces
          itself and wraps up instead of being cut off.
        </InfoCard>
        <InfoCard icon="🛑" title="A budget your code enforces" color="red">
          Step caps, a running token/cost total per task, and a kill switch that returns partial results. Hosted platforms add hard session
          budgets (Managed Agents has dollar-denominated ones).
        </InfoCard>
        <InfoCard icon="📈" title="Alerts on the tail" color="orange">
          Track p50 / p95 / p99 output tokens <em>per route</em> and alert on shifts. A prompt or model change that doubles p99 shows up there days
          before it shows up on the invoice.
        </InfoCard>
      </CardGrid>
      <CodeBlock lang="python" title="budget_guard.py" code={BUDGET_GUARD_PY} highlight={[12, 19, 26, 27, 28, 29]} />
      <Callout type="warn" title="The classic blowups">
        <ul>
          <li><strong>Retry storms:</strong> a timeout on a 3-minute high-effort call, retried 3 times, is 4 full thinking bills. Stream instead of retrying on timeouts.</li>
          <li><strong>Effort inherited everywhere:</strong> a global <code>xhigh</code> that also hits classification and summarisation routes.</li>
          <li><strong>Sub-agent fan-out:</strong> 10 parallel sub-agents at high effort = 10 thinking bills per step. Give workers low effort or a smaller model.</li>
          <li><strong>Model upgrades:</strong> effort levels are recalibrated between versions, and Opus 5.5 defaults to <code>medium</code> while others default to <code>high</code>. Set effort explicitly and re-run the sweep.</li>
          <li><strong>Fast mode everywhere:</strong> Opus 5.5 fast mode is up to ~2.5× faster output at 2× the price. Use it on latency-critical routes only.</li>
        </ul>
      </Callout>

      <Section id="streaming-ux" emoji="📡">
        Streaming thinking &amp; latency UX
      </Section>
      <p>
        A reasoning model changes what “latency” means. Time to first <em>token</em> is fast; time to first <em>useful</em> token can be 20 seconds of
        thinking later. Users forgive waiting; they don’t forgive a frozen screen. Three rules:
      </p>
      <Steps>
        <Step title="Always stream long turns">
          It keeps HTTP connections alive (non-streaming high-effort calls can hit timeouts) and lets you show progress. The SDK’s{' '}
          <code>get_final_message()</code> still gives you the complete response at the end.
        </Step>
        <Step title="Show that thinking is happening">
          On Claude the default <code>display</code> is <code>"omitted"</code>: thinking blocks stream with empty text. Show a “Thinking…” state on{' '}
          <code>content_block_start</code>, or opt into <code>"summarized"</code> for a collapsible reasoning panel, or <code>"updates"</code> (beta)
          for short progress notes between tool calls.
        </Step>
        <Step title="Keep the answer primary">
          Thinking summaries go in a secondary, collapsed panel. Never mix them into the answer text, and never treat them as the official
          explanation (see <a href="#faithfulness">above</a>).
        </Step>
      </Steps>
      <CodeBlock lang="python" title="stream_thinking.py" code={STREAM_THINKING_PY} />
      <CompareTable
        columns={['Latency lever', 'Effect', 'Cost']}
        rows={[
          ['Lower effort', 'Less thinking → faster first useful token and fewer tool calls', 'Possible quality loss on hard tasks'],
          ['Thinking off between tools (Sonnet 5.5)', 'Snappy tool loops', 'Quality loss on multi-step reasoning'],
          ['Fast mode (Opus 5.5)', 'Up to ~2.5× faster output tokens', '2× price per token'],
          ['Smaller model for the first response', 'Instant acknowledgement while a deep model works', 'Two calls, more plumbing'],
          ['Prompt caching', 'Faster time to first token on long, stable prefixes', 'Keep the prefix stable'],
        ]}
      />

      <Section id="caching" emoji="💾">
        Thinking × prompt caching
      </Section>
      <p>
        Prompt caching and thinking interact in ways that silently double your input bill if you don’t know them. The cache is a prefix match, and
        on Claude the thinking and effort settings are part of what gets matched:
      </p>
      <CompareTable
        columns={['You change…', 'Effect on the cache', 'Do this instead']}
        rows={[
          [<>Top-level <code>effort</code> or <code>thinking</code> mid-conversation</>, 'Messages cache invalidated (on some models, tools + system too)', <>Pin per route; or use the beta per-message effort system message, which keeps the cache</>],
          ['The model mid-conversation', 'Full cold start: caches are per model', 'Switch between conversations, not inside one'],
          ['Earlier turns (trim, edit, re-summarise)', 'Cache misses from the edit onward, and later thinking blocks invalidated', 'Append-only history; server-side context editing or compaction'],
          [<>Server-side thinking clearing (<code>clear_thinking_…</code>)</>, 'Cache invalidated at the point of clearing', 'Usually keep thinking (the default on current models) unless context is tight'],
          ['Nothing: a plain new user message', 'Cache stays valid on current models (previous thinking is preserved)', '—'],
        ]}
        caption="Claude behaviour as of December 2026; older Claude models stripped previous-turn thinking, which broke the cache on every new user message. Verify with usage.cache_read_input_tokens."
      />
      <Callout type="tip" title="Two quick checks">
        <ul>
          <li>
            Log <code>cache_read_input_tokens</code> per request. If it drops to zero mid-conversation, something upstream of the breakpoint changed,
            and with thinking on, the usual suspect is an effort or history edit.
          </li>
          <li>
            If you pre-warm caches, send the <strong>same</strong> <code>thinking</code> and <code>effort</code> settings as real traffic, or you warm
            an entry nobody hits.
          </li>
        </ul>
      </Callout>

      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <BestPractices
        groups={[
          {
            label: 'Choosing & routing',
            icon: '🔀',
            items: [
              { level: 'must', title: 'Set effort explicitly on every route', detail: 'Defaults differ between models (Opus 5.5: medium; most others: high) and change between versions. Never inherit one.' },
              { level: 'do', title: 'Pick levels with a sweep on your own evals', detail: 'Run 3–4 levels, read off the knee, re-run on every model change.' },
              { level: 'do', title: 'Route by difficulty; escalate on failed checks', detail: <>Cheap lane first, deterministic verifier, escalate into a new conversation with feedback (<PostLink to="optimization" />).</> },
              { level: 'avoid', title: 'Switching models mid-conversation', detail: 'Caches are per model and thinking blocks are model-bound: the new model re-plans cold.' },
            ],
          },
          {
            label: 'Agent loop integrity',
            icon: '🔁',
            items: [
              { level: 'must', title: 'Append response.content unchanged', detail: 'Thinking blocks, signatures, tool_use and text go back together, in order, every turn.' },
              { level: 'must', title: 'Keep history append-only', detail: <>No trimming or editing earlier turns. Use server-side context editing, compaction and mid-conversation system messages (<PostLink to="tools-and-mcp" />).</> },
              { level: 'do', title: 'Give goals and “done when”, not procedures', detail: 'Exit criteria are the best defence against overthinking and endless tool calls.' },
            ],
          },
          {
            label: 'Cost & latency control',
            icon: '💸',
            items: [
              { level: 'must', title: 'Layered budgets', detail: <><code>max_tokens</code> per call, a task budget the model sees, and a step + spend cap your code enforces.</> },
              { level: 'must', title: 'Monitor p95/p99 output tokens per route', detail: <>The tail drives the bill. Alert on shifts after prompt or model changes (<PostLink to="observability" />).</> },
              { level: 'do', title: 'Low effort for sub-agents and high-volume routes', detail: 'Classification, extraction, routing and simple reading rarely need deep thinking.' },
              { level: 'avoid', title: 'Retrying long thinking calls on timeout', detail: 'Stream instead. Each retry is another full thinking bill.' },
            ],
          },
          {
            label: 'UX & streaming',
            icon: '📡',
            items: [
              { level: 'must', title: 'Stream every long turn and show progress', detail: <>Default <code>display</code> is omitted on current Claude models: show a thinking state, a summary or progress updates.</> },
              { level: 'do', title: 'Keep thinking summaries secondary', detail: 'Collapsed panel, clearly labelled. The answer and its explicit rationale are what users rely on.' },
            ],
          },
          {
            label: 'Evaluation & safety',
            icon: '🔬',
            items: [
              { level: 'must', title: 'Judge cost per solved task, with pass^k', detail: <>Accuracy, consistency, cost per success and p95 latency on the same table (<PostLink to="evaluation" />).</> },
              { level: 'do', title: 'Slice evals by difficulty', detail: 'Proves where thinking pays and gives your router its training data.' },
              { level: 'avoid', title: 'Treating or training on the chain of thought as an explanation', detail: <>It’s a signal, not a record. Guardrails check actions (<PostLink to="security-and-guardrails" />).</> },
              { level: 'avoid', title: 'Prompts that try to extract raw reasoning', detail: <>They don’t work and can be refused (<code>reasoning_extraction</code>). Ask for an explanation in the answer instead.</> },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'Reasoning models spend test-time compute: hidden thinking tokens before (and between) actions. Gains are big on hard, checkable, multi-step tasks and close to zero on easy ones.',
          'The thinking was trained with reinforcement learning on verifiable rewards (o1, DeepSeek-R1). That’s why they shine at maths, code with tests, and planning.',
          'In 2026 “reasoning” is a dial, not a model: Claude effort (low → max), OpenAI reasoning.effort, Gemini thinking_level. Hard token budgets are deprecated. Set effort explicitly: defaults differ by model.',
          'Thinking is billed as output even when hidden, and its length has a long tail. Use layered budgets (max_tokens, task budget, step + spend caps) and watch p95/p99 output tokens per route.',
          'In agents, interleaved thinking after each tool result is the real win. Keep it working by sending thinking back unchanged and keeping history append-only (signatures bind it to the conversation).',
          'Route by difficulty: static per-route effort first, then routers, verifier-gated cascades or an advisor. Prefer lower effort on the same model before switching models; caches and thinking are per model.',
          'Evaluate on cost per solved task, pass^k consistency and p95 latency, sliced by difficulty, not on accuracy alone.',
          'Stream long turns and show progress (display summarized/updates). Pin thinking and effort per route so prompt caching keeps working.',
          'Prompt with goal + why + done-criteria + verification. A chain of thought is a signal, not a faithful explanation: never train on how it looks.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/extended-thinking">Anthropic — Extended & adaptive thinking docs</a> · effort,
          display modes, thinking with tool use
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/effort">Anthropic — Effort</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/task-budgets">Task budgets</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool">Advisor tool</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/streaming">Streaming</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching">Prompt caching</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/fast-mode">Fast mode</a>
        </li>
        <li>
          <a href="https://developers.openai.com/api/docs/guides/reasoning">OpenAI — Reasoning models guide</a> · reasoning effort, summaries,
          encrypted reasoning items
        </li>
        <li>
          <a href="https://ai.google.dev/gemini-api/docs/thinking">Google — Gemini thinking</a> · thinking levels, thought summaries, thought
          signatures
        </li>
        <li>
          <a href="https://openai.com/index/learning-to-reason-with-llms/">OpenAI — Learning to reason with LLMs</a> (Sep 2024) · the o1 test-time
          compute curves
        </li>
        <li>
          <a href="https://arxiv.org/abs/2501.12948">DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via RL</a> (Jan 2025)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2408.03314">Snell et al. — Scaling LLM Test-Time Compute Optimally</a> (2024)
        </li>
        <li>
          <a href="https://www.anthropic.com/research/reasoning-models-dont-say-think">Anthropic — Reasoning models don’t always say what they think</a>{' '}
          (Apr 2025)
        </li>
        <li>
          <a href="https://openai.com/index/chain-of-thought-monitoring/">OpenAI — Detecting misbehavior in frontier reasoning models</a> (Mar 2025)
          · and <a href="https://arxiv.org/abs/2507.11473">Chain of Thought Monitorability: A New and Fragile Opportunity</a> (Jul 2025)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2412.21187">Do NOT Think That Much for 2+3=?</a> · <a href="https://arxiv.org/abs/2507.14417">Inverse Scaling in Test-Time Compute</a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/claude-think-tool">Anthropic — The “think” tool</a> (Mar 2025)
        </li>
      </ul>

      <p>
        You now have all the building blocks: prompts, tools, memory, and a model that can reason between steps. Next, <strong>Part 3</strong> goes
        deep on the knowledge side of agents, starting with 👉 <PostLink to="rag-fundamentals" />. If you’d rather assemble the blocks into proven
        agent shapes first, jump ahead to <PostLink to="agent-patterns" /> in Part 4.
      </p>
    </>
  )
}
