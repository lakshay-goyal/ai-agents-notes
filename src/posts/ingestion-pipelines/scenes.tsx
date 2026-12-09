import { useState } from 'react'
import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoCloud,
  IsoConnector,
  IsoDatabase,
  IsoDocs,
  IsoOrb,
  IsoPlatform,
  IsoScene,
  IsoServer,
  IsoLabel,
  IsoPerson,
} from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. The whole ingestion pipeline, stage by stage                           */
/* -------------------------------------------------------------------------- */
const R1 = 0.6 // y of the top row
const R2 = 5 // y of the bottom row

export function IngestionFlow() {
  return (
    <FlowPlayer
      title="One document’s journey into the index"
      steps={[
        {
          title: '1 · Sources & connectors',
          body: 'A connector watches each source (Drive, Confluence, S3, a website, a database) and emits change events: “doc X was created / updated / deleted”, plus its permissions.',
          active: ['src', 'load', 'c1'],
        },
        {
          title: '2 · Load',
          body: 'Download the raw bytes (or export Google Docs to .docx), record the source URL, modified time and a content hash. If the hash matches what we indexed last time, stop here — nothing changed.',
          active: ['load', 'ledger', 'c0'],
        },
        {
          title: '3 · Parse',
          body: 'Turn bytes into structured text: reading order, headings, tables, page numbers. PDFs with no text layer go through OCR; charts and diagrams may go to a vision model.',
          active: ['parse', 'c2'],
        },
        {
          title: '4 · Clean & normalize',
          body: 'Strip boilerplate (nav bars, footers, cookie banners), fix unicode and hyphenation, drop exact and near-duplicates, detect language, redact PII.',
          active: ['clean', 'c3'],
        },
        {
          title: '5 · Chunk',
          body: 'Split into retrievable passages along the document’s own structure (headings, paragraphs, functions), each carrying its section path.',
          active: ['chunk', 'c4'],
        },
        {
          title: '6 · Enrich',
          body: 'Attach metadata (ids, ACLs, tenant, dates, version) and optionally an LLM-written context header, a summary or hypothetical questions per chunk.',
          active: ['enrich', 'c5'],
        },
        {
          title: '7 · Embed',
          body: 'Send only new or changed chunks to the embedding model in batches, with retries and backoff. Store the model name and dimension next to every vector.',
          active: ['embed', 'c6'],
        },
        {
          title: '8 · Index / upsert',
          body: 'Upsert chunks under deterministic ids (re-runs are harmless), delete chunks that disappeared from the new version, update the ledger — all in one transaction per document.',
          active: ['index', 'ledger', 'c7'],
        },
        {
          title: '9 · Verify',
          body: 'Check counts per stage, spot-check that the doc is retrievable, run the golden-set recall test after big changes, and send failures to a dead-letter queue.',
          active: ['verify', 'index', 'c8'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={34} maxHeight={430} label="An ingestion pipeline: sources, load, parse, clean, chunk on the top row; enrich, embed, index and verify on the bottom row">
          <IsoPlatform x={-0.4} y={-0.2} w={14.4} d={7.2} />
          {/* top row */}
          <IsoDocs x={0.3} y={R1} z={0.25} count={3} labelPos="none" label="Sources" active={isActive('src')} dim={isDim('src')} />
          <IsoLabel x={0.2} y={R1 - 0.6} z={1.1} text="Sources" sub="Drive · S3 · web · DB" />
          <IsoBlock x={3.2} y={R1} z={0.25} h={0.6} color="slate" icon="🔌" label="Load" sublabel="bytes + hash" active={isActive('load')} dim={isDim('load')} />
          <IsoBlock x={6.0} y={R1} z={0.25} h={0.6} color="blue" icon="🔍" label="Parse" sublabel="layout · OCR · tables" active={isActive('parse')} dim={isDim('parse')} />
          <IsoBlock x={8.8} y={R1} z={0.25} h={0.6} color="aqua" icon="🧹" label="Clean" sublabel="dedupe · PII" active={isActive('clean')} dim={isDim('clean')} />
          <IsoBlock x={11.6} y={R1} z={0.25} h={0.6} color="yellow" icon="✂️" label="Chunk" active={isActive('chunk')} dim={isDim('chunk')} />
          {/* bottom row (flows right → left) */}
          <IsoOrb x={12.1} y={R2 + 0.5} z={0.9} r={0.5} icon="🏷️" label="Enrich" sublabel="metadata · context" active={isActive('enrich')} dim={isDim('enrich')} />
          <IsoBlock x={8.8} y={R2} z={0.25} h={0.6} color="violet" icon="🧮" label="Embed" sublabel="batched" active={isActive('embed')} dim={isDim('embed')} />
          <IsoDatabase x={6.4} y={R2 + 0.5} z={0.25} label="Vector index" active={isActive('index')} dim={isDim('index')} />
          <IsoBlock x={3.2} y={R2} z={0.25} h={0.6} color="green" icon="✅" label="Verify" active={isActive('verify')} dim={isDim('verify')} />
          <IsoBlock x={0.3} y={R2} z={0.25} w={1} d={1} h={0.4} color="paper" icon="📒" label="Ledger" sublabel="hashes · cursors" active={isActive('ledger')} dim={isDim('ledger')} />
          {/* pipes */}
          <IsoConnector from={[1.3, R1 + 0.5, 0.6]} to={[3.2, R1 + 0.5, 0.6]} color="slate" active={isActive('c1')} dim={!isActive('c1')} />
          <IsoConnector from={[3.7, R1 + 1, 0.5]} to={[0.8, R2, 0.5]} color="slate" dashed bidirectional active={isActive('c0')} dim={!isActive('c0') && !isActive('c7')} />
          <IsoConnector from={[4.2, R1 + 0.5, 0.6]} to={[6.0, R1 + 0.5, 0.6]} color="blue" active={isActive('c2')} dim={!isActive('c2')} />
          <IsoConnector from={[7.0, R1 + 0.5, 0.6]} to={[8.8, R1 + 0.5, 0.6]} color="aqua" active={isActive('c3')} dim={!isActive('c3')} />
          <IsoConnector from={[9.8, R1 + 0.5, 0.6]} to={[11.6, R1 + 0.5, 0.6]} color="yellow" active={isActive('c4')} dim={!isActive('c4')} />
          <IsoConnector from={[12.1, R1 + 1, 0.6]} to={[12.1, R2, 0.8]} color="orange" active={isActive('c5')} dim={!isActive('c5')} />
          <IsoConnector from={[11.6, R2 + 0.5, 0.8]} to={[9.8, R2 + 0.5, 0.6]} color="violet" active={isActive('c6')} dim={!isActive('c6')} />
          <IsoConnector from={[8.8, R2 + 0.5, 0.6]} to={[6.9, R2 + 0.5, 0.6]} color="violet" packets={2} active={isActive('c7')} dim={!isActive('c7')} />
          <IsoConnector from={[5.9, R2 + 0.5, 0.5]} to={[4.2, R2 + 0.5, 0.5]} color="green" bidirectional active={isActive('c8')} dim={!isActive('c8')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Push vs pull vs CDC                                                    */
/* -------------------------------------------------------------------------- */
export function SyncModesScene() {
  const L2 = 4.4
  const L3 = 8.8
  return (
    <IsoScene unit={32} maxHeight={460} label="Three ways to learn about changes: webhooks push events, a scheduler polls an API, and change data capture streams a database log">
      {/* lane 1: push */}
      <IsoPlatform x={0} y={0} w={11} d={2.6} color="#efe8dc" />
      <IsoLabel x={-1.6} y={1.3} z={0.3} text="PUSH" sub="webhooks" variant="dark" />
      <IsoCloud x={1.4} y={1.3} z={1.2} s={0.75} icon="📝" label="Notion / Confluence" />
      <IsoBlock x={4.6} y={0.8} z={0.25} h={0.5} color="orange" icon="📨" label="Webhook endpoint" />
      <IsoBlock x={8.6} y={0.8} z={0.25} w={1.2} h={0.5} color="ink" icon="📬" label="Queue" />
      <IsoConnector from={[2.1, 1.3, 0.9]} to={[4.6, 1.3, 0.5]} color="orange" packets={2} />
      <IsoConnector from={[5.6, 1.3, 0.5]} to={[8.6, 1.3, 0.5]} color="orange" />
      {/* lane 2: pull */}
      <IsoPlatform x={0} y={L2} w={11} d={2.6} color="#e8eef8" />
      <IsoLabel x={-1.6} y={L2 + 1.3} z={0.3} text="PULL" sub="polling · delta APIs" variant="dark" />
      <IsoBlock x={0.9} y={L2 + 0.8} z={0.25} h={0.5} color="blue" icon="⏰" label="Scheduler" sublabel="every 10 min" />
      <IsoCloud x={5.8} y={L2 + 1.3} z={1.2} s={0.75} icon="📁" label="Drive changes API" />
      <IsoServer x={9.1} y={L2 + 0.9} z={0.25} s={0.6} label="Worker" />
      <IsoConnector from={[1.9, L2 + 1.3, 0.5]} to={[5.1, L2 + 1.3, 0.9]} color="blue" />
      <IsoConnector from={[6.5, L2 + 1.3, 0.9]} to={[9.0, L2 + 1.3, 0.5]} color="blue" packets={2} />
      {/* lane 3: CDC */}
      <IsoPlatform x={0} y={L3} w={11} d={2.6} color="#e3f3e6" />
      <IsoLabel x={-1.6} y={L3 + 1.3} z={0.3} text="CDC" sub="database log" variant="dark" />
      <IsoDatabase x={1.4} y={L3 + 1.3} z={0.25} s={0.8} color="green" label="Postgres" sublabel="WAL" />
      <IsoBlock x={4.6} y={L3 + 0.8} z={0.25} h={0.5} color="green" icon="🔁" label="Debezium" />
      <IsoBlock x={8.6} y={L3 + 0.8} z={0.25} w={1.2} h={0.5} color="ink" icon="🧵" label="Kafka topic" />
      <IsoConnector from={[1.9, L3 + 1.3, 0.5]} to={[4.6, L3 + 1.3, 0.5]} color="green" packets={3} />
      <IsoConnector from={[5.6, L3 + 1.3, 0.5]} to={[8.6, L3 + 1.3, 0.5]} color="green" packets={2} />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  2b. Permissions flow through ingestion                                    */
/* -------------------------------------------------------------------------- */
export function AclScene() {
  return (
    <IsoScene unit={38} maxHeight={360} label="A Drive file shared with the finance group is chunked; every chunk carries that ACL; at query time Priya from finance gets results and Sam from sales gets none">
      <IsoPlatform x={0} y={0} w={12.2} d={7.2} />
      <IsoDocs x={0.4} y={3.4} z={0.25} count={2} label="Drive file" sublabel="shared: group:finance" />
      <IsoBlock x={3} y={2.4} z={0.25} w={1.2} d={1.4} h={0.35} color="yellow" icon="🏷️" label="chunks" sublabel="acl = [group:finance]" />
      <IsoDatabase x={7} y={2.6} z={0.25} label="Vector index" sublabel="pre-filter on acl" />
      <IsoPerson x={11.2} y={0.6} z={0.25} label="Priya · finance" sublabel="✓ 5 results" />
      <IsoPerson x={10.6} y={6.2} z={0.25} label="Sam · sales" sublabel="✕ 0 results" />
      <IsoConnector from={[1.3, 3.8, 0.4]} to={[3, 3.4, 0.45]} color="slate" />
      <IsoConnector from={[4.2, 3.0, 0.45]} to={[6.6, 2.6, 0.5]} color="yellow" packets={2} />
      <IsoConnector from={[7.4, 2.3, 0.7]} to={[10.9, 0.7, 0.6]} color="green" packets={2} label="acl ∋ group:finance" />
      <IsoConnector from={[7.3, 3.0, 0.6]} to={[10.4, 6.0, 0.6]} color="red" dashed animated={false} />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Blue/green re-index                                                     */
/* -------------------------------------------------------------------------- */
export function BlueGreenFlow() {
  return (
    <FlowPlayer
      title="Swapping embedding models with zero downtime"
      steps={[
        {
          title: 'Live on blue',
          body: 'Your agent queries an alias (“docs”), which points at the blue index built with embedding model v2. The ingestion worker keeps blue fresh.',
          active: ['app', 'alias', 'blue', 'q-blue', 'w-blue', 'worker'],
        },
        {
          title: 'Build green in the background',
          body: 'Create a new index for model v3 (it may even have a different dimension) and backfill every document into it. Users don’t notice — they still hit blue.',
          active: ['worker', 'green', 'w-green', 'alias', 'q-blue', 'blue'],
        },
        {
          title: 'Dual-write while it catches up',
          body: 'Changes that arrive during the backfill are written to both indexes, so green ends up complete and current.',
          active: ['worker', 'w-blue', 'w-green', 'blue', 'green'],
        },
        {
          title: 'Evaluate before you trust it',
          body: 'Run the golden question set against both. Ship only if recall@k and answer quality are at least as good, and latency fits the budget.',
          active: ['golden', 'e-blue', 'e-green', 'blue', 'green'],
        },
        {
          title: 'Flip the alias',
          body: 'One atomic call repoints “docs” to green. No app deploy, no downtime — and rollback is just flipping it back.',
          active: ['app', 'alias', 'green', 'q-green'],
        },
        {
          title: 'Retire blue (later)',
          body: 'Keep blue for a few days as an instant rollback, then delete it — remembering that deletes must reach every copy, including old indexes.',
          active: ['app', 'alias', 'green', 'q-green', 'worker', 'w-green'],
        },
      ]}
    >
      {({ isActive, isDim, step }) => (
        <IsoScene unit={38} maxHeight={400} label="An agent queries an alias that points to either the blue or the green vector index, while an ingestion worker writes to one or both">
          <IsoPlatform x={0} y={0} w={14} d={7.4} />
          <IsoAgent x={0.6} y={2.8} z={0.25} label="Agent" active={isActive('app')} dim={isDim('app')} />
          <IsoBlock x={4} y={2.9} z={0.25} w={1.1} d={1.1} h={0.45} color="slate" icon="🔀" label="alias: docs" sublabel={step >= 4 ? '→ green (v3)' : '→ blue (v2)'} active={isActive('alias')} dim={isDim('alias')} />
          <IsoDatabase x={8.8} y={0.9} z={0.25} color="blue" label="Blue · model v2" active={isActive('blue')} dim={isDim('blue') || step === 5} />
          <IsoDatabase x={10.2} y={5.6} z={0.25} color="green" label="Green · model v3" active={isActive('green')} dim={isDim('green')} />
          <IsoServer x={12.8} y={2.4} z={0.25} s={0.75} label="Ingest worker" active={isActive('worker')} dim={isDim('worker')} />
          <IsoDocs x={5} y={6.3} z={0.25} count={2} label="Golden set" sublabel="Q → expected chunks" active={isActive('golden')} dim={isDim('golden')} />
          <IsoConnector from={[1.4, 3.3, 0.7]} to={[4, 3.4, 0.5]} color="violet" active={isActive('app')} dim={!isActive('app')} />
          <IsoConnector from={[5.1, 3.2, 0.5]} to={[8.4, 1.0, 0.5]} color="blue" packets={2} active={isActive('q-blue')} dim={!isActive('q-blue')} />
          <IsoConnector from={[5.1, 3.7, 0.5]} to={[9.8, 5.5, 0.5]} color="green" packets={2} active={isActive('q-green')} dim={!isActive('q-green')} />
          <IsoConnector from={[12.7, 2.5, 0.6]} to={[9.3, 1.0, 0.6]} color="slate" active={isActive('w-blue')} dim={!isActive('w-blue')} />
          <IsoConnector from={[12.7, 3.1, 0.6]} to={[10.6, 5.3, 0.6]} color="slate" active={isActive('w-green')} dim={!isActive('w-green')} />
          <IsoConnector from={[5.8, 6.4, 0.5]} to={[8.5, 1.3, 0.6]} color="orange" dashed active={isActive('e-blue')} dim={!isActive('e-blue')} arrow={false} />
          <IsoConnector from={[5.9, 6.6, 0.5]} to={[9.7, 5.8, 0.5]} color="orange" dashed active={isActive('e-green')} dim={!isActive('e-green')} arrow={false} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Chunking playground (HTML, not iso)                                    */
/* -------------------------------------------------------------------------- */
type Piece = { text: string; prefix?: string; tag?: string; faded?: string; overlap?: string }
type Strategy = { key: string; label: string; note: string; pieces: Piece[] }

const STRATEGIES: Strategy[] = [
  {
    key: 'fixed',
    label: 'Fixed-size',
    note: 'Cut every N tokens, no matter what. Fast and predictable — and happily slices sentences (and tables) in half.',
    pieces: [
      { text: '# Travel Policy 2026 ## 1. Booking Book all flights through Navan at least 14 days ahead. Economy cl' },
      { text: 'ass is required for flights under 6 hours. Business class is allowed for longer flights with VP appr' },
      { text: 'oval. ## 2. Per-diems The international per-diem is $95/day. It covers meals and local transp' },
      { text: 'ort. Alcohol is not reimbursable. ## 3. Expenses Submit receipts within 30 days.' },
    ],
  },
  {
    key: 'recursive',
    label: 'Recursive + overlap',
    note: 'Split on the biggest natural boundary that fits (paragraph → line → sentence → word). Overlap repeats the tail of the previous chunk so no fact sits on a seam.',
    pieces: [
      { text: 'Book all flights through Navan at least 14 days ahead. Economy class is required for flights under 6 hours.' },
      { overlap: 'Economy class is required for flights under 6 hours. ', text: 'Business class is allowed for longer flights with VP approval.' },
      { overlap: 'Business class is allowed for longer flights with VP approval. ', text: 'The international per-diem is $95/day. It covers meals and local transport.' },
      { overlap: 'It covers meals and local transport. ', text: 'Alcohol is not reimbursable. Submit receipts within 30 days.' },
    ],
  },
  {
    key: 'structure',
    label: 'Structure-aware',
    note: 'Split on the document’s own headings first; every chunk carries its heading path. The best default for docs with real structure (Markdown, HTML, parsed PDFs).',
    pieces: [
      { tag: 'Travel Policy 2026 › 1. Booking', text: 'Book all flights through Navan at least 14 days ahead. Economy class is required for flights under 6 hours. Business class is allowed for longer flights with VP approval.' },
      { tag: 'Travel Policy 2026 › 2. Per-diems', text: 'The international per-diem is $95/day. It covers meals and local transport. Alcohol is not reimbursable.' },
      { tag: 'Travel Policy 2026 › 3. Expenses', text: 'Submit receipts within 30 days. Late claims need a manager’s sign-off.' },
    ],
  },
  {
    key: 'semantic',
    label: 'Semantic',
    note: 'Embed each sentence; start a new chunk where neighbouring sentences stop being similar (a topic shift). Helps for unstructured prose like transcripts; costs an embedding pass.',
    pieces: [
      { tag: 'topic: flights', text: 'Book all flights through Navan at least 14 days ahead. Economy class is required for flights under 6 hours. Business class is allowed for longer flights with VP approval.' },
      { tag: 'topic: money', text: 'The international per-diem is $95/day. It covers meals and local transport. Alcohol is not reimbursable. Submit receipts within 30 days. Late claims need a manager’s sign-off.' },
    ],
  },
  {
    key: 'window',
    label: 'Sentence-window',
    note: 'Embed single sentences for sharp matching, but store ±1–2 neighbours; at query time the matched sentence is expanded to its window before going to the LLM.',
    pieces: [
      { faded: '…14 days ahead. ', text: 'Economy class is required for flights under 6 hours.', tag: 'embedded: 1 sentence · returned: window' },
      { faded: '…local transport. ', text: 'Alcohol is not reimbursable.', tag: 'embedded: 1 sentence · returned: window' },
    ],
  },
  {
    key: 'parent',
    label: 'Parent–child',
    note: 'Index small “child” chunks (precise vectors), but return the bigger “parent” section they belong to (enough context to answer). Also called small-to-big.',
    pieces: [
      { tag: 'child → parent #2 (Per-diems section)', text: 'The international per-diem is $95/day.' },
      { tag: 'child → parent #2 (Per-diems section)', text: 'Alcohol is not reimbursable.' },
      { tag: 'child → parent #1 (Booking section)', text: 'Business class is allowed for longer flights with VP approval.' },
    ],
  },
  {
    key: 'prop',
    label: 'Propositional',
    note: 'An LLM rewrites the text into atomic, self-contained facts (“propositions”), resolving pronouns. Very precise retrieval; an LLM call per passage and you index paraphrases, not the original wording.',
    pieces: [
      { text: 'ACME’s 2026 travel policy sets the international per-diem at $95 per day.' },
      { text: 'ACME’s international per-diem covers meals and local transport.' },
      { text: 'Under ACME’s 2026 travel policy, alcohol is not reimbursable.' },
    ],
  },
  {
    key: 'contextual',
    label: 'Contextual header',
    note: 'Keep your chunks, but prepend an LLM-written sentence that situates the chunk in its document before embedding (Anthropic’s Contextual Retrieval). “It” stops being ambiguous.',
    pieces: [
      { prefix: 'From ACME’s 2026 Travel Policy, section 2 (per-diems for international trips).', text: 'It covers meals and local transport. Alcohol is not reimbursable.' },
    ],
  },
  {
    key: 'late',
    label: 'Late chunking',
    note: 'Run the WHOLE document through a long-context embedding model first, then average the token vectors inside each chunk’s span. Each chunk vector “saw” the rest of the doc — no LLM calls needed.',
    pieces: [
      { tag: 'pooled from tokens 41–63 of a full-doc pass', text: 'It covers meals and local transport.' },
      { tag: 'pooled from tokens 64–70 of a full-doc pass', text: 'Alcohol is not reimbursable.' },
    ],
  },
]

const TINTS = ['bg-blue-soft border-blue/40', 'bg-orange-soft border-orange/40', 'bg-aqua-soft border-aqua/40', 'bg-yellow-soft border-yellow/50', 'bg-pink-soft border-pink/50']

export function ChunkPlayground() {
  const [k, setK] = useState('structure')
  const s = STRATEGIES.find((x) => x.key === k) ?? STRATEGIES[0]
  return (
    <figure className="not-prose my-10">
      <div className="rounded-3xl border border-line bg-card p-5 shadow-soft sm:p-6">
        <div className="mb-1 font-display text-lg font-semibold text-ink">✂️ Chunking playground</div>
        <div className="mb-4 text-sm text-muted">Same three-section travel policy, nine ways to cut it. Each coloured card = one thing that gets embedded.</div>
        <div className="mb-4 flex flex-wrap gap-2">
          {STRATEGIES.map((x) => (
            <button
              key={x.key}
              onClick={() => setK(x.key)}
              className={`rounded-full border px-3 py-1 text-[13px] font-medium transition ${x.key === k ? 'border-accent bg-accent text-on-solid' : 'border-line bg-paper text-ink-soft hover:border-accent/50'}`}
            >
              {x.label}
            </button>
          ))}
        </div>
        <p className="mb-4 rounded-xl bg-paper px-4 py-3 text-[15px] leading-relaxed text-ink-soft">{s.note}</p>
        <div className="space-y-2.5">
          {s.pieces.map((p, i) => (
            <div key={`${k}-${i}`} className={`rounded-xl border px-4 py-2.5 font-mono text-[13px] leading-relaxed text-ink ${TINTS[i % TINTS.length]}`}>
              <div className="mb-1 flex items-center gap-2 font-sans text-[11px] font-bold uppercase tracking-wide text-muted">
                chunk {i + 1}
                {p.tag && <span className="rounded-full bg-card px-2 py-0.5 normal-case tracking-normal text-ink-soft">{p.tag}</span>}
              </div>
              {p.prefix && <span className="italic text-green">{p.prefix} </span>}
              {p.faded && <span className="text-muted/70">{p.faded}</span>}
              {p.overlap && <span className="rounded bg-ink/10 px-0.5 text-muted" title="overlap repeated from previous chunk">{p.overlap}</span>}
              <span>{p.text}</span>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-3 px-2 text-center text-sm text-muted">
        Grey = overlap repeated from the previous chunk · green italic = generated context header · faded = neighbour sentences stored for the window.
      </figcaption>
    </figure>
  )
}
