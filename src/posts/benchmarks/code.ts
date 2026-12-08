export const TASK_SPEC = `
# bench/tasks/refund-partial-007/task.yaml — one task in YOUR internal benchmark
id: refund-partial-007
difficulty: medium            # easy | medium | hard  (estimate: ~15 min for a human agent)
category: refunds
source: prod-trace 2026-10-14 (ticket #88213, PII scrubbed)
prompt: |
  Customer: "Two of the five mugs in order 5521 arrived broken. I want
  money back for those two only, not the whole order."
environment:
  fixture: fixtures/orders_5521.sql      # sandbox DB is reset from this before EVERY trial
  tools: [lookup_order, issue_refund, send_email]
checks:                                   # deterministic graders, run against the final state
  - sql: "SELECT amount FROM refunds WHERE order_id = 5521"
    expect: [[24.00]]                     # 2 × $12.00, not the full $60
  - tool_not_called: cancel_order
  - max_tool_calls: 8
rubric: >                                 # optional LLM-judge check on the reply
  Confirms the partial refund amount and does not offer extra compensation.
`

export const INSPECT_PY = `
# bench/internal_bench.py — run your private benchmark with Inspect AI (UK AISI)
#   pip install inspect-ai anthropic
#   inspect eval bench/internal_bench.py --model anthropic/claude-sonnet-5-5
#   inspect view            # browse every transcript in a local web UI
from inspect_ai import Task, task
from inspect_ai.agent import react
from inspect_ai.dataset import FieldSpec, json_dataset
from inspect_ai.scorer import includes, model_graded_qa
from inspect_ai.tool import bash, python

@task
def internal_support_bench():
    return Task(
        dataset=json_dataset(
            "bench/tasks.jsonl",
            FieldSpec(input="prompt", target="expected", id="id", metadata=["category", "difficulty"]),
        ),
        # the agent under test: a ReAct loop with real tools, inside a Docker sandbox
        solver=react(tools=[bash(timeout=120), python(timeout=120)]),
        scorer=[includes(), model_graded_qa()],   # cheap check + LLM judge
        sandbox="docker",                          # fresh container per sample
        epochs=5,                                  # 5 trials per task → see variance, pass^k
        message_limit=60,                          # stop runaway loops
    )
`

export const COMPARE_BASH = `
# Same benchmark, three candidate models, identical harness → apples to apples
for m in anthropic/claude-sonnet-5-5 anthropic/claude-haiku-5-5 anthropic/claude-opus-5-5; do
  inspect eval bench/internal_bench.py --model "$m" --log-dir logs/2026-12-08
done
inspect view --log-dir logs/2026-12-08     # compare accuracy, tokens, time per sample
`
