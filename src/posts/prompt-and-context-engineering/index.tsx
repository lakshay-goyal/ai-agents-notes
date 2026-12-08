import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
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
  Pipeline,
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
import { ContextBuilder } from './ContextBuilder'
import { ContextInputsScene, JitFlow, LongHorizonFlow } from './scenes'

/* ----------------------------- chart data ----------------------------- */

const rewriteScores = [
  { metric: 'Correct answer', before: 61, after: 84 },
  { metric: 'Right format', before: 48, after: 97 },
  { metric: 'Escalates when it should', before: 35, after: 88 },
  { metric: 'No made-up policy', before: 70, after: 95 },
]

const rotData = [
  { len: '1K', lookup: 99, reasoning: 92 },
  { len: '8K', lookup: 99, reasoning: 88 },
  { len: '32K', lookup: 98, reasoning: 81 },
  { len: '128K', lookup: 96, reasoning: 70 },
  { len: '256K', lookup: 94, reasoning: 61 },
  { len: '512K', lookup: 91, reasoning: 52 },
]

/* ----------------------------- code samples ----------------------------- */

const BEFORE_PROMPT = `You are a helpful assistant for Acme Cloud. Answer customer questions
about our product. Be nice and professional. Don't make stuff up.

IMPORTANT: ALWAYS USE THE TOOLS!!! NEVER GIVE REFUNDS!!!
If the customer is angry, be extra nice. If they ask about billing,
check billing. If they ask about outages, check status. If they ask
about refunds, say no. If they ask about Kubernetes, ... (40 more lines)

Respond in a friendly way.`

const AFTER_PROMPT = `<role>
You are Aria, the first-line support agent for Acme Cloud, a hosting
platform for small software teams. You talk to paying customers, most of
them developers, through the in-app chat widget.
</role>

<goal>
Resolve the customer's issue in this conversation if you safely can.
If you can't, hand off to a human with a summary so they never have to
repeat themselves.
</goal>

<context>
- Today's date and the customer's plan are in the <customer> block below.
- Our refund policy lives in the knowledge base; never quote it from memory.
- Billing changes are irreversible, which is why only humans make them.
</context>

<tools_guidance>
- Use search_kb before answering any "how do I…" or policy question.
- Use get_service_status when the customer reports errors or slowness.
- Use escalate_to_human for refunds, billing changes, legal or security
  issues, or if the customer asks for a person. Include a 2-3 sentence
  summary of what you already tried.
</tools_guidance>

<style>
Warm, direct and brief: 2-5 sentences. Plain language, no marketing
speak. Use a code block for commands. Never blame the customer.
</style>

<output_format>
Reply with the message to show the customer, nothing else.
</output_format>`

const PY_SYSTEM = `import anthropic

client = anthropic.Anthropic()
SYSTEM_PROMPT = open("prompts/support_agent.v7.md").read()   # the <role>…</output_format> prompt

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    # The system prompt is a separate field — not a message in the list.
    system=SYSTEM_PROMPT,
    messages=[
        {"role": "user", "content": "My deploys have been failing since 9am. Is something down?"},
    ],
)
print(response.content[-1].text)`

const FEW_SHOT = `<examples>
  <example>
    <customer_message>hey can u delete my account</customer_message>
    <ideal_reply>
      I can help with that! Account deletion is permanent, so I'll pass you
      to a teammate who can verify ownership and do it safely. They'll reply
      here within a few hours.
    </ideal_reply>
    <why>Irreversible action → escalate, but stay warm and set expectations.</why>
  </example>

  <example>
    <customer_message>build failing: "npm ERR! code ERESOLVE"</customer_message>
    <ideal_reply>
      That error means two packages want different versions of the same
      dependency. Try:
      \`\`\`
      npm install --legacy-peer-deps
      \`\`\`
      If that works, pin the conflicting package in package.json so it stays fixed.
    </ideal_reply>
    <why>Technical question we can solve → answer directly with a command.</why>
  </example>
</examples>`

const THINKING_PY = `response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    # Adaptive thinking: the model decides when (and how much) to think,
    # including between tool calls. On Opus 5.5 thinking is always on;
    # you steer depth with "effort" instead of a token budget.
    thinking={"type": "adaptive", "display": "summarized"},
    output_config={"effort": "high"},          # low | medium | high | xhigh | max
    system=SYSTEM_PROMPT,
    messages=[{"role": "user", "content": "Why is my bill 3x higher this month?"}],
)

for block in response.content:
    if block.type == "thinking":
        print("💭", block.thinking)            # a readable summary of the reasoning
    elif block.type == "text":
        print("💬", block.text)`

const STRUCTURED_PY = `from typing import Literal
from pydantic import BaseModel
import anthropic

class Triage(BaseModel):
    category: Literal["billing", "outage", "how_to", "account", "other"]
    urgency: Literal["low", "medium", "high"]
    needs_human: bool
    summary: str                     # one sentence for the dashboard

client = anthropic.Anthropic()

response = client.messages.parse(
    model="claude-opus-5-5",
    max_tokens=16000,
    system="You triage support tickets for Acme Cloud.",
    messages=[{"role": "user", "content": ticket_text}],
    output_format=Triage,            # the SDK turns this into a JSON Schema
)

triage = response.parsed_output     # a validated Triage instance — no regex, no json.loads
if triage.needs_human:
    route_to_queue(triage.category, triage.urgency, triage.summary)`

const CACHE_PY = `response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    tools=TOOLS,                               # 1️⃣ stable: same tools, same order, every call
    system=[
        {
            "type": "text",
            "text": SYSTEM_PROMPT + KNOWLEDGE_BASE_DIGEST,   # 2️⃣ stable, big
            "cache_control": {"type": "ephemeral"},          # ← cache everything up to here
        }
    ],
    messages=history + [{"role": "user", "content": new_message}],  # 3️⃣ changes every call
)

u = response.usage
print(u.cache_creation_input_tokens,  # written to cache this call (~1.25x price)
      u.cache_read_input_tokens,      # served from cache (~0.1x price)  ← want this big!
      u.input_tokens)                 # uncached, full price`

const COMPACT_PY = `# Server-side context management (beta) — let the API keep long agent runs lean.
response = client.beta.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    betas=["compact-2026-01-12"],
    context_management={
        "edits": [{"type": "compact_20260112"}]   # summarise old turns near the trigger (default ~150K)
    },
    tools=TOOLS,
    messages=messages,
)
# IMPORTANT: append the full content (it may contain a compaction block),
# not just the text — the API uses that block to replace the old history.
messages.append({"role": "assistant", "content": response.content})

# Lighter touch: just clear stale tool results instead of summarising.
#   betas=["context-management-2025-06-27"],
#   context_management={"edits": [{"type": "clear_tool_uses_20250919"}]}`

const TEMPLATE_PY = `# prompts/registry.py — prompts are code: versioned, reviewed, tested.
from dataclasses import dataclass
from string import Template
from pathlib import Path

@dataclass(frozen=True)
class Prompt:
    name: str
    version: str          # bump on every change, log it with every trace
    template: Template

    def render(self, **vars) -> str:
        return self.template.substitute(**vars)   # KeyError if a variable is missing ✅

def load(name: str, version: str) -> Prompt:
    text = Path(f"prompts/{name}.{version}.md").read_text()
    return Prompt(name, version, Template(text))

SUPPORT = load("support_agent", "v7")

system = SUPPORT.render(product="Acme Cloud", escalation_hours="4")
# log {"prompt": "support_agent", "version": "v7"} on every LLM call so you can
# compare v6 vs v7 in your traces and evals before rolling out.`

/* ----------------------------- the post ----------------------------- */

export default function Post() {
  return (
    <>
      <Lead>
        An LLM only knows what’s in front of it. <strong>Prompt engineering</strong> is writing the instructions well;{' '}
        <strong>context engineering</strong> is deciding <em>everything</em> that goes in front of the model on every single call — instructions,
        tools, examples, documents, history and tool results. Get this right and a mid-sized model behaves brilliantly. Get it wrong and the best
        model in the world flounders.
      </Lead>

      <p>
        In the last chapter you saw that an agent is basically a loop: the model looks at its context, picks an action, sees the result, repeats.
        That means the <em>quality of the context</em> on each turn is the single biggest lever you control. This chapter is about pulling that
        lever well. We’ll start small (how to write a great system prompt), then zoom out to the bigger skill of curating a whole context window for
        an agent that runs for hours.
      </p>

      <Section id="prompt-vs-context" emoji="💡">
        Prompt engineering vs. context engineering
      </Section>
      <p>
        A <Term tip="The instructions you give a model, especially the system prompt: who it is, what to do, how to answer.">prompt</Term> is the
        text you write. The <Term tip="Everything the model can see on one call: system prompt, tool definitions, examples, documents, conversation history and tool results. Measured in tokens.">context</Term>{' '}
        is everything the model sees when it generates the next token. For a chatbot those are nearly the same thing. For an agent, your carefully
        written prompt might be 2% of the context — the other 98% is tool definitions, retrieved documents, past messages and piles of tool output
        that accumulate as the agent works.
      </p>
      <Figure caption="On every call, the model sees a single bundle of tokens assembled from many sources. It has no other window onto the world." wide>
        <ContextInputsScene />
      </Figure>
      <p>
        Anthropic’s engineering team describes{' '}
        <Term tip="The practice of curating and maintaining the optimal set of tokens in the context window across all turns of an agent's run — not just writing the instructions.">context engineering</Term>{' '}
        as the natural evolution of prompt engineering: instead of asking “what words should I write?”, you ask “what configuration of context is
        most likely to produce the behaviour I want?” — and you ask it again on <em>every turn</em>, because an agent’s context keeps changing.
      </p>
      <Callout type="eli5">
        Imagine a brilliant new employee who has total amnesia every morning. Each day you hand them one folder, and that folder is <em>all</em>{' '}
        they know. Prompt engineering is writing a clear cover note for the folder. Context engineering is deciding what else goes in the folder —
        and making sure it isn’t stuffed with 400 pages of junk that hide the one page they need.
      </Callout>

      <Section id="system-prompt" emoji="🧾">
        Anatomy of a great system prompt
      </Section>
      <p>
        The <Term tip="Special instructions sent in a separate 'system' field, read before the conversation. Sets the model's role, goals, rules and style for the whole session.">system prompt</Term>{' '}
        is the standing brief the model reads before every conversation. It’s sent in its own field (not as a user message) and the model treats it
        as higher-authority instructions from you, the developer. Good system prompts tend to cover the same handful of things:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🎭" title="Role" color="accent">
          Who the model is and who it’s talking to. “Support agent for developers” sets a very different tone than “assistant”.
        </InfoCard>
        <InfoCard icon="🎯" title="Goal" color="blue">
          What success looks like. “Resolve it in this chat, or hand off cleanly” beats “answer questions”.
        </InfoCard>
        <InfoCard icon="🧱" title="Context & constraints" color="orange">
          Facts it can’t guess and rules it must follow — <em>with the reason why</em>, so it can generalise.
        </InfoCard>
        <InfoCard icon="🛠️" title="Tools guidance" color="aqua">
          When to reach for each tool, and when <em>not</em> to. The model can’t read your mind about priorities.
        </InfoCard>
        <InfoCard icon="🎨" title="Style" color="pink">
          Tone, length, formatting. Describe what you want, not only what to avoid.
        </InfoCard>
        <InfoCard icon="📐" title="Output format" color="yellow">
          Exactly what the reply should look like — or better, enforce it with structured outputs (below).
        </InfoCard>
      </CardGrid>

      <h3>Use sections: XML tags or Markdown headers</h3>
      <p>
        Wrap each part in clearly labelled sections. Claude was trained to pay attention to{' '}
        <Term tip="Pseudo-HTML tags like <instructions> or <document> used to separate parts of a prompt. Any tag name works; consistency matters more than the exact names.">XML tags</Term>{' '}
        like <code>&lt;role&gt;</code> or <code>&lt;documents&gt;</code>; Markdown headers (<code>## Goal</code>) work fine too. Sections help in
        three ways: the model can tell instructions apart from data, you can refer to them (“follow the rules in <code>&lt;style&gt;</code>”), and your
        code can swap one section without touching the rest.
      </p>

      <h3>Find the “right altitude”</h3>
      <p>
        Anthropic’s guidance describes two failure modes. Too low, and you hard-code brittle if/else logic into English (“if the user says X, reply
        Y”) — it breaks the moment reality differs. Too high, and you give vague vibes (“be helpful”) that assume the model shares context it doesn’t
        have. The sweet spot is specific enough to guide behaviour, flexible enough to let the model use judgement.
      </p>
      <CompareTable
        columns={['', '🪨 Too rigid', '🎯 Right altitude', '☁️ Too vague']}
        highlightCol={2}
        rows={[
          ['Example', '“If the user mentions refund, reply exactly: ‘We do not offer refunds.’”', '“Refunds are irreversible and policy-dependent, so hand them to a human with a summary.”', '“Handle refunds appropriately.”'],
          ['What happens', 'Breaks on “can I get my money back?”', 'Generalises to new phrasings', 'Model guesses your policy'],
          ['Maintenance', 'Grows forever', 'Stable', 'Endless “why did it do that?”'],
        ]}
      />

      <Callout type="tip" title="Explain the why">
        <p>
          “Never use ellipses” is a rule. “Your reply will be read aloud by a text-to-speech engine, so never use ellipses — it can’t pronounce them”
          is a rule <em>the model can generalise from</em>. One sentence of motivation often replaces ten special cases.
        </p>
      </Callout>

      <Section id="before-after" emoji="🔧">
        Before &amp; after: a real prompt rewrite
      </Section>
      <p>
        Here’s a pattern you’ll see in many codebases: a short, shouty prompt that grew by accretion. Every time something went wrong, someone added a
        line in capitals. Let’s rewrite it.
      </p>
      <Tabs
        tabs={[
          { label: '😬 Before', content: <CodeBlock lang="text" title="support_agent.v1.txt" code={BEFORE_PROMPT} /> },
          { label: '✨ After', content: <CodeBlock lang="markdown" title="support_agent.v7.md" code={AFTER_PROMPT} /> },
        ]}
      />
      <p>What changed, and why it matters:</p>
      <ul>
        <li>
          <strong>Role and audience are concrete</strong> (“first-line support for small software teams, talking to developers”) — tone and technical
          depth follow automatically.
        </li>
        <li>
          <strong>The goal defines success</strong>, including the escape hatch (“hand off with a summary”).
        </li>
        <li>
          <strong>Rules come with reasons</strong> (“billing changes are irreversible”), so the model also escalates cases you didn’t list.
        </li>
        <li>
          <strong>No ALL-CAPS shouting.</strong> Modern models follow instructions closely; screaming “ALWAYS” makes them over-apply a rule
          (calling tools when they don’t need to). Calm, specific wording works better.
        </li>
        <li>
          <strong>The 40 lines of if/else are gone</strong> — replaced by principles plus a few examples (next section).
        </li>
      </ul>
      <ChartCard title="Same model, two prompts" subtitle="% of 200 test conversations passing each check — illustrative numbers, but typical of what an eval shows">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={rewriteScores} barGap={3}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="metric" {...axisProps} interval={0} tick={{ fontSize: 11, fill: '#666' }} />
            <YAxis {...axisProps} domain={[0, 100]} unit="%" />
            <Tooltip {...tooltipProps} />
            <Legend {...legendProps} />
            <Bar isAnimationActive={false} dataKey="before" name="Before (v1)" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
            <Bar isAnimationActive={false} dataKey="after" name="After (v7)" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>And here’s how you’d actually send it — the system prompt is its own parameter:</p>
      <CodeBlock lang="python" title="call.py" code={PY_SYSTEM} highlight={[8, 9]} />
      <Callout type="pro">
        Never judge a prompt change by eyeballing three chats. Keep a set of test conversations and score every version against it — we build that
        machinery in <PostLink to="evaluation" />.
      </Callout>

      <Section id="few-shot" emoji="🎯">
        Few-shot examples: show, don’t tell
      </Section>
      <p>
        <Term tip="Putting a few worked input→output examples in the prompt so the model can imitate the pattern. 'Zero-shot' means no examples.">Few-shot prompting</Term>{' '}
        means including a handful of worked examples in the prompt. Examples are incredibly efficient: one good example communicates tone, length,
        format and judgement all at once. As Anthropic puts it, examples are the “pictures” worth a thousand words.
      </p>
      <CodeBlock lang="markdown" title="examples section (appended to the system prompt)" code={FEW_SHOT} />
      <ul>
        <li>
          <strong>Diverse over many.</strong> Three to five examples that differ from each other beat forty near-duplicates. The model copies
          surface patterns, so vary length, topic and outcome.
        </li>
        <li>
          <strong>Canonical, not edge cases.</strong> Show the typical shape of good behaviour. Don’t try to list every edge case as an example.
        </li>
        <li>
          <strong>Wrap them in tags</strong> (<code>&lt;example&gt;</code>) so the model knows they’re illustrations, not part of the current chat.
        </li>
        <li>
          <strong>Add a short “why”</strong> to each, so the model learns the reasoning and not just the wording.
        </li>
      </ul>
      <Callout type="warn">
        Models imitate examples <em>very</em> faithfully. If all your examples start with “Great question!”, so will every reply. Read your
        examples as if they were the only thing the model will learn from — because for format and tone, they often are.
      </Callout>

      <Section id="thinking" emoji="🧠">
        Chain-of-thought &amp; extended thinking
      </Section>
      <p>
        In 2022 researchers noticed something odd: if you ask a model to “think step by step” before answering, it gets much better at maths and
        logic. That’s <Term tip="Having the model write out intermediate reasoning steps before the final answer. It gives the model more computation per answer and makes errors easier to spot.">chain-of-thought (CoT)</Term>{' '}
        prompting. Writing out the reasoning gives the model more “computation” per answer — each generated token is a little bit of thinking.
      </p>
      <p>
        Today that idea is built into the models themselves.{' '}
        <Term tip="A mode where the model produces internal reasoning ('thinking' blocks) before its visible answer. On current Claude models it is adaptive: the model decides how much to think, guided by an effort setting.">Extended thinking</Term>{' '}
        lets the model reason privately in <code>thinking</code> blocks before replying — and, crucially for agents, <em>between</em> tool calls
        (“that search returned nothing; let me try the billing API instead”). On current Claude models thinking is <strong>adaptive</strong>: the
        model decides how much to think, and you steer the depth with an <code>effort</code> level rather than a fixed token budget.
      </p>
      <CodeBlock lang="python" title="adaptive thinking + effort" code={THINKING_PY} highlight={[6, 7]} />
      <CompareTable
        columns={['Effort', 'Good for', 'Trade-off']}
        rows={[
          [<code>low</code>, 'Chat, classification, simple sub-agents', 'Fastest & cheapest; fewer, more consolidated tool calls'],
          [<code>medium</code>, 'Everyday agent work (Opus 5.5’s default)', 'Balanced'],
          [<><code>high</code> / <code>xhigh</code></>, 'Coding, long multi-step agent tasks', 'More thinking tokens, better on hard problems'],
          [<code>max</code>, 'When correctness matters more than cost', 'Slowest and priciest'],
        ]}
      />
      <Callout type="tip" title="Prompting thinking models">
        <p>
          With thinking models, don’t micro-manage the reasoning (“first do A, then B, then C”). Give the goal and the constraints and let the model
          plan. If you’re on a model <em>without</em> built-in thinking, the old trick still works: ask it to reason inside{' '}
          <code>&lt;thinking&gt;</code> tags and put the answer in <code>&lt;answer&gt;</code> tags, then show the user only the answer.
        </p>
      </Callout>

      <Section id="tool-descriptions" emoji="🛠️">
        Tool descriptions are prompts too
      </Section>
      <p>
        When you give an agent tools, each tool’s name, description and parameter schema are pasted into its context. The model decides{' '}
        <em>whether</em> and <em>how</em> to call a tool almost entirely from that text — so it deserves the same care as your system prompt.
        Write it like you’re onboarding a new teammate: what the tool does, <strong>when to use it</strong>, what each parameter means, and what
        comes back.
      </p>
      <CodeTabs
        tabs={[
          {
            label: '😬 Vague',
            lang: 'json',
            code: `{
  "name": "search",
  "description": "Searches stuff.",
  "input_schema": {
    "type": "object",
    "properties": { "q": { "type": "string" } }
  }
}`,
          },
          {
            label: '✨ Clear',
            lang: 'json',
            code: `{
  "name": "search_kb",
  "description": "Search Acme Cloud's help-center articles and policies. Use this before answering any 'how do I…' question or anything about plans, limits, refunds or security. Returns up to 5 matching passages with titles and URLs. Does NOT search the customer's own account data — use get_account for that.",
  "input_schema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "string",
        "description": "Natural-language search query, e.g. 'increase build minutes on Team plan'"
      },
      "max_results": { "type": "integer", "description": "1-5, default 3" }
    },
    "required": ["query"]
  }
}`,
          },
        ]}
      />
      <p>
        There’s a whole craft here — consolidating tools, returning meaningful context, helpful error messages — which we cover properly in{' '}
        <PostLink to="tools-and-mcp" />.
      </p>

      <Section id="structured-outputs" emoji="📦">
        Structured outputs: make the format a guarantee
      </Section>
      <p>
        When code (not a human) reads the model’s reply, “please answer in JSON” isn’t good enough — one stray sentence and your parser crashes.{' '}
        <Term tip="An API feature that constrains the model's output to match a JSON Schema you provide, so the response is always valid, parseable JSON with the fields you expect.">Structured outputs</Term>{' '}
        constrain generation to a <Term tip="A standard vocabulary for describing the shape of JSON data: which fields exist, their types, which are required, allowed values (enums) and so on.">JSON Schema</Term>{' '}
        you supply, so the output always parses and always has the fields you declared. In Python the nicest way is a Pydantic model:
      </p>
      <CodeBlock lang="python" title="triage.py" code={STRUCTURED_PY} highlight={[18, 21]} />
      <ul>
        <li>
          Use <code>Literal[...]</code> / <code>enum</code> for categories — the model can only pick valid values.
        </li>
        <li>
          For tool calls, add <code>"strict": true</code> to a tool definition to get the same guarantee for its arguments.
        </li>
        <li>
          Still check <code>stop_reason</code>: if the model hit <code>max_tokens</code> or refused, the output may be incomplete.
        </li>
      </ul>
      <Callout type="info">
        You may see older tutorials “prefill” the assistant’s reply with <code>{'{'}</code> to force JSON. The newest Claude models no longer accept
        assistant prefill — structured outputs are the modern, reliable replacement.
      </Callout>

      <Quiz
        question="Your agent ignores a rule about escalating refunds about 30% of the time. What’s the best FIRST fix?"
        options={[
          { text: 'Rewrite the rule in ALL CAPS with three exclamation marks', why: 'Shouting tends to make models over-apply rules elsewhere, and doesn’t explain the intent.' },
          {
            text: 'Explain why refunds must be escalated, add one example of a correct escalation, and re-run your test set',
            correct: true,
            why: 'Motivation + a canonical example lets the model generalise, and the eval tells you whether it actually worked.',
          },
          { text: 'Add 25 if/else rules covering every refund phrasing you can think of', why: 'Too low an altitude: brittle, bloated, and still misses the 26th phrasing.' },
        ]}
      />

      <Section id="context-budget" emoji="🎒">
        Context engineering: the window is a budget
      </Section>
      <p>
        Current frontier models have huge <Term tip="The maximum number of tokens (input + output) the model can process in one call. Current Claude models offer 1M tokens.">context windows</Term> —
        a million tokens, roughly 2,500 pages. So why not just pour everything in? Three reasons:
      </p>
      <StatRow
        stats={[
          { value: 'n²', label: 'attention pairs', hint: 'every token attends to every other token' },
          { value: '💸', label: 'you pay per token', hint: 'on every call of a 50-step loop' },
          { value: '🐢', label: 'latency grows', hint: 'more input = slower first token' },
        ]}
      />
      <p>
        The deepest reason is <Term tip="The gradual drop in a model's ability to find and use information as its context grows longer. Not a hard cliff — a slow fog.">context rot</Term>.
        In a transformer, every token “looks at” every other token, so the number of relationships grows with the square of the length. Models also
        see far more short texts than very long ones during training. The result: as context grows, the model’s grip on any particular detail gets
        weaker. It’s not a cliff — it’s a slowly thickening fog. Anthropic calls this the model’s{' '}
        <Term tip="The idea that a model's attention is a finite resource: every token you add draws it down a little.">attention budget</Term>.
      </p>
      <ChartCard
        title="Context rot, sketched"
        subtitle="Illustrative shape, inspired by Chroma's 2025 'Context Rot' study: simple lookups survive long inputs; reasoning over distractors degrades"
      >
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={rotData}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="len" {...axisProps} />
            <YAxis {...axisProps} domain={[40, 100]} unit="%" />
            <Tooltip {...tooltipProps} />
            <Legend {...legendProps} />
            <Line isAnimationActive={false} dataKey="lookup" name="Find one exact fact" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} />
            <Line isAnimationActive={false} dataKey="reasoning" name="Reason over similar-looking facts" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
      <Callout type="analogy">
        The context window is a backpack for a day hike. It’s big — but the more junk you cram in, the heavier every step gets, and the longer you
        rummage to find the snack you actually need. Good packers bring exactly what the trail requires, and know where everything is.
      </Callout>
      <p>
        The guiding principle from Anthropic’s context-engineering guide is worth memorising: find <strong>the smallest possible set of
        high-signal tokens that maximise the likelihood of the outcome you want</strong>. Try it yourself — pack the backpack below and watch the
        budget:
      </p>
      <ContextBuilder />

      <Section id="what-goes-in" emoji="🧺">
        What goes in the backpack
      </Section>
      <p>Each kind of context has its own “packing rule”:</p>
      <CompareTable
        columns={['Piece', 'What it is', 'Packing rule']}
        rows={[
          ['🧾 Instructions', 'System prompt, task description', 'Minimal but complete; right altitude; sections'],
          ['🛠️ Tools', 'Names, descriptions, schemas', 'Few, non-overlapping; if a human can’t pick the right one, neither can the model'],
          ['🎯 Examples', 'Few-shot demonstrations', '3–5 diverse, canonical examples'],
          ['📚 Knowledge', 'Retrieved docs, files, DB rows', 'Fetch just-in-time; top-k chunks, not whole manuals'],
          ['💬 History', 'Past user/assistant turns', 'Keep recent turns verbatim; compact older ones'],
          ['📦 Tool results', 'Output of every tool call', 'Concise by design; clear stale results'],
          ['🗒️ Memory', 'Notes and facts persisted across sessions', 'Small, curated, re-read on demand'],
        ]}
      />

      <Section id="just-in-time" emoji="⏱️">
        Just-in-time retrieval vs. pre-loading
      </Section>
      <p>
        The traditional approach was to figure out everything the model might need and paste it in up-front (classic RAG does a version of this).
        Increasingly, agents do the opposite: they keep <strong>lightweight references</strong> — file paths, URLs, stored queries — and use tools to
        load data <Term tip="Fetching information at the moment it's needed via tools, instead of loading it into the context in advance.">just in time</Term>.
        This mirrors how people work: you don’t memorise a whole library, you know how to find the book.
      </p>
      <JitFlow />
      <CompareTable
        columns={['', 'Pre-load', 'Just-in-time', 'Hybrid']}
        highlightCol={3}
        rows={[
          ['Speed', '⚡ Fast — no extra tool calls', '🐢 Extra round-trips to explore', '⚡ Fast start, explores when needed'],
          ['Context size', 'Large, often irrelevant', 'Small and focused', 'Small core + on-demand'],
          ['Freshness', 'Can go stale mid-run', 'Always current', 'Mostly current'],
          ['Risk', 'Context rot, cost', 'Agent wanders / wastes calls', 'Needs good tool design'],
          ['Example', 'Paste whole FAQ into prompt', 'Agent greps a repo', 'CLAUDE.md + grep/glob'],
        ]}
      />
      <Callout type="tip">
        Metadata is free context. A folder called <code>tests/</code>, a file called <code>refund_policy_2026.md</code>, a timestamp — the agent
        infers a lot from names alone. Good naming in your data is quietly a form of prompt engineering.
      </Callout>

      <Section id="long-horizon" emoji="🗜️">
        Long-running agents: compaction, notes &amp; sub-agents
      </Section>
      <p>
        Some agents work for hours — migrating a codebase, researching a market, playing a game. No window is big enough for all of that, so you
        need strategies that keep the context fresh as the work goes on. There are three main ones:
      </p>
      <LongHorizonFlow />
      <h3>1. Compaction</h3>
      <p>
        <Term tip="Summarising a long conversation into a compact form (key decisions, open problems, next steps) and continuing from the summary in a fresh context.">Compaction</Term>{' '}
        is summarising the conversation when it nears the limit and continuing from the summary. The art is in what to keep: architectural
        decisions, unresolved bugs and next steps — not every raw tool output. Anthropic’s advice: tune your summariser to maximise recall first
        (don’t lose anything important), then trim for precision. A lighter-touch version is{' '}
        <Term tip="Removing old tool results (or thinking blocks) from the history once they're no longer needed, replacing them with a short placeholder.">clearing old tool results</Term>{' '}
        — once a tool ran ten steps ago, the agent rarely needs its raw output again. The Claude API can do both for you server-side:
      </p>
      <CodeBlock lang="python" title="server-side compaction" code={COMPACT_PY} />
      <h3>2. Structured note-taking</h3>
      <p>
        Give the agent a file (or a <PostLink to="memory-and-rag">memory tool</PostLink>) and tell it to keep notes: a to-do list, a progress log,
        key facts. After a reset or compaction it re-reads the notes and carries on. In Anthropic’s experiment of Claude playing Pokémon, the agent
        kept precise tallies across thousands of game steps — “for the last 1,234 steps I’ve been training in Route 1” — purely from its own notes.
      </p>
      <h3>3. Sub-agents for context isolation</h3>
      <p>
        A lead agent hands a focused task to a{' '}
        <Term tip="A separate agent instance with its own clean context window, spawned by a lead agent for a sub-task. It returns only a condensed result.">sub-agent</Term>,
        which explores in its own clean window (maybe burning 50K tokens on searches) and returns a condensed summary of 1–2K tokens. The messy
        details never pollute the lead’s context. This is the backbone of multi-agent research systems — more in{' '}
        <PostLink to="multi-agent-systems" />.
      </p>
      <CompareTable
        columns={['Technique', 'Best when…', 'Watch out for…']}
        rows={[
          ['🗜️ Compaction', 'Long back-and-forth conversations', 'Over-aggressive summaries that drop a subtle detail'],
          ['🗒️ Note-taking', 'Iterative work with clear milestones', 'Notes going stale or contradicting each other'],
          ['🤖 Sub-agents', 'Parallel research / exploration', 'Higher total token spend; coordination overhead'],
        ]}
      />

      <Section id="prompt-caching" emoji="💸">
        Prompt caching basics
      </Section>
      <p>
        Agents re-send almost the same context on every step: same system prompt, same tools, same history, plus one new message.{' '}
        <Term tip="The provider stores the processed form of a prompt prefix. If the next request starts with exactly the same prefix, that part is read from cache — much cheaper and faster.">Prompt caching</Term>{' '}
        lets the provider remember the processed prefix so the next request that starts with the same bytes is read from cache — on Claude, cached
        reads cost about <strong>a tenth</strong> of normal input tokens and come back faster.
      </p>
      <Pipeline
        stages={[
          { icon: '🛠️', title: 'Tools', desc: 'stable', color: 'blue', detail: 'Same tools, same order, every call. Adding or removing a tool invalidates everything after it.' },
          { icon: '🧾', title: 'System', desc: 'stable', color: 'violet', detail: 'Frozen system prompt. No timestamps or request IDs in here!' },
          { icon: '💬', title: 'History', desc: 'grows', color: 'yellow', detail: 'Append-only. Each call can reuse the cache of the previous call’s prefix.' },
          { icon: '🆕', title: 'New message', desc: 'changes', color: 'orange', detail: 'Only this part is new each call — the rest is ideally a cache hit.' },
        ]}
        caption="Caching is a prefix match, in this order. Any byte change early in the prefix invalidates everything after it."
      />
      <CodeBlock lang="python" title="caching a big, stable prefix" code={CACHE_PY} highlight={[8]} />
      <StatRow
        stats={[
          { value: '~0.1×', label: 'cache read price', hint: 'vs normal input tokens' },
          { value: '~1.25×', label: 'cache write price', hint: '5-minute TTL (1-hour TTL costs more)' },
          { value: '5 min', label: 'default lifetime', hint: 'refreshed on every hit' },
        ]}
      />
      <Callout type="warn" title="Silent cache killers">
        <ul>
          <li>
            Putting <code>datetime.now()</code> or a request ID at the <em>top</em> of the system prompt — every call becomes a new prefix.
          </li>
          <li>Building the tool list from an unordered set or dict, so tools come out in a different order.</li>
          <li>Editing earlier messages (“cleaning up” history) instead of only appending.</li>
          <li>Switching models mid-session — caches are per model.</li>
        </ul>
        <p>
          Check <code>usage.cache_read_input_tokens</code>. If it’s zero on repeated calls, something in your prefix is changing.
        </p>
      </Callout>

      <Section id="versioning" emoji="🗂️">
        Prompt versioning &amp; templates
      </Section>
      <p>
        Once a prompt is in production, it’s code. It needs version control, review, tests and a rollback plan. A few habits save a lot of pain:
      </p>
      <Steps>
        <Step title="Store prompts as files in git">
          Not as strings buried in Python. <code>prompts/support_agent.v7.md</code> is diffable, reviewable and greppable.
        </Step>
        <Step title="Template the variable parts">
          Use a template (<code>string.Template</code>, Jinja, or your framework’s) for things like product name or user tier. Keep variables{' '}
          <em>after</em> the stable part so caching still works.
        </Step>
        <Step title="Log the version with every call">
          Attach <code>prompt=support_agent, version=v7</code> to every trace so you can compare versions in{' '}
          <PostLink to="observability" />.
        </Step>
        <Step title="Gate changes behind evals">
          A prompt change ships only if it beats the old version on your test set. Then roll it out gradually.
        </Step>
      </Steps>
      <CodeBlock lang="python" title="prompts/registry.py" code={TEMPLATE_PY} />
      <Reveal title="Go deeper: prompt management tools">
        <p>
          If you don’t want to build this yourself, prompt-management platforms such as Langfuse, LangSmith, Braintrust or PromptLayer store
          versioned prompts, let non-engineers edit them in a UI, and link each version to traces and eval scores. They’re convenient — but plain
          files in git plus a version tag in your logs gets you 80% of the way.
        </p>
      </Reveal>

      <Section id="putting-together" emoji="🧩">
        Putting it all together
      </Section>
      <p>Here’s one turn of a well-engineered support agent, showing how the pieces cooperate:</p>
      <ChatTrace
        title="One turn, well-engineered context"
        messages={[
          { role: 'system', content: '<role>Aria, support for Acme Cloud…</role> <tools_guidance>…</tools_guidance> (1.5K tokens, cached)' },
          { role: 'user', content: 'My deploys have been failing since 9am. Is something down?' },
          { role: 'thought', content: 'Reported errors → check service status first, per tools guidance.' },
          { role: 'tool_call', name: 'get_service_status', content: '{ "region": "eu-west" }', meta: '180 ms' },
          { role: 'tool_result', name: 'get_service_status', content: '{ "builds": "degraded", "since": "08:52 UTC", "incident": "INC-2291" }' },
          { role: 'thought', content: 'Known incident. No need to search the KB. Keep it short and give the status link.' },
          {
            role: 'final',
            content: 'Yes — our build service in eu-west has been degraded since 08:52 UTC (incident INC-2291). Your deploys should succeed once it’s resolved; you can follow updates at status.acme.dev. Sorry for the disruption!',
          },
        ]}
      />

      <Quiz
        question="Your coding agent works for 3 hours and starts forgetting decisions it made early on. Which combination helps most?"
        options={[
          { text: 'Switch to a model with a bigger context window', why: 'Bigger windows delay the problem but context rot still blurs early details.' },
          {
            text: 'Have it maintain a NOTES.md of decisions, and compact older history into summaries',
            correct: true,
            why: 'Notes persist the important bits outside the window; compaction keeps the window fresh.',
          },
          { text: 'Put all previous tool outputs back into the system prompt', why: 'That makes the window bigger and noisier — the opposite of what you want.' },
        ]}
      />
      <Quiz
        question="Cache hit rate is 0% even though your system prompt never changes. What’s the most likely culprit?"
        options={[
          { text: 'The user messages are different each time', why: 'They come after the cached prefix, so they don’t break it.' },
          { text: 'The tool list is built from a dict and comes out in a different order', correct: true, why: 'Tools render before the system prompt; any change there invalidates everything after.' },
          { text: 'Caching only works with short prompts', why: 'The opposite: there’s a minimum length below which prompts won’t cache.' },
        ]}
      />

      <KeyTakeaways
        items={[
          'Prompt engineering = writing instructions; context engineering = curating everything the model sees, on every turn.',
          'Great system prompts have a role, goal, constraints (with reasons), tools guidance, style and output format — in clear sections, at the right altitude.',
          'Use 3–5 diverse, canonical few-shot examples; models copy them faithfully.',
          'Thinking models plan for you — steer them with effort, not step-by-step micro-instructions.',
          'Structured outputs (JSON Schema / Pydantic) turn “please reply in JSON” into a guarantee.',
          'Context is a finite attention budget: aim for the smallest set of high-signal tokens. Context rot is real even in 1M windows.',
          'Prefer just-in-time retrieval with lightweight references; hybrid (a little up-front + explore) is the pragmatic default.',
          'For long runs: compaction, structured notes and sub-agents keep the window fresh.',
          'Prompt caching is a prefix match — keep tools and system prompt byte-stable, append-only history.',
          'Treat prompts as code: version them, template them, log the version, and gate changes with evals.',
        ]}
      />

      <Section id="further-reading" emoji="📚">
        Further reading
      </Section>
      <ul>
        <li>
          <a href="https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents" target="_blank" rel="noreferrer">
            Anthropic — Effective context engineering for AI agents (2025)
          </a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview" target="_blank" rel="noreferrer">
            Claude docs — Prompt engineering overview &amp; best practices
          </a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/writing-tools-for-agents" target="_blank" rel="noreferrer">
            Anthropic — Writing effective tools for agents (2025)
          </a>
        </li>
        <li>
          <a href="https://research.trychroma.com/context-rot" target="_blank" rel="noreferrer">
            Chroma — Context Rot: how increasing input tokens impacts LLM performance (2025)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2307.03172" target="_blank" rel="noreferrer">
            Liu et al. — Lost in the Middle: How Language Models Use Long Contexts (2023)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2201.11903" target="_blank" rel="noreferrer">
            Wei et al. — Chain-of-Thought Prompting Elicits Reasoning in Large Language Models (2022)
          </a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching" target="_blank" rel="noreferrer">
            Claude docs — Prompt caching
          </a>{' '}
          and{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/structured-outputs" target="_blank" rel="noreferrer">
            Structured outputs
          </a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/claude-code-best-practices" target="_blank" rel="noreferrer">
            Anthropic — Claude Code best practices (CLAUDE.md, hybrid context)
          </a>
        </li>
      </ul>

      <p>
        Next up: the model can now think clearly — let’s give it hands. 👉 <PostLink to="tools-and-mcp" />
      </p>
    </>
  )
}
