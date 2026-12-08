import { CartesianGrid, LabelList, Legend, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import {
  ChartCard,
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoConnector,
  IsoDatabase,
  IsoDocs,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoText,
  SERIES,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. The memory palace                                                      */
/* -------------------------------------------------------------------------- */
export function MemoryPalace() {
  return (
    <IsoScene unit={38} maxHeight={500} label="A memory palace: the agent in the middle, with rooms for working, episodic, semantic and procedural memory">
      <IsoPlatform x={0} y={0} w={10} d={10} />
      {/* rooms */}
      <IsoPlatform x={0.5} y={0.5} w={3} d={3} z={0.25} h={0.15} color="#ece6fb" />
      <IsoPlatform x={6.5} y={0.5} w={3} d={3} z={0.25} h={0.15} color="#e0f4ee" />
      <IsoPlatform x={0.5} y={6.5} w={3} d={3} z={0.25} h={0.15} color="#fbf0d8" />
      <IsoPlatform x={6.5} y={6.5} w={3} d={3} z={0.25} h={0.15} color="#fbe6ef" />
      {/* working memory (back) */}
      <IsoBlock x={1.3} y={1.3} z={0.4} w={1.4} d={1.4} h={1.2} glass color="violet" icon="🧠" label="Working memory" sublabel="the context window · short-term" labelPos="top" />
      {/* semantic (right) */}
      <IsoDatabase x={7.6} y={1.6} z={0.4} label="Semantic memory" sublabel="facts · “Priya is vegetarian”" />
      {/* episodic (left) */}
      <IsoDocs x={1.4} y={7.4} z={0.4} count={5} label="Episodic memory" sublabel="past events · “last Tuesday we…”" />
      {/* procedural (front) */}
      <IsoBlock x={7.4} y={7.4} z={0.4} w={1.2} d={1.2} h={0.6} color="pink" icon="📜" label="Procedural memory" sublabel="how-to · prompts, skills, rules" />
      {/* the agent */}
      <IsoAgent x={4.6} y={4.6} z={0.25} label="Agent" float />
      <IsoConnector from={[4.9, 4.7, 0.8]} to={[2.7, 2.7, 0.9]} color="violet" packets={2} bidirectional />
      <IsoConnector from={[5.4, 4.8, 0.6]} to={[7.8, 2.4, 0.6]} color="aqua" packets={1} bidirectional />
      <IsoConnector from={[4.8, 5.4, 0.6]} to={[2.3, 7.6, 0.5]} color="yellow" packets={1} bidirectional />
      <IsoConnector from={[5.4, 5.4, 0.6]} to={[7.4, 7.6, 0.6]} color="pink" packets={1} bidirectional />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Embedding scatter                                                      */
/* -------------------------------------------------------------------------- */
const CLUSTERS = [
  {
    name: 'Animals',
    pts: [
      { x: 2, y: 8, word: 'cat' },
      { x: 2.7, y: 8.6, word: 'dog' },
      { x: 1.5, y: 7.3, word: 'kitten' },
      { x: 3.2, y: 7.7, word: 'puppy' },
      { x: 1.2, y: 8.9, word: 'lion' },
    ],
  },
  {
    name: 'Food',
    pts: [
      { x: 7.6, y: 8.2, word: 'apple' },
      { x: 8.6, y: 7.5, word: 'banana' },
      { x: 8.3, y: 8.9, word: 'mango' },
      { x: 7.1, y: 7.4, word: 'bread' },
      { x: 6.4, y: 8.7, word: 'pizza' },
    ],
  },
  {
    name: 'Programming',
    pts: [
      { x: 2.8, y: 1.9, word: 'javascript' },
      { x: 1.6, y: 1.3, word: 'rust' },
      { x: 3.4, y: 2.9, word: 'function' },
      { x: 1.4, y: 2.6, word: 'compiler' },
      { x: 2.3, y: 4.6, word: 'python' },
    ],
  },
  {
    name: 'Money',
    pts: [
      { x: 7.6, y: 2.2, word: 'invoice' },
      { x: 8.5, y: 1.4, word: 'bond' },
      { x: 8.3, y: 3.0, word: 'refund' },
      { x: 6.9, y: 1.3, word: 'payment' },
      { x: 9.0, y: 2.3, word: 'stock' },
    ],
  },
]

export function EmbeddingScatter() {
  return (
    <ChartCard
      title="Words in “meaning space”"
      subtitle="Illustrative 2-D projection — real embeddings have ~1,000 dimensions. Similar meanings land close together. ★ = a user query."
      wide
    >
      <ResponsiveContainer width="100%" height={400}>
        <ScatterChart margin={{ top: 16, right: 24, bottom: 8, left: 0 }}>
          <CartesianGrid {...gridProps} vertical />
          <XAxis type="number" dataKey="x" domain={[0, 10]} tick={false} axisLine={false} name="dim 1" />
          <YAxis type="number" dataKey="y" domain={[0, 10]} tick={false} axisLine={false} name="dim 2" width={10} />
          <Tooltip {...tooltipProps} cursor={{ strokeDasharray: '3 3' }} formatter={() => ''} labelFormatter={() => ''} />
          <Legend {...legendProps} />
          {CLUSTERS.map((c, i) => (
            <Scatter key={c.name} name={c.name} data={c.pts} fill={SERIES[i]} isAnimationActive={false}>
              <LabelList dataKey="word" position="top" style={{ fontSize: 11, fill: '#3d3a4b' }} />
            </Scatter>
          ))}
          <Scatter name="Query: “I was charged twice”" data={[{ x: 7.3, y: 3.6, word: '“charged twice”' }]} fill={SERIES[6]} shape="star" isAnimationActive={false}>
            <LabelList dataKey="word" position="left" style={{ fontSize: 12, fontWeight: 600, fill: SERIES[6] }} />
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. The RAG pipeline                                                       */
/* -------------------------------------------------------------------------- */
export function RagFlow() {
  return (
    <FlowPlayer
      title="The RAG pipeline, end to end"
      steps={[
        { title: 'Ingest (offline)', body: 'Collect the source documents — PDFs, wiki pages, tickets, code — and convert them to clean text, keeping metadata like title, URL, date and permissions.', active: ['docs'] },
        { title: 'Chunk', body: 'Split each document into passages of a few hundred tokens that make sense on their own. Chunk quality caps retrieval quality.', active: ['docs', 'chunker', 'i1'] },
        { title: 'Embed', body: 'Run every chunk through an embedding model to get a vector — a list of ~1,000 numbers capturing its meaning.', active: ['chunker', 'embedder', 'i2'] },
        { title: 'Store', body: 'Save vector + text + metadata in a vector database with an index (e.g. HNSW) for fast nearest-neighbour search. Indexing is done!', active: ['embedder', 'db', 'i3'] },
        { title: 'A question arrives (online)', body: 'At query time, embed the user’s question with the same embedding model.', active: ['user', 'qembed', 'q1'] },
        { title: 'Retrieve', body: 'Find the chunks whose vectors are closest to the question’s vector — say the top 50. (Hybrid search adds keyword matches too.)', active: ['qembed', 'db', 'q2'] },
        { title: 'Rerank', body: 'A reranker model reads the question with each candidate and re-scores them precisely. Keep the best ~5.', active: ['db', 'rerank', 'q3'] },
        { title: 'Generate', body: 'Put the top chunks into the prompt and let the LLM answer, citing its sources. Grounded, current, and checkable.', active: ['rerank', 'llm', 'user', 'q4', 'q5'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={38} maxHeight={440} label="Indexing row: documents, chunker, embedder, vector database. Query row: user, query embedder, reranker, LLM">
          <IsoPlatform x={0} y={0} w={10} d={10} />
          <IsoText x={0.4} y={0.6} z={0.25} text="① INDEXING · OFFLINE" size={11} color="#b9ae9c" />
          <IsoText x={0.4} y={9.7} z={0.25} text="② QUERY · ONLINE" size={11} color="#b9ae9c" />
          {/* indexing row (top of screen) */}
          <IsoDocs x={0.6} y={5} z={0.25} count={5} label="Documents" active={isActive('docs')} dim={isDim('docs')} />
          <IsoBlock x={2.25} y={3.25} z={0.25} h={0.6} color="orange" icon="✂️" label="Chunker" active={isActive('chunker')} dim={isDim('chunker')} />
          <IsoBlock x={4} y={1.5} z={0.25} h={0.6} color="violet" icon="🔢" label="Embedding model" active={isActive('embedder')} dim={isDim('embedder')} />
          <IsoDatabase x={6.4} y={0.7} z={0.25} label="Vector DB" sublabel="HNSW index" labelPos="top" active={isActive('db')} dim={isDim('db')} />
          <IsoConnector from={[1.5, 5.3, 0.4]} to={[2.3, 4.2, 0.5]} color="orange" packets={2} active={isActive('i1')} dim={!isActive('i1')} />
          <IsoConnector from={[3.25, 3.6, 0.5]} to={[4, 2.3, 0.5]} color="violet" packets={2} active={isActive('i2')} dim={!isActive('i2')} />
          <IsoConnector from={[5, 1.9, 0.5]} to={[5.9, 1.0, 0.6]} color="aqua" packets={2} active={isActive('i3')} dim={!isActive('i3')} />
          {/* query row (bottom of screen) */}
          <IsoPerson x={3} y={8.5} z={0.25} label="User" active={isActive('user')} dim={isDim('user')} />
          <IsoBlock x={4.25} y={6.25} z={0.25} h={0.6} color="violet" icon="❓" label="Embed query" active={isActive('qembed')} dim={isDim('qembed')} />
          <IsoBlock x={6} y={4.5} z={0.25} h={0.6} color="yellow" icon="🥇" label="Reranker" active={isActive('rerank')} dim={isDim('rerank')} />
          <IsoOrb x={8.4} y={3.1} z={0.4} r={0.5} icon="🧠" label="LLM" sublabel="answer + citations" active={isActive('llm')} dim={isDim('llm')} />
          <IsoConnector from={[3.3, 8.1, 0.5]} to={[4.3, 7.2, 0.5]} color="violet" packets={1} active={isActive('q1')} dim={!isActive('q1')} />
          <IsoConnector from={[5.0, 6.3, 0.6]} to={[6.3, 1.2, 0.6]} color="violet" packets={2} active={isActive('q2')} dim={!isActive('q2')} />
          <IsoConnector from={[6.8, 1.2, 0.5]} to={[6.8, 4.5, 0.5]} color="aqua" packets={3} active={isActive('q3')} dim={!isActive('q3')} />
          <IsoConnector from={[7, 4.9, 0.6]} to={[8.1, 3.6, 0.6]} color="yellow" packets={2} active={isActive('q4')} dim={!isActive('q4')} label="top 5" />
          <IsoConnector from={[8.8, 3.6, 0.35]} to={[3.4, 9.1, 0.35]} route="elbow-y" color="green" packets={1} active={isActive('q5')} dim={!isActive('q5')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. A tiny knowledge graph (GraphRAG)                                       */
/* -------------------------------------------------------------------------- */
export function KnowledgeGraphScene() {
  const nodes: { id: string; x: number; y: number; icon: string; label: string; color: string }[] = [
    { id: 'priya', x: 0.6, y: 7.6, icon: '👩‍💻', label: 'Priya', color: 'orange' },
    { id: 'payments', x: 3.1, y: 3.1, icon: '💳', label: 'Payments team', color: 'blue' },
    { id: 'ledger', x: 7.6, y: 0.6, icon: '📒', label: 'Ledger service', color: 'aqua' },
    { id: 'inc', x: 8.5, y: 6.7, icon: '🔥', label: 'Incident #2291', color: 'red' },
    { id: 'kafka', x: 12.5, y: 2.7, icon: '📨', label: 'Kafka', color: 'violet' },
    { id: 'q3', x: 5.2, y: 11, icon: '🎯', label: 'Q3 roadmap', color: 'yellow' },
  ]
  const at = (id: string): [number, number, number] => {
    const n = nodes.find((m) => m.id === id)!
    return [n.x, n.y, 0.9]
  }
  const edges: [string, string, string?][] = [
    ['priya', 'payments', 'member of'],
    ['payments', 'ledger', 'owns'],
    ['ledger', 'kafka', 'depends on'],
    ['inc', 'ledger', 'affected'],
    ['priya', 'inc', 'resolved'],
    ['q3', 'inc', 'blocked by'],
  ]
  return (
    <IsoScene unit={36} maxHeight={380} label="A small knowledge graph of entities (people, teams, services, incidents) connected by labelled relationships">
      {edges.map(([a, b, l]) => (
        <IsoConnector key={a + b} from={at(a)} to={at(b)} color="slate" arrow={false} label={l} packets={1} />
      ))}
      {nodes.map((n) => (
        <IsoOrb key={n.id} x={n.x} y={n.y} z={0.5} r={0.42} icon={n.icon} color={n.color} label={n.label} labelPos={n.id === 'ledger' || n.id === 'payments' ? 'top' : 'bottom'} />
      ))}
    </IsoScene>
  )
}
