/* Code samples for the production-architecture chapter. Kept here so index.tsx stays readable. */

export const APP_PY = `# app.py — the "Agent API" service.  Run: uvicorn app:app --host 0.0.0.0 --port 8000
import json
import logging
import uuid
from contextlib import asynccontextmanager

import asyncpg
from anthropic import AsyncAnthropic
from arq import create_pool
from arq.connections import RedisSettings
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from auth import User, current_user            # your JWT/OIDC dependency → User(id, tenant_id, plan)
from quotas import check_quota                  # per-user budget check (see the quotas section)
from sessions import load_history, save_turn    # small helpers around Postgres/Redis

log = logging.getLogger("agent-api")
REDIS = RedisSettings.from_dsn("redis://redis:6379/0")
llm = AsyncAnthropic()   # reads ANTHROPIC_API_KEY; set base_url to route via your LLM gateway

SSE_HEADERS = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}  # stop nginx buffering


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.db = await asyncpg.create_pool("postgresql://app:app@postgres/agent", max_size=20)
    app.state.redis = await create_pool(REDIS)   # ArqRedis: enqueue jobs AND pub/sub
    yield
    await app.state.redis.aclose()
    await app.state.db.close()

app = FastAPI(lifespan=lifespan)


def sse(event: str, data: dict) -> str:
    """Format one Server-Sent Event frame."""
    return f"event: {event}\\ndata: {json.dumps(data)}\\n\\n"


# ── 1) SHORT TASKS: stream tokens straight back over SSE ──────────────────────
class ChatIn(BaseModel):
    session_id: str
    message: str

@app.post("/chat/stream")
async def chat_stream(body: ChatIn, user: User = Depends(current_user)):
    await check_quota(app.state.redis, user)
    history = await load_history(app.state.db, user, body.session_id)

    async def gen():
        try:
            async with llm.messages.stream(
                model="claude-sonnet-5-5",
                max_tokens=4096,
                system="You are Acme's helpful support agent.",
                messages=[*history, {"role": "user", "content": body.message}],
            ) as stream:
                async for text in stream.text_stream:          # tokens as they arrive
                    yield sse("token", {"text": text})
                final = await stream.get_final_message()
            await save_turn(app.state.db, user, body.session_id, body.message, final)
            yield sse("done", {"output_tokens": final.usage.output_tokens})
        except Exception:
            log.exception("chat stream failed")
            yield sse("error", {"message": "Something went wrong. Please retry."})  # never leak internals

    return StreamingResponse(gen(), media_type="text/event-stream", headers=SSE_HEADERS)


# ── 2) LONG TASKS: submit a background run, get 202 + a run_id ────────────────
class RunIn(BaseModel):
    task: str

@app.post("/runs", status_code=202)
async def create_run(body: RunIn, user: User = Depends(current_user),
                     idempotency_key: str = Header(..., alias="Idempotency-Key")):
    await check_quota(app.state.redis, user)
    db = app.state.db
    row = await db.fetchrow(
        """INSERT INTO runs (id, tenant_id, user_id, idempotency_key, task, status)
           VALUES ($1, $2, $3, $4, $5, 'queued')
           ON CONFLICT (tenant_id, idempotency_key) DO NOTHING
           RETURNING id""",
        uuid.uuid4(), user.tenant_id, user.id, idempotency_key, body.task)

    if row is None:  # same key seen before (double-click / client retry) → return the SAME run
        row = await db.fetchrow(
            "SELECT id, status FROM runs WHERE tenant_id=$1 AND idempotency_key=$2",
            user.tenant_id, idempotency_key)
        return {"run_id": str(row["id"]), "status": row["status"]}

    run_id = str(row["id"])
    # _job_id makes the enqueue idempotent too: Arq refuses a second job with the same id
    await app.state.redis.enqueue_job("run_agent", run_id, _job_id=run_id)
    return {"run_id": run_id, "status": "queued",
            "status_url": f"/runs/{run_id}", "events_url": f"/runs/{run_id}/events"}


# ── 3) POLLING: cheap status check (works even when streaming doesn't) ────────
@app.get("/runs/{run_id}")
async def get_run(run_id: uuid.UUID, user: User = Depends(current_user)):
    row = await app.state.db.fetchrow(
        "SELECT status, result, error, updated_at FROM runs WHERE id=$1 AND tenant_id=$2",
        run_id, user.tenant_id)              # tenant filter = nobody can peek at other tenants' runs
    if row is None:
        raise HTTPException(status_code=404)
    return dict(row)


# ── 4) LIVE PROGRESS: relay worker events from Redis pub/sub to the browser ───
@app.get("/runs/{run_id}/events")
async def run_events(run_id: uuid.UUID, request: Request, user: User = Depends(current_user)):
    await get_run(run_id, user)                          # 404 if it isn't theirs
    pubsub = app.state.redis.pubsub()
    await pubsub.subscribe(f"run:{run_id}")

    async def gen():
        try:
            while not await request.is_disconnected():
                msg = await pubsub.get_message(ignore_subscribe_messages=True, timeout=15)
                if msg is None:
                    yield ": keep-alive\\n\\n"            # SSE comment: keeps proxies from closing us
                    continue
                event = json.loads(msg["data"])
                yield sse(event["type"], event)
                if event["type"] in ("completed", "failed"):
                    break
        finally:
            await pubsub.unsubscribe()
            await pubsub.aclose()

    return StreamingResponse(gen(), media_type="text/event-stream", headers=SSE_HEADERS)
`

export const WORKER_PY = `# worker.py — the background worker.  Run: arq worker.WorkerSettings
import json

import asyncpg
from arq.connections import RedisSettings

from agent import run_agent_loop   # your agent loop from the earlier chapters


async def run_agent(ctx, run_id: str):
    redis, db = ctx["redis"], ctx["db"]

    async def emit(kind: str, **data):
        """Publish a progress event; the API relays it to the browser over SSE."""
        await redis.publish(f"run:{run_id}", json.dumps({"type": kind, **data}))

    run = await db.fetchrow("SELECT * FROM runs WHERE id=$1", run_id)
    if run["status"] in ("completed", "failed"):
        return                                   # duplicate delivery → nothing to do (idempotent)

    await db.execute("UPDATE runs SET status='running', updated_at=now() WHERE id=$1", run_id)
    await emit("started")
    try:
        result = await run_agent_loop(
            task=run["task"],
            tenant_id=run["tenant_id"],
            on_step=lambda step: emit("step", **step),   # async callback: "Reading page 31/80…"
            max_steps=30,                                # hard stop for runaway loops
            budget_usd=2.00,                             # hard stop for runaway spend
        )
        await db.execute(
            "UPDATE runs SET status='completed', result=$2, updated_at=now() WHERE id=$1",
            run_id, json.dumps(result))
        await emit("completed", result=result)
    except Exception as exc:
        await db.execute(
            "UPDATE runs SET status='failed', error=$2, updated_at=now() WHERE id=$1",
            run_id, repr(exc))
        await emit("failed", error="The run failed — our team has been notified.")
        raise                                    # let Arq record the failure / retry


async def startup(ctx):
    ctx["db"] = await asyncpg.create_pool("postgresql://app:app@postgres/agent", max_size=10)

async def shutdown(ctx):
    await ctx["db"].close()


class WorkerSettings:
    functions = [run_agent]
    on_startup = startup
    on_shutdown = shutdown
    redis_settings = RedisSettings.from_dsn("redis://redis:6379/0")
    max_jobs = 10          # concurrent runs per worker process (they're mostly waiting on I/O)
    job_timeout = 900      # kill a run after 15 minutes
    max_tries = 3          # retry a job whose worker crashed
`

export const CLIENT_TS = `// client.ts — browser side
// Create the key ONCE per user action and reuse it on retries (that's the whole point).
const idempotencyKey = crypto.randomUUID()

const res = await fetch("/runs", {
  method: "POST",
  headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
  body: JSON.stringify({ task: "Find the risky clauses in contract.pdf and email me" }),
})
const { run_id, events_url } = await res.json()

// Live progress. EventSource reconnects automatically; auth rides on the session cookie.
const events = new EventSource(events_url, { withCredentials: true })
events.addEventListener("step", (e) => showProgress(JSON.parse(e.data)))
events.addEventListener("completed", (e) => { showResult(JSON.parse(e.data).result); events.close() })
events.addEventListener("failed", (e) => { showError(JSON.parse(e.data).error); events.close() })

// Belt and braces: if the stream dies (corporate proxy, flaky mobile network), poll.
events.onerror = () => pollUntilDone(\`/runs/\${run_id}\`, { everyMs: 3000 })
`

export const SQL = `-- runs table: one row per agent run
CREATE TABLE runs (
  id               uuid PRIMARY KEY,
  tenant_id        uuid        NOT NULL,
  user_id          uuid        NOT NULL,
  idempotency_key  text        NOT NULL,
  task             text        NOT NULL,
  status           text        NOT NULL CHECK (status IN ('queued','running','waiting_approval','completed','failed','cancelled')),
  result           jsonb,
  error            text,
  prompt_version   text,                       -- which prompt/config produced this run
  cost_usd         numeric(10,4) DEFAULT 0,
  created_at       timestamptz DEFAULT now(),
  updated_at       timestamptz DEFAULT now(),
  UNIQUE (tenant_id, idempotency_key)          -- ← the idempotency guarantee lives in the DB
);

-- Row-level security: even a buggy query can't read another tenant's runs
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON runs
  USING (tenant_id = current_setting('app.tenant_id')::uuid);
`

export const TEMPORAL_PY = `# refund_workflow.py — durable agent workflow with a human approval step (Temporal Python SDK)
from datetime import timedelta

from temporalio import workflow
from temporalio.common import RetryPolicy

with workflow.unsafe.imports_passed_through():
    from activities import draft_refund, issue_refund, notify_manager, send_email  # side effects live here

LLM_RETRY = RetryPolicy(initial_interval=timedelta(seconds=2), backoff_coefficient=2.0, maximum_attempts=5)


@workflow.defn
class RefundAgentWorkflow:
    def __init__(self) -> None:
        self.decision: bool | None = None

    @workflow.signal
    def review(self, approved: bool) -> None:      # called by your "Approve / Reject" button
        self.decision = approved

    @workflow.run
    async def run(self, ticket_id: str) -> str:
        # Each activity = one journaled step. If the worker dies, completed steps are NOT re-run.
        plan = await workflow.execute_activity(
            draft_refund, ticket_id,
            start_to_close_timeout=timedelta(minutes=2), retry_policy=LLM_RETRY)

        if plan["amount"] > 100:                    # risky → ask a human
            await workflow.execute_activity(
                notify_manager, plan, start_to_close_timeout=timedelta(seconds=30))
            try:
                # Sleeps durably: no worker or memory is held while waiting.
                await workflow.wait_condition(lambda: self.decision is not None,
                                              timeout=timedelta(days=3))
            except TimeoutError:
                return "escalated: nobody approved within 3 days"
            if not self.decision:
                return "rejected by manager"

        await workflow.execute_activity(
            issue_refund, plan, start_to_close_timeout=timedelta(seconds=30),
            retry_policy=RetryPolicy(maximum_attempts=3))
        await workflow.execute_activity(
            send_email, plan, start_to_close_timeout=timedelta(seconds=30))
        return "refunded"

# Elsewhere, when the manager clicks Approve:
#   handle = client.get_workflow_handle(workflow_id=f"refund-{ticket_id}")
#   await handle.signal(RefundAgentWorkflow.review, True)
`

export const LANGGRAPH_PY = `# LangGraph: pause the graph with interrupt(), resume with Command(resume=...)
from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.types import Command, interrupt


def approve_refund(state: dict) -> dict:
    # Saves a checkpoint and stops here. The value is shown to the human reviewer.
    decision = interrupt({"action": "refund", "order": state["order_id"], "amount": state["amount"]})
    return {"approved": decision["approved"]}


with PostgresSaver.from_conn_string(DB_URL) as checkpointer:
    checkpointer.setup()                                  # creates checkpoint tables once
    graph = builder.compile(checkpointer=checkpointer)    # builder = your StateGraph
    config = {"configurable": {"thread_id": run_id}}      # thread_id = which run to resume

    result = graph.invoke({"order_id": "A-1042", "amount": 240}, config)
    # result["__interrupt__"] holds the question → show it in your approval UI

    # …minutes or days later, in a different process:
    graph.invoke(Command(resume={"approved": True}), config)
`

export const RETRY_PY = `# Retrying a flaky tool safely: only retryable errors, exponential backoff + jitter, a hard cap.
import httpx
from tenacity import retry, retry_if_exception, stop_after_attempt, stop_after_delay, wait_random_exponential

RETRYABLE_STATUS = {408, 425, 429, 500, 502, 503, 504}

def is_retryable(exc: BaseException) -> bool:
    if isinstance(exc, httpx.HTTPStatusError):
        return exc.response.status_code in RETRYABLE_STATUS     # never retry 400/401/403/404
    return isinstance(exc, (httpx.TimeoutException, httpx.NetworkError))

@retry(
    retry=retry_if_exception(is_retryable),
    wait=wait_random_exponential(multiplier=0.5, max=20),      # ~0.5s, 1s, 2s, 4s… randomised
    stop=stop_after_attempt(5) | stop_after_delay(60),         # whichever comes first
    reraise=True,
)
async def lookup_order(order_id: str) -> dict:
    timeout = httpx.Timeout(10.0, connect=3.0)                 # every network call gets a timeout
    async with httpx.AsyncClient(timeout=timeout) as http:
        r = await http.get(f"https://orders.internal/api/orders/{order_id}")
        r.raise_for_status()
        return r.json()

# NOTE: the Anthropic/OpenAI SDKs already retry 429/5xx/connection errors (max_retries=2 by default).
# Don't stack 3 layers of retries on top of each other — 5 × 5 × 3 = 75 attempts during an outage.
`

export const LITELLM_PY = `# llm.py — one place for model routing, retries, timeouts and fallbacks (LiteLLM Router)
import os
from litellm import Router

router = Router(
    model_list=[
        # Two deployments of the SAME model on different providers → load-balanced + failover
        {"model_name": "smart", "litellm_params": {
            "model": "anthropic/claude-sonnet-5-5", "api_key": os.environ["ANTHROPIC_API_KEY"]}},
        {"model_name": "smart", "litellm_params": {
            "model": "vertex_ai/claude-sonnet-5-5",
            "vertex_project": os.environ["GCP_PROJECT"], "vertex_location": "global"}},
        # A cheaper model to degrade to if every "smart" deployment is down
        {"model_name": "fast", "litellm_params": {
            "model": "anthropic/claude-haiku-5-5", "api_key": os.environ["ANTHROPIC_API_KEY"]}},
    ],
    fallbacks=[{"smart": ["fast"]}],   # smart fails after retries → try fast
    num_retries=2,                      # per deployment, with backoff
    timeout=120,                        # seconds per call — agents' calls can be long
    allowed_fails=3,                    # after 3 failures in a minute…
    cooldown_time=30,                   # …take that deployment out of rotation for 30 s (a circuit breaker!)
)

async def think(messages: list[dict]) -> str:
    resp = await router.acompletion(model="smart", messages=messages, max_tokens=4096)
    return resp.choices[0].message.content
`

export const QUOTA_PY = `# quotas.py — per-user daily spend caps in Redis (atomic, ~0.2 ms per check)
from datetime import date

from fastapi import HTTPException

DAILY_BUDGET_USD = {"free": 0.50, "pro": 10.00, "enterprise": 250.00}

def _key(user) -> str:
    return f"spend:{user.tenant_id}:{user.id}:{date.today().isoformat()}"

async def check_quota(redis, user) -> None:
    spent = float(await redis.get(_key(user)) or 0)
    if spent >= DAILY_BUDGET_USD[user.plan]:
        raise HTTPException(status_code=429, detail="Daily AI budget used up — it resets at 00:00 UTC.",
                            headers={"Retry-After": "3600"})

async def record_spend(redis, user, usd: float) -> None:
    """Call after every LLM call with the cost computed from response.usage."""
    key = _key(user)
    await redis.incrbyfloat(key, usd)
    await redis.expire(key, 60 * 60 * 48)     # auto-cleanup after 2 days
`

export const PROMPT_YAML = `# prompts/support-agent.yaml — versioned in git, reviewed like code
id: support-agent
version: 15
model: claude-sonnet-5-5
effort: medium
max_steps: 25
budget_usd: 1.50
tools: [search_kb, lookup_order, draft_refund]   # least privilege: only what this agent needs
system: |
  You are Acme's support agent. You can look up orders and draft refunds.
  Refunds over $100 always need a manager's approval.
`

export const FLAGS_PY = `# Pick the prompt version per request with a feature flag → canary v15 to 5% of users
version = flags.get_string("support-agent-prompt", user=user, default="14")  # LaunchDarkly / Unleash / GrowthBook…
config = load_prompt("support-agent", version)

with tracer.start_as_current_span("agent.run") as span:
    span.set_attribute("prompt.id", config.id)
    span.set_attribute("prompt.version", config.version)   # ← now every trace says which prompt ran
    result = await run_agent_loop(config=config, task=task)
`

export const COMPOSE_YAML = `# docker-compose.yml — the whole "city" on one machine (great for dev & small production)
services:
  api:                                  # Agent API: stateless, scale horizontally
    build: .
    command: uvicorn app:app --host 0.0.0.0 --port 8000 --workers 4
    environment:
      DATABASE_URL: postgresql://app:\${POSTGRES_PASSWORD}@postgres/agent
      REDIS_URL: redis://redis:6379/0
      LLM_BASE_URL: http://llm-gateway:4000          # all model calls go via the gateway
      OTEL_EXPORTER_OTLP_ENDPOINT: http://otel-collector:4317
    ports: ["8000:8000"]
    depends_on: [postgres, redis, llm-gateway]

  worker:                               # runs the agent loop; scale on queue depth
    build: .
    command: arq worker.WorkerSettings
    environment:
      DATABASE_URL: postgresql://app:\${POSTGRES_PASSWORD}@postgres/agent
      REDIS_URL: redis://redis:6379/0
      LLM_BASE_URL: http://llm-gateway:4000
      E2B_API_KEY: \${E2B_API_KEY}                     # code runs in remote sandboxes, not here
    deploy: { replicas: 3 }
    stop_grace_period: 2m                             # let in-flight steps finish on deploy
    depends_on: [postgres, redis, llm-gateway]

  llm-gateway:                          # LiteLLM proxy: keys, fallbacks, budgets, logging
    image: ghcr.io/berriai/litellm:main-stable
    command: ["--config", "/app/config.yaml", "--port", "4000"]
    volumes: ["./litellm.yaml:/app/config.yaml:ro"]
    environment:
      ANTHROPIC_API_KEY: \${ANTHROPIC_API_KEY}

  postgres:                             # source of truth + pgvector for retrieval
    image: pgvector/pgvector:pg17
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD}
      POSTGRES_DB: agent
    volumes: ["pgdata:/var/lib/postgresql/data"]

  redis:                                # queue, pub/sub, sessions, rate-limit counters
    image: redis:8
    command: ["redis-server", "--appendonly", "yes"]
    volumes: ["redisdata:/data"]

  objects:                              # S3-compatible storage for files & reports (S3/R2/GCS in the cloud)
    image: chrislusf/seaweedfs
    command: server -s3
    volumes: ["objdata:/data"]

  otel-collector:                       # ships traces/metrics/logs to Langfuse, Grafana, Datadog…
    image: otel/opentelemetry-collector-contrib
    volumes: ["./otel.yaml:/etc/otelcol-contrib/config.yaml:ro"]

volumes: { pgdata: {}, redisdata: {}, objdata: {} }
`
