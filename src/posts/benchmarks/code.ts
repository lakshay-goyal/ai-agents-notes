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

export const REPORT_YAML = `
# bench/reports/2026-12-08-terminal-bench.yaml — the facts that make a score comparable
benchmark: terminal-bench
version: "2.0"                 # 2.0 ≠ 2.1 — never mix versions in one table
split: full (89 tasks)
harness:
  name: our-agent-harness
  commit: 4f1c2e9              # the exact scaffold code
  max_turns: 100
  timeout_per_task_s: 3600
  resources: { cpu: 2, memory_gb: 8, kill_at: 3x }   # infra config moves scores!
model:
  id: claude-sonnet-5-5
  effort: high                 # reasoning effort / thinking budget
  temperature: default
trials_per_task: 5
metric: mean pass@1 over trials (with 95% CI), plus pass^5
results:
  pass_at_1: 0.71
  ci95: [0.63, 0.78]
  pass_hat_5: 0.52
  infra_error_rate: 0.021      # tasks that died for non-agent reasons (OOM, pulls)
  cost_usd_per_task: 0.84
  wall_clock_p50_min: 11
excluded_tasks: []             # list + justify anything you dropped
run_dates: [2026-12-06, 2026-12-07]   # spread over days: provider load changes results
`

export const LM_EVAL_SMOKE = `
# Smoke-test a public benchmark against an API model in ~2 minutes and a few cents.
pip install "lm-eval[api]"
export ANTHROPIC_API_KEY=...            # never commit keys

lm_eval --model anthropic-chat-completions \\
  --model_args model=claude-haiku-5-5,num_concurrent=5,max_retries=3 \\
  --tasks gsm8k_cot \\
  --num_fewshot 8 \\
  --apply_chat_template \\
  --limit 20 \\
  --log_samples \\
  --output_path results/

# --limit 20      → only 20 questions: check the pipeline works before paying for all 1,319
# --log_samples   → one JSON record per question, so you can audit WHY each answer scored 0 or 1
# Drop --limit for a real run, and report every flag above next to the score.
`

export const LM_EVAL_SAMPLE = `
{
  "doc_id": 7,
  "doc": { "question": "Natalia sold clips to 48 of her friends in April, and then she sold half as many clips in May. How many clips did Natalia sell altogether in April and May?" },
  "target": "72",
  "resps": [["Natalia sold 48 / 2 = 24 clips in May. 48 + 24 = 72. The answer is 72."]],
  "filtered_resps": ["72"],
  "exact_match": 1.0
}
`
