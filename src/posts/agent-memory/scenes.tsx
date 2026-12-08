import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  ChartCard,
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoConnector,
  IsoDatabase,
  IsoDocs,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
  IsoText,
  SERIES,
  axisProps,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. RAG = reading a library · Memory = writing your own notebook            */
/* -------------------------------------------------------------------------- */
export function LibraryVsNotebook() {
  return (
    <IsoScene
      unit={36}
      maxHeight={400}
      label="Left: an agent reading from a document library through a read-only pipe (RAG). Right: an agent talking to a user and reading and writing its own notebook (memory)."
    >
      {/* RAG side (left of screen) */}
      <IsoPlatform x={0} y={6} w={5.6} d={5.6} color="#e6eefb" />
      <IsoLabel x={2.8} y={8.8} z={3.1} text="📚 RAG: read a library" variant="dark" />
      <IsoDocs x={0.8} y={9.8} z={0.25} count={5} label="Docs, wiki, PDFs" sublabel="written by humans" />
      <IsoDatabase x={1.0} y={6.9} z={0.25} color="blue" label="Search index" sublabel="built by a pipeline" />
      <IsoAgent x={4.0} y={8.4} z={0.25} label="Agent reads" sublabel="never edits the library" />
      <IsoConnector from={[1.4, 10.0, 0.5]} to={[1.5, 8.2, 0.5]} color="blue" packets={1} />
      <IsoConnector from={[2.0, 7.4, 0.6]} to={[4.1, 8.6, 0.7]} color="blue" packets={2} />

      {/* Memory side (right of screen) */}
      <IsoPlatform x={7} y={0} w={5.6} d={5.6} color="#e3f4ee" />
      <IsoLabel x={9.8} y={2.8} z={3.1} text="📓 Memory: write a notebook" variant="dark" />
      <IsoPerson x={7.7} y={3.9} z={0.25} label="User" sublabel="“I’m vegetarian now”" />
      <IsoAgent x={9.2} y={2.6} z={0.25} color="aqua" label="Agent writes & reads" />
      <IsoBlock x={11.4} y={0.4} z={0.25} w={1.1} d={1.4} h={0.35} color="yellow" icon="📓" label="Its own notebook" sublabel="facts · episodes · lessons" labelPos="top" />
      <IsoConnector from={[8.1, 4.0, 0.7]} to={[9.3, 3.1, 0.7]} color="orange" packets={1} bidirectional />
      <IsoConnector from={[9.8, 2.7, 0.7]} to={[11.4, 1.2, 0.5]} color="green" packets={2} bidirectional />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. CoALA: working memory (the window) fed by three long-term stores        */
/* -------------------------------------------------------------------------- */
export function CoalaScene() {
  return (
    <IsoScene
      unit={36}
      maxHeight={480}
      label="Back row: three long-term stores (procedural, episodic, semantic). Front row: the context window split into instructions, scratchpad, recent turns and recalled memories. Arrows show long-term memory being loaded into the window."
    >
      <IsoPlatform x={0} y={0} w={13} d={9} />
      <IsoLabel x={0.3} y={0.3} z={2.0} text="Long-term memory" sub="persists across sessions" variant="dark" />
      {/* long-term stores (back) */}
      <IsoBlock x={1.4} y={1} z={0.25} w={1.3} d={1.3} h={0.7} color="pink" icon="📜" label="Procedural" sublabel="how to act: prompts, skills" />
      <IsoDocs x={5.9} y={1.1} z={0.25} count={5} label="Episodic" sublabel="what happened: past runs" />
      <IsoDatabase x={10.2} y={1.1} z={0.25} label="Semantic" sublabel="what is true: facts, prefs" />

      {/* working memory (front) */}
      <IsoPlatform x={0.6} y={5.4} w={11.8} d={2.8} z={0.25} h={0.15} color="#ece6fb" />
      <IsoLabel x={0.2} y={9.6} z={0.2} text="Working memory" sub="the context window · this call only" variant="dark" />
      <IsoBlock x={1.2} y={5.9} z={0.4} w={2} d={1.4} h={0.5} color="pink" icon="🧾" label="Instructions" />
      <IsoBlock x={4.1} y={5.9} z={0.4} w={2} d={1.4} h={0.5} color="violet" icon="📝" label="Scratchpad / state" />
      <IsoBlock x={7} y={5.9} z={0.4} w={2} d={1.4} h={0.5} color="blue" icon="💬" label="Recent turns" />
      <IsoBlock x={9.9} y={5.9} z={0.4} w={2} d={1.4} h={0.5} glass color="aqua" icon="🔁" label="Recalled memories" />

      <IsoConnector from={[2.0, 2.4, 0.6]} to={[2.2, 5.9, 0.7]} color="pink" packets={1} />
      <IsoConnector from={[6.5, 2.4, 0.5]} to={[10.4, 5.9, 0.7]} color="yellow" packets={1} />
      <IsoConnector from={[10.7, 2.4, 0.5]} to={[10.9, 5.9, 0.7]} color="aqua" packets={2} />
      <IsoConnector from={[5.1, 5.9, 0.8]} to={[6.2, 2.5, 0.8]} color="violet" packets={1} dashed />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Write path + read path, step by step                                    */
/* -------------------------------------------------------------------------- */
export function MemoryLifecycleFlow() {
  return (
    <FlowPlayer
      title="A memory’s life: written in the background, recalled on the hot path"
      steps={[
        {
          title: 'A conversation happens',
          body: 'The user and agent chat as normal. Nothing is written to long-term memory yet, so there is no extra latency on the hot path.',
          active: ['user', 'agent', 'c1'],
        },
        {
          title: 'Session ends → enqueue the transcript',
          body: 'When the session closes (or goes idle for ~10–30 minutes) the transcript is pushed onto a queue together with the user’s scope (org + user id) and a conversation id.',
          active: ['agent', 'transcript', 'c2'],
        },
        {
          title: 'Worker picks it up',
          body: 'A background worker dequeues the job. Debounce here: if the user comes back in 2 minutes you don’t want to extract the same conversation twice.',
          active: ['transcript', 'worker', 'c3'],
        },
        {
          title: 'Extract candidate facts',
          body: 'A small, cheap model (e.g. claude-haiku-5-5) reads the transcript with an extraction prompt and returns structured facts: text, kind, importance.',
          active: ['worker', 'llm', 'c4'],
        },
        {
          title: 'Consolidate: ADD / UPDATE / DELETE / NOOP',
          body: 'For each fact, fetch similar existing memories in the same scope and let the model decide: new, refine, contradict, or already known. Superseded rows get a valid_to timestamp instead of vanishing.',
          active: ['llm', 'store', 'c5'],
        },
        {
          title: 'Nightly: decay, TTL, reflection',
          body: 'A scheduled job expires stale low-importance episodes, purges long-superseded rows, and (optionally) reflects: it rolls many episodes up into a higher-level insight.',
          active: ['sweep', 'store', 'c6'],
        },
        {
          title: 'Next session: inject the profile',
          body: 'A tiny, always-relevant profile (name, role, language, hard constraints) is loaded into the system prompt on every turn. Cheap and cache-friendly.',
          active: ['store', 'profile', 'agent', 'r1', 'r2'],
        },
        {
          title: 'On demand: search memory',
          body: 'For everything else the agent (or your code) searches memory with the current message. Results are scored by relevance + recency + importance, filtered by scope, and the top few are added to the context.',
          active: ['agent', 'scorer', 'store', 'r3', 'r4'],
        },
        {
          title: 'Answer and stay correctable',
          body: 'The agent answers using what it remembers, and the user can ask “what do you remember about me?” and edit or delete any memory. That feedback flows back into the write path.',
          active: ['user', 'agent', 'c1'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={34} maxHeight={470} label="Write path along the back: transcript, worker, extractor model, memory store, nightly sweeper. Read path along the front: user, agent, recall scorer, profile block.">
          <IsoPlatform x={0} y={0} w={14} d={9.6} />
          <IsoText x={0.4} y={0.5} z={0.25} text="WRITE PATH · BACKGROUND" size={10.5} color="#b9ae9c" />
          <IsoText x={0.4} y={9.4} z={0.25} text="READ PATH · HOT PATH" size={10.5} color="#b9ae9c" />

          {/* write path (back) */}
          <IsoDocs x={0.9} y={2.2} z={0.25} count={4} label="Transcript" active={isActive('transcript')} dim={isDim('transcript')} />
          <IsoServer x={4.2} y={1.2} z={0.25} units={3} label="Queue worker" active={isActive('worker')} dim={isDim('worker')} />
          <IsoOrb x={7.6} y={1.6} z={0.6} r={0.5} icon="🧪" label="Extractor" sublabel="claude-haiku-5-5" active={isActive('llm')} dim={isDim('llm')} />
          <IsoDatabase x={10.8} y={2} z={0.25} label="Memory store" sublabel="scoped · timestamped" active={isActive('store')} dim={isDim('store')} />
          <IsoBlock x={12.6} y={0.5} z={0.25} w={1} d={1} h={0.6} color="slate" icon="🌙" label="Nightly sweep" labelPos="top" active={isActive('sweep')} dim={isDim('sweep')} />

          {/* read path (front) */}
          <IsoPerson x={0.9} y={7.6} z={0.25} label="User" active={isActive('user')} dim={isDim('user')} />
          <IsoAgent x={3.6} y={6.4} z={0.25} label="Agent" active={isActive('agent')} dim={isDim('agent')} />
          <IsoBlock x={7.2} y={7.0} z={0.25} w={1.1} d={1.1} h={0.6} color="yellow" icon="⚖️" label="Recall scorer" sublabel="rel + rec + imp" active={isActive('scorer')} dim={isDim('scorer')} />
          <IsoBlock x={10.4} y={7.0} z={0.25} w={1.3} d={1} h={0.3} color="aqua" icon="🪪" label="Profile block" sublabel="always in prompt" active={isActive('profile')} dim={isDim('profile')} />

          {/* write connectors */}
          <IsoConnector from={[1.3, 7.7, 0.6]} to={[3.7, 6.8, 0.7]} color="orange" packets={1} bidirectional active={isActive('c1')} dim={!isActive('c1')} />
          <IsoConnector from={[3.9, 6.5, 0.6]} to={[1.6, 3.2, 0.5]} color="slate" packets={1} active={isActive('c2')} dim={!isActive('c2')} />
          <IsoConnector from={[1.9, 2.5, 0.5]} to={[4.2, 1.7, 0.6]} color="slate" packets={1} active={isActive('c3')} dim={!isActive('c3')} />
          <IsoConnector from={[5.2, 1.6, 0.7]} to={[7.2, 1.7, 0.9]} color="violet" packets={2} active={isActive('c4')} dim={!isActive('c4')} />
          <IsoConnector from={[8.1, 1.8, 0.8]} to={[10.7, 2.4, 0.6]} color="aqua" packets={2} bidirectional active={isActive('c5')} dim={!isActive('c5')} />
          <IsoConnector from={[12.6, 1.2, 0.6]} to={[11.7, 2.2, 0.6]} color="slate" packets={1} dashed active={isActive('c6')} dim={!isActive('c6')} />

          {/* read connectors */}
          <IsoConnector from={[11.2, 3.0, 0.4]} to={[11.0, 7.0, 0.4]} color="aqua" packets={1} active={isActive('r1')} dim={!isActive('r1')} />
          <IsoConnector from={[10.4, 7.6, 0.5]} to={[4.4, 7.0, 0.7]} color="aqua" packets={1} active={isActive('r2')} dim={!isActive('r2')} />
          <IsoConnector from={[4.3, 6.6, 0.8]} to={[7.3, 7.3, 0.7]} color="yellow" packets={1} bidirectional active={isActive('r3')} dim={!isActive('r3')} />
          <IsoConnector from={[7.8, 7.0, 0.8]} to={[10.9, 2.9, 0.8]} color="yellow" packets={2} bidirectional active={isActive('r4')} dim={!isActive('r4')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Multi-agent: private scratchpads + a shared store + handoff notes        */
/* -------------------------------------------------------------------------- */
export function SharedMemoryScene() {
  return (
    <IsoScene
      unit={36}
      maxHeight={430}
      label="Three agents each with a private scratchpad, all reading and writing a shared project memory in the middle; the planner passes a handoff note to the writer."
    >
      <IsoPlatform x={0} y={0} w={11} d={9} />
      <IsoAgent x={1} y={1} z={0.25} color="violet" label="Planner" sublabel="private scratchpad" labelPos="top" />
      <IsoBlock x={2.4} y={0.6} z={0.25} w={0.8} d={0.6} h={0.2} color="violet" icon="🗒️" />
      <IsoAgent x={8.6} y={1.6} z={0.25} color="blue" label="Researcher" sublabel="private scratchpad" labelPos="top" />
      <IsoBlock x={9.8} y={1.2} z={0.25} w={0.8} d={0.6} h={0.2} color="blue" icon="🗒️" />
      <IsoAgent x={2.2} y={7.2} z={0.25} color="orange" label="Writer" sublabel="private scratchpad" />
      <IsoBlock x={3.5} y={7.8} z={0.25} w={0.8} d={0.6} h={0.2} color="orange" icon="🗒️" />
      <IsoDatabase x={5.2} y={4.2} z={0.25} color="aqua" label="Shared project memory" sublabel="namespace: project_9 · versioned" />
      <IsoConnector from={[1.5, 1.6, 0.7]} to={[5.4, 4.4, 0.6]} color="violet" packets={1} bidirectional />
      <IsoConnector from={[8.8, 2.1, 0.7]} to={[6.2, 4.4, 0.6]} color="blue" packets={2} bidirectional />
      <IsoConnector from={[2.8, 7.4, 0.7]} to={[5.4, 5.1, 0.6]} color="orange" packets={1} label="read-only" />
      <IsoConnector from={[1.2, 1.8, 0.4]} to={[2.3, 7.2, 0.4]} color="pink" packets={1} dashed label="handoff note" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. Charts                                                                  */
/* -------------------------------------------------------------------------- */
function contextData() {
  const rows = []
  let compact = 6
  for (let turn = 0; turn <= 60; turn += 3) {
    const full = 6 + turn * 3.2
    const windowed = Math.min(full, 6 + 30)
    const summary = Math.min(full, 6 + 24) + Math.min(turn * 0.12, 6)
    if (turn > 0) compact += 3 * 3.2
    if (compact > 120) compact = 22
    rows.push({ turn, full: Math.round(full), windowed: Math.round(windowed), summary: Math.round(summary), compact: Math.round(compact) })
  }
  return rows
}

export function ContextGrowthChart() {
  const data = contextData()
  return (
    <ChartCard
      title="Tokens sent per call as a conversation grows"
      subtitle="Illustrative, not measured: ~3.2K tokens per turn with tool output, 6K system prompt + tools. Thousands of tokens."
    >
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="turn" {...axisProps} label={{ value: 'turn', position: 'insideBottomRight', offset: -2, fontSize: 11 }} />
          <YAxis {...axisProps} unit="K" />
          <Tooltip {...tooltipProps} />
          <Legend {...legendProps} />
          <Line type="monotone" dataKey="full" name="Keep everything" stroke={SERIES[0]} strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="windowed" name="Sliding window" stroke={SERIES[1]} strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="summary" name="Window + rolling summary" stroke={SERIES[2]} strokeWidth={2} dot={false} />
          <Line type="linear" dataKey="compact" name="Compaction at 120K" stroke={SERIES[3]} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function RecencyChart() {
  const data = Array.from({ length: 37 }, (_, i) => {
    const day = i * 5
    return {
      day,
      h7: +Math.pow(0.5, day / 7).toFixed(3),
      h30: +Math.pow(0.5, day / 30).toFixed(3),
      h90: +Math.pow(0.5, day / 90).toFixed(3),
    }
  })
  return (
    <ChartCard title="Recency weight = 0.5^(age / half-life)" subtitle="The formula plotted, not a measurement. Pick a half-life per memory kind.">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="day" {...axisProps} unit="d" />
          <YAxis {...axisProps} domain={[0, 1]} />
          <Tooltip {...tooltipProps} />
          <Legend {...legendProps} />
          <Line type="monotone" dataKey="h7" name="7-day (episodes, moods)" stroke={SERIES[0]} strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="h30" name="30-day (projects)" stroke={SERIES[1]} strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="h90" name="90-day (preferences)" stroke={SERIES[2]} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
