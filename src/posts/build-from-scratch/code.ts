// AUTO-GENERATED from tested source files. Code samples shown in the chapter.

export const callCode = `import anthropic

# reads ANTHROPIC_API_KEY from your environment
client = anthropic.Anthropic()

response = client.messages.create(
    model="claude-sonnet-5-5",            # which brain to use
    # hard cap on the reply length, in tokens
    max_tokens=1024,
    system="You are a concise assistant.", # standing instructions for the whole chat
    messages=[
        {"role": "user", "content": "What is an AI agent, in one sentence?"},
    ],
)

# "end_turn" = the model finished on its own
print(response.stop_reason)
for block in response.content:             # the reply is a LIST of content blocks
    if block.type == "text":
        print(block.text)
# what you pay for
print(response.usage.input_tokens, response.usage.output_tokens)
`

export const responseJson = `{
  "id": "msg_01Xf...",
  "type": "message",
  "role": "assistant",
  "model": "claude-sonnet-5-5",
  "content": [
    { "type": "thinking", "thinking": "", "signature": "EqQB..." },
    { "type": "text", "text": "An AI agent is an LLM that works in a loop, choosing and using tools until a goal is met." }
  ],
  "stop_reason": "end_turn",
  "usage": { "input_tokens": 24, "output_tokens": 61 }
}
`

export const rawToolCode = `# What the API actually wants: a name, a description and a JSON Schema.
calculate_tool = {
    "name": "calculate",
    "description": "Evaluate an arithmetic expression exactly. Use this instead of mental maths.",
    "input_schema": {
        "type": "object",
        "properties": {
            "expression": {"type": "string", "description": 'e.g. "86.40 * 0.18"'},
        },
        "required": ["expression"],
    },
}

response = client.messages.create(
    model="claude-sonnet-5-5", max_tokens=1024,
    tools=[calculate_tool],                # the menu of tools Claude may ask for
    messages=[{"role": "user", "content": "What's an 18% tip on $86.40?"}],
)
# "tool_use" - Claude wants YOU to run something
print(response.stop_reason)
`

export const toolUseJson = `{
  "stop_reason": "tool_use",
  "content": [
    { "type": "text", "text": "Let me calculate that." },
    {
      "type": "tool_use",
      "id": "toolu_01A09q90qw90lq917835lq9",
      "name": "calculate",
      "input": { "expression": "86.40 * 0.18" }
    }
  ]
}
`

export const decoratorCode = `import inspect, re
from typing import Any, Callable, get_origin, get_type_hints

TOOLS: dict[str, Callable[..., Any]] = {}          # name -> python function
PY_TO_JSON = {str: "string", int: "integer", float: "number",
              bool: "boolean", list: "array", dict: "object"}


def tool(fn: Callable[..., Any]) -> Callable[..., Any]:
    """Register \`fn\` as a tool. Types come from hints, descriptions from the docstring."""
    # {"expression": str, "return": str}
    hints = get_type_hints(fn)
    doc = inspect.getdoc(fn) or ""
    # split the Google-style docstring
    summary, _, args_part = doc.partition("Args:")
    arg_docs = dict(re.findall(r"^\\s*(\\w+):\\s*(.+)$", args_part, re.M))
    props, required = {}, []
    for name, param in inspect.signature(fn).parameters.items():
        hint = hints.get(name, str)
        props[name] = {"type": PY_TO_JSON.get(get_origin(hint) or hint, "string"),
                       "description": arg_docs.get(name, "")}
        if param.default is inspect.Parameter.empty:  # no default -> required
            required.append(name)
    fn.schema = {"name": fn.__name__, "description": summary.strip(),
                 "input_schema": {"type": "object", "properties": props, "required": required}}
    TOOLS[fn.__name__] = fn                           # add it to the registry
    # the function still works normally
    return fn


@tool
def current_time(timezone: str = "UTC") -> str:
    """Get the current date and time in an IANA timezone.

    Args:
        timezone: e.g. "Asia/Kolkata" or "Europe/London".
    """
    return datetime.now(ZoneInfo(timezone)).strftime("%A %d %B %Y, %H:%M %Z")


print(current_time.schema)   # -> the exact dict the API wants, generated for free
`

export const loopCode = `def run(question: str, max_steps: int = 8) -> str:
    messages = [{"role": "user", "content": question}]
    for step in range(max_steps):                  # budget: never loop forever
        response = client.messages.create(
            model=MODEL, max_tokens=16000, system=SYSTEM,
            tools=[f.schema for f in TOOLS.values()], messages=messages,
        )
        messages.append({"role": "assistant", "content": response.content})
        if response.stop_reason != "tool_use":     # no tool wanted -> done
            return "".join(b.text for b in response.content if b.type == "text")
        results = []
        for block in response.content:             # may hold SEVERAL calls
            if block.type == "tool_use":
                output = TOOLS[block.name](**block.input)  # run the real function
                results.append({"type": "tool_result",
                                "tool_use_id": block.id,   # pairs result & call
                                "content": str(output)})
        messages.append({"role": "user", "content": results})  # feed back
    return "Stopped: step budget exhausted."
`

export const toolErrorsCode = `def _collect(self, call, fut) -> dict:
    t0 = time.perf_counter()
    try:
        # .result(timeout=...) stops WAITING after N seconds (the thread itself can't be killed)
        out, is_error = str(fut.result(timeout=self.tool_timeout))[:10_000], False
    except FutureTimeout:
        out, is_error = f"Tool timed out after {self.tool_timeout}s", True
    # don't crash - tell the model what went wrong
    except Exception as e:
        out, is_error = f"{type(e).__name__}: {e}", True
    self.tracer.emit("tool", name=call.name, input=call.input, is_error=is_error,
                     ms=int((time.perf_counter() - t0) * 1000), output=out[:200])
    return {"type": "tool_result", "tool_use_id": call.id,
            "content": out, "is_error": is_error}
`

export const retriesCode = `import random, time
import anthropic


def _retryable(e: Exception) -> bool:
    if isinstance(e, anthropic.APIConnectionError):     # network blip or timeout
        return True
    return isinstance(e, anthropic.APIStatusError) and (
        # rate limit / overloaded
        e.status_code in (408, 409, 429) or e.status_code >= 500)


# we retry ourselves; 120 s per request
client = anthropic.Anthropic(max_retries=0, timeout=120.0)


def create_with_retries(retries: int = 4, **kwargs):
    for attempt in range(retries + 1):
        try:
            return client.messages.create(**kwargs)
        except anthropic.APIError as e:
            if attempt == retries or not _retryable(e):
                # 400s are bugs: fail loudly
                raise
            # 1, 2, 4, 8s... + jitter
            delay = min(30.0, 2 ** attempt) + random.random()
            time.sleep(delay)
`

export const notesCode = `class Notes:
    """Long-term memory: a tiny JSON file of facts that survives restarts."""

    def __init__(self, path="notes.json"):
        self.path = Path(path)
        self.items = json.loads(self.path.read_text()) if self.path.exists() else []

    def add(self, text: str) -> None:
        self.items.append({"text": text, "saved": datetime.now().isoformat(timespec="seconds")})
        self.path.write_text(json.dumps(self.items, indent=2))

    def search(self, query: str, k: int = 5) -> list[str]:
        # naive keyword overlap
        words = set(re.findall(r"\\w+", query.lower()))
        return [n["text"] for n in self.items
                if words & set(re.findall(r"\\w+", n["text"].lower()))][-k:]


NOTES = Notes()


@tool
def remember(fact: str) -> str:
    """Save a lasting fact about the user to long-term memory.

    Args:
        fact: One self-contained sentence, e.g. "User likes to tip 18%."
    """
    NOTES.add(fact)
    return "saved"


@tool
def recall(query: str) -> str:
    """Search long-term memory for facts saved in earlier sessions.

    Args:
        query: Keywords, e.g. "tip preference".
    """
    return json.dumps(NOTES.search(query))
`

export const streamCode = `def stream(self, system: str, messages: list, tools: list):
    """Yield ("text", chunk) while Claude writes, then ("message", final_message)."""
    with self.client.messages.stream(
        model=self.model, max_tokens=self.max_tokens, system=system,
        messages=messages, tools=tools,
    ) as stream:
        # text arrives a few tokens at a time
        for chunk in stream.text_stream:
            yield "text", chunk
        # the full Message, as if non-streamed
        yield "message", stream.get_final_message()
`

export const traceJsonl = `{"ts": 1765190401.12, "event": "llm", "step": 1, "stop": "tool_use", "ms": 1840, "tokens_in": 1612, "tokens_out": 118, "total_cost": 0.00440}
{"ts": 1765190401.13, "event": "tool", "name": "recall", "input": {"query": "tip preference"}, "is_error": false, "ms": 1, "output": "[\\"User likes to tip 18%.\\"]"}
{"ts": 1765190402.71, "event": "llm", "step": 2, "stop": "tool_use", "ms": 1575, "tokens_in": 1771, "tokens_out": 74, "total_cost": 0.00869}
{"ts": 1765190402.72, "event": "tool", "name": "calculate", "input": {"expression": "86.40 * 0.18"}, "is_error": false, "ms": 0, "output": "15.552"}
{"ts": 1765190404.02, "event": "llm", "step": 3, "stop": "end_turn", "ms": 1290, "tokens_in": 1868, "tokens_out": 41, "total_cost": 0.01283}
`

export const testsCode = `"""test_agent.py - unit tests with a fake LLM: fast, free and deterministic."""
from types import SimpleNamespace as NS

import pytest

from agent import Agent, Tracer, calculate


# --- tiny helpers that build fake API objects (same attribute names as the SDK's) ---
def text(t):
    return NS(type="text", text=t)


def call(name, id="toolu_1", **args):
    return NS(type="tool_use", id=id, name=name, input=args)


def reply(*blocks, stop="end_turn"):
    usage = NS(input_tokens=100, output_tokens=20, cache_read_input_tokens=0, cache_creation_input_tokens=0)
    return NS(content=list(blocks), stop_reason=stop, usage=usage)


class FakeLLM:
    """Replays a script of replies and records every conversation it was sent."""

    def __init__(self, *script):
        self.script, self.sent = list(script), []

    def stream(self, system, messages, tools):
        self.sent.append(list(messages))
        msg = self.script.pop(0)
        for b in msg.content:
            if b.type == "text":
                yield "text", b.text
        yield "message", msg


@pytest.fixture
def make_agent(tmp_path):
    return lambda llm, **kw: Agent(llm=llm, tracer=Tracer(tmp_path / "trace.jsonl"), **kw)


def test_plain_answer(make_agent):
    agent = make_agent(FakeLLM(reply(text("Hello!"))))
    assert agent.run("hi") == "Hello!"


def test_tool_result_goes_back_to_the_model(make_agent):
    llm = FakeLLM(
        reply(call("calculate", expression="86.40 * 0.18"), stop="tool_use"),
        reply(text("Tip: $15.55")),
    )
    agent = make_agent(llm)
    assert agent.run("18% tip on 86.40?") == "Tip: $15.55"
    tool_msg = llm.sent[1][-1]  # last message of the 2nd request
    assert tool_msg["role"] == "user"
    assert tool_msg["content"][0]["content"] == "15.552"
    assert tool_msg["content"][0]["tool_use_id"] == "toolu_1"


def test_tool_errors_are_returned_not_raised(make_agent):
    llm = FakeLLM(
        reply(call("calculate", expression="__import__('os')"), stop="tool_use"),
        reply(text("Sorry, I can only do arithmetic.")),
    )
    agent = make_agent(llm)
    agent.run("hack")
    result = llm.sent[1][-1]["content"][0]
    assert result["is_error"] is True
    assert "Unsupported syntax" in result["content"]


def test_unknown_tool_is_an_error_not_a_crash(make_agent):
    llm = FakeLLM(reply(call("teleport"), stop="tool_use"), reply(text("ok")))
    make_agent(llm).run("go")
    assert "Unknown tool" in llm.sent[1][-1]["content"][0]["content"]


def test_step_budget_stops_runaway_loops(make_agent):
    loop = [reply(call("calculate", expression="1+1"), stop="tool_use") for _ in range(10)]
    agent = make_agent(FakeLLM(*loop), max_steps=3)
    assert "step budget" in agent.run("loop forever")
    assert agent.usage.input == 300  # 3 calls x 100 fake tokens


def test_calculator_directly():
    assert calculate("(2 + 3) * 4") == "20"
`

export const serverCode = `"""server.py - expose the agent over HTTP with Server-Sent Events (SSE) streaming."""
import json
from typing import Iterator

from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from agent import Agent

app = FastAPI(title="from-scratch agent")
# session_id -> Agent (its .messages = that chat's memory)
SESSIONS: dict[str, Agent] = {}


class ChatRequest(BaseModel):
    session_id: str
    message: str


def sse(events: Iterator[dict]) -> Iterator[str]:
    """Format each event the way browsers' EventSource expects."""
    for ev in events:
        yield f"event: {ev['type']}\\ndata: {json.dumps(ev, default=str)}\\n\\n"


@app.post("/chat")
def chat(req: ChatRequest) -> StreamingResponse:
    if req.session_id not in SESSIONS:
        SESSIONS[req.session_id] = Agent()
    agent = SESSIONS[req.session_id]
    # A plain (sync) generator: Starlette iterates it in a worker thread, so the
    # blocking agent loop never freezes the server's event loop.
    return StreamingResponse(
        sse(agent.stream(req.message)),
        media_type="text/event-stream",
        # no proxy buffering
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.get("/health")
def health() -> dict:
    return {"ok": True, "sessions": len(SESSIONS)}
`

export const curlCode = `pip install fastapi uvicorn anthropic
uvicorn server:app --reload --port 8000

# -N = don't buffer, so you see events the moment they arrive
curl -N -X POST localhost:8000/chat \\
  -H 'content-type: application/json' \\
  -d '{"session_id": "demo", "message": "What is an 18% tip on $86.40?"}'

# event: tool_call
# data: {"type": "tool_call", "name": "calculate", "input": {"expression": "86.40 * 0.18"}}
#
# event: tool_result
# data: {"type": "tool_result", "content": "15.552", "is_error": false}
#
# event: text
# data: {"type": "text", "text": "An 18% tip on $86.40 is "}
# ...
# event: done
# data: {"type": "done", "answer": "An 18% tip on $86.40 is $15.55.", "steps": 2, "cost_usd": 0.0071}
`

export const fullAgentCode = `"""agent.py - a tool-using agent with no framework. Just Python + the Anthropic SDK.

Run:  pip install anthropic   &&   export ANTHROPIC_API_KEY=...   &&   python agent.py
"""
from __future__ import annotations

import ast
import inspect
import json
import logging
import operator
import random
import re
import time
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeout
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any, Callable, Iterator, get_origin, get_type_hints
from zoneinfo import ZoneInfo

import anthropic

MODEL = "claude-sonnet-5-5"
# US$ per million tokens for claude-sonnet-5-5 (check the pricing page before trusting this).
PRICE_PER_MTOK = {"input": 2.00, "output": 10.00, "cache_read": 0.10, "cache_write": 2.50}
log = logging.getLogger("agent")

# ── 1. Tools: plain functions + a decorator that writes the JSON Schema for us ──
TOOLS: dict[str, Callable[..., Any]] = {}
PY_TO_JSON = {str: "string", int: "integer", float: "number", bool: "boolean", list: "array", dict: "object"}

def tool(fn: Callable[..., Any]) -> Callable[..., Any]:
    """Register \`fn\` as a tool. Types come from hints, descriptions from the docstring."""
    hints = get_type_hints(fn)
    doc = inspect.getdoc(fn) or ""
    summary, _, args_part = doc.partition("Args:")
    arg_docs = dict(re.findall(r"^\\s*(\\w+):\\s*(.+)$", args_part, re.M))
    props, required = {}, []
    for name, param in inspect.signature(fn).parameters.items():
        hint = hints.get(name, str)
        props[name] = {"type": PY_TO_JSON.get(get_origin(hint) or hint, "string"),
                       "description": arg_docs.get(name, "")}
        if param.default is inspect.Parameter.empty:
            required.append(name)
    fn.schema = {"name": fn.__name__, "description": summary.strip(),
                 "input_schema": {"type": "object", "properties": props, "required": required}}
    TOOLS[fn.__name__] = fn
    return fn

_OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv,
        ast.Pow: operator.pow, ast.Mod: operator.mod, ast.USub: operator.neg}

def _eval(node: ast.AST) -> float:
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.BinOp) and type(node.op) in _OPS:
        return _OPS[type(node.op)](_eval(node.left), _eval(node.right))
    if isinstance(node, ast.UnaryOp) and type(node.op) in _OPS:
        return _OPS[type(node.op)](_eval(node.operand))
    raise ValueError(f"Unsupported syntax: {type(node).__name__}. Use numbers and + - * / ** % only.")

@tool
def calculate(expression: str) -> str:
    """Evaluate an arithmetic expression exactly. Use this instead of mental maths.

    Args:
        expression: e.g. "86.40 * 0.18". Supports + - * / ** % and parentheses.
    """
    return str(round(_eval(ast.parse(expression, mode="eval").body), 6))

@tool
def current_time(timezone: str = "UTC") -> str:
    """Get the current date and time in an IANA timezone.

    Args:
        timezone: e.g. "Asia/Kolkata" or "Europe/London".
    """
    return datetime.now(ZoneInfo(timezone)).strftime("%A %d %B %Y, %H:%M %Z")

# ── 2. Long-term memory: a tiny JSON file of facts that survives restarts ──
class Notes:
    def __init__(self, path: str | Path = "notes.json"):
        self.path = Path(path)
        self.items: list[dict] = json.loads(self.path.read_text()) if self.path.exists() else []

    def add(self, text: str) -> None:
        self.items.append({"text": text, "saved": datetime.now().isoformat(timespec="seconds")})
        self.path.write_text(json.dumps(self.items, indent=2))

    def search(self, query: str, k: int = 5) -> list[str]:
        words = set(re.findall(r"\\w+", query.lower()))
        return [n["text"] for n in self.items if words & set(re.findall(r"\\w+", n["text"].lower()))][-k:]

NOTES = Notes()

@tool
def remember(fact: str) -> str:
    """Save a lasting fact about the user to long-term memory.

    Args:
        fact: One self-contained sentence, e.g. "User likes to tip 18%."
    """
    NOTES.add(fact)
    return "saved"

@tool
def recall(query: str) -> str:
    """Search long-term memory for facts saved in earlier sessions.

    Args:
        query: Keywords, e.g. "tip preference".
    """
    return json.dumps(NOTES.search(query))

# ── 3. Observability: token & cost accounting + a JSONL trace of every step ──
@dataclass
class Usage:
    input: int = 0
    output: int = 0
    cache_read: int = 0
    cache_write: int = 0

    def add(self, u: Any) -> None:
        self.input += u.input_tokens
        self.output += u.output_tokens
        self.cache_read += getattr(u, "cache_read_input_tokens", 0) or 0
        self.cache_write += getattr(u, "cache_creation_input_tokens", 0) or 0

    @property
    def cost(self) -> float:
        return sum(getattr(self, k) * price for k, price in PRICE_PER_MTOK.items()) / 1_000_000

class Tracer:
    def __init__(self, path: str | Path = "trace.jsonl"):
        self.path = Path(path)

    def emit(self, event: str, **data: Any) -> None:
        line = json.dumps({"ts": round(time.time(), 3), "event": event, **data}, default=str)
        with self.path.open("a") as f:
            f.write(line + "\\n")
        log.info(line[:240])

# ── 4. The model: streaming + retries with exponential backoff ──
def _retryable(e: Exception) -> bool:
    if isinstance(e, anthropic.APIConnectionError):  # network blip or timeout
        return True
    return isinstance(e, anthropic.APIStatusError) and (e.status_code in (408, 409, 429) or e.status_code >= 500)

class ClaudeLLM:
    def __init__(self, model: str = MODEL, max_tokens: int = 16000, retries: int = 4):
        # We retry ourselves (to show how), so the SDK's own retries are off. timeout is in seconds.
        self.client = anthropic.Anthropic(max_retries=0, timeout=120.0)
        self.model, self.max_tokens, self.retries = model, max_tokens, retries

    def stream(self, system: str, messages: list, tools: list) -> Iterator[tuple[str, Any]]:
        """Yield ("text", chunk) while Claude writes, then ("message", final_message)."""
        for attempt in range(self.retries + 1):
            started = False
            try:
                with self.client.messages.stream(
                    model=self.model, max_tokens=self.max_tokens, system=system,
                    messages=messages, tools=tools,
                    # cache the ever-growing prefix
                    cache_control={"type": "ephemeral"},
                ) as stream:
                    for chunk in stream.text_stream:
                        started = True
                        yield "text", chunk
                    yield "message", stream.get_final_message()
                    return
            except anthropic.APIError as e:
                if started or attempt == self.retries or not _retryable(e):
                    raise
                # 1s, 2s, 4s, 8s... + jitter
                delay = min(30.0, 2 ** attempt) + random.random()
                log.warning("%s - retry %d in %.1fs", type(e).__name__, attempt + 1, delay)
                time.sleep(delay)

# ── 5. The agent loop ──
SYSTEM = """You are a concise personal assistant.
- Use \`calculate\` for any arithmetic and \`current_time\` for dates. Never guess numbers.
- When the user states a lasting preference, call \`remember\`.
- If an answer might depend on a saved preference, call \`recall\` first.
- If a tool returns an error, read it, fix your input and try again."""

class Agent:
    def __init__(self, llm: Any = None, tools: list | None = None, system: str = SYSTEM,
                 max_steps: int = 8, tool_timeout: float = 20.0, tracer: Tracer | None = None):
        self.llm = llm or ClaudeLLM()
        self.tools = {f.__name__: f for f in (tools or TOOLS.values())}
        self.system, self.max_steps, self.tool_timeout = system, max_steps, tool_timeout
        self.tracer = tracer or Tracer()
        # short-term memory = the conversation so far
        self.messages: list[dict] = []
        self.usage = Usage()
        self.pool = ThreadPoolExecutor(max_workers=8)

    def stream(self, user_text: str) -> Iterator[dict]:
        """Run one user turn, yielding events: text, tool_call, tool_result, done."""
        self.messages.append({"role": "user", "content": user_text})
        schemas = [f.schema for f in self.tools.values()]
        for step in range(1, self.max_steps + 1):
            t0, msg = time.perf_counter(), None
            for kind, value in self.llm.stream(self.system, self.messages, schemas):
                if kind == "text":
                    yield {"type": "text", "text": value}
                else:
                    msg = value
            self.usage.add(msg.usage)
            self.tracer.emit("llm", step=step, stop=msg.stop_reason, ms=int((time.perf_counter() - t0) * 1000),
                             tokens_in=msg.usage.input_tokens, tokens_out=msg.usage.output_tokens,
                             total_cost=round(self.usage.cost, 6))
            # Keep EVERY block (text, thinking, tool_use) - the API needs them next turn.
            self.messages.append({"role": "assistant", "content": msg.content})

            if msg.stop_reason == "tool_use":
                calls = [b for b in msg.content if b.type == "tool_use"]
                # run in parallel
                futures = [(c, self.pool.submit(self._call_tool, c)) for c in calls]
                for c in calls:
                    yield {"type": "tool_call", "name": c.name, "input": c.input}
                results = [self._collect(c, fut) for c, fut in futures]
                for r in results:
                    yield {"type": "tool_result", "content": r["content"], "is_error": r["is_error"]}
                # ALL results, ONE message
                self.messages.append({"role": "user", "content": results})
                continue

            answer = "".join(b.text for b in msg.content if b.type == "text")
            if msg.stop_reason in ("max_tokens", "model_context_window_exceeded"):
                answer += f"\\n[cut off: {msg.stop_reason}]"
            elif msg.stop_reason == "refusal":
                answer = answer or "Sorry - I can't help with that one."
            yield {"type": "done", "answer": answer, "steps": step, "cost_usd": round(self.usage.cost, 6)}
            return
        yield {"type": "done", "answer": "I hit my step budget before finishing.", "steps": self.max_steps,
               "cost_usd": round(self.usage.cost, 6)}

    def run(self, user_text: str) -> str:
        """Blocking helper for the terminal: print text as it streams, return the answer."""
        answer = ""
        for ev in self.stream(user_text):
            if ev["type"] == "text":
                print(ev["text"], end="", flush=True)
            elif ev["type"] == "tool_call":
                print(f"\\n  🛠  {ev['name']}({json.dumps(ev['input'])})")
            elif ev["type"] == "done":
                answer = ev["answer"]
        print()
        return answer

    def _call_tool(self, call: Any) -> Any:
        fn = self.tools.get(call.name)
        if fn is None:
            raise KeyError(f"Unknown tool {call.name!r}. Available: {sorted(self.tools)}")
        return fn(**call.input)

    def _collect(self, call: Any, fut: Any) -> dict:
        t0 = time.perf_counter()
        try:
            out, is_error = str(fut.result(timeout=self.tool_timeout))[:10_000], False
        except FutureTimeout:
            out, is_error = f"Tool timed out after {self.tool_timeout}s", True
        except Exception as e:  # hand the error to the model so it can recover
            out, is_error = f"{type(e).__name__}: {e}", True
        self.tracer.emit("tool", name=call.name, input=call.input, is_error=is_error,
                         ms=int((time.perf_counter() - t0) * 1000), output=out[:200])
        return {"type": "tool_result", "tool_use_id": call.id, "content": out, "is_error": is_error}

if __name__ == "__main__":
    logging.basicConfig(level=logging.WARNING)
    agent = Agent()
    while (q := input("\\nyou › ").strip()) not in {"", "exit", "quit"}:
        agent.run(q)
        u = agent.usage
        print(f"   [{u.input + u.output:,} tokens so far · \${u.cost:.4f}]")
`

export const openaiCode = `# agent_openai.py - the same loop for any OpenAI-compatible Chat Completions server
# (OpenAI, Ollama, vLLM, LM Studio, OpenRouter, Groq, Together, ...). pip install openai
import json, os
from openai import OpenAI

from agent import SYSTEM, TOOLS   # reuse our @tool functions and their schemas

client = OpenAI(
    # e.g. http://localhost:11434/v1 for Ollama
    base_url=os.getenv("OPENAI_BASE_URL"),
    api_key=os.getenv("OPENAI_API_KEY", "not-needed-locally"),
)
# a current GPT model id, or e.g. "qwen3" on Ollama
MODEL = os.environ["OPENAI_MODEL"]

# Same schema, different envelope: {"type": "function", "function": {..., "parameters": ...}}
oai_tools = [{"type": "function",
              "function": {"name": f.schema["name"],
                           "description": f.schema["description"],
                           "parameters": f.schema["input_schema"]}}
             for f in TOOLS.values()]


def run(question: str, max_steps: int = 8) -> str:
    # The system prompt is just the first message here (Anthropic: a separate \`system=\` field).
    messages = [{"role": "system", "content": SYSTEM},
                {"role": "user", "content": question}]
    for _ in range(max_steps):
        resp = client.chat.completions.create(model=MODEL, messages=messages, tools=oai_tools)
        msg = resp.choices[0].message
        # assistant turn incl. tool_calls
        messages.append(msg.model_dump(exclude_none=True))
        # (finish_reason == "stop")
        if not msg.tool_calls:
            return msg.content or ""
        for tc in msg.tool_calls:
            try:
                # arguments arrive as a JSON *string*
                args = json.loads(tc.function.arguments)
                out = str(TOOLS[tc.function.name](**args))
            except Exception as e:
                # no is_error flag: say it in the text
                out = f"ERROR {type(e).__name__}: {e}"
            # one "tool" message per call, linked by tool_call_id
            messages.append({"role": "tool", "tool_call_id": tc.id, "content": out})
    return "Stopped: step budget exhausted."
`

export const tsCode = `// agent.ts - the same loop in TypeScript (npm i @anthropic-ai/sdk)
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

const tools: Anthropic.Tool[] = [
  {
    name: "current_time",
    description: "Get the current date and time in an IANA timezone.",
    input_schema: {
      type: "object",
      properties: { timezone: { type: "string", description: 'e.g. "Asia/Kolkata"' } },
      required: [],
    },
  },
];

// name -> implementation. Inputs arrive as parsed JSON.
const impl: Record<string, (input: any) => Promise<string> | string> = {
  current_time: ({ timezone = "UTC" }) =>
    new Date().toLocaleString("en-GB", { timeZone: timezone, dateStyle: "full", timeStyle: "short" }),
};

export async function runAgent(question: string, maxSteps = 8): Promise<string> {
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: question }];

  for (let step = 0; step < maxSteps; step++) {
    const msg = await client.messages.create({
      model: "claude-sonnet-5-5",
      max_tokens: 16000,
      tools,
      messages,
    });
    messages.push({ role: "assistant", content: msg.content }); // keep every block

    if (msg.stop_reason !== "tool_use") {
      return msg.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("");
    }

    // Run every requested tool (in parallel), turning exceptions into is_error results.
    const calls = msg.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    const results: Anthropic.ToolResultBlockParam[] = await Promise.all(
      calls.map(async (call) => {
        try {
          const fn = impl[call.name];
          if (!fn) throw new Error("Unknown tool " + call.name);
          return { type: "tool_result" as const, tool_use_id: call.id, content: String(await fn(call.input)) };
        } catch (err) {
          return { type: "tool_result" as const, tool_use_id: call.id, content: String(err), is_error: true };
        }
      }),
    );
    messages.push({ role: "user", content: results }); // all results, one message
  }
  return "Stopped: step budget exhausted.";
}

console.log(await runAgent("What time is it in Tokyo right now?"));
`

/* ───────────────────────── Step 10 — hardening for production (additions to agent.py / server.py) ───────────────────────── */

export const hardenRetryDiff = `# agent.py - smarter retries (replaces _retryable and the delay line in ClaudeLLM.stream)
 def _retryable(e: Exception) -> bool:
     if isinstance(e, anthropic.APIConnectionError):     # network blip or timeout
         return True
-    return isinstance(e, anthropic.APIStatusError) and (e.status_code in (408, 409, 429) or e.status_code >= 500)
+    if not isinstance(e, anthropic.APIStatusError):
+        return False
+    if e.response.headers.get("x-should-retry") == "false":   # the API says: don't bother
+        return False
+    return e.status_code in (408, 409, 429) or e.status_code >= 500   # 529 = overloaded
+
+def _delay(e: Exception, attempt: int) -> float:
+    """Honour retry-after when the server sends it; otherwise backoff with FULL jitter."""
+    try:
+        return min(float(e.response.headers["retry-after"]), 60.0)
+    except (AttributeError, KeyError, ValueError):
+        return random.uniform(0, min(30.0, 2 ** attempt))
 ...
             except anthropic.APIError as e:
                 if started or attempt == self.retries or not _retryable(e):
                     raise
-                delay = min(30.0, 2 ** attempt) + random.random()
+                delay = _delay(e, attempt)
+                if time.monotonic() + delay > deadline:           # retry budget: never sleep past the turn deadline
+                    raise
+                if getattr(e, "status_code", None) == 529 and attempt >= 1 and self.fallback_model:
+                    model = self.fallback_model                    # overloaded twice -> fail over (log it!)
                 log.warning("%s - retry %d in %.1fs", type(e).__name__, attempt + 1, delay)
                 time.sleep(delay)
`

export const cancelDiff = `# agent.py - deadlines and cancellation inside the loop
-    def stream(self, user_text: str) -> Iterator[dict]:
+    def stream(self, user_text: str, cancel: threading.Event | None = None,
+               deadline_s: float = 300.0) -> Iterator[dict]:
         """Run one user turn, yielding events: text, tool_call, tool_result, done."""
+        deadline = time.monotonic() + deadline_s
         self.messages.append({"role": "user", "content": user_text})
         schemas = [f.schema for f in self.tools.values()]
         for step in range(1, self.max_steps + 1):
+            if cancel is not None and cancel.is_set():         # user hit "stop" or disconnected
+                yield self._done("Stopped.", step, status="cancelled"); return
+            if time.monotonic() > deadline:                     # whole-turn wall clock
+                yield self._done("I ran out of time on this one.", step, status="timeout"); return
             t0, msg = time.perf_counter(), None
-            for kind, value in self.llm.stream(self.system, self.messages, schemas):
+            gen = self.llm.stream(self.system, self.messages, schemas)
+            for kind, value in gen:
+                if cancel is not None and cancel.is_set():
+                    gen.close()        # exits the SDK's \`with\` block -> closes the HTTP stream
+                    yield self._done("Stopped.", step, status="cancelled"); return
                 if kind == "text":
                     yield {"type": "text", "text": value}
`

export const idempotencyCode = `# Tools with side effects get an idempotency key derived from the tool_use id.
# If the loop is retried or resumed after a crash, the same call is NOT executed twice.
def side_effect(fn):
    fn.side_effects = True
    return fn
# NB: have @tool skip the idempotency_key parameter, so the model never sees or sets it.
@tool
@side_effect
def refund_payment(order_id: str, amount_cents: int, idempotency_key: str = "") -> str:
    """Refund part or all of an order. Irreversible: only after the user confirmed the amount.

    Args:
        order_id: e.g. "ord_8812".
        amount_cents: Positive integer, at most the order total.
    """
    return payments.refund(order_id, amount_cents, idempotency_key=idempotency_key)  # Stripe & co. accept one

class Agent:
    ...
    def _call_tool(self, call: Any) -> Any:
        fn = self.tools.get(call.name)
        if fn is None:
            raise KeyError(f"Unknown tool {call.name!r}. Available: {sorted(self.tools)}")
        if not getattr(fn, "side_effects", False):
            return fn(**call.input)                       # read-only: just run it
        key = f"{self.session_id}:{call.id}"              # tool_use ids are unique per call
        if (done := self.ledger.get(key)) is not None:    # Redis / a DB table in production
            return done                                   # already executed -> replay the result
        out = fn(**call.input, idempotency_key=key)
        self.ledger.set(key, out)
        return out
`

export const clipCode = `def clip(text: str, limit: int = 8_000) -> str:
    """Truncate a tool result WITHOUT hiding that we did - and say how to get more."""
    if len(text) <= limit:
        return text
    head, tail = text[: limit * 3 // 4], text[-(limit // 4):]   # keep start AND end (errors live at the end)
    cut = len(text) - len(head) - len(tail)
    return (f"{head}\\n\\n[... {cut:,} characters omitted. Call again with offset={len(head)}"
            f" to read more, or narrow your query ...]\\n\\n{tail}")

# Better still: design tools that return small results in the first place.
@tool
def search_orders(customer_id: str, status: str = "any", limit: int = 10, offset: int = 0) -> str:
    """Find a customer's orders, newest first. Returns at most \`limit\` compact rows.

    Args:
        customer_id: e.g. "cus_123".
        status: "open", "shipped", "refunded" or "any".
        limit: 1-50. Start small; page with offset if you need more.
        offset: For paging through long result lists.
    """
    rows = db.orders(customer_id, status)[offset : offset + limit]
    return json.dumps([{"id": r.id, "total": r.total, "status": r.status} for r in rows])  # ids, not blobs
`

export const contextMgmtCode = `# Long sessions: let the API manage the context window instead of deleting messages yourself.
with self.client.beta.messages.stream(
    model=self.model, max_tokens=self.max_tokens,
    system=SYSTEM_BLOCKS, tools=tools, messages=messages,
    betas=["compact-2026-01-12"],
    # Near the limit (default trigger ~150K input tokens) older turns are summarised
    # server-side into a compaction block. We already append msg.content whole, so it is kept.
    context_management={"edits": [{"type": "compact_20260112"}]},
) as stream:
    ...

# Alternative: no summary, just clear stale tool results (old web pages, file dumps):
#   betas=["context-management-2025-06-27"],
#   context_management={"edits": [{"type": "clear_tool_uses_20250919"}]},
#
# Rule for both: keep YOUR transcript append-only. On current models thinking blocks are
# bound to the exact conversation; editing or deleting earlier turns can get the request rejected.
`

export const cachingCode = `# Render order is tools -> system -> messages. Freeze the front, let only the tail change.
TOOL_SCHEMAS = sorted((f.schema for f in TOOLS.values()), key=lambda s: s["name"])  # stable order

SYSTEM_BLOCKS = [{
    "type": "text",
    "text": SYSTEM,                       # static: NO timestamps, user names or request ids in here
    "cache_control": {"type": "ephemeral"},   # breakpoint 1 -> caches tools + system
}]

with self.client.messages.stream(
    model=self.model, max_tokens=self.max_tokens,
    system=SYSTEM_BLOCKS, tools=TOOL_SCHEMAS, messages=messages,
    cache_control={"type": "ephemeral"},      # automatic breakpoint -> caches the conversation tail
) as stream:
    ...

# Per-request facts go in the NEW user turn, after everything cached:
#   {"role": "user", "content": f"<context>today={date.today()} plan={user.plan}</context>\\n{question}"}
# Check it works: from the 2nd model call on, usage.cache_read_input_tokens should be > 0.
`

export const lazyToolsCode = `# 58 tools from 5 MCP servers cost ~55K tokens per request if loaded up front
# (Anthropic's example). Defer them: Claude sees the search tool + a few hot tools,
# and loads the 3-5 definitions it actually needs, when it needs them.
tools = [
    {"type": "tool_search_tool_bm25_20251119", "name": "tool_search_tool_bm25"},  # never deferred
    calculate.schema,                     # hot tools stay loaded
    current_time.schema,
    *[{**schema, "defer_loading": True}   # the long tail: discoverable, not loaded
      for schema in CRM_TOOLS + BILLING_TOOLS + GITHUB_TOOLS + JIRA_TOOLS],
]
response = client.messages.create(model=MODEL, max_tokens=16000, tools=tools, messages=messages)
# The search runs server-side (a tool_search_tool_result block shows what was found).
# Discovered definitions are APPENDED, so the cached prefix survives. Your tool_use /
# tool_result loop is unchanged - you still execute the deferred tools yourself.
`

export const persistCode = `import json, sqlite3, time

class SessionStore:
    """Durable conversation state: survives restarts, deploys and crashes."""
    def __init__(self, path: str = "sessions.db"):
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.execute("CREATE TABLE IF NOT EXISTS sessions "
                        "(id TEXT PRIMARY KEY, messages TEXT NOT NULL, updated REAL NOT NULL)")

    def load(self, sid: str) -> list[dict]:
        row = self.db.execute("SELECT messages FROM sessions WHERE id = ?", (sid,)).fetchone()
        return json.loads(row[0]) if row else []

    def save(self, sid: str, messages: list[dict]) -> None:
        # SDK blocks are Pydantic models -> plain dicts (thinking signatures included)
        plain = [{"role": m["role"], "content": m["content"] if isinstance(m["content"], str) else
                  [b if isinstance(b, dict) else b.model_dump(exclude_none=True) for b in m["content"]]}
                 for m in messages]
        with self.db:                                   # one atomic write per checkpoint
            self.db.execute("INSERT OR REPLACE INTO sessions VALUES (?, ?, ?)",
                            (sid, json.dumps(plain), time.time()))


def repair(messages: list[dict]) -> list[dict]:
    """After a crash the last assistant turn may hold tool_use blocks with no results.
    Answer them (append-only!) so the next request is valid."""
    last = messages[-1] if messages else None
    if last and last["role"] == "assistant" and not isinstance(last["content"], str):
        pending = [b for b in last["content"] if b.get("type") == "tool_use"]
        if pending:
            messages.append({"role": "user", "content": [
                {"type": "tool_result", "tool_use_id": b["id"], "is_error": True,
                 "content": "Interrupted by a restart before this ran. Re-run it if still needed."}
                for b in pending]})
    return messages
# In Agent.stream, call self.on_checkpoint(self.messages) after every append -> STORE.save(...)
`

export const loggingCode = `import contextvars, json, logging, re

trace_id = contextvars.ContextVar("trace_id", default="-")    # set once per HTTP request

class JsonFormatter(logging.Formatter):
    SECRETS = re.compile(r"sk-ant-[\\w-]+|\\b(?:\\d[ -]?){13,19}\\b")   # API keys, card-like numbers
    def format(self, record: logging.LogRecord) -> str:
        doc = {"ts": record.created, "level": record.levelname, "event": record.getMessage(),
               "trace_id": trace_id.get(), **getattr(record, "fields", {})}
        return self.SECRETS.sub("[REDACTED]", json.dumps(doc, default=str))

handler = logging.StreamHandler()
handler.setFormatter(JsonFormatter())
logging.getLogger("agent").addHandler(handler)

# inside the loop, once per model call:
log.info("llm_call", extra={"fields": {
    "session": self.session_id, "step": step, "model": self.model, "stop": msg.stop_reason,
    "ms": ms, "in": msg.usage.input_tokens, "out": msg.usage.output_tokens,
    "cache_read": msg.usage.cache_read_input_tokens or 0, "cost_usd": round(cost, 6),
    "request_id": getattr(msg, "_request_id", None),   # quote this when you contact Anthropic support
}})
# Log tool NAMES, durations and error flags freely; log tool inputs/outputs only
# after redaction, or behind a debug flag - they are where PII lives.
`

export const serverHardenCode = `"""server.py (hardened) - auth, rate limits, input limits, session locks, durable state, cancellation."""
import hashlib, json, threading, time
from collections import defaultdict

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from starlette.concurrency import iterate_in_threadpool

from agent import Agent
from store import STORE, repair
from settings import settings

app = FastAPI(title="from-scratch agent")


def current_user(authorization: str = Header(...)) -> str:
    token = authorization.removeprefix("Bearer ").strip()
    user = settings.api_key_hashes.get(hashlib.sha256(token.encode()).hexdigest())  # store hashes, not keys
    if user is None:
        raise HTTPException(401, "invalid or missing token")
    return user


class TokenBucket:
    """Per-user rate limit. One process only - use Redis when you run several replicas."""
    def __init__(self, per_minute: int, burst: int):
        self.rate, self.burst, self.state = per_minute / 60, burst, {}

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        tokens, last = self.state.get(key, (self.burst, now))
        tokens = min(self.burst, tokens + (now - last) * self.rate)
        self.state[key] = (tokens - 1 if tokens >= 1 else tokens, now)
        return tokens >= 1


LIMITER = TokenBucket(per_minute=20, burst=5)
LOCKS: dict[str, threading.Lock] = defaultdict(threading.Lock)


class ChatRequest(BaseModel):
    session_id: str = Field(pattern=r"^[\\w-]{8,64}$")
    message: str = Field(min_length=1, max_length=8_000)    # input size caps cost, too


@app.post("/chat")
async def chat(req: ChatRequest, request: Request, user: str = Depends(current_user)):
    if not LIMITER.allow(user):
        raise HTTPException(429, "Too many requests", headers={"Retry-After": "10"})
    if STORE.spend_today(user) >= settings.daily_budget_usd:   # a tiny spend table next to sessions
        raise HTTPException(402, "Daily budget reached")
    sid = f"{user}:{req.session_id}"                 # namespaced: users can't read each other's sessions
    lock = LOCKS[sid]
    if not lock.acquire(blocking=False):             # one turn at a time per session
        raise HTTPException(409, "A reply is already in progress for this session")

    agent = Agent(session_id=sid, messages=repair(STORE.load(sid)))
    cancel = threading.Event()

    async def events():
        try:
            async for ev in iterate_in_threadpool(agent.stream(req.message, cancel=cancel)):
                if await request.is_disconnected():
                    break                            # nobody is listening: stop spending tokens
                yield f"event: {ev['type']}\\ndata: {json.dumps(ev, default=str)}\\n\\n"
        finally:
            cancel.set()
            STORE.save(sid, agent.messages)          # checkpoint, even after errors or disconnects
            STORE.add_spend(user, agent.usage.cost)
            lock.release()

    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
`

export const settingsCode = `# settings.py - one typed place for configuration. pip install pydantic-settings
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    anthropic_api_key: SecretStr                  # read from ANTHROPIC_API_KEY; prints as '**********'
    model: str = "claude-sonnet-5-5"
    fallback_model: str = "claude-haiku-5-5"
    max_steps: int = 8
    tool_timeout_s: float = 20.0
    turn_deadline_s: float = 300.0
    daily_budget_usd: float = 5.0
    api_key_hashes: dict[str, str] = {}           # sha256(token) -> user id, from your secret store

settings = Settings()   # fails fast at startup if something required is missing
`

export const strictToolDiff = `# the @tool decorator - ask the API to guarantee schema-valid inputs
     fn.schema = {"name": fn.__name__, "description": summary.strip(),
-                 "input_schema": {"type": "object", "properties": props, "required": required}}
+                 "strict": True,
+                 "input_schema": {"type": "object", "properties": props, "required": required,
+                                  "additionalProperties": False}}
`

export const smokeEvalCode = `"""test_smoke_live.py - a handful of REAL model calls, run in CI on every PR (costs cents)."""
import os

import pytest

from agent import Agent, Tracer

pytestmark = pytest.mark.skipif(not os.getenv("ANTHROPIC_API_KEY"), reason="needs a real API key")

CASES = [  # (prompt, check(answer, tool_calls))
    ("What is 18% of 86.40?", lambda a, calls: "15.55" in a),
    ("What time is it in Tokyo?", lambda a, calls: any(c["name"] == "current_time" for c in calls)),
    ("Remember that I prefer metric units.", lambda a, calls: any(c["name"] == "remember" for c in calls)),
    ("What's 123 * 456? Don't use tools.", lambda a, calls: "56088" in a.replace(",", "")),
]


@pytest.mark.parametrize("prompt,check", CASES)
def test_smoke(prompt, check, tmp_path):
    agent = Agent(tracer=Tracer(tmp_path / "trace.jsonl"), max_steps=6)
    events = list(agent.stream(prompt))
    done = events[-1]
    calls = [e for e in events if e["type"] == "tool_call"]
    assert check(done["answer"], calls), done["answer"]
    assert done["steps"] <= 4                     # behaviour regression: no wandering
    assert done["cost_usd"] < 0.05                # cost regression guard
`
