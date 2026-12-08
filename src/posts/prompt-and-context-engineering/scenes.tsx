import { Figure, FlowPlayer, IsoAgent, IsoBlock, IsoConnector, IsoDocs, IsoLabel, IsoOrb, IsoPlatform, IsoScene, IsoText } from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. Everything the model sees on one call                                  */
/* -------------------------------------------------------------------------- */
export function ContextInputsScene() {
  // sources sit around the LLM; all pipes flow into the orb
  const C: [number, number, number] = [5.5, 4, 1.1]
  return (
    <IsoScene unit={40} maxHeight={500} label="Six kinds of context flowing into the LLM: system prompt, tools, examples, retrieved documents, history and tool results">
      <IsoPlatform x={0} y={0} w={11} d={8} />
      <IsoText x={8.2} y={7.7} z={0.25} text="ONE MODEL CALL" size={12} color="#b9ae9c" />
      {/* pipes */}
      <IsoConnector from={[1.5, 1.5, 0.6]} to={C} color="violet" packets={1} />
      <IsoConnector from={[5.5, 1.3, 0.6]} to={C} color="blue" packets={1} />
      <IsoConnector from={[9.5, 1.5, 0.6]} to={C} color="pink" packets={1} />
      <IsoConnector from={[1.5, 4, 0.6]} to={C} color="yellow" packets={1} />
      <IsoConnector from={[9.5, 4, 0.6]} to={C} color="orange" packets={1} />
      <IsoConnector from={[1.6, 6.6, 0.5]} to={C} color="aqua" packets={1} />
      <IsoConnector from={[9.4, 6.6, 0.5]} to={C} color="slate" packets={1} dashed />
      {/* sources */}
      <IsoBlock x={1} y={1} z={0.25} h={0.6} color="violet" icon="🧾" label="System prompt" labelPos="top" />
      <IsoBlock x={5} y={0.8} z={0.25} h={0.6} color="blue" icon="🛠️" label="Tool definitions" labelPos="top" />
      <IsoBlock x={9} y={1} z={0.25} h={0.6} color="pink" icon="🎯" label="Examples" labelPos="top" />
      <IsoBlock x={0.6} y={3.5} z={0.25} h={0.6} color="yellow" icon="💬" label="Message history" labelPos="top" />
      <IsoBlock x={9.4} y={3.5} z={0.25} h={0.6} color="orange" icon="📦" label="Tool results" />
      <IsoDocs x={1.1} y={6.1} z={0.25} count={4} label="Retrieved docs" />
      <IsoBlock x={8.9} y={6.1} z={0.25} w={1} d={1} h={0.35} color="slate" icon="🗒️" label="Memory notes" />
      <IsoOrb x={5.5} y={4} z={0.8} r={0.6} icon="🧠" label="LLM" sublabel="sees only this" />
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
        <IsoScene unit={40} maxHeight={380} label="An agent choosing between pre-loading a whole repository or loading files just in time">
          <IsoPlatform x={0} y={0} w={10} d={5} />
          <IsoDocs x={0.8} y={3.2} count={6} z={0.25} label="Repo · 2,000 files" active={isActive('repo')} dim={isDim('repo')} />
          <IsoDocs x={0.8} y={0.6} count={2} z={0.25} active={isActive('claudemd')} dim={isDim('claudemd')} />
          <IsoLabel x={0.6} y={0.4} z={1.1} text="CLAUDE.md" variant={isActive('claudemd') ? 'dark' : 'pill'} />
          <IsoBlock x={4.2} y={0} z={0.25} d={0.9} h={0.5} color="blue" icon="🔎" label="grep / glob / search" labelPos="top" active={isActive('tools')} dim={isDim('tools')} />
          <IsoAgent x={4} y={2} z={0.25} label="Agent" active={isActive('agent')} dim={isDim('agent')} />
          {isActive('refs') && <IsoLabel x={4.4} y={2.4} z={2.3} text="src/billing.py · tests/… · docs/api.md" variant="dark" />}
          <IsoBlock x={7.2} y={1.2} z={0.25} w={2} d={2} h={1.8} glass color="violet" label="Context window" active={isActive('window')} dim={isDim('window')} />
          <IsoConnector from={[1.6, 3.7, 0.4]} to={[7.2, 2.6, 0.5]} route="elbow-x" color="red" packets={4} active={isActive('preload')} dim={!isActive('preload')} label="copy ALL" />
          <IsoConnector from={[4.5, 2, 0.7]} to={[4.7, 0.9, 0.5]} color="blue" packets={1} active={isActive('search')} dim={!isActive('search')} bidirectional />
          <IsoConnector from={[5.2, 0.6, 0.5]} to={[7.2, 1.7, 0.7]} color="aqua" packets={1} active={isActive('load')} dim={!isActive('load')} label="1 file" />
          <IsoConnector from={[1.6, 1.2, 0.35]} to={[7.2, 1.45, 0.45]} color="violet" active={isActive('claudemd')} dim={!isActive('claudemd')} dashed />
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
        <IsoScene unit={40} maxHeight={400} label="A lead agent with a context window, a compaction step, a notes file and two sub-agents">
          <IsoPlatform x={0} y={0} w={10.5} d={6.4} />
          <IsoAgent x={1} y={2.5} z={0.25} label="Lead agent" active={isActive('agent')} dim={isDim('agent')} />
          <IsoBlock x={3.7} y={0.7} z={0.25} w={1.6} d={1.6} h={isActive('full') ? 2.1 : 0.8} color={isActive('full') ? 'red' : 'violet'} labelPos="none" dim={isDim('window')} />
          <IsoBlock x={3.5} y={0.5} z={0.25} w={2} d={2} h={2.3} glass color="violet" label="Context window" active={isActive('window')} dim={isDim('window')} layer={1} />
          <IsoConnector from={[1.8, 2.8, 0.7]} to={[3.5, 1.8, 0.7]} color="violet" dim={isDim('window')} />
          <IsoBlock x={8.2} y={0.3} z={0.25} h={0.6} color="yellow" icon="🗜️" label="Compaction" sublabel="summarise & restart" active={isActive('compact')} dim={isDim('compact')} />
          <IsoConnector from={[5.5, 1.2, 0.9]} to={[8.2, 0.8, 0.6]} color="yellow" packets={2} active={isActive('compact')} dim={!isActive('compact')} bidirectional />
          <IsoDocs x={1} y={5} z={0.25} count={3} label="NOTES.md" active={isActive('notes')} dim={isDim('notes')} />
          <IsoConnector from={[1.4, 3.3, 0.5]} to={[1.4, 5, 0.4]} color="slate" packets={1} bidirectional active={isActive('notes')} dim={!isActive('notes')} />
          <IsoAgent x={6.4} y={3.8} z={0.25} s={0.8} color="aqua" label="Sub-agent A" active={isActive('sub1')} dim={isDim('sub1')} />
          <IsoAgent x={9.2} y={3.4} z={0.25} s={0.8} color="aqua" label="Sub-agent B" active={isActive('sub2')} dim={isDim('sub2')} />
          {isActive('return')
            ? [
                <IsoConnector key="r1" from={[6.4, 4.1, 0.5]} to={[1.8, 2.9, 0.5]} color="green" packets={2} active />,
                <IsoLabel key="r3" x={1.4} y={2.9} z={2.5} text="📄 1–2K summaries" variant="dark" />,
                <IsoConnector key="r2" from={[9.2, 3.7, 0.5]} to={[1.8, 3.2, 0.5]} color="green" packets={2} active />,
              ]
            : [
                <IsoConnector key="d1" from={[1.8, 2.9, 0.5]} to={[6.4, 4.1, 0.5]} color="aqua" packets={1} active={isActive('sub1')} dim={!isActive('sub1')} />,
                <IsoConnector key="d2" from={[1.8, 3.2, 0.5]} to={[9.2, 3.7, 0.5]} color="aqua" packets={1} active={isActive('sub2')} dim={!isActive('sub2')} />,
              ]}
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Agent Skills: three levels of progressive disclosure                   */
/* -------------------------------------------------------------------------- */
export function SkillsFlow() {
  const steps = [
    {
      title: 'Level 1 — only the menu is loaded',
      body: 'At startup, just the name + description of every installed skill goes into the system prompt — a few dozen tokens each. Fifty skills cost less than one long document. (Token counts in the labels are illustrative.)',
      active: ['agent', 'window', 'meta'],
    },
    {
      title: 'Level 2 — a matching task triggers one SKILL.md',
      body: 'The user asks to fill in a PDF form. The model sees that the pdf-processing description matches, and reads that skill’s SKILL.md (the instructions) into context — and only that one.',
      active: ['agent', 'window', 'skill1', 'c1'],
    },
    {
      title: 'Level 3 — extra files only when needed',
      body: 'SKILL.md says “for forms, see FORMS.md”. The model reads FORMS.md now; the REFERENCE.md next to it stays on disk because this task doesn’t need it.',
      active: ['window', 'forms', 'c2'],
    },
    {
      title: 'Scripts run — their code never enters context',
      body: 'The skill ships fill_form.py. The agent runs it in a sandbox; only the script’s short output (“12 fields filled ✓”) is added to the context.',
      active: ['agent', 'script', 'c3'],
    },
    {
      title: 'Everything else costs zero tokens',
      body: 'The other skills (and their reference files, data and scripts) sit on the filesystem, ready but unread. That is progressive disclosure: an effectively unbounded library behind a tiny menu.',
      active: ['skill2', 'skill3', 'window'],
    },
  ]
  const tokens = ['menu: ~50 tokens per skill', 'context: +~1.5K (SKILL.md)', 'context: +~2K (FORMS.md)', 'context: +60 (script output)', 'other skills: 0 tokens']
  return (
    <FlowPlayer title="🎓 Agent Skills: progressive disclosure in three levels" steps={steps}>
      {({ isActive, isDim, step }) => (
        <IsoScene unit={38} maxHeight={420} fitKey={step} label="An agent with a context window loading skill metadata, then one SKILL.md, then one reference file, and running a script">
          <IsoPlatform x={-0.4} y={-0.4} w={11.6} d={6.4} />
          <IsoPlatform x={7.2} y={-6.8} w={6.6} d={4.8} color="#efebfd" />
          <IsoText x={7.5} y={-2.0} z={0.25} text="SKILLS ON DISK" size={11} color="#8f7fd6" />
          <IsoConnector from={[5.6, 2.2, 1.0]} to={[7.9, -3.6, 0.6]} color="violet" packets={1} active={isActive('c1')} dim={!isActive('c1')} />
          <IsoConnector from={[5.6, 2.6, 0.9]} to={[8.4, 0.6, 0.5]} color="aqua" packets={1} active={isActive('c2')} dim={!isActive('c2')} />
          <IsoConnector from={[2.2, 5.0, 0.6]} to={[9.6, 4.6, 0.5]} color="green" packets={1} active={isActive('c3')} dim={!isActive('c3')} bidirectional />
          <IsoAgent x={1.2} y={4.6} z={0.25} label="Agent" active={isActive('agent')} dim={isDim('agent')} />
          <IsoBlock x={3.6} y={1.2} z={0.25} w={2} d={2} h={0.25 + step * 0.3} color="violet" labelPos="none" dim={isDim('window')} />
          <IsoBlock x={3.5} y={1.1} z={0.25} w={2.2} d={2.2} h={2} glass color="violet" label="Context window" active={isActive('window')} dim={isDim('window')} layer={1} />
          <IsoDocs x={7.6} y={-5.8} z={0.25} count={3} label="pdf-processing/" sublabel="SKILL.md · FORMS.md · scripts/" active={isActive('skill1')} dim={isDim('skill1')} />
          <IsoDocs x={10.2} y={-6.0} z={0.25} count={2} label="bigquery-analysis/" active={isActive('skill2')} dim={isDim('skill2')} />
          <IsoDocs x={12.6} y={-6.2} z={0.25} count={2} label="brand-voice/" active={isActive('skill3')} dim={isDim('skill3')} />
          <IsoDocs x={8.4} y={0.2} z={0.25} count={1} label="FORMS.md" active={isActive('forms')} dim={isDim('forms')} />
          <IsoBlock x={9.6} y={4.0} z={0.25} w={1.1} d={1} h={0.6} color="ink" icon="⚙️" label="fill_form.py" sublabel="runs in a sandbox" active={isActive('script')} dim={isDim('script')} />
          <IsoLabel x={4.6} y={2.2} z={3.0} text={tokens[step]} variant="dark" />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. The ideal prompt layout: stable first, volatile last                   */
/* -------------------------------------------------------------------------- */
export function PromptLayoutScene() {
  const items: { label: string; sub: string; icon: string; color: string; h: number }[] = [
    { label: 'Tools', sub: 'fixed order', icon: '🛠️', color: 'blue', h: 0.9 },
    { label: 'System prompt', sub: 'frozen', icon: '🧾', color: 'violet', h: 0.8 },
    { label: 'Examples', sub: 'static set', icon: '🎯', color: 'pink', h: 0.5 },
    { label: 'Long documents', sub: 'near the top', icon: '📚', color: 'aqua', h: 1.4 },
    { label: 'History', sub: 'append-only', icon: '💬', color: 'yellow', h: 1.0 },
    { label: 'Reminders / state', sub: 'to-do, date', icon: '🗒️', color: 'green', h: 0.4 },
    { label: 'Latest question', sub: 'at the very end', icon: '❓', color: 'orange', h: 0.35 },
  ]
  return (
    <Figure
      caption="Order matters twice: caching is a prefix match (stable things first, volatile things last), and models answer long-context questions best when the documents come first and the question comes last."
      wide
    >
      <IsoScene unit={34} maxHeight={380} label="Seven prompt sections laid out in order from stable tools to the latest question, with a cache breakpoint after the history">
        <IsoPlatform x={-0.5} y={-0.4} w={18.9} d={2.2} />
        <IsoConnector from={[0, 1.6, 0.3]} to={[18, 1.6, 0.3]} color="slate" arrow />
        {items.map((it, i) => (
          <IsoBlock key={it.label} x={i * 2.8} y={0} z={0.25} w={1.2} d={1.2} h={it.h} color={it.color} icon={it.icon} label={it.label} sublabel={it.sub} />
        ))}
        <IsoLabel x={5.6} y={-0.6} z={3.0} text="🔒 cached prefix — keep byte-stable" variant="dark" />
        <IsoLabel x={13.2} y={-0.6} z={1.9} text="✂️ cache breakpoint" />
        <IsoLabel x={17.6} y={-0.8} z={1.7} text="🆕 new every call" variant="dark" />
        <IsoText x={14.6} y={2.05} z={0.25} text="prompt order →" size={11} color="#9b917f" />
      </IsoScene>
    </Figure>
  )
}
