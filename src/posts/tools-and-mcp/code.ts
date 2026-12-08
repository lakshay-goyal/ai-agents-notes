/* Code samples for the Tools & MCP chapter (kept separate so index.tsx stays readable). */

export const MANUAL_LOOP = `import json
import anthropic

client = anthropic.Anthropic()

# 1️⃣ The "menu": what the model is allowed to ask for.
TOOLS = [
    {
        "name": "get_weather",
        "description": (
            "Get the current weather for a city. Use this whenever the user asks "
            "about weather, temperature, rain or what to wear outside."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "city": {"type": "string", "description": "City name, e.g. 'Delhi' or 'San Francisco, CA'"},
                "unit": {"type": "string", "enum": ["celsius", "fahrenheit"], "description": "Defaults to celsius"},
            },
            "required": ["city"],
        },
    }
]

# 2️⃣ The real implementations live in YOUR code.
def get_weather(city: str, unit: str = "celsius") -> dict:
    # ... call a real weather API here ...
    return {"city": city, "temp": 31, "unit": unit, "rain_chance": 0.7}

HANDLERS = {"get_weather": get_weather}


def run_agent(question: str, max_steps: int = 10) -> str:
    messages = [{"role": "user", "content": question}]

    for _ in range(max_steps):                       # always cap the loop!
        response = client.messages.create(
            model="claude-opus-5-5",
            max_tokens=16000,
            tools=TOOLS,
            messages=messages,
        )
        # Keep the model's whole turn (text + tool_use blocks) in the history.
        messages.append({"role": "assistant", "content": response.content})

        if response.stop_reason != "tool_use":       # "end_turn" → we're done
            return "".join(b.text for b in response.content if b.type == "text")

        # 3️⃣ Run EVERY tool the model asked for, then reply with ALL results at once.
        results = []
        for block in response.content:
            if block.type != "tool_use":
                continue
            try:
                output = HANDLERS[block.name](**block.input)
                results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,           # must match the request
                    "content": json.dumps(output),
                })
            except Exception as e:                     # errors go back to the model
                results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": f"Error running {block.name}: {e}",
                    "is_error": True,
                })
        messages.append({"role": "user", "content": results})

    return "Stopped: hit the step limit."


print(run_agent("Do I need an umbrella in Delhi today?"))`

export const TOOL_RUNNER = `import json
import anthropic
from anthropic import beta_tool

client = anthropic.Anthropic()

@beta_tool
def get_weather(city: str, unit: str = "celsius") -> str:
    """Get the current weather for a city. Use this whenever the user asks
    about weather, temperature, rain or what to wear outside.

    Args:
        city: City name, e.g. 'Delhi' or 'San Francisco, CA'.
        unit: Either 'celsius' or 'fahrenheit'.
    """
    return json.dumps({"city": city, "temp": 31, "unit": unit, "rain_chance": 0.7})

# The SDK builds the JSON Schema from the type hints + docstring
# and runs the call → execute → tool_result loop for you.
runner = client.beta.messages.tool_runner(
    model="claude-opus-5-5",
    max_tokens=16000,
    tools=[get_weather],
    messages=[{"role": "user", "content": "Do I need an umbrella in Delhi today?"}],
)
final = runner.until_done()
print(final.content[-1].text)`

export const SCHEMA_JSON = `{
  "name": "create_calendar_event",
  "description": "Create an event on the user's work calendar and invite attendees. Use after the user has confirmed time and attendees. Returns the event link. Fails if the slot is already taken — in that case call find_free_slots first.",
  "strict": true,
  "input_schema": {
    "type": "object",
    "properties": {
      "title":      { "type": "string", "description": "Short event title, e.g. 'Q3 planning'" },
      "start":      { "type": "string", "format": "date-time", "description": "ISO 8601 start, with timezone" },
      "duration_minutes": { "type": "integer", "enum": [15, 30, 45, 60, 90] },
      "attendee_emails": {
        "type": "array",
        "items": { "type": "string", "format": "email" },
        "description": "Work emails of people to invite (not names)"
      },
      "video_call": { "type": "boolean", "description": "Attach a video-call link. Default false." }
    },
    "required": ["title", "start", "duration_minutes", "attendee_emails", "video_call"],
    "additionalProperties": false
  }
}`

export const ERRORS_PY = `def get_order(order_id: str) -> dict:
    if not ORDER_ID_RE.match(order_id):
        # ❌ raise ValueError("invalid id")
        # ✅ Tell the model exactly what went wrong and how to fix it.
        raise ToolError(
            f"'{order_id}' is not an order ID. Order IDs look like 'ORD-48213' "
            "(ORD- plus 5 digits). If you only have the customer's email, "
            "call search_orders(email=...) first."
        )
    order = db.orders.get(order_id)
    if order is None:
        raise ToolError(
            f"No order {order_id}. It may be older than 2 years (archived). "
            "Ask the user to double-check the number."
        )
    return order

# In your loop:  except ToolError as e:
#     results.append({"type": "tool_result", "tool_use_id": block.id,
#                     "content": str(e), "is_error": True})`

export const PARALLEL_PY = `import asyncio, json

async def run_one(block):
    try:
        out = await ASYNC_HANDLERS[block.name](**block.input)
        return {"type": "tool_result", "tool_use_id": block.id, "content": json.dumps(out)}
    except Exception as e:
        return {"type": "tool_result", "tool_use_id": block.id, "content": str(e), "is_error": True}

tool_uses = [b for b in response.content if b.type == "tool_use"]   # e.g. 3 weather lookups
results = await asyncio.gather(*(run_one(b) for b in tool_uses))      # run them concurrently

messages.append({"role": "assistant", "content": response.content})
messages.append({"role": "user", "content": list(results)})          # ONE message with ALL results`

export const MCP_SERVER_PY = `# server.py — a tiny "team notes" MCP server
#   uv add "mcp[cli]"            (MCP Python SDK v2)
#   uv run mcp dev server.py     → opens the MCP Inspector to poke at it
from datetime import date
from mcp.server import MCPServer

mcp = MCPServer("team-notes")

NOTES: dict[str, str] = {
    "deploy-checklist": "1. Run tests 2. Bump version 3. Tag release 4. Announce in #eng",
    "oncall": "Primary on-call this week: Priya. Escalate P1s to the #incidents channel.",
}

# 🛠️ TOOL — the model decides when to call it. Type hints become the JSON Schema;
# the docstring becomes the description the model reads.
@mcp.tool()
def search_notes(query: str, limit: int = 5) -> list[dict]:
    """Search the team's internal notes by keyword. Use this for questions about
    team processes, checklists, on-call or runbooks. Returns titles + snippets."""
    q = query.lower()
    hits = [
        {"title": t, "snippet": body[:120]}
        for t, body in NOTES.items()
        if q in t.lower() or q in body.lower()
    ]
    return hits[:limit]

@mcp.tool()
def add_note(title: str, body: str) -> str:
    """Save a new note for the team. Use only when the user explicitly asks to save something."""
    slug = title.lower().replace(" ", "-")
    NOTES[slug] = f"{body}\\n\\n(added {date.today().isoformat()})"
    return f"Saved note '{slug}'."

# 📄 RESOURCE — read-only data the host app can attach as context.
@mcp.resource("notes://{title}")
def read_note(title: str) -> str:
    """The full text of one note."""
    return NOTES.get(title, "No such note.")

# 💬 PROMPT — a reusable template the user picks (e.g. as a slash command).
@mcp.prompt()
def weekly_summary(team: str) -> str:
    """Summarise this week's notes for a team."""
    return f"Use search_notes to find everything relevant to the {team} team this week, then write a 5-bullet summary."

if __name__ == "__main__":
    mcp.run()                                             # stdio (default)
    # mcp.run(transport="streamable-http", port=8000)     # → http://127.0.0.1:8000/mcp`

export const MCP_SERVER_TS = `// server.ts — the same idea with the TypeScript SDK v2
//   npm install @modelcontextprotocol/server zod
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

const notes = new Map<string, string>([
  ["deploy-checklist", "1. Run tests 2. Bump version 3. Tag release 4. Announce in #eng"],
]);

const server = new McpServer({ name: "team-notes", version: "1.0.0" });

server.registerTool(
  "search_notes",
  {
    description:
      "Search the team's internal notes by keyword. Use for questions about processes, checklists or on-call.",
    inputSchema: z.object({
      query: z.string().describe("Keyword to look for"),
      limit: z.number().int().optional().describe("Max results, default 5"),
    }),
  },
  async ({ query, limit = 5 }) => {
    const hits = [...notes.entries()]
      .filter(([t, body]) => (t + body).toLowerCase().includes(query.toLowerCase()))
      .slice(0, limit);
    return {
      content: [{ type: "text", text: JSON.stringify(hits.map(([title, body]) => ({ title, snippet: body.slice(0, 120) }))) }],
    };
  },
);

// stdout carries the protocol, so log to stderr.
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("team-notes MCP server running on stdio");`

export const MCP_HTTP_TS = `// Serving over Streamable HTTP instead: build a handler from a server factory.
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";

const handler = createMcpHandler(() => {
  const server = new McpServer({ name: "team-notes", version: "1.0.0" });
  // ...server.registerTool(...) as before...
  return server;
});

export default handler; // Cloudflare Workers / Deno / Bun
// On plain Node, wrap it with toNodeHandler() from @modelcontextprotocol/node.`

export const CONNECT_CLI = `# Claude Code: add a local (stdio) server — everything after -- is the command to launch
claude mcp add team-notes -- uv run /path/to/server.py

# Claude Code: add a remote server over Streamable HTTP (OAuth login happens in the app)
claude mcp add --transport http linear https://mcp.linear.app/mcp

claude mcp list          # see what's connected`

export const CONNECT_JSON = `{
  "mcpServers": {
    "team-notes": {
      "command": "uv",
      "args": ["run", "/path/to/server.py"],
      "env": { "NOTES_DB": "/path/to/notes.sqlite" }
    }
  }
}`

export const BRIDGE_PY = `# agent_with_mcp.py — your own agent, using tools from any MCP server.
import asyncio, json
import anthropic
from mcp import Client, StdioServerParameters
from mcp.types import TextContent

claude = anthropic.AsyncAnthropic()

async def main(question: str) -> None:
    server = StdioServerParameters(command="uv", args=["run", "server.py"])
    async with Client(server) as mcp:
        # 1. Discover the server's tools and translate them into Claude tool definitions.
        listed = await mcp.list_tools()
        tools = [
            {"name": t.name, "description": t.description or "", "input_schema": t.input_schema}
            for t in listed.tools
        ]

        messages = [{"role": "user", "content": question}]
        for _ in range(10):
            resp = await claude.messages.create(
                model="claude-opus-5-5", max_tokens=16000, tools=tools, messages=messages,
            )
            messages.append({"role": "assistant", "content": resp.content})
            if resp.stop_reason != "tool_use":
                print(resp.content[-1].text)
                return

            # 2. Forward each tool_use to the MCP server, and the result back to Claude.
            results = []
            for block in resp.content:
                if block.type == "tool_use":
                    r = await mcp.call_tool(block.name, block.input)
                    text = "\\n".join(c.text for c in r.content if isinstance(c, TextContent))
                    results.append({
                        "type": "tool_result", "tool_use_id": block.id,
                        "content": text or json.dumps(r.structured_content),
                        "is_error": bool(r.is_error),
                    })
            messages.append({"role": "user", "content": results})

asyncio.run(main("What's on our deploy checklist?"))`

export const CONNECTOR_PY = `# Remote MCP servers can be called by the Claude API itself (beta MCP connector):
response = client.beta.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    betas=["mcp-client-2025-11-20"],
    mcp_servers=[{
        "type": "url",
        "url": "https://mcp.example.com/mcp",
        "name": "team-notes",
        "authorization_token": NOTES_OAUTH_TOKEN,      # you obtain this via OAuth
    }],
    tools=[{"type": "mcp_toolset", "mcp_server_name": "team-notes"}],
    messages=[{"role": "user", "content": "What's on our deploy checklist?"}],
)`

export const AGENT_CARD = `{
  "name": "Hotel Booking Agent",
  "description": "Finds and books rooms at HotelCo properties. Handles availability, pricing and reservations.",
  "version": "2.3.0",
  "provider": { "organization": "HotelCo", "url": "https://hotelco.example" },
  "supportedInterfaces": [
    { "url": "https://agents.hotelco.example/a2a", "protocolBinding": "JSONRPC", "protocolVersion": "1.0" }
  ],
  "capabilities": { "streaming": true, "pushNotifications": true },
  "defaultInputModes": ["text/plain", "application/json"],
  "defaultOutputModes": ["text/plain", "application/json"],
  "skills": [
    {
      "id": "book-room",
      "name": "Book a room",
      "description": "Reserve a room given city, dates, guests and budget.",
      "tags": ["travel", "hotel", "booking"],
      "examples": ["Book a double room in Lisbon for 12-15 May under 180 EUR/night"]
    }
  ],
  "securitySchemes": { "oauth": { "...": "OAuth 2.0 authorization-code flow with PKCE" } }
}`


/* -------------------------------------------------------------------------- */
/*  Context-efficient tool use                                                */
/* -------------------------------------------------------------------------- */

export const TOOL_SEARCH_PY = `import anthropic

client = anthropic.Anthropic()

# Every tool you *might* need, e.g. merged from 5 MCP servers (≈90 definitions).
# Namespaced names (github_*, stripe_*, zendesk_*) make one search match a whole group.
ALL_TOOLS: list[dict] = load_tool_catalog()
HOT = {"zendesk_get_ticket", "orders_search", "orders_get"}   # used on most requests

tools = [
    # 1. The search tool itself is never deferred.
    {"type": "tool_search_tool_bm25_20251119", "name": "tool_search_tool_bm25"},
    # 2. The 3-5 hottest tools stay loaded so common requests need no search step.
    *[t for t in ALL_TOOLS if t["name"] in HOT],
    # 3. The long tail is sent in full but marked deferred: it is NOT put in the
    #    model's context until a search returns it as a tool_reference.
    *[{**t, "defer_loading": True} for t in ALL_TOOLS if t["name"] not in HOT],
]

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    # A one-line map of what exists helps the model know *what to search for*.
    system="You can search for tools for: GitHub, Stripe refunds, Zendesk tickets, Orders DB, Slack.",
    tools=tools,                     # send the SAME array (same order) on every turn → cache stays warm
    messages=[{"role": "user", "content": "Refund order ORD-48213 and tell the customer on their ticket"}],
)
# The response contains server_tool_use + tool_search_tool_result blocks (handled by the API),
# then a normal tool_use for e.g. stripe_create_refund. Append response.content unchanged.`

export const MCP_DEFER_PY = `# Remote MCP servers through the Claude API's MCP connector: defer a whole server,
# keep one tool hot, and allowlist only what this agent should ever see.
response = client.beta.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    betas=["mcp-client-2025-11-20"],
    mcp_servers=[
        {"type": "url", "name": "github", "url": "https://api.githubcopilot.com/mcp/",
         "authorization_token": GITHUB_TOKEN},
    ],
    tools=[
        {"type": "tool_search_tool_regex_20251119", "name": "tool_search_tool_regex"},
        {
            "type": "mcp_toolset",
            "mcp_server_name": "github",
            # Allowlist + lazy: nothing is enabled unless listed; listed tools are deferred…
            "default_config": {"enabled": False, "defer_loading": True},
            "configs": {
                "search_issues":   {"enabled": True, "defer_loading": False},  # …except the hot one
                "get_issue":       {"enabled": True},
                "list_pull_requests": {"enabled": True},
                # create_/delete_/merge_ tools are simply never enabled for this read-only agent
            },
        },
    ],
    messages=[{"role": "user", "content": "Summarise open P1 bugs in acme/web"}],
)`

export const CUSTOM_SEARCH_PY = `# Bring your own search (embeddings, permissions, usage stats…). Return tool_reference
# blocks from a normal tool; the API expands them into the deferred definitions.
import numpy as np

TOOL_VECS = {t["name"]: embed(t["name"] + ": " + t["description"]) for t in ALL_TOOLS}

def find_tools(query: str, user: User, k: int = 4) -> list[dict]:
    q = embed(query)
    allowed = [n for n in TOOL_VECS if user.may_use(n)]          # permission-aware search!
    ranked = sorted(allowed, key=lambda n: -float(np.dot(q, TOOL_VECS[n])))
    return [{"type": "tool_reference", "tool_name": n} for n in ranked[:k]]

tools = [
    {"name": "find_tools",
     "description": "Search the tool catalogue. Call this when no loaded tool fits the task. "
                    "Describe the capability you need, e.g. 'issue a refund'.",
     "input_schema": {"type": "object", "properties": {"query": {"type": "string"}},
                      "required": ["query"]}},
    *[{**t, "defer_loading": True} for t in ALL_TOOLS],
]

# In your loop, when the model calls find_tools:
results.append({
    "type": "tool_result",
    "tool_use_id": block.id,
    "content": find_tools(block.input["query"], current_user),   # a list of tool_reference blocks
})`

export const DYNAMIC_TOOLSETS_PY = `# Dynamic toolsets: decide the tool surface per TASK (and per sub-agent),
# instead of handing every agent every tool.
TOOLSETS = {
    "billing":  ["orders_search", "orders_get", "stripe_create_refund", "zendesk_reply"],
    "devops":   ["github_search_issues", "grafana_query", "pagerduty_get_incident"],
    "research": ["web_search", "web_fetch", "notes_search"],
}

def route(question: str) -> str:
    """A cheap, fast classifier call (or rules) picks the toolset."""
    r = client.messages.create(
        model="claude-haiku-5-5", max_tokens=10,
        system="Reply with exactly one word: billing, devops or research.",
        messages=[{"role": "user", "content": question}],
    )
    return r.content[-1].text.strip().lower()

def run_task(question: str):
    kind = route(question)
    tools = [TOOL_DEFS[name] for name in TOOLSETS.get(kind, [])]
    # A NEW conversation per task → its tool list never changes mid-conversation,
    # so the prompt cache and earlier thinking blocks stay valid.
    return agent_loop(question, tools=tools)

# Same idea for multi-agent systems: the lead agent gets a "delegate" tool;
# each sub-agent is spawned with only the 3-6 tools its job needs.`

export const PTC_PY = `# Programmatic tool calling: Claude writes ONE script that calls your tools in a loop.
# Intermediate results stay inside the code-execution container; only what the
# script prints comes back into Claude's context.
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    tools=[
        {"type": "code_execution_20260120", "name": "code_execution"},
        {
            "name": "get_expenses",
            "description": "Line items for one employee and quarter. Returns a JSON list of "
                           "{date, amount_usd, category, merchant}.",
            "input_schema": {"type": "object",
                             "properties": {"employee_id": {"type": "string"},
                                            "quarter": {"type": "string", "enum": ["Q1", "Q2", "Q3", "Q4"]}},
                             "required": ["employee_id", "quarter"]},
            # Only callable from inside code execution, not as a direct tool call:
            "allowed_callers": ["code_execution_20260120"],
        },
    ],
    messages=[{"role": "user", "content":
               "Which of the 40 people on team ENG-7 went over the $5k travel budget in Q3?"}],
)
# Instead of 40 tool_use round trips (≈40 × 2K tokens of line items in context),
# Claude writes something like:
#   over = []
#   for emp in team:                                # 40 calls, run by the script
#       items = await get_expenses(employee_id=emp, quarter="Q3")
#       travel = sum(i["amount_usd"] for i in items if i["category"] == "travel")
#       if travel > 5000: over.append((emp, travel))
#   print(over)                                     # ← the only thing Claude reads
# Your loop still executes get_expenses when the API pauses with a tool_use
# for it; reply with ONLY tool_result blocks in that user message.`

export const CODE_MODE_TREE = `servers/                       ← MCP servers presented as a code library
├── google-drive/
│   ├── getDocument.ts          ← one small file per tool (typed wrapper)
│   ├── listFiles.ts
│   └── index.ts
├── salesforce/
│   ├── updateRecord.ts
│   └── query.ts
└── slack/
    └── postMessage.ts
skills/                         ← scripts the agent saved because they worked
└── sync-meeting-notes/
    ├── SKILL.md
    └── sync.ts

// servers/google-drive/getDocument.ts
import { callMCPTool } from "../../client";
interface GetDocumentInput { documentId: string }
interface GetDocumentResponse { content: string }
/** Read a document from Google Drive. */
export async function getDocument(input: GetDocumentInput): Promise<GetDocumentResponse> {
  return callMCPTool<GetDocumentResponse>("google_drive__get_document", input);
}`

export const RESULT_SHAPING_PY = `# A token-efficient MCP tool: filtered, paginated, concise by default,
# and it TELLS the model how to get more instead of dumping everything.
from enum import Enum
from mcp.server import MCPServer

mcp = MCPServer("logs")
MAX_CHARS = 8_000                                     # ≈2K tokens — your budget per call

class Format(str, Enum):
    concise = "concise"     # one line per hit: ts, level, message (default)
    detailed = "detailed"   # + trace_id, host, full stack — only when debugging one hit

@mcp.tool()
def logs_search(query: str, service: str, since_minutes: int = 60,
                limit: int = 20, cursor: str | None = None,
                response_format: Format = Format.concise) -> dict:
    """Search application logs for one service. Returns matching lines only, newest first.
    Use response_format='detailed' only for a few specific lines you need to inspect."""
    page, next_cursor, total = LOGS.search(query, service, since_minutes, limit, cursor)
    rows = [fmt_concise(r) if response_format == Format.concise else fmt_detailed(r) for r in page]

    text, truncated = "\\n".join(rows), False
    if len(text) > MAX_CHARS:
        text, truncated = text[:MAX_CHARS], True

    return {
        "results": text,
        "shown": len(rows), "total_matches": total,
        "next_cursor": next_cursor,                  # opaque handle, not a page number to guess
        # Steer the agent instead of silently cutting:
        "hint": ("Output truncated. Narrow the query, lower since_minutes, or pass next_cursor."
                 if truncated or next_cursor else None),
    }`

export const RESULT_GUARD_PY = `# Harness-side guard: no tool result may flood the context, whatever the server does.
import hashlib, json, pathlib

RESULT_TOKEN_CAP = 6_000          # tune per tool; Claude Code's default MCP cap is 25,000
SPILL_DIR = pathlib.Path("/var/agent/tool-results")

def approx_tokens(s: str) -> int:
    return len(s) // 4            # cheap estimate; use the token-counting API offline to calibrate

def guard_result(tool_name: str, raw: str) -> str:
    if approx_tokens(raw) <= RESULT_TOKEN_CAP:
        return raw
    # Spill the full payload somewhere the agent can read selectively later…
    key = hashlib.sha256(raw.encode()).hexdigest()[:16]
    path = SPILL_DIR / f"{tool_name}-{key}.json"
    path.write_text(raw)
    # …and give the model a head, the size, and a handle — not 80K tokens.
    head = raw[: RESULT_TOKEN_CAP * 4 // 3]
    return json.dumps({
        "truncated": True,
        "approx_tokens": approx_tokens(raw),
        "preview": head,
        "full_result_handle": str(path),
        "hint": "Use read_spilled_result(handle, query=...) to grep the full result.",
    })`

export const CONTEXT_EDITING_PY = `# Server-side tool-result clearing: old, bulky tool results are replaced with a
# placeholder once the prompt gets big. Your client keeps the full history
# (append-only), so prompt caching and preserved thinking stay valid.
response = client.beta.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    betas=["context-management-2025-06-27"],
    context_management={
        "edits": [{
            "type": "clear_tool_uses_20250919",
            "trigger": {"type": "input_tokens", "value": 60_000},   # start clearing above this
            "keep": {"type": "tool_uses", "value": 4},               # keep the 4 newest results
            "clear_at_least": {"type": "input_tokens", "value": 10_000},  # worth a cache rewrite
            "exclude_tools": ["memory"],                              # never clear these
        }]
    },
    tools=tools,
    messages=messages,
)
print(response.context_management)   # what was cleared, and how many tokens it saved`

/* -------------------------------------------------------------------------- */
/*  MCP in production                                                         */
/* -------------------------------------------------------------------------- */

export const RELIABLE_CALL_PY = `# Every tool call in production gets: a deadline, bounded retries for SAFE calls only,
# an idempotency key for writes, and a result the model can act on.
import asyncio, random, uuid

RETRYABLE = (TimeoutError, ConnectionError, RateLimited, UpstreamUnavailable)

async def call_tool(spec: ToolSpec, args: dict, *, call_id: str) -> dict:
    if spec.writes:
        # Same key for every retry of THIS tool_use → the server applies it at most once.
        args = {**args, "idempotency_key": f"{call_id}-{spec.name}"}

    attempts = 3 if (spec.read_only or spec.writes) else 1   # writes retry only WITH a key
    for attempt in range(attempts):
        try:
            return await asyncio.wait_for(spec.fn(**args), timeout=spec.timeout_s)
        except RETRYABLE as e:
            if attempt == attempts - 1:
                return tool_error(f"{spec.name} is temporarily unavailable ({type(e).__name__}). "
                                  "Try a different approach or tell the user; do not loop on it.")
            await asyncio.sleep(min(8, 0.5 * 2 ** attempt) + random.random() * 0.3)  # backoff + jitter
        except ValidationError as e:
            return tool_error(f"Invalid arguments: {e}. Check the schema and retry once.")
    raise AssertionError("unreachable")

def tool_error(msg: str) -> dict:
    return {"content": msg, "is_error": True}       # → tool_result with is_error: true`

export const TOOL_PIN_PY = `# Rug-pull detection: fingerprint the tool definitions you reviewed and refuse to
# run if a server silently changes them.
import hashlib, json

def fingerprint(tools: list[dict]) -> dict[str, str]:
    return {
        t["name"]: hashlib.sha256(
            json.dumps({k: t.get(k) for k in ("name", "description", "inputSchema")},
                       sort_keys=True).encode()
        ).hexdigest()
        for t in tools
    }

APPROVED = json.load(open("mcp-lock.json"))     # committed to git after a human review

async def load_tools(server_name: str, mcp) -> list[dict]:
    listed = [t.model_dump(by_alias=True) for t in (await mcp.list_tools()).tools]
    current = fingerprint(listed)
    changed = {n for n in current if APPROVED[server_name].get(n) != current[n]}
    if changed:
        alert(f"{server_name}: tool definitions changed: {sorted(changed)}")
        listed = [t for t in listed if t["name"] not in changed]   # quarantine, don't trust
    return listed`

export const OTEL_TOOL_PY = `# One span per tool call, using the OpenTelemetry GenAI semantic conventions,
# so tool latency, errors and result size show up next to your LLM spans.
from opentelemetry import trace
tracer = trace.get_tracer("agent")

async def traced_tool_call(block, spec, server_version: str):
    with tracer.start_as_current_span(f"execute_tool {block.name}") as span:
        span.set_attribute("gen_ai.operation.name", "execute_tool")
        span.set_attribute("gen_ai.tool.name", block.name)
        span.set_attribute("gen_ai.tool.call.id", block.id)
        span.set_attribute("mcp.server.version", server_version)        # your own attribute
        result = await call_tool(spec, block.input, call_id=block.id)
        text = str(result["content"])
        span.set_attribute("tool.result.approx_tokens", len(text) // 4)  # watch for bloat
        span.set_attribute("tool.is_error", bool(result.get("is_error")))
        # Never put raw arguments/results with PII in spans by default; log hashes or redacted copies.
        return result`

export const MCP_TEST_BASH = `# 1. Poke it by hand: the MCP Inspector (web UI)
npx @modelcontextprotocol/inspector uv run server.py

# 2. Script it in CI: the Inspector's CLI mode
npx @modelcontextprotocol/inspector --cli uv run server.py --method tools/list
npx @modelcontextprotocol/inspector --cli uv run server.py \\
  --method tools/call --tool-name search_notes --tool-arg query=deploy`

export const MCP_TEST_PY = `# 3. Contract tests: the tool list is an API. Snapshot it, and fail CI on surprise changes.
import json, pytest
from mcp import Client, StdioServerParameters

SERVER = StdioServerParameters(command="uv", args=["run", "server.py"])

@pytest.mark.asyncio
async def test_tool_contract_is_stable():
    async with Client(SERVER) as mcp:
        tools = sorted((t.name, t.description, json.dumps(t.input_schema, sort_keys=True))
                       for t in (await mcp.list_tools()).tools)
    assert tools == json.load(open("tests/tools.snapshot.json"))   # update deliberately, in review

@pytest.mark.asyncio
async def test_bad_input_returns_a_helpful_tool_error():
    async with Client(SERVER) as mcp:
        r = await mcp.call_tool("search_notes", {"query": "", "limit": 500})
    assert r.is_error and "limit" in r.content[0].text      # an error the MODEL can act on

# 4. Then evals: does the agent pick the right tool with the right args on 50+ real tasks?`
