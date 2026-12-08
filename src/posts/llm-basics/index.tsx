import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Callout,
  CardGrid,
  ChartCard,
  ChatTrace,
  CodeBlock,
  CodeTabs,
  CompareTable,
  FlowPlayer,
  InfoCard,
  KeyTakeaways,
  Lead,
  Pipeline,
  PostLink,
  Quiz,
  Reveal,
  SERIES,
  Section,
  StatRow,
  Step,
  Steps,
  Term,
  axisProps,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'
import { ContextWindowToy, CostCalculator, GenerationStrip, PRICES, TemperatureToy, TokenSplitter } from './toys'
import { HeroScene, StatelessFlow, TrainingFlow } from './scenes'

const CONTEXT_HISTORY = [
  { name: 'GPT-3 (2020)', tokens: 2048 },
  { name: 'ChatGPT (2022)', tokens: 4096 },
  { name: 'GPT-4 (2023)', tokens: 8192 },
  { name: 'Claude 2 (2023)', tokens: 100000 },
  { name: 'GPT-4 Turbo (2023)', tokens: 128000 },
  { name: 'Claude 3 (2024)', tokens: 200000 },
  { name: 'Gemini 1.5 Pro (2024)', tokens: 1000000 },
  { name: 'Claude Opus 5.5 (2026)', tokens: 1000000 },
  { name: 'GPT-6.2 Astra (2026)', tokens: 1050000 },
]

const fmtTok = (v: number) => (v >= 1e6 ? `${+(v / 1e6).toFixed(2)}M` : v >= 1000 ? `${Math.round(v / 1000)}K` : `${v}`)

export default function Post() {
  return (
    <>
      <Lead>
        Every AI agent — from a coding assistant to a customer-support bot — has the same engine inside: a <strong>large language model</strong>. Before we
        build agents, let’s open the bonnet and look at that engine in plain English: what it actually does, what it costs, and where it breaks.
      </Lead>
      <p>
        You don’t need any maths for this chapter. You need curiosity, and maybe a cup of tea. ☕ By the end you’ll understand the words that get thrown
        around in every AI meeting — <em>tokens</em>, <em>context window</em>, <em>temperature</em>, <em>reasoning</em>, <em>hallucination</em> — and you’ll
        have made your first API call.
      </p>

      <Section id="what-is-an-llm" emoji="🧠">
        What an LLM actually is
      </Section>
      <p>
        A <Term tip="Large Language Model: a huge neural network trained on lots of text to predict what text comes next.">large language model (LLM)</Term>{' '}
        is, at heart, a ridiculously good <strong>autocomplete</strong>. You give it some text. It guesses what comes next — one small piece at a time.
      </p>
      <p>
        That’s it. That’s the trick. Everything impressive you’ve seen an LLM do — writing code, summarising contracts, planning a trip, calling tools —
        comes from doing that one thing (guess the next piece) extremely well, over and over.
      </p>
      <HeroScene />
      <Callout type="eli5">
        <p>
          Imagine a friend who has read <em>almost every book and website in the world</em>. You start a sentence — “The cat sat on the…” — and they shout the
          word that most likely comes next: “mat!”. Then you add “mat” and ask again. Then again. Sentence by sentence, they write a whole essay. That friend
          is an LLM.
        </p>
      </Callout>

      <h3>Next-token prediction, step by step</h3>
      <p>
        Technically, the model doesn’t pick one word. For each step it produces a <strong>score for every possible next piece</strong> (tens of thousands of
        them), turns those scores into probabilities, picks one, glues it onto the text, and goes again. This loop is called{' '}
        <Term tip="Generating output one token at a time, where each new token is fed back in as input for the next step.">autoregressive generation</Term>.
        Step through it:
      </p>
      <FlowPlayer
        title="✍️ Watch an LLM write, one token at a time"
        steps={[
          { title: 'The model reads everything so far', body: 'Input: “The capital of France is”. It scores every possible next token. “ Paris” wins by a mile.' },
          { title: '“ Paris” is appended — and the loop runs again', body: 'The new, longer text becomes the input. Now punctuation is the most likely continuation.' },
          { title: 'Sometimes stopping is the likely next “token”', body: 'Models have a special end-of-turn token. When it’s picked, the reply ends — that’s how the model “decides” it’s done.' },
          { title: 'Or it keeps going', body: 'If “ It” is picked instead, the model carries on: “It is…”. Each token costs one full pass through the network — that’s why long answers take longer.' },
        ]}
      >
        {({ step }) => <GenerationStrip step={step} />}
      </FlowPlayer>

      <h3>How the engine gets built</h3>
      <p>
        Nobody programs an LLM with rules. Its behaviour lives in billions of numbers called{' '}
        <Term tip="The learned numbers inside a neural network. Training adjusts them; at run time they are frozen.">weights</Term>, which are tuned during
        training. Modern assistant models go through several training stages. Click through:
      </p>
      <TrainingFlow />
      <Callout type="analogy" title="Real-world analogy: training a new doctor">
        <p>
          <strong>Pre-training</strong> is medical school — read every textbook in the library. <strong>Instruction tuning</strong> is residency — learn how to
          actually talk to patients. <strong>Preference tuning (RLHF)</strong> is senior doctors reviewing your work and saying “this answer was better than
          that one”. <strong>RL on checkable tasks</strong> is practice exams with an answer key. And once you graduate, you stop going to class: the model’s
          knowledge is frozen at its <Term tip="The date after which the model saw no new training data. It knows nothing that happened later unless you tell it.">training cutoff</Term>.
        </p>
      </Callout>
      <p>
        <Term tip="Reinforcement Learning from Human Feedback: humans compare model answers and the model is trained to prefer the better ones.">RLHF</Term>{' '}
        stands for <em>reinforcement learning from human feedback</em>. Anthropic also uses a variant where an AI, guided by a written set of principles (a
        “constitution”), does much of the judging — often called <em>RLAIF</em> or Constitutional AI. You don’t need the details; just remember the shape:{' '}
        <strong>first learn language, then learn to be a useful assistant</strong>.
      </p>

      <Section id="tokens" emoji="🧩">
        Tokens: the LEGO bricks of text
      </Section>
      <p>
        Models don’t read letters or words. They read{' '}
        <Term tip="A chunk of text (often a word, part of a word, or punctuation) that the model treats as one unit. Each token maps to an integer ID.">tokens</Term>{' '}
        — chunks of text that are usually a common word, a piece of a rarer word, or a punctuation mark. A{' '}
        <Term tip="The program that splits text into tokens and maps each token to a number. Each model family has its own.">tokeniser</Term> chops your
        text up before the model ever sees it, and each token becomes a number (its ID). The model only ever sees lists of numbers.
      </p>
      <TokenSplitter />
      <p>Play with the presets above and you’ll notice some patterns that real tokenisers share:</p>
      <ul>
        <li>
          <strong>Common English words are one token</strong>, often including the space before them (“ the”, “ cat”). Rare or long words get split (“Token” +
          “ization”).
        </li>
        <li>
          <strong>Rule of thumb:</strong> in English, 1 token ≈ 4 characters ≈ ¾ of a word. So 1,000 tokens ≈ 750 words ≈ 1.5 pages.
        </li>
        <li>
          <strong>Other languages often cost more tokens</strong> for the same meaning, because tokenisers were trained mostly on English. Same for unusual
          formats like long numbers or minified code.
        </li>
        <li>
          <strong>Different models, different tokenisers.</strong> Anthropic notes that its Claude 4.7-and-later tokenizer produces roughly 30% more tokens for
          the same text than older Claude models. Always count with the model you’ll actually use.
        </li>
      </ul>
      <Callout type="pro" title="Why the 🍓 strawberry question used to trip models up">
        <p>
          Ask “how many r’s in strawberry?” and older models often said 2. Why? The model never saw the letters — it saw something like <code>[“str”,
          “aw”, “berry”]</code>. Counting letters inside tokens is genuinely hard for it. Modern reasoning models usually get it right by spelling the word
          out step by step, but the lesson stands: <strong>tokens explain many “weird” LLM failures</strong> with spelling, character counts, and arithmetic on long numbers.
        </p>
      </Callout>
      <p>
        Tokens matter to you as a builder for three very practical reasons: <strong>you pay per token</strong>, <strong>limits are measured in tokens</strong>,
        and <strong>speed is measured in tokens per second</strong>. Hold that thought — we’ll come back to all three.
      </p>

      <Section id="context-window" emoji="🪟">
        The context window: the model’s desk
      </Section>
      <p>
        The <Term tip="The maximum number of tokens (input + output) the model can consider in a single request.">context window</Term> is the maximum
        amount of text the model can look at in one go — your instructions, the whole conversation so far, any documents you pasted in, <em>and</em> the
        reply it’s writing. Anything outside the window simply does not exist for the model.
      </p>
      <Callout type="analogy" title="Real-world analogy: a desk, not a filing cabinet">
        <p>
          Think of the context window as the model’s <strong>desk</strong>. Whatever is on the desk, it can read and use. Whatever isn’t on the desk — last
          week’s chat, your company wiki, the email you forgot to paste — it has never heard of. A bigger desk helps, but a messy desk makes it harder to find
          what matters.
        </p>
      </Callout>
      <ContextWindowToy />
      <p>Context windows have grown astonishingly fast. Here’s the rough history (note the log scale — each gridline is 10× bigger):</p>
      <ChartCard title="Context window size over time" subtitle="maximum input tokens, log scale · launch-era figures">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={CONTEXT_HISTORY} margin={{ top: 8, right: 8, left: 4, bottom: 40 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="name" {...axisProps} interval={0} angle={-30} textAnchor="end" fontSize={11} height={60} />
            <YAxis {...axisProps} scale="log" domain={[1000, 2000000]} ticks={[1000, 10000, 100000, 1000000]} tickFormatter={fmtTok} allowDataOverflow />
            <Tooltip {...tooltipProps} formatter={(v) => [`${fmtTok(Number(v))} tokens`, 'context window']} />
            <Bar dataKey="tokens" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>
        Today (late 2026) the frontier models from Anthropic, OpenAI and Google all offer context windows of roughly <strong>one million tokens</strong> —
        around 750,000 words, or several thick novels. Separately, there’s a cap on how much the model can <em>write</em> in one reply (for current Claude
        models, up to 128K output tokens).
      </p>
      <Callout type="warn" title="Bigger is not automatically better">
        <p>
          Anthropic’s engineers describe <strong>context rot</strong>: as you stuff more tokens into the window, the model’s ability to accurately recall any
          single detail goes down. They call context a finite “attention budget”. So even with a million tokens available, the best agents put{' '}
          <strong>only the most relevant information</strong> on the desk. That skill is called{' '}
          <Term tip="Deciding exactly which information goes into the model's context window at each step.">context engineering</Term> — it gets its own
          chapter: <PostLink to="prompt-and-context-engineering" />.
        </p>
      </Callout>

      <Section id="temperature" emoji="🎲">
        Sampling & temperature: why answers vary
      </Section>
      <p>
        Remember that the model produces <em>probabilities</em> for the next token, not a single answer. Something then has to <strong>pick</strong> one.
        That picking step is called <Term tip="Choosing the next token at random according to the model's probability distribution.">sampling</Term>, and
        it’s why asking the same question twice can give two different answers.
      </p>
      <p>
        <Term tip="A number that sharpens (low) or flattens (high) the probability distribution before sampling.">Temperature</Term> is the classic knob that
        controls how adventurous the picking is. Low temperature sharpens the distribution (the favourite almost always wins). High temperature flattens it
        (underdogs get a real chance). <Term tip="Only sample from the smallest set of most-likely tokens whose probabilities add up to p.">Top-p</Term> (a.k.a.
        nucleus sampling) chops off the long tail of unlikely words entirely. Try both:
      </p>
      <TemperatureToy />
      <CompareTable
        columns={['Setting', 'What happens', 'Classic use']}
        rows={[
          ['Temperature ≈ 0', 'Nearly always the top token (“greedy”). Repeatable-ish.', 'Extraction, classification, code'],
          ['Temperature ≈ 1', 'Samples the distribution as the model learned it.', 'Chat, general writing (the usual default)'],
          ['Temperature > 1', 'Unlikely tokens get picked more. Creative → incoherent.', 'Brainstorming (rarely worth it)'],
          ['Top-p 0.9', 'Ignore the bottom 10% of probability mass.', 'Cuts off nonsense while keeping variety'],
        ]}
      />
      <Callout type="info" title="2026 reality check: the knob is disappearing">
        <p>
          With modern <em>reasoning</em> models, providers increasingly fix the sampling settings for you. On Anthropic’s API, Claude 4.7-and-later models only
          accept the default sampling values, and from API version <code>2026-10-21</code> sending <code>temperature</code>, <code>top_p</code> or{' '}
          <code>top_k</code> is rejected on every model. Instead you steer behaviour with clear instructions, examples, structured output, and an{' '}
          <code>effort</code> setting. The <em>concept</em> still matters enormously though: it’s why outputs vary run to run — and why you must test an agent
          on many runs, not one (see <PostLink to="evaluation" />).
        </p>
      </Callout>

      <Section id="messages-and-roles" emoji="💬">
        Messages & roles: how you actually talk to a model
      </Section>
      <p>
        Chat models don’t take one big blob of text. They take a <strong>list of messages</strong>, each tagged with a{' '}
        <Term tip="Who 'said' a message: system (the developer's standing instructions), user (the human), or assistant (the model).">role</Term>:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="⚙️" title="system" color="accent">
          Your standing instructions as the developer: persona, rules, tone, tools available. The model treats it as higher-priority than user text.
        </InfoCard>
        <InfoCard icon="🙋" title="user" color="orange">
          What the human (or your app on their behalf) says. Also where tool results get sent back in agent loops.
        </InfoCard>
        <InfoCard icon="🤖" title="assistant" color="blue">
          What the model said earlier. You include past replies so the model can “remember” the conversation.
        </InfoCard>
      </CardGrid>
      <ChatTrace
        title="A conversation, as the model receives it"
        messages={[
          { role: 'system', content: 'You are Pip, a cheerful travel assistant. Answer in under 50 words. Never invent prices.' },
          { role: 'user', content: 'I have 2 days in Lisbon. Must-sees?' },
          { role: 'assistant', content: 'Day 1: Alfama + São Jorge Castle at sunset. Day 2: Belém Tower, Jerónimos Monastery, and a pastel de nata (or three). 🥐' },
          { role: 'user', content: 'How much is the castle ticket?' },
          { role: 'final', content: 'I don’t have reliable current prices — please check the castle’s official website before you go!' },
        ]}
      />
      <CodeBlock
        lang="json"
        title="What actually goes over the wire (Anthropic Messages API shape)"
        code={`{
  "model": "claude-sonnet-5-5",
  "max_tokens": 16000,
  "system": "You are Pip, a cheerful travel assistant. Answer in under 50 words. Never invent prices.",
  "messages": [
    { "role": "user",      "content": "I have 2 days in Lisbon. Must-sees?" },
    { "role": "assistant", "content": "Day 1: Alfama + São Jorge Castle at sunset. Day 2: Belém..." },
    { "role": "user",      "content": "How much is the castle ticket?" }
  ]
}`}
        caption="Anthropic puts the system prompt in its own field; OpenAI’s Responses API calls it “instructions” (or a developer/system message). Same idea."
      />
      <p>
        The notice in the system prompt — “never invent prices” — is why Pip refused to guess. That’s your first taste of{' '}
        <strong>prompting as programming</strong>: the system prompt is where you shape behaviour.
      </p>

      <Section id="stateless" emoji="📮">
        The API is stateless (this surprises everyone)
      </Section>
      <p>
        Here’s the single most important fact for agent builders: <strong>the model has no memory between API calls</strong>. None. Each request starts from a
        blank slate. ChatGPT and Claude.ai <em>feel</em> like they remember you because the app quietly resends the conversation every single time.
      </p>
      <StatelessFlow />
      <CodeBlock
        lang="python"
        title="chat_loop.py — memory is just a list you keep resending"
        highlight={[9, 15]}
        code={`import anthropic

client = anthropic.Anthropic()
history = []  # <- THIS is the model's "memory". It lives in your program, not the model.

def chat(user_text: str) -> str:
    history.append({"role": "user", "content": user_text})
    response = client.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=16000,
        system="You are a friendly assistant.",
        messages=history,          # send the WHOLE conversation, every time
    )
    # keep the full content blocks (not just the text) so nothing is lost
    history.append({"role": "assistant", "content": response.content})
    return "".join(b.text for b in response.content if b.type == "text")

print(chat("Hi! I'm Priya and I'm vegetarian."))
print(chat("What's my name and diet?"))   # works only because we resent turn 1`}
      />
      <Callout type="tip" title="Why this matters for agents">
        <ul>
          <li>
            <strong>Cost grows every turn.</strong> Turn 20 re-sends turns 1–19. Use{' '}
            <Term tip="The provider stores the processed prefix of your prompt for a few minutes, so resending it is much cheaper and faster.">prompt caching</Term>{' '}
            — cache hits cost a small fraction of normal input price (e.g. 5% on Claude Opus 5.5).
          </li>
          <li>
            <strong>You control memory.</strong> What to keep, summarise or drop is <em>your</em> design decision — that’s the whole of{' '}
            <PostLink to="memory-and-rag" />.
          </li>
          <li>
            Some APIs now offer server-side conveniences (OpenAI’s <code>previous_response_id</code> / Conversations, Anthropic’s beta message threads), but the
            model itself is still stateless — and you should still keep your own copy.
          </li>
        </ul>
      </Callout>

      <Section id="reasoning-models" emoji="🤔">
        Reasoning models: thinking before answering
      </Section>
      <p>
        Since late 2024, the big shift in LLMs has been <Term tip="Models trained (with RL) to produce a long internal chain of reasoning before the final answer.">reasoning models</Term>{' '}
        (Anthropic calls the feature <strong>extended thinking</strong>). Before writing the answer, the model writes out a long scratch-pad of reasoning —
        trying approaches, checking its work, backtracking — and only then answers.
      </p>
      <Pipeline
        stages={[
          { icon: '📥', title: 'Prompt', desc: 'Your question + context', color: 'orange', detail: 'Same input as any other call.' },
          { icon: '💭', title: 'Thinking', desc: 'Hidden scratch-pad', color: 'violet', detail: 'Can be thousands of tokens. Billed as output tokens. Usually shown only as a summary (or not at all).' },
          { icon: '🛠️', title: 'Tools (optional)', desc: 'Think → call → think', color: 'blue', detail: 'Modern models interleave thinking with tool calls — this is what makes them great agents.' },
          { icon: '✅', title: 'Answer', desc: 'The visible reply', color: 'green', detail: 'Typically more accurate on maths, code, planning and multi-step problems.' },
        ]}
        caption="Click a stage for detail. Reasoning trades time and tokens for accuracy."
      />
      <p>
        On current Claude models, thinking is <em>adaptive</em>: the model decides how much to think, and you steer the overall depth with an{' '}
        <code>effort</code> level (<code>low</code> → <code>max</code>). OpenAI’s reasoning models have a similar <code>reasoning.effort</code> setting.
      </p>
      <CodeBlock
        lang="python"
        title="thinking.py — ask for more effort and peek at a thinking summary"
        code={`response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    thinking={"type": "adaptive", "display": "summarized"},  # show a readable summary
    output_config={"effort": "high"},   # low | medium | high | xhigh | max
    messages=[{"role": "user", "content": "Plan a 3-city rail trip in Japan under ¥60,000."}],
)

for block in response.content:
    if block.type == "thinking":
        print("💭", block.thinking)   # summary of the reasoning
    elif block.type == "text":
        print("✅", block.text)       # the actual answer`}
      />
      <Callout type="warn">
        Thinking tokens cost money and time. Use high effort for hard problems (planning, debugging, multi-step agent work) and low effort for quick, simple
        routes like classification or chit-chat. Measure — don’t guess.
      </Callout>

      <Section id="multimodal" emoji="🖼️">
        Multimodal input: not just text
      </Section>
      <p>
        <Term tip="Able to take more than one kind of input — e.g. text plus images, PDFs or audio.">Multimodal</Term> models accept images, screenshots,
        PDFs, and (depending on the provider) audio and video, right alongside your text. Under the hood, an image is also turned into tokens — so a big
        screenshot can cost as much as a few pages of text.
      </p>
      <CardGrid cols={4}>
        <InfoCard icon="🧾" title="Images" color="blue">Receipts, charts, photos, whiteboards, UI mock-ups.</InfoCard>
        <InfoCard icon="📄" title="PDFs" color="orange">Contracts, papers, invoices — text and layout together.</InfoCard>
        <InfoCard icon="🖥️" title="Screenshots" color="aqua">The basis of computer-use agents that “see” a screen and click.</InfoCard>
        <InfoCard icon="🎙️" title="Audio / video" color="pink">Supported by some providers (e.g. Gemini, OpenAI realtime models).</InfoCard>
      </CardGrid>
      <CodeBlock
        lang="python"
        title="vision.py — send an image and a question together"
        code={`import base64, anthropic

client = anthropic.Anthropic()
image_b64 = base64.standard_b64encode(open("receipt.jpg", "rb").read()).decode()

response = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=16000,
    messages=[{
        "role": "user",
        "content": [   # content can be a LIST of blocks: images, documents, text...
            {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": image_b64}},
            {"type": "text", "text": "What's the total on this receipt, and which shop is it from?"},
        ],
    }],
)
print(response.content[-1].text)`}
      />

      <Section id="structured-output" emoji="🧱">
        Structured output: getting JSON you can trust
      </Section>
      <p>
        Agents are glued to normal software, and normal software wants <strong>data</strong>, not prose. If you ask nicely for JSON, models usually comply… but
        “usually” breaks production. Modern APIs offer{' '}
        <Term tip="The API constrains the model so its output is guaranteed to match a JSON schema you provide.">structured outputs</Term>: you hand over a
        schema, and the response is <em>guaranteed</em> to match it.
      </p>
      <CodeBlock
        lang="python"
        title="extract.py — typed output with Pydantic"
        code={`from pydantic import BaseModel
import anthropic

class Receipt(BaseModel):
    shop: str
    total: float
    currency: str
    items: list[str]

client = anthropic.Anthropic()
response = client.messages.parse(
    model="claude-sonnet-5-5",
    max_tokens=16000,
    messages=[{"role": "user", "content": "Tesco, 2x milk £1.10 each, bread £1.45. Total £3.65"}],
    output_format=Receipt,          # the SDK turns this into a JSON schema
)

receipt = response.parsed_output    # a validated Receipt object, not a string!
print(receipt.total, receipt.currency)   # 3.65 GBP`}
      />
      <p>
        You’ll see the same idea again in <PostLink to="tools-and-mcp" />: a <strong>tool call</strong> is really just structured output — the model filling
        in a JSON form that says “call <code>get_weather</code> with <code>city=Delhi</code>”.
      </p>

      <Section id="hallucinations" emoji="👻">
        Hallucinations — and why they happen
      </Section>
      <p>
        A <Term tip="A confident-sounding answer that is false or made up — e.g. a fake citation, API or statistic.">hallucination</Term> is when the model
        states something false with total confidence: a made-up citation, a function that doesn’t exist, a wrong date. Once you understand next-token
        prediction, hallucinations stop being mysterious:
      </p>
      <ul>
        <li>
          <strong>It’s trained to produce plausible text.</strong> A fake-but-plausible citation looks a lot like a real one, token by token.
        </li>
        <li>
          <strong>Guessing was rewarded.</strong> OpenAI researchers argued in 2025 that standard training and benchmarks reward a confident guess over “I don’t
          know” — like a multiple-choice exam with no penalty for wrong answers.
        </li>
        <li>
          <strong>Knowledge is frozen and fuzzy.</strong> After the training cutoff it knows nothing new, and rare facts were seen only a handful of times.
        </li>
        <li>
          <strong>It can’t see what isn’t on the desk.</strong> If the answer isn’t in the context window, the model fills the gap from memory — or invents.
        </li>
      </ul>
      <Callout type="tip" title="How agents fight hallucination">
        <ol>
          <li>
            <strong>Ground it:</strong> put the real facts in the context (retrieval, tool results, documents). This is the #1 fix.
          </li>
          <li>
            <strong>Give it tools</strong> to look things up or compute (search, a calculator, your database) instead of recalling.
          </li>
          <li>
            <strong>Allow “I don’t know”</strong> explicitly in the system prompt — like Pip above.
          </li>
          <li>
            <strong>Ask for citations</strong> or quotes from the provided sources, and <strong>verify</strong> important claims with code or a second check.
          </li>
        </ol>
      </Callout>
      <Quiz
        question="Your support bot confidently quotes a refund policy that doesn’t exist. What’s the most effective first fix?"
        options={[
          { text: 'Lower the temperature to 0', why: 'Lower randomness makes it consistently wrong, not right. The model still doesn’t know your policy.' },
          {
            text: 'Put the real policy text into the context (retrieval or a lookup tool) and tell it to answer only from that',
            correct: true,
            why: 'Yes! Hallucinations mostly come from missing information. Grounding the model in real sources is the biggest lever.',
          },
          { text: 'Switch to a model with a bigger context window', why: 'A bigger desk doesn’t help if you never put the policy on it.' },
        ]}
      />

      <Section id="latency-and-pricing" emoji="💸">
        Latency & pricing: the two bills you’ll pay
      </Section>
      <h3>Latency: why AI feels slow</h3>
      <p>Two numbers describe how fast a model feels:</p>
      <StatRow
        stats={[
          { value: 'TTFT', label: 'time to first token', hint: 'how long until text starts appearing — includes thinking time' },
          { value: 'tok/s', label: 'output speed', hint: 'how fast it writes once it starts' },
          { value: '≈ 5–15 s', label: 'typical 600-token reply', hint: 'illustrative: ~50–150 tok/s, plus TTFT' },
        ]}
      />
      <p>
        Input is processed in parallel and is fast; output is written one token at a time, so <strong>long outputs are slow</strong>. An agent that makes 15
        model calls in a row can easily take a minute. That’s why streaming (showing tokens as they arrive), smaller models for easy steps, and running tools in
        parallel matter so much — all covered in <PostLink to="optimization" />. Some providers also sell a premium “fast mode” (Claude Opus 5.5 offers up to
        ~2.5× faster output at double the price).
      </p>
      <h3>Pricing: per million tokens, input ≠ output</h3>
      <p>
        You pay per token, quoted in dollars per <strong>million tokens</strong> (MTok). And <strong>output tokens cost about 5× more than input tokens</strong>{' '}
        across the industry — because writing is the slow, sequential part. Here’s the late-2026 menu from the three biggest providers (log scale, list prices):
      </p>
      <ChartCard
        title="Price per million tokens — input vs output"
        subtitle="USD, standard tier, list prices as of Dec 2026 (no caching/batch discounts) · log scale"
        caption="Sources: Anthropic, OpenAI and Google pricing pages (linked below). Gemini 3.8 Flash is at an introductory price that doubles on 1 Jan 2027."
      >
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={PRICES} margin={{ top: 8, right: 8, left: 0, bottom: 40 }} barGap={2}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="model" {...axisProps} interval={0} angle={-30} textAnchor="end" fontSize={11} height={64} />
            <YAxis {...axisProps} scale="log" domain={[0.05, 60]} ticks={[0.1, 1, 10, 50]} tickFormatter={(v) => `$${v}`} allowDataOverflow />
            <Tooltip {...tooltipProps} formatter={(v, n) => [`$${v} / MTok`, n]} />
            <Legend {...legendProps} verticalAlign="top" />
            <Bar dataKey="input" name="input" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
            <Bar dataKey="output" name="output" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>
        Notice the <strong>tiers</strong>: every provider sells a small, cheap, fast model (Haiku, Luna, Flash), a balanced workhorse (Sonnet, Sol), and a
        flagship (Opus/Fable, Astra, Carbon). The cheapest tier is roughly <strong>40–80× cheaper</strong> than the flagship. A classic agent trick is to route
        easy steps to the small model and save the big one for hard thinking.
      </p>
      <CostCalculator />
      <Callout type="pro" title="Hidden multipliers in agent bills">
        <ul>
          <li>
            <strong>History re-sends:</strong> an agent loop re-sends its growing context every step, so input tokens usually dominate. Prompt caching is
            essential.
          </li>
          <li>
            <strong>Thinking tokens</strong> are billed as output.
          </li>
          <li>
            <strong>Tool definitions</strong> and the tool-use system prompt add input tokens to every call.
          </li>
          <li>
            <strong>Discounts:</strong> batch APIs are typically 50% off if you can wait; cache reads are 5–10% of the normal input price.
          </li>
        </ul>
      </Callout>

      <Section id="first-api-call" emoji="🐍">
        Your first API call
      </Section>
      <p>Enough theory. Let’s talk to a model. You need Python 3.10+, an API key from the provider’s console, and two minutes.</p>
      <Steps>
        <Step title="Install the SDK">
          <code>pip install anthropic</code> (and/or <code>pip install openai</code>).
        </Step>
        <Step title="Set your API key as an environment variable">
          <code>export ANTHROPIC_API_KEY="sk-ant-..."</code> — never paste keys into code or commit them to git.
        </Step>
        <Step title="Run the script below">You should see a one-sentence answer, the stop reason, and how many tokens you were billed for.</Step>
      </Steps>
      <CodeTabs
        tabs={[
          {
            label: 'Anthropic (Python)',
            lang: 'python',
            title: 'hello_claude.py',
            code: `import anthropic

client = anthropic.Anthropic()   # reads ANTHROPIC_API_KEY from the environment

response = client.messages.create(
    model="claude-opus-5-5",     # or "claude-sonnet-5-5" / "claude-haiku-5-5" for cheaper + faster
    max_tokens=16000,            # upper limit on the reply (thinking included)
    system="You are a concise, friendly tutor.",
    messages=[
        {"role": "user", "content": "Explain what a token is in one sentence."},
    ],
)

# The reply is a LIST of content blocks (text, thinking, tool_use...). Print the text ones.
for block in response.content:
    if block.type == "text":
        print(block.text)

print("stop reason:", response.stop_reason)   # "end_turn" = it finished naturally
print("tokens in/out:", response.usage.input_tokens, response.usage.output_tokens)`,
          },
          {
            label: 'OpenAI (Python)',
            lang: 'python',
            title: 'hello_openai.py',
            code: `from openai import OpenAI

client = OpenAI()   # reads OPENAI_API_KEY from the environment

# The Responses API is OpenAI's current, agent-friendly endpoint
response = client.responses.create(
    model="gpt-6.2-sol",
    instructions="You are a concise, friendly tutor.",   # = the system prompt
    input="Explain what a token is in one sentence.",
)

print(response.output_text)   # convenience: all text output joined together
print("tokens in/out:", response.usage.input_tokens, response.usage.output_tokens)`,
          },
          {
            label: 'Anthropic (TypeScript)',
            lang: 'typescript',
            title: 'hello_claude.ts',
            code: `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

const response = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 16000,
  system: "You are a concise, friendly tutor.",
  messages: [{ role: "user", content: "Explain what a token is in one sentence." }],
});

for (const block of response.content) {
  if (block.type === "text") console.log(block.text); // narrow the union before reading .text
}
console.log("tokens in/out:", response.usage.input_tokens, response.usage.output_tokens);`,
          },
        ]}
      />
      <p>Look closely at what came back, because every agent you build will inspect these same fields:</p>
      <CompareTable
        columns={['Field', 'What it tells you', 'Why agents care']}
        rows={[
          [<code>content</code>, 'A list of blocks: text, thinking, tool_use…', 'Tool calls arrive as tool_use blocks — the agent loop reads them'],
          [<code>stop_reason</code>, 'Why it stopped: end_turn, max_tokens, tool_use, refusal…', 'tool_use means “run my tool and call me back” — the heartbeat of an agent'],
          [<code>usage</code>, 'Input / output / cached token counts', 'Your cost and budget tracking'],
        ]}
      />
      <Reveal title="Go deeper: what’s the difference between the Anthropic and OpenAI shapes?">
        <p>
          They’re cousins. Anthropic’s <strong>Messages API</strong> takes <code>system</code> + a list of <code>messages</code> and returns a list of content
          blocks. OpenAI’s <strong>Responses API</strong> takes <code>instructions</code> + <code>input</code> (a string or a list of items) and returns a list
          of output items, plus an <code>output_text</code> helper. Both support tools, images, structured output and streaming. Frameworks (and the OpenAI-style
          “chat completions” format many open-source servers mimic) paper over the differences — see <PostLink to="frameworks-landscape" />.
        </p>
      </Reveal>

      <Quiz
        question="Your agent’s 25th step is much more expensive than its 1st, even though the new user input is tiny. Why?"
        options={[
          { text: 'The model gets tired', why: '😄 Models don’t get tired — but good guess for a human!' },
          {
            text: 'The API is stateless, so every step re-sends the whole growing history as input tokens',
            correct: true,
            why: 'Exactly. Step 25 pays for steps 1–24 again. Prompt caching and context trimming are the fixes.',
          },
          { text: 'Providers charge more for later requests', why: 'Pricing is per token, not per request number.' },
        ]}
      />

      <KeyTakeaways
        items={[
          'An LLM is a next-token predictor: it scores every possible next token, picks one, appends it, and repeats.',
          'Assistant models = pre-training on huge text + instruction tuning + preference tuning (RLHF/RLAIF) + RL on checkable tasks. Knowledge freezes at the training cutoff.',
          'Tokens are the unit of everything: ~4 characters of English each. You pay, hit limits and wait in tokens.',
          'The context window (~1M tokens on 2026 frontier models) is the model’s desk — if it isn’t on the desk, the model can’t see it. More isn’t always better (context rot).',
          'Sampling makes outputs vary; temperature/top-p shape it, but modern reasoning models increasingly fix these for you.',
          'Messages have roles (system / user / assistant), and the API is stateless — your app resends history every call.',
          'Reasoning models think before answering (controlled by effort); structured outputs give you guaranteed JSON.',
          'Hallucinations come from plausible-text training + missing information; ground the model with context and tools.',
          'Output tokens cost ~5× input tokens; small models are ~40–80× cheaper than flagships. Route wisely.',
        ]}
      />

      <h3>📚 Further reading</h3>
      <ul>
        <li>
          <a href="https://platform.claude.com/docs/en/about-claude/pricing" target="_blank" rel="noreferrer">Anthropic — Pricing</a> ·{' '}
          <a href="https://developers.openai.com/api/docs/pricing" target="_blank" rel="noreferrer">OpenAI — API pricing</a> ·{' '}
          <a href="https://aistudio.google.com/docs/pricing" target="_blank" rel="noreferrer">Google — Gemini API pricing</a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/context-windows" target="_blank" rel="noreferrer">Anthropic — Context windows</a> and{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/token-counting" target="_blank" rel="noreferrer">Token counting</a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents" target="_blank" rel="noreferrer">
            Anthropic — Effective context engineering for AI agents
          </a>{' '}
          (context rot & the attention budget, Sep 2025)
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/extended-thinking" target="_blank" rel="noreferrer">Anthropic — Extended thinking</a> ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/structured-outputs" target="_blank" rel="noreferrer">Structured outputs</a>
        </li>
        <li>
          <a href="https://openai.com/index/why-language-models-hallucinate/" target="_blank" rel="noreferrer">OpenAI — Why language models hallucinate (2025)</a>
        </li>
        <li>
          <a href="https://www.youtube.com/watch?v=zjkBMFhNj_g" target="_blank" rel="noreferrer">Andrej Karpathy — Intro to Large Language Models (video)</a> and{' '}
          <a href="https://www.youtube.com/watch?v=zduSFxRajkE" target="_blank" rel="noreferrer">Let’s build the GPT Tokenizer</a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2203.02155" target="_blank" rel="noreferrer">Ouyang et al. — Training language models to follow instructions with human feedback (InstructGPT, 2022)</a> ·{' '}
          <a href="https://arxiv.org/abs/2212.08073" target="_blank" rel="noreferrer">Bai et al. — Constitutional AI (2022)</a>
        </li>
      </ul>

      <p>
        <strong>Next up:</strong> now that you know the engine, let’s see what happens when we give it a goal, some tools and a loop —{' '}
        <PostLink to="what-is-an-agent" />.
      </p>
    </>
  )
}
