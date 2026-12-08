import {
  FlowPlayer,
  IsoBlock,
  IsoConnector,
  IsoCylinder,
  IsoDocs,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
  IsoText,
} from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. The context snowball — each step re-sends everything before it          */
/* -------------------------------------------------------------------------- */

export function SnowballScene() {
  const cols = [0, 1, 2, 3, 4, 5]
  const GAP = 1.7
  return (
    <IsoScene unit={40} maxHeight={430} label="Six stacks of blocks that grow taller with each agent step, showing context re-sent on every call">
      <IsoPlatform x={-0.6} y={-0.6} w={cols.length * GAP + 0.5} d={2.2} />
      <IsoText x={-0.3} y={1.45} z={0.25} text="ONE AGENT RUN →" size={12} color="#b9ae9c" />
      {cols.map((i) => {
        const x = i * GAP
        const hist = 0.32 * i
        let z = 0.25
        const tools = <IsoBlock key={`t${i}`} x={x} y={0} z={z} h={0.3} color="yellow" label={`Step ${i + 1}`} />
        z += 0.3
        const sys = <IsoBlock key={`s${i}`} x={x} y={0} z={z} h={0.3} color="violet" labelPos="none" />
        z += 0.3
        const h = hist > 0 ? <IsoBlock key={`h${i}`} x={x} y={0} z={z} h={hist} color="blue" labelPos="none" /> : null
        z += hist
        const fresh = <IsoBlock key={`f${i}`} x={x} y={0} z={z} h={0.32} color="orange" labelPos="none" />
        return [tools, sys, h, fresh]
      })}
      <IsoLabel x={5 * GAP + 0.5} y={0.5} z={3.6} text="36k tokens" sub="sent on step 12" variant="dark" />
      <IsoLabel x={0.5} y={0.5} z={1.75} text="8.5k" sub="step 1" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Prompt caching, step by step                                            */
/* -------------------------------------------------------------------------- */

const cacheSteps = [
  {
    title: 'Request 1: the model reads the whole prompt',
    body: 'Tools (yellow), system prompt (violet), history (blue) and the new message (orange) all get processed from scratch. You pay full input price — plus a small premium (1.25× on Anthropic for the 5-minute cache) to save the work.',
    active: ['tools', 'sys', 'hist', 'msg', 'p1', 'llm'],
  },
  {
    title: 'The prefix’s “thinking state” is saved',
    body: 'The provider stores the model’s internal key/value state for the prefix up to your cache breakpoint. Think: a bookmark of everything the model already understood.',
    active: ['cache', 'p2', 'tools', 'sys', 'hist'],
  },
  {
    title: 'Request 2: same prefix → cache hit',
    body: 'Next step, the prefix is byte-for-byte identical. The model loads the saved state instead of recomputing it. Those tokens cost ~0.1× (0.05× on Claude Opus 5.5 / Sonnet 5.5) and arrive faster. Only the new message is fresh work.',
    active: ['cache', 'p3', 'msg', 'llm'],
  },
  {
    title: 'Oops: a timestamp in the system prompt',
    body: 'Caching is a prefix match. Change ONE byte early on (a date, a random ID, re-ordered tools) and everything after that point is a miss. Keep stable stuff first, volatile stuff last.',
    active: ['oops', 'sys'],
  },
  {
    title: 'Idle too long → evicted',
    body: 'Entries live for a TTL (5 minutes by default on Anthropic, refreshed on every hit; a 1-hour option costs 2× to write). OpenAI’s newer models default to 30 minutes, with a 12-hour option. After that, you pay to write again.',
    active: ['cache', 'clock'],
  },
]

export function CachingFlow() {
  return (
    <FlowPlayer title="How prompt caching works" steps={cacheSteps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={42} maxHeight={400} label="A prompt stack, a cache store and the model">
          <IsoPlatform x={-2} y={-2.8} w={13.4} d={7.4} />
          {/* the prompt stack */}
          <IsoBlock x={0.6} y={0.8} z={0.25} w={1.4} d={1.4} h={0.45} color="yellow" label="Prompt" sublabel="tools · system · history · msg" active={isActive('tools')} dim={isDim('tools')} />
          <IsoBlock x={0.6} y={0.8} z={0.7} w={1.4} d={1.4} h={0.45} color="violet" labelPos="none" active={isActive('sys')} dim={isDim('sys')} />
          <IsoBlock x={0.6} y={0.8} z={1.15} w={1.4} d={1.4} h={0.7} color="blue" labelPos="none" active={isActive('hist')} dim={isDim('hist')} />
          <IsoBlock x={0.6} y={0.8} z={1.85} w={1.4} d={1.4} h={0.35} color="orange" labelPos="none" icon="💬" active={isActive('msg')} dim={isDim('msg')} />
          {/* the oops block, in front of the stack */}
          <IsoBlock x={-1.5} y={3.4} z={0.25} w={0.8} d={0.8} h={0.5} color="red" icon="⏰" label="now()" sublabel="in system prompt" active={isActive('oops')} dim={isDim('oops')} />
          {/* cache, behind the main path */}
          <IsoCylinder x={5.6} y={-1.5} z={0.25} r={0.7} h={1.1} rings={2} color="aqua" icon="🗂️" label="KV cache" sublabel="prefix → saved state" labelPos="top" active={isActive('cache')} dim={isDim('cache')} />
          <IsoBlock x={7.8} y={-2.5} z={0.25} w={0.7} d={0.7} h={0.5} color="white" icon="⏳" label="TTL" labelPos="top" active={isActive('clock')} dim={isDim('clock')} />
          {/* model */}
          <IsoOrb x={10} y={1.5} z={0.8} r={0.75} icon="🧠" label="LLM" active={isActive('llm')} dim={isDim('llm')} />
          <IsoConnector from={[2.1, 1.5, 0.9]} to={[9.2, 1.5, 1.2]} color="orange" label="full prompt" active={isActive('p1')} dim={isDim('p1')} />
          <IsoConnector from={[2.1, 1.0, 1.0]} to={[4.9, -1.5, 0.8]} color="aqua" label="write" active={isActive('p2')} dim={isDim('p2')} />
          <IsoConnector from={[6.3, -1.5, 0.8]} to={[9.6, 0.9, 1.3]} color="green" label="read" active={isActive('p3')} dim={isDim('p3')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Routing / cascade                                                       */
/* -------------------------------------------------------------------------- */

const cascadeSteps = [
  { title: 'A request comes in', body: '“What are your opening hours?” — or maybe “Refactor this 2,000-line module.” Very different difficulty.', active: ['user', 'c0'] },
  {
    title: 'The router decides',
    body: 'A cheap classifier (rules, embeddings, or a tiny model) guesses difficulty. Easy → small model. Clearly hard → big model straight away.',
    active: ['router', 'c1', 'c3'],
  },
  { title: 'Small model tries first', body: 'Most traffic is easy. The small model costs ~20–40× less per token than the flagship and answers faster.', active: ['small', 'c1'] },
  {
    title: 'A check gates the answer',
    body: 'A verifier (schema validation, unit tests, a confidence score, or an LLM judge) decides if the answer is good enough.',
    active: ['check', 'c2'],
  },
  { title: 'Escalate only when needed', body: 'If the check fails, the same request goes to the big model. You pay twice for those — so this only wins when most requests pass at step 3.', active: ['big', 'c4'] },
]

export function CascadeFlow() {
  return (
    <FlowPlayer title="A model cascade: small first, escalate on doubt" steps={cascadeSteps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={42} maxHeight={400} label="A router sends requests to a small model with a checker, escalating to a big model">
          <IsoPlatform x={-1.2} y={-3.6} w={8.8} d={9} />
          <IsoPerson x={-0.3} y={4.3} z={0.25} label="Request" active={isActive('user')} dim={isDim('user')} />
          <IsoBlock x={1.13} y={2.87} z={0.25} w={1.1} d={1.1} h={0.8} color="yellow" icon="🔀" label="Router" active={isActive('router')} dim={isDim('router')} />
          <IsoOrb x={1.42} y={-1.82} z={0.5} r={0.45} color="green" icon="🐇" label="Small model" sublabel="Haiku-class" active={isActive('small')} dim={isDim('small')} />
          <IsoBlock x={4.06} y={-2.86} z={0.25} w={0.9} d={0.9} h={0.7} color="aqua" icon="✅" label="Check" labelPos="top" active={isActive('check')} dim={isDim('check')} />
          <IsoOrb x={6.52} y={2.48} z={0.5} r={0.7} color="violet" icon="🧠" label="Big model" sublabel="Opus-class" active={isActive('big')} dim={isDim('big')} />
          <IsoConnector from={[0.1, 4.2, 0.7]} to={[1.13, 3.5, 0.7]} color="orange" active={isActive('c0')} dim={isDim('c0')} />
          <IsoConnector from={[1.7, 2.87, 0.8]} to={[1.42, -1.3, 0.9]} color="green" label="easy" active={isActive('c1')} dim={isDim('c1')} />
          <IsoConnector from={[1.9, -1.82, 0.9]} to={[4.06, -2.4, 0.6]} color="aqua" active={isActive('c2')} dim={isDim('c2')} />
          <IsoConnector from={[2.23, 3.4, 0.7]} to={[5.8, 2.6, 1.0]} color="violet" label="hard" active={isActive('c3')} dim={isDim('c3')} />
          <IsoConnector from={[4.5, -1.96, 0.6]} to={[6.4, 1.8, 1.0]} color="red" label="fail → escalate" active={isActive('c4')} dim={isDim('c4')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Batch API conveyor                                                      */
/* -------------------------------------------------------------------------- */

export function BatchScene() {
  return (
    <IsoScene unit={40} maxHeight={340} label="Thousands of requests uploaded as one batch, processed within 24 hours at half price">
      <IsoPlatform x={-0.6} y={0} w={12.4} d={3} />
      <IsoDocs x={0} y={1} z={0.25} count={5} label="10,000 requests" sublabel="one API call" />
      <IsoBlock x={3.3} y={0.9} z={0.25} w={2.2} d={1.2} h={0.35} color="slate" topText="QUEUE" label="Batch job" sublabel="≤ 24h, usually faster" />
      <IsoServer x={7.3} y={1} z={0.25} s={1} units={3} label="Spare capacity" />
      <IsoDocs x={10.4} y={1} z={0.25} count={5} color="green" label="Results" sublabel="keyed by custom_id" />
      <IsoConnector from={[1, 1.5, 0.5]} to={[3.3, 1.5, 0.5]} color="blue" packets={3} duration={1.6} />
      <IsoConnector from={[5.5, 1.5, 0.5]} to={[7.3, 1.5, 0.6]} color="blue" packets={2} duration={1.6} />
      <IsoConnector from={[8.3, 1.5, 0.6]} to={[10.4, 1.5, 0.5]} color="green" packets={2} duration={1.6} />
      <IsoLabel x={6.4} y={1.5} z={3.2} text="−50% on every token" variant="dark" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. Lazy tool loading — tool search + defer_loading                         */
/* -------------------------------------------------------------------------- */

const toolSearchSteps = [
  {
    title: 'Eager loading: every schema, every call',
    body: 'Five MCP servers × ~16 tools each = 80 tool definitions. Without tool search, all of them ride along in the prompt on every single step (~55k tokens in Anthropic’s example), even when the task needs two of them.',
    active: ['catalog', 'load', 'ctx', 'tools'],
  },
  {
    title: 'Deferred loading: only the search tool + a few hot tools',
    body: 'Mark the rarely used tools defer_loading: true. You still send every definition in the request, but only the search tool and your 3–5 most-used tools enter the model’s context. The rest wait in the catalog.',
    active: ['ctx', 'tools', 'search'],
  },
  {
    title: 'The model searches the catalog',
    body: 'When it needs something it doesn’t have, the model calls the tool search tool with a regex or a plain-English query (“github pull request”). The search runs server-side over names, descriptions and argument names.',
    active: ['llm', 'q', 'search'],
  },
  {
    title: 'A handful of matches come back',
    body: 'The search returns tool_reference blocks — up to 5 by default. Good names and namespacing (github_*, slack_*) make this step reliable.',
    active: ['search', 'm', 'found'],
  },
  {
    title: 'Only those schemas are appended',
    body: 'The API expands the references into full definitions inline in the conversation. They are APPENDED, not swapped into the tool list, so the cached prefix survives. Context grows by ~3 schemas instead of 80.',
    active: ['found', 'load', 'ctx', 'tools'],
  },
  {
    title: 'The model calls the tool it found',
    body: 'From here it’s ordinary tool use. Later turns can reuse discovered tools without searching again.',
    active: ['llm', 'p1', 'found'],
  },
]

export function ToolSearchFlow() {
  return (
    <FlowPlayer title="Lazy-loading tools with tool search" steps={toolSearchSteps}>
      {({ isActive, isDim, step }) => {
        const toolsH = step === 0 ? 1.7 : step >= 4 ? 0.6 : 0.35
        const ctxSub = step === 0 ? '~58k tokens / call' : step >= 4 ? '~7k tokens' : '~4k tokens'
        const loadLabel = step === 0 ? 'all 80 schemas' : step >= 4 ? '+3 appended' : undefined
        const cat: [number, number][] = []
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cat.push([8 + i * 0.9, 2.2 + j * 0.9])
        const foundIdx = new Set([1, 4, 5])
        return (
          <IsoScene unit={40} maxHeight={430} label="A context window, a model, a tool search tool and a catalog of deferred tools">
            <IsoPlatform x={-1.2} y={-3} w={13.6} d={8.4} />
            {/* context window stack */}
            <IsoBlock x={0} y={2} z={0.25} w={1.6} d={1.6} h={0.4} color="violet" label="Context window" sublabel={ctxSub} active={isActive('ctx')} dim={isDim('ctx')} />
            <IsoBlock x={0} y={2} z={0.65} w={1.6} d={1.6} h={toolsH} color="yellow" labelPos="none" active={isActive('tools')} dim={isDim('tools')} />
            <IsoBlock x={0} y={2} z={0.65 + toolsH} w={1.6} d={1.6} h={0.45} color="blue" labelPos="none" icon="💬" dim={isDim('ctx')} />
            {/* model */}
            <IsoOrb x={4.2} y={-1.6} z={0.9} r={0.7} icon="🧠" label="LLM" active={isActive('llm')} dim={isDim('llm')} />
            {/* search tool */}
            <IsoBlock x={10.8} y={-1.4} z={0.25} w={0.9} d={0.9} h={0.7} color="aqua" icon="🔎" label="tool_search" sublabel="server-side" active={isActive('search')} dim={isDim('search')} />
            {/* catalog of deferred tools */}
            {cat.map(([cx, cy], k) => (
              <IsoBlock
                key={k}
                x={cx}
                y={cy}
                z={0.25}
                w={0.6}
                d={0.6}
                h={0.35}
                color={foundIdx.has(k) && step >= 3 ? 'green' : 'slate'}
                labelPos="none"
                active={foundIdx.has(k) ? isActive('found') : isActive('catalog')}
                dim={foundIdx.has(k) ? isDim('found') && isDim('catalog') : isDim('catalog')}
              />
            ))}
            <IsoLabel x={9.9} y={5} z={0.9} text="Tool catalog" sub="80 deferred tools" />
            <IsoConnector from={[8, 3, 0.5]} to={[1.6, 2.8, 1]} color={step === 0 ? 'orange' : 'green'} label={loadLabel} active={isActive('load')} dim={isDim('load')} />
            <IsoConnector from={[1.4, 2, 1.2]} to={[3.6, -1.4, 1.0]} color="blue" active={isActive('p1')} dim={isDim('p1')} />
            <IsoConnector from={[4.9, -1.7, 1.0]} to={[10.8, -1.0, 0.6]} color="aqua" label="“github pull request”" active={isActive('q')} dim={isDim('q')} />
            <IsoConnector from={[11.2, -0.5, 0.5]} to={[9.9, 2.2, 0.45]} color="green" label="3 matches" active={isActive('m')} dim={isDim('m')} />
          </IsoScene>
        )
      }}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  6. Layers of spend protection                                              */
/* -------------------------------------------------------------------------- */

export function BudgetLayersScene() {
  return (
    <IsoScene unit={40} maxHeight={360} label="Four layers of spend protection, from a single call up to the whole workspace">
      <IsoPlatform x={-0.8} y={-0.8} w={14.2} d={2.8} />
      <IsoBlock x={0} y={0} z={0.25} w={0.8} d={0.8} h={0.5} color="yellow" icon="✂️" label="Per call" sublabel="max_tokens · effort" />
      <IsoBlock x={3.4} y={-0.15} z={0.25} w={1.1} d={1.1} h={0.85} color="orange" icon="👣" label="Per run" sublabel="step cap · $ cap · loop detector" />
      <IsoBlock x={7.1} y={-0.3} z={0.25} w={1.4} d={1.4} h={1.2} color="pink" icon="🏢" label="Per tenant / feature" sublabel="daily quota · rate limit" />
      <IsoBlock x={11.2} y={-0.45} z={0.25} w={1.7} d={1.7} h={1.6} color="red" icon="🛑" label="Workspace" sublabel="spend limit · kill switch" />
      <IsoConnector from={[0.8, 0.4, 0.5]} to={[3.4, 0.4, 0.6]} color="slate" />
      <IsoConnector from={[4.5, 0.4, 0.6]} to={[7.1, 0.4, 0.7]} color="slate" />
      <IsoConnector from={[8.5, 0.4, 0.7]} to={[11.2, 0.4, 0.8]} color="slate" />
    </IsoScene>
  )
}
