import {
  Callout,
  CardGrid,
  ChatTrace,
  CodeBlock,
  CompareTable,
  InfoCard,
  KeyTakeaways,
  Lead,
  PostLink,
  Quiz,
  Reveal,
  Section,
  Tabs,
  Term,
} from '@/kit'
import { AugmentedLLM, ExplodedAgent, LoopFlow } from './scenes'

const PSEUDO = `def run_agent(goal, tools, max_steps=25):
    messages = [SYSTEM_PROMPT, user(goal)]           # instructions + goal
    for step in range(max_steps):                   # budget: never loop forever
        reply = llm(messages, tools=tools)          # THINK: model reads the context
        messages.append(reply)                      # short-term memory grows
        if not reply.tool_calls:                    # no tool requested?
            return reply.text                       #   → it's done: final answer
        for call in reply.tool_calls:               # ACT: it asked for tool(s)
            if not guardrails_allow(call):          # safety check BEFORE acting
                result = "Blocked by policy."
            else:
                result = tools[call.name](**call.args)   # touch the environment
            messages.append(tool_result(call, result))   # OBSERVE: feed result back
    return "Stopped: step budget exhausted."        # graceful give-up`

const REAL = `import subprocess
import anthropic

client = anthropic.Anthropic()

SYSTEM = """You are a careful coding agent working in a Python repository.
Always run the tests before and after changing anything. Be concise."""

TOOLS = [
    {
        "name": "run_tests",
        "description": "Run the test suite (pytest -q) and return the tail of the output.",
        "input_schema": {"type": "object", "properties": {}, "required": []},
    },
    {
        "name": "read_file",
        "description": "Read a UTF-8 text file from the repository, e.g. 'src/dates.py'.",
        "input_schema": {
            "type": "object",
            "properties": {"path": {"type": "string", "description": "Repo-relative path"}},
            "required": ["path"],
        },
    },
]

def run_tool(name: str, args: dict) -> str:
    """The 'hands': plain Python functions the harness runs on the model's behalf."""
    if name == "run_tests":
        out = subprocess.run(["pytest", "-q"], capture_output=True, text=True, timeout=300)
        return (out.stdout + out.stderr)[-4000:]          # keep tool results small!
    if name == "read_file":
        with open(args["path"], encoding="utf-8") as f:
            return f.read()[:20_000]
    return f"Unknown tool: {name}"

def run_agent(goal: str, max_steps: int = 25) -> str:
    messages = [{"role": "user", "content": goal}]
    for _ in range(max_steps):                            # stop condition / budget
        response = client.messages.create(
            model="claude-opus-5-5",
            max_tokens=16000,
            system=SYSTEM,
            tools=TOOLS,
            messages=messages,
        )
        # keep the FULL content (thinking + text + tool_use blocks)
        messages.append({"role": "assistant", "content": response.content})

        if response.stop_reason != "tool_use":            # no tool requested → done
            return "".join(b.text for b in response.content if b.type == "text")

        results = []
        for block in response.content:
            if block.type != "tool_use":
                continue
            try:
                output = run_tool(block.name, block.input)
                results.append({"type": "tool_result", "tool_use_id": block.id,
                                "content": output})
            except Exception as exc:                      # errors are observations too
                results.append({"type": "tool_result", "tool_use_id": block.id,
                                "content": f"Error: {exc}", "is_error": True})
        # all tool results go back in ONE user message
        messages.append({"role": "user", "content": results})

    return "Stopped: step budget exhausted."

print(run_agent("CI is red on main. Find out why the tests fail and explain the fix."))`

export default function Post() {
  return (
    <>
      <Lead>
        Last chapter we saw <em>what</em> an agent is. Now let’s take one apart like a curious kid with a screwdriver. 🪛 Every agent — from a 50-line script
        to Claude Code — is built from the same handful of parts. Learn them once and every framework suddenly looks familiar.
      </Lead>
      <p>
        Here’s the whole machine, exploded so you can see every piece. Don’t worry about the details yet — we’ll walk through each part, then watch them work
        together in one full turn of the loop.
      </p>
      <ExplodedAgent />
      <Callout type="analogy" title="Real-world analogy: a new hire at their desk">
        <p>
          The <strong>model</strong> is the new hire’s brain. The <strong>instructions</strong> are their onboarding doc. <strong>Tools</strong> are their
          laptop, phone and logins. <strong>Short-term memory</strong> is what’s on their desk right now; <strong>long-term memory</strong> is their notebook
          and the company wiki. <strong>Planning</strong> is their to-do list. The <strong>environment</strong> is the company they work in.{' '}
          <strong>Guardrails</strong> are their permissions and the four-eyes rule for big payments. The <strong>budget</strong> is “spend at most a day on
          this”. And the <strong>loop</strong> is simply… doing the job: look, think, act, check, repeat.
        </p>
      </Callout>

      <Section id="augmented-llm" emoji="🧱">
        The building block: the augmented LLM
      </Section>
      <p>
        Anthropic’s{' '}
        <a href="https://www.anthropic.com/engineering/building-effective-agents" target="_blank" rel="noreferrer">
          Building effective agents
        </a>{' '}
        starts with one idea: the basic building block of every agentic system is an{' '}
        <Term tip="An LLM enhanced with augmentations such as retrieval, tools and memory, which it can actively use.">augmented LLM</Term> — “an LLM
        enhanced with augmentations such as retrieval, tools, and memory.” The key word is <em>actively</em>: the model itself decides what to search for,
        which tool to call, and what’s worth remembering.
      </p>
      <AugmentedLLM />
      <p>
        An agent is basically an augmented LLM <strong>put in a loop</strong>, with a few safety parts bolted on. Let’s meet each part.
      </p>

      <Section id="the-parts" emoji="🔩">
        The parts, one by one
      </Section>

      <h3>🧠 1. The model — the brain</h3>
      <p>
        The LLM does all the <em>deciding</em>: understanding the goal, choosing the next action, interpreting results, and knowing when it’s done. It never
        runs anything itself — it only ever outputs text (including structured “please call this tool” requests).
      </p>
      <ul>
        <li>
          <strong>Choice matters a lot.</strong> Agentic work (long, multi-step, tool-heavy) is where top models pull furthest ahead. Many teams use a flagship
          (e.g. Claude Opus 5.5, GPT-6.2 Astra) for the main loop and a cheap fast model (Haiku, Luna, Flash) for simple sub-tasks.
        </li>
        <li>
          <strong>Reasoning effort</strong> is a dial: higher effort = more thinking between tool calls = better decisions, slower and pricier.
        </li>
      </ul>

      <h3>📜 2. Instructions — the system prompt</h3>
      <p>
        The <Term tip="Standing instructions from the developer that frame every turn: role, goals, rules, style, how to use tools.">system prompt</Term> is
        the agent’s job description. It sets the role, goal, rules, tone, and how and when to use each tool. Good agent prompts are specific without being a
        wall of brittle if/else rules — Anthropic calls this finding the “right altitude”.
      </p>
      <CodeBlock
        lang="markdown"
        title="system_prompt.md — a compact, realistic example"
        code={`You are RepoFixer, a careful coding agent for the acme/billing repository.

## Goal
Make the failing tests pass with the smallest correct change.

## How to work
- Run the tests first to see what fails. Read the relevant code before editing.
- Prefer minimal diffs. Never change tests to make them pass.
- After every edit, run the tests again.

## Rules
- Never push to main or touch files under infra/.
- If you are unsure or blocked after 3 attempts, stop and explain what you tried.

## Final answer
A short summary: root cause, the change you made, and test results.`}
      />

      <h3>🛠️ 3. Tools — the hands</h3>
      <p>
        <Term tip="A function the agent can ask to run, described by a name, a description and a JSON schema for its inputs.">Tools</Term> are how an agent
        affects the world: search the web, query a database, read a file, send an email, run code. Each tool is described to the model with a{' '}
        <strong>name</strong>, a <strong>description</strong> (when and how to use it) and a <strong>JSON schema</strong> for its arguments. The model asks;
        your code runs it.
      </p>
      <CodeBlock
        lang="json"
        title="A tool definition (Anthropic format — OpenAI’s is nearly identical)"
        code={`{
  "name": "search_orders",
  "description": "Find a customer's orders by email. Use before answering
                  any order question. Returns at most 10 orders, newest first.",
  "input_schema": {
    "type": "object",
    "properties": {
      "email":  { "type": "string", "description": "Customer email address" },
      "status": { "type": "string", "enum": ["any", "open", "shipped", "refunded"] }
    },
    "required": ["email"]
  }
}`}
      />
      <Callout type="pro" title="Tools are a UI — for the model">
        Anthropic calls this the <strong>agent-computer interface (ACI)</strong> and recommends putting as much effort into it as you would into a human UI:
        clear names, examples in descriptions, sensible defaults, small focused results, and helpful error messages. Most “the agent is dumb” bugs are really
        “the tool is confusing” bugs. Standard plug-and-play tools come via <strong>MCP</strong> — see <PostLink to="tools-and-mcp" />.
      </Callout>

      <h3>🗄️ 4. Memory — short-term and long-term</h3>
      <p>Remember: the model itself is stateless. Every bit of “memory” is something the harness puts back into the context window.</p>
      <Tabs
        tabs={[
          {
            label: '📝 Short-term (working) memory',
            content: (
              <>
                <p>
                  The current conversation: the goal, every model reply, every tool call and every tool result so far. It lives in the{' '}
                  <code>messages</code> list and is resent on every step. Its enemy is size — long tasks overflow the context window, and stuffing it full
                  causes <em>context rot</em>.
                </p>
                <p>
                  Techniques: trimming old tool results, <strong>compaction</strong> (summarising older history), and keeping tool outputs small.
                </p>
              </>
            ),
          },
          {
            label: '📚 Long-term memory',
            content: (
              <>
                <p>
                  Anything that survives beyond one run: user preferences, facts learned, project notes, past solutions. Stored <em>outside</em> the model — in
                  files (like a <code>CLAUDE.md</code> or <code>NOTES.md</code>), a database, or a vector store — and pulled back into context when relevant.
                </p>
                <p>
                  Often exposed to the agent as tools (<code>remember()</code>, <code>search_memory()</code>) or via retrieval (RAG). Deep dive:{' '}
                  <PostLink to="memory-and-rag" />.
                </p>
              </>
            ),
          },
        ]}
      />

      <h3>🗺️ 5. Planning & reasoning</h3>
      <p>
        Before acting, good agents think: break the goal into steps, pick the next one, and revise the plan when reality disagrees. This can be{' '}
        <strong>implicit</strong> (the model’s built-in thinking between tool calls — the modern default), or <strong>explicit</strong>: a written plan or a
        to-do list the agent keeps updating (Claude Code’s todo list is a famous example). The classic pattern is{' '}
        <Term tip="Reason + Act: the model alternates between a thought, an action (tool call) and an observation (result).">ReAct</Term>: thought → action →
        observation, repeat. More elaborate patterns (plan-and-execute, reflection) live in <PostLink to="agent-patterns" />.
      </p>

      <h3>🌍 6. The environment & feedback</h3>
      <p>
        The <strong>environment</strong> is whatever the agent acts on: a code repo, a browser, a CRM, your inbox. What makes agents work is{' '}
        <strong>feedback from the environment</strong> — Anthropic stresses that agents need “ground truth” at each step (tool results, test output, error
        messages) to assess progress. An agent with good feedback self-corrects; an agent flying blind drifts.
      </p>
      <Callout type="tip">
        Design for feedback: return useful errors from tools (“date must be YYYY-MM-DD, got 12/08”), give the agent a way to verify its work (run tests, re-read
        the page, validate the JSON), and prefer environments where actions can be undone.
      </Callout>

      <h3>🔁 7. The orchestration loop — the harness</h3>
      <p>
        The <Term tip="The code around the model that runs the loop: builds context, calls the model, executes tools, enforces guardrails and budgets.">harness</Term>{' '}
        (or orchestrator) is plain code — <em>your</em> code, or a framework’s. It’s the conductor: assemble context → call the model → if it asked for tools,
        check and run them → append results → repeat. It also decides what goes into the context each time, which is why “harness engineering” and “context
        engineering” are such hot topics. You’ll see its pseudocode below.
      </p>

      <h3>🛡️ 8. Guardrails</h3>
      <p>
        <Term tip="Checks and limits around the model: input/output validation, tool permissions, approvals, sandboxes.">Guardrails</Term> keep the agent
        safe and on-task. Crucially, the important ones live <strong>outside the model</strong> — in code the model can’t talk its way around:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🚪" title="Input checks" color="red">
          Block off-topic, abusive or injected instructions before they reach the model.
        </InfoCard>
        <InfoCard icon="🔐" title="Tool permissions" color="orange">
          Least privilege: read-only by default, allow-lists, sandboxes, and human approval for risky actions (payments, deletes, sending email).
        </InfoCard>
        <InfoCard icon="✅" title="Output checks" color="green">
          Validate schemas, scan for leaked secrets or PII, check policy before showing or acting on the answer.
        </InfoCard>
      </CardGrid>

      <h3>⏱️ 9. Stop conditions & budgets</h3>
      <p>An agent loop needs a way to end. There are two kinds of exits:</p>
      <ul>
        <li>
          <strong>Natural stop:</strong> the model answers without requesting a tool (<code>stop_reason: "end_turn"</code>) — it thinks it’s done.
        </li>
        <li>
          <strong>Forced stop:</strong> a budget runs out — max steps/turns, max tokens or dollars, wall-clock time — or a guardrail trips, or a human cancels.
        </li>
      </ul>
      <Callout type="warn" title="Always set a budget">
        Without limits, a confused agent can loop for hours, retrying the same failing tool and burning money. Set a max step count on day one, log cost per
        run, and make the give-up path graceful (“here’s what I tried”). Some APIs now let you tell the model its budget so it can pace itself — Claude’s{' '}
        <em>task budgets</em> (beta) count down tokens during an agentic loop.
      </Callout>

      <CardGrid cols={3}>
        <InfoCard icon="🧠" title="Model" color="accent">Decides. Never executes.</InfoCard>
        <InfoCard icon="📜" title="Instructions" color="accent">The job description.</InfoCard>
        <InfoCard icon="🛠️" title="Tools" color="blue">Typed functions it can request.</InfoCard>
        <InfoCard icon="🗄️" title="Memory" color="aqua">Context now; stores for later.</InfoCard>
        <InfoCard icon="🗺️" title="Planning" color="yellow">Thinking, to-do lists, re-planning.</InfoCard>
        <InfoCard icon="🌍" title="Environment" color="green">Where actions land; source of feedback.</InfoCard>
        <InfoCard icon="🔁" title="Loop / harness" color="accent">Your code that runs it all.</InfoCard>
        <InfoCard icon="🛡️" title="Guardrails" color="red">Checks the model can’t bypass.</InfoCard>
        <InfoCard icon="⏱️" title="Budgets" color="orange">How it’s guaranteed to stop.</InfoCard>
      </CardGrid>

      <Quiz
        question="Your agent called delete_customer() even though the system prompt says “never delete customers”. What’s the most robust fix?"
        options={[
          { text: 'Write the rule in CAPITALS in the system prompt', why: 'Helps a little, but prompts are guidance, not enforcement. A prompt injection or confused model can still do it.' },
          {
            text: 'Enforce it in the harness: remove the tool, or require human approval before it runs',
            correct: true,
            why: 'Exactly. Hard guardrails live in code outside the model. The model can only request — your harness decides what actually executes.',
          },
          { text: 'Switch to a bigger model', why: 'Better models make fewer mistakes, but “fewer” isn’t “never”. Enforce critical rules in code.' },
        ]}
      />

      <Section id="the-loop" emoji="🔁">
        Watch one full turn of the loop
      </Section>
      <p>
        Now let’s put the parts in motion. Our agent has been asked to fix a failing test. Step through one full iteration of the loop — <strong>observe →
        think → act → observe</strong> — and watch which parts light up at each moment:
      </p>
      <LoopFlow />
      <Callout type="eli5">
        <p>
          It’s like playing “hot and cold” 🔥🧊. The agent takes a step (act), you shout “warmer!” or “colder!” (the tool result), it thinks about what that
          means, and takes another step. It keeps going until it finds the prize — or you say “OK, time’s up”.
        </p>
      </Callout>

      <h3>The same loop, as a transcript</h3>
      <p>
        Here’s the full run as the harness logs it — several iterations of the loop. Hit <strong>Play all</strong> and map each line back to the parts above:
        thoughts are <em>planning</em>, tool calls are <em>actions</em>, results are <em>observations from the environment</em>.
      </p>
      <ChatTrace
        title="Agent trace: fix the failing test"
        messages={[
          { role: 'system', content: 'You are RepoFixer, a careful coding agent… Tools: run_tests, read_file, edit_file. Budget: 25 steps.' },
          { role: 'user', content: 'CI is red on main. Find out why and fix it.' },
          { role: 'thought', content: 'Start by running the tests to see exactly what fails.' },
          { role: 'tool_call', name: 'run_tests', content: '{}', meta: 'step 1 · 4.2 s' },
          { role: 'tool_result', name: 'run_tests', content: 'FAILED tests/test_dates.py::test_parse_date\n  assert parse_date("08/12/2026") == date(2026, 12, 8)\n  got date(2026, 8, 12)\n1 failed, 41 passed' },
          { role: 'thought', content: 'Day and month are swapped. The test expects DD/MM/YYYY. Let me read the parser.' },
          { role: 'tool_call', name: 'read_file', content: '{ "path": "src/dates.py" }', meta: 'step 2 · 40 ms' },
          { role: 'tool_result', name: 'read_file', content: 'def parse_date(s: str) -> date:\n    return datetime.strptime(s, "%m/%d/%Y").date()' },
          { role: 'thought', content: 'The format string is US-style (%m/%d). Change it to %d/%m/%Y — a one-line fix.' },
          { role: 'guardrail', content: 'edit_file on src/dates.py — inside allowed paths ✓ (infra/ is blocked)' },
          { role: 'tool_call', name: 'edit_file', content: '{ "path": "src/dates.py", "old": "%m/%d/%Y", "new": "%d/%m/%Y" }', meta: 'step 3 · 15 ms' },
          { role: 'tool_result', name: 'edit_file', content: 'OK — 1 line changed' },
          { role: 'tool_call', name: 'run_tests', content: '{}', meta: 'step 4 · 4.0 s' },
          { role: 'tool_result', name: 'run_tests', content: '42 passed in 3.9s ✅' },
          { role: 'final', content: 'Fixed ✅ Root cause: parse_date used the US format %m/%d/%Y but the app (and its tests) use DD/MM/YYYY. Changed it to %d/%m/%Y in src/dates.py. All 42 tests now pass. (4 steps, ~31K tokens)' },
        ]}
      />

      <Section id="pseudocode" emoji="📟">
        The whole loop in ~15 lines
      </Section>
      <p>
        Strip away the frameworks and every agent harness boils down to something like this. Read it slowly — it’s the most important code in these notes:
      </p>
      <CodeBlock lang="python" title="agent_loop.py — pseudocode" code={PSEUDO} highlight={[3, 6, 7, 9, 13]} />
      <CompareTable
        columns={['Line', 'What happens', 'Part of the anatomy']}
        rows={[
          ['1', 'The agent is just a function: a goal in, an answer out. Tools and a budget are passed in.', '🛠️ Tools · ⏱️ Budget'],
          ['2', 'Start the context with the system prompt and the user’s goal.', '📜 Instructions · 📝 Short-term memory'],
          ['3', 'Loop — but at most max_steps times, so it can never run forever.', '🔁 Loop · ⏱️ Stop condition'],
          ['4', 'Send the whole context to the model, which reads it and decides what to do.', '🧠 Model · 🗺️ Planning'],
          ['5', 'Append the model’s reply to the history so the next step can see it.', '📝 Short-term memory'],
          ['6–7', 'If the model didn’t ask for any tool, it considers the job done → return the answer.', '⏱️ Natural stop'],
          ['8', 'Otherwise, handle each tool call it requested (there can be several in parallel).', '🛠️ Tools'],
          ['9–10', 'Check every call against policy before running it. Blocked calls return a message, not an exception.', '🛡️ Guardrails'],
          ['11–12', 'Actually run the tool — the only line that touches the real world.', '🌍 Environment'],
          ['13', 'Feed the result back as a new message: this is the observation for the next iteration.', '👀 Feedback · 📝 Memory'],
          ['14', 'Budget exhausted: stop gracefully and say so, rather than crashing or looping.', '⏱️ Forced stop'],
        ]}
      />
      <Callout type="pro" title="Three subtle details that matter in production">
        <ul>
          <li>
            <strong>Errors are observations.</strong> If a tool fails, send the error back to the model (marked as an error) — it can often fix its own call.
            Don’t crash the loop.
          </li>
          <li>
            <strong>Parallel tool calls.</strong> Models may request several tools at once; run them concurrently and return all results together.
          </li>
          <li>
            <strong>Keep results small.</strong> A 2 MB log dumped into context hurts accuracy and cost. Truncate, summarise or paginate tool output.
          </li>
        </ul>
      </Callout>
      <Reveal title="Go deeper: the same loop with the real Anthropic Python SDK (~60 lines)">
        <p>
          This is runnable against a real repository. It’s deliberately read-only (no <code>edit_file</code> tool) so it’s safe to try. Note how each part
          of the anatomy maps to a concrete piece of code.
        </p>
        <CodeBlock lang="python" title="mini_agent.py" code={REAL} />
        <p>
          We’ll grow this into a full agent — with editing, parallel tools, streaming, retries, cost tracking and tests — in <PostLink to="build-from-scratch" />.
        </p>
      </Reveal>

      <Section id="frameworks-map" emoji="🗺️">
        Same parts, different names
      </Section>
      <p>
        Every framework implements this same anatomy — they just name things differently. Use this as your Rosetta Stone when reading docs (the frameworks
        themselves are compared in <PostLink to="frameworks-landscape" />):
      </p>
      <CompareTable
        columns={['Part', 'Claude API / Claude Agent SDK', 'OpenAI Agents SDK']}
        rows={[
          ['🧠 Model', <code>model=</code>, <code>Agent(model=…)</code>],
          ['📜 Instructions', <><code>system</code> / <code>system_prompt</code></>, <code>instructions=</code>],
          ['🛠️ Tools', <><code>tools=[…]</code> + MCP servers</>, <><code>@function_tool</code>, hosted tools, MCP</>],
          ['📝 Short-term memory', <>the <code>messages</code> list / sessions</>, <><code>Session</code> (e.g. SQLite)</>],
          ['📚 Long-term memory', <>memory tool, <code>CLAUDE.md</code> files</>, <>your tools, file search / vector stores</>],
          ['🔁 Loop / harness', <>your loop, Tool Runner, <code>query()</code></>, <code>Runner.run()</code>],
          ['🛡️ Guardrails', <>hooks, permission modes, <code>can_use_tool</code></>, <>input / output guardrails</>],
          ['⏱️ Stop / budget', <><code>max_turns</code>, task budgets</>, <code>max_turns</code>],
          ['👥 Multi-agent', <>subagents</>, <>handoffs, agents-as-tools</>],
        ]}
      />
      <CompareTable
        columns={['Part', 'LangGraph / LangChain', 'Google ADK']}
        rows={[
          ['🧠 Model', <>chat model passed to <code>create_agent</code></>, <code>LlmAgent(model=…)</code>],
          ['📜 Instructions', <code>system_prompt=</code>, <code>instruction=</code>],
          ['🛠️ Tools', <><code>@tool</code>, <code>ToolNode</code></>, <><code>tools=[…]</code>, MCP toolsets</>],
          ['📝 Short-term memory', <>graph state + checkpointer</>, <><code>Session</code> & <code>state</code></>],
          ['📚 Long-term memory', <><code>Store</code></>, <><code>MemoryService</code></>],
          ['🔁 Loop / harness', <>the compiled graph (model ↔ tools)</>, <code>Runner</code>],
          ['🛡️ Guardrails', <>middleware, <code>interrupt()</code> for approval</>, <>callbacks (<code>before_tool_callback</code>…)</>],
          ['⏱️ Stop / budget', <code>recursion_limit</code>, <code>max_llm_calls</code>],
          ['👥 Multi-agent', <>supervisor / multi-agent graphs</>, <><code>sub_agents</code>, <code>AgentTool</code></>],
        ]}
        caption="Names as of late 2026; frameworks evolve quickly, so check each project’s docs for exact signatures."
      />

      <Quiz
        question="In the loop pseudocode, what makes the agent stop NATURALLY (not because of a budget)?"
        options={[
          { text: 'The tool returns “done”', why: 'Tools just return results; the model decides what they mean.' },
          { text: 'The model replies without requesting any tool call', correct: true, why: 'Yes — no tool calls means the model believes the goal is met, so the loop returns its text as the final answer.' },
          { text: 'The context window fills up', why: 'That’s a failure mode (an error or a forced compaction), not a natural stop.' },
        ]}
      />

      <KeyTakeaways
        items={[
          'Every agent has the same anatomy: model, instructions, tools, memory, planning, environment, loop, guardrails and budgets.',
          'The basic building block is the augmented LLM: a model that can actively use retrieval, tools and memory.',
          'The model only decides — it never executes. The harness (your code) runs tools, enforces rules and manages context.',
          'One iteration = assemble context → think → request tool → guardrail check → execute → append result → check budget → repeat.',
          'Feedback from the environment (test results, errors, tool output) is what lets agents self-correct.',
          'Critical rules belong in code (guardrails), not only in the prompt. Always set a budget so the loop can’t run forever.',
          'Frameworks rename the parts (instructions, Runner, ToolNode, recursion_limit…) but the anatomy is identical.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://www.anthropic.com/engineering/building-effective-agents" target="_blank" rel="noreferrer">Anthropic — Building effective agents</a>{' '}
          (the augmented LLM, ACI, workflows vs agents)
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents" target="_blank" rel="noreferrer">
            Anthropic — Effective context engineering for AI agents
          </a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/writing-tools-for-agents" target="_blank" rel="noreferrer">Anthropic — Writing effective tools for agents</a>
        </li>
        <li>
          <a href="https://lilianweng.github.io/posts/2023-06-23-agent/" target="_blank" rel="noreferrer">Lilian Weng — LLM Powered Autonomous Agents</a>{' '}
          (planning, memory, tool use)
        </li>
        <li>
          <a href="https://arxiv.org/abs/2210.03629" target="_blank" rel="noreferrer">Yao et al. — ReAct (2022)</a>
        </li>
        <li>
          <a href="https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf" target="_blank" rel="noreferrer">OpenAI — A practical guide to building agents</a>{' '}
          (models, tools, instructions, guardrails)
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview" target="_blank" rel="noreferrer">Claude docs — Tool use overview</a> ·{' '}
          <a href="https://openai.github.io/openai-agents-python/" target="_blank" rel="noreferrer">OpenAI Agents SDK docs</a> ·{' '}
          <a href="https://langchain-ai.github.io/langgraph/" target="_blank" rel="noreferrer">LangGraph docs</a> ·{' '}
          <a href="https://google.github.io/adk-docs/" target="_blank" rel="noreferrer">Google ADK docs</a>
        </li>
      </ul>

      <p>
        <strong>Next up:</strong> the part you’ll spend the most time tuning — what you tell the model and what you put in its context:{' '}
        <PostLink to="prompt-and-context-engineering" />.
      </p>
    </>
  )
}
