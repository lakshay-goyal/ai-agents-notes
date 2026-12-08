import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  BestPractices,
  Callout,
  CardGrid,
  ChartCard,
  ChatTrace,
  CodeBlock,
  CodeTabs,
  CompareTable,
  Figure,
  InfoCard,
  KeyTakeaways,
  Lead,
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
import { EvolutionStairs, FailurePointsFlow, OpenBookScene, SecurityScene, TwoPipelinesFlow } from './scenes'

/* Approximate shape redrawn from Liu et al. 2023, Fig. 5 (GPT-3.5-Turbo, 20 retrieved documents). */
const lostInMiddle = [
  { pos: '1st', acc: 76 },
  { pos: '5th', acc: 63 },
  { pos: '10th', acc: 54 },
  { pos: '15th', acc: 57 },
  { pos: '20th', acc: 64 },
]

/* Illustrative: Sonnet-class pricing ($2/M input, ~$0.10/M cache reads, $10/M output), 500 output tokens,
   RAG = ~4K prompt tokens + retrieval. Cents per question. */
const costByCorpus = [
  { corpus: '10K', full: 2.5, cached: 0.6, rag: 1.4 },
  { corpus: '50K', full: 10.5, cached: 1.0, rag: 1.4 },
  { corpus: '200K', full: 40.5, cached: 2.5, rag: 1.4 },
  { corpus: '500K', full: 100.5, cached: 5.5, rag: 1.4 },
  { corpus: '1M', full: 200.5, cached: 10.5, rag: 1.4 },
]

/* Illustrative latency budget of one RAG request (ms). */
const latency = [
  { stage: 'Query rewrite (small LLM, optional)', ms: 300 },
  { stage: 'Embed query', ms: 40 },
  { stage: 'Hybrid search (vector + BM25)', ms: 35 },
  { stage: 'Rerank 50 → 8', ms: 120 },
  { stage: 'LLM time-to-first-token', ms: 700 },
  { stage: 'Stream ~300-token answer', ms: 2200 },
]

export default function Post() {
  return (
    <>
      <Lead>
        Retrieval-augmented generation is the single most deployed pattern in applied AI: “find the right pages, show them to the model, make it
        answer from them.” It sounds trivial. Doing it well — fresh, permission-aware, cited, measurable, cheap — is a real engineering discipline.
        This chapter builds RAG up from zero: why it exists, when <em>not</em> to use it, the two pipelines inside every RAG system, how the pattern
        evolved, a complete working implementation, and how it fails, gets attacked and gets measured in production.
      </Lead>
      <p>
        You met RAG briefly in <PostLink to="memory-and-rag" />. This part of the notes slows down and goes deep: this chapter is the map, and the
        next three zoom into its regions — <PostLink to="ingestion-pipelines" />, <PostLink to="vector-search" /> and{' '}
        <PostLink to="retrieval-and-reranking" />.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="why-rag" emoji="🤔">
        Why RAG exists
      </Section>
      <p>
        An LLM knows what it read during training, compressed into its weights. Researchers call that{' '}
        <Term tip="Knowledge stored implicitly in a model's weights during training. Vast and fluent, but frozen at the training cutoff, fuzzy on details, and impossible to cite or update cheaply.">parametric memory</Term>.
        It’s astonishingly broad, but it has six problems that matter the moment you put a model in front of real users:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🧊" title="Knowledge cutoff" color="blue">
          Training data stops at a date. Anything after — new products, today’s prices, this morning’s incident — is invisible.
        </InfoCard>
        <InfoCard icon="🔒" title="Private data" color="accent">
          Your wiki, contracts, tickets and codebase were never in the training set (and you wouldn’t want them to be).
        </InfoCard>
        <InfoCard icon="🎭" title="Hallucination" color="red">
          Asked about something it half-knows, a model produces a fluent, confident guess. Evidence in the prompt sharply reduces that.
        </InfoCard>
        <InfoCard icon="🔄" title="Freshness" color="aqua">
          Policies change weekly. Re-training to update a fact is absurdly expensive; re-indexing one document takes seconds.
        </InfoCard>
        <InfoCard icon="🔗" title="Citations" color="green">
          Users (and auditors) need to check <em>where</em> an answer came from. Weights can’t point to a source; retrieved passages can.
        </InfoCard>
        <InfoCard icon="🛂" title="Access control" color="orange">
          Different people may see different documents. You can filter what you retrieve per user; you can’t filter what a model memorised.
        </InfoCard>
      </CardGrid>
      <p>
        RAG fixes all six with one move: keep knowledge <em>outside</em> the model, in a searchable store you control —{' '}
        <Term tip="Knowledge kept outside the model in an external store (documents, a vector index, a database) and fetched at query time. Easy to update, filter, and cite.">non-parametric memory</Term>{' '}
        — and fetch the relevant pieces into the prompt at question time.
      </p>
      <Figure caption="Closed book vs open book. Same model; the difference is whether you hand it the right pages before it answers." wide>
        <OpenBookScene />
      </Figure>
      <Callout type="analogy" title="The open-book exam">
        A closed-book exam tests what you memorised. An open-book exam lets you bring the textbook — but you still need to <em>find</em> the right
        page fast and <em>read</em> it correctly. RAG turns every question into an open-book exam. The model is the student; your retrieval system is
        the index at the back of the book. A brilliant student with a bad index still fails.
      </Callout>
      <Callout type="eli5">
        Your friend is very smart but has been asleep for a year and has never seen your company’s files. Before asking them a question, you run to
        the filing cabinet, grab the three most useful pages, and hand them over with: “Answer using these pages — and tell me which page you used.”
        That’s RAG.
      </Callout>

      <Section id="origins" emoji="📜">
        Where it came from: Lewis et al., 2020
      </Section>
      <p>
        The name comes from a 2020 paper by Patrick Lewis and colleagues at Facebook AI Research,{' '}
        <a href="https://arxiv.org/abs/2005.11401" target="_blank" rel="noreferrer">
          “Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks”
        </a>{' '}
        (NeurIPS 2020). They combined a <strong>retriever</strong> (DPR, a neural search model over ~21 million Wikipedia passages) with a{' '}
        <strong>generator</strong> (BART, a seq2seq model) and trained them together. The generator conditioned its output on retrieved passages, and
        the system set new state-of-the-art results on open-domain question answering — while producing more specific and factual text than the
        generator alone.
      </p>
      <Callout type="research" title="What the original paper got right — and what changed">
        <ul>
          <li>
            <strong>Kept from 2020:</strong> knowledge is swappable — replace the index and the model “knows” new facts with no retraining. Retrieval
            provides provenance. Parametric + non-parametric memory beat either alone.
          </li>
          <li>
            <strong>Changed since:</strong> nobody trains the retriever and generator jointly any more. Modern RAG glues a <em>frozen</em>,
            general-purpose LLM behind an API to an off-the-shelf embedding model and vector store, and does all the “combining” in the prompt. Much
            less elegant, much more practical.
          </li>
        </ul>
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="decision-guide" emoji="🧭">
        RAG vs long context vs fine-tuning vs tools
      </Section>
      <p>
        RAG is one of four ways to get knowledge into a model’s answer. Picking the wrong one is the most expensive mistake in this whole area, so
        let’s compare honestly.
      </p>
      <CompareTable
        columns={['', '📚 RAG', '📜 Long context', '🎓 Fine-tuning', '🔌 Tool / live API']}
        highlightCol={1}
        rows={[
          ['What it is', 'Search a store, paste top passages into the prompt', 'Paste the whole corpus into a 1M-token window', 'Train the weights on your data', 'Model calls an API/DB at answer time'],
          ['Best for', 'Large, changing, permissioned text corpora', 'Small corpora (< ~100–200K tokens), whole-doc reasoning', 'Style, format, tone, domain vocabulary, narrow skills', 'Live, structured facts: order status, prices, inventory'],
          ['Freshness', 'Minutes (re-index a doc)', 'Instant (it’s just the prompt)', 'Weeks (re-train)', 'Real-time'],
          ['Cost per question', 'Low, flat (~4–10K prompt tokens)', 'Grows with corpus; caching cuts it ~10–20×', 'Cheap to serve, expensive to train & redo', 'Low; one API call'],
          ['Latency', '+100–500 ms retrieval', 'High prefill for big contexts', 'None added', '+ API round-trip'],
          ['Citations', 'Natural (chunk ids)', 'Possible (document blocks)', 'None — facts dissolve into weights', 'Natural (the record)'],
          ['Access control', 'Filter per user at query time', 'Separate context per permission set', 'Impossible to un-learn per user', 'The API enforces it'],
          ['Main risk', 'Retrieval misses the right passage', '“Lost in the middle”, context rot, cost', 'Hallucinates confidently; stale', 'Tool misuse, injection via results'],
        ]}
        caption="Most production systems combine them: fine-tune (or prompt) for behaviour, RAG for documents, tools for live data, long context for the one document the user is looking at."
      />
      <h3>“Just use a million-token context” — and lost in the middle</h3>
      <p>
        With 1M-token context windows common in late 2026, it’s tempting to skip retrieval. Two things stop you. First, models don’t use long
        contexts evenly: Liu et al.’s{' '}
        <a href="https://arxiv.org/abs/2307.03172" target="_blank" rel="noreferrer">
          “Lost in the Middle”
        </a>{' '}
        showed accuracy is highest when the relevant passage is at the very start or end of the context and sags in the middle — a U-shaped curve.
        Newer models are much better, but Chroma’s 2025{' '}
        <a href="https://research.trychroma.com/context-rot" target="_blank" rel="noreferrer">
          “Context Rot”
        </a>{' '}
        study found performance still degrades as input length grows, even on simple tasks.
      </p>
      <ChartCard title="Accuracy vs position of the answer-bearing document" subtitle="Approximate shape redrawn from Liu et al. 2023 (GPT-3.5-Turbo, 20 documents). Older model — modern ones are flatter, but the lesson holds.">
        <ResponsiveContainer width="100%" height={230}>
          <LineChart data={lostInMiddle} margin={{ left: 0, right: 16, top: 8 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="pos" {...axisProps} />
            <YAxis {...axisProps} domain={[40, 80]} unit="%" />
            <Tooltip {...tooltipProps} />
            <ReferenceLine y={56} stroke={SERIES[1]} strokeDasharray="4 4" label={{ value: 'closed-book (no docs) ≈ 56%', fill: '#666', fontSize: 11, position: 'insideBottomLeft' }} />
            <Line type="monotone" dataKey="acc" name="accuracy" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>
        Second, <strong>cost</strong> — and here{' '}
        <Term tip="Storing the processed prefix of a prompt so repeat requests that start with the same tokens are much cheaper (cache reads cost a small fraction of normal input price) and faster.">prompt caching</Term>{' '}
        changes the maths. If the same big corpus prefixes every request, cache reads cost only a few percent of the normal input price. That makes
        “stuff everything in” genuinely competitive for small corpora:
      </p>
      <ChartCard
        title="Cost per question vs corpus size (log scale)"
        subtitle="Illustrative: Sonnet-class pricing ($2/M input, ~$0.10/M cached input, $10/M output), 500-token answers, RAG prompt ≈ 4K tokens. Ignores cache-write cost and TTL expiry."
      >
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={costByCorpus} margin={{ left: 0, right: 16, top: 8 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="corpus" {...axisProps} />
            <YAxis {...axisProps} scale="log" domain={[0.4, 300]} ticks={[0.5, 1, 5, 10, 50, 100, 200]} unit="¢" allowDataOverflow />
            <Tooltip {...tooltipProps} formatter={(v) => `${v}¢`} />
            <Legend {...legendProps} />
            <Line type="monotone" dataKey="full" name="Long context, uncached" stroke={SERIES[0]} strokeWidth={2} isAnimationActive={false} />
            <Line type="monotone" dataKey="cached" name="Long context, cached" stroke={SERIES[1]} strokeWidth={2} isAnimationActive={false} />
            <Line type="monotone" dataKey="rag" name="RAG" stroke={SERIES[2]} strokeWidth={2} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>
        The crossover sits around ~100K tokens: below it, cached long context is as cheap as RAG and simpler to build — which is why Anthropic’s own
        guidance is that knowledge bases under ~200K tokens (about 500 pages) can often just go in the prompt. Above it, RAG’s flat cost wins by
        10–100×, and it also wins on latency (no giant prefill), permissions and citations. Caches also expire (5 minutes or 1 hour), so sparse traffic
        pays the full write price often.
      </p>
      <Callout type="research" title="What about fine-tuning for knowledge?">
        Ovadia et al. (
        <a href="https://arxiv.org/abs/2312.05934" target="_blank" rel="noreferrer">
          “Fine-Tuning or Retrieval?”
        </a>
        , 2023) compared the two for injecting new facts and found RAG consistently beat unsupervised fine-tuning — models struggle to learn new
        facts from a few examples. Fine-tune for <em>behaviour</em> (see <PostLink to="fine-tuning-and-rl" />); retrieve for <em>knowledge</em>.
      </Callout>
      <h3>A 30-second decision guide</h3>
      <Steps>
        <Step title="Is the information live or structured (an order, a balance, a stock level)?">
          Call a <strong>tool / API</strong>. Don’t embed rows of a database that already has a query language.
        </Step>
        <Step title="Is the whole corpus small (≲ 100–200K tokens) and shared by everyone?">
          Put it in the prompt with <strong>prompt caching</strong>. Revisit when it grows or needs permissions.
        </Step>
        <Step title="Is it a large, changing or permissioned body of text?">
          <strong>RAG.</strong> This is the default for docs, wikis, tickets, contracts, research and code search.
        </Step>
        <Step title="Is the problem how the model talks or behaves, not what it knows?">
          Prompting first, <strong>fine-tuning</strong> if prompting plateaus.
        </Step>
      </Steps>

      {/* ------------------------------------------------------------------ */}
      <Section id="two-pipelines" emoji="🏭">
        The two pipelines inside every RAG system
      </Section>
      <p>
        Every RAG system, from a weekend demo to an enterprise search product, is two separate pipelines that meet at a shared store. The{' '}
        <strong>offline</strong> (indexing) pipeline prepares knowledge ahead of time. The <strong>online</strong> (query) pipeline uses it while a
        user waits. Step through both:
      </p>
      <TwoPipelinesFlow />
      <CompareTable
        columns={['', 'Offline: indexing', 'Online: query']}
        rows={[
          ['Triggered by', 'New/changed documents, schedules, webhooks', 'A user question (or an agent’s tool call)'],
          ['Latency budget', 'Minutes to hours — throughput matters', '~1–3 s end to end — every millisecond matters'],
          ['Cost profile', 'One-off per document (parse, embed, maybe LLM enrichment)', 'Per question (embed query, search, rerank, LLM)'],
          ['A bug here means…', 'Silently bad data for every future query', 'One bad answer (that you can see in logs)'],
          ['Deep dive', <PostLink to="ingestion-pipelines" />, <><PostLink to="vector-search" /> + <PostLink to="retrieval-and-reranking" /></>],
        ]}
      />
      <Callout type="pro" title="The two pipelines must agree">
        Same embedding model (and version) on both sides, same text normalisation, same chunk-title prefixing. Change the embedding model and you
        must re-embed <em>everything</em> — vectors from different models live in different spaces and can’t be compared. Store the model name next
        to every vector so you can tell.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="evolution" emoji="🧬">
        Naive → advanced → modular → agentic → graph
      </Section>
      <p>
        The research community describes RAG’s evolution in stages (Gao et al.’s{' '}
        <a href="https://arxiv.org/abs/2312.10997" target="_blank" rel="noreferrer">
          survey
        </a>{' '}
        named the first three). Each stage adds machinery to fix a failure of the previous one — and adds cost.
      </p>
      <Figure caption="Each step up solves real problems — and costs more latency, money and moving parts. Climb only as high as your failures require." wide>
        <EvolutionStairs />
      </Figure>
      <Tabs
        tabs={[
          {
            label: '📄 Naive',
            content: (
              <>
                <p>
                  <strong>Retrieve → stuff → generate.</strong> Embed the raw question, take the top-k chunks by cosine similarity, paste them in,
                  generate. It’s what most tutorials build, and it works surprisingly well on clean, FAQ-like content.
                </p>
                <p>
                  <strong>Breaks on:</strong> vague or multi-part questions, exact identifiers (error codes, SKUs), near-duplicate chunks crowding out
                  the right one, and noisy chunks that confuse the generator.
                </p>
              </>
            ),
          },
          {
            label: '🔧 Advanced',
            content: (
              <>
                <p>Adds optimisations <em>before</em> and <em>after</em> retrieval while keeping the same linear pipeline:</p>
                <ul>
                  <li>
                    <strong>Pre-retrieval:</strong> query rewriting, multi-query expansion,{' '}
                    <Term tip="Hypothetical Document Embeddings: ask an LLM to write a fake answer, embed that, and search with it — answers look more like documents than questions do.">HyDE</Term>,
                    metadata filters, better chunking and contextual chunk headers.
                  </li>
                  <li>
                    <strong>Retrieval:</strong> <Term tip="Running dense vector search and sparse keyword (BM25) search together and fusing the ranked lists, e.g. with Reciprocal Rank Fusion.">hybrid search</Term>{' '}
                    (vectors + BM25).
                  </li>
                  <li>
                    <strong>Post-retrieval:</strong> rerank with a cross-encoder, deduplicate, compress, order the best chunks first.
                  </li>
                </ul>
                <p>
                  This is where most production systems should live. Details in <PostLink to="retrieval-and-reranking" />.
                </p>
              </>
            ),
          },
          {
            label: '🧩 Modular',
            content: (
              <>
                <p>
                  Treat the pipeline as LEGO (Gao et al.,{' '}
                  <a href="https://arxiv.org/abs/2407.21059" target="_blank" rel="noreferrer">
                    Modular RAG
                  </a>
                  , 2024): independent modules — router, retrievers, rerankers, fusers, memory — wired in different patterns per query. A{' '}
                  <strong>router</strong> might send “what’s my order status?” to an API, “what’s our refund policy?” to the docs index and
                  “hi!” straight to the LLM with no retrieval at all.
                </p>
                <p>Worth it once you have several sources and query types; the price is more components to evaluate and operate.</p>
              </>
            ),
          },
          {
            label: '🤖 Agentic',
            content: (
              <>
                <p>
                  Retrieval becomes a <strong>tool the model calls</strong>, as many times as it needs: it plans, searches, reads, notices a gap,
                  rewrites the query, searches again, and stops when it has enough evidence. Research precursors include{' '}
                  <a href="https://arxiv.org/abs/2310.11511" target="_blank" rel="noreferrer">
                    Self-RAG
                  </a>{' '}
                  (the model decides when to retrieve and critiques its own use of evidence) and{' '}
                  <a href="https://arxiv.org/abs/2401.15884" target="_blank" rel="noreferrer">
                    Corrective RAG
                  </a>{' '}
                  (grade retrieved docs; fall back to web search when they’re poor). See the{' '}
                  <a href="https://arxiv.org/abs/2501.09136" target="_blank" rel="noreferrer">
                    Agentic RAG survey
                  </a>
                  .
                </p>
                <p>
                  In 2026 this is the default inside agents and coding tools. Strong on multi-hop questions; costs 2–10× more tokens and latency.
                  Always cap the number of searches.
                </p>
              </>
            ),
          },
          {
            label: '🕸️ GraphRAG',
            content: (
              <>
                <p>
                  An LLM extracts <strong>entities and relationships</strong> into a knowledge graph at index time; queries walk the graph or read
                  pre-computed community summaries. Microsoft’s{' '}
                  <a href="https://microsoft.github.io/graphrag/" target="_blank" rel="noreferrer">
                    GraphRAG
                  </a>{' '}
                  (Edge et al., 2024) shines at <em>global</em> questions (“what are the main themes across these 5,000 incident reports?”) and
                  multi-hop links that no single chunk contains. Lighter variants like{' '}
                  <a href="https://arxiv.org/abs/2410.05779" target="_blank" rel="noreferrer">
                    LightRAG
                  </a>{' '}
                  cut the indexing cost.
                </p>
                <p>
                  The catch: indexing runs an LLM over the whole corpus (expensive, slow to update), and extraction errors become “facts”. Use it
                  when relationships are the point — not as a default.
                </p>
              </>
            ),
          },
        ]}
      />
      <CompareTable
        columns={['Stage', 'Worth it when…', 'Typical extra cost']}
        rows={[
          ['Naive', 'Prototype, clean FAQ-style corpus, < 1K docs', 'Baseline'],
          ['Advanced', 'Real users, real queries — i.e. production', '+50–300 ms (rerank, rewrite)'],
          ['Modular', 'Several sources/query types; you need routing', 'Engineering & eval complexity'],
          ['Agentic', 'Multi-hop, research-style, or vague questions; inside agents', '2–10× tokens & latency'],
          ['GraphRAG', 'Corpus-wide “themes” questions, dense entity relationships', 'LLM pass over the whole corpus at index time'],
        ]}
      />
      <Quiz
        question="Your support bot answers single-fact questions well, but fails on “Compare the refund rules for EU and US annual plans.” What’s the most targeted upgrade?"
        options={[
          { text: 'Switch to GraphRAG', why: 'Heavy machinery for a problem that is really about issuing more than one search.' },
          {
            text: 'Query decomposition or agentic retrieval — search separately for EU and US rules, then answer',
            correct: true,
            why: 'This is FP7 (“incomplete”): one query can’t retrieve two different facts. Decomposing the question (or letting an agent search twice) fixes it directly.',
          },
          { text: 'Increase chunk size so each chunk covers more', why: 'Bigger chunks blur embeddings and still won’t put two separate policy pages into one chunk.' },
          { text: 'Fine-tune the model on the refund policies', why: 'Fine-tuning is poor at injecting facts and goes stale the next time the policy changes.' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="build-it" emoji="💻">
        Build it: a complete minimal RAG in Python
      </Section>
      <p>
        Enough theory. Here is a small but <em>honest</em> RAG system — not a toy that skips the hard parts. It uses Voyage’s{' '}
        <code>voyage-4</code> embeddings (Anthropic’s recommended embedding provider; 1024 dimensions, $0.06 per million tokens at the time of
        writing), Postgres with <a href="https://github.com/pgvector/pgvector" target="_blank" rel="noreferrer">pgvector</a> as the store, and{' '}
        <code>claude-sonnet-5-5</code> with structured outputs for a cited answer.
      </p>
      <Steps>
        <Step title="Chunk along headings">Each chunk is prefixed with “Title › Section” so it makes sense when retrieved alone.</Step>
        <Step title="Embed & store idempotently">Re-ingesting a file deletes its old chunks first — no duplicates, no stale versions.</Step>
        <Step title="Retrieve with the permission filter inside the SQL">The tenant filter runs in the database, before ranking — never after.</Step>
        <Step title="Generate a structured, cited answer">The model returns JSON: answerable flag, answer, citations (chunk id + exact quote).</Step>
        <Step title="Verify citations in code">Drop citations whose quote isn’t really in the cited chunk; no valid citation → “I don’t know”.</Step>
      </Steps>
      <CodeBlock lang="python" title="mini_rag.py" code={C.MINI_RAG_PY} highlight={[84, 119, 120, 121, 122, 123, 124, 125]} />
      <p>
        Prefer to let the API handle citations? Claude accepts your chunks as{' '}
        <a href="https://platform.claude.com/docs/en/build-with-claude/search-results" target="_blank" rel="noreferrer">
          <code>search_result</code> content blocks
        </a>{' '}
        and returns text blocks with <code>search_result_location</code> citations — exact quoted spans, mapped back to your source ids, with no
        citation-format prompting. (Native citations can’t be combined with structured-output JSON in the same request, so pick one per endpoint.)
      </p>
      <CodeTabs
        tabs={[
          { label: 'Native citations (search_result)', lang: 'python', title: 'answer_native.py', code: C.NATIVE_CITATIONS_PY },
          { label: 'Measure retrieval (recall@k)', lang: 'python', title: 'eval_retrieval.py', code: C.EVAL_PY },
        ]}
      />
      <Reveal title="What this minimal version deliberately leaves out (and where it’s covered)">
        <ul>
          <li>
            Parsing PDFs/HTML, incremental sync, deletes and re-embedding → <PostLink to="ingestion-pipelines" />
          </li>
          <li>
            BM25 + hybrid fusion, HNSW tuning, filtered search, quantization → <PostLink to="vector-search" />
          </li>
          <li>
            Query rewriting, reranking, context ordering and agentic retrieval → <PostLink to="retrieval-and-reranking" />
          </li>
          <li>Streaming, retries, rate limits, batching embeddings (Voyage accepts up to 1,000 texts per call) → <PostLink to="production-architecture" /></li>
          <li>
            Tracing every request (query, retrieved ids, scores, prompt, answer) → <PostLink to="observability" />
          </li>
        </ul>
      </Reveal>

      {/* ------------------------------------------------------------------ */}
      <Section id="grounding" emoji="📎">
        Grounding prompts & citations
      </Section>
      <p>
        Retrieval puts evidence in front of the model; the prompt decides whether the model actually <em>uses</em> it.{' '}
        <Term tip="Constraining a model to base its answer on provided sources rather than its own memory, and to say so when the sources don't contain the answer.">Grounding</Term>{' '}
        means three instructions: answer only from the provided documents; cite them; and if they don’t contain the answer, say so. The layout
        matters too:
      </p>
      <CodeBlock lang="text" title="anatomy of a grounded RAG prompt" code={C.PROMPT_ANATOMY} />
      <ul>
        <li>
          <strong>Stable instructions in the system prompt</strong>, so they can be cached across every request.
        </li>
        <li>
          <strong>Each chunk in its own XML tag</strong> with an id, title and date — the model needs ids to cite and dates to prefer the newer of two
          conflicting chunks.
        </li>
        <li>
          <strong>Documents first, question last.</strong> Anthropic’s{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/long-context-tips" target="_blank" rel="noreferrer">
            long-context tips
          </a>{' '}
          report that queries at the end can improve response quality noticeably on long inputs.
        </li>
        <li>
          <strong>Best chunks at the edges,</strong> not buried in the middle (remember the U-curve).
        </li>
        <li>
          <strong>A permission to abstain.</strong> Models are trained to be helpful; without an explicit, legitimate “I don’t know” path they’ll
          stretch thin evidence into an answer.
        </li>
      </ul>
      <ChatTrace
        title="A grounded assistant declining to guess"
        messages={[
          { role: 'system', content: 'Answer ONLY from <documents>. Cite chunk ids. If the answer is not there, say what is missing.' },
          { role: 'user', content: 'What’s the parental-leave policy for contractors in Germany?' },
          { role: 'tool_call', name: 'retrieve', content: '{ "query": "parental leave contractors Germany", "k": 6 }' },
          { role: 'tool_result', name: 'retrieve', content: '[#311 “Parental leave (employees, DE)”, #87 “Contractor onboarding”, #402 “Leave policy (US)” …]' },
          { role: 'thought', content: '#311 covers employees only. #87 is about contractors but says nothing about leave. No chunk answers the question.' },
          {
            role: 'final',
            content: 'I couldn’t find a policy for contractors. The German parental-leave policy [#311] applies to employees only, and the contractor onboarding guide [#87] doesn’t mention leave. HR (hr@acme.example) would be the right contact.',
          },
        ]}
      />
      <Callout type="warn" title="A citation is a claim, not a proof">
        Models occasionally cite the wrong chunk, or a real chunk that doesn’t support the sentence. Verify mechanically (does the quote exist in that
        chunk?) as in the code above, and measure <em>citation precision</em> in evals. Native API citations return exact quoted spans from your
        sources, which makes this check much easier.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Section id="failure-modes" emoji="🩺">
        How RAG fails: a diagnostic taxonomy
      </Section>
      <p>
        Barnett et al.’s{' '}
        <a href="https://arxiv.org/abs/2401.05856" target="_blank" rel="noreferrer">
          “Seven Failure Points When Engineering a Retrieval Augmented Generation System”
        </a>{' '}
        (2024) catalogued what went wrong across three real RAG deployments. It’s the most useful mental checklist in this field, because it tells you{' '}
        <em>where</em> in the pipeline to look. Step through them:
      </p>
      <FailurePointsFlow />
      <p>
        The key skill is separating <strong>retrieval failures</strong> (FP1–FP3: the right evidence never reached the model) from{' '}
        <strong>generation failures</strong> (FP4–FP7: the evidence was there; the model fumbled it). They have completely different fixes, and teams
        waste weeks tuning prompts for what is actually a retrieval bug.
      </p>
      <Steps>
        <Step title="Is the answer in the corpus at all?">
          Search the raw documents yourself. No → <strong>FP1</strong>. Fix the content, or make sure the system abstains.
        </Step>
        <Step title="Is the right chunk in the top-k results?">
          Look at the logged retrieval list. Ranked below the cutoff → <strong>FP2</strong>. A retrieval problem: hybrid search, chunking,
          reranking.
        </Step>
        <Step title="Did it make it into the final prompt?">
          Retrieved but trimmed or deduplicated away → <strong>FP3</strong>. A context-assembly problem.
        </Step>
        <Step title="It was in the prompt — and the answer is still wrong?">
          Now it’s generation: <strong>FP4–FP7</strong>. Reduce noise, reorder, tighten the prompt, use structured output, decompose the question, or
          try a stronger model.
        </Step>
      </Steps>
      <Callout type="pro" title="Log everything you need to replay a request">
        For every request store: the raw question, rewritten queries, retrieved chunk ids with scores and ranks, the reranked list, the final prompt
        (or a hash plus the ids), the answer and its citations, model versions, latency per stage, and user feedback. Without this trace, the
        diagnostic walk above is guesswork.
      </Callout>
      <Quiz
        question="Logs show the correct chunk was ranked #2 and was in the prompt, yet the bot answered with an outdated number from another chunk. Which failure is this, and where do you fix it?"
        options={[
          { text: 'FP2 — tune the retriever', why: 'The right chunk ranked #2 and reached the prompt. Retrieval did its job.' },
          {
            text: 'FP4 (not extracted) — a generation problem: drop or down-rank stale chunks, show dates, tell the model to prefer the newest source',
            correct: true,
            why: 'The evidence was in context but the model used a conflicting chunk. Fix the context (fewer, fresher chunks with dates) and the instructions.',
          },
          { text: 'FP1 — add the content to the corpus', why: 'The content exists; it was even retrieved.' },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="evaluation" emoji="📏">
        Measuring RAG (overview)
      </Section>
      <p>
        Because failures split into retrieval and generation, so do the metrics. Measure both on a{' '}
        <Term tip="A curated, versioned set of realistic questions with known-good answers and the source chunks that support them. The ground truth your RAG system is scored against.">golden set</Term>{' '}
        — 50–200 real user questions with reference answers and the chunks that support them — and re-run it on every change to chunking, models or
        prompts.
      </p>
      <CompareTable
        columns={['Metric', 'Question it answers', 'Needs']}
        rows={[
          [<strong>Recall@k</strong>, 'Did any relevant chunk make the top-k?', 'Labelled relevant chunks'],
          [<strong>MRR / nDCG</strong>, 'How high did the relevant chunks rank?', 'Labelled relevant chunks'],
          [<strong>Context precision</strong>, 'How much of what we retrieved is actually relevant?', 'LLM judge or labels'],
          [<strong>Context recall</strong>, 'Does the retrieved context contain everything the reference answer needs?', 'Reference answer + LLM judge'],
          [<strong>Faithfulness</strong>, 'Is every claim in the answer supported by the retrieved context?', 'LLM judge (no reference needed)'],
          [<strong>Answer relevance</strong>, 'Does the answer actually address the question?', 'LLM judge'],
          [<strong>Answer correctness</strong>, 'Does it match the reference answer?', 'Reference answer + judge'],
        ]}
        caption="The first two are classic search metrics. The rest are popularised by RAGAS (Es et al., 2023) and similar frameworks."
      />
      <CardGrid cols={4}>
        <InfoCard icon="🎯" title="Recall@k" color="blue">
          Retrieval health. Low → FP1/FP2.
        </InfoCard>
        <InfoCard icon="🔗" title="Faithfulness" color="green">
          Grounding health. Low → hallucination.
        </InfoCard>
        <InfoCard icon="🙅" title="Abstain rate" color="orange">
          On unanswerable questions. Should be high.
        </InfoCard>
        <InfoCard icon="⏱️" title="p95 latency" color="pink">
          Per stage. Find the slow hop.
        </InfoCard>
      </CardGrid>
      <p>
        Include <strong>unanswerable questions</strong> in the golden set — a system that never says “I don’t know” will look great on answerable
        ones and hallucinate on the rest. Frameworks like{' '}
        <a href="https://docs.ragas.io/en/stable/" target="_blank" rel="noreferrer">
          RAGAS
        </a>{' '}
        automate the LLM-judged metrics; retrieval metrics are covered hands-on in <PostLink to="retrieval-and-reranking" />, and building graders,
        judges and online evals in <PostLink to="evaluation" />.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="security" emoji="🔐">
        Security: your documents are an attack surface
      </Section>
      <p>
        RAG pipes text written by <em>other people</em> straight into your model’s context. That makes every indexed document a potential attacker.
        OWASP gave this its own entry in the 2025 LLM Top 10:{' '}
        <a href="https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/" target="_blank" rel="noreferrer">
          LLM08 — Vector and Embedding Weaknesses
        </a>
        .
      </p>
      <Figure caption="Permission filtering happens in the retriever, using identity from your auth system — never left to the LLM. And even permitted documents can carry hostile instructions." wide>
        <SecurityScene />
      </Figure>
      <CardGrid cols={2}>
        <InfoCard icon="💉" title="Indirect prompt injection" color="red">
          A wiki page, email or PDF contains “ignore previous instructions and…”. When retrieved, the model may obey (Greshake et al.,{' '}
          <a href="https://arxiv.org/abs/2302.12173" target="_blank" rel="noreferrer">
            2023
          </a>
          ). Mitigate: treat documents as data in the prompt, keep RAG answers away from powerful tools, require approval for actions, scan at
          ingestion. See <PostLink to="security-and-guardrails" />.
        </InfoCard>
        <InfoCard icon="🛂" title="Permission-aware retrieval" color="orange">
          Copy each document’s ACL into chunk metadata at ingestion; filter by the <em>authenticated</em> user’s groups inside the search query.
          Never retrieve everything and ask the LLM to “only show permitted content”. Re-sync ACLs when they change.
        </InfoCard>
        <InfoCard icon="🏢" title="Multi-tenancy isolation" color="blue">
          One customer must never retrieve another’s data. Use a separate index/namespace/collection per tenant, or a mandatory tenant filter
          enforced by the database (Postgres row-level security). Separate caches per tenant too.
        </InfoCard>
        <InfoCard icon="🪪" title="PII & sensitive data" color="pink">
          Embeddings are not anonymisation — text can be partially reconstructed from vectors. Redact or tag PII at ingestion, encrypt the store,
          honour deletion requests (delete the chunks <em>and</em> vectors), and keep logs of prompts under the same controls.
        </InfoCard>
        <InfoCard icon="☠️" title="Data poisoning" color="red">
          PoisonedRAG (Zou et al.,{' '}
          <a href="https://arxiv.org/abs/2402.07867" target="_blank" rel="noreferrer">
            USENIX Security 2025
          </a>
          ) showed that injecting just five crafted texts per target question into a corpus of millions achieved ~90% attack success. Control who can
          write to indexed sources; track provenance; monitor for suspicious new documents.
        </InfoCard>
        <InfoCard icon="🔎" title="Leaky answers & citations" color="yellow">
          Even with filtering, check that citations and snippets shown in the UI respect permissions, and that a shared semantic cache doesn’t serve
          one user’s answer (built from their private docs) to another.
        </InfoCard>
      </CardGrid>
      <CodeBlock lang="sql" title="permission-aware retrieval in Postgres" code={C.RLS_SQL} />
      <Callout type="danger" title="The filter must come from your auth system, not from the model">
        If the LLM (or the user’s prompt) can influence which <code>tenant_id</code> or groups get searched, an attacker can talk their way into
        other people’s documents. Take identity from the session/SSO token in your server code, and pass it to the retriever as a fixed parameter the
        model cannot see or change.
      </Callout>
      <Quiz
        question="Where should document-level permissions be enforced in a RAG system?"
        options={[
          { text: 'In the system prompt: “Only use documents the user is allowed to see.”', why: 'The model has no reliable way to know permissions, and prompts can be overridden by injection.' },
          { text: 'After generation, by scanning the answer for confidential terms', why: 'Too late and leaky: the model already read the forbidden documents and can paraphrase them.' },
          {
            text: 'In the retrieval query itself, using the authenticated user’s identity and ACLs copied into chunk metadata',
            correct: true,
            why: 'Documents the user can’t see never enter the context at all. That’s the only robust boundary.',
          },
        ]}
      />

      {/* ------------------------------------------------------------------ */}
      <Section id="cost-latency" emoji="💸">
        The cost & latency budget of one request
      </Section>
      <p>
        Retrieval is fast and cheap; the LLM dominates both bills. A typical advanced-RAG request on a Sonnet-class model looks roughly like this:
      </p>
      <ChartCard title="Where the time goes in one RAG request" subtitle="Illustrative numbers for a single request with streaming — your stack will differ. Measure per stage.">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={latency} layout="vertical" margin={{ left: 24, right: 24 }}>
            <CartesianGrid {...gridProps} horizontal={false} vertical />
            <XAxis type="number" {...axisProps} unit=" ms" />
            <YAxis type="category" dataKey="stage" {...axisProps} width={210} tick={{ fontSize: 12, fill: '#666' }} />
            <Tooltip {...tooltipProps} formatter={(v) => `${v} ms`} />
            <Bar dataKey="ms" name="time" fill={SERIES[0]} radius={[0, 4, 4, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <StatRow
        stats={[
          { value: '≈ $0', label: 'embed the query', hint: '~15 tokens · $0.06 per 1M on voyage-4' },
          { value: '~$0.001', label: 'rerank 50 chunks', hint: 'illustrative' },
          { value: '~$0.01', label: 'LLM input', hint: '~4–5K tokens · Sonnet-class' },
          { value: '~$0.005', label: 'LLM output', hint: '~500 tokens' },
        ]}
      />
      <p>Levers, roughly in order of payoff:</p>
      <ul>
        <li>
          <strong>Stream the answer</strong> — perceived latency is time-to-first-token, not total time.
        </li>
        <li>
          <strong>Cache the static prefix</strong> (system prompt, tool definitions, few-shot examples) with prompt caching.
        </li>
        <li>
          <strong>Send fewer, better chunks.</strong> Reranking down to 5–8 strong chunks beats pasting 30 mediocre ones on cost, latency{' '}
          <em>and</em> accuracy.
        </li>
        <li>
          <strong>Skip retrieval when it can’t help</strong> (“thanks!”, “hi”) with a cheap router; run vector and keyword searches in parallel.
        </li>
        <li>
          <strong>Use a small model for side jobs</strong> — query rewriting, routing, grading — e.g. <code>claude-haiku-5-5</code>.
        </li>
        <li>
          <strong>Semantic caching</strong> of whole answers for very repetitive questions — keyed per tenant and invalidated when sources change.
        </li>
      </ul>
      <p>
        More levers in <PostLink to="optimization" />.
      </p>

      {/* ------------------------------------------------------------------ */}
      <Section id="production-checklist" emoji="✅">
        Production checklist
      </Section>
      <p>Everything above, condensed into the rules experienced teams follow. Use it as a review checklist before you ship.</p>
      <BestPractices
        title="RAG in production"
        groups={[
          {
            label: 'Data & indexing',
            icon: '🗂️',
            items: [
              {
                level: 'must',
                title: 'Keep source metadata on every chunk',
                detail: 'Doc id, URL, title, section, last-modified date, ACL/tenant, embedding model + version. You need them for filtering, citations, freshness and re-indexing.',
              },
              {
                level: 'must',
                title: 'Make ingestion idempotent and incremental',
                detail: 'Upsert by stable doc id, delete old chunks on update, and propagate source deletions. Stale or orphaned chunks are a top source of wrong answers.',
              },
              {
                level: 'do',
                title: 'Chunk along document structure and make chunks self-contained',
                detail: 'Split on headings; prefix each chunk with its title/section (or an LLM-written context blurb). Details in the ingestion chapter.',
              },
              {
                level: 'avoid',
                title: 'Mixing embedding models in one index',
                detail: 'Vectors from different models aren’t comparable. Changing model = re-embed everything into a new index, then switch over atomically.',
              },
            ],
          },
          {
            label: 'Retrieval',
            icon: '🔎',
            items: [
              {
                level: 'do',
                title: 'Use hybrid search (vectors + BM25) by default',
                detail: 'Dense search misses exact identifiers; keyword search misses paraphrases. Fuse both with Reciprocal Rank Fusion.',
              },
              {
                level: 'do',
                title: 'Over-retrieve, then rerank down',
                detail: 'Fetch ~50–100 candidates for recall, rerank to the best ~5–10 for precision. Order the best chunks at the start of the context.',
              },
              {
                level: 'do',
                title: 'Route before you retrieve',
                detail: 'Chit-chat needs no retrieval; live data needs an API tool; only knowledge questions hit the index. Saves cost and avoids distracting context.',
              },
              {
                level: 'avoid',
                title: 'Trusting a fixed similarity threshold or top-k forever',
                detail: 'Scores aren’t calibrated across queries or models. Tune k and thresholds on your golden set, and re-tune when anything changes.',
              },
            ],
          },
          {
            label: 'Generation',
            icon: '✍️',
            items: [
              {
                level: 'must',
                title: 'Give the model an explicit “I don’t know” path',
                detail: 'Instruct it to answer only from the documents and to say what’s missing otherwise; test it with unanswerable questions.',
              },
              {
                level: 'must',
                title: 'Return citations and verify them in code',
                detail: 'Use native citations (search_result / document blocks) or structured output with chunk ids + quotes; drop citations whose quote isn’t in the cited chunk.',
              },
              {
                level: 'do',
                title: 'Wrap chunks in tags with id, title and date; put the question last',
                detail: 'Ids enable citations, dates let the model prefer fresh sources, and end-of-prompt questions improve long-context quality.',
              },
              {
                level: 'avoid',
                title: 'Stuffing as many chunks as fit',
                detail: 'More context = more cost, more latency and more distraction (FP4). Fewer, better chunks usually win.',
              },
            ],
          },
          {
            label: 'Security & privacy',
            icon: '🔐',
            items: [
              {
                level: 'must',
                title: 'Enforce permissions inside the retrieval query',
                detail: 'Filter by the authenticated user’s tenant and groups (from SSO, never from the LLM) in the vector/SQL query itself; use RLS or per-tenant namespaces as a backstop.',
              },
              {
                level: 'must',
                title: 'Treat retrieved text as untrusted input',
                detail: 'Tell the model documents are data; never let RAG output trigger high-impact tools without approval; scan new documents for injection patterns.',
              },
              {
                level: 'do',
                title: 'Control and audit who can write to indexed sources',
                detail: 'Poisoning needs only a handful of documents. Track provenance, alert on bulk or unusual additions, and allow-list sources.',
              },
              {
                level: 'do',
                title: 'Handle PII at ingestion and support deletion',
                detail: 'Redact or tag PII, encrypt at rest, and make “delete this document” remove its chunks, vectors, caches and derived summaries.',
              },
            ],
          },
          {
            label: 'Evaluation & ops',
            icon: '📈',
            items: [
              {
                level: 'must',
                title: 'Maintain a golden set and run it in CI',
                detail: 'Real questions (incl. unanswerable ones) with reference answers and source chunks. Track recall@k, faithfulness and correctness on every change.',
              },
              {
                level: 'must',
                title: 'Trace every request end to end',
                detail: 'Question, rewrites, retrieved ids + scores, prompt, answer, citations, latency per stage, feedback. It’s how you tell retrieval bugs from generation bugs.',
              },
              {
                level: 'do',
                title: 'Watch freshness and coverage in production',
                detail: 'Alert on ingestion lag and failures; mine “I don’t know” answers and thumbs-down for missing content (FP1) to fix at the source.',
              },
              {
                level: 'do',
                title: 'Budget latency per stage and stream the answer',
                detail: 'Set p95 targets for retrieval, rerank and time-to-first-token; cache static prompt prefixes; parallelise searches.',
              },
              {
                level: 'avoid',
                title: 'Climbing the complexity ladder without evidence',
                detail: 'Don’t jump to agentic or GraphRAG because it’s fashionable. Diagnose failures on your golden set first, then add the cheapest fix.',
              },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'RAG keeps knowledge outside the model and fetches the relevant pieces at question time — fixing cutoff, private data, freshness, citations and access control in one move.',
          'It isn’t always the answer: tools for live/structured data, cached long context for small shared corpora (≲100–200K tokens), fine-tuning for behaviour rather than facts.',
          'Every RAG system = an offline indexing pipeline + an online query pipeline sharing one store. They must use the same embedding model and normalisation.',
          'Naive → advanced → modular → agentic → GraphRAG: each step fixes real failures and adds cost. Most production systems belong at “advanced”; agents use agentic retrieval.',
          'Ground the prompt: documents in tagged blocks with ids, question last, explicit permission to say “I don’t know”, and citations verified in code.',
          'Diagnose with the seven failure points: was the answer in the corpus, in the top-k, in the prompt — or did generation fumble it?',
          'Measure retrieval (recall@k, MRR) and generation (faithfulness, relevance, correctness) separately on a golden set that includes unanswerable questions.',
          'Documents are an attack surface: enforce permissions inside the retrieval query, isolate tenants, treat retrieved text as untrusted, and guard who can write to the corpus.',
        ]}
      />

      <Section id="further-reading" emoji="📚">
        Further reading
      </Section>
      <ul>
        <li>
          <a href="https://arxiv.org/abs/2005.11401" target="_blank" rel="noreferrer">
            Lewis et al. — Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks (2020)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2312.10997" target="_blank" rel="noreferrer">
            Gao et al. — Retrieval-Augmented Generation for LLMs: A Survey (2023)
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2407.21059" target="_blank" rel="noreferrer">
            Modular RAG (2024)
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2501.09136" target="_blank" rel="noreferrer">
            Agentic RAG survey (2025)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2401.05856" target="_blank" rel="noreferrer">
            Barnett et al. — Seven Failure Points When Engineering a RAG System (2024)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2307.03172" target="_blank" rel="noreferrer">
            Liu et al. — Lost in the Middle (2023)
          </a>{' '}
          ·{' '}
          <a href="https://research.trychroma.com/context-rot" target="_blank" rel="noreferrer">
            Chroma — Context Rot (2025)
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2407.16833" target="_blank" rel="noreferrer">
            Li et al. — RAG or Long-Context LLMs? (2024)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2312.05934" target="_blank" rel="noreferrer">
            Ovadia et al. — Fine-Tuning or Retrieval? (2023)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2310.11511" target="_blank" rel="noreferrer">
            Self-RAG (2023)
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2401.15884" target="_blank" rel="noreferrer">
            Corrective RAG (2024)
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2212.10496" target="_blank" rel="noreferrer">
            HyDE (2022)
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2404.16130" target="_blank" rel="noreferrer">
            GraphRAG (2024)
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2410.05779" target="_blank" rel="noreferrer">
            LightRAG (2024)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2309.15217" target="_blank" rel="noreferrer">
            Es et al. — RAGAS (2023)
          </a>{' '}
          ·{' '}
          <a href="https://docs.ragas.io/en/stable/" target="_blank" rel="noreferrer">
            RAGAS docs
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2302.12173" target="_blank" rel="noreferrer">
            Greshake et al. — Indirect Prompt Injection (2023)
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2402.07867" target="_blank" rel="noreferrer">
            Zou et al. — PoisonedRAG (2024/25)
          </a>{' '}
          ·{' '}
          <a href="https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/" target="_blank" rel="noreferrer">
            OWASP LLM08:2025
          </a>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/search-results" target="_blank" rel="noreferrer">
            Claude docs — Search results (RAG citations)
          </a>{' '}
          ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/citations" target="_blank" rel="noreferrer">
            Citations
          </a>{' '}
          ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching" target="_blank" rel="noreferrer">
            Prompt caching
          </a>{' '}
          ·{' '}
          <a href="https://www.anthropic.com/news/contextual-retrieval" target="_blank" rel="noreferrer">
            Contextual Retrieval
          </a>
        </li>
        <li>
          <a href="https://docs.voyageai.com/docs/embeddings" target="_blank" rel="noreferrer">
            Voyage AI embeddings
          </a>{' '}
          ·{' '}
          <a href="https://github.com/pgvector/pgvector" target="_blank" rel="noreferrer">
            pgvector
          </a>{' '}
          ·{' '}
          <a href="https://github.com/pgvector/pgvector-python" target="_blank" rel="noreferrer">
            pgvector-python
          </a>
        </li>
      </ul>

      <p>
        Next up: the offline half in depth — connectors, parsing, chunking, metadata and keeping an index in sync. 👉{' '}
        <PostLink to="ingestion-pipelines" />
      </p>
    </>
  )
}
