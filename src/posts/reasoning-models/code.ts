// Code samples shown in the "Reasoning models & thinking" chapter.
// Every Python sample was checked to parse with ast.parse.

export const CLAUDE_BASIC = `"""thinking_basics.py - adaptive thinking + effort on Claude.  pip install anthropic"""
import anthropic

client = anthropic.Anthropic()

# Long thinking = long responses: stream, so the HTTP request never times out.
with client.messages.stream(
    model="claude-opus-5-5",
    max_tokens=64000,                      # the cap covers thinking AND the answer
    thinking={"type": "adaptive",          # the model decides when and how much to think
              "display": "summarized"},    # default is "omitted" (empty thinking text)
    output_config={"effort": "high"},      # low | medium | high | xhigh | max
    messages=[{"role": "user", "content":
               "Our Postgres p99 latency doubled after Tuesday's deploy. "
               "Here is the diff and the slow-query log: ... What is the most likely cause?"}],
) as stream:
    for event in stream:
        if event.type == "content_block_delta":
            if event.delta.type == "thinking_delta":
                print(event.delta.thinking, end="", flush=True)   # 💭 summary, streamed
            elif event.delta.type == "text_delta":
                print(event.delta.text, end="", flush=True)       # ✅ the answer
    response = stream.get_final_message()

print("\\n\\nstop:", response.stop_reason)
print("output tokens billed (thinking included):", response.usage.output_tokens)
`

export const OPENAI_REASONING = `"""reasoning_openai.py - reasoning effort + summaries in the Responses API.  pip install openai"""
from openai import OpenAI

client = OpenAI()

response = client.responses.create(
    model="gpt-6.2-sol",
    reasoning={
        "effort": "high",        # none | minimal | low | medium | high | xhigh (model-dependent)
        "summary": "auto",       # ask for a readable reasoning summary
    },
    input=[{"role": "user", "content": "Plan the migration of 40 cron jobs to a queue."}],
    store=False,                                   # stateless: we keep the history ourselves...
    include=["reasoning.encrypted_content"],       # ...so ask for the encrypted reasoning items
)

for item in response.output:
    if item.type == "reasoning":
        for part in item.summary:
            print("💭", part.text)          # the summary - NOT the raw chain of thought
    elif item.type == "message":
        print("✅", response.output_text)

details = response.usage.output_tokens_details
print("reasoning tokens:", details.reasoning_tokens, "of", response.usage.output_tokens)

# Next turn: pass the previous output items back as input - reasoning items included -
# so the model keeps its chain of thought across tool calls and turns.
history = [{"role": "user", "content": "Plan the migration of 40 cron jobs to a queue."}]
history += response.output
history.append({"role": "user", "content": "Now estimate the effort in days."})
`

export const GEMINI_THINKING = `"""thinking_gemini.py - thinking levels on Gemini 3.x.  pip install google-genai"""
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-3.5-flash",
    contents="Which of these 12 contract clauses conflict with each other? ...",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(
            thinking_level="low",     # Gemini 3+: minimal* | low | medium | high (default high)
            include_thoughts=True,    # return thought summaries
        ),                            # (Gemini 2.5 used thinking_budget=<tokens> instead)
    ),
)

for part in response.candidates[0].content.parts:
    if part.thought:
        print("💭", part.text)
    elif part.text:
        print("✅", part.text)

print("thinking tokens:", response.usage_metadata.thoughts_token_count)
# In multi-turn chats and function calling, parts carry thought signatures.
# The SDK's chat helpers send them back for you; if you build history by hand, keep them.
`

export const AGENT_LOOP = `"""thinking_agent.py - an agent loop that keeps its reasoning between tool calls."""
import json

import anthropic

client = anthropic.Anthropic()
MODEL = "claude-opus-5-5"

SYSTEM = """You are an on-call assistant for a web shop.
Goal: find the root cause of the incident and propose ONE safe fix.
Done when: you can name the cause, cite the evidence (log lines / metrics), and state the fix.
Before acting on a tool result, check whether it actually supports your current hypothesis."""

TOOLS = [
    {"name": "query_logs", "description": "Search application logs. Returns matching lines.",
     "strict": True,
     "input_schema": {"type": "object", "additionalProperties": False,
                      "properties": {"service": {"type": "string"}, "pattern": {"type": "string"},
                                     "minutes": {"type": "integer"}},
                      "required": ["service", "pattern", "minutes"]}},
    {"name": "get_metric", "description": "Fetch a time series, e.g. p99_latency_ms or error_rate.",
     "strict": True,
     "input_schema": {"type": "object", "additionalProperties": False,
                      "properties": {"service": {"type": "string"}, "metric": {"type": "string"}},
                      "required": ["service", "metric"]}},
]


def run_tool(name: str, args: dict) -> str:
    ...  # call your real log / metrics backends here
    return json.dumps({"ok": True})


def investigate(incident: str, effort: str = "high", max_steps: int = 25) -> str:
    messages = [{"role": "user", "content": incident}]
    for _ in range(max_steps):
        with client.messages.stream(
            model=MODEL, max_tokens=64000, system=SYSTEM, tools=TOOLS,
            thinking={"type": "adaptive", "display": "summarized"},
            output_config={"effort": effort},
            messages=messages,
        ) as stream:
            response = stream.get_final_message()

        if response.stop_reason == "refusal":
            return "Declined: " + str(response.stop_details)
        if response.stop_reason == "max_tokens":
            raise RuntimeError("Ran out of room mid-thought: raise max_tokens or lower effort")

        # ✅ Append the WHOLE content list, unchanged: thinking blocks (and their
        # signatures) must go back so the model keeps its reasoning across tool calls.
        messages.append({"role": "assistant", "content": response.content})

        if response.stop_reason != "tool_use":
            return "".join(b.text for b in response.content if b.type == "text")

        results = []
        for block in response.content:
            if block.type == "tool_use":
                results.append({"type": "tool_result", "tool_use_id": block.id,
                                 "content": run_tool(block.name, block.input)})
        messages.append({"role": "user", "content": results})   # all results, one message
    return "Stopped: step budget exhausted"
`

export const EFFORT_ROUTER = `"""effort_routes.py - pick effort per route, not per app."""
import anthropic

client = anthropic.Anthropic()

# Start from these, then measure on real traffic and move each route up or down.
EFFORT_BY_ROUTE = {
    "classify_ticket":  "low",      # one label out of 8: thinking adds cost, not accuracy
    "chat_reply":       "low",
    "support_agent":    "medium",   # a few tool calls, simple policies
    "research_report":  "high",     # many sources, synthesis
    "coding_agent":     "xhigh",    # long-horizon, multi-file changes
}


def ask(route: str, messages: list, **kw):
    return client.messages.create(
        model="claude-opus-5-5",
        max_tokens=16000,
        output_config={"effort": EFFORT_BY_ROUTE.get(route, "medium")},
        messages=messages,
        **kw,
    )


# For a long agent run, a task budget tells the MODEL how many tokens it has left,
# so it paces itself and wraps up gracefully (max_tokens just cuts it off).
def long_run(messages: list, tools: list):
    with client.beta.messages.stream(
        model="claude-opus-5-5",
        max_tokens=128000,
        output_config={"effort": "high",
                       "task_budget": {"type": "tokens", "total": 200000}},
        betas=["task-budgets-2026-03-13"],
        tools=tools,
        messages=messages,
    ) as stream:
        return stream.get_final_message()
`

export const PROMPT_BEFORE = `You are a senior analyst.
Think step by step.
Step 1: read the contract.
Step 2: list every clause.
Step 3: for each clause, compare it with every other clause.
Step 4: write "CONFLICT" if two clauses conflict.
Step 5: double-check step 4.
Step 6: output the list.
Show all your reasoning in your answer.`

export const PROMPT_AFTER = `You are reviewing a supplier contract before our legal team signs it.

<goal>
Find clauses that contradict each other or contradict our policy (attached).
Our lawyers will act on your list, so a false "all clear" is far worse than a false alarm.
</goal>

<done_when>
Every conflict is listed with both clause numbers, a one-line reason, and a severity
(blocker / negotiate / note). Say explicitly if you found none.
</done_when>

<format>
A markdown table, then at most three sentences of overall advice.
</format>`

export const EFFORT_SWEEP = `"""effort_sweep.py - find the cheapest effort that holds quality on YOUR eval set."""
import statistics

import anthropic

client = anthropic.Anthropic()
PRICE_IN, PRICE_OUT = 4 / 1e6, 20 / 1e6        # Claude Opus 5.5, $ per token


def run_case(case: dict, effort: str) -> dict:
    r = client.messages.create(
        model="claude-opus-5-5", max_tokens=16000,
        output_config={"effort": effort},
        messages=[{"role": "user", "content": case["input"]}],
    )
    answer = "".join(b.text for b in r.content if b.type == "text")
    return {"ok": case["check"](answer),                      # your grader: exact match, tests, rubric...
            "cost": r.usage.input_tokens * PRICE_IN + r.usage.output_tokens * PRICE_OUT,
            "out_tokens": r.usage.output_tokens}


def sweep(cases: list[dict], efforts=("low", "medium", "high", "xhigh")):
    for effort in efforts:
        rows = [run_case(c, effort) for c in cases]
        acc = sum(r["ok"] for r in rows) / len(rows)
        print(f"{effort:>6}: accuracy {acc:5.1%} | "
              f"avg cost \${statistics.mean(r['cost'] for r in rows):.4f} | "
              f"avg output {statistics.mean(r['out_tokens'] for r in rows):,.0f} tokens")
`
