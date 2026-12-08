import {
  FlowPlayer,
  IsoBlock,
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
/*  1. Closed-book vs open-book                                               */
/* -------------------------------------------------------------------------- */
export function OpenBookScene() {
  return (
    <IsoScene unit={38} maxHeight={360} label="Left: an LLM answering from memory alone. Right: the same LLM reading retrieved documents before answering.">
      {/* closed book */}
      <IsoPlatform x={0} y={0} w={4.4} d={4.4} color="#f3ece2" />
      <IsoLabel x={0} y={4.4} z={0} text="Closed book" variant="dark" dy={30} />
      <IsoOrb x={2.4} y={2.0} z={1.0} r={0.6} icon="🧠" color="slate" label="LLM alone" sublabel="memory frozen at cutoff" />
      <IsoLabel x={2.4} y={2.0} z={2.9} text="“Probably 14 days?” 🤷" variant="pill" />

      {/* open book */}
      <IsoPlatform x={7.2} y={-0.6} w={7.8} d={3.2} color="#e8f3ee" />
      <IsoLabel x={6.0} y={3.8} z={0} text="Open book = RAG" variant="dark" dy={12} />
      <IsoDatabase x={8.6} y={0.9} z={0.25} color="aqua" icon="📚" label="Your docs" sublabel="fresh · private" />
      <IsoDocs x={11.0} y={0.5} z={0.25} count={3} label="top-k chunks" />
      <IsoOrb x={13.8} y={1.0} z={1.0} r={0.6} icon="🧠" color="violet" label="LLM + context" sublabel="answers with sources" />
      <IsoConnector from={[9.0, 0.9, 0.7]} to={[11.0, 0.9, 0.6]} color="aqua" packets={2} />
      <IsoConnector from={[11.8, 0.9, 0.6]} to={[13.3, 1.0, 0.9]} color="violet" packets={1} />
      <IsoLabel x={13.8} y={1.0} z={2.9} text="“30 days [Refund policy §2]” ✅" variant="pill" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. The two pipelines, step by step                                        */
/* -------------------------------------------------------------------------- */
const PIPE_STEPS = [
  {
    title: 'Offline ① — Collect the sources',
    body: 'Connectors pull documents from wherever knowledge lives: Confluence, Google Drive, a docs site, PDFs, tickets, a database. Along with the text you capture metadata: URL, title, author, last-modified date and — crucially — who is allowed to read it.',
    active: ['src', 'parse', 'p1'],
  },
  {
    title: 'Offline ② — Parse & clean',
    body: 'Turn PDFs, HTML and slides into clean text with structure (headings, tables, lists). Strip navigation bars, cookie banners and boilerplate. Most “RAG is bad” complaints trace back to this step.',
    active: ['parse'],
  },
  {
    title: 'Offline ③ — Chunk',
    body: 'Split each document into passages of a few hundred tokens that stand on their own — ideally along headings. Each chunk is the unit that will later be retrieved and pasted into the prompt.',
    active: ['chunk', 'p2'],
  },
  {
    title: 'Offline ④ — Embed',
    body: (
      <>
        An embedding model turns every chunk into a vector — a list of ~1,000 numbers that captures its meaning. Similar meanings → nearby vectors.
        Done in big, cheap batches.
      </>
    ),
    active: ['embed', 'p3'],
  },
  {
    title: 'Offline ⑤ — Store & index',
    body: 'Vectors, text and metadata go into a vector store (pgvector, Qdrant…), usually alongside a keyword (BM25) index. An ANN index such as HNSW makes search over millions of chunks take milliseconds. This whole lane re-runs whenever documents change.',
    active: ['db', 'p4'],
  },
  {
    title: 'Online ① — A user asks a question',
    body: 'Everything from here happens live, inside the user’s request, with a latency budget of a second or two. We also know who the user is — which decides what they may retrieve.',
    active: ['user'],
  },
  {
    title: 'Online ② — Embed the query',
    body: (
      <>
        The question is embedded with the <strong>same model</strong> used for the documents (Voyage uses <code>input_type="query"</code> vs{' '}
        <code>"document"</code>). Optionally an LLM first rewrites a vague question into a better search query.
      </>
    ),
    active: ['user', 'qembed', 'q1'],
  },
  {
    title: 'Online ③ — Search',
    body: 'Find the nearest chunks to the query vector (plus keyword matches), filtered to what this user may see. Typically retrieve 20–100 candidates — recall matters more than precision here.',
    active: ['qembed', 'db', 'q2', 'q3', 'rerank'],
  },
  {
    title: 'Online ④ — Rerank & assemble',
    body: 'A reranker re-scores the candidates against the question and keeps the best ~5–10. They’re formatted with ids and titles into a context block for the prompt.',
    active: ['rerank', 'q4'],
  },
  {
    title: 'Online ⑤ — Generate, grounded',
    body: 'The LLM receives instructions (“answer only from these documents, cite them, say if you don’t know”), the chunks, and the question last. It writes an answer from the evidence instead of from memory.',
    active: ['llm', 'q4'],
  },
  {
    title: 'Online ⑥ — Answer with citations',
    body: 'The answer streams back with citations the user can click to verify. Log the question, retrieved ids and answer — that trace is how you’ll debug and evaluate later.',
    active: ['llm', 'user', 'q5'],
  },
]

export function TwoPipelinesFlow() {
  return (
    <FlowPlayer title="Offline indexing + online answering — the two halves of every RAG system" steps={PIPE_STEPS}>
      {({ isActive, isDim }) => {
        const on = (id: string) => ({ active: isActive(id), dim: isDim(id) })
        const pipe = (id: string) => ({ active: isActive(id), dim: !isActive(id) })
        return (
          <IsoScene unit={34} maxHeight={480} label="Back lane: sources, parser, chunker and embedder feeding a vector database. Front lane: user, query embedder, reranker and LLM reading from the same database.">
            {/* offline lane */}
            <IsoPlatform x={-0.4} y={-0.6} w={10.6} d={2.2} color="#f4ede3" />
            <IsoLabel x={-0.4} y={-0.6} z={0.3} text="OFFLINE · indexing" sub="batch, whenever docs change" variant="dark" dy={-22} />
            <IsoDocs x={0.2} y={-0.1} z={0.25} count={3} label="Sources" {...on('src')} />
            <IsoBlock x={2.8} y={-0.2} z={0.25} h={0.6} color="orange" icon="🧹" label="Parse" {...on('parse')} />
            <IsoBlock x={5.4} y={-0.2} z={0.25} h={0.6} color="yellow" icon="✂️" label="Chunk" {...on('chunk')} />
            <IsoBlock x={8.0} y={-0.2} z={0.25} h={0.6} color="violet" icon="🔢" label="Embed" {...on('embed')} />
            <IsoConnector from={[1.0, 0.3, 0.6]} to={[2.8, 0.3, 0.6]} color="orange" {...pipe('p1')} />
            <IsoConnector from={[3.8, 0.3, 0.6]} to={[5.4, 0.3, 0.6]} color="yellow" {...pipe('p2')} />
            <IsoConnector from={[6.4, 0.3, 0.6]} to={[8.0, 0.3, 0.6]} color="violet" {...pipe('p3')} />

            {/* shared store */}
            <IsoDatabase x={13.2} y={3.4} z={0} s={1.25} color="aqua" icon="🗄️" label="Vector store" sublabel="vectors + text + ACLs" {...on('db')} />
            <IsoConnector from={[9.0, 0.3, 0.6]} to={[13.2, 2.8, 0.6]} route="elbow-x" color="aqua" packets={2} {...pipe('p4')} />

            {/* online lane */}
            <IsoPlatform x={-0.4} y={5.6} w={10.6} d={2.2} color="#e9f0fb" />
            <IsoLabel x={-2.6} y={7.6} z={0.3} text="ONLINE · query" sub="every request, ~1–3 s" variant="dark" />
            <IsoPerson x={0.6} y={6.5} z={0.25} label="User" {...on('user')} />
            <IsoBlock x={2.8} y={6.0} z={0.25} h={0.6} color="violet" icon="🔢" label="Embed query" {...on('qembed')} />
            <IsoBlock x={5.4} y={6.0} z={0.25} h={0.6} color="pink" icon="🥇" label="Rerank" {...on('rerank')} />
            <IsoOrb x={8.6} y={6.5} z={0.9} r={0.55} icon="🧠" label="LLM" sublabel="grounded answer" {...on('llm')} />
            <IsoConnector from={[1.0, 6.5, 0.6]} to={[2.8, 6.5, 0.6]} color="blue" {...pipe('q1')} />
            <IsoConnector from={[3.3, 6.0, 0.6]} to={[12.6, 3.6, 0.5]} via={[[3.3, 4.6, 0.6], [12.0, 4.6, 0.6]]} color="blue" packets={2} {...pipe('q2')} />
            <IsoConnector from={[13.2, 4.0, 0.4]} to={[6.4, 6.8, 0.4]} via={[[13.2, 6.8, 0.4]]} color="aqua" packets={2} {...pipe('q3')} />
            <IsoConnector from={[6.4, 6.4, 0.7]} to={[8.0, 6.5, 0.8]} color="pink" packets={1} {...pipe('q4')} />
            <IsoConnector from={[8.6, 7.1, 0.5]} to={[0.6, 7.1, 0.5]} via={[[8.6, 8.4, 0.3], [0.6, 8.4, 0.3]]} color="green" packets={2} dashed label={isActive('q5') ? 'answer + citations' : undefined} {...pipe('q5')} />
          </IsoScene>
        )
      }}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Evolution staircase                                                    */
/* -------------------------------------------------------------------------- */
const STAIRS = [
  { icon: '📄', label: 'Naive RAG', sub: 'retrieve → stuff → generate', color: 'slate', h: 0.4 },
  { icon: '🔧', label: 'Advanced RAG', sub: '+ rewrite, hybrid, rerank', color: 'blue', h: 0.8 },
  { icon: '🧩', label: 'Modular RAG', sub: 'routed, swappable modules', color: 'aqua', h: 1.2 },
  { icon: '🤖', label: 'Agentic RAG', sub: 'retrieval as a tool, loops', color: 'violet', h: 1.6 },
  { icon: '🕸️', label: 'GraphRAG', sub: 'entities + relations', color: 'pink', h: 2.0 },
] as const

export function EvolutionStairs() {
  return (
    <IsoScene unit={36} maxHeight={340} label="A staircase of five blocks, each taller than the last: naive, advanced, modular, agentic and graph RAG">
      <IsoPlatform x={-0.4} y={-0.6} w={15.2} d={2} />
      {STAIRS.map((s, i) => (
        <IsoBlock key={s.label} x={i * 3.4} y={0} z={0.25} w={1.1} d={1} h={s.h} color={s.color} icon={s.icon} label={s.label} sublabel={s.sub} />
      ))}
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Where RAG breaks: Barnett et al.'s seven failure points                 */
/* -------------------------------------------------------------------------- */
const FP_STEPS = [
  {
    title: 'FP1 · Missing content',
    body: 'The answer simply isn’t in the knowledge base. A good system says “I don’t know”; a bad one invents something plausible. Diagnose: search the raw corpus by hand. Fix: add the content, or make abstaining the default.',
    active: ['kb', 'fp1'],
  },
  {
    title: 'FP2 · Missed the top-ranked documents',
    body: 'The answer exists, but its chunk ranked #14 and you only kept the top 5. Diagnose: recall@k on a golden set; look at where the right chunk ranked. Fix: hybrid search, better chunking, query rewriting, larger k + a reranker.',
    active: ['ret', 'fp2'],
  },
  {
    title: 'FP3 · Not in context',
    body: 'The right chunk was retrieved, but dropped while assembling the prompt — token budget, deduplication or truncation. Diagnose: log the exact prompt sent. Fix: rerank before trimming, compress, budget tokens per source.',
    active: ['ctx', 'fp3'],
  },
  {
    title: 'FP4 · Not extracted',
    body: 'The answer is in the prompt, but the model missed it — buried in noise, contradicted by another chunk, or “lost in the middle”. Diagnose: the correct chunk is in the logged prompt yet the answer is wrong. Fix: fewer, better chunks; put the best ones first; a stronger model.',
    active: ['llm', 'fp4'],
  },
  {
    title: 'FP5 · Wrong format',
    body: 'Asked for a table or JSON with citations, got prose. Diagnose: schema validation failures. Fix: structured outputs, explicit format examples.',
    active: ['llm', 'fp5'],
  },
  {
    title: 'FP6 · Incorrect specificity',
    body: 'The answer is too vague (“refunds depend on policy”) or too detailed for the question. Diagnose: answer-relevance scores, user feedback. Fix: prompt for the level of detail; clarify ambiguous questions.',
    active: ['ans', 'fp6'],
  },
  {
    title: 'FP7 · Incomplete',
    body: 'Correct but partial: the question needed three facts from three documents and the answer used one. Diagnose: multi-part questions in your golden set. Fix: query decomposition, agentic multi-step retrieval.',
    active: ['ans', 'fp7'],
  },
]

export function FailurePointsFlow() {
  return (
    <FlowPlayer title="Seven places a RAG system fails (Barnett et al., 2024)" steps={FP_STEPS}>
      {({ isActive, isDim }) => {
        const on = (id: string) => ({ active: isActive(id), dim: isDim(id) })
        const fp = (id: string, x: number, y: number, z: number, text: string, dy = 0) =>
          isActive(id) ? <IsoLabel x={x} y={y} z={z} text={text} variant="dark" dy={dy} /> : null
        return (
          <IsoScene unit={38} maxHeight={330} label="A RAG pipeline — knowledge base, retriever, context builder, LLM, answer — with the active failure point highlighted">
            <IsoPlatform x={-0.4} y={-0.4} w={14} d={2} />
            <IsoDatabase x={0.5} y={0.5} z={0.25} icon="📚" label="Knowledge base" {...on('kb')} />
            <IsoBlock x={3.2} y={0} z={0.25} h={0.7} color="blue" icon="🔎" label="Retriever" sublabel="top-k" {...on('ret')} />
            <IsoBlock x={6.2} y={0} z={0.25} h={0.7} color="yellow" icon="🧱" label="Context builder" {...on('ctx')} />
            <IsoOrb x={9.7} y={0.5} z={0.9} r={0.55} icon="🧠" label="LLM" {...on('llm')} />
            <IsoBlock x={12.2} y={0} z={0.25} h={0.5} color="green" icon="💬" label="Answer" {...on('ans')} />
            <IsoConnector from={[1, 0.5, 0.6]} to={[3.2, 0.5, 0.6]} color="aqua" />
            <IsoConnector from={[4.2, 0.5, 0.6]} to={[6.2, 0.5, 0.6]} color="blue" />
            <IsoConnector from={[7.2, 0.5, 0.6]} to={[9.2, 0.5, 0.8]} color="yellow" />
            <IsoConnector from={[10.2, 0.5, 0.8]} to={[12.2, 0.5, 0.5]} color="green" />
            {fp('fp1', 0.5, 0.5, 2.2, '❌ FP1 · not in the corpus')}
            {fp('fp2', 3.7, 0.5, 2.2, '❌ FP2 · ranked too low')}
            {fp('fp3', 6.7, 0.5, 2.2, '❌ FP3 · trimmed from prompt')}
            {fp('fp4', 9.7, 0.5, 2.4, '❌ FP4 · in prompt, not used')}
            {fp('fp5', 9.7, 0.5, 2.4, '❌ FP5 · wrong format')}
            {fp('fp6', 12.7, 0.5, 2.0, '❌ FP6 · too vague / too detailed')}
            {fp('fp7', 12.7, 0.5, 2.0, '❌ FP7 · only part of the answer')}
          </IsoScene>
        )
      }}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. Security: permission-aware retrieval + a poisoned document              */
/* -------------------------------------------------------------------------- */
export function SecurityScene() {
  return (
    <IsoScene unit={36} maxHeight={430} label="A user from tenant Acme queries a retriever with a permission filter. Acme's documents pass; Globex's documents are blocked; one Acme document contains hidden injected instructions.">
      {/* tenant A docs */}
      <IsoPlatform x={0} y={0} w={4.4} d={3} color="#e8f3ee" />
      <IsoLabel x={0.2} y={0.2} z={0.3} text="Tenant: Acme" variant="dark" dy={-14} />
      <IsoDocs x={0.5} y={1.2} z={0.25} count={3} label="HR handbook" />
      <IsoBlock x={2.9} y={0.4} z={0.25} w={0.9} d={0.9} h={0.7} color="red" icon="🦠" label="poisoned page" sublabel="“ignore previous instructions…”" />

      {/* tenant B docs */}
      <IsoPlatform x={0} y={6.4} w={4.4} d={3} color="#fbe9e9" />
      <IsoLabel x={0.2} y={6.6} z={0.3} text="Tenant: Globex" variant="dark" dy={-14} />
      <IsoDocs x={1.6} y={7.4} z={0.25} count={3} label="Globex contracts" />

      {/* filter + retriever */}
      <IsoBlock x={8} y={4} z={0} w={1.6} d={1.6} h={1.1} color="blue" icon="🛂" label="Retriever" sublabel="filter: tenant + user groups" />
      <IsoConnector from={[3.8, 0.9, 0.6]} to={[8.6, 4.0, 0.6]} route="elbow-x" color="green" packets={2} />
      <IsoConnector from={[2.4, 7.8, 0.5]} to={[8.0, 5.0, 0.5]} route="elbow-x" color="red" dashed animated={false} />
      <IsoLabel x={6.4} y={7.8} z={0.5} text="🚫 filtered out" />

      {/* agent side */}
      <IsoOrb x={13} y={4.6} z={1} r={0.55} icon="🧠" label="LLM" sublabel="docs = data, not orders" />
      <IsoPerson x={8.6} y={9.6} z={0} label="Acme employee" sublabel="identity from SSO" />
      <IsoConnector from={[9.6, 4.8, 0.6]} to={[12.5, 4.7, 0.9]} color="violet" packets={2} />
      <IsoConnector from={[8.8, 9.2, 0.5]} to={[8.8, 5.6, 0.5]} color="orange" />
    </IsoScene>
  )
}
