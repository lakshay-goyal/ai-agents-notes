import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge,
  BestPractices,
  Callout,
  CardGrid,
  ChartCard,
  CodeBlock,
  CodeTabs,
  CompareTable,
  Figure,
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
  Tabs,
  Term,
  axisProps,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'
import * as C from './code'
import { AclScene, BlueGreenFlow, ChunkPlayground, IngestionFlow, SyncModesScene } from './scenes'

/* Illustrative trade-off curve — shape follows published studies (Chroma 2024, NVIDIA 2025), numbers are not measured. */
const chunkSizeData = [
  { size: '64', precision: 88, completeness: 31 },
  { size: '128', precision: 85, completeness: 48 },
  { size: '256', precision: 80, completeness: 66 },
  { size: '512', precision: 72, completeness: 79 },
  { size: '1024', precision: 60, completeness: 86 },
  { size: '2048', precision: 45, completeness: 89 },
]

/* Cost of ingesting 100k docs ≈ 1M pages ≈ 500M tokens. See assumptions in the text. */
const costData = [
  { stage: 'OCR (20% scanned)', usd: 400 },
  { stage: 'Context headers', usd: 510 },
  { stage: 'Embed (voyage-4)', usd: 30 },
  { stage: 'Embed (3-small, batch)', usd: 5 },
]

export default function Post() {
  return (
    <>
      <Lead>
        Everyone obsesses over the retrieval half of RAG. But the answer your agent gives can only be as good as what made it into the index — and
        getting it there is a real data pipeline with connectors, parsers, OCR, deduplication, chunking, metadata, embeddings, deletes and re-indexes.
        This chapter walks one document all the way from a messy PDF in someone’s Google Drive to a vector your agent can find, and shows how to keep
        millions of them <em>correct and fresh</em> in production.
      </Lead>
      <p>
        If you haven’t yet, read <PostLink to="rag-fundamentals" /> first for the big picture. Here we zoom into the <strong>offline half</strong>:
        the ingestion pipeline. The index structures themselves are in <PostLink to="vector-search" />, and how queries use them is in{' '}
        <PostLink to="retrieval-and-reranking" />.
      </p>

      <Section id="why-ingestion" emoji="🗑️">
        Garbage in, confident garbage out
      </Section>
      <p>
        When a RAG system gives a wrong answer, teams usually blame the model or the vector database. In practice, a big share of failures trace back
        to ingestion: a table that was parsed as word soup, a scanned contract with no text layer (so it’s invisible), a policy that was updated in
        Confluence but never re-indexed, or a chunk that says “it is capped at $95” without saying <em>what</em> “it” is.
      </p>
      <StatRow
        stats={[
          { value: '~0', label: 'text in a scanned PDF', hint: 'without OCR it’s simply not searchable' },
          { value: '5–30%', label: 'near-duplicate docs', hint: 'typical in wikis & drives (copies, versions)' },
          { value: '1', label: 'stale chunk', hint: 'is enough for a confidently wrong answer' },
          { value: '100%', label: 'of chunks need ACLs', hint: 'or you leak data across users' },
        ]}
      />
      <Callout type="analogy">
        Think of ingestion as a library’s back office. Before a book reaches the shelf someone has to receive it, check it isn’t a duplicate, repair torn
        pages, catalogue it (title, author, subject, who may borrow it), and put it in exactly the right place. Nobody visits the back office — but if it
        does sloppy work, the best librarian in the world can’t find you the book.
      </Callout>

      <Section id="pipeline" emoji="🏭">
        The pipeline, end to end
      </Section>
      <p>
        Every production ingestion system — whether it’s 200 lines of Python, a Dagster job, or a managed service like Bedrock Knowledge Bases — has the
        same nine stages. Click a stage for a one-line summary, then step through the animated version below.
      </p>
      <Pipeline
        stages={[
          { icon: '🔌', title: 'Connect', desc: 'sources', color: 'violet', detail: 'Connectors list documents and emit change events (create/update/delete) with permissions.' },
          { icon: '📥', title: 'Load', desc: 'bytes + hash', color: 'blue', detail: 'Fetch raw bytes, record URI, modified time and a content hash so unchanged docs are skipped.' },
          { icon: '🔍', title: 'Parse', desc: 'layout, OCR', color: 'blue', detail: 'Turn PDFs, slides, HTML into structured text: headings, tables, reading order, page numbers.' },
          { icon: '🧹', title: 'Clean', desc: 'dedupe, PII', color: 'aqua', detail: 'Strip boilerplate, normalize unicode, drop duplicates, detect language, redact sensitive data.' },
        ]}
        caption="Half 1 — raw bytes → clean, structured text."
      />
      <Pipeline
        stages={[
          { icon: '✂️', title: 'Chunk', desc: 'by structure', color: 'yellow', detail: 'Split into self-contained passages, usually along headings, with section paths.' },
          { icon: '🏷️', title: 'Enrich', desc: 'metadata', color: 'orange', detail: 'ids, ACLs, tenant, dates, versions; optional context headers, summaries, questions.' },
          { icon: '🧮', title: 'Embed', desc: 'batched', color: 'pink', detail: 'Only new/changed chunks; batch, retry with backoff, record model + dimension.' },
          { icon: '🗄️', title: 'Index', desc: 'upsert', color: 'green', detail: 'Idempotent upserts by deterministic id; delete stale chunks; update the ledger.' },
          { icon: '✅', title: 'Verify', desc: 'checks', color: 'green', detail: 'Stage counts, failures to a dead-letter queue, golden-set recall after big changes.' },
        ]}
        caption="Half 2 — clean text → findable, permission-aware vectors."
      />
      <IngestionFlow />
      <p>
        Notice the <strong>ledger</strong> in the corner. It’s a boring table — one row per source document with its content hash, status and which
        pipeline version indexed it — and it’s the secret to everything incremental: skipping unchanged docs, deleting removed ones, retrying failures and
        knowing what to re-index when you change something.
      </p>

      <Section id="connectors" emoji="🔌">
        Connectors &amp; loading
      </Section>
      <p>
        A <Term tip="A component that knows how to talk to one data source (Google Drive, S3, Confluence…): list documents, fetch their content and permissions, and report what changed.">connector</Term>{' '}
        has three jobs: <strong>list</strong> what exists, <strong>fetch</strong> content + metadata + permissions, and <strong>report changes</strong>{' '}
        since last time. Listing and fetching are easy; change detection is where connectors differ.
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🪣" title="Files & S3 / GCS" color="blue">
          List by prefix; the object <code>ETag</code> is a free content hash. Push changes with S3 Event Notifications → SQS/EventBridge.
        </InfoCard>
        <InfoCard icon="📁" title="Google Drive" color="yellow">
          <a href="https://developers.google.com/workspace/drive/api/guides/manage-changes">Changes API</a> with a page token as cursor; export Google
          Docs to .docx/.md; read <code>permissions</code> for ACLs.
        </InfoCard>
        <InfoCard icon="🏢" title="SharePoint / OneDrive" color="aqua">
          Microsoft Graph <a href="https://learn.microsoft.com/en-us/graph/delta-query-overview">delta queries</a> return only what changed since your
          delta token.
        </InfoCard>
        <InfoCard icon="📝" title="Confluence & Notion" color="accent">
          Webhooks for edits plus a periodic sweep (by <code>lastModified</code> / <code>last_edited_time</code>) to catch missed events. Respect API
          rate limits.
        </InfoCard>
        <InfoCard icon="🌐" title="Websites" color="orange">
          Seed from <code>sitemap.xml</code> (<code>lastmod</code>), honour <code>robots.txt</code>, use <code>ETag</code>/<code>If-Modified-Since</code>
          . Crawlers like <a href="https://github.com/firecrawl/firecrawl">Firecrawl</a> or Crawl4AI render JS and return Markdown.
        </InfoCard>
        <InfoCard icon="🐘" title="Databases" color="green">
          Either poll an <code>updated_at</code> cursor, or stream row changes with CDC. Render each row/entity as a small text “document”.
        </InfoCard>
      </CardGrid>

      <h3>Push, pull, or CDC?</h3>
      <p>
        There are three ways to learn that something changed. Most real systems combine them: events for freshness, a scheduled sweep as a safety net.
      </p>
      <Figure caption="Webhooks push events to you; polling asks “what changed since my cursor?”; CDC tails the database’s own change log." wide>
        <SyncModesScene />
      </Figure>
      <CompareTable
        columns={['', 'Push (webhooks)', 'Pull (polling / delta APIs)', 'CDC (change data capture)']}
        rows={[
          ['How', 'Source calls your endpoint on each change', 'You ask “changes since cursor X?” on a schedule', 'Tail the DB write-ahead log (e.g. Debezium → Kafka)'],
          ['Freshness', 'Seconds', 'Minutes (your schedule)', 'Seconds'],
          ['Misses events?', <><Badge color="red">yes</Badge> if your endpoint was down</>, <Badge color="green">no — cursor resumes</Badge>, <Badge color="green">no — log offsets</Badge>],
          ['Deletes', 'Usually sent', 'Only if the API reports them (Drive: removed=true); else diff the full listing', 'Yes, as delete events'],
          ['Effort', 'Public endpoint, signature checks, queue', 'Lowest — a cron job', 'Highest — infra to run'],
          ['Use for', 'SaaS tools with good webhooks', 'Default for most SaaS & files', 'Your own operational databases'],
        ]}
        highlightCol={2}
      />
      <Callout type="pro" title="Webhooks are hints, not truth">
        Treat a webhook as “something about doc X changed — go look”. Put it on a queue, then <em>re-fetch the current state</em> from the API. Events
        arrive late, duplicated and out of order; re-fetching makes your handler idempotent. And always keep a nightly reconciliation sweep that diffs the
        full listing against your ledger — it catches every missed webhook and every delete you never heard about.
      </Callout>
      <p>
        Here is a real pull connector for Google Drive. The important pattern is the <Term tip="A bookmark that a source API gives you (page token, delta link, timestamp, log offset) meaning “you’ve seen everything up to here”. Store it after processing so the next run resumes from it.">cursor</Term>:
        save it only after a page of changes has been fully processed, so a crash replays at most one page.
      </p>
      <CodeBlock lang="python" title="connectors.py — Google Drive changes feed" code={C.CONNECTOR_PY} />

      <Section id="parsing" emoji="🔍">
        Parsing the hard stuff
      </Section>
      <p>
        Parsing is where most ingestion quality is won or lost. HTML and Markdown are easy. <strong>PDFs are not</strong>: a PDF is a set of drawing
        instructions (“put glyph ‘T’ at x=72, y=540”), not a document with paragraphs and tables. Two-column layouts, headers and footers, tables
        drawn with lines, and scanned pages with <em>no text at all</em> all need different handling.
      </p>
      <Tabs
        tabs={[
          {
            label: '📄 Digital PDF',
            content: (
              <>
                <p>
                  Has a text layer. A plain extractor (pypdf, PyMuPDF) gets the words but often in the wrong <strong>reading order</strong>, with
                  headers/footers mixed in and tables flattened. <Term tip="Detecting the regions on a page — titles, paragraphs, tables, figures, headers, footers — and their reading order, usually with a vision model trained on documents.">Layout analysis</Term>{' '}
                  (Docling, Unstructured hi_res, Marker) fixes order and gives you headings.
                </p>
              </>
            ),
          },
          {
            label: '🖨️ Scanned',
            content: (
              <>
                <p>
                  Just images of pages. You need <Term tip="Optical Character Recognition: turning pictures of text into actual characters. Modern OCR is done by neural models and can also recover layout.">OCR</Term>.
                  Detect it cheaply: if a page yields almost no extractable characters, route it to OCR. Cloud OCR (Textract, Azure Document
                  Intelligence, Mistral OCR) is accurate on messy scans; Docling and Marker bundle open-source OCR engines.
                </p>
              </>
            ),
          },
          {
            label: '📊 Tables',
            content: (
              <>
                <p>
                  The #1 source of silent errors. Flattened tables lose which number belongs to which row and column. Use a parser with table-structure
                  recognition and emit tables as Markdown or HTML. Big tables: chunk by row groups and <strong>repeat the header row</strong> in every
                  chunk.
                </p>
              </>
            ),
          },
          {
            label: '🖼️ Charts & slides',
            content: (
              <>
                <p>
                  Charts, diagrams and slide decks carry meaning in pictures. Options: have a vision LLM write a description with the key numbers
                  (“[Figure: Q3 revenue by region] EMEA $4.1M…”), keep speaker notes from slides, or skip text entirely and embed the page image
                  (ColPali-style, below).
                </p>
              </>
            ),
          },
          {
            label: '🌐 HTML',
            content: (
              <>
                <p>
                  Easy to read, full of <Term tip="Repeated page furniture that isn’t content: navigation menus, footers, cookie banners, “related articles”, share buttons.">boilerplate</Term>.
                  Use a main-content extractor (trafilatura, Readability) and convert to Markdown so headings survive. Without this, every chunk from
                  your docs site contains the same nav menu — and they all look alike to the embedding model.
                </p>
              </>
            ),
          },
        ]}
      />

      <h3>The parser landscape (late 2026)</h3>
      <CompareTable
        columns={['Tool', 'Kind', 'Great at', 'Watch out for']}
        rows={[
          [<strong>pypdf / PyMuPDF</strong>, 'OSS library', 'Fast text-layer extraction, page images', 'No OCR, no layout model, tables flattened'],
          [<a href="https://github.com/docling-project/docling"><strong>Docling</strong></a>, 'OSS (IBM → LF AI)', 'Layout + table structure, OCR, PDF/DOCX/PPTX/HTML → Markdown/JSON; built-in HybridChunker; runs air-gapped', 'Slower on CPU; tune OCR engine per language'],
          [<a href="https://github.com/Unstructured-IO/unstructured"><strong>Unstructured</strong></a>, 'OSS + hosted platform', 'Widest format coverage (~25+ types) and many source connectors; typed elements (Title, Table…)', 'OSS hi_res mode is heavy; hard tables weaker than specialists'],
          [<a href="https://github.com/datalab-to/marker"><strong>Marker</strong></a>, 'OSS (Datalab)', 'High-quality PDF → Markdown incl. equations; optional LLM boost', 'Wants a GPU for speed; check licence for commercial use'],
          [<a href="https://www.llamaindex.ai/llamaparse"><strong>LlamaParse</strong></a>, 'Managed API', 'Hard documents, tables, charts; agentic/vision modes', 'Docs leave your network; premium modes cost more per page'],
          [<><strong>Azure Doc Intelligence</strong> / <strong>AWS Textract</strong></>, 'Cloud OCR + layout', 'Scans, forms, key-value pairs, tables; enterprise compliance', 'Per-page pricing; output needs converting to Markdown'],
          [<a href="https://mistral.ai/news/mistral-ocr-3"><strong>Mistral OCR</strong></a>, 'Cloud OCR model', 'Strong OCR + layout to Markdown at a low per-page price (batch discount)', 'Cloud only unless self-hosted deal'],
          [<><strong>Vision LLM</strong> (Claude, Gemini, GPT)</>, 'General model', 'Anything a human can read: charts, handwriting, weird layouts', 'Slowest and priciest per page; can hallucinate — use as a fallback'],
          [<a href="https://arxiv.org/abs/2407.01449"><strong>ColPali-style</strong></a>, 'Skip parsing', 'Embed the page image directly; visually rich docs', 'Multi-vector index (more storage); you still need text for citations/BM25'],
        ]}
        caption="Vendor benchmarks disagree. Pick two candidates and test them on your 20 ugliest documents — that’s the only benchmark that matters."
      />
      <CodeTabs
        tabs={[
          { label: 'Docling (local)', lang: 'python', title: 'parsing.py', code: C.PARSE_DOCLING },
          { label: 'Vision-LLM fallback', lang: 'python', title: 'vlm_parse.py', code: C.PARSE_VLM },
        ]}
      />
      <Callout type="research" title="ColPali: what if we don’t parse at all?">
        <p>
          <a href="https://arxiv.org/abs/2407.01449">ColPali</a> (2024) and its successors (ColQwen and friends) feed a <strong>picture of each page</strong>{' '}
          into a vision-language model and store one vector per image patch — a{' '}
          <Term tip="Instead of one vector per chunk, store many (one per token or image patch). At query time each query token finds its best-matching patch and the scores are summed (“late interaction”, as in ColBERT).">multi-vector</Term>{' '}
          representation. Queries match against those patches, so charts, layouts and tables are “understood” without any OCR or table parser. It shines on
          slide decks, brochures and scientific papers. The costs: 100s of vectors per page, a specialised index (Vespa, Qdrant multivector, etc.), and you
          still want extracted text to quote and cite. A common 2026 pattern is <em>hybrid</em>: text chunks for most docs, page-image embeddings for the
          visual ones.
        </p>
      </Callout>
      <Callout type="pro" title="Route by page, not by file">
        Don’t send a 300-page PDF to the expensive parser because page 212 has a chart. Score each page (text chars, image area, table lines detected)
        and route: text-layer → fast path, scanned → OCR, figure-heavy → vision model. Cache parsed output keyed by file hash + parser version so you
        never pay to parse the same bytes twice.
      </Callout>

      <Section id="cleaning" emoji="🧹">
        Cleaning &amp; normalising
      </Section>
      <p>
        Clean text makes better embeddings and fewer duplicate search results. Five steps, in this order:
      </p>
      <Steps>
        <Step title="Normalize">Unicode NFKC (turns ligatures like “ﬁ” into “fi”), re-join hyphenated line breaks, collapse whitespace, remove repeated page headers/footers.</Step>
        <Step title="Remove boilerplate">Main-content extraction for HTML; drop nav menus, legal footers, “Was this page helpful?” widgets.</Step>
        <Step title="Deduplicate">
          <strong>Exact</strong>: SHA-256 of the normalized text. <strong>Near</strong>:{' '}
          <Term tip="A trick to estimate how similar two sets are (Jaccard similarity) using a small fixed-size signature. Combined with Locality-Sensitive Hashing (LSH), it finds near-duplicate documents among millions without comparing every pair.">MinHash + LSH</Term>{' '}
          on word shingles flags “v3-final.docx” vs “v3-final (1).docx”. Keep one canonical copy, record the others as aliases (and union their ACLs).
        </Step>
        <Step title="Detect language">Route to a multilingual embedding model or a per-language analyzer for keyword search; tag <code>lang</code> in metadata.</Step>
        <Step title="Redact PII (if policy says so)">Detect emails, phone numbers, card numbers, national IDs and mask them <em>before</em> text leaves your network or enters the index.</Step>
      </Steps>
      <CodeBlock lang="python" title="clean.py" code={C.CLEAN_PY} />
      <Callout type="warn" title="Dedupe carefully">
        Near-duplicates are not always junk. Two contracts that differ in one clause, or this year’s and last year’s policy, look 95% identical. Dedupe
        within a <em>version family</em> (same title/path), keep the latest, and use metadata (<code>doc_version</code>, <code>effective_date</code>) so
        retrieval can prefer current documents instead of deleting history you might be asked about.
      </Callout>

      <Section id="chunking" emoji="✂️">
        Chunking, in depth
      </Section>
      <p>
        A <Term tip="One passage of a document that is embedded and retrieved as a unit. It should make sense on its own.">chunk</Term> is the unit your
        retriever can find. Too big, and its vector is a blurry average of several topics (and you waste context). Too small, and it loses the context
        needed to be understood or to answer. <PostLink to="memory-and-rag" /> introduced the idea; here are all the main strategies side by side. Click
        through them:
      </p>
      <ChunkPlayground />
      <CompareTable
        columns={['Strategy', 'How', 'Best for', 'Cost']}
        rows={[
          ['Fixed-size', 'Every N tokens, optional overlap', 'Quick baselines, uniform text', 'Free'],
          ['Recursive', 'Paragraph → line → sentence → word, under a size cap', 'The safe default for prose', 'Free'],
          [<strong>Structure-aware</strong>, 'Split on headings / sections / slides, then recursive inside', 'Docs with real structure (most business docs)', 'Free (needs a good parser)'],
          ['Code-aware (AST)', 'Split at function/class boundaries using the syntax tree', 'Source code, notebooks, configs', 'Free'],
          ['Semantic', 'New chunk where sentence-embedding similarity drops', 'Unstructured prose, transcripts', 'An embedding pass'],
          ['Sentence-window', 'Embed sentences; return ±k neighbours', 'FAQ-like precise facts', 'More vectors'],
          ['Parent–child', 'Embed small children; return the parent section', 'When answers need surrounding context', 'Extra storage'],
          [<Term tip="Embedding the whole document with a long-context model first and then pooling token vectors per chunk, so each chunk vector carries document-wide context. From Jina AI (2024).">Late chunking</Term>, 'Embed the whole doc, pool token vectors per chunk span', 'Pronoun-heavy docs, no LLM budget', 'Long-context embedder'],
          [<Term tip="Using an LLM to rewrite text into atomic, self-contained factual statements, each retrieved separately (from the “Dense X Retrieval” paper).">Propositional</Term>, 'LLM rewrites into atomic facts', 'Fact lookup over dense text', 'LLM call per passage'],
          ['Page-level', 'One chunk per page', 'Paginated reports, decks', 'Free'],
        ]}
        highlightCol={0}
      />
      <CodeTabs
        tabs={[
          { label: 'Recursive / headings / code / parent-child', lang: 'python', title: 'chunking.py', code: C.CHUNKERS_PY },
          { label: 'Semantic (Chonkie)', lang: 'python', title: 'semantic_chunk.py', code: C.SEMANTIC_PY },
        ]}
      />

      <h3>How big? It depends on your questions</h3>
      <p>
        Chunk size is a trade-off between <strong>precision</strong> (the vector matches one specific idea) and <strong>completeness</strong> (the chunk
        contains everything needed to answer). Studies agree on the shape, not on a magic number: Chroma found a well-tuned recursive splitter around
        200–400 tokens does well; NVIDIA found factoid questions prefer 256–512-token chunks while analytical ones prefer ~1,024 tokens or whole pages.
      </p>
      <ChartCard title="Chunk size: precision vs completeness" subtitle="Illustrative shape only — not measured. Tokens per chunk on the x-axis.">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chunkSizeData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="size" {...axisProps} />
            <YAxis {...axisProps} domain={[0, 100]} unit="%" />
            <Tooltip {...tooltipProps} />
            <Legend {...legendProps} />
            <Line type="monotone" dataKey="precision" name="Match precision" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="completeness" name="Answer completeness" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
      <CardGrid cols={3}>
        <InfoCard icon="🎯" title="Start: 300–500 tokens" color="blue">
          Structure-aware + recursive, ~10–15% overlap. Never exceed your embedding model’s input limit (check it — some truncate silently).
        </InfoCard>
        <InfoCard icon="🔁" title="Overlap: small" color="orange">
          50–100 tokens stops facts falling on a seam. Large overlaps bloat the index and return near-duplicate results. With heading-aware splits you
          often need none.
        </InfoCard>
        <InfoCard icon="🧪" title="Decide with evals" color="green">
          Build 50–200 real questions with the chunks that answer them. Try 2–3 configs, compare recall@k and answer quality. Keep the winner.
        </InfoCard>
      </CardGrid>
      <Callout type="tip" title="Chunks for code are different">
        For source code, split at function and class boundaries (AST-aware splitters, tree-sitter based tools), keep the file path and class name as
        the “section path”, and include imports or the class signature in each chunk’s header. A function cut in half is useless to a coding agent.
      </Callout>
      <Quiz
        question="Your support bot answers “It is capped at $95/day” questions badly: the retrieved chunk says “It covers meals… capped at $95” but nothing about per-diems. Cheapest effective fix?"
        options={[
          { text: 'Switch to a bigger embedding model', why: 'The information isn’t in the chunk at all — a better model can’t embed what isn’t there.' },
          { text: 'Double the chunk size everywhere', why: 'Might help this case, but blurs every other chunk and wastes context. Try targeted context first.' },
          { text: 'Prefix each chunk with its heading path (and optionally an LLM-written context line)', correct: true, why: 'Yes — “Travel Policy › Per-diems” makes the chunk self-contained for both embeddings and BM25. Heading paths are free; contextual headers cost one cached LLM call per chunk.' },
          { text: 'Add more overlap', why: 'Overlap copies neighbouring sentences, but the heading may be far above — still missing.' },
        ]}
      />

      <Section id="enrichment" emoji="🏷️">
        Enrichment &amp; metadata
      </Section>
      <p>
        Metadata is what turns “a pile of vectors” into a system you can filter, secure, debug, update and delete from. Store it on <em>every</em>{' '}
        chunk — vector databases filter on chunk payloads, not on documents.
      </p>
      <Figure title="One chunk, fully dressed" caption="Every field has a job: filtering (tenant_id, acl, lang, doc_type, dates), citing (uri, page, section_path), syncing (doc_id, content_hash, doc_version) and re-indexing (parser, chunker, embed_model, embed_dim).">
        <CodeBlock lang="json" title="chunk payload" code={C.METADATA_JSON} />
      </Figure>
      <CardGrid cols={2}>
        <InfoCard icon="🆔" title="Identity & lineage" color="accent">
          <code>doc_id</code> (stable, from the source), <code>chunk_id</code> (deterministic), <code>ord</code>, <code>content_hash</code>,{' '}
          <code>doc_version</code> — so you can update, dedupe and delete precisely.
        </InfoCard>
        <InfoCard icon="🔐" title="Access" color="red">
          <code>tenant_id</code> and <code>acl</code> (users/groups allowed). Copied onto every chunk and enforced as a filter at query time.
        </InfoCard>
        <InfoCard icon="📍" title="Citation" color="blue">
          <code>uri</code>, <code>title</code>, <code>section_path</code>, <code>page</code> (+ bounding box if you want highlight-in-PDF).
        </InfoCard>
        <InfoCard icon="🕰️" title="Time & recipe" color="yellow">
          <code>source_modified_at</code>, <code>ingested_at</code>, and the <em>recipe</em>: parser, chunker, embedding model + dimension.
        </InfoCard>
      </CardGrid>

      <h3>LLM-generated enrichment</h3>
      <p>
        Beyond plain metadata, you can spend LLM calls at ingestion time to make chunks easier to find later. Ingestion runs once per change; queries
        run constantly — so it’s often the cheapest place to spend intelligence.
      </p>
      <CompareTable
        columns={['Enrichment', 'What gets added', 'Helps when']}
        rows={[
          [<strong>Contextual header</strong>, '1–2 sentences situating the chunk in its doc (Anthropic’s Contextual Retrieval), prepended before embedding + BM25', 'Chunks use pronouns, abbreviations or assume the title'],
          ['Hypothetical questions', '3–5 questions this chunk answers; embedded as extra vectors pointing to the chunk', 'Users ask questions but docs are written as statements'],
          ['Summaries', 'A section- or doc-level summary indexed as its own “chunk”', 'Broad questions (“what does this contract cover?”)'],
          ['Entities & tags', 'Products, customers, dates, doc type extracted as filterable fields', 'Filters (“only 2026 contracts with ACME”), GraphRAG'],
        ]}
      />
      <p>
        <a href="https://www.anthropic.com/news/contextual-retrieval">Anthropic reported</a> that contextual embeddings plus contextual BM25 cut
        top-20 retrieval failures by 49% (and 67% with reranking) — the chart is in <PostLink to="memory-and-rag" />. The trick that makes it affordable
        is <strong>prompt caching</strong>: the full document is the same prefix for every chunk of that document, so you pay full price for it roughly
        once and cheap cache reads after. Add the Message Batches API (50% off) because ingestion doesn’t need real-time answers:
      </p>
      <CodeBlock lang="python" title="contextualize.py — batches + caching" code={C.CONTEXT_BATCH_PY} />
      <Callout type="note" title="Alternatives without an LLM call per chunk">
        <a href="https://arxiv.org/abs/2409.04701">Late chunking</a> and “contextualized chunk embedding” models (e.g. Voyage’s{' '}
        <code>voyage-context-*</code> series) get a similar effect inside the embedding model: each chunk’s vector is computed while the model sees the
        surrounding document. No generated text, so nothing extra to show in citations or feed to BM25 — but much cheaper at scale.
      </Callout>

      <Section id="embedding" emoji="🧮">
        Embedding at scale
      </Section>
      <p>
        Embedding a few thousand chunks is one API call in a loop. Embedding 50 million, every week, with deletes and retries, is engineering. The rules:
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="📦" title="Batch" color="blue">
          Send many texts per request (providers cap items <em>and</em> total tokens per request — e.g. Voyage allows up to 1,000 texts). Fewer requests =
          fewer rate-limit hits and higher throughput.
        </InfoCard>
        <InfoCard icon="⏳" title="Back off" color="orange">
          On <code>429</code>/<code>5xx</code>/timeouts: exponential backoff with jitter (1s, 2s, 4s… ± random), capped. Respect{' '}
          <code>Retry-After</code>. Bound concurrency with a semaphore sized to your tokens-per-minute quota.
        </InfoCard>
        <InfoCard icon="💸" title="Use Batch APIs for backfills" color="green">
          OpenAI’s Batch API and similar offline endpoints are ~50% cheaper with 24-hour turnaround — perfect for the initial load and re-indexes.
        </InfoCard>
        <InfoCard icon="♻️" title="Embed only what changed" color="accent">
          Content-addressed chunk ids let you reuse vectors for unchanged chunks. A one-line typo fix should re-embed one chunk, not the whole doc.
        </InfoCard>
      </CardGrid>

      <h3>Cost math (do it before you start)</h3>
      <p>
        Cost = tokens × price per token. Suppose 100,000 documents × 10 pages × ~500 tokens/page = <strong>500M tokens</strong>, chunked at ~400 tokens
        ≈ 1.25M chunks:
      </p>
      <StatRow
        stats={[
          { value: '$10', label: 'text-embedding-3-small', hint: '$0.02 / 1M tokens · ~$5 via Batch' },
          { value: '$65', label: 'text-embedding-3-large', hint: '$0.13 / 1M tokens' },
          { value: '~$30', label: 'voyage-4', hint: '~$0.06 / 1M tokens (list price, check)' },
          { value: '~5 GB', label: 'raw vectors', hint: '1.25M × 1024 dims × 4 bytes, before index overhead' },
        ]}
      />
      <ChartCard title="Where the ingestion money actually goes" subtitle="One-time cost for ~1M pages / 500M tokens. Rough estimates from public list prices; your mix will differ.">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={costData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="stage" {...axisProps} />
            <YAxis {...axisProps} unit="$" />
            <Tooltip {...tooltipProps} />
            <Bar dataKey="usd" name="USD" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>
        Assumptions: 20% of pages are scans sent to cloud OCR at ~$2 per 1,000 pages (Mistral OCR 3’s launch price); contextual headers at Anthropic’s
        published estimate of ~$1.02 per million document tokens with caching (2024 Haiku pricing — newer models differ). The lesson:{' '}
        <strong>embedding is usually the cheap part</strong>. Parsing, OCR and LLM enrichment dominate — which is why you cache their outputs by
        content hash and never redo them for unchanged documents.
      </p>
      <Callout type="danger" title="Never mix embedding models in one index">
        Vectors from different models (or different versions or dimensions of the same model) live in different “spaces” — their distances are
        meaningless to each other. Store <code>embed_model</code> and <code>embed_dim</code> on every vector, and use the same model (with the right{' '}
        <code>input_type</code>: “document” at ingestion, “query” at search) on both sides. Changing models = a full re-index into a new index (see
        blue/green below).
      </Callout>

      <Section id="indexing-sync" emoji="🔄">
        Indexing, sync &amp; deletes
      </Section>
      <p>
        The index must always equal “the current version of every document the source still has, chunked with the current recipe”. Three ideas get you
        there.
      </p>
      <h3>1. Deterministic ids → idempotent upserts</h3>
      <p>
        If the chunk id is derived from its content (e.g. <code>doc_id + "#" + sha256(chunk_text)[:16]</code>), then processing the same document twice
        produces the same ids, and an <Term tip="An insert-or-update: if a row with this id exists, update it; otherwise insert it.">upsert</Term>{' '}
        simply overwrites. That makes the whole pipeline{' '}
        <Term tip="An operation is idempotent if doing it twice has the same effect as doing it once. Idempotent pipelines can be retried safely after crashes.">idempotent</Term>
        : crashes, retries and duplicate events are harmless. Random UUIDs make every retry create duplicates.
      </p>
      <h3>2. Hash-based change detection</h3>
      <Steps>
        <Step title="Cheap check first">Compare the source’s own version signal (ETag, md5Checksum, modifiedTime) with the ledger. Same? Skip without downloading.</Step>
        <Step title="Content hash">Download, hash the bytes. Same hash and same pipeline version? Skip parsing — but still sync permissions, which change independently.</Step>
        <Step title="Chunk diff">Re-chunk. Chunks whose ids already exist keep their vectors; only new ids get embedded; ids that vanished get deleted.</Step>
        <Step title="Commit atomically">Upsert new chunks, delete stale ones and update the ledger in one transaction, so searchers never see half a document.</Step>
      </Steps>
      <h3>3. Deletes and tombstones</h3>
      <p>
        Deletes are the most-forgotten path in RAG. When a file is removed, trashed, moved out of the synced folder, or its permissions revoked, its chunks
        must go. Keep a <Term tip="A marker row saying “this document was deleted at time T”. It stops a late or replayed event from re-creating the document, and lets you prove the deletion happened.">tombstone</Term>{' '}
        in the ledger rather than forgetting the doc existed — otherwise an out-of-order “updated” event can resurrect it. And because many sources don’t
        report deletes reliably, the nightly reconciliation (list everything, diff against the ledger) is mandatory.
      </p>

      <Section id="worker" emoji="💻">
        A resumable, incremental worker
      </Section>
      <p>
        Here’s everything above in one runnable worker on Postgres + <a href="https://github.com/pgvector/pgvector">pgvector</a>. First, the schema —
        note the separate <code>documents</code> ledger and <code>sync_state</code> cursor table:
      </p>
      <CodeBlock lang="sql" title="schema.sql" code={C.SCHEMA_SQL} />
      <p>
        And the worker. Read the numbered comments: skip unchanged → parse → chunk → reuse existing vectors → embed the rest with backoff → upsert + delete
        stale in one transaction → checkpoint the cursor.
      </p>
      <CodeBlock lang="python" title="ingest_worker.py" code={C.WORKER_PY} highlight={[43, 75, 76, 77, 78, 79, 94, 95, 109, 118, 119, 159]} />
      <Reveal title="Same logic on Qdrant (deterministic UUIDs + delete-by-filter)">
        <CodeBlock lang="python" title="qdrant_index.py" code={C.QDRANT_PY} />
      </Reveal>
      <Callout type="pro" title="What makes it production-grade">
        <ul>
          <li>
            <strong>Resumable</strong>: the cursor is saved after each page; anything replayed is idempotent.
          </li>
          <li>
            <strong>Incremental</strong>: unchanged docs are skipped; unchanged chunks reuse their vectors.
          </li>
          <li>
            <strong>Isolated failures</strong>: one corrupt PDF is recorded with its error and retried later; it never blocks the run.
          </li>
          <li>
            <strong>Recipe-aware</strong>: bumping <code>PIPELINE_VER</code> (new parser, chunker or model) makes every doc eligible for re-processing.
          </li>
        </ul>
      </Callout>

      <Section id="reindex" emoji="🔀">
        Re-indexing without downtime
      </Section>
      <p>
        Sooner or later you’ll change the embedding model, the chunk size or the parser. Each of those changes <em>every</em> vector, so you can’t
        update in place — users would be searching a half-old, half-new index with mixed vector spaces. The answer is a{' '}
        <Term tip="Run two full copies side by side — blue (current) and green (new). Build and test green while blue serves traffic, then switch traffic atomically. Rollback = switch back.">blue/green</Term>{' '}
        re-index behind an alias.
      </p>
      <BlueGreenFlow />
      <CodeTabs
        tabs={[
          { label: 'Qdrant aliases', lang: 'python', title: 'swap.py', code: C.BLUEGREEN_PY },
          { label: 'pgvector view', lang: 'sql', title: 'swap.sql', code: C.BLUEGREEN_SQL },
        ]}
      />
      <CompareTable
        columns={['You changed…', 'Re-parse?', 'Re-chunk?', 'Re-embed?', 'New index?']}
        rows={[
          ['Permissions / metadata only', '—', '—', '—', 'No — update payloads in place'],
          ['One document’s content', 'That doc', 'That doc', 'Changed chunks', 'No'],
          ['Chunk size / strategy', '— (cache)', 'All', 'All', <Badge color="orange">Yes, blue/green</Badge>],
          ['Parser / OCR engine', 'All', 'All', 'Most', <Badge color="orange">Yes, blue/green</Badge>],
          ['Embedding model or dimension', '— (cache)', '—', 'All', <Badge color="red">Yes, always</Badge>],
          ['Added a metadata field', '—', '—', '—', 'No — backfill payloads'],
        ]}
        caption="Cache parsed Markdown and chunks by content hash + recipe version, so a model swap only pays for embeddings."
      />
      <Callout type="tip" title="Backfills are just big, slow syncs">
        A <Term tip="Processing historical data in bulk — the initial load of a new source, or re-processing everything after a recipe change.">backfill</Term>{' '}
        should run through the same code path as incremental sync, at lower priority, with rate limits, so it can’t starve fresh updates. Track progress
        in the ledger (“42% of docs have <code>pipeline_ver = v3</code>”) instead of in a log file.
      </Callout>

      <Section id="orchestration" emoji="🎛️">
        Orchestration &amp; observability
      </Section>
      <p>
        You need something to run the stages, retry failures and show you what happened. Choose the lightest tool that handles your volume:
      </p>
      <CompareTable
        columns={['Option', 'Good for', 'Notes']}
        rows={[
          ['Cron + one script', 'One source, < ~100k docs', 'Totally fine to start. The ledger + cursor give you resumability.'],
          ['Queue + workers (SQS, Redis/RQ, Celery, Postgres SKIP LOCKED)', 'Many sources, bursts of webhooks, parallelism', 'One job per document; scale workers horizontally; built-in retry + dead-letter.'],
          [<a href="https://dagster.io">Dagster</a>, 'Data teams; lineage & backfills', 'Asset-based: “the index is an asset derived from these sources”. Great backfill UI.'],
          [<><a href="https://airflow.apache.org">Airflow</a> / <a href="https://www.prefect.io">Prefect</a></>, 'Scheduled batch DAGs', 'Mature schedulers; Prefect is more Pythonic.'],
          [<a href="https://temporal.io">Temporal</a>, 'Long, failure-prone, per-doc workflows', 'Durable execution: each doc is a workflow that survives crashes and retries per step.'],
          ['Managed (Bedrock KB, Vertex AI RAG Engine, Azure AI Search indexers, LlamaCloud, Unstructured Platform)', 'Fastest path to “it works”', 'Less control over parsing/chunking/IDs; check deletes, ACL sync and re-index story.'],
        ]}
      />
      <p>
        If you already run Postgres, the simplest durable queue is a table and <code>FOR UPDATE SKIP LOCKED</code> (more patterns in{' '}
        <PostLink to="production-architecture" />):
      </p>
      <CodeBlock lang="sql" title="claim the next job" code={C.JOBS_SQL} />
      <h3>What to measure</h3>
      <CardGrid cols={3}>
        <InfoCard icon="📊" title="Counts per stage" color="blue">
          docs seen → fetched → parsed → chunks → embedded → upserted → deleted. A sudden drop between two stages is your bug.
        </InfoCard>
        <InfoCard icon="☠️" title="Dead-letter queue" color="red">
          Docs that failed N times, with the error and stage. Alert when it grows; review weekly — it’s usually one parser bug.
        </InfoCard>
        <InfoCard icon="⏱️" title="Freshness lag" color="orange">
          now − source_modified_at for the latest indexed change. The SLO users feel: “edits show up within 15 min”.
        </InfoCard>
        <InfoCard icon="🧾" title="Quality checks" color="aqua">
          Empty/garbled text ratio, chunks per doc, avg tokens per chunk, % non-ASCII junk, duplicate-chunk rate, docs with no ACL (must be 0).
        </InfoCard>
        <InfoCard icon="🧪" title="Retrieval canaries" color="green">
          A handful of known questions run after every sync; the golden set (recall@k) after every recipe change. See <PostLink to="evaluation" />.
        </InfoCard>
        <InfoCard icon="💰" title="Spend" color="yellow">
          Tokens embedded, pages OCR’d, LLM enrichment calls per day. A loop that re-ingests everything shows up here first.
        </InfoCard>
      </CardGrid>
      <Callout type="info">
        Trace ingestion like you trace agents: one trace per document with a span per stage, tagged with <code>doc_id</code> and{' '}
        <code>pipeline_ver</code>. When a user reports a bad answer, you can jump from the cited chunk to exactly how it was produced. See{' '}
        <PostLink to="observability" />.
      </Callout>

      <Section id="permissions" emoji="🔐">
        Permissions, tenants &amp; the right to be forgotten
      </Section>
      <p>
        RAG’s nastiest failure isn’t a wrong answer — it’s a <strong>right answer the user wasn’t allowed to see</strong>. The model will happily quote
        the CEO’s salary review if that chunk is retrieved. Permissions must flow through ingestion so they can be enforced at query time.
      </p>
      <Figure caption="The ACL is read at the source, stamped on every chunk, and used as a filter inside the vector query — so Sam’s search never even sees the finance chunks.">
        <AclScene />
      </Figure>
      <Steps>
        <Step title="Capture ACLs at the source">
          Read sharing info with the content (Drive permissions, SharePoint/Confluence space restrictions). Resolve groups to stable group ids, not
          display names.
        </Step>
        <Step title="Stamp every chunk">
          <code>tenant_id</code> + <code>acl</code> on every chunk. Index those fields; filter with them in the same query as the vector search (pre-filter),
          not after.
        </Step>
        <Step title="Sync ACL changes separately">
          Sharing changes without content changing. Your “unchanged, skip” path must still update ACLs — and revocations should be fast (minutes, not the
          nightly run).
        </Step>
        <Step title="Isolate tenants">
          Per-tenant filter with a tenant-aware index (e.g. Qdrant <code>is_tenant</code>, Pinecone namespaces), or separate collections/schemas for
          strict isolation. Never trust a tenant id that comes from the LLM.
        </Step>
      </Steps>
      <Callout type="danger" title="Embeddings are personal data too">
        Text can be partially reconstructed from embeddings, so under GDPR and similar laws vectors derived from personal data are personal data. A
        right-to-erasure request must delete the raw file, parsed cache, chunks, vectors, contextual headers, any summaries that mention the person, the
        shadow index of an in-flight re-index, and (per policy) backups — and log that it happened.
      </Callout>
      <CodeBlock lang="sql" title="erase.sql — propagate a deletion everywhere" code={C.ERASURE_SQL} />
      <p>
        More on query-time enforcement, prompt injection hidden inside ingested documents, and data-exfiltration risks in{' '}
        <PostLink to="security-and-guardrails" />.
      </p>
      <Quiz
        question="Priya loses access to a Drive folder. The file inside didn’t change. With a naive “skip if content hash unchanged” worker, what happens?"
        options={[
          { text: 'Nothing bad — the content is the same', why: 'Content is the same, but who may see it changed. The old ACL still includes Priya.' },
          { text: 'Her agent can still retrieve chunks from that file until the doc changes or you re-index', correct: true, why: 'Exactly — ACLs drift independently of content. Sync permissions on every change event (even when the hash matches) and run a fast permission reconciliation.' },
          { text: 'The vector DB automatically removes her access', why: 'Vector DBs know nothing about Drive sharing; they only filter on the ACL you stored.' },
        ]}
      />

      <Section id="production-checklist" emoji="✅">
        Production checklist
      </Section>
      <BestPractices
        groups={[
          {
            label: 'Connectors & loading',
            icon: '🔌',
            items: [
              { level: 'must', title: 'Use stable source ids and persisted cursors', detail: <>Derive <code>doc_id</code> from the source’s id (not file name or path, which change). Save the cursor only after a page is fully processed.</> },
              { level: 'do', title: 'Combine events with a nightly reconciliation', detail: 'Webhooks/CDC for freshness, a full listing diff against the ledger to catch missed events and deletes.' },
              { level: 'avoid', title: 'Trusting webhook payloads as the current state', detail: 'Treat them as “go re-fetch doc X”; events arrive late, twice and out of order.' },
            ],
          },
          {
            label: 'Parsing & cleaning',
            icon: '🔍',
            items: [
              { level: 'must', title: 'Detect pages with no text layer and OCR them', detail: 'Otherwise scanned docs are silently invisible. Alert on docs that produce zero chunks.' },
              { level: 'do', title: 'Route per page and cache parser output', detail: 'Fast path for text PDFs, OCR for scans, vision LLM only for figure-heavy pages. Cache by file hash + parser version.' },
              { level: 'do', title: 'Keep tables as Markdown/HTML and repeat header rows', detail: 'Flattened tables are the #1 cause of wrong numbers in answers.' },
              { level: 'do', title: 'Dedupe exact + near duplicates within version families', detail: 'SHA-256 of normalized text, MinHash/LSH at ~0.85 Jaccard; keep the latest, union ACLs.' },
            ],
          },
          {
            label: 'Chunking & enrichment',
            icon: '✂️',
            items: [
              { level: 'do', title: 'Start structure-aware at ~300–500 tokens, then tune with evals', detail: 'Heading-aware + recursive inside sections; 10–15% overlap; measure recall@k on a golden set before changing.' },
              { level: 'must', title: 'Put the heading path (or a context header) in each chunk’s embedded text', detail: 'Makes chunks self-contained for both vectors and BM25. Use prompt caching + batch APIs for LLM-written headers.' },
              { level: 'avoid', title: 'Chunks larger than the embedding model’s limit', detail: 'Many APIs truncate silently — the end of your chunk simply isn’t embedded.' },
            ],
          },
          {
            label: 'Embedding',
            icon: '🧮',
            items: [
              { level: 'must', title: 'Store embed_model + dimension with every vector; never mix models', detail: 'Different models = incompatible spaces. A model change is a new index.' },
              { level: 'do', title: 'Batch, bound concurrency, back off with jitter', detail: <>Respect <code>Retry-After</code>; use offline Batch APIs (~50% cheaper) for backfills.</> },
              { level: 'do', title: 'Re-embed only new chunk ids', detail: 'Content-addressed ids let unchanged chunks keep their vectors across edits.' },
            ],
          },
          {
            label: 'Indexing & sync',
            icon: '🔄',
            items: [
              { level: 'must', title: 'Deterministic chunk ids + idempotent upserts', detail: 'Retries and replays must never create duplicates. Random UUIDs per run are a bug.' },
              { level: 'must', title: 'Delete stale chunks and keep tombstones', detail: 'Remove chunks that vanished from a doc’s new version in the same transaction; tombstone deleted docs so late events can’t resurrect them.' },
              { level: 'do', title: 'Blue/green re-index behind an alias, gated by evals', detail: 'Build new index, dual-write, compare golden-set recall, flip alias, keep old for rollback.' },
            ],
          },
          {
            label: 'Ops',
            icon: '🎛️',
            items: [
              { level: 'do', title: 'Measure counts per stage, freshness lag and DLQ size', detail: 'Alert on stage drop-offs, lag over SLO and a growing dead-letter queue.' },
              { level: 'do', title: 'Record the pipeline recipe version on every doc', detail: <>Lets you answer “which docs still use the old chunker?” and drive backfills from the ledger.</> },
              { level: 'avoid', title: 'One bad document failing the whole run', detail: 'Catch per doc, record the error and attempt count, move on.' },
            ],
          },
          {
            label: 'Security & privacy',
            icon: '🔐',
            items: [
              { level: 'must', title: 'Carry tenant_id + ACL onto every chunk and pre-filter at query time', detail: 'And sync ACL changes even when content is unchanged. Zero chunks without an ACL.' },
              { level: 'must', title: 'Propagate deletions to every copy', detail: 'Raw blobs, parsed caches, chunks, vectors, LLM enrichments, shadow indexes and backups — and log it.' },
              { level: 'do', title: 'Redact PII before third-party APIs when policy requires', detail: 'Presidio-style detection before parsing/embedding services that leave your network; prefer providers with zero-retention terms.' },
              { level: 'avoid', title: 'Treating ingested text as trusted', detail: <>Documents can contain prompt-injection instructions. Tag source trust in metadata — see <PostLink to="security-and-guardrails" />.</> },
            ],
          },
        ]}
      />
      <Quiz
        question="You switch from embedding model A (1024-d) to model B (1536-d). What’s the safe rollout?"
        options={[
          { text: 'Re-embed docs gradually in place as they change', why: 'Then the index mixes two vector spaces (and dimensions) for weeks; similarity scores become meaningless.' },
          { text: 'Embed queries with B and keep documents on A', why: 'Queries and documents must use the same model — B’s query vectors can’t be compared to A’s document vectors.' },
          { text: 'Build a new index with B (backfill + dual-write), compare on a golden set, then flip an alias', correct: true, why: 'Blue/green: users stay on A until B is complete and proven at least as good; rollback is flipping the alias back.' },
        ]}
      />

      <KeyTakeaways
        items={[
          'Ingestion is a data pipeline: connect → load → parse → clean → chunk → enrich → embed → index → verify. Most RAG quality is won or lost before the first query.',
          'Parsing is the hardest stage: detect scans and OCR them, keep tables structured, route per page, and test parsers on your ugliest documents.',
          'Chunk along the document’s structure (~300–500 tokens to start), put the heading path or a context header in every chunk, and tune with evals — not vibes.',
          'Metadata on every chunk (ids, tenant, ACL, source, dates, recipe) is what makes filtering, citing, syncing and deleting possible.',
          'Deterministic, content-addressed chunk ids + a ledger of content hashes = idempotent, resumable, incremental sync that only re-embeds what changed.',
          'Deletes, ACL changes and model swaps are the forgotten paths: tombstones, permission sync, and blue/green re-indexes behind an alias.',
          'Embedding is usually the cheap part; OCR and LLM enrichment cost more — cache by content hash and use batch APIs.',
        ]}
      />

      <Section id="further-reading" emoji="📚">
        Further reading
      </Section>
      <ul>
        <li>
          <a href="https://www.anthropic.com/news/contextual-retrieval">Anthropic — Introducing Contextual Retrieval</a> (contextual headers, BM25, cost with caching)
        </li>
        <li>
          <a href="https://docs.claude.com/en/docs/build-with-claude/prompt-caching">Claude docs — Prompt caching</a> and{' '}
          <a href="https://docs.claude.com/en/docs/build-with-claude/batch-processing">Message Batches</a>
        </li>
        <li>
          <a href="https://docling-project.github.io/docling/">Docling docs</a> (incl. the HybridChunker examples),{' '}
          <a href="https://github.com/Unstructured-IO/unstructured">Unstructured</a>, <a href="https://github.com/datalab-to/marker">Marker</a>,{' '}
          <a href="https://www.llamaindex.ai/llamaparse">LlamaParse</a>, <a href="https://mistral.ai/news/mistral-ocr-3">Mistral OCR 3</a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2407.01449">ColPali: Efficient Document Retrieval with Vision Language Models</a> (Faysse et al., 2024)
        </li>
        <li>
          <a href="https://research.trychroma.com/evaluating-chunking">Chroma — Evaluating Chunking Strategies for Retrieval</a> and{' '}
          <a href="https://developer.nvidia.com/blog/finding-the-best-chunking-strategy-for-accurate-ai-responses/">NVIDIA — Finding the Best Chunking Strategy</a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2410.13070">Is Semantic Chunking Worth the Computational Cost?</a> (2024) — spoiler: often not
        </li>
        <li>
          <a href="https://arxiv.org/abs/2409.04701">Late Chunking</a> (Jina AI, 2024) and <a href="https://arxiv.org/abs/2312.06648">Dense X Retrieval: propositions as retrieval units</a> (2023)
        </li>
        <li>
          <a href="https://github.com/ekzhu/datasketch">datasketch</a> (MinHash/LSH), <a href="https://github.com/adbar/trafilatura">trafilatura</a>,{' '}
          <a href="https://github.com/microsoft/presidio">Microsoft Presidio</a>, <a href="https://github.com/chonkie-inc/chonkie">Chonkie</a>
        </li>
        <li>
          <a href="https://github.com/pgvector/pgvector-python">pgvector-python</a>,{' '}
          <a href="https://qdrant.tech/documentation/concepts/collections/#collection-aliases">Qdrant collection aliases</a>,{' '}
          <a href="https://qdrant.tech/documentation/guides/multiple-partitions/">Qdrant multitenancy</a>
        </li>
        <li>
          <a href="https://docs.voyageai.com/docs/embeddings">Voyage AI embeddings docs</a>,{' '}
          <a href="https://platform.openai.com/docs/guides/batch">OpenAI Batch API</a>
        </li>
        <li>
          <a href="https://developers.google.com/workspace/drive/api/guides/manage-changes">Google Drive — Retrieve changes</a>,{' '}
          <a href="https://learn.microsoft.com/en-us/graph/delta-query-overview">Microsoft Graph delta query</a>, <a href="https://debezium.io/">Debezium</a>
        </li>
      </ul>

      <p>
        Next up: <PostLink to="vector-search" /> — what actually happens inside the index you just filled.
      </p>
    </>
  )
}
