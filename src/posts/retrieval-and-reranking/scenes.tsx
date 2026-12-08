import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoCloud,
  IsoConnector,
  IsoDatabase,
  IsoDocs,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
} from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. The query-time pipeline, station by station                            */
/* -------------------------------------------------------------------------- */
export function QueryPipelineFlow() {
  return (
    <FlowPlayer
      title="One question’s trip through a production retrieval pipeline"
      steps={[
        {
          title: '1 · The question arrives (with baggage)',
          body: (
            <>
              The user types <em>“does it work for 2024 ones too?”</em>. On its own that sentence is unsearchable — “it” and “ones” only make sense
              with the chat history. The question plus the last few turns go to the query planner.
            </>
          ),
          active: ['user', 'planner', 'c-user'],
        },
        {
          title: '2 · Understand & rewrite',
          body: 'A small fast model (e.g. claude-haiku-5-5) rewrites it into a standalone query, adds 2–3 paraphrases, splits multi-part questions and pulls out metadata filters like year = 2024.',
          active: ['planner'],
        },
        {
          title: '3 · Route',
          body: 'Which index (or tool) should answer? Docs, tickets, a SQL table, the web — or nothing at all for “thanks!”. Routing avoids searching everything for every question.',
          active: ['planner', 'c-bm25', 'c-vec'],
        },
        {
          title: '4 · Retrieve — hybrid, filtered, wide',
          body: 'Each query variant hits BOTH a keyword (BM25) index and a vector index, with metadata + permission filters applied inside the search. Goal here is recall: grab the top 50–200.',
          active: ['bm25', 'vec', 'c-bm25', 'c-vec'],
        },
        {
          title: '5 · Fuse',
          body: 'Several ranked lists come back (2 indexes × N query variants). Reciprocal Rank Fusion merges them using ranks only — no need to compare BM25 scores with cosine similarities.',
          active: ['fuse', 'c-f1', 'c-f2'],
        },
        {
          title: '6 · Rerank',
          body: 'A cross-encoder reads (query, passage) pairs together and re-scores the ~100 fused candidates. This is the single biggest precision win in most pipelines. Keep the top ~20.',
          active: ['rerank', 'c-rr'],
        },
        {
          title: '7 · Select & diversify',
          body: 'Drop anything below a relevance threshold, remove near-duplicates with MMR, and expand small hits to their parent section if needed (small-to-big). Now ~5–10 pieces remain.',
          active: ['select', 'c-sel'],
        },
        {
          title: '8 · Compress',
          body: 'Optional: trim each passage to the sentences that matter (extractive) or squeeze it (LLMLingua-style) so you fit the token budget without losing the evidence.',
          active: ['assemble', 'c-asm'],
        },
        {
          title: '9 · Assemble the prompt',
          body: 'Wrap each passage in a tagged block with an id, source and date. Documents go first, the question last; stable instructions are cached.',
          active: ['assemble'],
        },
        {
          title: '10 · Generate with citations',
          body: 'The LLM answers using only the provided sources and cites them (by id, or natively via search_result blocks + the Citations feature).',
          active: ['llm', 'c-llm'],
        },
        {
          title: '11 · Verify, then answer',
          body: 'Cheap checks before the user sees anything: does every cited id exist? Does each claim appear in its cited text? Too weak → abstain or ask a clarifying question. Log everything for evals.',
          active: ['verify', 'c-ver', 'user', 'c-ans'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={36} maxHeight={460} label="Query-time retrieval pipeline: user, query planner, keyword and vector indexes, fusion, reranker, selection, prompt assembly, LLM and verifier">
          <IsoPlatform x={0} y={0} w={13.8} d={7} />
          <IsoPerson x={0.6} y={0.6} z={0.25} label="User" active={isActive('user')} dim={isDim('user')} />
          <IsoOrb x={3.6} y={0.9} z={0.9} r={0.5} icon="✍️" label="Query planner" labelPos="top" active={isActive('planner')} dim={isDim('planner')} />
          <IsoDatabase x={6.4} y={0.3} z={0.25} s={0.75} color="yellow" icon="🔤" label="BM25 index" active={isActive('bm25')} dim={isDim('bm25')} />
          <IsoDatabase x={6.0} y={2.8} z={0.25} s={0.75} color="aqua" icon="🧭" label="Vector index" active={isActive('vec')} dim={isDim('vec')} />
          <IsoBlock x={9.2} y={0.8} z={0.25} h={0.5} color="blue" icon="🔀" label="Fuse (RRF)" active={isActive('fuse')} dim={isDim('fuse')} />
          <IsoBlock x={12.2} y={2.0} z={0.25} h={0.9} color="pink" icon="🥇" label="Reranker" active={isActive('rerank')} dim={isDim('rerank')} />
          <IsoBlock x={10.6} y={5.4} z={0.25} h={0.5} color="violet" icon="🌈" label="Select · MMR" active={isActive('select')} dim={isDim('select')} />
          <IsoDocs x={7.4} y={5.8} z={0.25} s={0.8} count={4} label="Assemble" active={isActive('assemble')} dim={isDim('assemble')} />
          <IsoOrb x={4.6} y={6.2} z={0.9} r={0.55} icon="🧠" label="LLM" labelPos="top" active={isActive('llm')} dim={isDim('llm')} />
          <IsoBlock x={1.2} y={5.4} z={0.25} h={0.5} color="green" icon="✅" label="Verify" active={isActive('verify')} dim={isDim('verify')} />

          <IsoConnector from={[1.0, 1.0, 0.7]} to={[3.1, 0.9, 0.9]} color="orange" packets={1} active={isActive('c-user')} dim={!isActive('c-user')} />
          <IsoConnector from={[4.1, 0.8, 0.9]} to={[6.4, 0.6, 0.6]} color="violet" packets={1} active={isActive('c-bm25')} dim={!isActive('c-bm25')} />
          <IsoConnector from={[4.0, 1.3, 0.8]} to={[6.1, 3.1, 0.6]} color="violet" packets={1} active={isActive('c-vec')} dim={!isActive('c-vec')} />
          <IsoConnector from={[7.2, 0.6, 0.5]} to={[9.2, 1.2, 0.5]} color="yellow" packets={2} active={isActive('c-f1')} dim={!isActive('c-f1')} />
          <IsoConnector from={[6.8, 3.1, 0.5]} to={[9.4, 1.8, 0.5]} color="aqua" packets={2} active={isActive('c-f2')} dim={!isActive('c-f2')} />
          <IsoConnector from={[10.2, 1.3, 0.5]} to={[12.2, 2.4, 0.6]} color="blue" packets={2} active={isActive('c-rr')} dim={!isActive('c-rr')} label={isActive('c-rr') ? '~100' : undefined} />
          <IsoConnector from={[12.6, 3.0, 0.5]} to={[11.2, 5.4, 0.5]} color="pink" packets={1} active={isActive('c-sel')} dim={!isActive('c-sel')} label={isActive('c-sel') ? '~20' : undefined} />
          <IsoConnector from={[10.6, 5.9, 0.5]} to={[8.2, 6.1, 0.5]} color="violet" packets={1} active={isActive('c-asm')} dim={!isActive('c-asm')} label={isActive('c-asm') ? '5–10' : undefined} />
          <IsoConnector from={[7.4, 6.1, 0.6]} to={[5.1, 6.2, 0.9]} color="ink" packets={2} active={isActive('c-llm')} dim={!isActive('c-llm')} />
          <IsoConnector from={[4.1, 6.1, 0.8]} to={[2.2, 5.9, 0.5]} color="green" packets={1} active={isActive('c-ver')} dim={!isActive('c-ver')} />
          <IsoConnector from={[1.6, 5.4, 0.5]} to={[0.9, 1.3, 0.6]} color="green" dashed packets={1} active={isActive('c-ans')} dim={!isActive('c-ans')} label={isActive('c-ans') ? 'answer + citations' : undefined} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. The two-stage funnel                                                   */
/* -------------------------------------------------------------------------- */
export function FunnelScene() {
  return (
    <IsoScene unit={34} maxHeight={330} label="A funnel: two million chunks, narrowed to 150 by cheap search, to 20 by a reranker, to 6 in the prompt">
      <IsoPlatform x={-0.4} y={-0.4} w={13.6} d={4.4} />
      <IsoBlock x={0} y={0} z={0.25} w={3} d={3.2} h={1.3} color="slate" icon="🗂️" label="Corpus" sublabel="2,000,000 chunks" />
      <IsoBlock x={4.6} y={0.6} z={0.25} w={1.9} d={2} h={0.9} color="aqua" icon="⚡" label="Stage 1: hybrid search" sublabel="top 150 · ~20–80 ms" />
      <IsoBlock x={8.4} y={1.0} z={0.25} w={1.2} d={1.2} h={0.7} color="pink" icon="🥇" label="Stage 2: rerank" sublabel="top 20 · ~100–300 ms" />
      <IsoBlock x={11.4} y={1.3} z={0.25} w={0.7} d={0.7} h={0.5} color="violet" icon="📄" label="Prompt" sublabel="5–10 passages" />
      <IsoConnector from={[3, 1.6, 0.8]} to={[4.6, 1.6, 0.7]} color="aqua" packets={3} />
      <IsoConnector from={[6.5, 1.6, 0.7]} to={[8.4, 1.6, 0.6]} color="pink" packets={2} />
      <IsoConnector from={[9.6, 1.6, 0.6]} to={[11.4, 1.65, 0.5]} color="violet" packets={1} />
      <IsoLabel x={6.6} y={-0.2} z={2.3} text="recall ↑ — don’t miss it" variant="plain" />
      <IsoLabel x={12.2} y={0.2} z={2.8} text="precision ↑ — only the best" variant="plain" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Bi-encoder vs cross-encoder                                            */
/* -------------------------------------------------------------------------- */
export function BiVsCrossScene() {
  return (
    <IsoScene unit={34} maxHeight={380} label="Left: a bi-encoder embeds query and document separately and compares vectors. Right: a cross-encoder reads query and document together and outputs one relevance score.">
      {/* bi-encoder */}
      <IsoPlatform x={0} y={0} w={6.6} d={5.2} color="#eef3fb" />
      <IsoLabel x={0.2} y={0.2} z={1.6} text="Bi-encoder" sub="embedding model · stage 1" variant="dark" />
      <IsoBlock x={0.4} y={0.5} z={0.25} w={1} d={0.8} h={0.3} color="orange" icon="❓" label="Query" />
      <IsoBlock x={0.4} y={3.9} z={0.25} w={1} d={0.8} h={0.3} color="white" icon="📄" label="Doc" sublabel="embedded at ingest" />
      <IsoBlock x={2.6} y={0.5} z={0.25} w={0.9} d={0.8} h={0.8} color="blue" label="Encoder" labelPos="top" />
      <IsoBlock x={2.6} y={3.9} z={0.25} w={0.9} d={0.8} h={0.8} color="blue" labelPos="none" />
      <IsoBlock x={5.0} y={2.2} z={0.25} w={1} d={1} h={0.35} color="aqua" glass topText="cos 0.81" label="compare vectors" />
      <IsoConnector from={[1.4, 0.9, 0.4]} to={[2.6, 0.9, 0.5]} color="orange" packets={1} />
      <IsoConnector from={[1.4, 4.3, 0.4]} to={[2.6, 4.3, 0.5]} color="slate" packets={1} />
      <IsoConnector from={[3.5, 0.9, 0.6]} to={[5.2, 2.3, 0.5]} color="blue" packets={1} />
      <IsoConnector from={[3.5, 4.3, 0.6]} to={[5.2, 3.1, 0.5]} color="blue" packets={1} />
      {/* cross-encoder (shifted along x−y so it sits to the right on screen) */}
      <IsoPlatform x={6.6} y={-6.6} w={6.6} d={5.2} color="#fbeef3" />
      <IsoLabel x={6.8} y={-6.4} z={1.6} text="Cross-encoder" sub="reranker · stage 2" variant="dark" />
      <IsoBlock x={7.2} y={-3.0} z={0.25} w={1.3} d={1} h={0.35} color="orange" icon="❓📄" label="Query + doc, one input" />
      <IsoBlock x={9.0} y={-4.6} z={0.25} w={1.4} d={1.6} h={1.3} color="pink" label="Transformer" sublabel="every query token sees every doc token" labelPos="top" />
      <IsoBlock x={11.4} y={-6.2} z={0.25} w={0.7} d={0.7} h={0.3} color="yellow" topText="0.93" label="score" />
      <IsoConnector from={[8.2, -2.6, 0.6]} to={[9.5, -3.0, 0.7]} color="orange" packets={2} />
      <IsoConnector from={[10.4, -4.2, 0.8]} to={[11.6, -5.5, 0.4]} color="pink" packets={1} />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Small-to-big: retrieve a sentence, return its section                  */
/* -------------------------------------------------------------------------- */
export function SmallToBigScene() {
  return (
    <IsoScene unit={36} maxHeight={300} label="A small child chunk matches the query precisely; its parent section is what gets sent to the LLM">
      <IsoPlatform x={0} y={0} w={11} d={4} />
      <IsoBlock x={0.5} y={0.6} z={0.25} w={2.4} d={2.6} h={0.25} color="white" labelPos="none" />
      <IsoBlock x={0.7} y={0.8} z={0.5} w={2} d={0.5} h={0.12} color="slate" labelPos="none" dim />
      <IsoBlock x={0.7} y={1.5} z={0.5} w={2} d={0.5} h={0.12} color="yellow" active label="child chunk matches" />
      <IsoBlock x={0.7} y={2.2} z={0.5} w={2} d={0.5} h={0.12} color="slate" labelPos="none" dim />
      <IsoLabel x={1.7} y={0.2} z={1.1} text="Search over small chunks" sub="~100–250 tokens: sharp embeddings" variant="plain" />
      <IsoConnector from={[2.9, 1.75, 0.6]} to={[6.4, 1.75, 0.6]} color="violet" packets={2} label="look up parent_id" />
      <IsoBlock x={6.5} y={0.5} z={0.25} w={2.6} d={2.8} h={0.6} color="violet" icon="📑" label="Parent section" sublabel="~800–1,500 tokens to the LLM" />
      <IsoLabel x={9.6} y={0.4} z={1.6} text="Return the big context" sub="the answer + its surroundings" variant="plain" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. Agentic search — the agent drives retrieval                            */
/* -------------------------------------------------------------------------- */
export function AgenticSearchFlow() {
  return (
    <FlowPlayer
      title="Agentic retrieval: search, read, refine, stop"
      steps={[
        {
          title: 'Plan the search',
          body: '“Why does the nightly export job fail for EU tenants?” The agent decides it needs (a) the error and (b) the code path. No index was queried yet — the model chooses.',
          active: ['agent'],
        },
        {
          title: 'Keyword search first (exact strings)',
          body: 'Error codes, function names and config keys are exact strings — grep finds them instantly and precisely. grep "ExportTimeout" → 3 files.',
          active: ['agent', 'grep', 'c-grep'],
        },
        {
          title: 'Read the promising file',
          body: 'Instead of a 300-token chunk, the agent reads the whole relevant function (or file range). Fresh from disk — never stale.',
          active: ['agent', 'read', 'c-read'],
        },
        {
          title: 'Semantic search for the fuzzy part',
          body: '“Is there a runbook about EU data residency limits?” No exact keyword to grep for → the vector/hybrid knowledge-base tool earns its keep here.',
          active: ['agent', 'kb', 'c-kb'],
        },
        {
          title: 'Grade the evidence, then stop',
          body: 'Enough to answer, with citations to file:line and the runbook. Budget rule: at most N tool calls; if evidence is still weak, say what is missing instead of searching forever.',
          active: ['agent', 'notes'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={38} maxHeight={380} label="An agent in the middle calling grep, file read, a knowledge-base search tool and web search, keeping notes">
          <IsoPlatform x={0} y={0} w={11.6} d={6.4} />
          <IsoAgent x={4.6} y={2.0} z={0.25} label="Agent" active={isActive('agent')} dim={isDim('agent')} />
          <IsoBlock x={0.6} y={0.6} z={0.25} h={0.6} color="yellow" icon="🔎" label="grep / glob" sublabel="exact strings" active={isActive('grep')} dim={isDim('grep')} />
          <IsoBlock x={9.6} y={0.4} z={0.25} h={0.6} color="blue" icon="📖" label="read_file" sublabel="whole function" active={isActive('read')} dim={isDim('read')} />
          <IsoDatabase x={9.6} y={4.8} z={0.25} s={0.8} color="aqua" icon="🧭" label="search_kb" sublabel="hybrid + rerank" active={isActive('kb')} dim={isDim('kb')} />
          <IsoBlock x={0.8} y={4.8} z={0.25} h={0.4} color="green" icon="🗒️" label="notes / evidence" active={isActive('notes')} dim={isDim('notes')} />
          <IsoCloud x={5.6} y={-0.6} z={2.2} s={0.8} icon="🌐" label="web_search" dim />
          <IsoConnector from={[4.7, 2.3, 0.8]} to={[1.6, 1.0, 0.6]} color="yellow" packets={2} bidirectional active={isActive('c-grep')} dim={!isActive('c-grep')} />
          <IsoConnector from={[5.4, 2.2, 0.8]} to={[9.6, 0.8, 0.6]} color="blue" packets={2} bidirectional active={isActive('c-read')} dim={!isActive('c-read')} />
          <IsoConnector from={[5.4, 2.9, 0.8]} to={[9.7, 5.0, 0.6]} color="aqua" packets={2} bidirectional active={isActive('c-kb')} dim={!isActive('c-kb')} />
          <IsoConnector from={[4.7, 2.9, 0.7]} to={[1.8, 5.1, 0.5]} color="green" packets={1} active={isActive('notes')} dim={!isActive('notes')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
