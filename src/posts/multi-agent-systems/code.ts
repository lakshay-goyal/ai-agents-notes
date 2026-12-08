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
