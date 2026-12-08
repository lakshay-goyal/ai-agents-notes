import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge,
  CardGrid,
  ChartCard,
  ChatTrace,
  CodeBlock,
  CodeTabs,
  CompareTable,
  Callout,
  Figure,
  FlowPlayer,
  InfoCard,
  IsoAgent,
  IsoBlock,
  IsoCloud,
  IsoConnector,
  IsoCylinder,
  IsoDatabase,
  IsoDocs,
  IsoGrid,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
  IsoText,
  KeyTakeaways,
  BestPractices,
  Lead,
  Pipeline,
  Quiz,
  Reveal,
  SERIES,
  Section,
  StatRow,
  Step,
  Steps,
  Tabs,
  Term,
  axisProps,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'

const latency = [
  { step: 'Plan', p50: 0.8, p95: 1.9 },
  { step: 'Search', p50: 1.2, p95: 3.1 },
  { step: 'Read', p50: 0.6, p95: 1.4 },
  { step: 'Answer', p50: 1.5, p95: 2.7 },
]

/** Living reference of every building block. Visit /#/kit */
export default function KitPage() {
  return (
    <div className="mx-auto max-w-[760px] px-5 pt-10">
      <h1 className="font-display text-5xl font-semibold text-ink">Component kit 🧰</h1>
      <p className="mt-3 text-muted">Every building block used by the chapters, rendered live.</p>
      <article className="prose-blog mt-8">
        <Lead>This is a Lead paragraph — the friendly opening of a post that tells you what you’ll learn.</Lead>
        <p>
          Normal prose with <strong>bold</strong>, <code>inline code</code>, a <a href="#">link</a>, and some jargon like a{' '}
          <Term tip="The maximum amount of text (in tokens) the model can look at in one go.">context window</Term>. Badges: <Badge>new</Badge> <Badge color="green">stable</Badge>{' '}
          <Badge color="red">risky</Badge>
        </p>

        <Section id="iso" emoji="🧊">
          Isometric scenes
        </Section>
        <Figure caption="IsoScene auto-fits and depth-sorts its children. Every primitive & preset is shown here." wide>
          <IsoScene unit={44} maxHeight={480}>
            <IsoGrid x={-1} y={-1} cols={11} rows={8} />
            <IsoPlatform x={0} y={0} w={9} d={6} />
            <IsoText x={0.3} y={5.7} z={0.25} text="PLATFORM + ISOTEXT" size={12} color="#b9ae9c" />
            <IsoConnector from={[1.5, 1.5, 0.8]} to={[4, 1.5, 0.8]} color="blue" label="request" />
            <IsoConnector from={[4.5, 2, 0.5]} to={[4.5, 4.4, 0.5]} color="aqua" bidirectional arrow={false} />
            <IsoConnector from={[5, 1.5, 0.5]} to={[7.4, 3.5, 0.5]} route="elbow-x" color="orange" packets={2} />
            <IsoBlock x={1} y={1} z={0.25} label="IsoBlock" icon="🧱" color="violet" />
            <IsoBlock x={4} y={1} z={0.25} label="active" sublabel="highlighted" icon="⚡" color="blue" active />
            <IsoBlock x={2} y={3} z={0.25} w={1.6} d={1} h={0.5} label="topText" topText="TOOLS" color="yellow" />
            <IsoCylinder x={4.5} y={4.8} z={0.25} label="IsoCylinder" color="pink" />
            <IsoDatabase x={6.6} y={4.8} z={0.25} label="IsoDatabase" />
            <IsoAgent x={7} y={3} z={0.25} label="IsoAgent" float />
            <IsoServer x={7.2} y={0.4} z={0.25} s={0.9} label="IsoServer" labelPos="top" />
            <IsoPerson x={0.8} y={5} z={0.25} label="IsoPerson" />
            <IsoDocs x={2.3} y={4.6} z={0.25} label="IsoDocs" />
            <IsoOrb x={-1.5} y={2} z={0.6} label="IsoOrb" icon="🧠" />
            <IsoCloud x={10} y={0} z={2.2} label="IsoCloud" icon="☁️" />
            <IsoBlock x={6} y={-1.8} z={0} glass h={1.4} label="glass" color="blue" />
            <IsoLabel x={4.5} y={1.5} z={2.6} text="IsoLabel (dark)" variant="dark" />
          </IsoScene>
        </Figure>

        <Section id="flow" emoji="▶️">
          FlowPlayer
        </Section>
        <FlowPlayer
          title="The agent loop"
          steps={[
            { title: 'User asks a question', body: 'The request arrives at the agent.', active: ['user'] },
            { title: 'The LLM decides', body: 'The model reads the context and picks a tool.', active: ['llm'] },
            { title: 'Tool runs', body: 'Your code executes the tool and returns a result.', active: ['tool'] },
            { title: 'Answer', body: 'The LLM writes the final answer.', active: ['llm', 'user'] },
          ]}
        >
          {({ isActive, isDim }) => (
            <IsoScene maxHeight={300}>
              <IsoPlatform x={0} y={0} w={7} d={3} />
              <IsoConnector from={[1.5, 1.5, 0.6]} to={[3, 1.5, 0.6]} color="orange" dim={isDim('user') && isDim('llm')} active={isActive('user')} />
              <IsoConnector from={[4.2, 1.5, 0.6]} to={[5.5, 1.5, 0.6]} color="blue" dim={isDim('tool')} active={isActive('tool')} />
              <IsoPerson x={1} y={1.5} z={0.25} label="User" active={isActive('user')} dim={isDim('user')} />
              <IsoOrb x={3.6} y={1.5} z={0.6} label="LLM" icon="🧠" active={isActive('llm')} dim={isDim('llm')} />
              <IsoBlock x={5.6} y={1} z={0.25} label="Tool" icon="🛠️" color="blue" active={isActive('tool')} dim={isDim('tool')} />
            </IsoScene>
          )}
        </FlowPlayer>

        <Section id="trace" emoji="💬">
          ChatTrace
        </Section>
        <ChatTrace
          title="Agent trace: weather question"
          messages={[
            { role: 'system', content: 'You are a helpful assistant with a get_weather tool.' },
            { role: 'user', content: 'Should I take an umbrella in Delhi today?' },
            { role: 'thought', content: 'I need the current forecast for Delhi.' },
            { role: 'tool_call', name: 'get_weather', content: '{ "city": "Delhi" }', meta: '120 ms' },
            { role: 'tool_result', name: 'get_weather', content: '{ "rain_chance": 0.7, "temp_c": 24 }' },
            { role: 'guardrail', content: 'Output check passed ✓' },
            { role: 'final', content: 'Yes — there is a 70% chance of rain. Take the umbrella! ☔' },
          ]}
        />

        <Section id="pipeline" emoji="➡️">
          Pipeline
        </Section>
        <Pipeline
          stages={[
            { icon: '📥', title: 'Input', desc: 'User message', color: 'orange', detail: 'Anything the user sends.' },
            { icon: '🧠', title: 'Reason', desc: 'LLM picks next step', color: 'violet' },
            { icon: '🛠️', title: 'Act', desc: 'Call a tool', color: 'blue' },
            { icon: '✅', title: 'Respond', desc: 'Final answer', color: 'green' },
          ]}
          caption="Click a stage to see its detail."
        />

        <Section id="callouts" emoji="💡">
          Callouts
        </Section>
        <Callout type="eli5">An agent is like a helpful robot that can use tools.</Callout>
        <Callout type="analogy">Think of the LLM as a chef and tools as kitchen appliances.</Callout>
        <Callout type="tip">
          <p>Start simple: set <code>max_steps=10</code>, give it a <strong>single</strong> tool, and <a href="#">read the docs</a>.</p>
          <ul>
            <li>one model</li>
            <li>one tool</li>
          </ul>
        </Callout>
        <Callout type="warn">Agents can loop forever — always set a max step count.</Callout>
        <Callout type="danger">Never give an agent your production database password.</Callout>
        <Callout type="pro">Log every tool call with its inputs and outputs.</Callout>
        <Callout type="research" title="Anthropic — Building effective agents (2024)">Workflows vs agents distinction.</Callout>
        <Callout type="info">FYI.</Callout>

        <Section id="code" emoji="💻">
          Code
        </Section>
        <CodeBlock
          title="agent.py"
          highlight={[4, 5]}
          code={`
from anthropic import Anthropic

client = Anthropic()
resp = client.messages.create(model="claude-sonnet-5-5", max_tokens=512,
    messages=[{"role": "user", "content": "Hi"}])
print(resp.content[0].text)
`}
          caption="Highlighted lines show the actual API call."
        />
        <CodeTabs
          tabs={[
            { label: 'Python', lang: 'python', code: 'print("hello")' },
            { label: 'TypeScript', lang: 'typescript', code: 'console.log("hello")' },
            { label: 'Terminal', lang: 'bash', code: 'docker compose up -d --build\ncurl -s localhost:8000/health' },
            { label: 'Dockerfile', lang: 'docker', code: 'FROM python:3.13-slim\nCOPY . /app\nCMD ["uvicorn", "app:api"]' },
          ]}
        />

        <Section id="layout" emoji="🧩">
          Cards, tables, steps
        </Section>
        <CardGrid cols={3}>
          <InfoCard icon="🧠" title="Model" color="accent">The brain that reasons.</InfoCard>
          <InfoCard icon="🛠️" title="Tools" color="blue">Hands to act in the world.</InfoCard>
          <InfoCard icon="🗄️" title="Memory" color="aqua">What it remembers.</InfoCard>
        </CardGrid>
        <CompareTable
          columns={['', 'Workflow', 'Agent']}
          highlightCol={2}
          rows={[
            ['Who decides the steps?', 'You (code)', 'The LLM'],
            ['Predictability', 'High', 'Lower'],
          ]}
        />
        <Steps>
          <Step title="Install the SDK">Run <code>pip install anthropic</code>.</Step>
          <Step title="Set your API key">Put it in an environment variable.</Step>
          <Step title="Write the loop" />
        </Steps>
        <StatRow
          stats={[
            { value: '72%', label: 'task success', hint: 'on our eval set' },
            { value: '1.8s', label: 'p50 latency' },
            { value: '$0.004', label: 'cost / run' },
            { value: '0', label: 'injections passed' },
          ]}
        />
        <Tabs tabs={[{ label: 'Offline', content: <p>Run before shipping.</p> }, { label: 'Online', content: <p>Run on live traffic.</p> }]} />
        <Reveal title="Go deeper: why does this work?">
          <p>Hidden extra detail for curious readers.</p>
        </Reveal>

        <Section id="charts" emoji="📊">
          Charts
        </Section>
        <ChartCard title="Latency per agent step" subtitle="seconds, p50 vs p95">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={latency} barGap={2}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="step" {...axisProps} />
              <YAxis {...axisProps} />
              <Tooltip {...tooltipProps} />
              <Legend {...legendProps} />
              <Bar dataKey="p50" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
              <Bar dataKey="p95" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Eval score over versions">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={[{ v: 'v1', s: 52 }, { v: 'v2', s: 61 }, { v: 'v3', s: 70 }, { v: 'v4', s: 78 }]}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="v" {...axisProps} />
              <YAxis {...axisProps} domain={[0, 100]} />
              <Tooltip {...tooltipProps} />
              <Line dataKey="s" name="score" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <Quiz
          question="Who decides the next step in an agent?"
          options={[
            { text: 'A hard-coded if/else chain', why: 'That is a workflow.' },
            { text: 'The LLM itself, based on what it observes', correct: true, why: 'Exactly — that is what makes it an agent.' },
            { text: 'The user, every single step' },
          ]}
        />
        <KeyTakeaways items={['Agents = LLM + tools + loop.', 'Start simple.', 'Evaluate everything.']} />
        <BestPractices
          groups={[
            { label: 'Tools', icon: '🛠️', items: [
              { level: 'must', title: 'Validate every tool input', detail: 'Treat model-generated arguments as untrusted user input.' },
              { level: 'do', title: 'Lazy-load big toolsets', detail: <>Defer rarely used tools behind a <code>tool_search</code> tool.</> },
              { level: 'avoid', title: 'Dumping 100 tool schemas into every request', detail: 'It burns tokens and hurts tool-choice accuracy.' },
            ] },
          ]}
        />
      </article>
    </div>
  )
}
