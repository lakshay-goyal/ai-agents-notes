/* All code samples for the "one agent, many frameworks" chapter.
 * Checked against each framework's docs in Dec 2026 (versions noted per sample). */

export const STUBS = `# tools_impl.py — the SAME two tools, shared by every version below
import ast, operator as op

def search(query: str) -> list[dict]:
    """Stub: swap in Tavily / Brave / Exa / SerpAPI for real results."""
    return [
        {"title": "France — Wikipedia", "url": "https://en.wikipedia.org/wiki/France",
         "snippet": "France has a population of about 68.6 million (2025 est.)."},
        {"title": "INSEE population estimate", "url": "https://www.insee.fr/en/statistiques",
         "snippet": "On 1 January 2025 the population of France was 68.6 million."},
    ]

# A *safe* calculator: parse the maths, never eval() model output.
_OPS = {ast.Add: op.add, ast.Sub: op.sub, ast.Mult: op.mul, ast.Div: op.truediv,
        ast.Pow: op.pow, ast.Mod: op.mod, ast.USub: op.neg}

def _ev(n):
    if isinstance(n, ast.Constant) and isinstance(n.value, (int, float)):
        return n.value
    if isinstance(n, ast.BinOp):
        left, right = _ev(n.left), _ev(n.right)
        if isinstance(n.op, ast.Pow) and abs(right) > 100:   # 9**9**9 would hang the worker
            raise ValueError("exponent too large")
        return _OPS[type(n.op)](left, right)
    if isinstance(n, ast.UnaryOp):
        return _OPS[type(n.op)](_ev(n.operand))
    raise ValueError("unsupported expression")

def calc(expression: str) -> str:
    try:
        return str(_ev(ast.parse(expression, mode="eval").body))
    except Exception as e:
        return f"error: {e}"

SYSTEM = (
    "You are a careful research assistant. Use web_search for facts and "
    "calculator for ANY arithmetic. Cite sources inline as [1], [2] and end "
    "with a 'Sources:' list of URLs taken only from web_search results."
)
`

export const RAW = `# raw_agent.py — no framework, just the Anthropic SDK (pip install anthropic)
import json
from anthropic import Anthropic
from tools_impl import search, calc, SYSTEM

client = Anthropic()  # reads ANTHROPIC_API_KEY

TOOLS = [  # 1. describe tools by hand, as JSON Schema
    {"name": "web_search", "description": "Search the web. Returns [{title,url,snippet}].",
     "input_schema": {"type": "object", "properties": {"query": {"type": "string"}},
                      "required": ["query"]}},
    {"name": "calculator", "description": "Evaluate an arithmetic expression like '(3+4)*2'.",
     "input_schema": {"type": "object", "properties": {"expression": {"type": "string"}},
                      "required": ["expression"]}},
]
IMPL = {"web_search": lambda a: json.dumps(search(a["query"])),
        "calculator": lambda a: calc(a["expression"])}

def run(question: str, max_steps: int = 8) -> str:
    messages = [{"role": "user", "content": question}]
    for _ in range(max_steps):                      # 2. the agent loop
        resp = client.messages.create(
            model="claude-sonnet-5-5", max_tokens=2048,
            system=SYSTEM, tools=TOOLS, messages=messages)
        messages.append({"role": "assistant", "content": resp.content})
        if resp.stop_reason != "tool_use":          # 3. no tool call → done
            return "".join(b.text for b in resp.content if b.type == "text")
        results = []
        for block in resp.content:                  # 4. run every requested tool
            if block.type == "tool_use":
                try:
                    out, err = IMPL[block.name](block.input), False
                except Exception as e:
                    out, err = f"error: {e}", True
                results.append({"type": "tool_result", "tool_use_id": block.id,
                                "content": out, "is_error": err})
        messages.append({"role": "user", "content": results})  # 5. feed results back
    return "Stopped: hit max_steps."

print(run("What is France's population divided by 1000? Cite sources."))
`

export const LG_PREBUILT = `# langgraph_prebuilt.py — langchain 1.5 / langgraph 1.2
# pip install -U langgraph langchain langchain-anthropic
from langchain.agents import create_agent
from langchain.tools import tool
from langgraph.checkpoint.memory import InMemorySaver
from tools_impl import search, calc, SYSTEM

@tool
def web_search(query: str) -> list[dict]:
    """Search the web. Returns a list of {title, url, snippet}."""
    return search(query)

@tool
def calculator(expression: str) -> str:
    """Evaluate an arithmetic expression, e.g. '(3+4)*2'."""
    return calc(expression)

agent = create_agent(                       # a ready-made LangGraph graph
    model="anthropic:claude-sonnet-5-5",
    tools=[web_search, calculator],
    system_prompt=SYSTEM,
    checkpointer=InMemorySaver(),           # remembers each thread_id
)

config = {"configurable": {"thread_id": "demo-1"}}
out = agent.invoke(
    {"messages": [{"role": "user", "content": "France's population / 1000?"}]},
    config,
)
print(out["messages"][-1].content)
`

export const LG_GRAPH = `# langgraph_graph.py — the same agent, drawn by hand as a graph
from langchain.chat_models import init_chat_model
from langgraph.graph import StateGraph, MessagesState, START
from langgraph.prebuilt import ToolNode, tools_condition
from langgraph.checkpoint.memory import InMemorySaver
from langgraph_prebuilt import web_search, calculator   # same @tool functions
from tools_impl import SYSTEM

tools = [web_search, calculator]
llm = init_chat_model("anthropic:claude-sonnet-5-5").bind_tools(tools)

def agent_node(state: MessagesState):
    """A node: read state, return a *partial update* (appended to messages)."""
    msgs = [{"role": "system", "content": SYSTEM}] + state["messages"]
    return {"messages": [llm.invoke(msgs)]}

builder = StateGraph(MessagesState)
builder.add_node("agent", agent_node)
builder.add_node("tools", ToolNode(tools))          # runs the tool calls
builder.add_edge(START, "agent")
builder.add_conditional_edges("agent", tools_condition)  # → "tools" or END
builder.add_edge("tools", "agent")                  # loop back
graph = builder.compile(checkpointer=InMemorySaver())

cfg = {"configurable": {"thread_id": "demo-2"}}
result = graph.invoke({"messages": [{"role": "user", "content": "..."}]}, cfg)
print(result["messages"][-1].content)
`

export const LG_INTERRUPT = `# Human-in-the-loop: pause before running tools, resume later
from langgraph.types import interrupt, Command

def approve(state: MessagesState):
    calls = state["messages"][-1].tool_calls
    decision = interrupt({"question": "Run these tools?", "calls": calls})
    # ⚠️ on resume this node re-runs from the TOP — keep code above idempotent
    return {}  # (route on \`decision\` in a real app)

# ...add_node("approve", approve) between "agent" and "tools"...

out = graph.invoke(inputs, cfg)          # stops; out["__interrupt__"] holds the payload
# hours later, maybe in another process (state lives in the checkpointer):
graph.invoke(Command(resume=True), cfg)  # True becomes interrupt()'s return value
`

export const OAI = `# openai_agents.py — openai-agents 0.26 (pip install openai-agents)
import asyncio
from pydantic import BaseModel
from agents import (Agent, Runner, SQLiteSession, function_tool, input_guardrail,
                    GuardrailFunctionOutput, InputGuardrailTripwireTriggered, trace)
from tools_impl import search, calc, SYSTEM

class Answer(BaseModel):          # structured final output
    answer: str
    citations: list[str]

@function_tool
def web_search(query: str) -> list[dict]:
    """Search the web; returns [{title, url, snippet}].

    Args:
        query: The search query.
    """
    return search(query)

@function_tool
def calculator(expression: str) -> str:
    """Evaluate an arithmetic expression.

    Args:
        expression: e.g. '(3+4)*2'.
    """
    return calc(expression)

@input_guardrail
async def not_empty(ctx, agent, user_input) -> GuardrailFunctionOutput:
    too_short = len(str(user_input).strip()) < 3
    return GuardrailFunctionOutput(output_info=None, tripwire_triggered=too_short)

agent = Agent(
    name="Research assistant",
    instructions=SYSTEM,
    tools=[web_search, calculator],   # or the hosted WebSearchTool()
    output_type=Answer,
    input_guardrails=[not_empty],
    # model="gpt-6.2-sol",           # default model if omitted: see docs
)

async def main():
    session = SQLiteSession("user_123", "conversations.db")  # memory between runs
    try:
        with trace("research-demo"):                         # one trace in the dashboard
            r = await Runner.run(agent, "France's population / 1000?", session=session)
        print(r.final_output.answer, r.final_output.citations)
    except InputGuardrailTripwireTriggered:
        print("Blocked by guardrail")

asyncio.run(main())   # or: Runner.run_sync(agent, "...")
`

export const OAI_HANDOFF = `# Handoffs: a triage agent passes the conversation to a specialist
math_agent = Agent(name="Math tutor", instructions="Explain the arithmetic step by step.",
                   tools=[calculator])
triage = Agent(
    name="Triage",
    instructions="Send maths questions to the Math tutor, everything else to Research.",
    handoffs=[math_agent, agent],          # the model sees transfer_to_<name> tools
)
r = Runner.run_sync(triage, "Explain 68.6 million / 1000")
print(r.last_agent.name)                   # → "Math tutor"

# Or keep control and call a specialist *as a tool*:
triage2 = Agent(name="Lead", tools=[math_agent.as_tool(
    tool_name="ask_math", tool_description="Ask the maths specialist")])
`

export const CLAUDE = `# claude_agent.py — claude-agent-sdk 0.2 (pip install claude-agent-sdk)
import asyncio, json
from typing import Any
from claude_agent_sdk import (query, tool, create_sdk_mcp_server, ClaudeAgentOptions,
                              HookMatcher, ResultMessage)
from tools_impl import search, calc, SYSTEM

# Custom tools = an in-process MCP server
@tool("web_search", "Search the web. Returns JSON list of {title,url,snippet}.", {"query": str})
async def web_search(args: dict[str, Any]) -> dict[str, Any]:
    return {"content": [{"type": "text", "text": json.dumps(search(args["query"]))}]}

@tool("calculator", "Evaluate an arithmetic expression.", {"expression": str})
async def calculator(args: dict[str, Any]) -> dict[str, Any]:
    out = calc(args["expression"])
    return {"content": [{"type": "text", "text": out}], "is_error": out.startswith("error")}

server = create_sdk_mcp_server(name="research", version="1.0.0",
                               tools=[web_search, calculator])

async def log_tool(input_data, tool_use_id, context):       # a PreToolUse hook
    print("→", input_data["tool_name"], input_data["tool_input"])
    return {}   # return a "deny" decision here to block the call

options = ClaudeAgentOptions(
    model="claude-sonnet-5-5",
    system_prompt=SYSTEM,
    mcp_servers={"research": server},
    tools=[],                                # no built-in tools (no Bash, no files)
    allowed_tools=["mcp__research__web_search", "mcp__research__calculator"],
    setting_sources=[],                      # don't load CLAUDE.md / user settings
    max_turns=10,
    hooks={"PreToolUse": [HookMatcher(hooks=[log_tool])]},
)

async def main():
    async for msg in query(prompt="France's population / 1000? Cite sources.",
                           options=options):
        if isinstance(msg, ResultMessage) and msg.subtype == "success":
            print(msg.result, f"(cost: \${msg.total_cost_usd:.4f})")

asyncio.run(main())
`

export const CLAUDE_BUILTIN = `# Prefer the REAL web? Use the built-in tools instead of the stub:
from claude_agent_sdk import AgentDefinition, ClaudeSDKClient

options = ClaudeAgentOptions(
    model="claude-sonnet-5-5",
    system_prompt=SYSTEM,
    tools=["WebSearch", "WebFetch"],          # built-ins the harness runs for you
    allowed_tools=["WebSearch", "WebFetch"],  # pre-approve them (no prompts)
    agents={                                  # an optional subagent
        "fact-checker": AgentDefinition(
            description="Verifies a claim against sources. Use before answering.",
            prompt="Check the claim with WebSearch; list supporting URLs.",
            tools=["WebSearch", "WebFetch"], model="haiku"),
    },
)

# Multi-turn conversation with the stateful client:
async with ClaudeSDKClient(options) as client:
    await client.query("What's France's population?")
    async for m in client.receive_response(): ...
    await client.query("And divided by 1000?")       # remembers the first turn
    async for m in client.receive_response(): ...
`

export const CREW = `# crewai_agent.py — crewai 1.15 (pip install "crewai[anthropic]")
from crewai import Agent, Task, Crew, Process, LLM
from crewai.tools import tool
from tools_impl import search, calc

@tool("web_search")
def web_search(query: str) -> list[dict]:
    """Search the web. Returns a list of {title, url, snippet}."""
    return search(query)

@tool("calculator")
def calculator(expression: str) -> str:
    """Evaluate an arithmetic expression, e.g. '2 * (3 + 4)'."""
    return calc(expression)

llm = LLM(model="anthropic/claude-sonnet-5-5", max_tokens=4096)  # provider/model

researcher = Agent(
    role="Research Assistant",
    goal="Answer {question} accurately, with cited sources",
    backstory="A meticulous researcher who never states a number without a URL.",
    tools=[web_search, calculator],
    llm=llm,
)

answer_task = Task(
    description="Research and answer: {question}. Use calculator for any maths.",
    expected_output="A concise answer with [n] citations and a 'Sources:' list of URLs.",
    agent=researcher,
)

crew = Crew(agents=[researcher], tasks=[answer_task], process=Process.sequential)
result = crew.kickoff(inputs={"question": "What is France's population divided by 1000?"})
print(result.raw)            # also: result.tasks_output, result.token_usage
`

export const CREW_FLOW = `# A Flow wraps crews/agents in deterministic, event-driven steps
from typing import Literal
from pydantic import BaseModel
from crewai.flow.flow import Flow, start, listen, router

class State(BaseModel):
    question: str = ""
    answer: str = ""

class ResearchFlow(Flow[State]):
    @start()
    def receive(self):
        self.state.question = "What is France's population divided by 1000?"

    @router(receive)
    def triage(self) -> Literal["research", "reject"]:
        return "research" if len(self.state.question) > 10 else "reject"

    @listen("research")
    def do_research(self):
        out = crew.kickoff(inputs={"question": self.state.question})
        self.state.answer = out.raw
        return self.state.answer

    @listen("reject")
    def reject(self):
        return "Please ask a fuller question."

print(ResearchFlow().kickoff())
`

export const PYD = `# pydantic_ai_agent.py — pydantic-ai 2.x (pip install pydantic-ai)
from dataclasses import dataclass
from pydantic import BaseModel
from pydantic_ai import Agent, RunContext
from tools_impl import search, calc, SYSTEM

@dataclass
class Deps:                      # everything your tools need, injected per run
    max_results: int = 3
    user_id: str = "anon"

class Citation(BaseModel):
    title: str
    url: str

class Answer(BaseModel):         # the output is VALIDATED against this
    answer: str
    citations: list[Citation]

agent = Agent(
    "anthropic:claude-sonnet-5-5",   # provider:model
    deps_type=Deps,
    output_type=Answer,
    instructions=SYSTEM,
)

@agent.tool                       # gets RunContext[Deps] as first arg
async def web_search(ctx: RunContext[Deps], query: str) -> list[dict]:
    """Search the web; returns [{title, url, snippet}]."""
    return search(query)[: ctx.deps.max_results]

@agent.tool_plain                 # no context needed
def calculator(expression: str) -> str:
    """Evaluate an arithmetic expression."""
    return calc(expression)

result = agent.run_sync("What is France's population divided by 1000?", deps=Deps())
print(result.output.answer)                  # typed: Answer
print([c.url for c in result.output.citations])
print(result.usage)                          # a property in v2 (was usage())
`

export const PYD_TEST = `# Testing without spending tokens: swap in a fake model
from pydantic_ai.models.test import TestModel

with agent.override(model=TestModel()):
    r = agent.run_sync("anything", deps=Deps())
    assert isinstance(r.output, Answer)      # schema-valid dummy output

# Tracing: two lines and every run shows up in Logfire (OpenTelemetry)
import logfire
logfire.configure()
logfire.instrument_pydantic_ai()
`

export const ADK = `# research_agent/agent.py — google-adk 2.x (pip install google-adk)
# (folder also needs __init__.py containing:  from . import agent)
import asyncio
from google.adk import Agent
from google.adk.runners import InMemoryRunner
from google.genai import types
from tools_impl import search, calc

def web_search(query: str) -> dict:
    """Searches the web. Returns results as a list of {title, url, snippet}."""
    return {"status": "success", "results": search(query)}

def calculator(expression: str) -> dict:
    """Evaluates an arithmetic expression like '2 * (3 + 4)'."""
    return {"status": "success", "result": calc(expression)}

root_agent = Agent(                     # the CLI looks for "root_agent"
    name="research_assistant",
    model="gemini-3.5-flash",
    description="Answers research questions with citations.",
    instruction="Use web_search for facts and calculator for maths. "
                "Cite sources as [n] and end with a Sources list of URLs.",
    tools=[web_search, calculator],     # plain functions → tools
)

async def main():
    runner = InMemoryRunner(agent=root_agent, app_name="research_app")
    session = await runner.session_service.create_session(
        app_name="research_app", user_id="u1")
    msg = types.Content(role="user",
                        parts=[types.Part(text="France's population / 1000?")])
    async for event in runner.run_async(user_id="u1", session_id=session.id,
                                        new_message=msg):
        if event.is_final_response() and event.content and event.content.parts:
            print(event.content.parts[0].text)

if __name__ == "__main__":
    asyncio.run(main())
`

export const ADK_CLI = `# Or skip main() entirely and use the dev tools:
adk run research_agent          # chat in the terminal
adk web --port 8000             # dev UI: chat, events, traces, state (dev only!)
adk api_server                  # a local REST API around your agent
`

export const MASTRA = `// src/mastra/agents/research.ts — @mastra/core 1.x (Node >= 22)
import { Agent } from '@mastra/core/agent';
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { evaluate } from 'mathjs';            // a safe expression parser
import { search } from '../lib/search';        // your search client (stub)

export const webSearch = createTool({
  id: 'web-search',
  description: 'Search the web; returns results with title, url, snippet',
  inputSchema: z.object({ query: z.string() }),
  outputSchema: z.object({
    results: z.array(z.object({ title: z.string(), url: z.string(), snippet: z.string() })),
  }),
  execute: async ({ query }) => ({ results: await search(query) }),  // v1: (inputData, context)
});

export const calculator = createTool({
  id: 'calculator',
  description: 'Evaluate an arithmetic expression',
  inputSchema: z.object({ expression: z.string() }),
  outputSchema: z.object({ result: z.string() }),
  execute: async ({ expression }) => ({ result: String(evaluate(expression)) }),
});

export const researchAgent = new Agent({
  id: 'research-agent',
  name: 'Research Assistant',
  instructions: 'Use web-search for facts and calculator for maths. Cite URLs in a Sources list.',
  model: 'anthropic/claude-sonnet-5-5',       // model-router string
  tools: { webSearch, calculator },
});

const res = await researchAgent.generate("What is France's population divided by 1000?", {
  maxSteps: 5,
});
console.log(res.text);
console.log(res.toolCalls.map((c) => c.payload.toolName));
`

/* ── one tool, eight dialects ─────────────────────────────────────────── */
export const TOOL_DIALECTS: { label: string; lang: 'python' | 'typescript'; code: string }[] = [
  { label: 'Raw SDK', lang: 'python', code: `# You write the JSON Schema yourself
{"name": "calculator",
 "description": "Evaluate an arithmetic expression like '(3+4)*2'.",
 "input_schema": {"type": "object",
                  "properties": {"expression": {"type": "string"}},
                  "required": ["expression"]}}
# ...and dispatch it yourself: IMPL["calculator"](block.input)` },
  { label: 'LangGraph', lang: 'python', code: `from langchain.tools import tool

@tool
def calculator(expression: str) -> str:
    """Evaluate an arithmetic expression, e.g. '(3+4)*2'."""
    return calc(expression)` },
  { label: 'OpenAI', lang: 'python', code: `from agents import function_tool

@function_tool
def calculator(expression: str) -> str:
    """Evaluate an arithmetic expression.

    Args:
        expression: e.g. '(3+4)*2'.
    """
    return calc(expression)` },
  { label: 'Claude', lang: 'python', code: `from claude_agent_sdk import tool

@tool("calculator", "Evaluate an arithmetic expression.", {"expression": str})
async def calculator(args):
    return {"content": [{"type": "text", "text": calc(args["expression"])}]}
# → bundled into create_sdk_mcp_server(...), seen as mcp__research__calculator` },
  { label: 'CrewAI', lang: 'python', code: `from crewai.tools import tool

@tool("calculator")
def calculator(expression: str) -> str:
    """Evaluate an arithmetic expression, e.g. '2 * (3 + 4)'."""
    return calc(expression)` },
  { label: 'Pydantic AI', lang: 'python', code: `@agent.tool_plain          # or @agent.tool with ctx: RunContext[Deps]
def calculator(expression: str) -> str:
    """Evaluate an arithmetic expression."""
    return calc(expression)` },
  { label: 'Google ADK', lang: 'python', code: `# Just a function. Docstring + type hints become the schema.
def calculator(expression: str) -> dict:
    """Evaluates an arithmetic expression like '2 * (3 + 4)'."""
    return {"status": "success", "result": calc(expression)}` },
  { label: 'Mastra', lang: 'typescript', code: `import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

export const calculator = createTool({
  id: 'calculator',
  description: 'Evaluate an arithmetic expression',
  inputSchema: z.object({ expression: z.string() }),
  execute: async ({ expression }) => ({ result: String(evaluate(expression)) }),
});` },
]
