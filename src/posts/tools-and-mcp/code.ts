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

export const TOOL_SEARCH_PY = `response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    tools=[
        # The search tool itself is always loaded…
        {"type": "tool_search_tool_bm25_20251119", "name": "tool_search_tool_bm25"},
        # …a few hot tools stay loaded…
        {**get_weather_tool},
        # …and the long tail is deferred: only names are searchable until needed.
        *[{**t, "defer_loading": True} for t in ALL_200_INTERNAL_TOOLS],
    ],
    messages=[{"role": "user", "content": "Refund order ORD-48213 and notify the customer"}],
)`
