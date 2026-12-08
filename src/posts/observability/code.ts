export const OTEL_PY = `
# agent_otel.py — a hand-rolled agent loop, instrumented with plain OpenTelemetry
#   pip install anthropic opentelemetry-sdk opentelemetry-exporter-otlp-proto-http
#   export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318   # your Collector (or a backend)
import json, os
from anthropic import Anthropic
from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.trace import SpanKind, Status, StatusCode

from tools import TOOLS, TOOL_SCHEMAS          # {"get_order": fn, ...} and their JSON schemas

# ── 1. one-time setup: who am I, and where do spans go? ─────────────────────────
provider = TracerProvider(resource=Resource.create({
    "service.name": "support-agent",
    "service.version": "1.4.2",               # lets you compare releases on dashboards
    "deployment.environment.name": "prod",
}))
provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter()))   # async, batched export
trace.set_tracer_provider(provider)
tracer = trace.get_tracer("support-agent")

client = Anthropic()
MODEL = "claude-sonnet-5-5"
CAPTURE_CONTENT = os.getenv("CAPTURE_CONTENT") == "1"   # prompts/outputs are opt-in (PII!)


# ── 2. every LLM call → a "chat {model}" CLIENT span ───────────────────────────
def call_llm(messages: list) -> "anthropic.types.Message":
    with tracer.start_as_current_span(f"chat {MODEL}", kind=SpanKind.CLIENT) as span:
        span.set_attributes({
            "gen_ai.operation.name": "chat",
            "gen_ai.provider.name": "anthropic",
            "gen_ai.request.model": MODEL,
            "gen_ai.request.max_tokens": 2048,
        })
        resp = client.messages.create(model=MODEL, max_tokens=2048, messages=messages, tools=TOOL_SCHEMAS)
        u = resp.usage
        cache_read = u.cache_read_input_tokens or 0
        cache_write = u.cache_creation_input_tokens or 0
        span.set_attributes({
            "gen_ai.response.id": resp.id,
            "gen_ai.response.model": resp.model,
            "gen_ai.response.finish_reasons": [resp.stop_reason],
            # semconv: input_tokens INCLUDES cached tokens; Anthropic reports them separately
            "gen_ai.usage.input_tokens": u.input_tokens + cache_read + cache_write,
            "gen_ai.usage.output_tokens": u.output_tokens,
            "gen_ai.usage.cache_read.input_tokens": cache_read,
        })
        if CAPTURE_CONTENT:
            span.set_attribute("gen_ai.output.messages", json.dumps([b.model_dump() for b in resp.content]))
        return resp


# ── 3. every tool call → an "execute_tool {name}" span ────────────────────────
def run_tool(block) -> dict:
    with tracer.start_as_current_span(f"execute_tool {block.name}") as span:
        span.set_attributes({
            "gen_ai.operation.name": "execute_tool",
            "gen_ai.tool.name": block.name,
            "gen_ai.tool.call.id": block.id,
            "gen_ai.tool.type": "function",
        })
        if CAPTURE_CONTENT:
            span.set_attribute("gen_ai.tool.call.arguments", json.dumps(block.input))
        try:
            result = TOOLS[block.name](**block.input)
            return {"type": "tool_result", "tool_use_id": block.id, "content": json.dumps(result)}
        except Exception as e:                                   # never let a tool error vanish
            span.record_exception(e)
            span.set_status(Status(StatusCode.ERROR, str(e)))
            span.set_attribute("error.type", type(e).__name__)   # low-cardinality: "TimeoutError"
            return {"type": "tool_result", "tool_use_id": block.id, "content": f"Error: {e}", "is_error": True}


# ── 4. the whole run → one "invoke_agent" root span ───────────────────────────
def run_agent(user_msg: str, conversation_id: str, user_hash: str, max_steps: int = 12) -> tuple[str, str]:
    with tracer.start_as_current_span("invoke_agent support-bot") as span:
        span.set_attributes({
            "gen_ai.operation.name": "invoke_agent",
            "gen_ai.agent.name": "support-bot",
            "gen_ai.conversation.id": conversation_id,   # links all turns of a session
            "user.id": user_hash,                       # a pseudonymous id, never an email
        })
        trace_id = format(span.get_span_context().trace_id, "032x")   # hand this to the UI for feedback
        messages = [{"role": "user", "content": user_msg}]
        for step in range(1, max_steps + 1):
            resp = call_llm(messages)
            messages.append({"role": "assistant", "content": resp.content})
            if resp.stop_reason != "tool_use":
                span.set_attribute("app.agent.steps", step)            # → loop-length dashboard
                return "".join(b.text for b in resp.content if b.type == "text"), trace_id
            messages.append({"role": "user", "content": [run_tool(b) for b in resp.content if b.type == "tool_use"]})
        span.set_attribute("app.agent.steps", max_steps)
        span.set_status(Status(StatusCode.ERROR, "max_steps exceeded"))
        span.set_attribute("error.type", "max_steps_exceeded")
        return "Sorry — I couldn't finish that. A human will follow up.", trace_id
`

export const AUTO_PY = `
# Option B: zero-code auto-instrumentation with OpenInference + Arize Phoenix
#   pip install arize-phoenix-otel openinference-instrumentation-anthropic
#   phoenix serve      # local UI at http://localhost:6006 (or point at Phoenix Cloud)
from phoenix.otel import register

tracer_provider = register(
    project_name="support-agent",
    auto_instrument=True,      # finds every installed openinference-instrumentation-* package
)
# From here on, every anthropic.messages.create(...) call becomes an LLM span automatically,
# with model, token counts, input/output messages and tool calls as attributes.
# Your own functions can still be wrapped with tracer_provider.get_tracer(__name__).
`

export const LANGFUSE_PY = `
# Option C: the Langfuse SDK (built on OpenTelemetry) with decorators
#   pip install langfuse anthropic
#   export LANGFUSE_PUBLIC_KEY=pk-lf-...  LANGFUSE_SECRET_KEY=sk-lf-...  LANGFUSE_BASE_URL=https://cloud.langfuse.com
from anthropic import Anthropic
from langfuse import get_client, observe, propagate_attributes

langfuse = get_client()
client = Anthropic()

@observe(as_type="tool")
def get_order(order_id: str) -> dict:
    return orders_api.get(order_id)                      # inputs/outputs captured automatically

@observe(as_type="generation")
def call_llm(messages: list):
    resp = client.messages.create(model="claude-sonnet-5-5", max_tokens=2048, messages=messages, tools=TOOL_SCHEMAS)
    langfuse.update_current_generation(
        model=resp.model,
        usage_details={"input": resp.usage.input_tokens, "output": resp.usage.output_tokens},
    )
    return resp

@observe(as_type="agent", name="support-bot")
def run_agent(user_msg: str) -> tuple[str, str]:
    ...                                                   # same loop as before, calling call_llm / get_order
    return answer, langfuse.get_current_trace_id()        # return the id so the UI can attach feedback

def handle_request(user_msg: str, user_hash: str, session_id: str):
    # every observation created inside inherits user + session → filter & group in the UI
    with propagate_attributes(user_id=user_hash, session_id=session_id):
        return run_agent(user_msg)
`

export const LANGFUSE_OTLP = `
# Option D: keep vendor-neutral OTel code, just point the exporter at a backend's OTLP endpoint.
# Example: Langfuse accepts OTLP/HTTP with Basic auth (public key : secret key).
export OTEL_EXPORTER_OTLP_ENDPOINT="https://cloud.langfuse.com/api/public/otel"
export OTEL_EXPORTER_OTLP_HEADERS="Authorization=Basic $(printf '%s' "pk-lf-...:sk-lf-..." | base64)"
python agent_otel.py
`

export const COLLECTOR_YAML = `
# otel-collector.yaml (OpenTelemetry Collector *contrib* distribution)
receivers:
  otlp:
    protocols:
      http: { endpoint: 0.0.0.0:4318 }

processors:
  # 1) scrub PII from every attribute value before it leaves your network
  transform/pii:
    trace_statements:
      - context: span
        statements:
          - replace_all_patterns(attributes, "value", '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}', "<email>")
          - replace_all_patterns(attributes, "value", '\\b(?:\\d[ -]?){13,16}\\b', "<card>")
          - replace_all_patterns(attributes, "value", '\\+?\\d{1,3}[ -]?\\(?\\d{3}\\)?[ -]?\\d{3}[ -]?\\d{4}', "<phone>")
  # 2) tail sampling: decide AFTER the trace finishes, so you keep the interesting ones
  tail_sampling:
    decision_wait: 30s                       # agent runs are long; wait for the whole trace
    policies:
      - { name: keep-errors, type: status_code, status_code: { status_codes: [ERROR] } }
      - { name: keep-slow,   type: latency,     latency: { threshold_ms: 20000 } }
      - { name: sample-rest, type: probabilistic, probabilistic: { sampling_percentage: 10 } }
  batch: {}

exporters:
  otlphttp/langfuse:
    endpoint: https://cloud.langfuse.com/api/public/otel
    headers: { Authorization: "Basic \${env:LANGFUSE_AUTH}" }
  otlphttp/datadog:
    endpoint: \${env:DD_OTLP_ENDPOINT}

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [transform/pii, tail_sampling, batch]
      exporters: [otlphttp/langfuse, otlphttp/datadog]
`

export const FEEDBACK_PY = `
# api.py — link a user's 👍/👎 to the exact trace that produced the answer
from fastapi import FastAPI
from langfuse import get_client

app, langfuse = FastAPI(), get_client()

@app.post("/chat")
def chat(msg: str, session_id: str, user_hash: str):
    answer, trace_id = handle_request(msg, user_hash, session_id)
    return {"answer": answer, "trace_id": trace_id}          # the UI keeps trace_id next to the message

@app.post("/feedback")
def feedback(trace_id: str, thumbs_up: bool, comment: str | None = None):
    langfuse.create_score(
        name="user_feedback",
        value=1 if thumbs_up else 0,
        data_type="BOOLEAN",
        trace_id=trace_id,
        comment=comment,
    )
    return {"ok": True}
`

export const CONTEXT_PY = `
# context_telemetry.py — know WHAT is filling the context window, per call
# (custom "app.context.*" attributes: the GenAI semconv doesn't standardise a breakdown yet)
from anthropic import Anthropic
from opentelemetry import trace

client = Anthropic()
MODEL = "claude-sonnet-5-5"
PRICE_PER_MTOK = {"input": ..., "cache_read": ..., "cache_write": ..., "output": ...}   # fill from the pricing page

def count(**kw) -> int:
    # the token-counting endpoint is free to call and uses the model's real tokenizer
    return client.messages.count_tokens(model=MODEL, **kw).input_tokens

def record_context(span, system: str, tools: list, history: list, retrieved: list[str]):
    base = [{"role": "user", "content": "x"}]
    sys_tok   = count(system=system, messages=base)
    tools_tok = count(system=system, tools=tools, messages=base) - sys_tok           # tool definitions
    hist_tok  = count(system=system, messages=history) - sys_tok
    rag_tok   = count(messages=[{"role": "user", "content": "\\n".join(retrieved)}])
    span.set_attributes({
        "app.context.system_tokens": sys_tok,
        "app.context.tool_def_tokens": tools_tok,       # ← the number that explodes with MCP servers
        "app.context.tools_loaded": len(tools),
        "app.context.history_tokens": hist_tok,
        "app.context.retrieved_tokens": rag_tok,
    })
    # Sample this (e.g. 1% of calls or on deploys): counting adds a request per component.

def record_usage(span, usage):
    """After the real call: cache efficiency + cost, straight from the API's usage block."""
    cr, cw = usage.cache_read_input_tokens or 0, usage.cache_creation_input_tokens or 0
    total_in = usage.input_tokens + cr + cw
    cost = (usage.input_tokens * PRICE_PER_MTOK["input"] + cr * PRICE_PER_MTOK["cache_read"]
            + cw * PRICE_PER_MTOK["cache_write"] + usage.output_tokens * PRICE_PER_MTOK["output"]) / 1e6
    span.set_attributes({
        "gen_ai.usage.cache_read.input_tokens": cr,
        "app.cache.hit_ratio": cr / total_in if total_in else 0.0,   # watch this after every prompt edit
        "app.cost.usd": round(cost, 6),
        "app.context.utilisation": total_in / 200_000,               # share of the context window used
    })
`

export const MCP_TRACE_JSON = `
// What travels over the wire: an MCP tools/call request carrying W3C trace context in params._meta
// (standardised by MCP SEP-414). The server makes this span the parent of its own spans.
{
  "jsonrpc": "2.0",
  "id": 42,
  "method": "tools/call",
  "params": {
    "name": "get_order",
    "arguments": { "order_id": "5521" },
    "_meta": {
      "traceparent": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01",
      "tracestate": "vendor=opaque",
      "baggage": "tenant.id=acme,release=1.4.2"
    }
  }
}
`

export const PROPAGATE_PY = `
# propagate.py — carry the trace across process boundaries with the OTel propagation API
from opentelemetry import context, propagate, trace

tracer = trace.get_tracer("support-agent")

# ── client side (agent → MCP server, sub-agent, or queue) ─────────────────────
def call_mcp_tool(session, name: str, args: dict):
    with tracer.start_as_current_span(f"tools/call {name}", kind=trace.SpanKind.CLIENT) as span:
        span.set_attributes({"mcp.method.name": "tools/call", "gen_ai.tool.name": name})
        meta: dict[str, str] = {}
        propagate.inject(meta)                  # writes traceparent / tracestate / baggage
        # Many MCP SDKs + instrumentations now do this for you; if yours doesn't,
        # put \`meta\` into the request's params._meta (see the JSON above).
        return send_tools_call(session, name, args, meta)

# ── server side (MCP server, worker pulling from a queue) ─────────────────────
def handle_tools_call(params: dict):
    parent = propagate.extract(params.get("_meta", {}))      # rebuild the caller's context
    with tracer.start_as_current_span(f"tools/call {params['name']}", context=parent,
                                      kind=trace.SpanKind.SERVER):
        return TOOLS[params["name"]](**params["arguments"])

# For async jobs (a queue message processed minutes later) prefer a span LINK over a
# parent: start a new trace, and add trace.Link(extracted_span_context) so the UI can jump between them.
`

export const SAMPLING_ENV = `
# Head sampling with standard OTel SDK env vars: keep 10% of NEW traces,
# but always follow the parent's decision so a trace is never half-sampled.
export OTEL_TRACES_SAMPLER=parentbased_traceidratio
export OTEL_TRACES_SAMPLER_ARG=0.1

# Cap giant attribute values (tool results, retrieved docs) so one span can't be 5 MB.
export OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT=8192
`
