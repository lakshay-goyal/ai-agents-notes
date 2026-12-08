/** Code samples for the framework-landscape chapter. Checked against official docs, Dec 2026. */

export const LAZY_ANTHROPIC = `# Raw Anthropic API: mark rarely-used tools as deferred + add a tool-search tool
import anthropic
client = anthropic.Anthropic()

ALL_TOOLS = load_tool_definitions()        # e.g. 180 schemas from MCP servers
HOT = {"web_search", "read_file", "calculator"}   # the 3-5 tools used on most turns

tools = [{"type": "tool_search_tool_bm25_20251119",
          "name": "tool_search_tool_bm25"}]
for t in ALL_TOOLS:
    # Deferred tools are still SENT, but stay out of the context until searched for
    tools.append({**t, "defer_loading": t["name"] not in HOT})

resp = client.messages.create(
    model="claude-sonnet-5-5", max_tokens=2048, tools=tools,
    messages=[{"role": "user", "content": "Open a PR with this fix"}],
)
# Claude calls the search tool -> the API expands 3-5 tool_reference blocks
# into full definitions -> Claude calls e.g. github_create_pull_request.
# For the MCP connector: set defer_loading once in the mcp_toolset's default_config.
`

export const LAZY_CLAUDE_SDK = `# Claude Agent SDK: tool search is ON by default for MCP + custom tools.
# Tune *when* it kicks in with ENABLE_TOOL_SEARCH (unset/true, auto, auto:N, false).
from claude_agent_sdk import query, ClaudeAgentOptions

options = ClaudeAgentOptions(
    model="claude-sonnet-5-5",
    mcp_servers={
        "github": {"type": "http", "url": "https://mcp.example.com/github"},
        "jira":   {"type": "http", "url": "https://mcp.example.com/jira"},
    },
    # pre-approve (wildcards OK)
    allowed_tools=["mcp__github__*", "mcp__jira__*"],
    # defer once definitions exceed 5% of context
    env={"ENABLE_TOOL_SEARCH": "auto:5"},
    system_prompt={"type": "preset", "preset": "claude_code",
                   "append": "You can search for tools for GitHub and Jira."},
)
async for msg in query(prompt="Link the open PR to ABC-123", options=options):
    ...
`

export const LAZY_OPENAI = `# OpenAI Agents SDK: defer function tools / hosted MCP behind ToolSearchTool
# (hosted tool search works with OpenAI Responses models only)
from agents import (Agent, HostedMCPTool, Runner, ToolSearchTool,
                    function_tool, tool_namespace)

@function_tool(defer_loading=True)
def get_customer_profile(customer_id: str) -> dict:
    """Fetch a CRM customer profile by id."""
    ...

@function_tool(defer_loading=True)
def list_open_orders(customer_id: str) -> list[dict]:
    """List a customer's open orders."""
    ...

crm = tool_namespace(name="crm", description="CRM: customer profiles and orders",
                     # keep < ~10 per namespace
                     tools=[get_customer_profile, list_open_orders])

github = HostedMCPTool(tool_config={
    "type": "mcp", "server_label": "github",
    "server_url": "https://mcp.example.com/github",
    "require_approval": "always", "defer_loading": True,
})

agent = Agent(name="Support",
              instructions="Search for tools when you need CRM or GitHub.",
              # exactly ONE ToolSearchTool
              tools=[*crm, github, ToolSearchTool()])
`

export const LAZY_LANGCHAIN = `# LangChain 1.x middleware: provider-native search, or an LLM pre-selector
from langchain.agents import create_agent
from langchain.agents.middleware import (LLMToolSelectorMiddleware,
                                         ProviderToolSearchMiddleware)

# A) Provider tool search (Anthropic / recent OpenAI models): defer the long tail
agent = create_agent(
    "anthropic:claude-sonnet-5-5",
    tools=all_tools,
    middleware=[ProviderToolSearchMiddleware(
        searchable_tools=[t.name for t in long_tail])],
)

# B) Any provider: a cheap model picks the relevant tools BEFORE the main call
agent = create_agent(
    "openai:gpt-6.2-sol",
    tools=all_tools,
    middleware=[LLMToolSelectorMiddleware(
        model="anthropic:claude-haiku-5-5", max_tools=5,
        always_include=["web_search"])],
)
`

export const ADAPTER = `# agent_port.py — the thin seam between YOUR app and ANY framework
from dataclasses import dataclass
from typing import AsyncIterator, Protocol

@dataclass
class AgentEvent:            # your own event type, not the framework's
    # "text" | "tool_call" | "tool_result" | "final" | "error"
    kind: str
    data: dict

class AgentPort(Protocol):
    async def run(self, task: str, *, thread_id: str,
                  user_id: str) -> AsyncIterator[AgentEvent]: ...
    async def resume(self, thread_id: str,
                     decision: dict) -> AsyncIterator[AgentEvent]: ...

# langgraph_adapter.py — one adapter per framework; nothing else imports it
class LangGraphAgent:
    def __init__(self, graph): self.graph = graph
    async def run(self, task, *, thread_id, user_id):
        cfg = {"configurable": {"thread_id": thread_id, "user_id": user_id}}
        inputs = {"messages": [("user", task)]}
        async for mode, chunk in self.graph.astream(
                inputs, cfg, stream_mode=["messages", "updates"]):
            yield to_agent_event(mode, chunk)     # translate at the edge
    async def resume(self, thread_id, decision): ...

# Your API, tests and evals depend on AgentPort only. Swapping frameworks =
# writing one new adapter and re-running the SAME eval set against it.
`

export const RAW_DURABLE = `# No framework, still durable: the raw SDK loop inside a durable-execution engine.
# Each model call / tool call is a checkpointed step: crash -> resume, not restart.
from dbos import DBOS
import anthropic

client = anthropic.Anthropic()
# at startup: DBOS(config={...postgres url...}); DBOS.launch()

@DBOS.step(retries_allowed=True, max_attempts=3)
def call_model(messages: list) -> dict:
    return client.messages.create(model="claude-sonnet-5-5", max_tokens=2048,
                                  tools=TOOLS, messages=messages).to_dict()

@DBOS.step()
def run_tool(name: str, args: dict) -> str:
    return TOOL_FNS[name](**args)              # must be idempotent (or keyed)

@DBOS.workflow()
def agent(task: str, max_steps: int = 20) -> str:
    messages = [{"role": "user", "content": task}]
    for _ in range(max_steps):
        resp = call_model(messages)
        messages.append({"role": "assistant", "content": resp["content"]})
        if resp["stop_reason"] != "tool_use":
            return "".join(b["text"] for b in resp["content"]
                           if b["type"] == "text")
        results = [{"type": "tool_result", "tool_use_id": b["id"],
                    "content": run_tool(b["name"], b["input"])}
                   for b in resp["content"] if b["type"] == "tool_use"]
        messages.append({"role": "user", "content": results})
    raise RuntimeError("max_steps reached")
`
