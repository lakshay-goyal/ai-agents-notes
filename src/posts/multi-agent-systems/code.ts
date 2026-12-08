// AUTO-GENERATED from tested source files. Code samples shown in the chapter.

export const orchestratorCode = `"""orchestrator.py - a lead agent that plans, fans out to parallel sub-agents, and synthesises.
No framework: asyncio + the Anthropic SDK.  pip install anthropic
"""
import asyncio
import json

import anthropic

client = anthropic.AsyncAnthropic()
LEAD = "claude-opus-5-5"       # plans and synthesises: needs the most judgment
WORKER = "claude-sonnet-5-5"   # does the reading: cheaper, runs many times
WEB_SEARCH = {"type": "web_search_20260209", "name": "web_search", "max_uses": 5}

PLAN_SCHEMA = {
    "type": "object",
    "properties": {"tasks": {"type": "array", "items": {
        "type": "object",
        "properties": {"id": {"type": "string"}, "objective": {"type": "string"},
                       "output_format": {"type": "string"}, "out_of_scope": {"type": "string"}},
        "required": ["id", "objective", "output_format", "out_of_scope"],
        "additionalProperties": False}}},
    "required": ["tasks"],
    "additionalProperties": False,
}

PLANNER = """You are the lead researcher. Split the question into INDEPENDENT sub-tasks.
Scale effort to complexity: a simple fact -> 1 task; a comparison of N things -> N tasks; max 5.
Give every task a clear objective, an output format and what is OUT of scope (to avoid overlap)."""
WORKER_SYSTEM = """You are a focused research sub-agent. Do ONLY your objective.
Search, then reply in the requested format in under 200 words, with source URLs.
Say clearly what you could not verify."""
SYNTH = """You are the lead researcher. Combine the findings into one answer.
Resolve contradictions, cite sources, and say which parts are missing or uncertain."""


async def call(model: str, system: str, prompt: str, **kw) -> tuple[str, int]:
    """One sub-agent run -> (final text, tokens used). Handles pause_turn for server tools."""
    messages = [{"role": "user", "content": prompt}]
    tokens = 0
    for _ in range(5):
        r = await client.messages.create(model=model, max_tokens=16000, system=system,
                                         messages=messages, **kw)
        tokens += r.usage.input_tokens + r.usage.output_tokens
        if r.stop_reason != "pause_turn":       # long server-side search paused -> resume
            break
        messages.append({"role": "assistant", "content": r.content})
    return "".join(b.text for b in r.content if b.type == "text"), tokens


async def run_worker(task: dict, limit: asyncio.Semaphore) -> dict:
    brief = (f"Objective: {task['objective']}\\n"
             f"Output format: {task['output_format']}\\n"
             f"Out of scope: {task['out_of_scope']}")
    async with limit:                           # cap concurrency: rate limits are real
        try:
            text, tokens = await asyncio.wait_for(
                call(WORKER, WORKER_SYSTEM, brief, tools=[WEB_SEARCH]), timeout=180)
            return {"id": task["id"], "ok": True, "text": text, "tokens": tokens}
        except Exception as e:                  # one failed worker must not sink the team
            return {"id": task["id"], "ok": False, "text": f"{type(e).__name__}: {e}", "tokens": 0}


async def research(question: str, max_parallel: int = 4) -> tuple[str, int]:
    # 1. PLAN - structured output guarantees valid JSON
    plan_json, plan_tokens = await call(
        LEAD, PLANNER, question,
        output_config={"format": {"type": "json_schema", "schema": PLAN_SCHEMA}})
    tasks = json.loads(plan_json)["tasks"][:5]

    # 2. FAN OUT - every worker gets its own fresh context window
    limit = asyncio.Semaphore(max_parallel)
    results = await asyncio.gather(*(run_worker(t, limit) for t in tasks))

    # 3. SYNTHESISE - only the distilled findings come back, not whole transcripts
    findings = "\\n\\n".join(
        f'<finding id="{r["id"]}" ok="{r["ok"]}">\\n{r["text"]}\\n</finding>' for r in results)
    answer, synth_tokens = await call(LEAD, SYNTH, f"Question: {question}\\n\\n{findings}")
    return answer, plan_tokens + synth_tokens + sum(r["tokens"] for r in results)


if __name__ == "__main__":
    answer, tokens = asyncio.run(research("Compare EV purchase incentives in India, Norway and the US."))
    print(answer)
    print(f"\\n[{tokens:,} tokens across all agents]")
`

export const openaiCode = `# pip install openai-agents
import asyncio
from agents import Agent, Runner

refunds = Agent(
    name="Refunds agent",
    instructions="Help with refunds. Look up the order before promising anything.",
    tools=[lookup_order, issue_refund],                 # your @function_tool functions
)
billing = Agent(name="Billing agent", instructions="Help with cards, invoices and plans.")

# HANDOFFS: triage passes the whole conversation to a specialist, who takes over.
triage = Agent(
    name="Triage agent",
    instructions="Work out what the user needs and hand off to the right specialist.",
    handoffs=[refunds, billing],                        # becomes transfer_to_... tools
)

# AGENTS AS TOOLS: a manager stays in charge and calls specialists like functions.
manager = Agent(
    name="Support manager",
    instructions="Answer the user. Consult specialists when needed.",
    tools=[
        refunds.as_tool(tool_name="ask_refunds", tool_description="Questions about refunds"),
        billing.as_tool(tool_name="ask_billing", tool_description="Questions about billing"),
    ],
)

async def main():
    result = await Runner.run(triage, "I was charged twice for order #4411.")
    print(result.last_agent.name, "->", result.final_output)

asyncio.run(main())
`

export const langchainCode = `# pip install langchain langchain-anthropic   (LangChain v1 "subagents" pattern)
from langchain.agents import create_agent
from langchain.tools import tool

researcher = create_agent(
    model="anthropic:claude-sonnet-5-5",
    tools=[web_search],
    system_prompt="Research the question. Reply with 5 bullet points and sources.",
)

@tool
def research(question: str) -> str:
    """Research a question on the web and return a short, sourced summary."""
    result = researcher.invoke({"messages": [{"role": "user", "content": question}]})
    return result["messages"][-1].content          # only the distilled answer goes back

supervisor = create_agent(
    model="anthropic:claude-opus-5-5",
    tools=[research, write_report],                 # subagents are just tools
    system_prompt="You lead a research team. Delegate research, then write the report.",
)
supervisor.invoke({"messages": [{"role": "user", "content": "State of solid-state batteries?"}]})

# Prebuilt graphs also exist: langgraph-supervisor (create_supervisor) and
# langgraph-swarm (create_swarm + create_handoff_tool) for handoff-style teams.
`

export const agentCardJson = `{
  "name": "Invoice Reconciliation Agent",
  "description": "Matches supplier invoices against purchase orders and flags mismatches.",
  "url": "https://agents.example.com/a2a/v1",
  "version": "2.3.0",
  "capabilities": { "streaming": true, "pushNotifications": true },
  "defaultInputModes": ["text/plain", "application/pdf"],
  "defaultOutputModes": ["application/json"],
  "skills": [
    {
      "id": "reconcile",
      "name": "Reconcile invoices",
      "description": "Given invoices and a PO number, return matched and mismatched lines.",
      "tags": ["finance", "accounts-payable"]
    }
  ]
}
`

export const briefCode = `from typing import Literal
from pydantic import BaseModel

class Brief(BaseModel):              # what the lead hands a sub-agent (the lead fills it in)
    task_id: str
    objective: str                   # one sentence: what to find or produce
    why: str                         # what the lead will do with it -> lets the worker judge relevance
    context: str                     # decisions already made: scope, definitions, style, dates
    out_of_scope: str                # what OTHER workers cover -> no duplicated effort
    tools: list[str]                 # least privilege: only what this task needs
    max_tool_calls: int              # effort scaling - clamp it in code, don't trust it
    output_format: str               # e.g. "<=5 bullets, each with a source URL"

class Claim(BaseModel):
    text: str
    source_url: str
    confidence: Literal["high", "medium", "low"]

class Finding(BaseModel):            # what comes back: small, structured, checkable
    task_id: str
    status: Literal["complete", "partial", "failed"]
    summary: str
    claims: list[Claim]
    gaps: list[str]                  # what it could NOT verify - as valuable as what it found
    artifact_uri: str | None = None  # big outputs go to a store; pass a reference, not the blob

def clamp(b: Brief) -> Brief:        # the lead proposes, your code disposes
    allowed = {"web_search", "web_fetch", "read_file"}
    return b.model_copy(update={"tools": [t for t in b.tools if t in allowed],
                                "max_tool_calls": min(b.max_tool_calls, 15)})
`

export const handoffCode = `# pip install openai-agents
from pydantic import BaseModel
from agents import Agent, RunContextWrapper, handoff
from agents.extensions import handoff_filters

class RefundHandoff(BaseModel):      # the model must fill in a typed hand-over note
    reason: str
    order_id: str | None = None
    customer_mood: str
    already_tried: list[str]         # so the specialist doesn't repeat it

async def on_refund_handoff(ctx: RunContextWrapper[None], note: RefundHandoff) -> None:
    audit_log("handoff", to="refunds", **note.model_dump())   # every transfer is auditable

triage = Agent(
    name="Triage",
    instructions="Work out what the user needs. Hand off to refunds for money back.",
    handoffs=[handoff(
        agent=refunds_agent,
        on_handoff=on_refund_handoff,
        input_type=RefundHandoff,
        # Drop earlier tool calls/results from the history the specialist sees.
        input_filter=handoff_filters.remove_all_tools,
    )],
)
# The refunds agent still gets its OWN tools and permissions - authority never
# travels with the conversation. Check the user's identity in code, not in the prompt.
`

export const delegateCode = `import asyncio
from dataclasses import dataclass

@dataclass(frozen=True)
class Budget:
    tokens: int
    deadline: float          # event-loop time by which this agent must be finished
    depth: int               # how many more levels of delegation are allowed

    def split(self, n: int, reserve: float = 0.3) -> "Budget":
        """Children share what's left; the parent keeps a reserve for synthesis."""
        return Budget(tokens=int(self.tokens * (1 - reserve) / n),
                      deadline=self.deadline - 15,       # children finish BEFORE the parent must
                      depth=self.depth - 1)

async def delegate(brief: Brief, budget: Budget) -> Finding:
    if budget.depth < 0:                                 # no unbounded trees of agents
        return failed(brief, "delegation depth exceeded")
    left = budget.deadline - asyncio.get_running_loop().time()
    try:
        return await asyncio.wait_for(run_subagent(brief, budget), timeout=max(left, 1))
    except asyncio.TimeoutError:
        return failed(brief, "timed out")                # contained: a result, not an exception
    except Exception as e:
        return failed(brief, f"{type(e).__name__}: {e}")

async def fan_out(briefs: list[Brief], budget: Budget,
                  max_parallel: int = 4, quorum: float = 0.6) -> list[Finding]:
    sem = asyncio.Semaphore(max_parallel)                # rate limits are shared by every agent
    child = budget.split(len(briefs))

    async def one(b: Brief) -> Finding:
        async with sem:
            return await delegate(b, child)

    tasks = [asyncio.create_task(one(b)) for b in briefs]
    try:
        left = budget.deadline - asyncio.get_running_loop().time()
        done, pending = await asyncio.wait(tasks, timeout=max(left, 1))
    finally:
        for t in tasks:
            t.cancel()                                   # stragglers + parent cancelled -> stop children
    findings = [t.result() for t in done] + [failed_task(t) for t in pending]
    if sum(f.status != "failed" for f in findings) < quorum * len(briefs):
        raise TooManyFailures(findings)                  # escalate: re-plan once, or tell the user
    return findings
`

export const traceTreeText = `trace 7f3a…  research("EV incentives: India, Norway, US")        241.7s   $1.62   402K tok
├─ lead.plan              claude-opus-5-5      6.1s   $0.09   tasks=3
├─ worker[india]          claude-sonnet-5-5   41.0s   $0.31   tool_calls=9    status=complete
│  ├─ web_search ×6
│  └─ web_fetch  ×3
├─ worker[norway]         claude-sonnet-5-5   38.2s   $0.27   tool_calls=8    status=complete
├─ worker[us]             claude-sonnet-5-5  180.0s   $0.52   tool_calls=15   status=partial  ⚠ hit deadline
├─ lead.synthesise        claude-opus-5-5     22.4s   $0.41   gaps=["US state-level rebates"]
└─ verify.citations       claude-haiku-5-5     9.8s   $0.02   unsupported_claims=1  ⚠
`
