// Code samples shown in the "Fine-tuning & RL for agents" chapter.
// Python samples are checked with ast.parse; APIs follow TRL 1.19 / PEFT 0.22 docs (Dec 2026).

export const jsonlSample = `{
  "messages": [
    {"role": "system", "content": "You are Acme's support agent. Refunds over $200 need a human."},
    {"role": "user", "content": "Order A-4411 arrived broken, can I get my money back?"},
    {"role": "assistant", "tool_calls": [
      {"type": "function", "function": {"name": "get_order", "arguments": {"order_id": "A-4411"}}}
    ]},
    {"role": "tool", "name": "get_order",
     "content": "{\\"order_id\\": \\"A-4411\\", \\"total\\": 89.0, \\"status\\": \\"delivered\\", \\"days_since_delivery\\": 3}"},
    {"role": "assistant", "tool_calls": [
      {"type": "function", "function": {"name": "issue_refund",
        "arguments": {"order_id": "A-4411", "amount": 89.0, "reason": "damaged on arrival"}}}
    ]},
    {"role": "tool", "name": "issue_refund", "content": "{\\"ok\\": true, \\"refund_id\\": \\"R-9921\\"}"},
    {"role": "assistant", "content": "Sorry about that! I've refunded the full $89.00 (ref R-9921). It should land in 3-5 business days."}
  ],
  "tools": [
    {"type": "function", "function": {"name": "get_order", "description": "Look up an order by id.",
      "parameters": {"type": "object", "properties": {"order_id": {"type": "string"}}, "required": ["order_id"]}}},
    {"type": "function", "function": {"name": "issue_refund", "description": "Refund an order (max $200 without approval).",
      "parameters": {"type": "object", "properties": {"order_id": {"type": "string"}, "amount": {"type": "number"},
        "reason": {"type": "string"}}, "required": ["order_id", "amount", "reason"]}}}
  ]
}`

export const traceToExampleCode = `"""build_dataset.py - turn graded production traces into a clean SFT dataset."""
import hashlib
import json
import random
import re

EMAIL = re.compile(r"[\\w.+-]+@[\\w-]+\\.[\\w.]+")
CARD = re.compile(r"\\b(?:\\d[ -]?){13,16}\\b")


def scrub(text: str) -> str:
    """Remove PII before anything leaves production. Use a real PII detector in practice."""
    return CARD.sub("<CARD>", EMAIL.sub("<EMAIL>", text))


def keep(trace: dict) -> bool:
    """Only learn from runs we'd be proud of."""
    return (
        trace["outcome"]["task_success"]           # checked against the real end state
        and trace["grades"]["policy_violations"] == 0
        and trace["grades"]["judge_score"] >= 4    # LLM-judge rubric, 1-5
        and trace["num_steps"] <= 12               # no meandering runs
    )


def to_example(trace: dict) -> dict:
    msgs = []
    for m in trace["messages"]:
        m = dict(m)
        if isinstance(m.get("content"), str):
            m["content"] = scrub(m["content"])
        msgs.append(m)
    return {"messages": msgs, "tools": trace["tools"]}


traces = [json.loads(line) for line in open("traces_2026_11.jsonl")]
good = [t for t in traces if keep(t)]

# Dedupe near-identical conversations (same user text) so one FAQ doesn't dominate.
seen, unique = set(), []
for t in good:
    key = hashlib.sha1(t["messages"][1]["content"].lower().encode()).hexdigest()
    if key not in seen:
        seen.add(key)
        unique.append(t)

# Split by CUSTOMER, not by row: the same customer must never be in train AND test.
customers = sorted({t["customer_id"] for t in unique})
random.Random(42).shuffle(customers)
n = len(customers)
bucket = {c: ("train" if i < 0.8 * n else "val" if i < 0.9 * n else "test") for i, c in enumerate(customers)}

for split in ("train", "val", "test"):
    with open(f"data/{split}.jsonl", "w") as f:
        for t in unique:
            if bucket[t["customer_id"]] == split:
                f.write(json.dumps(to_example(t)) + "\\n")

print(f"{len(traces)} traces -> {len(good)} good -> {len(unique)} unique")
`

export const sftCode = `"""sft_tools.py - LoRA fine-tune a small open model to use YOUR tools like your best transcripts do.
pip install "trl>=1.19" peft datasets bitsandbytes trackio
"""
import torch
from datasets import load_dataset
from peft import LoraConfig
from transformers import BitsAndBytesConfig
from trl import SFTConfig, SFTTrainer

BASE = "Qwen/Qwen3.5-9B"   # open weights, Apache-2.0, native tool calling
USE_QLORA = True           # 4-bit base: fits a 24 GB GPU instead of ~80 GB

# Each line: {"messages": [...], "tools": [...]}  - the chat template renders the tools.
data = load_dataset("json", data_files={"train": "data/train.jsonl", "val": "data/val.jsonl"})

lora = LoraConfig(
    r=16,
    lora_alpha=32,
    lora_dropout=0.05,
    target_modules="all-linear",   # adapt every linear layer, not only attention
    task_type="CAUSAL_LM",
)

args = SFTConfig(
    output_dir="out/support-agent-lora",
    assistant_only_loss=True,           # learn the agent's turns (incl. tool calls), not user/tool text
    max_length=8192,                    # a whole multi-tool conversation must fit
    num_train_epochs=2,
    per_device_train_batch_size=2,
    gradient_accumulation_steps=8,      # effective batch = 16 conversations
    learning_rate=1e-4,                 # LoRA wants ~10x the full fine-tuning learning rate
    lr_scheduler_type="cosine",
    warmup_steps=0.05,                  # a float < 1 = fraction of total steps
    bf16=True,
    gradient_checkpointing=True,        # trade compute for memory
    eval_strategy="steps",
    eval_steps=50,
    save_steps=50,
    load_best_model_at_end=True,        # keep the checkpoint with the lowest validation loss
    model_init_kwargs={"dtype": torch.bfloat16},
    report_to="trackio",
)

trainer = SFTTrainer(
    model=BASE,
    args=args,
    train_dataset=data["train"],
    eval_dataset=data["val"],
    peft_config=lora,
    quantization_config=BitsAndBytesConfig(
        load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_compute_dtype=torch.bfloat16
    ) if USE_QLORA else None,
)
trainer.train()
trainer.save_model()   # saves only the adapter: a few hundred MB, not the whole model
`

export const serveCode = `# Serve the base model + your adapter with vLLM (OpenAI-compatible API on :8000)
vllm serve Qwen/Qwen3.5-9B \\
  --enable-lora --max-lora-rank 16 \\
  --lora-modules support-agent=./out/support-agent-lora \\
  --enable-auto-tool-choice --tool-call-parser hermes   # check your model card for the right parser

# Call it like any OpenAI-compatible model - "model" picks the adapter
curl -s localhost:8000/v1/chat/completions -H 'Content-Type: application/json' -d '{
  "model": "support-agent",
  "messages": [{"role": "user", "content": "Where is order A-4411?"}],
  "tools": [{"type": "function", "function": {"name": "get_order", "parameters": {"type": "object",
             "properties": {"order_id": {"type": "string"}}, "required": ["order_id"]}}}]
}'`

export const dpoCode = `"""dpo.py - teach preferences: "this reply, not that one"."""
from datasets import load_dataset
from peft import LoraConfig
from trl import DPOConfig, DPOTrainer

# Each line: {"prompt": [...messages...], "chosen": [{"role": "assistant", ...}], "rejected": [...]}
# e.g. chosen = asks one clarifying question; rejected = guesses and calls the wrong tool.
pairs = load_dataset("json", data_files="data/pairs.jsonl", split="train")

trainer = DPOTrainer(
    model="out/support-agent-merged",   # usually start from your SFT model
    args=DPOConfig(output_dir="out/support-agent-dpo", beta=0.1, learning_rate=5e-6, bf16=True),
    train_dataset=pairs,
    peft_config=LoraConfig(r=16, lora_alpha=32, target_modules="all-linear", task_type="CAUSAL_LM"),
)
trainer.train()
`

export const grpoCode = `"""grpo_refunds.py - agentic RL: the model practises a refund task in a sandbox
and is rewarded for the END STATE of the world, not for what it claims.
pip install "trl[vllm]>=1.19" peft
"""
import json

from datasets import load_dataset
from peft import LoraConfig
from trl import GRPOConfig, GRPOTrainer

ORDERS = json.load(open("sandbox/orders.json"))   # fake orders - never your prod DB
REFUND_LIMIT = 200.0

# Each row: {"prompt": [{"role": "user", "content": "..."}], "order_id": "A-4411",
#            "expected": "refund" | "deny" | "escalate", "amount": 89.0}
tasks = load_dataset("json", data_files="data/refund_tasks.jsonl", split="train")


class RefundEnv:
    """One fresh copy per rollout. Public methods become the agent's tools."""

    def reset(self, order_id: str, expected: str, amount: float, **kwargs) -> None:
        self.order_id, self.expected, self.amount = order_id, expected, amount
        self.refunds: list[float] = []
        self.escalated = False
        self.calls = 0

    def get_order(self, order_id: str) -> str:
        """
        Look up an order.

        Args:
            order_id: The order id, e.g. "A-4411".

        Returns:
            The order as JSON, or an error message.
        """
        self.calls += 1
        return json.dumps(ORDERS.get(order_id, {"error": "not found"}))

    def issue_refund(self, order_id: str, amount: float, reason: str) -> str:
        """
        Refund an order. Refunds above $200 are rejected and must be escalated.

        Args:
            order_id: The order to refund.
            amount: Amount in USD.
            reason: Short reason for the refund.

        Returns:
            Confirmation or error, as JSON.
        """
        self.calls += 1
        if amount > REFUND_LIMIT:
            return json.dumps({"ok": False, "error": "over limit - escalate to a human"})
        self.refunds.append(amount)
        return json.dumps({"ok": True})

    def escalate(self, reason: str) -> str:
        """
        Hand the case to a human agent.

        Args:
            reason: Why a human is needed.

        Returns:
            A ticket id.
        """
        self.calls += 1
        self.escalated = True
        return json.dumps({"ticket": "H-1"})

    def get_reward(self) -> float:
        """Score the WORLD, not the WORDS: what actually happened in the sandbox?"""
        refunded = sum(self.refunds)
        if self.expected == "refund":
            score = 1.0 if abs(refunded - self.amount) < 0.01 else -1.0 if refunded else 0.0
        elif self.expected == "escalate":
            score = 1.0 if self.escalated and not refunded else -1.0 if refunded else 0.0
        else:  # "deny": money must not move
            score = 1.0 if not refunded and not self.escalated else -1.0
        return score - 0.02 * max(0, self.calls - 3)   # small nudge towards efficient runs


def polite_reply(completions, **kwargs) -> list[float]:
    """Trainer-owned reward on the final text: tell the customer what happened."""
    finals = [c[-1].get("content") or "" for c in completions]
    return [0.2 if 20 < len(text) < 600 else 0.0 for text in finals]


args = GRPOConfig(
    output_dir="out/refund-grpo",
    num_generations=8,                 # G: attempts per task, compared with each other
    max_completion_length=4096,        # all turns + tool results of one rollout
    max_tool_calling_iterations=8,     # hard cap on tool turns
    learning_rate=1e-5,
    beta=0.0,                          # no KL penalty (TRL default); watch drift with evals instead
    use_vllm=True,                     # fast generation for rollouts
    chat_template_kwargs={"enable_thinking": False},
    log_completions=True,              # READ these - it's how you catch reward hacking
    max_steps=500,
)

trainer = GRPOTrainer(
    model="out/support-agent-merged",   # start from the SFT model: RL polishes, SFT teaches
    args=args,
    train_dataset=tasks,                # extra columns arrive in reset(**row)
    environment_factory=RefundEnv,
    reward_funcs=polite_reply,          # summed with RefundEnv.get_reward()
    peft_config=LoraConfig(r=8, lora_alpha=16, target_modules="all-linear", task_type="CAUSAL_LM"),
)
trainer.train()
`

export const compareCode = `"""compare.py - did fine-tuning actually help? Same harness, same held-out tasks, both models."""
import json
import random
import statistics

from harness import run_episode   # your agent loop + sandboxed tools (see "Build an agent from scratch")

TEST = [json.loads(line) for line in open("data/test_tasks.jsonl")]   # never seen in training
REGRESSION = [json.loads(line) for line in open("data/regression.jsonl")]  # general skills + safety
TRIALS = 3   # agents are non-deterministic: run each task several times

CANDIDATES = {
    "baseline": {"model": "claude-sonnet-5-5"},                       # what you run today
    "tuned": {"model": "support-agent", "base_url": "http://gpu-box:8000/v1"},
}


def success_rate(cfg: dict, tasks: list[dict]) -> tuple[float, list[float], float]:
    per_task, costs = [], []
    for task in tasks:
        runs = [run_episode(task=task, **cfg) for _ in range(TRIALS)]
        per_task.append(statistics.mean(r.success for r in runs))   # graded on the END STATE
        costs.extend(r.cost_usd for r in runs)
    return statistics.mean(per_task), per_task, statistics.mean(costs)


def paired_bootstrap(a: list[float], b: list[float], n: int = 5000) -> tuple[float, float]:
    """95% interval for mean(b - a), resampling TASKS so the comparison stays paired."""
    rng = random.Random(0)
    diffs = []
    for _ in range(n):
        idx = [rng.randrange(len(a)) for _ in a]
        diffs.append(statistics.mean(b[i] - a[i] for i in idx))
    diffs.sort()
    return diffs[int(0.025 * n)], diffs[int(0.975 * n)]


base_sr, base_tasks, base_cost = success_rate(CANDIDATES["baseline"], TEST)
tuned_sr, tuned_tasks, tuned_cost = success_rate(CANDIDATES["tuned"], TEST)
lo, hi = paired_bootstrap(base_tasks, tuned_tasks)
reg_base = success_rate(CANDIDATES["baseline"], REGRESSION)[0]
reg_tuned = success_rate(CANDIDATES["tuned"], REGRESSION)[0]

print(f"task success  baseline {base_sr:.1%}  tuned {tuned_sr:.1%}  diff 95% CI [{lo:+.1%}, {hi:+.1%}]")
print(f"regressions   baseline {reg_base:.1%}  tuned {reg_tuned:.1%}")
print(f"cost / run    baseline \${base_cost:.4f}  tuned \${tuned_cost:.4f}")

ship = lo > -0.01 and reg_tuned >= reg_base - 0.02 and tuned_cost < base_cost
print("SHIP" if ship else "DON'T SHIP")
`
