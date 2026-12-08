/** "Demo → production" deltas for each framework. Checked against official docs, Dec 2026. */

export const PROD_LANGGRAPH = `# langgraph 1.2 / langchain 1.5 — pip install langgraph-checkpoint-postgres "psycopg[binary,pool]"
import os
from langchain.agents import create_agent
from langchain.agents.middleware import (
    HumanInTheLoopMiddleware, ModelCallLimitMiddleware,
    ModelFallbackMiddleware, ToolCallLimitMiddleware)
from langgraph.checkpoint.postgres import PostgresSaver

# Tracing: LANGSMITH_TRACING=true
# (+ LANGSMITH_OTEL_ENABLED=true to also emit OpenTelemetry spans)
with PostgresSaver.from_conn_string(os.environ["DATABASE_URL"]) as checkpointer:
    # create tables — do it in a migration step
    checkpointer.setup()
    agent = create_agent(
        "anthropic:claude-sonnet-5-5",
        tools=[web_search, calculator, send_report],
        system_prompt=SYSTEM,
        checkpointer=checkpointer,            # state survives restarts & deploys
        middleware=[
            # hard stop
            ModelCallLimitMiddleware(run_limit=15, exit_behavior="end"),
            ToolCallLimitMiddleware(run_limit=25),
            # on provider errors
            ModelFallbackMiddleware("openai:gpt-6.2-sol"),
            # approval gate before the side effect:
            HumanInTheLoopMiddleware(interrupt_on={"send_report": True}),
        ],
    )
    # one thread per conversation
    cfg = {"configurable": {"thread_id": "user-42:conv-7"}}
    for mode, chunk in agent.stream({"messages": [("user", question)]}, cfg,
                                    stream_mode=["messages", "updates"],
                                    # checkpoint BEFORE each next step
                                    durability="sync"):
        forward_to_client(mode, chunk)                       # SSE / WebSocket
`

export const PROD_OPENAI = `# openai-agents 0.26 — pip install "openai-agents[sqlalchemy]" asyncpg
import os
from agents import Runner, RunConfig, add_trace_processor
from agents.extensions.memory import SQLAlchemySession

session = SQLAlchemySession.from_url(
    "user-42:conv-7",
    url=os.environ["DATABASE_URL"],          # postgresql+asyncpg://…
    # tables created by your migration
    create_tables=False)

# keep OpenAI's dashboard AND export to your backend
add_trace_processor(my_otel_processor)

result = Runner.run_streamed(
    agent, question, session=session, max_turns=12,
    run_config=RunConfig(
        workflow_name="research-agent",
        # links all traces of one conversation
        group_id="conv-7",
        trace_include_sensitive_data=False,      # no prompts / tool I/O in traces
    ),
)
async for ev in result.stream_events():
    if ev.type == "raw_response_event":          # token deltas → client
        forward_to_client(ev.data)
    # tool called / tool output / message
    elif ev.type == "run_item_stream_event":
        log_item(ev.item)

# Crash-proof long runs: execute agents inside Temporal with
# temporalio.openai_agents.OpenAIAgentsPlugin: model & tool calls become
# Temporal activities.
`

export const PROD_CLAUDE = `# claude-agent-sdk 0.2 — run this process inside a container/VM sandbox
from claude_agent_sdk import ClaudeAgentOptions, HookMatcher, query

async def block_external_email(input_data, tool_use_id, context):
    to = input_data["tool_input"].get("to", "")
    if not to.endswith("@ourcompany.com"):
        return {"hookSpecificOutput": {"hookEventName": "PreToolUse",
                "permissionDecision": "deny",
                "permissionDecisionReason": "External email needs human approval"}}
    return {}

options = ClaudeAgentOptions(
    model="claude-sonnet-5-5",
    fallback_model="claude-haiku-5-5",
    max_turns=12,
    max_budget_usd=0.50,                  # client-side estimate — leave headroom
    # no built-in Bash/file tools for this agent
    tools=[],
    mcp_servers={"research": server},
    allowed_tools=["mcp__research__*"],
    # reproducible: ignore local settings/CLAUDE.md
    setting_sources=[],
    hooks={"PreToolUse": [HookMatcher(matcher="mcp__research__send_email",
                                      hooks=[block_external_email])]},
    # continue a conversation (None for a new one)
    resume=stored_session_id,
    # stream token deltas as StreamEvent messages
    include_partial_messages=True,
    env={"API_TIMEOUT_MS": "120000", "CLAUDE_CODE_MAX_RETRIES": "2"},
)
async for msg in query(prompt=question, options=options):
    # ResultMessage carries usage + total_cost_usd
    forward_to_client(msg)
`

export const PROD_PYDANTIC = `# pydantic-ai 2.x — pip install "pydantic-ai-slim[anthropic,temporal]" logfire
import logfire
from pydantic_ai import Agent
from pydantic_ai.durable_exec.temporal import TemporalDurability
from pydantic_ai.usage import UsageLimits

# plain OTel: set OTEL_EXPORTER_OTLP_ENDPOINT
logfire.configure(send_to_logfire=False)
logfire.instrument_pydantic_ai()

agent = Agent(
    "anthropic:claude-sonnet-5-5",
    deps_type=Deps, output_type=Answer, instructions=SYSTEM,
    # model & tool calls become Temporal activities
    capabilities=[TemporalDurability()],
)
# (a Temporal worker must register the agent — see the Temporal guide)

limits = UsageLimits(request_limit=12, total_tokens_limit=60_000)
result = await agent.run(question, deps=Deps(), usage_limits=limits)
`

export const PROD_ADK = `# google-adk 2.x — persistent sessions + scoped MCP tools
from google.adk.runners import Runner
from google.adk.sessions import DatabaseSessionService

session_service = DatabaseSessionService(
    db_url="postgresql+asyncpg://agent:***@db:5432/agents")   # async driver!
runner = Runner(agent=root_agent, app_name="research",
                session_service=session_service)

# Managed alternative: VertexAiSessionService(project=..., location=...)
# with Agent Runtime. Scope MCP toolsets with a tool filter instead of
# exposing every tool.
# Deploy: a container on Cloud Run / GKE, or Agent Runtime. 'adk web' is dev-only.
`

export const PROD_MAF = `# agent-framework 1.x (Python) — durable, resumable workflows on Cosmos DB
from azure.identity.aio import DefaultAzureCredential
from agent_framework import WorkflowBuilder
from agent_framework_azure_cosmos import CosmosCheckpointStorage

async with (DefaultAzureCredential() as cred,
            CosmosCheckpointStorage(
                endpoint=COSMOS_URL, credential=cred,
                database_name="agent-framework",
                container_name="workflow-checkpoints") as storage):
    builder = WorkflowBuilder(start_executor=research, checkpoint_storage=storage)
    builder.add_edge(research, review)
    workflow = builder.build()
    # checkpoint per superstep
    async for event in workflow.run(question, stream=True):
        forward_to_client(event)

# Resume after a crash / approval:
#   workflow.run(checkpoint_id=cp.checkpoint_id,
#                checkpoint_storage=storage, stream=True)
# Keep executor/agent IDs stable across deploys, or old checkpoints won't rehydrate.
`

export const TEST_TOOLS = `# tests/test_tools.py — the cheapest, most valuable tests: plain functions, no model
import pytest
from tools_impl import calc, search

@pytest.mark.parametrize("expr, want", [
    ("2+2", "4"), ("68600000/1000", "68600.0"), ("(3+4)*2", "14")])
def test_calculator(expr, want):
    assert calc(expr) == want

@pytest.mark.parametrize("evil", [
    "__import__('os').system('ls')", "open('/etc/passwd')", "9**9**9"])
def test_calculator_rejects_code(evil):
    assert calc(evil).startswith("error")      # never executes model-written code

def test_search_returns_urls():
    assert all(r["url"].startswith("http") for r in search("France population"))
`

export const TEST_SCRIPTED = `# tests/test_agent_flow.py — Pydantic AI: script the model, assert the trajectory
from pydantic_ai import capture_run_messages, models
from pydantic_ai.messages import ModelMessage, ModelResponse, TextPart, ToolCallPart
from pydantic_ai.models.function import AgentInfo, FunctionModel

# any accidental real LLM call now fails the test
models.ALLOW_MODEL_REQUESTS = False

def scripted(messages: list[ModelMessage], info: AgentInfo) -> ModelResponse:
    # turn 1: ask for maths
    if len(messages) == 1:
        call = ToolCallPart("calculator", {"expression": "68600000/1000"})
        return ModelResponse(parts=[call])
    return ModelResponse(parts=[TextPart("About 68,600.")])     # turn 2: answer

def test_agent_uses_calculator_for_maths():
    # (text_agent = the same agent with output_type=str)
    fake = FunctionModel(scripted)
    with capture_run_messages() as msgs, text_agent.override(model=fake):
        result = text_agent.run_sync("France's population / 1000?", deps=Deps())
    calls = [p.tool_name for m in msgs for p in m.parts
             if p.part_kind == "tool-call"]
    assert calls == ["calculator"]
    assert "68,600" in result.output
`

export const TEST_REPLAY = `# tests/test_e2e_replay.py — any framework: record real HTTP once, replay offline
# pip install pytest-recording   (VCR.py under the hood)
import pytest
from my_agent import run_agent          # your AgentPort, whatever the framework

# never commit keys
@pytest.mark.vcr(filter_headers=["authorization", "x-api-key"])
def test_france_question_end_to_end():
    out = run_agent("What is France's population divided by 1000? Cite sources.")
    assert "68" in out                  # behavioural, not exact-string, assertions
    assert "http" in out                # cites at least one source

# First run:  pytest --record-mode=once   → hits the API, saves a cassette
# CI:         pytest                      → replays it: zero tokens, deterministic
# Re-record deliberately after prompt / model / framework upgrades.
`

export const PIN_CI = `# .github/workflows/agent-upgrade-gate.yml — every dependency PR must pass evals
name: agent-upgrade-gate
on: pull_request
jobs:
  test-and-eval:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v6
      # exact versions from uv.lock, no surprises
      - run: uv sync --locked
      # tools + scripted-model + replay tests (no tokens)
      - run: uv run pytest -q tests/
      - run: uv run python evals/run.py --suite smoke --min-pass-rate 0.92
        env:
          ANTHROPIC_API_KEY: \${{ secrets.ANTHROPIC_API_KEY }}
`
