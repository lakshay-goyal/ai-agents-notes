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
