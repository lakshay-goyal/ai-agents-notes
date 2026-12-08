import {
  Badge,
  BestPractices,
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
import { CacheHitChart, CumulativeCostChart, ParetoChart, TokensPerStepChart, ToolTokensChart } from './charts'
import { CostCalculator } from './CostCalculator'
import { BatchScene, BudgetLayersScene, CachingFlow, CascadeFlow, SnowballScene, ToolSearchFlow } from './scenes'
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
          <li>
            Editing the system prompt mid-session to inject new instructions. On current Claude models, append a <code>{'{"role": "system", …}'}</code>{' '}
            message to <code>messages</code> instead: the cached prefix stays intact.
          </li>
          <li>
            Adding or removing tools mid-session. Declare them all up front with <code>defer_loading</code> and let tool search append them (Lever 3).
          </li>
          <li>One turn appending more than ~20 content blocks: the cache only looks back ~20 blocks for the previous entry, so add a breakpoint mid-turn.</li>
        </ul>
      </Callout>

      <h3>Choosing a TTL (and keeping the cache warm)</h3>
      <p>
        A cache read refreshes the timer for free, and the clock starts when the request <em>starts</em>. So the right TTL depends on the gap between
        requests that share a prefix, not on how long a whole conversation lasts:
      </p>
      <CompareTable
        columns={['Gap between requests sharing the prefix', 'What to do', 'Why']}
        rows={[
          ['Under 5 minutes (agent loops, busy chat)', <>Default 5-minute TTL</>, 'Every request keeps it warm; the 1-hour write (2×) would buy nothing'],
          ['5–60 minutes (human approvals, slow tools)', <><code>ttl: "1h"</code>, or a <code>max_tokens: 0</code> keep-alive just before expiry</>, 'One 2× write beats repeated 1.25× rewrites; the keep-alive costs only a cache read'],
          ['Over an hour (nightly jobs, rare tenants)', 'Pre-warm on a schedule, or accept the cold miss', 'No TTL spans it; a warm-up right before the burst hides the first-request latency'],
          ['Prefix differs per user/request', 'Don’t pre-warm; move the shared part earlier', 'There is nothing shared to warm'],
        ]}
        caption="Anthropic’s break-even: 5-min TTL pays off at 2 requests (1.25× + 0.1× vs 2×); 1-hour TTL needs ~3 (2× + 0.2× vs 3×). A max_tokens: 0 request runs prefill only, writes the cache and returns no output."
      />

      <h3>Monitor cache health like an SLO</h3>
      <p>
        Caching is the lever that breaks <em>silently</em>. Nothing errors when someone adds a timestamp to the prompt; the bill just goes up 5×.
        So treat the <strong>cache hit rate</strong> as a production metric: compute it per route from the usage fields, put it on a dashboard next to
        p95 latency, and alert when it drops.
      </p>
      <CacheHitChart />
      <CodeBlock
        lang="python"
        title="cache_health.py"
        code={`
def cache_hit_rate(u) -> float:
    """Share of input tokens served from cache for ONE call."""
    read = u.cache_read_input_tokens or 0
    write = u.cache_creation_input_tokens or 0
    total = read + write + u.input_tokens
    return read / total if total else 0.0

# Emit per call, tagged by route + prompt version; alert on the route-level p50.
metrics.gauge("llm.cache_hit_rate", cache_hit_rate(resp.usage),
              tags={"route": route, "prompt_version": PROMPT_VERSION, "model": model})

# Finding the culprit: Anthropic's cache diagnostics (beta) compares this request
# with the previous one server-side and tells you WHERE they diverged
# (model, system, tools or message history). Opt in on every request.
resp = client.beta.messages.create(
    model="claude-sonnet-5-5", max_tokens=16000,
    betas=["cache-diagnosis-2026-04-07"],
    diagnostics={"previous_message_id": prev_id},   # None on the first turn
    system=SYSTEM_BLOCKS, tools=TOOLS, messages=messages,
)
print(resp.diagnostics)
`}
        caption="Healthy loop: after the first call, cache_read dwarfs input_tokens and cache_write is about one turn’s worth. If cache_write is near the whole conversation every time, something upstream of the breakpoint changes per call."
      />
      <Callout type="pro" title="Add a cache test to CI">
        Send the same representative request twice and fail the build if the second call’s <code>cache_read_input_tokens</code> is 0. It costs a few
        cents and catches the “someone put <code>now()</code> in the prompt” regression before it reaches the invoice.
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
      <h3>Try the cheap knob first: effort</h3>
      <p>
        Modern models have an <code>effort</code> setting (<code>low</code> → <code>medium</code> → <code>high</code> → <code>xhigh</code> →{' '}
        <code>max</code>, in <code>output_config</code>) that controls how much they think and how many tool calls they make. Before building a
        multi-model system, sweep the <em>same</em> model across effort levels on your eval set. Lower effort on a new model often matches an older
        model at high effort, and one model means one cache (caches don’t carry across models).
      </p>
      <ul>
        <li>
          <strong>Defaults differ per model.</strong> Claude Opus 5.5 and Haiku 5.5 default to <code>medium</code>; Sonnet 5.5 defaults to{' '}
          <code>high</code>. Set effort explicitly per route so a model upgrade doesn’t silently change your spend.
        </li>
        <li>
          <strong>What to expect.</strong> Research/Q&amp;A curves tend to be flat (low/medium gives most of the quality for a fraction of the cost).
          Long-horizon coding is a real trade-off. Only your sweep can tell.
        </li>
        <li>
          <strong>Re-run failures higher.</strong> If you have a checker (tests, a validator), run everything at <code>low</code> and retry only the
          failures at <code>high</code>. Anthropic reports this matching the all-high pass rate for a little over half the cost on its coding runs.
        </li>
        <li>
          <strong>Don’t flip effort mid-conversation.</strong> Changing top-level effort (or thinking settings, or the model) restarts the cache. Pick
          per route, or use the per-message effort beta where supported, which keeps the cached prefix.
        </li>
      </ul>

      <h3>Routing and cascades</h3>
      <p>
        A <Term tip="Code (or a small model) that looks at each request and picks which model should handle it.">router</Term> sends each request to the
        right model up front. A <Term tip="Try a cheap model first; only if its answer fails a check, retry with a stronger model.">cascade</Term> tries the
        cheap model first and escalates only when a check fails. Research systems like FrugalGPT showed big savings this way, and gateways like LiteLLM,
        OpenRouter and Portkey make it easy to wire up (see the LLM-gateway section of <PostLink to="production-architecture" />).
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

      <Section id="lazy-tools" emoji="🧳">
        Lever 3: Lazy-load your tools (tool search)
      </Section>
      <p>
        Here’s a cost most teams don’t notice until they connect their fifth MCP server. Every tool definition (name, description, JSON schema) is
        part of the prompt, on <em>every</em> call. A GitHub server alone can be dozens of tools. Anthropic’s docs give a typical setup (GitHub,
        Slack, Sentry, Grafana, Splunk) at <strong>~55k tokens of definitions before the model does any work</strong>. In a 12-step run that’s
        660k tokens of mostly-unused schemas, plus worse tool choice: selection accuracy drops once a model sees more than ~30–50 tools.
      </p>
      <Callout type="analogy">
        Eager loading is carrying your whole toolbox up the ladder for every job. Lazy loading is carrying a tape measure and a phone, and calling down
        for the exact wrench when you need it.
      </Callout>
      <p>
        The fix is{' '}
        <Term tip="Instead of putting every tool definition in the prompt, mark most tools as deferred. The model gets a search tool, finds the few tools it needs, and only those definitions are loaded into context.">
          lazy (deferred) tool loading
        </Term>
        . You still declare every tool, but mark most of them <code>defer_loading: true</code> and add a <strong>tool search</strong> tool. The model
        starts with only the search tool and a few “hot” tools, searches when it needs more, and the API appends just the matches.
      </p>
      <ToolSearchFlow />
      <ToolTokensChart />
      <CodeTabs
        tabs={[
          {
            label: 'Your own tools',
            lang: 'python',
            title: 'lazy_tools.py',
            code: `import anthropic

client = anthropic.Anthropic()

# The 3-5 tools used on most requests stay loaded; everything else is deferred.
HOT = {"search_docs", "get_ticket", "reply_to_customer"}

def build_tools(all_tools: list[dict]) -> list[dict]:
    tools = [{"type": "tool_search_tool_bm25_20251119",   # natural-language search
              "name": "tool_search_tool_bm25"}]           # (or the _regex_ variant)
    # stable order = stable cache
    for t in sorted(all_tools, key=lambda t: t["name"]):
        tools.append(t if t["name"] in HOT else {**t, "defer_loading": True})
    return tools

TOOLS = build_tools(load_all_tool_schemas())   # e.g. 80 tools from 5 services

resp = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=16000,
    # send ALL definitions every time; the API searches them server-side
    tools=TOOLS,
    system=[{
        "type": "text",
        # tell the model what it can find, so it knows to search
        "text": SYSTEM + "\\nYou can search for GitHub, Slack, Sentry and Jira tools.",
        # cache breakpoint here: a deferred tool can't carry cache_control
        "cache_control": {"type": "ephemeral"},
    }],
    messages=messages,
)
# Pass resp.content back unchanged (it holds the search blocks);
# discovered tools stay available on later turns without searching again.`,
          },
          {
            label: 'MCP servers',
            lang: 'python',
            title: 'lazy_mcp.py',
            code: `# With the MCP connector, defer a whole server at once via default_config.
resp = client.beta.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=16000,
    betas=["mcp-client-2025-11-20"],
    mcp_servers=[
        {"type": "url", "name": "github", "url": "https://mcp.example.com/github"},
        {"type": "url", "name": "sentry", "url": "https://mcp.example.com/sentry"},
    ],
    tools=[
        {"type": "tool_search_tool_bm25_20251119", "name": "tool_search_tool_bm25"},
        {"type": "mcp_toolset", "mcp_server_name": "github",
         "default_config": {"defer_loading": True}},
        {"type": "mcp_toolset", "mcp_server_name": "sentry",
         "default_config": {"defer_loading": True}},
    ],
    messages=messages,
)`,
          },
        ]}
      />
      <CompareTable
        columns={['', 'Eager (all tools up front)', 'Lazy (tool search + defer)']}
        highlightCol={2}
        rows={[
          ['Fixed tokens per call', 'Grows with every tool/server', 'Search tool + a few hot tools'],
          ['Tool-choice accuracy', 'Degrades past ~30–50 tools', 'Stays high: the model sees a focused set'],
          ['Prompt cache', 'Stable if the list never changes', 'Stable: discovered schemas are appended, not swapped in'],
          ['Extra latency', 'None', 'One search round-trip the first time a tool is needed'],
          ['Best when', '< 10 small tools, all used often', '10+ tools, > 10k tokens of schemas, several MCP servers'],
        ]}
      />
      <Callout type="pro" title="Making lazy loading work well">
        <ul>
          <li>
            <strong>Name tools for search.</strong> Namespace by service (<code>github_create_pr</code>, <code>slack_post_message</code>) and put the
            words users actually say into descriptions. The search matches names, descriptions and argument names.
          </li>
          <li>
            <strong>Don’t swap the tool list per turn yourself.</strong> A home-made “pick 5 tools with embeddings each turn” router changes the{' '}
            <code>tools</code> array, which busts the cache every turn. If you need custom search (embeddings), return <code>tool_reference</code>{' '}
            blocks from your own search tool so the API appends them.
          </li>
          <li>
            <strong>Log what gets discovered.</strong> Tools that are searched for constantly should become hot; tools never found are dead weight or
            badly described.
          </li>
          <li>
            <strong>Other providers.</strong> OpenAI’s Responses API has the same idea (a <code>tool_search</code> tool plus{' '}
            <code>defer_loading</code> on functions or MCP servers, GPT-5.4 and later). Agent frameworks without native support can mimic it with a
            “find_tools” meta-tool.
          </li>
        </ul>
      </Callout>
      <p>
        The same “load on demand” principle applies to instructions: <strong>Agent Skills</strong> keep only a one-line description of each skill in
        context and load the full instructions when relevant, and <strong>programmatic tool calling</strong> lets the model call tools from inside a
        code-execution script so bulky intermediate results never enter the context (Anthropic reports ~24% fewer input tokens on agentic search
        benchmarks). The tool-design side of all this is in <PostLink to="tools-and-mcp" />.
      </p>

      <Section id="context" emoji="✂️">
        Lever 4: Send fewer tokens (context editing & compaction)
      </Section>
      <p>
        Caching makes re-sent tokens cheap, but they still fill the{' '}
        <Term tip="The maximum number of tokens a model can see in one request.">context window</Term>, still add a little latency, and too much junk can
        hurt quality (“context rot”). You covered the techniques in <PostLink to="prompt-and-context-engineering" />. Here’s the cost-focused checklist,
        roughly in order of payoff:
      </p>
      <ul>
        <li>
          <strong>Make tool results small at the source.</strong> Return 10 relevant rows, not 5,000. Strip HTML to text. Paginate. Give list tools{' '}
          <code>limit</code>/<code>fields</code> parameters. This is the highest-leverage fix because it’s done once, before the bloat enters the
          conversation.
        </li>
        <li>
          <strong>Downscale images and PDFs.</strong> Image tokens scale with pixel area, not with information. A 4K screenshot costs several times
          what a 1280×720 one does and usually tells the model the same thing.
        </li>
        <li>
          <strong>Gate unbounded input.</strong> Count tokens before you send (Anthropic’s free <code>count_tokens</code> endpoint) and route oversized
          uploads to the Files API, a summariser or a polite error, instead of discovering the size on the invoice.
        </li>
        <li>
          <strong>Sub-agents for bulky reading.</strong> A sub-agent reads 40 pages and hands back one paragraph, so the parent’s context stays small. It
          starts its own cache, so use it for genuinely bulky, self-contained work.
        </li>
        <li>
          <strong>Clear or compact long sessions</strong> (below). These are tools for staying inside the context window. They are not automatic
          savings.
        </li>
      </ul>

      <h3>Context editing vs. compaction vs. sub-agents</h3>
      <CompareTable
        columns={['Technique', 'What it does', 'Cost effect', 'Use when']}
        rows={[
          [
            <>
              <Term tip="Server-side removal of old tool results (and optionally tool inputs or thinking blocks) once the conversation passes a threshold. The model sees a placeholder instead.">
                Context editing
              </Term>
              <br />
              <code>clear_tool_uses_20250919</code>
            </>,
            'Drops old tool results above a token threshold, keeps the last N',
            'Each clear rewrites the cached prefix → one cache write. Can cost MORE than it saves if it fires often',
            'Long tool-heavy loops whose old results are stale (search pages, file dumps)',
          ],
          [
            <>
              Compaction
              <br />
              <code>compact_20260112</code>
            </>,
            'Summarises everything before a point into a compaction block',
            'Pays in very long sessions (Anthropic measured roughly a third off one long run); nothing on short ones',
            'Sessions that would otherwise overflow the window',
          ],
          ['Sub-agent', 'Bulky work happens in a separate context; one summary comes back', 'Fresh prefix, no shared cache', 'Self-contained research/reading steps'],
          ['Client-side trimming', 'You rewrite earlier messages yourself', 'Breaks the cache AND, on the newest models, invalidates earlier thinking blocks', 'Avoid on current models; prefer the server-side edits'],
        ]}
      />
      <CodeTabs
        tabs={[
          {
            label: 'Clear old tool results',
            lang: 'python',
            title: 'context_editing.py',
            code: `resp = client.beta.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=16000,
    betas=["context-management-2025-06-27"],
    tools=TOOLS,
    messages=messages,
    context_management={"edits": [{
        "type": "clear_tool_uses_20250919",
        # fire rarely, and only in big chunks (each clear = one cache write)
        "trigger": {"type": "input_tokens", "value": 150_000},
        "clear_at_least": {"type": "input_tokens", "value": 40_000},
        "keep": {"type": "tool_uses", "value": 4},   # keep the latest 4 results
        "exclude_tools": ["memory"],                  # never clear these
    }]},
)
# log every clear: you want to see how often you pay that cache write
for e in resp.context_management.applied_edits:
    log.info("cleared %s tool uses / %s tokens", e.cleared_tool_uses, e.cleared_input_tokens)`,
          },
          {
            label: 'Server-side compaction',
            lang: 'python',
            title: 'compaction.py',
            code: `resp = client.beta.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=16000,
    betas=["compact-2026-01-12"],
    tools=TOOLS,
    messages=messages,
    # summarises earlier context once input passes the trigger (default 150k tokens)
    context_management={"edits": [{"type": "compact_20260112"}]},
)
# CRITICAL: append the full content, not just the text. The compaction block
# replaces the old history on the next request; dropping it silently loses the state.
messages.append({"role": "assistant", "content": resp.content})`,
          },
        ]}
      />
      <Callout type="warn" title="Trimming fights caching">
        Every time you edit earlier messages you break the cached prefix after that point. Set triggers high, clear in a few big batches
        (<code>clear_at_least</code>), and never trim a little every turn, or you’ll pay cache-write prices forever. On the newest Claude models,
        client-side rewrites of history also invalidate the model’s earlier reasoning blocks, which is another reason to let the server do the
        editing.
      </Callout>

      <Section id="output-budgets" emoji="🧾">
        Lever 5: Output caps, stop conditions & task budgets
      </Section>
      <p>
        Output tokens cost ~5× input, and thinking counts as output. Three tools keep them in check, and they do different jobs:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="✂️" title="max_tokens = backstop" color="orange">
          The model never sees it. Hitting it cuts the answer mid-thought (<code>stop_reason: "max_tokens"</code>), which usually means a retry. Set it
          generously (Anthropic suggests ~64k for agentic work, streamed) and treat hitting it as a failed attempt, not a cost saving.
        </InfoCard>
        <InfoCard icon="📐" title="Shape in the prompt" color="blue">
          To get shorter answers, say exactly what you want (“3 bullets, ≤ 15 words each”) with an example, or use structured outputs. To get shorter{' '}
          <em>thinking</em>, lower effort. A stop sequence like <code>&lt;CANNOT_PROCEED&gt;</code> lets the model bail out early instead of explaining at
          length.
        </InfoCard>
        <InfoCard icon="⏳" title="Task budgets (beta)" color="accent">
          A token budget the model <em>can see</em> for a whole agentic loop, so it paces itself and wraps up gracefully instead of being cut off. Set
          it from your p90 usage, then tighten while watching evals.
        </InfoCard>
      </CardGrid>
      <CodeBlock
        lang="python"
        title="task_budget.py"
        code={`
with client.beta.messages.stream(
    model="claude-opus-5-5",
    max_tokens=64000,                       # the hard backstop
    betas=["task-budgets-2026-03-13"],
    output_config={
        "effort": "medium",
        # advisory: the model sees a countdown and paces its tool calls (min 20,000)
        "task_budget": {"type": "tokens", "total": 60_000},
    },
    tools=TOOLS,
    messages=messages,
) as stream:
    resp = stream.get_final_message()
`}
        caption="A task budget steers the model; it doesn’t stop it. Keep your own hard step and dollar caps (see “Spend guardrails” below), and set the budget once per task: changing it mid-task restarts the cache."
      />

      <Section id="fewer-steps" emoji="👣">
        Lever 6: Take fewer steps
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
        Lever 7: Parallel tool calls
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
        Lever 8: Streaming (perceived latency)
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
      <Callout type="warn" title="Thinking models look frozen by default">
        On current Claude models, thinking is billed and happens either way, but its text is <em>omitted</em> from the stream by default. A user sees a
        long silence, then the answer. If you stream to people, set <code>thinking.display</code> to <code>"summarized"</code> (or the newer{' '}
        <code>"updates"</code> beta for short progress notes between tool calls) and render it as a “thinking…” panel. It changes nothing about cost,
        only about how long the wait <em>feels</em>.
      </Callout>
      <p>
        When raw speed matters more than price on a specific path (a live demo, a voice turn), some providers sell it directly: Claude Opus 5.5’s{' '}
        <code>speed: "fast"</code> runs the same model at up to ~2.5× output tokens per second for 2× the price. Switching speed restarts the cache, so
        choose it per route, not per request.
      </p>

      <Section id="batch" emoji="📦">
        Lever 9: Batch APIs: half price if you can wait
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
      <Callout type="note" title="Batch gotchas">
        <ul>
          <li>
            <strong>Single-shot only.</strong> A batch request can’t run a tool loop. Pre-fetch inputs so each item is one call, or keep the agent
            interactive and batch only its bulk sub-steps (classification, extraction, eval grading).
          </li>
          <li>
            <strong>24 hours is an expiry, not an SLA.</strong> Handle <code>errored</code> and <code>expired</code> results and resubmit them; never key
            results by position.
          </li>
          <li>
            <strong>The discount stacks with caching</strong>, but cache hits inside a big concurrent batch are best-effort. Put the shared prefix first
            and measure.
          </li>
          <li>
            <strong>Your eval suite is the perfect batch job.</strong> Running nightly evals through the Batch API halves the cost of the measurement
            loop this whole chapter depends on.
          </li>
        </ul>
      </Callout>

      <Section id="semantic-cache" emoji="🧠">
        Lever 10: Semantic caching (skip the model entirely)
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
      <p>
        Two more rules make semantic caches survivable in production. First, the cache key is more than the question: include the tenant, locale,
        model, <strong>prompt version</strong> and knowledge-base version, so a prompt change or a re-index can’t serve answers written under the old
        rules. Second, measure the <strong>false-hit rate</strong>, not just the hit rate: sample a few hundred hits a week, have an LLM judge (or a
        human) check whether the cached answer really answers the new question, and raise the threshold until that number is near zero.
      </p>

      <Section id="structured" emoji="🧱">
        Lever 11: Structured outputs (stop paying for retries)
      </Section>
      <p>
        A classic hidden cost: you ask for JSON, get JSON-with-a-friendly-sentence-on-top, the parser fails, and you retry. Every retry is a full extra
        call. <Term tip="An API feature that constrains the model's output to match a JSON schema you provide, so it's always parseable.">Structured outputs</Term>{' '}
        (Anthropic’s <code>output_config.format</code>, OpenAI’s <code>response_format</code> / strict mode, and <code>strict: true</code> on tool
        definitions) make the model’s output match your schema, so you can delete the retry loop. You saw this in <code>cascade.py</code> above.
      </p>

      <Section id="speculative" emoji="🏎️">
        Lever 12: Speculative & parallel strategies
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
        Lever 13: Fine-tuning & distillation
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
        Lever 14: Automatic prompt optimisation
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

      <Section id="spend-guardrails" emoji="🧯">
        Spend guardrails: attribution, budgets & kill-switches
      </Section>
      <p>
        Everything so far lowers the <em>average</em> cost. Production also needs to survive the <em>worst</em> case: an agent stuck calling the same
        tool 400 times, a prompt-injected document that triggers an endless research loop, one enterprise tenant whose usage triples overnight, or a
        bot hammering your public endpoint. Those don’t show up in averages. They show up as a five-figure invoice. The defence is layered:
      </p>
      <Figure caption="Spend protection in layers: each one catches what the one before missed. A per-call cap can’t stop a runaway loop; a per-run cap can’t stop 10,000 runs; a workspace limit is the last line, not the first." wide>
        <BudgetLayersScene />
      </Figure>

      <h3>1. Attribute every token</h3>
      <p>
        You can’t control what you can’t see. Tag every model call with <strong>tenant, user, feature/route, prompt version, model and run ID</strong>,
        and compute its dollar cost from the usage fields (all four of them, with the right cache multipliers). Then “cost per resolved ticket for
        tenant X on feature Y” is one query. On the provider side, use separate API keys or{' '}
        <Term tip="A sub-division of an Anthropic organisation with its own API keys, rate limits and spend limits. Useful for separating apps, environments or teams.">workspaces</Term>{' '}
        per app and environment so the console and the Usage &amp; Cost Admin API break spend down for you, and reconcile your own numbers against
        theirs monthly. Your <PostLink to="observability" /> stack is where these tags live.
      </p>

      <h3>2. Cap every run, and detect loops</h3>
      <CodeBlock
        lang="python"
        title="run_budget.py"
        code={`
import hashlib, json

# $ per million tokens (input, output). Check the pricing page; these change.
PRICES = {
    "claude-haiku-5-5": (0.10, 0.50),
    "claude-sonnet-5-5": (2.0, 10.0),
    "claude-opus-5-5": (4.0, 20.0),
}
# cache-read multiplier (x input price); 5-minute cache writes are 1.25x
CACHE_READ = {"claude-haiku-5-5": 0.10, "claude-sonnet-5-5": 0.05,
              "claude-opus-5-5": 0.05}
CACHE_WRITE_5M = 1.25

class BudgetExceeded(Exception): ...

class RunBudget:
    def __init__(self, tenant: str, feature: str,
                 max_usd=0.50, max_steps=30, max_repeats=3):
        self.tenant, self.feature = tenant, feature
        self.max_usd, self.max_steps = max_usd, max_steps
        self.max_repeats = max_repeats
        self.usd, self.steps, self.seen = 0.0, 0, {}

    def charge(self, model: str, u) -> float:
        inp, out = PRICES[model]
        cost = (u.input_tokens * inp
                + (u.cache_read_input_tokens or 0) * inp * CACHE_READ[model]
                + (u.cache_creation_input_tokens or 0) * inp * CACHE_WRITE_5M
                + u.output_tokens * out) / 1e6
        self.usd += cost
        self.steps += 1
        metrics.incr("llm.cost_usd", cost,
                     tags=dict(tenant=self.tenant, feature=self.feature, model=model))
        if self.usd > self.max_usd or self.steps > self.max_steps:
            raise BudgetExceeded(f"over budget: \${self.usd:.3f} / {self.steps} steps")
        return cost

    def check_tool_call(self, name: str, args: dict):
        """Same tool + same arguments N times = the agent is stuck."""
        raw = f"{name}:{json.dumps(args, sort_keys=True)}"
        key = hashlib.sha256(raw.encode()).hexdigest()
        self.seen[key] = self.seen.get(key, 0) + 1
        if self.seen[key] > self.max_repeats:
            raise BudgetExceeded(f"loop: {name} x{self.seen[key]} with identical args")

# In the agent loop:
#   if flags.is_on("agents.kill_switch", tenant=tenant): stop before the model call
#   if not quota.try_spend(tenant, estimate): return a friendly "limit reached"
#   budget.charge(model, resp.usage)
#   for each tool_use block: budget.check_tool_call(block.name, block.input)
`}
        caption="On BudgetExceeded, end the run gracefully: save state, tell the user what was done, and log the run. Runs that hit the cap are your best bug reports."
      />

      <h3>3. Quotas, rate limits and the big red button</h3>
      <ul>
        <li>
          <strong>Per-tenant / per-user quotas</strong> (daily dollars or tokens) enforced before the call, with a clear message when hit. Free tiers
          and public endpoints also need request rate limits and bot protection: an unauthenticated agent endpoint is an open tab on your card.
        </li>
        <li>
          <strong>Anomaly alerts</strong> on spend per tenant per hour versus its own baseline (e.g. 3× the trailing 7-day same-hour average), not just a
          monthly total that tells you after the damage.
        </li>
        <li>
          <strong>A kill switch</strong>: a feature flag that disables an agent, a tool or a tenant in seconds without a deploy. Test it like a fire
          drill.
        </li>
        <li>
          <strong>Provider-side backstops</strong>: workspace spend and rate limits at the provider, and gateway budgets per virtual key (LiteLLM,
          Portkey). These are the last line, because they stop <em>everything</em> in that workspace.
        </li>
      </ul>
      <Callout type="danger" title="Cost is also a security problem">
        “Denial of wallet” is a real attack: prompts or documents crafted to make your agent loop, fan out or generate maximum output. OWASP lists it
        under unbounded consumption. Budgets, loop detectors and per-user limits are your defence; see <PostLink to="security-and-guardrails" />.
      </Callout>

      <Section id="reliability" emoji="🛟">
        Rate limits, failover & latency SLOs
      </Section>
      <p>
        Cost and latency optimisation meet reliability at the provider boundary. A few rules keep a cheap, fast agent from becoming a flaky one. The
        full gateway setup is in <PostLink to="production-architecture" />.
      </p>
      <CompareTable
        columns={['Problem', 'Do this', 'Watch out for']}
        rows={[
          ['429 rate limited', <>Honour <code>retry-after</code>; exponential backoff with jitter (SDKs retry 429/5xx twice by default)</>, 'Retry storms: cap total retries per run and per tenant'],
          ['Provider outage / overload', 'Fail over to the same model on another platform first (Claude API → Bedrock / Vertex / Foundry), then to a different model', 'A fallback starts with a cold cache, and a different model needs its own evals'],
          ['Data residency', <>Pin the region (e.g. <code>inference_geo</code> on the Claude API, regional endpoints on clouds)</>, 'Regional pricing and capacity can differ'],
          ['p95 latency spikes', 'Per-call timeouts, hedged requests on the hottest paths, stream early', 'Hedging multiplies spend; use it only where seconds pay'],
          ['Refusals on the newest models', <>Handle <code>stop_reason: "refusal"</code>; opt into server-side fallbacks where offered</>, 'A refusal is HTTP 200: check stop_reason before reading content'],
        ]}
      />
      <p>
        Define the target first: an <strong>SLO</strong> such as “p95 time-to-first-visible-token under 1.5 s and p95 task time under 20 s, at under
        $0.05 per resolved task”. Every lever in this chapter then becomes a move toward a stated number instead of a vibe.
      </p>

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
          ['Lazy tool loading (tool search)', <Badge color="green">big ↓ with many tools</Badge>, <Badge color="green">↓ TTFT</Badge>, <Badge color="green">often ↑ (better tool choice)</Badge>, 'Low'],
          ['Smaller tool results / images', <Badge color="green">↓</Badge>, <Badge color="green">↓</Badge>, <Badge color="green">often ↑</Badge>, 'Low'],
          ['Context editing / compaction', <Badge color="orange">≈ (long runs ↓)</Badge>, '≈', <Badge color="orange">low–med</Badge>, 'Medium'],
          ['Task budgets / step & $ caps', <Badge color="green">caps the tail</Badge>, <Badge color="green">↓ p99</Badge>, <Badge color="orange">low–med</Badge>, 'Low'],
          ['Fewer steps (tools/prompts)', <Badge color="green">big ↓</Badge>, <Badge color="green">big ↓</Badge>, <Badge color="green">often ↑</Badge>, 'Medium'],
          ['Parallel tool calls', '≈', <Badge color="green">big ↓</Badge>, <Badge color="green">none</Badge>, 'Low'],
          ['Streaming', '≈', <Badge color="green">feels ↓</Badge>, <Badge color="green">none</Badge>, 'Low'],
          ['Batch API', <Badge color="green">−50%</Badge>, <Badge color="red">↑ (async)</Badge>, <Badge color="green">none</Badge>, 'Low'],
          ['Semantic cache', <Badge color="green">↓ on repeats</Badge>, <Badge color="green">big ↓</Badge>, <Badge color="red">stale/wrong hits</Badge>, 'Medium'],
          ['Structured outputs', <Badge color="green">↓ retries</Badge>, <Badge color="green">↓</Badge>, <Badge color="green">often ↑</Badge>, 'Low'],
          ['Hedging / speculation', <Badge color="red">↑</Badge>, <Badge color="green">↓ p95</Badge>, <Badge color="green">none</Badge>, 'Medium'],
          ['Fast mode (premium speed)', <Badge color="red">2×</Badge>, <Badge color="green">↓ output time</Badge>, <Badge color="green">none</Badge>, 'Low'],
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
- [ ] Cache hit rate on a dashboard + alert; cache test in CI
- [ ] 10+ tools or MCP servers → tool search + defer_loading
- [ ] Tool results trimmed at the source; images downscaled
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
- [ ] Distil/fine-tune only for stable, high-volume tasks

## Guardrails (before launch)
- [ ] Every call tagged: tenant, feature, prompt version, model, run id
- [ ] Per-run step + $ caps, loop detector, per-tenant quotas
- [ ] Spend anomaly alerts + a tested kill switch
- [ ] Fallback path evaluated; retries capped`,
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

      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <p>The whole chapter as a checklist. “Must” items are what separates a demo bill from a production bill.</p>
      <BestPractices
        groups={[
          {
            label: 'Measure & attribute',
            icon: '📏',
            items: [
              {
                level: 'must',
                title: 'Gate every optimisation on evals, before and after',
                detail: (
                  <>
                    One change per PR, same eval set, compare quality, cost and latency per slice. Keep it only if quality holds. See{' '}
                    <PostLink to="evaluation" />.
                  </>
                ),
              },
              {
                level: 'must',
                title: 'Report cost per completed task, not per request',
                detail: 'Divide total spend by successfully completed tasks. Retries, escalations and extra steps all show up there and nowhere else.',
              },
              {
                level: 'must',
                title: 'Log all four usage meters on every call, with tags',
                detail: (
                  <>
                    <code>input</code>, <code>cache_read</code>, <code>cache_write</code>, <code>output</code>, plus tenant, feature, prompt version, model
                    and run ID, so any cost question is one query in your <PostLink to="observability" /> stack.
                  </>
                ),
              },
              {
                level: 'do',
                title: 'Write latency and cost SLOs down',
                detail: 'e.g. p95 time-to-first-visible-token < 1.5 s, p95 task time < 20 s, < $0.05 per resolved task. Optimise toward numbers, not vibes.',
              },
            ],
          },
          {
            label: 'Caching',
            icon: '🗂️',
            items: [
              {
                level: 'must',
                title: 'Keep the prefix byte-stable: tools → system → messages',
                detail: 'No timestamps, IDs or per-user data above the last breakpoint; sort tools and JSON keys; don’t switch model, effort or thinking settings mid-conversation.',
              },
              {
                level: 'must',
                title: 'Alert on cache hit rate, and test it in CI',
                detail: 'Hit rate = cache_read ÷ all input. A drop is a silent 5–10× cost regression; a two-request CI check catches most of them before deploy.',
              },
              {
                level: 'do',
                title: 'Pick the TTL from the gap between requests',
                detail: (
                  <>
                    5-minute default for loops; <code>ttl: "1h"</code> or a <code>max_tokens: 0</code> keep-alive for human pauses; pre-warm before known
                    bursts.
                  </>
                ),
              },
              {
                level: 'do',
                title: 'Add instructions mid-session by appending, not editing',
                detail: 'Use a mid-conversation system message (current Claude models) instead of rewriting the system prompt, so the cached history survives.',
              },
            ],
          },
          {
            label: 'Context & tools',
            icon: '🧳',
            items: [
              {
                level: 'must',
                title: 'Lazy-load tools once you have 10+ or several MCP servers',
                detail: (
                  <>
                    Tool search + <code>defer_loading</code>; keep the 3–5 hottest tools loaded; namespace names for search. Tool design lives in{' '}
                    <PostLink to="tools-and-mcp" />.
                  </>
                ),
              },
              {
                level: 'must',
                title: 'Make tool results small at the source',
                detail: 'Narrow accessors, limit/fields parameters, text not HTML, pagination. Downscale images. This beats every after-the-fact trimming trick.',
              },
              {
                level: 'do',
                title: 'Gate oversized input with token counting',
                detail: 'Count before you send; route huge uploads to the Files API, a summariser or a clear error.',
              },
              {
                level: 'do',
                title: 'Clear or compact only above high thresholds, in big chunks',
                detail: (
                  <>
                    Context editing and compaction are context-window tools; every clear costs a cache write. Use <code>clear_at_least</code> and let the
                    server do it rather than trimming client-side.
                  </>
                ),
              },
              {
                level: 'avoid',
                title: 'Swapping the tool list per turn with a home-made router',
                detail: 'It busts the cache on every turn. Let the provider’s tool search append schemas, or return tool_reference blocks from your own search tool.',
              },
            ],
          },
          {
            label: 'Models, effort & output',
            icon: '⚖️',
            items: [
              {
                level: 'do',
                title: 'Sweep effort before switching models',
                detail: 'Same model, lower effort is often enough and keeps one cache. Set effort explicitly per route; defaults differ between models.',
              },
              {
                level: 'do',
                title: 'Route or cascade only with a real checker',
                detail: 'Tests, schema validation, citations that resolve. Track escalation rate: above ~40–50% a cascade is usually slower and pricier than going big directly.',
              },
              {
                level: 'do',
                title: 'Batch everything nobody waits for',
                detail: 'Evals, backfills, nightly enrichment: 50% off every token, stacking with caching. Handle errored/expired items.',
              },
              {
                level: 'avoid',
                title: 'Using a tight max_tokens as a cost knob',
                detail: 'The model doesn’t see it; it just truncates and forces retries. Control length with the prompt, structured outputs and effort.',
              },
              {
                level: 'avoid',
                title: 'Semantic caching for personal or action-taking answers',
                detail: 'Scope keys by tenant, prompt version and KB version; measure the false-hit rate; restrict to public, read-only FAQs.',
              },
            ],
          },
          {
            label: 'Spend safety & reliability',
            icon: '🧯',
            items: [
              {
                level: 'must',
                title: 'Hard caps per run: steps, dollars, repeated tool calls',
                detail: 'End gracefully, save state, log the run. Task budgets help the model pace itself but are advisory, not a stop.',
              },
              {
                level: 'must',
                title: 'Per-tenant quotas, anomaly alerts and a tested kill switch',
                detail: (
                  <>
                    Denial-of-wallet is an attack (<PostLink to="security-and-guardrails" />). Alert on spend versus each tenant’s own baseline, and be able
                    to switch off an agent, tool or tenant in seconds.
                  </>
                ),
              },
              {
                level: 'do',
                title: 'Separate workspaces/keys per app and environment',
                detail: 'Provider-side spend and rate limits become a backstop per blast radius, and the console breaks costs down for you.',
              },
              {
                level: 'do',
                title: 'Evaluate your fallback path before you need it',
                detail: (
                  <>
                    Same model on another platform first; a different model needs its own evals and starts with a cold cache. Gateway setup in{' '}
                    <PostLink to="production-architecture" />.
                  </>
                ),
              },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'Agents re-send their whole context every step, so input tokens grow roughly with steps². That’s where most of the money goes.',
          'Prompt caching is the first, free lever: stable prefix first, volatile stuff last; reads cost ~0.05–0.1×. Then monitor the hit rate like an SLO, because it breaks silently.',
          'Lazy-load tools: with several MCP servers, tool definitions alone can be ~55k tokens per call. Tool search + defer_loading keeps that near-flat and improves tool choice without busting the cache.',
          'Right-size per job: sweep effort before switching models, route/cascade only with a real checker, and use max_tokens as a backstop rather than a cost knob.',
          'Context editing and compaction keep long sessions inside the window but cost cache writes; trimming tool results at the source is the real saving.',
          'Fewer steps, parallel tool calls and streaming cut latency; Batch APIs halve the cost of anything nobody is waiting on.',
          'Production needs worst-case protection too: per-run caps and loop detectors, per-tenant quotas, spend alerts, a kill switch, and an evaluated fallback path.',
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
          <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool" target="_blank" rel="noreferrer">
            Anthropic: Tool search tool
          </a>{' '}
          and{' '}
          <a href="https://www.anthropic.com/engineering/advanced-tool-use" target="_blank" rel="noreferrer">
            Advanced tool use (engineering blog)
          </a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/context-editing" target="_blank" rel="noreferrer">
            Anthropic: Context editing
          </a>
          ,{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/compaction" target="_blank" rel="noreferrer">
            Compaction
          </a>{' '}
          and{' '}
          <a href="https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents" target="_blank" rel="noreferrer">
            Effective context engineering for AI agents
          </a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/effort" target="_blank" rel="noreferrer">
            Anthropic: Effort parameter
          </a>
          ,{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/token-counting" target="_blank" rel="noreferrer">
            Token counting
          </a>{' '}
          and{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/usage-cost-api" target="_blank" rel="noreferrer">
            Usage &amp; Cost Admin API
          </a>
        </li>
        <li>
          <a href="https://developers.openai.com/api/docs/guides/tools-tool-search" target="_blank" rel="noreferrer">
            OpenAI: Tool search
          </a>
        </li>
        <li>
          <a href="https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/" target="_blank" rel="noreferrer">
            OWASP LLM10:2025 Unbounded Consumption
          </a>{' '}
          (denial-of-wallet and runaway agents)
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
