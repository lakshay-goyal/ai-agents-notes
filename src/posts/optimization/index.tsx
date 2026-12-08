import {
  Badge,
  Callout,
  CardGrid,
  CodeBlock,
  CodeTabs,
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
  Term,
} from '@/kit'
import { CumulativeCostChart, ParetoChart, TokensPerStepChart } from './charts'
import { CostCalculator } from './CostCalculator'
import { BatchScene, CachingFlow, CascadeFlow, SnowballScene } from './scenes'
import { ParallelTimeline } from './Timeline'

export default function Post() {
  return (
    <>
      <Lead>
        Your agent works. 🎉 Then the first invoice arrives, and users start saying it feels “a bit slow”. This chapter shows where an agent’s money and
        seconds actually go, then walks through every lever you can pull, from free wins like prompt caching to bigger moves like distillation. For each
        one you’ll see real numbers, a picture and the code.
      </Lead>
      <p>
        One rule runs through the whole chapter, so here it is up front: <strong>never optimise blind</strong>. Every change in this chapter can quietly
        make your agent worse. So you measure quality with evals before and after <em>every</em> change, and keep only the wins.
      </p>

      <Section id="where-it-goes" emoji="💸">
        Where the cost and the seconds come from
      </Section>
      <p>
        LLM providers bill by the <Term tip="A chunk of text, about ¾ of an English word on average. Models read and write tokens, and you pay per token.">token</Term>,
        with two prices. <strong>Input tokens</strong> are everything you send. <strong>Output tokens</strong> are everything the model writes, including its
        hidden “thinking”. Output is usually about <strong>5× more expensive</strong> per token. For example, Claude Sonnet 5.5 is $2 per million input
        tokens and $10 per million output tokens.
      </p>
      <p>
        So far, so simple. Here’s the twist that surprises everyone: the API is{' '}
        <Term tip="The server remembers nothing between calls. Every request must contain the full conversation so far.">stateless</Term>. On every step of
        the agent loop you send <em>the whole conversation again</em>: system prompt, tool definitions, every earlier tool call and every tool result. Step
        10 re-sends steps 1 through 9.
      </p>

      <Figure caption="The context snowball. Each stack is one model call: yellow = tool definitions, violet = system prompt, blue = everything that happened earlier, orange = the genuinely new bit. The stacks keep growing." wide>
        <SnowballScene />
      </Figure>

      <TokensPerStepChart />

      <p>
        Add those bars up and a 12-step run sends about <strong>267,000 input tokens</strong>, even though only ~36k tokens of “stuff” ever existed. The
        total grows roughly with the <em>square</em> of the number of steps. Double the steps and you roughly quadruple the input bill. That’s why{' '}
        <strong>input tokens, not output, usually dominate agent bills</strong>. It’s also why the biggest wins come from caching the re-sent part and
        taking fewer steps.
      </p>

      <Callout type="eli5">
        Imagine telling a friend a story, but every time you add one sentence you have to repeat the <em>entire</em> story from the beginning. By the tenth
        sentence you’re mostly repeating yourself. That’s an agent loop. Prompt caching is your friend saying “yep, I remember up to there, just tell me the
        new bit.”
      </Callout>

      <h3>And latency?</h3>
      <p>Wall-clock time for one agent run is roughly:</p>
      <ul>
        <li>
          <strong>
            <Term tip="Time To First Token: how long until the model starts replying. Grows with how much input it has to process (unless cached).">TTFT</Term>
          </strong>{' '}
          per call. Reading a big prompt takes time, and cached prefixes are read much faster.
        </li>
        <li>
          <strong>Output tokens ÷ generation speed</strong>. A model writing ~60–150 tokens/second needs 10+ seconds for a 1,000-token answer. Thinking
          tokens count too.
        </li>
        <li>
          <strong>Tool time</strong>: web searches, database queries, sandboxes spinning up.
        </li>
        <li>
          <strong>× the number of sequential steps</strong>. This multiplier is the killer.
        </li>
      </ul>

      <StatRow
        stats={[
          { value: '~5×', label: 'output vs input price', hint: 'per token, typical' },
          { value: '~n²', label: 'input growth', hint: 'over an n-step loop' },
          { value: '0.05–0.1×', label: 'cache-read price', hint: 'vs. normal input' },
          { value: '50%', label: 'batch discount', hint: 'if you can wait' },
        ]}
      />

      <Section id="measure-first" emoji="📏">
        Rule zero: measure before and after every change
      </Section>
      <p>
        Every lever below trades something. A smaller model might be wrong more often. Trimming context might drop the one fact that mattered. Caching
        changes nothing about quality, but a sloppy cache key can serve the wrong user’s answer. So optimisation follows a strict loop. You learned the
        tools for it in <PostLink to="evaluation" /> and <PostLink to="observability" />.
      </p>
      <Pipeline
        stages={[
          { icon: '📊', title: 'Baseline', desc: 'cost, p50/p95, success', color: 'blue', detail: 'Run your eval set and log usage per run: input, cache read, cache write and output tokens, plus latency and steps. Record cost per COMPLETED task, not per request.' },
          { icon: '🎯', title: 'Pick one lever', desc: 'biggest expected win', color: 'violet', detail: 'Use the profile: if 80% of spend is re-sent input, start with caching. If p95 latency is tool-bound, parallelise tools.' },
          { icon: '🔧', title: 'Change one thing', desc: 'small diff', color: 'orange', detail: 'One change at a time, so you know what caused the result.' },
          { icon: '🧪', title: 'Re-run evals', desc: 'same set, same graders', color: 'aqua', detail: 'Compare quality, cost and latency. Look at per-slice results too: a change can help on average and hurt one category badly.' },
          { icon: '✅', title: 'Keep or revert', desc: 'and log the decision', color: 'green', detail: 'Keep it only if quality holds (within noise) and cost or latency improves. Then go back to step 2.' },
        ]}
        caption="Optimisation is a loop, not a one-off. Click a stage for details."
      />
      <Callout type="warn" title="Cost per request is a trap">
        A cheaper model that needs 3 retries, or takes 6 extra steps, isn’t cheaper. Always divide total spend by <strong>tasks completed successfully</strong>.
        That one number keeps you honest.
      </Callout>

      <Section id="caching" emoji="🗂️">
        Lever 1: Prompt caching (the free win)
      </Section>
      <p>
        <Term tip="Reusing the model's already-computed internal state for a prompt prefix it has seen recently, so those tokens are cheaper and faster.">
          Prompt caching
        </Term>{' '}
        is the single biggest lever for agents, and it doesn’t touch quality at all. The model gives exactly the same answer either way. You’re just
        not paying to re-read text it read a moment ago.
      </p>
      <Callout type="analogy">
        A chef preps a big pot of base sauce in the morning. Every order that day starts from that pot instead of from raw tomatoes. Orders are faster and
        cheaper, and the dish tastes the same. The sauce does go off after a while, though (the TTL), and if anyone changes the recipe (one byte of your
        prefix), you start over.
      </Callout>

      <CachingFlow />

      <h3>The numbers (late 2026)</h3>
      <CompareTable
        columns={['', 'Anthropic (Claude)', 'OpenAI (newer models)']}
        rows={[
          ['How you turn it on', <>Mark a breakpoint with <code>cache_control</code>, or set it once at the top level for automatic caching</>, 'Automatic for prompts ≥ 1,024 tokens; optional breakpoints & TTL settings'],
          ['Cache read price', <>~0.1× input; <strong>0.05×</strong> on Opus 5.5 & Sonnet 5.5</>, <>0.1× input (0.05× on some top models)</>],
          ['Cache write price', <>1.25× (5-min TTL) · 2× (1-hour TTL)</>, '1.25× (30-min default) · 2.5× (12-hour option)'],
          ['Lifetime', '5 min default, refreshed by every hit; 1 h option', '30 min default; 12 h option'],
          ['Minimum prefix', '512–4,096 tokens depending on model', '1,024 tokens'],
          ['Check it worked', <><code>usage.cache_read_input_tokens</code></>, <>usage → <code>cached_tokens</code></>],
        ]}
        caption="Multipliers are relative to that model's normal input price. Older OpenAI models cache automatically with no write surcharge but shorter/variable retention. Always confirm on the pricing pages linked at the end."
      />
      <p>
        Break-even is quick. With a 5-minute cache, writing once (1.25×) and reading once (0.1×) costs 1.35× versus 2× uncached, so{' '}
        <strong>two requests already pay off</strong>. In an agent loop every step after the first is a read.
      </p>
      <CumulativeCostChart />

      <h3>How to do it</h3>
      <CodeBlock
        lang="python"
        title="cached_agent.py"
        highlight={[15, 17]}
        code={`
import anthropic

client = anthropic.Anthropic()

# 1) Everything STABLE goes first and never changes byte-for-byte:
SYSTEM = open("prompts/support_agent.md").read()   # no timestamps or names in here!
TOOLS = load_tools()   # same tools, same order, every call (sort them!)

def agent_step(messages: list[dict]):
    return client.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=8000,
        tools=TOOLS,
        # 2) explicit breakpoint at the end of the static prefix (tools + system)
        system=[{"type": "text", "text": SYSTEM, "cache_control": {"type": "ephemeral"}}],
        # 3) automatic caching: a breakpoint that follows the growing conversation
        cache_control={"type": "ephemeral"},
        # 4) volatile stuff (today's date, user profile) goes in messages, at the END
        messages=messages,
    )

resp = agent_step(messages)
u = resp.usage
print(f"written={u.cache_creation_input_tokens} read={u.cache_read_input_tokens} "
      f"uncached={u.input_tokens} out={u.output_tokens}")
# Healthy loop: after step 1, 'read' dwarfs 'uncached'.
# If 'read' stays 0, something is changing the prefix on every call.
`}
        caption="Prefix order is tools → system → messages. Anything that changes early (a datetime, a shuffled tool list, a different model) breaks the cache for everything after it."
      />
      <Callout type="pro" title="Silent cache killers">
        <ul>
          <li>
            <code>datetime.now()</code> or a request ID inside the system prompt. Put it in the latest user message instead.
          </li>
          <li>Tools built from a dict/set with unstable ordering, or JSON with unsorted keys.</li>
          <li>Switching models mid-conversation (caches are per model), or changing thinking/effort settings mid-task.</li>
          <li>Rewriting earlier messages (e.g. trimming old tool results) on every turn. Each rewrite is a new cache miss.</li>
          <li>Traffic gaps longer than the TTL. Use the 1-hour TTL, or a cheap keep-alive request, for human-in-the-loop pauses.</li>
        </ul>
      </Callout>

      <Section id="right-size" emoji="⚖️">
        Lever 2: Right-size the model, then route
      </Section>
      <p>
        The price gap between model tiers is huge. On Anthropic’s late-2026 list prices, Haiku 5.5 is <strong>$0.10 / $0.50</strong> per million tokens,
        Sonnet 5.5 is <strong>$2 / $10</strong> and Opus 5.5 is <strong>$4 / $20</strong>. That’s a 40× spread from smallest to largest. Latency follows a
        similar (smaller) pattern: small models write faster and think less.
      </p>
      <p>
        <strong>Right-sizing</strong> means picking, per job, the smallest model that clears your quality bar <em>on your evals</em>. Many agents are really
        several jobs in a trench coat. The planner may need a big brain. The “summarise this web page” sub-step, the classifier and the
        extract-these-fields step usually don’t.
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🐇" title="Small (Haiku-class)" color="green">
          Classification, routing, extraction, summarising tool output, simple Q&A, sub-agents doing bulk reading.
        </InfoCard>
        <InfoCard icon="🦊" title="Mid (Sonnet-class)" color="blue">
          The everyday agent brain: tool use, coding, multi-step support flows. Often the best quality-per-dollar.
        </InfoCard>
        <InfoCard icon="🦉" title="Big (Opus-class)" color="accent">
          Hard planning, long-horizon tasks, tricky code, high-stakes answers. Use it where a mistake is expensive.
        </InfoCard>
      </CardGrid>
      <Callout type="tip" title="Try the cheap knob first: effort">
        Modern models have an <code>effort</code> setting (low → max) that controls how much they think. Before building a multi-model system, measure the{' '}
        <em>same</em> model at lower effort. It often matches an older model at high effort, and one model means one cache (caches don’t carry across
        models).
      </Callout>

      <h3>Routing and cascades</h3>
      <p>
        A <Term tip="Code (or a small model) that looks at each request and picks which model should handle it.">router</Term> sends each request to the
        right model up front. A <Term tip="Try a cheap model first; only if its answer fails a check, retry with a stronger model.">cascade</Term> tries the
        cheap model first and escalates only when a check fails. Research systems like FrugalGPT showed big savings this way, and gateways like LiteLLM,
        OpenRouter and Martian make it easy to wire up. You’ll meet them in the next chapter.
      </p>
      <CascadeFlow />
      <CodeBlock
        lang="python"
        title="cascade.py"
        code={`
import json
import anthropic

client = anthropic.Anthropic()
SMALL, BIG = "claude-haiku-5-5", "claude-opus-5-5"

SCHEMA = {
    "type": "object",
    "properties": {
        "answer": {"type": "string"},
        "confidence": {"type": "number", "description": "0-1, how sure you are"},
        "needs_escalation": {"type": "boolean"},
    },
    "required": ["answer", "confidence", "needs_escalation"],
    "additionalProperties": False,
}

def ask(model: str, question: str, effort: str) -> dict:
    resp = client.messages.create(
        model=model,
        max_tokens=4000,
        output_config={
            "effort": effort,
            "format": {"type": "json_schema", "schema": SCHEMA},
        },
        messages=[{"role": "user", "content": question}],
    )
    text = next(b.text for b in resp.content if b.type == "text")
    return json.loads(text)   # structured output => always valid JSON, no retry loop

def passes_checks(draft: dict) -> bool:
    # Cheap, deterministic checks first; an LLM judge only if you must.
    return (
        not draft["needs_escalation"]
        and draft["confidence"] >= 0.8
        and len(draft["answer"]) > 0
    )

def answer(question: str) -> dict:
    draft = ask(SMALL, question, effort="low")
    if passes_checks(draft):
        return {"model": SMALL, **draft}
    # escalate only the hard ones
    return {"model": BIG, **ask(BIG, question, effort="high")}
`}
        caption="Self-reported confidence is a weak signal on its own. Prefer real checks (tests pass, schema validates, citations resolve) and calibrate the threshold on your eval set."
      />
      <Callout type="warn" title="When a cascade loses money">
        Escalated requests pay twice and wait twice. If 60% of your traffic escalates, the cascade is slower <em>and</em> pricier than just calling the big
        model. Track the escalation rate, and route clearly-hard requests straight to the big model.
      </Callout>

      <h3>Seeing the trade-off: the Pareto frontier</h3>
      <p>
        Put every configuration you test on one chart: cost per task on x, success rate on y. The ones on the upper-left edge form the{' '}
        <Term tip="The set of options where you can't improve one metric (quality) without worsening another (cost). Everything else is strictly dominated.">Pareto frontier</Term>.
        Your job is to find that edge, then pick the point on it your product can afford.
      </p>
      <ParetoChart />

      <Section id="context" emoji="✂️">
        Lever 3: Send fewer tokens (context trimming & compaction)
      </Section>
      <p>
        Caching makes re-sent tokens cheap, but they still fill the{' '}
        <Term tip="The maximum number of tokens a model can see in one request.">context window</Term>, still add a little latency, and too much junk can
        hurt quality (“context rot”). You covered the techniques in <PostLink to="prompt-and-context-engineering" />. Here’s the cost-focused checklist:
      </p>
      <ul>
        <li>
          <strong>Make tool results small at the source.</strong> Return 10 relevant rows, not 5,000. Strip HTML to text. Paginate. This is the highest-leverage
          fix because it’s done once, before the bloat enters the conversation.
        </li>
        <li>
          <strong>Load tools lazily.</strong> 80 tool definitions can be 15k+ tokens on every call. Tool search / deferred loading lets the model pull in only
          the tools it needs.
        </li>
        <li>
          <strong>Compaction.</strong> When the conversation gets long, summarise the old part into a short note and continue from there. Anthropic offers
          server-side compaction, and most frameworks have a version.
        </li>
        <li>
          <strong>Sub-agents for bulky reading.</strong> A sub-agent reads 40 pages and hands back one paragraph, so the parent’s context stays small.
        </li>
        <li>
          <strong>Cap output.</strong> Ask for concise answers, set sensible <code>max_tokens</code>, and lower effort on simple steps. Remember output is the
          expensive side.
        </li>
      </ul>
      <Callout type="warn" title="Trimming fights caching">
        Every time you edit earlier messages you break the cached prefix after that point. Trim in a few big batches at natural boundaries, not a little
        bit every turn. Otherwise you’ll pay cache-write prices forever.
      </Callout>

      <Section id="fewer-steps" emoji="👣">
        Lever 4: Take fewer steps
      </Section>
      <p>
        Since cost grows roughly with steps² and latency with steps, cutting steps is a double win. The fixes are mostly design, not infrastructure:
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="🧰" title="Better tools" color="blue">
          One <code>get_order_with_shipping(id)</code> beats three chatty calls. Design tools around the <em>task</em>, not around your REST endpoints.
        </InfoCard>
        <InfoCard icon="📝" title="Clearer prompts" color="orange">
          State the goal, the stop condition and what “done” looks like. Vague prompts cause wandering and re-checking.
        </InfoCard>
        <InfoCard icon="🧭" title="Workflows where possible" color="aqua">
          If the steps are always the same, hard-code them (a workflow). Save the open-ended agent loop for genuinely open-ended tasks.
        </InfoCard>
        <InfoCard icon="🛑" title="Budgets & step limits" color="red">
          Set <code>max_steps</code> and a token budget so a confused agent stops instead of burning money. Log runs that hit the cap: they’re your bug list.
        </InfoCard>
      </CardGrid>

      <Section id="parallel" emoji="🔀">
        Lever 5: Parallel tool calls
      </Section>
      <p>
        Modern models can ask for several tools in a single turn: “search flights AND hotels AND weather”. If those calls don’t depend on each other,{' '}
        <strong>run them at the same time</strong>. Wall-clock time drops from the <em>sum</em> of the tool times to the <em>slowest</em> one.
      </p>
      <ParallelTimeline />
      <CodeBlock
        lang="python"
        title="parallel_tools.py"
        code={`
import asyncio
import anthropic

client = anthropic.AsyncAnthropic()

async def run_tool(block) -> dict:
    out = {"type": "tool_result", "tool_use_id": block.id}
    try:
        fn = TOOL_IMPLS[block.name]            # your async tool functions
        out["content"] = str(await fn(**block.input))
    except Exception as e:
        out |= {"content": f"Error: {e}", "is_error": True}   # never drop a result
    return out

async def step(messages, tools):
    resp = await client.messages.create(
        model="claude-sonnet-5-5", max_tokens=8000,
        tools=tools, messages=messages,
    )
    messages.append({"role": "assistant", "content": resp.content})
    calls = [b for b in resp.content if b.type == "tool_use"]
    if calls:
        # Run ALL tool calls concurrently...
        results = await asyncio.gather(*(run_tool(c) for c in calls))
        # ...and return ALL results in ONE user message
        # (splitting them teaches the model to stop calling tools in parallel).
        messages.append({"role": "user", "content": list(results)})
    return resp
`}
      />

      <Section id="streaming" emoji="🌊">
        Lever 6: Streaming (perceived latency)
      </Section>
      <p>
        Streaming doesn’t make the model finish faster, but it changes how the wait <em>feels</em>. Users who see words appearing after 600 ms perceive the
        app as fast, even if the full answer takes 8 seconds. For agents, also stream <strong>progress</strong>: “🔎 Searching flights…”, “📄 Reading 3
        results…”. A silent spinner for 30 seconds feels broken. A narrated 30 seconds feels like work being done.
      </p>
      <Callout type="tip">
        Measure two numbers: <strong>time to first visible token/event</strong> (what users feel) and <strong>total task time</strong> (what your
        infrastructure pays for). Optimise both, but separately. You’ll wire up SSE streaming end-to-end in <PostLink to="production-architecture" />.
      </Callout>

      <Section id="batch" emoji="📦">
        Lever 7: Batch APIs: half price if you can wait
      </Section>
      <p>
        Lots of agent-adjacent work has no user waiting: nightly report generation, re-scoring a dataset, running your eval suite, enriching CRM records.
        Both Anthropic’s Message Batches API and OpenAI’s Batch API give <strong>50% off all tokens</strong> in exchange for async processing. Results come
        back within 24 hours, and usually much faster. Batches stack with caching too.
      </p>
      <Figure caption="Upload thousands of requests at once; collect results later by custom_id.">
        <BatchScene />
      </Figure>
      <CodeBlock
        lang="python"
        title="nightly_batch.py"
        code={`
import anthropic
from anthropic.types.message_create_params import MessageCreateParamsNonStreaming
from anthropic.types.messages.batch_create_params import Request

client = anthropic.Anthropic()

batch = client.messages.batches.create(
    requests=[
        Request(
            custom_id=f"ticket-{t.id}",
            params=MessageCreateParamsNonStreaming(
                model="claude-haiku-5-5",
                max_tokens=1024,
                system=[{
                    "type": "text",
                    "text": TRIAGE_PROMPT,                  # same for every request
                    "cache_control": {"type": "ephemeral"}, # stacks with -50%
                }],
                messages=[{"role": "user", "content": t.body}],
            ),
        )
        for t in yesterdays_tickets   # up to 100,000 requests per batch
    ]
)
print(batch.id, batch.processing_status)
# poll later with client.messages.batches.retrieve(batch.id)

# Later (e.g. a cron job):
for r in client.messages.batches.results(batch.id):
    if r.result.type == "succeeded":
        # results arrive in ANY order: key by custom_id
        save(r.custom_id, r.result.message)
`}
      />

      <Section id="semantic-cache" emoji="🧠">
        Lever 8: Semantic caching (skip the model entirely)
      </Section>
      <p>
        Prompt caching makes the model <em>cheaper</em>. A{' '}
        <Term tip="Store past (question → answer) pairs with an embedding; if a new question is close enough in meaning, return the stored answer without calling the LLM.">
          semantic cache
        </Term>{' '}
        skips it. “What are your opening hours?” and “when do you open?” mean the same thing, so the second one can get the stored answer in ~10 ms for
        ~$0. Tools: RedisVL’s <code>SemanticCache</code>, GPTCache, or the caching built into gateways like LiteLLM and Portkey.
      </p>
      <CodeBlock
        lang="python"
        title="semantic_cache.py (sketch)"
        code={`
import numpy as np

# Tune on real traffic! Too low => wrong answers served confidently.
THRESHOLD = 0.93

def cached_answer(question: str, tenant_id: str) -> str:
    q_vec = embed(question)                                   # any embedding model
    hit = vector_db.nearest(q_vec, filter={"tenant": tenant_id, "kb": KB_VERSION})
    if hit and cosine(q_vec, hit.vector) >= THRESHOLD:
        metrics.incr("semantic_cache.hit")
        return hit.answer                                     # no LLM call at all
    answer = run_agent(question)
    # never cache personal, action-taking or time-sensitive answers
    if is_cacheable(question, answer):
        vector_db.upsert(vector=q_vec, answer=answer, tenant=tenant_id,
                         kb=KB_VERSION, ttl=86_400)
    return answer

def cosine(a, b):
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))
`}
      />
      <Callout type="danger" title="Semantic caches can leak and lie">
        “Cancel my order” and “cancel my order #123” are semantically close but very different. Scope cache entries per tenant (or per user), never cache
        answers that depend on private data or tool actions, add a TTL, and invalidate when your knowledge base changes. Semantic caching suits FAQ-style
        read-only answers, not agents that take actions.
      </Callout>

      <Section id="structured" emoji="🧱">
        Lever 9: Structured outputs (stop paying for retries)
      </Section>
      <p>
        A classic hidden cost: you ask for JSON, get JSON-with-a-friendly-sentence-on-top, the parser fails, and you retry. Every retry is a full extra
        call. <Term tip="An API feature that constrains the model's output to match a JSON schema you provide, so it's always parseable.">Structured outputs</Term>{' '}
        (Anthropic’s <code>output_config.format</code>, OpenAI’s <code>response_format</code> / strict mode, and <code>strict: true</code> on tool
        definitions) make the model’s output match your schema, so you can delete the retry loop. You saw this in <code>cascade.py</code> above.
      </p>

      <Section id="speculative" emoji="🏎️">
        Lever 10: Speculative & parallel strategies
      </Section>
      <p>These trade a bit of extra spend for lower latency. Use them only on paths where seconds really matter:</p>
      <CompareTable
        columns={['Strategy', 'How it works', 'Costs you']}
        rows={[
          ['Hedged requests', 'If a call hasn’t returned by p90 latency, fire a duplicate (maybe to another provider) and take whichever finishes first.', 'A few % extra calls'],
          ['Speculative tool prefetch', 'While the model is still thinking, start the tool you’re 90% sure it will call (e.g. load the user’s account).', 'Wasted tool calls when you guess wrong'],
          ['Parallel drafts', 'Run small + big model at once; show the small answer immediately, swap in the big one if it differs materially.', 'Both models’ tokens'],
          ['Fast / priority tiers', 'Some providers sell faster output speed at a premium (e.g. Claude Opus 5.5 “fast mode” at 2× price for up to ~2.5× output speed).', 'Higher per-token price'],
          ['Pre-warming', 'Send a no-output request to load the cache before the user arrives (e.g. when they open the chat).', 'One cache write'],
        ]}
      />
      <Callout type="note">
        Inside the provider, <em>speculative decoding</em> (a tiny draft model guesses tokens that the big model verifies in bulk) already speeds up
        generation. You get that for free. The strategies above are the application-level cousins.
      </Callout>

      <Section id="finetune" emoji="🎓">
        Lever 11: Fine-tuning & distillation
      </Section>
      <p>
        When one narrow task is a big slice of your traffic, you can teach a small model to do it as well as a big one.{' '}
        <Term tip="Training a smaller 'student' model on outputs produced by a bigger 'teacher' model, so the student learns to imitate the teacher on your task.">Distillation</Term>{' '}
        works like this: run the big model on thousands of real inputs, keep the outputs that pass your evals, and fine-tune a small model on them. The
        student can land within a few points of the teacher, at a fraction of the price and latency.
      </p>
      <Steps>
        <Step title="Prove the task is stable">Fine-tuning freezes behaviour. Don’t do it while you’re still changing the task every week.</Step>
        <Step title="Collect teacher data">Log big-model inputs/outputs in production (with consent / per your data policy) or generate them in batch, which is 50% off.</Step>
        <Step title="Filter with evals">Keep only examples that pass. Garbage in, confident garbage out.</Step>
        <Step title="Fine-tune a small model">In late 2026 that mostly means LoRA on an open-weights model (Qwen, Gemma, gpt-oss…), on a hosted platform or your own GPUs — closed-model fine-tuning is largely gone. Full guide: <PostLink to="fine-tuning-and-rl" />.</Step>
        <Step title="Compare on the held-out eval set">Ship behind a flag; keep the big model as fallback for low-confidence cases.</Step>
      </Steps>
      <Callout type="warn">
        Fine-tuning has hidden costs: data pipelines, retraining when the base model is upgraded, and losing the new model’s improvements. Exhaust prompt
        changes, caching and routing first. Many teams never need to fine-tune at all.
      </Callout>

      <Section id="prompt-opt" emoji="🧬">
        Lever 12: Automatic prompt optimisation
      </Section>
      <p>
        Instead of hand-tweaking prompts, let an optimiser search for better ones against your eval set. <strong>DSPy</strong> treats prompts as
        parameters and offers optimisers like MIPROv2 and <strong>GEPA</strong>. GEPA (“Reflective Prompt Evolution”, 2025) has an LLM read failed traces,
        reflect in plain language on what went wrong, and propose improved prompts. It keeps a Pareto set of candidates and often reaches good results with
        far fewer rollouts than reinforcement learning.
      </p>
      <p>
        Why it’s a <em>cost</em> lever: a well-optimised prompt often lets a <strong>smaller model</strong> hit the quality the big model needed, and
        tighter prompts mean fewer wasted steps.
      </p>
      <CodeBlock
        lang="python"
        title="gepa_optimize.py (DSPy sketch)"
        code={`
import dspy

# the cheap model we want to make good:
dspy.configure(lm=dspy.LM("anthropic/claude-haiku-5-5"))
# a strong model reads failures and writes better prompts:
reflection_lm = dspy.LM("anthropic/claude-opus-5-5")

triage = dspy.ChainOfThought("ticket -> category, priority")

def metric(gold, pred, trace=None, pred_name=None, pred_trace=None):
    score = float(pred.category == gold.category and pred.priority == gold.priority)
    feedback = "correct" if score else f"expected {gold.category}/{gold.priority}"
    # GEPA learns from the text feedback, not just the score
    return dspy.Prediction(score=score, feedback=feedback)

optimizer = dspy.GEPA(metric=metric, auto="light", reflection_lm=reflection_lm)
optimized = optimizer.compile(triage, trainset=train, valset=val)
optimized.save("triage_v2.json")   # then re-run your full eval before shipping!
`}
      />

      <Quiz
        question="Your agent averages 20 steps per task and the bill is 85% input tokens, with cache_read_input_tokens = 0 everywhere. What do you try FIRST?"
        options={[
          { text: 'Fine-tune a smaller model', why: 'Expensive and slow to set up — and it does nothing about re-sent context.' },
          {
            text: 'Find what breaks the prompt prefix (e.g. a timestamp in the system prompt) and turn on caching',
            correct: true,
            why: 'Yes! Re-sent context dominates and nothing is cached — that’s a 5–10× saving on most of the bill with zero quality risk.',
          },
          { text: 'Switch to the Batch API', why: 'Batch needs no user waiting; interactive agents usually can’t wait up to 24h.' },
          { text: 'Ask for shorter outputs', why: 'Output is only 15% of this bill — good hygiene, but not the big lever here.' },
        ]}
      />

      <Section id="calculator" emoji="🧮">
        Play with it: the cost calculator
      </Section>
      <p>
        Plug in your own numbers. The defaults describe a modest support agent: 2,000 runs a day, 8 steps each, ~20k-token context. Notice how steps and
        context size dominate, and how much a good cache hit rate buys back.
      </p>
      <CostCalculator />

      <Section id="cheatsheet" emoji="🗺️">
        Every lever on one page
      </Section>
      <CompareTable
        columns={['Lever', 'Cost', 'Latency', 'Quality risk', 'Effort']}
        rows={[
          ['Prompt caching', <Badge color="green">big ↓</Badge>, <Badge color="green">↓ TTFT</Badge>, <Badge color="green">none</Badge>, 'Low'],
          ['Right-size / routing / cascade', <Badge color="green">big ↓</Badge>, <Badge color="green">↓</Badge>, <Badge color="orange">medium</Badge>, 'Medium'],
          ['Lower effort on easy steps', <Badge color="green">↓</Badge>, <Badge color="green">↓</Badge>, <Badge color="orange">low–med</Badge>, 'Low'],
          ['Trim context / compaction', <Badge color="green">↓</Badge>, <Badge color="green">↓</Badge>, <Badge color="orange">low–med</Badge>, 'Medium'],
          ['Fewer steps (tools/prompts)', <Badge color="green">big ↓</Badge>, <Badge color="green">big ↓</Badge>, <Badge color="green">often ↑</Badge>, 'Medium'],
          ['Parallel tool calls', '≈', <Badge color="green">big ↓</Badge>, <Badge color="green">none</Badge>, 'Low'],
          ['Streaming', '≈', <Badge color="green">feels ↓</Badge>, <Badge color="green">none</Badge>, 'Low'],
          ['Batch API', <Badge color="green">−50%</Badge>, <Badge color="red">↑ (async)</Badge>, <Badge color="green">none</Badge>, 'Low'],
          ['Semantic cache', <Badge color="green">↓ on repeats</Badge>, <Badge color="green">big ↓</Badge>, <Badge color="red">stale/wrong hits</Badge>, 'Medium'],
          ['Structured outputs', <Badge color="green">↓ retries</Badge>, <Badge color="green">↓</Badge>, <Badge color="green">often ↑</Badge>, 'Low'],
          ['Hedging / speculation', <Badge color="red">↑</Badge>, <Badge color="green">↓ p95</Badge>, <Badge color="green">none</Badge>, 'Medium'],
          ['Fine-tune / distil', <Badge color="green">big ↓</Badge>, <Badge color="green">↓</Badge>, <Badge color="orange">medium</Badge>, 'High'],
          ['Prompt optimisation (DSPy/GEPA)', <Badge color="green">↓</Badge>, '≈', <Badge color="green">↑ if evals good</Badge>, 'Medium'],
        ]}
        caption="Rough rules of thumb. Your eval results are the only verdict that counts."
      />

      <Section id="worked-example" emoji="🔬">
        A real-looking optimisation pass
      </Section>
      <p>
        Here’s what one week of disciplined optimisation might look like on a customer-support agent with ~3,000 conversations a day. The numbers are{' '}
        <strong>illustrative</strong> but realistic in shape. Each change was a separate PR, and each was gated on the eval suite.
      </p>
      <Steps>
        <Step title="Fix the cache (day 1)">Moved the date and user profile out of the system prompt; sorted tools; added breakpoints. Hit rate 0% → 86%.</Step>
        <Step title="Shrink tool results (day 2)">The order-lookup tool returned the full order JSON (~6k tokens). Now it returns 12 fields (~400).</Step>
        <Step title="Route the easy half (day 3)">A Haiku-class classifier sends FAQ-type conversations to a small model; everything else stays on Sonnet-class.</Step>
        <Step title="Parallelise & merge tools (day 4)">Merged <code>get_order</code> + <code>get_shipping</code>; enabled parallel tool execution.</Step>
        <Step title="Structured output for the final reply (day 5)">Deleted the JSON-repair retry loop (it fired on ~7% of runs).</Step>
      </Steps>
      <CompareTable
        columns={['Metric', 'Before', 'After', 'Change']}
        highlightCol={2}
        rows={[
          ['Cost per resolved conversation', '$0.118', '$0.024', <Badge color="green">−80%</Badge>],
          ['Monthly LLM bill (~3k convos/day)', '~$10,600', '~$2,200', <Badge color="green">−79%</Badge>],
          ['Avg model calls per conversation', '11.4', '7.1', <Badge color="green">−38%</Badge>],
          ['Avg input tokens per call', '31k', '14k', <Badge color="green">−55%</Badge>],
          ['Cache hit rate (input)', '0%', '86%', <Badge color="green">+86 pts</Badge>],
          ['p50 / p95 time to final answer', '14s / 38s', '7s / 17s', <Badge color="green">≈ −50%</Badge>],
          ['Eval: resolved correctly', '81.0%', '82.5%', <Badge color="blue">+1.5 (within noise)</Badge>],
          ['Eval: safety/policy violations', '0.4%', '0.4%', <Badge color="blue">unchanged</Badge>],
        ]}
        caption="Illustrative before/after of an optimisation pass. Note quality held — if it had dropped, the change would have been reverted."
      />
      <Reveal title="Go deeper: what got reverted that week">
        <p>
          Two experiments <em>failed</em> and were rolled back, which is the system working as intended:
        </p>
        <ul>
          <li>
            <strong>Aggressive compaction every 4 turns</strong>: input tokens dropped another 20%, but the agent started forgetting order numbers the user had
            given earlier. Resolution rate −4 pts. Reverted, and compaction now triggers only above 100k tokens.
          </li>
          <li>
            <strong>Semantic cache on all queries</strong>: a 22% hit rate looked great, until evals caught it answering “where is my order?” with another
            customer’s tracking status template. Now limited to the public FAQ intent, scoped per tenant.
          </li>
        </ul>
      </Reveal>

      <Quiz
        question="A cascade sends every request to a small model first and escalates to a big model on failure. Eval shows 65% of requests escalate. What’s true?"
        options={[
          { text: 'It’s still cheaper, because the small model is so cheap', why: 'Escalated requests pay for both models AND wait for both — with 65% escalation that overhead dominates.' },
          {
            text: 'It’s probably slower and costlier than calling the big model directly; route clearly-hard requests straight to it',
            correct: true,
            why: 'Right. Cascades win only when most traffic passes at the cheap tier. Fix the router or skip the cascade.',
          },
          { text: 'Lower the confidence threshold until fewer requests escalate', why: 'That just ships more wrong answers. Tune thresholds on evals, not on cost alone.' },
        ]}
      />

      <Section id="playbook" emoji="📋">
        Your optimisation playbook
      </Section>
      <CodeTabs
        tabs={[
          {
            label: 'Checklist',
            lang: 'markdown',
            code: `## Before you touch anything
- [ ] Eval suite runs in CI and reports success, cost/task, p50/p95, steps
- [ ] Every LLM call logs usage (input/cache_read/cache_write/output)
      plus model and latency

## Free wins (no quality risk)
- [ ] Stable prefix: tools sorted, no timestamps/IDs in system prompt
- [ ] cache_control breakpoints; verify cache_read_input_tokens > 0
- [ ] Parallel tool execution; all results returned in one message
- [ ] Structured outputs instead of parse-and-retry
- [ ] Stream tokens + progress events to the UI
- [ ] Anything nobody waits for → Batch API (−50%)

## Trade-offs (gate each on evals)
- [ ] Lower effort on simple steps
- [ ] Smaller model for sub-tasks / routing / cascade
- [ ] Smaller tool results; compaction above a high threshold
- [ ] Semantic cache for public, read-only FAQs only
- [ ] Prompt optimisation (DSPy/GEPA) → maybe a smaller model passes
- [ ] Distil/fine-tune only for stable, high-volume tasks`,
          },
          {
            label: 'Usage logging',
            lang: 'python',
            code: `# Log this for EVERY call; aggregate per task in your observability tool.
def log_usage(run_id: str, step: int, model: str, resp, started: float, ended: float):
    u = resp.usage
    metrics.emit("llm_call", {
        "run_id": run_id, "step": step, "model": model,
        "input": u.input_tokens,
        "cache_read": u.cache_read_input_tokens or 0,
        "cache_write": u.cache_creation_input_tokens or 0,
        "output": u.output_tokens,
        "latency_s": round(ended - started, 3),
        "stop_reason": resp.stop_reason,
    })`,
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'Agents re-send their whole context every step, so input tokens grow roughly with steps². That’s where most of the money goes.',
          'Prompt caching is the first, free lever: stable prefix first, volatile stuff last; reads cost ~0.05–0.1× and break-even is about two requests.',
          'Right-size per job: small models for simple sub-tasks, try lower effort before multi-model setups, and use cascades only when most traffic passes the cheap tier.',
          'Fewer steps (better tools, clearer prompts, workflows) and parallel tool calls cut both cost and latency; streaming cuts perceived latency.',
          'Batch APIs are 50% off for anything nobody is waiting on. Semantic caches help for public FAQs but can leak or go stale.',
          'Judge cost per completed task, plot the quality–cost Pareto frontier, and gate every change on evals before and after.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching" target="_blank" rel="noreferrer">
            Anthropic: Prompt caching
          </a>{' '}
          and{' '}
          <a href="https://platform.claude.com/docs/en/about-claude/pricing" target="_blank" rel="noreferrer">
            Pricing
          </a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/batch-processing" target="_blank" rel="noreferrer">
            Anthropic: Message Batches API
          </a>
        </li>
        <li>
          <a href="https://developers.openai.com/api/docs/guides/prompt-caching" target="_blank" rel="noreferrer">
            OpenAI: Prompt caching guide
          </a>{' '}
          and{' '}
          <a href="https://platform.openai.com/docs/guides/batch" target="_blank" rel="noreferrer">
            Batch API
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2305.05176" target="_blank" rel="noreferrer">
            FrugalGPT: How to Use LLMs While Reducing Cost and Improving Performance (Chen et al., 2023)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2406.18665" target="_blank" rel="noreferrer">
            RouteLLM: Learning to Route LLMs with Preference Data (2024)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2507.19457" target="_blank" rel="noreferrer">
            GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning (2025)
          </a>{' '}
          and{' '}
          <a href="https://dspy.ai/" target="_blank" rel="noreferrer">
            DSPy docs
          </a>
        </li>
        <li>
          <a href="https://redis.io/docs/latest/develop/ai/redisvl/user_guide/llmcache/" target="_blank" rel="noreferrer">
            RedisVL: Semantic caching for LLMs
          </a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/building-effective-agents" target="_blank" rel="noreferrer">
            Anthropic: Building effective agents
          </a>{' '}
          (workflows vs. agents: the best way to take fewer steps)
        </li>
      </ul>

      <p>
        Next up: <PostLink to="fine-tuning-and-rl" />. When prompting, caching and routing run out of road, you can change the model itself: fine-tuning,
        preference tuning and reinforcement learning for agents.
      </p>
    </>
  )
}
