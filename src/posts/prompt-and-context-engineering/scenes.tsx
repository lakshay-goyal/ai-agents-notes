import { FlowPlayer, IsoAgent, IsoBlock, IsoConnector, IsoDocs, IsoLabel, IsoOrb, IsoPlatform, IsoScene, IsoText } from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. Everything the model sees on one call                                  */
/* -------------------------------------------------------------------------- */
export function ContextInputsScene() {
  // sources sit around the LLM; all pipes flow into the orb
  const C: [number, number, number] = [4.5, 3, 1.1]
  return (
    <IsoScene unit={40} maxHeight={470} label="Six kinds of context flowing into the LLM: system prompt, tools, examples, retrieved documents, history and tool results">
      <IsoPlatform x={0} y={0} w={9} d={6} />
      <IsoText x={0.3} y={5.7} z={0.25} text="ONE MODEL CALL" size={12} color="#b9ae9c" />
      {/* pipes */}
      <IsoConnector from={[1.5, 0.9, 0.7]} to={C} color="violet" packets={1} />
      <IsoConnector from={[4.5, 0.9, 0.7]} to={C} color="blue" packets={1} />
      <IsoConnector from={[7.5, 0.9, 0.7]} to={C} color="pink" packets={1} />
      <IsoConnector from={[1.5, 5.1, 0.6]} to={C} color="aqua" packets={1} />
      <IsoConnector from={[1.4, 3, 0.6]} to={C} color="yellow" packets={1} />
      <IsoConnector from={[7.6, 3, 0.6]} to={C} color="orange" packets={1} />
      {/* sources */}
      <IsoBlock x={1} y={0.4} z={0.25} h={0.6} color="violet" icon="🧾" label="System prompt" />
      <IsoBlock x={4} y={0.4} z={0.25} h={0.6} color="blue" icon="🛠️" label="Tool definitions" />
      <IsoBlock x={7} y={0.4} z={0.25} h={0.6} color="pink" icon="🎯" label="Examples" />
      <IsoBlock x={0.9} y={2.5} z={0.25} h={0.6} color="yellow" icon="💬" label="Message history" />
      <IsoBlock x={7.1} y={2.5} z={0.25} h={0.6} color="orange" icon="📦" label="Tool results" />
      <IsoDocs x={1.1} y={4.6} z={0.25} count={4} label="Retrieved docs" />
      <IsoOrb x={4.5} y={3} z={0.8} r={0.6} icon="🧠" label="LLM" sublabel="sees only this" />
      <IsoBlock x={6.8} y={4.6} z={0.25} w={1} d={1} h={0.35} color="slate" icon="🗒️" label="Memory notes" />
      <IsoConnector from={[7.2, 5.0, 0.5]} to={C} color="slate" packets={1} dashed />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Pre-loading vs just-in-time retrieval                                  */
/* -------------------------------------------------------------------------- */
export function JitFlow() {
  return (
    <FlowPlayer
      title="Pre-loading vs. just-in-time context"
      steps={[
        {
          title: 'Option A — pre-load everything',
          body: 'The classic approach: before the model even starts, copy every file that might matter into the context window. Simple, but the window fills with mostly-irrelevant text.',
          active: ['repo', 'preload', 'window'],
        },
        {
          title: 'Option B — keep lightweight references',
          body: 'The agent only holds pointers: file paths, URLs, table names, query strings. A path like tests/test_billing.py already tells it a lot, for almost zero tokens.',
          active: ['agent', 'refs'],
        },
        {
          title: 'Explore with tools',
          body: 'When it needs something, the agent calls tools like grep, glob, a search API or a SQL query to look around — progressive disclosure, one layer at a time.',
          active: ['agent', 'tools', 'search'],
        },
        {
          title: 'Load only what matters',
          body: 'Only the one or two files that actually matter get read into the context window. Everything else stays on disk.',
          active: ['tools', 'load', 'window'],
        },
        {
          title: 'Hybrid: a little up-front, the rest on demand',
          body: 'Most real agents mix both. Claude Code drops CLAUDE.md (project rules) into context up-front, then uses glob/grep to pull everything else just-in-time.',
          active: ['agent', 'claudemd', 'window', 'tools'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={360} label="An agent choosing between pre-loading a whole repository or loading files just in time">
          <IsoPlatform x={0} y={0} w={10} d={4.6} />
          {/* repo on the left */}
          <IsoDocs x={0.6} y={0.6} count={6} z={0.25} label="Repo · 2,000 files" active={isActive('repo')} dim={isDim('repo')} />
          <IsoDocs x={0.6} y={2.8} count={2} z={0.25} label="CLAUDE.md" active={isActive('claudemd')} dim={isDim('claudemd')} />
          {/* tools */}
          <IsoBlock x={3.6} y={2.9} z={0.25} h={0.5} color="blue" icon="🔎" label="grep / glob / search" active={isActive('tools')} dim={isDim('tools')} />
          {/* agent */}
          <IsoAgent x={4} y={0.8} z={0.25} label="Agent" active={isActive('agent')} dim={isDim('agent')} />
          {isActive('refs') && <IsoLabel x={4.4} y={1.2} z={2.4} text="src/billing.py · tests/… · docs/api.md" variant="dark" />}
          {/* context window */}
          <IsoBlock x={7} y={1.2} z={0.25} w={2.2} d={2.2} h={1.8} glass color="violet" label="Context window" labelPos="bottom" active={isActive('window')} dim={isDim('window')} />
          {/* connectors */}
          <IsoConnector from={[1.5, 1.1, 0.5]} to={[7, 1.6, 0.6]} route="elbow-x" color="red" packets={4} active={isActive('preload')} dim={!isActive('preload')} label="copy ALL" />
          <IsoConnector from={[4.5, 1.4, 0.7]} to={[4.1, 2.9, 0.6]} color="blue" active={isActive('search')} dim={!isActive('search')} />
          <IsoConnector from={[1.5, 3.3, 0.4]} to={[3.6, 3.3, 0.4]} color="blue" active={isActive('search')} dim={!isActive('search')} bidirectional arrow={false} />
          <IsoConnector from={[4.6, 3.4, 0.5]} to={[7, 2.8, 0.6]} color="aqua" packets={1} active={isActive('load')} dim={!isActive('load')} label="1 file" />
          <IsoConnector from={[1.4, 3.6, 0.35]} to={[7.4, 3.4, 0.5]} route="elbow-x" color="violet" active={isActive('claudemd')} dim={!isActive('claudemd')} dashed />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Long-horizon tricks: compaction, notes, sub-agents                     */
/* -------------------------------------------------------------------------- */
export function LongHorizonFlow() {
  return (
    <FlowPlayer
      title="Three tricks for agents that run for hours"
      steps={[
        {
          title: 'The problem: the window fills up',
          body: 'Every tool call adds its result to the history. After a few hundred steps the window is stuffed with stale logs and the model starts to lose the plot.',
          active: ['agent', 'window', 'full'],
        },
        {
          title: 'Trick 1 — compaction',
          body: 'When the window nears a threshold, summarise the conversation so far (decisions, open bugs, next steps) and start a fresh window with just that summary plus the most recent turns.',
          active: ['window', 'compact'],
        },
        {
          title: 'Trick 2 — structured note-taking',
          body: 'The agent keeps a NOTES.md / progress file outside the window. It writes key facts as it goes and re-reads them after a reset — like a detective’s notebook.',
          active: ['agent', 'notes'],
        },
        {
          title: 'Trick 3 — sub-agents for context isolation',
          body: 'For big searches, the lead agent spawns sub-agents. Each burns tens of thousands of tokens exploring in its own clean window…',
          active: ['agent', 'sub1', 'sub2'],
        },
        {
          title: '…and hands back only a short summary',
          body: 'Each sub-agent returns a condensed 1–2K-token report. The lead agent’s window stays clean and focused on the big picture.',
          active: ['sub1', 'sub2', 'return', 'agent'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={380} label="A lead agent with a context window, a compaction step, a notes file and two sub-agents">
          <IsoPlatform x={0} y={0} w={10} d={5} />
          <IsoAgent x={1.2} y={2} z={0.25} label="Lead agent" active={isActive('agent')} dim={isDim('agent')} />
          <IsoBlock x={3.4} y={0.6} z={0.25} w={1.8} d={1.8} h={isActive('full') ? 2.2 : 0.9} color={isActive('full') ? 'red' : 'violet'} labelPos="none" dim={isDim('window')} />
          <IsoBlock x={3.2} y={0.4} z={0.25} w={2.2} d={2.2} h={2.4} glass color="violet" label="Context window" active={isActive('window')} dim={isDim('window')} layer={1} />
          <IsoBlock x={6.6} y={0.7} z={0.25} h={0.6} color="yellow" icon="🗜️" label="Compaction" sublabel="summarise & restart" active={isActive('compact')} dim={isDim('compact')} />
          <IsoConnector from={[5.4, 1.4, 0.9]} to={[6.6, 1.2, 0.6]} color="yellow" packets={2} active={isActive('compact')} dim={!isActive('compact')} bidirectional />
          <IsoDocs x={3.6} y={3.6} z={0.25} count={3} label="NOTES.md" active={isActive('notes')} dim={isDim('notes')} />
          <IsoConnector from={[1.8, 2.6, 0.6]} to={[3.6, 4, 0.4]} color="slate" packets={1} bidirectional active={isActive('notes')} dim={!isActive('notes')} />
          <IsoAgent x={7.4} y={3} z={0.25} s={0.8} color="aqua" label="Sub-agent A" active={isActive('sub1')} dim={isDim('sub1')} />
          <IsoAgent x={8.8} y={4.1} z={0.25} s={0.8} color="aqua" label="Sub-agent B" active={isActive('sub2')} dim={isDim('sub2')} />
          <IsoConnector from={[1.8, 2.3, 0.7]} to={[7.4, 3.3, 0.6]} route="elbow-x" color="aqua" active={isActive('sub1') && !isActive('return')} dim={!isActive('sub1')} />
          <IsoConnector from={[8.8, 4.3, 0.5]} to={[1.8, 2.6, 0.5]} route="elbow-y" color="green" packets={2} active={isActive('return')} dim={!isActive('return')} label="1–2K summary" />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
