// AUTO-GENERATED from tested source files. Code samples shown in the chapter.

export const helperCode = `# Shared helper used by every sketch below: one LLM call -> text.
import anthropic

client = anthropic.Anthropic()

def llm(prompt: str, system: str = "", model: str = "claude-sonnet-5-5") -> str:
    resp = client.messages.create(
        model=model, max_tokens=4096, system=system,
        messages=[{"role": "user", "content": prompt}],
    )
    return "".join(b.text for b in resp.content if b.type == "text")
`

export const augmentedCode = `# The augmented LLM = one model call that can retrieve, use tools and remember.
def answer(question: str, user_id: str) -> str:
    # memory: what we know about them
    facts = memory.search(user_id, question)
    # retrieval: relevant knowledge
    docs = vector_store.search(question, k=5)
    response = client.messages.create(
        model="claude-sonnet-5-5", max_tokens=4096,
        system=f"Known facts about the user: {facts}",
        # tools: act / look up
        tools=[get_order_status.schema, search_web.schema],
        messages=[{"role": "user", "content": f"<docs>{docs}</docs>\\n\\n{question}"}],
    )
    return handle_tool_calls(response)                # the loop from chapter 8
`

export const chainingCode = `def write_launch_post(product_notes: str) -> str:
    outline = llm(f"Write a 5-bullet outline for a launch blog post:\\n{product_notes}")

    # GATE: a cheap programmatic check between steps. Fail fast, don't waste calls.
    if outline.count("\\n-") < 4 or "pricing" not in outline.lower():
        raise ValueError("Outline missing sections - fix the input or retry")

    draft = llm(f"Write the post from this outline, ~600 words:\\n{outline}")
    return llm(f"Translate into Hindi, keeping the markdown:\\n{draft}")
`

export const routingCode = `ROUTES = {
    # easy, high volume -> cheap model
    "refund":    ("claude-haiku-5-5",  REFUND_PROMPT),
    # hard -> strongest model
    "technical": ("claude-opus-5-5",   TECH_PROMPT),
    "general":   ("claude-sonnet-5-5", GENERAL_PROMPT),
}

def handle(ticket: str) -> str:
    label = llm(
        f"Classify this support ticket as refund, technical or general. "
        f"Reply with the one word only.\\n\\n{ticket}",
        model="claude-haiku-5-5",
    ).strip().lower()
    # unknown label -> safe default
    model, system = ROUTES.get(label, ROUTES["general"])
    return llm(ticket, system=system, model=model)
`

export const parallelCode = `import asyncio
from anthropic import AsyncAnthropic

aclient = AsyncAnthropic()

async def allm(prompt: str) -> str:
    r = await aclient.messages.create(model="claude-sonnet-5-5", max_tokens=2048,
                                      messages=[{"role": "user", "content": prompt}])
    return "".join(b.text for b in r.content if b.type == "text")

# SECTIONING: different independent checks, run at the same time.
async def review_pr(diff: str) -> list[str]:
    checks = ["security holes", "performance problems", "missing tests"]
    return await asyncio.gather(*(allm(f"Review ONLY for {c}:\\n{diff}") for c in checks))

# VOTING: the same question several times; act only if enough agree.
async def is_phishing(email: str, n: int = 5) -> bool:
    votes = await asyncio.gather(*(allm(f"Phishing? Answer YES or NO.\\n{email}") for _ in range(n)))
    return sum("YES" in v.upper() for v in votes) >= 3
`

export const orchestratorCode = `import json

def orchestrate(task: str) -> str:
    # 1. The orchestrator decides the subtasks at RUN time (unlike sectioning).
    plan = json.loads(llm(
        f"Break this task into independent subtasks. "
        f'Return JSON: [{{"title": ..., "instructions": ...}}]\\n\\nTask: {task}'
    ))
    # 2. Workers each get a focused brief (could run in parallel).
    results = [llm(f"{s['instructions']}\\n\\nReturn only your result.") for s in plan]
    # 3. The orchestrator synthesises.
    joined = "\\n\\n".join(f"## {s['title']}\\n{r}" for s, r in zip(plan, results))
    return llm(f"Combine these partial results into one answer for: {task}\\n\\n{joined}")
`

export const evaluatorCode = `def write_with_critic(brief: str, max_rounds: int = 3) -> str:
    draft = llm(f"Write a product description:\\n{brief}")
    for _ in range(max_rounds):
        verdict = llm(
            "You are a strict editor. Check: under 80 words, mentions price, no jargon.\\n"
            "Reply PASS, or FAIL followed by specific fixes.\\n\\n" + draft
        )
        if verdict.startswith("PASS"):
            break                                  # good enough -> stop early
        draft = llm(f"Revise the text using this feedback.\\n\\nFeedback:\\n{verdict}\\n\\nText:\\n{draft}")
    return draft
`

export const reactCode = `# Classic ReAct is just text: the model writes Thought / Action, we append Observation.
REACT_PROMPT = """Answer the question. Use this format, one step at a time:
Thought: what you think and what to do next
Action: tool_name[input]          (tools: search, calculate)
... I will reply with  Observation: <result>  ...
When you know the answer, write:  Final Answer: <answer>"""

def react(question: str, max_steps: int = 6) -> str:
    transcript = f"Question: {question}\\n"
    for _ in range(max_steps):
        # (use stop_sequences=["Observation:"] in real code)
        step = llm(transcript, system=REACT_PROMPT)
        transcript += step
        if "Final Answer:" in step:
            return step.split("Final Answer:")[-1].strip()
        # e.g. ("search", "Eiffel Tower height")
        name, arg = parse_action(step)
        transcript += f"\\nObservation: {TOOLS[name](arg)}\\n"
    return "No answer within budget."
# Today, native tool calling (chapter 8) IS ReAct: thinking = Thought, tool_use = Action,
# tool_result = Observation. Same loop, structured instead of parsed from text.
`

export const planCode = `import json

def plan_and_execute(goal: str) -> str:
    plan = json.loads(llm(f"Write a numbered plan as a JSON list of steps to: {goal}"))
    done: list[str] = []
    while plan:
        step = plan.pop(0)
        # executor
        result = run_agent(f"Goal: {goal}\\nDone so far: {done}\\nNow do ONLY: {step}")
        done.append(f"{step} -> {result}")
        # Re-plan with what we learned. The planner can add, drop or reorder steps.
        plan = json.loads(llm(
            f"Goal: {goal}\\nCompleted: {done}\\nRemaining plan: {plan}\\n"
            "Return the updated remaining steps as a JSON list ([] if the goal is met)."
        ))
    return llm(f"Write the final answer for: {goal}\\nUsing these results: {done}")
`

export const reflexionCode = `def solve_with_reflexion(task: str, tests, max_tries: int = 4) -> str:
    # episodic memory of past mistakes
    lessons: list[str] = []
    for attempt in range(max_tries):
        code = llm(f"Task: {task}\\nLessons from earlier attempts: {lessons}\\nWrite the code.")
        # an EXTERNAL signal, not self-opinion
        ok, report = run_tests(code, tests)
        if ok:
            return code
        lessons.append(llm(
            f"Your code failed:\\n{report}\\nIn 2 sentences: what went wrong, "
            "and what will you do differently next time?"
        ))
    raise RuntimeError(f"Gave up after {max_tries} tries. Lessons: {lessons}")
`

export const totCode = `def tree_of_thoughts(problem: str, breadth: int = 3, depth: int = 3, keep: int = 2) -> str:
    # partial solutions ("thoughts so far")
    frontier = [""]
    for _ in range(depth):
        candidates = []
        for partial in frontier:
            for _ in range(breadth):                  # EXPAND: propose next steps
                nxt = llm(f"Problem: {problem}\\nSo far: {partial}\\nPropose the next step.")
                candidates.append(partial + "\\n" + nxt)
        scored = [(float(llm(f"Problem: {problem}\\nPartial solution:\\n{c}\\n"
                             "Rate how promising this is from 0 to 10. Reply with a number.")), c)
                  for c in candidates]               # EVALUATE each branch
        # PRUNE (beam search)
        frontier = [c for _, c in sorted(scored, reverse=True)[:keep]]
    return frontier[0]
`

export const hitlCode = `NEEDS_APPROVAL = {"send_email", "refund_payment", "delete_file"}

def execute_tool(call) -> dict:
    if call.name in NEEDS_APPROVAL:
        print(f"\\nAgent wants to run {call.name} with {call.input}")
        if input("Approve? [y/N] ").strip().lower() != "y":
            # Not an exception: tell the model, so it can adapt or ask the user.
            return {"type": "tool_result", "tool_use_id": call.id, "is_error": True,
                    "content": "The user declined this action. Ask them how to proceed."}
    output = TOOLS[call.name](**call.input)
    return {"type": "tool_result", "tool_use_id": call.id, "content": str(output)}
# In a web app you can't block on input(): save the pending call + conversation,
# show an Approve button, and resume the loop when the user clicks it.
`

export const codeactCode = `# pip install smolagents
from smolagents import CodeAgent, LiteLLMModel, tool

@tool
def get_price(ticker: str) -> float:
    """Latest share price.

    Args:
        ticker: Stock ticker, e.g. "AAPL".
    """
    return PRICES[ticker]

agent = CodeAgent(tools=[get_price], model=LiteLLMModel(model_id="anthropic/claude-sonnet-5-5"))
agent.run("Which is more expensive right now: 3 AAPL shares or 2 MSFT shares?")

# Instead of 2 separate JSON tool calls + an LLM round trip for the maths,
# the model writes ONE snippet, which runs in a sandbox:
#
#   aapl = get_price("AAPL") * 3
#   msft = get_price("MSFT") * 2
#   final_answer("AAPL" if aapl > msft else "MSFT")
`
