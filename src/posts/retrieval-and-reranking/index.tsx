import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge,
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
import { AgenticSearchFlow, BiVsCrossScene, FunnelScene, QueryPipelineFlow, SmallToBigScene } from './scenes'
import { DocOrderStrip, TokenBudgetBar } from './visuals'

/* Approximate values redrawn from Liu et al. 2023, Fig. 5 (20 documents, GPT-3.5-Turbo). */
const lostInMiddle = [
  { pos: '1st', acc: 75.8 },
  { pos: '5th', acc: 57.2 },
  { pos: '10th', acc: 53.8 },
  { pos: '15th', acc: 55.4 },
  { pos: '20th', acc: 63.2 },
]

/* Illustrative latency budget per stage (p50, ms). */
const latency = [
  { stage: 'Rewrite (small LLM)', ms: 250 },
  { stage: 'Embed query', ms: 30 },
  { stage: 'Hybrid search', ms: 50 },
  { stage: 'Rerank 100 docs', ms: 180 },
  { stage: 'MMR + assemble', ms: 5 },
  { stage: 'LLM first token', ms: 600 },
]

/* Illustrative ablation on a golden set. */
const ablation = [
  { cfg: 'Dense only', recall: 62, mrr: 48 },
  { cfg: '+ BM25 (RRF)', recall: 71, mrr: 55 },
  { cfg: '+ query rewrite', recall: 75, mrr: 58 },
  { cfg: '+ reranker', recall: 84, mrr: 71 },
  { cfg: '+ MMR, small-to-big', recall: 85, mrr: 71 },
]

export default function Post() {
  return (
    <>
      <Lead>
        Your documents are chunked, embedded and indexed. Now a user asks a question, and you have about a second to find the five paragraphs that
        answer it, put them in front of the model in the right order, and make it cite them. This chapter covers that <strong>query-time</strong>{' '}
        half of RAG: rewriting questions, hybrid retrieval, fusion, reranking, diversity, context assembly, citations, agentic search, and how to
        measure all of it.
      </Lead>
      <p>
        The big idea in one line: <strong>first cast a wide net cheaply, then judge carefully, then present the evidence well.</strong> Most RAG
        failures that look like “the model hallucinated” turn out to be retrieval failures: the right passage was never found, got ranked 37th, or
        got buried in the middle of a long prompt. If you haven’t read them yet, <PostLink to="rag-fundamentals" /> sets up the big picture and{' '}
        <PostLink to="vector-search" /> explains how the indexes work inside.
      </p>

      <Section id="query-time-pipeline" emoji="🗺️">
        The query-time pipeline, end to end
      </Section>
      <p>
        Ingestion (<PostLink to="ingestion-pipelines" />) happens once per document. Everything below runs <em>on every single question</em>, so
        every stage costs latency and money. Step through it first; we’ll go deep on each station afterwards.
      </p>
      <QueryPipelineFlow />
      <h3>Half 1 · find the evidence</h3>
      <Pipeline
        caption="Click a stage for its rule of thumb. Not every app needs every stage: start with retrieve → rerank and add stages when evals show they help."
        stages={[
          { icon: '✍️', title: 'Rewrite', desc: 'standalone + variants', color: 'violet', detail: 'First: does this even need retrieval? Then resolve pronouns from history, fix typos, expand acronyms, write 2–3 variants or sub-questions.' },
          { icon: '🧭', title: 'Route', desc: 'which index', color: 'blue', detail: 'Pick the index/tool: docs vs tickets vs SQL vs web. Add metadata filters (product, year, ACL).' },
          { icon: '🔎', title: 'Retrieve', desc: 'hybrid · top 50–200', color: 'aqua', detail: 'Hybrid: BM25 + vectors, filters applied inside the search. Optimise for recall.' },
          { icon: '🔀', title: 'Fuse', desc: 'RRF', color: 'blue', detail: 'Merge ranked lists from multiple indexes/queries by rank, not raw score.' },
          { icon: '🥇', title: 'Rerank', desc: 'top ~20', color: 'pink', detail: 'Cross-encoder re-scores (query, passage) pairs. Biggest precision win per millisecond.' },
        ]}
      />
      <h3>Half 2 · use the evidence well</h3>
      <Pipeline
        stages={[
          { icon: '🌈', title: 'Select', desc: 'threshold · MMR', color: 'violet', detail: 'Drop low scores, de-duplicate, diversify, expand to parent sections.' },
          { icon: '🗜️', title: 'Compress', desc: 'optional', color: 'yellow', detail: 'Trim passages to relevant sentences when the budget is tight.' },
          { icon: '🧩', title: 'Assemble', desc: 'ids · order · cache', color: 'orange', detail: 'Tagged documents with ids/sources first, question last, stable parts cached.' },
          { icon: '🧠', title: 'Generate', desc: 'with citations', color: 'green', detail: 'Answer only from sources; cite ids or use native citations.' },
          { icon: '✅', title: 'Verify', desc: 'or abstain', color: 'red', detail: 'Check citations exist and support claims; abstain when evidence is weak.' },
        ]}
      />
      <ChartCard title="Where the time goes" subtitle="Illustrative p50 latency per stage for a hosted stack (ms). The LLM dominates; reranking is usually the biggest retrieval-side cost.">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={latency} layout="vertical" margin={{ left: 40, right: 20 }}>
            <CartesianGrid {...gridProps} horizontal={false} vertical />
            <XAxis type="number" {...axisProps} unit=" ms" />
            <YAxis type="category" dataKey="stage" {...axisProps} width={150} />
            <Tooltip {...tooltipProps} />
            <Bar dataKey="ms" name="p50 latency (ms)" fill={SERIES[0]} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <Callout type="pro" title="Parallelise everything you can">
        Query variants, BM25 and vector searches, and searches across several indexes are independent: fire them concurrently (
        <code>asyncio.gather</code>). Rewrite and rerank are the sequential steps. If the rewrite step is too slow, skip it for the first turn of a
        conversation (there’s nothing to resolve yet) or run retrieval on the raw query in parallel and merge the results.
      </Callout>

      <Section id="query-transformation" emoji="✍️">
        Query understanding &amp; transformation
      </Section>
      <p>
        Users write questions the way they talk, not the way your documents are written. “does it work for 2024 ones too?” shares almost no words
        with the help article “Exporting historical invoices”. <Term tip="Rewriting or expanding the user's question before searching, so it matches how the answer is written in your documents. Done by a small, fast LLM or by rules.">Query transformation</Term>{' '}
        closes that gap <em>before</em> you search. Here’s what a rewrite step does to a real follow-up:
      </p>
      <ChatTrace
        title="Conversational query rewriting"
        messages={[
          { role: 'user', content: 'How do I export invoices?' },
          { role: 'assistant', content: 'Go to Settings → Billing → Export and pick a date range. [doc-1]' },
          { role: 'user', content: 'does it work for 2024 ones too? and can i get csv' },
          { role: 'thought', name: 'query planner', content: '“it” = invoice export. Two questions: (1) older invoices, (2) CSV format. Year filter 2024, product billing.', meta: 'claude-haiku-5-5 · ~250 ms' },
          { role: 'tool_call', name: 'plan', content: '{ "standalone": "Can invoices from 2024 be exported?", "sub_questions": ["export invoices from previous years", "invoice export CSV format"], "filters": {"product": "billing"}, "route": "docs" }' },
          { role: 'tool_result', name: 'search ×3 (parallel)', content: 'doc-1 Exporting invoices (7-year history) · doc-4 Export formats: PDF, CSV, XLSX · doc-9 Changelog 2026-09: CSV column changes' },
          { role: 'final', content: 'Yes: you can export invoices from the last 7 years, including 2024 [doc-1], and CSV is one of the formats [doc-4]. Note that the CSV columns changed in September 2026 [doc-9].' },
        ]}
      />
      <CodeBlock lang="python" title="query_planner.py — one small-model call does rewrite + expand + decompose + filters + route" code={C.REWRITE_PY} />
      <p>There are six main transformation tricks. They solve different problems, so don’t switch them all on blindly:</p>
      <Tabs
        tabs={[
          {
            label: '🔁 Rewrite',
            content: (
              <p>
                <strong>Conversational rewriting</strong> turns a follow-up into a <em>standalone</em> question (“it” → “invoice export”). It’s the one
                transformation almost every chat-based RAG system needs: without it, turn 3 of a conversation searches for “and for 2024?”.
              </p>
            ),
          },
          {
            label: '🎲 Multi-query',
            content: (
              <p>
                <strong>Multi-query / query expansion</strong>: generate 2–4 paraphrases (synonyms, product names, expanded acronyms), search with
                each, and fuse the lists with RRF. This rescues recall when users and docs use different words (“cancel” vs “terminate subscription”).
                Cost: N× searches (cheap) and one LLM call.
              </p>
            ),
          },
          {
            label: '🪞 HyDE',
            content: (
              <>
                <p>
                  <strong>
                    <Term tip="Hypothetical Document Embeddings (Gao et al., 2022): have an LLM write a fake answer, then embed that instead of the question. Answers look more like documents than questions do.">HyDE</Term>
                  </strong>{' '}
                  asks an LLM to write a <em>hypothetical answer</em>, then searches with the embedding of that fake answer. Questions and answers look
                  different; fake answers look like real answers. It helps most for short, vague queries on weaker embedding models. Modern
                  asymmetric embedders (which embed queries and documents differently) already close much of this gap, so measure before adopting it.
                </p>
                <CodeBlock lang="python" title="hyde.py" code={C.HYDE_PY} />
              </>
            ),
          },
          {
            label: '🪜 Step-back',
            content: (
              <p>
                <strong>Step-back prompting</strong> (Zheng et al., 2023) first asks a more general question (“what are the rules for invoice
                retention?”) and retrieves for both the general and the specific question. Useful when the answer depends on a principle written
                somewhere other than the specific case.
              </p>
            ),
          },
          {
            label: '🧩 Decompose',
            content: (
              <p>
                <strong>Query decomposition</strong> splits a <Term tip="A question that needs facts from several documents chained together, e.g. 'Who manages the team that owns the billing service?' needs the owning team first, then its manager.">multi-hop</Term>{' '}
                question into sub-questions. Parallel sub-questions (“compare plan A and plan B”) can be searched at once; <em>sequential</em> ones
                (“who manages the team that owns billing?”) need the first answer before the second search. That makes it an agent loop (see{' '}
                <a href="#agentic-retrieval">agentic retrieval</a>).
              </p>
            ),
          },
          {
            label: '🏷️ Self-query',
            content: (
              <p>
                <strong>Self-query / LLM-extracted filters</strong>: the LLM turns “refund policy changes since March for EU customers” into{' '}
                <code>{'{query: "refund policy changes", since: "2026-03-01", region: "EU"}'}</code>. Filters are precise in a way embeddings never
                are (a vector has no idea what “since March” means). Always <strong>whitelist</strong> filter keys and values, validate them, and
                fall back to “no filter” if the filtered search returns nothing.
              </p>
            ),
          },
        ]}
      />
      <CompareTable
        caption="Pick transformations by the failure you actually see in your evals."
        columns={['Technique', 'Fixes', 'Extra cost', 'Skip when']}
        rows={[
          ['Conversational rewrite', 'Pronouns / follow-ups', '1 small LLM call', 'Single-shot search boxes'],
          ['Multi-query + RRF', 'Vocabulary mismatch, low recall', '1 LLM call + N searches', 'Recall@50 is already ~95%'],
          ['HyDE', 'Short, vague queries', '1 LLM call (longer output)', 'Strong asymmetric embedder; fact lookups'],
          ['Step-back', 'Answer lives in a general rule', '1 LLM call + 1 search', 'Simple FAQs'],
          ['Decomposition', 'Multi-part / multi-hop questions', 'k searches, maybe sequential', 'Single-fact questions'],
          ['Self-query filters', 'Dates, products, regions, types', '1 LLM call (often shared)', 'No useful metadata'],
        ]}
      />
      <h3>Routing: which index, which tool?</h3>
      <p>
        Real systems have several knowledge sources. <Term tip="Choosing which index, database or tool should answer a query, using rules, a classifier, or an LLM call with structured output.">Query routing</Term>{' '}
        sends each question to the right one, so you don’t search everything for everything and pay for it in latency and noise:
      </p>
      <CardGrid cols={4}>
        <InfoCard icon="📚" title="Docs index" color="aqua">
          How-to, policies, product docs → hybrid search + rerank.
        </InfoCard>
        <InfoCard icon="🎫" title="Tickets / chats" color="blue">
          “Has anyone seen error E1234?” → recency-weighted search.
        </InfoCard>
        <InfoCard icon="🧮" title="SQL / API" color="orange">
          “How many invoices last month?” → text-to-SQL, not RAG. Numbers live in tables.
        </InfoCard>
        <InfoCard icon="💬" title="No retrieval" color="pink">
          Greetings, rephrasing, maths. Skipping retrieval saves cost and avoids distracting context.
        </InfoCard>
      </CardGrid>
      <Callout type="tip" title="Cheap routing first">
        Rules and keyword checks (a ticket id pattern, “how many”) handle a surprising share of traffic for free. Use an LLM router for the rest,
        and fold it into the same structured-output call as the rewrite so it doesn’t cost an extra round-trip.
      </Callout>

      <Section id="two-stage" emoji="🎯">
        Two-stage retrieval: recall first, precision second
      </Section>
      <p>
        You can’t run an expensive, accurate model over two million chunks per question. You also can’t trust a cheap model to pick the final five.
        So production systems use a <strong>funnel</strong>: a fast first stage optimised for{' '}
        <Term tip="Of all the passages that are actually relevant, what fraction did we retrieve? Missing the right passage = low recall.">recall</Term>, then a slow, smart second stage optimised for{' '}
        <Term tip="Of the passages we kept, what fraction are actually relevant? Junk in the prompt = low precision.">precision</Term>.
      </p>
      <Figure caption="The retrieval funnel. Stage 1 must not miss the answer; stage 2 must put it on top. A great reranker can’t rescue a passage stage 1 never returned.">
        <FunnelScene />
      </Figure>
      <h3>Bi-encoders vs cross-encoders</h3>
      <p>
        Why is stage 2 more accurate? Because of <em>how</em> the model looks at the text. A{' '}
        <Term tip="A model that encodes query and document separately into vectors; relevance = vector similarity. Documents can be pre-computed, so search is fast. This is what embedding models are.">bi-encoder</Term>{' '}
        (your embedding model) squeezes the query and each document into vectors <em>separately</em>, so documents can be embedded ahead of time.
        A <Term tip="A model that reads the query and a document together in one input and outputs a relevance score. Much more accurate, but it must run once per (query, document) pair at query time.">cross-encoder</Term>{' '}
        reads the query and the document <em>together</em>, so every word of the question can attend to every word of the passage. It catches
        negation, “not before 2024”, and which entity a fact belongs to.
      </p>
      <Figure wide caption="Left: one vector per text, compared with cosine similarity (fast and pre-computable, but lossy). Right: one pass over the pair, which gives a sharp relevance score but must run per pair, per query.">
        <BiVsCrossScene />
      </Figure>
      <Callout type="analogy">
        A bi-encoder is a librarian who judges books by their catalogue cards: very fast and usually close. A cross-encoder is a librarian who opens
        each shortlisted book next to your question and reads both. You can’t read two million books per question, but you can read a hundred.
      </Callout>
      <Reveal title="Go deeper: late interaction (ColBERT) sits in between">
        <p>
          <Term tip="A retrieval model that stores one vector per token instead of one per document, and scores by matching each query token to its best document token (MaxSim). More accurate than single vectors, with a larger index.">Late-interaction</Term>{' '}
          models like ColBERT keep one vector per <em>token</em> and score with “MaxSim” (each query token finds its best-matching document token).
          You get much of a cross-encoder’s precision while documents stay pre-computable, at the cost of a much bigger index. They’re used both as
          first-stage retrievers and as rerankers (e.g. via PLAID, or Vespa’s and Qdrant’s multi-vector support). The index side is covered in{' '}
          <PostLink to="vector-search" />.
        </p>
      </Reveal>

      <h3>Rerankers you can use today (late 2026)</h3>
      <CompareTable
        caption="Model IDs change often. Check the provider docs before copying. Latency is for ~100 short passages and depends on passage length and hardware."
        columns={['Reranker', 'Type', 'Notes']}
        highlightCol={0}
        rows={[
          [<><strong>Cohere Rerank 5</strong> · <code>rerank-v5.0-pro</code> / <code>rerank-v5.0-fast</code></>, 'Hosted API', 'Multilingual, handles semi-structured (JSON) docs, long context. Pro for quality, Fast for latency. v4.0 still available.'],
          [<><strong>Voyage</strong> · <code>rerank-3</code> / <code>rerank-3-lite</code> (also <code>rerank-2.5</code>)</>, 'Hosted API', 'Instruction-following: steer relevance in plain English (“prefer official docs”). Priced per token.'],
          [<><strong>Jina Reranker v3</strong></>, 'API or open weights (0.6B)', 'Listwise: scores the query against many documents in one context window. Multilingual.'],
          [<><strong>mixedbread</strong> · <code>mxbai-rerank-large-v2</code> / <code>base-v2</code></>, 'Open weights (1.5B / 0.5B)', 'Strong open model; self-host for data control.'],
          [<><strong>BAAI</strong> · <code>bge-reranker-v2-m3</code></>, 'Open weights (~0.6B)', 'The classic self-hosted multilingual cross-encoder. Runs on a modest GPU.'],
          [<><strong>Qwen3-Reranker</strong> · 0.6B / 4B / 8B</>, 'Open weights', 'LLM-based reranker family; pick the size by your latency budget.'],
          [<><strong>LLM as reranker</strong> (pointwise / listwise, e.g. RankGPT-style)</>, 'Any LLM', 'Can reason about relevance, but 10–50× slower and pricier than a dedicated reranker. Use it on a tiny shortlist.'],
        ]}
      />
      <CodeTabs tabs={C.RERANK_TABS} />
      <Callout type="warn" title="Reranker gotchas">
        <ul>
          <li>
            <strong>Scores aren’t universal.</strong> A 0.3 from one model is not a 0.3 from another, and providers say so when they ship a new
            version. Re-tune thresholds whenever you switch models.
          </li>
          <li>
            <strong>Rerank against the rewritten standalone query</strong>, not the raw “does it work for 2024 too?”.
          </li>
          <li>
            <strong>Include the title/heading</strong> in the passage text you send. The reranker can’t use metadata it never sees.
          </li>
          <li>
            <strong>Long passages get truncated</strong> to the model’s max length (often 512–8k tokens), so the evidence at the end may never be
            scored.
          </li>
        </ul>
      </Callout>
      <Callout type="research" title="Dedicated rerankers vs LLMs">
        A 2025 study by the Voyage/MongoDB team (vendor-run, so read it critically) found purpose-built rerankers were both more accurate and far
        cheaper and faster than general LLMs used as rerankers. LLM reranking sometimes made <em>strong</em> first-stage results worse. Treat LLM
        reranking as a specialist tool for relevance that needs reasoning, not the default.
      </Callout>

      <Section id="fusion" emoji="🔀">
        Fusion: merging ranked lists with RRF
      </Section>
      <p>
        Hybrid search and multi-query both leave you with <em>several</em> ranked lists. BM25 scores run from 0 to 30-ish, cosine similarities from
        0 to 1, and different queries produce differently scaled scores. Adding them up is meaningless.{' '}
        <Term tip="Reciprocal Rank Fusion (Cormack et al., 2009): score(d) = Σ over lists of 1/(k + rank of d in that list). Uses only ranks, so lists with incomparable score scales can be merged.">Reciprocal Rank Fusion</Term>{' '}
        ignores the scores and uses only <strong>ranks</strong>:
      </p>
      <Figure bare>
        <div className="not-prose rounded-2xl border border-line bg-card px-6 py-5 text-center font-mono text-lg text-ink">
          RRF(d) = Σ<sub>lists</sub> 1 / (k + rank<sub>list</sub>(d)) <span className="ml-3 text-sm text-muted">k = 60 by convention</span>
        </div>
      </Figure>
      <p>Worked example with two lists (k = 60):</p>
      <CompareTable
        caption="C is #1 in vector search but only #3 in BM25. A is #1 and #2. Agreement between lists wins, so A edges out C. D and E, each found by only one list, fall to the bottom."
        highlightCol={3}
        columns={['Doc', 'BM25 rank → 1/(60+r)', 'Vector rank → 1/(60+r)', 'RRF score', 'Final']}
        rows={[
          ['A', '1 → 0.01639', '2 → 0.01613', <strong>0.03252</strong>, '🥇 1'],
          ['C', '3 → 0.01587', '1 → 0.01639', <strong>0.03226</strong>, '🥈 2'],
          ['B', '2 → 0.01613', '4 → 0.01563', <strong>0.03175</strong>, '🥉 3'],
          ['E', '—', '3 → 0.01587', '0.01587', '4'],
          ['D', '4 → 0.01563', '—', '0.01563', '5'],
        ]}
      />
      <CodeBlock lang="python" title="weighted_rrf.py" code={C.RRF_PY} />
      <CardGrid cols={3}>
        <InfoCard icon="⚖️" title="Why k = 60?" color="blue">
          A big k flattens the curve, so being #1 vs #5 matters less and agreement across lists matters more. 60 came from the original paper and
          works well; tune it only with evals.
        </InfoCard>
        <InfoCard icon="🎚️" title="Weighted RRF" color="aqua">
          Multiply each list’s contribution by a weight (e.g. vector 1.0, BM25 0.7). Most hybrid engines (Elasticsearch, OpenSearch, Qdrant,
          Weaviate, pgvector setups) expose this.
        </InfoCard>
        <InfoCard icon="📉" title="Score fusion alternative" color="orange">
          “Convex combination”: normalise scores then blend (α·dense + (1−α)·sparse). It can beat RRF when well tuned, but it’s brittle.
        </InfoCard>
      </CardGrid>
      <Callout type="danger" title="Score normalisation pitfalls">
        <ul>
          <li>
            <strong>Min-max per query is relative.</strong> The best hit always becomes 1.0, even when it’s garbage. You can no longer tell
            “nothing relevant” from “great match”.
          </li>
          <li>
            <strong>Distributions differ.</strong> BM25 scores have a long tail; cosine scores bunch up (e.g. everything between 0.72 and 0.86).
            The same α means different things on different queries.
          </li>
          <li>
            <strong>Fusion output isn’t a relevance score.</strong> Never threshold on an RRF score to decide “is this relevant?”. Use the
            reranker score for that.
          </li>
        </ul>
      </Callout>

      <Section id="diversity" emoji="🌈">
        Diversity, dedupe &amp; expanding context
      </Section>
      <p>
        After reranking you often find that your top 8 are the same paragraph copied across 5 pages (the FAQ, the help article, two release notes,
        a blog post). That wastes the context budget and hides the <em>second</em> fact the user needed.
      </p>
      <h3>MMR: relevant, but not redundant</h3>
      <p>
        <Term tip="Maximal Marginal Relevance (Carbonell & Goldstein, 1998): pick documents one at a time, each maximising λ·relevance − (1−λ)·similarity to the already-picked set.">Maximal Marginal Relevance</Term>{' '}
        picks passages one at a time. Each pick maximises <code>λ · sim(query, doc) − (1 − λ) · max sim(doc, already picked)</code>. With λ = 1
        it’s plain relevance ranking; lower λ trades relevance for variety. λ ≈ 0.6–0.8 is a typical start.
      </p>
      <CodeBlock lang="python" title="mmr.py" code={C.MMR_PY} />
      <Callout type="tip" title="Cheaper dedupe first">
        Before MMR, drop exact and near-exact duplicates by content hash or MinHash at <em>ingest</em> time, and cap “max 2 chunks per source
        document” at query time. MMR then handles the semantic near-duplicates.
      </Callout>
      <h3>Small-to-big: search small, return big</h3>
      <p>
        Small chunks give sharp embeddings and precise matches. Big chunks give the LLM enough surrounding context to answer correctly. You don’t
        have to choose:
      </p>
      <Figure caption="Parent-document retrieval: index small child chunks that each carry a parent_id, then hand the parent section to the LLM. How chunks and parents get built is covered in the ingestion chapter.">
        <SmallToBigScene />
      </Figure>
      <CompareTable
        columns={['Pattern', 'How it works', 'Good for']}
        rows={[
          [<strong>Parent-document</strong>, 'Match child chunks → return the parent section (dedupe parents that several children point to).', 'Docs with clear sections: manuals, policies'],
          [<strong>Sentence-window</strong>, 'Index single sentences → return the hit ± N neighbouring sentences.', 'Dense prose where answers are one sentence'],
          [<strong>Auto-merging</strong>, 'If several children of one parent are hit, merge them up to the parent.', 'Hierarchical docs, long reports'],
          [<strong>Neighbour expansion</strong>, 'Return chunk i plus chunks i−1 and i+1 from the same doc.', 'Any chunking; cheapest to add'],
        ]}
      />
      <p>
        Chunk sizes and parent/child construction belong to <PostLink to="ingestion-pipelines" />. At query time your only job is to follow the{' '}
        <code>parent_id</code> and respect the token budget.
      </p>

      <Quiz
        question="Your hybrid search returns 3 copies of the same FAQ paragraph in the top 5, and users complain answers miss the second half of multi-part questions. What’s the best first fix?"
        options={[
          { text: 'Increase the first-stage k from 100 to 500', why: 'The right passages are probably already retrieved. The problem is redundancy in what you select, not recall.' },
          { text: 'Add MMR (and a per-source cap) after reranking, plus query decomposition for multi-part questions', correct: true, why: 'MMR removes near-duplicates so the budget covers different facts, and decomposition makes sure each part of the question gets its own search.' },
          { text: 'Switch to a bigger embedding model', why: 'A better embedder will still rank those identical paragraphs equally high. Duplicates aren’t an embedding-quality problem.' },
          { text: 'Lower the temperature', why: 'Generation settings can’t fix what retrieval puts in the context.' },
        ]}
      />

      <Section id="context-assembly" emoji="🧩">
        Context assembly: what the model actually sees
      </Section>
      <p>
        You’ve picked the evidence. How you <em>lay it out</em> in the prompt still changes answer quality a lot. Context assembly decides how many
        passages to include, in what order, how they’re formatted, and what gets cached.
      </p>
      <h3>How many chunks?</h3>
      <p>
        More isn’t better. Every irrelevant passage is a distraction the model can latch onto, and long contexts degrade even on modern models (
        <Term tip="The observed drop in LLM accuracy as input length grows, even well inside the context window, especially when the input includes distractors similar to the answer. Popularised by Chroma's 2025 'Context Rot' report.">context rot</Term>
        ). Practical defaults: <strong>5–10 reranked passages or 3–8k tokens</strong> for a Q&amp;A answer, more for synthesis tasks (“summarise all
        incidents this quarter”). Use a reranker score threshold rather than a fixed k, so easy questions get 3 passages and broad ones get 12.
      </p>
      <TokenBudgetBar />
      <h3>Order matters: “lost in the middle”</h3>
      <p>
        Liu et al. (2023) showed that models use information at the <strong>start and end</strong> of a long context much better than information
        in the <strong>middle</strong>. Frontier models in 2026 are far better at long context than the 2023 models in that paper, but the U-shape
        still shows up with many distractors.
      </p>
      <ChartCard title="Lost in the middle" subtitle="Multi-doc QA accuracy (%) vs position of the answer-bearing document among 20. Approximate values redrawn from Liu et al. 2023 (GPT-3.5-Turbo); closed-book baseline ≈ 56%.">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={lostInMiddle} margin={{ left: 0, right: 20, top: 10 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="pos" {...axisProps} />
            <YAxis domain={[40, 80]} {...axisProps} unit="%" />
            <Tooltip {...tooltipProps} />
            <ReferenceLine y={56.1} stroke="#c2c2c2" strokeDasharray="4 4" label={{ value: 'no documents', fill: '#666', fontSize: 11, position: 'insideBottomRight' }} />
            <Line type="monotone" dataKey="acc" name="accuracy" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
      <DocOrderStrip />
      <p>
        In practice: <strong>keep passages sorted best-first</strong> (simple, robust), or put the top two at the very start and very end
        (“sandwich” ordering) when you pass many passages. Either way, put the <strong>question after the documents</strong>. Anthropic’s
        long-context guidance reports that queries at the end can improve response quality by up to 30% on complex, multi-document inputs.
      </p>
      <h3>Format sources so they can be cited</h3>
      <CodeBlock lang="markdown" title="prompt layout: documents first, each with an id, question last" code={C.PROMPT_LAYOUT} />
      <CardGrid cols={3}>
        <InfoCard icon="🏷️" title="Stable ids" color="accent">
          Short ids (<code>doc-3</code>) are easy for the model to cite and for you to map back to URLs. Never ask the model to reproduce URLs from
          memory.
        </InfoCard>
        <InfoCard icon="📅" title="Metadata that helps reasoning" color="blue">
          Title, source and <em>updated date</em> let the model prefer the newer of two conflicting passages. Skip metadata it can’t use.
        </InfoCard>
        <InfoCard icon="🧱" title="Clear boundaries" color="aqua">
          XML-ish tags keep passages from bleeding into each other and into your instructions. They also help defend against prompt injection
          hidden in documents.
        </InfoCard>
      </CardGrid>
      <h3>Compression: fitting more evidence in fewer tokens</h3>
      <CompareTable
        columns={['Method', 'How', 'Cost', 'Risk']}
        rows={[
          [<strong>Extractive</strong>, 'Keep only sentences that score high against the query (reranker or embedding similarity per sentence).', 'Very cheap', 'Drops context that a sentence needs (“it”, “the above”)'],
          [<strong>LLM summarisation</strong>, 'A small model rewrites each passage into what’s relevant to the query.', '1 call per passage (parallel)', 'Can introduce errors; citations now point to a paraphrase'],
          [
            <strong>
              <Term tip="LLMLingua / LongLLMLingua / LLMLingua-2 (Microsoft Research): small models that delete low-information tokens from a prompt, compressing it several-fold with modest quality loss.">LLMLingua-style</Term>
            </strong>,
            'A small model drops low-information tokens. Reported 2–6× compression with modest quality loss.',
            'Small-model pass',
            'Output is telegraphic; quote-accurate citations suffer',
          ],
          [<strong>Don’t compress</strong>, 'Retrieve fewer, better passages instead (rerank + threshold).', 'Free', 'Often the best option in 2026, with cheap long context and caching'],
        ]}
      />
      <h3>Cache the stable part</h3>
      <p>
        <Term tip="Reusing the model's processed state for an identical prompt prefix across requests. Cached reads cost a fraction of normal input tokens and cut time-to-first-token.">Prompt caching</Term>{' '}
        works on <strong>prefixes</strong>: system prompt → tool definitions → … Anything identical at the start of the prompt can be cached and
        re-read at a fraction of the price. So: stable instructions and tool definitions first, behind a cache breakpoint. Retrieved documents
        usually change per question and can’t be cached, <em>except</em> in agent loops (the same documents stay in the conversation across turns)
        and in “chat with this document” apps where the whole document is the stable prefix. If the corpus is small (a few hundred pages), consider
        skipping retrieval and caching the whole thing.
      </p>

      <Section id="citations" emoji="🔗">
        Citations &amp; grounding
      </Section>
      <p>
        <Term tip="An answer is grounded when every factual claim in it is supported by the provided sources rather than by the model's memory or imagination.">Grounding</Term>{' '}
        means every claim in the answer can be traced to a passage. Citations make that visible to the user and <em>checkable</em> by your code.
        You have two options:
      </p>
      <Tabs
        tabs={[
          {
            label: '🧾 Prompted citations (any model)',
            content: (
              <p>
                Give each passage an id and instruct “cite every factual sentence like [doc-3]”. Parse the brackets afterwards. It’s simple and
                portable, but the model can cite an id that doesn’t support the claim, or invent <code>[doc-11]</code> when you only passed 8 documents.
                You must validate.
              </p>
            ),
          },
          {
            label: '🔗 Native citations (Claude)',
            content: (
              <p>
                Pass each retrieved chunk as a <code>search_result</code> content block (directly in the user message, or inside a{' '}
                <code>tool_result</code> when retrieval is a tool) with <code>citations: {'{enabled: true}'}</code>. The response text comes back split
                into blocks, each with a <code>citations</code> array of <code>search_result_location</code> objects: <code>source</code>,{' '}
                <code>title</code>, <code>cited_text</code> and the block indices. The cited text is copied from your input, so the quotes are exact
                and don’t count as output tokens. For whole documents (PDFs, text), use <code>document</code> blocks with citations enabled instead.
              </p>
            ),
          },
        ]}
      />
      <CodeBlock lang="python" title="native_citations.py — search_result blocks in, structured citations out" code={C.SEARCH_RESULT_PY} />
      <Callout type="warn" title="Citation gotchas">
        <ul>
          <li>Claude cites whole text blocks. Split a chunk into several text blocks (e.g. per paragraph) for finer-grained citations.</li>
          <li>
            Native citations can’t be combined with structured outputs (<code>output_config.format</code>) in the same request. Generate the cited
            answer first, then extract structure separately if you need it.
          </li>
          <li>
            When you send a previous answer back as <em>user</em> input (e.g. agent → agent), strip its <code>citations</code> arrays. Newer API
            versions reject cited text blocks in user messages.
          </li>
        </ul>
      </Callout>
      <h3>Verify after generating</h3>
      <Steps>
        <Step title="Structural check (free)">Every cited id exists in what you passed; every paragraph has at least one citation; no URLs that weren’t in the sources.</Step>
        <Step title="Attribution check (cheap)">
          For each sentence + its cited passage, ask “does the passage support the sentence?”. Use an NLI model or a small LLM judge (
          <code>claude-haiku-5-5</code>), batched and in parallel.
        </Step>
        <Step title="Act on failures">Drop or rewrite unsupported sentences, regenerate once with feedback, or show the answer with a “partially verified” badge. Log every failure, because it becomes an eval case.</Step>
      </Steps>
      <h3>Know when to say “I don’t know”</h3>
      <p>
        The most valuable behaviour in enterprise RAG is to <strong>abstain</strong> when the evidence is weak. Use the reranker score as your
        signal. Reranker scores are calibrated-ish relevance estimates, unlike cosine similarity, which is relative.
      </p>
      <CompareTable
        columns={['Top reranker score', 'Behaviour']}
        rows={[
          ['High (well above your threshold)', 'Answer normally with citations.'],
          ['Borderline', 'Answer cautiously, say which part is uncertain, or ask a clarifying question.'],
          ['Below threshold', 'Don’t call the generator with junk. Say what you searched for and couldn’t find, and offer a human or a link.'],
        ]}
        caption="Tune the thresholds on your golden set: plot answer accuracy vs top score and pick the knee. Re-tune when you change rerankers."
      />

      <Quiz
        question="Users report that the bot confidently answers questions your docs don’t cover. Which change addresses this most directly?"
        options={[
          { text: 'Increase k so the model always has more context', why: 'More weakly related context makes confident wrong answers more likely, not less.' },
          { text: 'Abstain when the top reranker score is below a tuned threshold, and instruct the model to say so when sources don’t answer', correct: true, why: 'A retrieval-side confidence signal and an explicit permission to say “not found” together stop the model from filling gaps from memory.' },
          { text: 'Min-max normalise the vector scores and threshold at 0.8', why: 'Min-max makes the best hit 1.0 on every query, including queries with nothing relevant, so the threshold never triggers.' },
          { text: 'Switch the generator to a bigger model', why: 'Bigger models hallucinate less but still answer from parametric memory when given no evidence and no permission to abstain.' },
        ]}
      />

      <Section id="agentic-retrieval" emoji="🤖">
        Agentic retrieval: let the model drive the search
      </Section>
      <p>
        Everything so far is a <strong>fixed pipeline</strong>: one question, one retrieval pass, one answer. In{' '}
        <Term tip="Retrieval where an LLM agent decides when to search, what to search for, which tool to use, whether results are good enough, and when to stop, rather than a fixed retrieve-then-generate pipeline.">agentic retrieval</Term>{' '}
        retrieval becomes a <em>tool</em> the agent calls as often as it needs. It can rephrase after a bad result, follow a lead into a second
        document, or combine keyword search, file reads and vector search. You trade latency and cost for the ability to answer multi-hop and
        open-ended questions.
      </p>
      <AgenticSearchFlow />
      <CodeBlock lang="json" title="a search tool designed for agents (strict schema, guidance in the description)" code={C.SEARCH_TOOL_JSON} />
      <h3>Research patterns you’ll see named</h3>
      <CompareTable
        columns={['Pattern', 'Idea', 'Production takeaway']}
        rows={[
          [<strong>Self-RAG</strong>, 'Model trained to decide when to retrieve and to critique its own output with reflection tokens (Asai et al., 2023).', 'Teaches the principle: retrieve on demand and grade relevance and support. Today you get this with prompting plus tools.'],
          [<strong>Corrective RAG (CRAG)</strong>, 'A lightweight evaluator grades retrieved docs as correct / ambiguous / incorrect. Bad → rewrite and fall back to web search; good → refine into key strips (Yan et al., 2024).', 'Add a “grade the evidence” step with a fallback route instead of generating from junk.'],
          [<strong>Adaptive-RAG</strong>, 'A classifier routes by query complexity: no retrieval / single-step / multi-step (Jeong et al., 2024).', 'Don’t run your expensive agent loop for easy questions. Route by difficulty.'],
          [<strong>Iterative / multi-hop</strong>, 'Retrieve → reason → retrieve again with what you learned (IRCoT, ReAct-style loops).', 'Exactly what a tool-using agent does natively.'],
        ]}
      />
      <h3>Just-in-time search vs pre-indexed vectors</h3>
      <p>
        Coding agents like Claude Code mostly <strong>don’t use a vector index</strong> for code. They search the way you would, with{' '}
        <code>glob</code> to find files by name, <code>grep</code> to find exact strings, and file reads to load the whole function. Anthropic
        describes this as <em>just-in-time</em> context: keep lightweight references (paths, queries, links) and load data when needed, rather than
        pre-loading everything.
      </p>
      <CompareTable
        highlightCol={0}
        columns={['', 'Agentic search (grep / glob / read)', 'Pre-indexed vectors (+ BM25)']}
        rows={[
          ['Freshness', '✅ Always current: reads the live files', '⚠️ Stale until re-indexed'],
          ['Exact identifiers', '✅ Perfect for error codes, function names', '⚠️ Embeddings blur exact strings (BM25 helps)'],
          ['Fuzzy / conceptual questions', '⚠️ Needs good guesses at keywords', '✅ Finds paraphrases and synonyms'],
          ['Corpus size', '⚠️ Fine for a repo; impractical for 10M docs', '✅ Scales to billions of chunks'],
          ['Latency per answer', '⚠️ Many tool calls, seconds to minutes', '✅ One retrieval, ~100s of ms'],
          ['Infrastructure', '✅ None: just tools', '⚠️ Ingestion, embeddings, index, sync'],
          ['Permissions', '✅ Inherits filesystem / API permissions', '⚠️ Must replicate ACLs into the index'],
        ]}
        caption="Most mature systems combine them: pre-indexed hybrid search exposed as one tool among grep, SQL, web search and file reads."
      />
      <h3>When to stop searching</h3>
      <CardGrid cols={3}>
        <InfoCard icon="🧮" title="Hard budgets" color="red">
          Max tool calls (e.g. 8), max tokens of retrieved text, wall-clock timeout. Enforce them in <em>your</em> loop, not only in the prompt.
        </InfoCard>
        <InfoCard icon="📋" title="Evidence checklist" color="green">
          Tell the agent to list what it needs to know first, then stop when each item has a cited source.
        </InfoCard>
        <InfoCard icon="🔁" title="Diminishing returns" color="orange">
          Two searches in a row returning nothing new? Stop and answer with what you have, or say what’s missing.
        </InfoCard>
      </CardGrid>
      <Callout type="note" title="Where to read more">
        Agent loops, tool design and multi-agent research systems are covered in <PostLink to="agent-patterns" />, <PostLink to="tools-and-mcp" />{' '}
        and <PostLink to="multi-agent-systems" />. Remembering facts about the <em>user</em> across sessions is the next chapter,{' '}
        <PostLink to="agent-memory" />.
      </Callout>

      <Section id="measuring" emoji="📏">
        Measuring retrieval (or you’re just guessing)
      </Section>
      <p>
        Every knob in this chapter (k, λ, RRF weights, reranker choice, thresholds, chunk size) should be set by measurement. You need two kinds of
        evaluation: <strong>retrieval metrics</strong> (did we find the right passages?) and <strong>generation metrics</strong> (did the answer use
        them faithfully?). Measure retrieval separately; otherwise you can’t tell which half broke.
      </p>
      <h3>Step 1: build a golden set</h3>
      <Steps>
        <Step title="Collect real questions">
          Pull 100–300 from logs, support tickets and subject-matter experts. Include ugly ones: typos, follow-ups, questions with <em>no</em>{' '}
          answer in the corpus.
        </Step>
        <Step title="Label relevant chunks">
          For each question, mark which chunk ids (or doc ids plus a quote) answer it. Graded labels (0–3) enable nDCG. Label at the doc/quote level
          so labels survive re-chunking.
        </Step>
        <Step title="Bootstrap with synthetic questions">
          Have an LLM write questions from sampled chunks. It’s fast coverage, but force different wording from the chunk and have humans review a
          sample. Synthetic questions are easier than real ones.
        </Step>
        <Step title="Version it and grow it">Every production failure you find becomes a new golden case. Keep a held-out slice you never tune on.</Step>
      </Steps>
      <CodeBlock lang="python" title="synthetic_golden.py" code={C.SYNTH_PY} />
      <h3>Step 2: the metrics, with one worked example</h3>
      <p>
        Say the system returned <code>[d7, d2, d9, d4, d1]</code>, and the truly relevant set is <code>{'{d2, d4, d8}'}</code>:
      </p>
      <CompareTable
        columns={['Metric', 'Question it answers', 'Formula', 'Example (k = 5)']}
        rows={[
          [<><Term tip="Fraction of all relevant items that appear in the top k results.">Recall@k</Term></>, 'Did we find the evidence at all?', '|relevant ∩ top-k| / |relevant|', '2/3 = 0.67'],
          [<><Term tip="Fraction of the top k results that are relevant.">Precision@k</Term></>, 'How much junk is in the top k?', '|relevant ∩ top-k| / k', '2/5 = 0.40'],
          [<><Term tip="1 if at least one relevant item is in the top k, else 0. Averaged over queries it's the hit rate.">Hit rate@k</Term></>, 'Did at least one good passage make it?', '1 if any relevant in top-k', '1'],
          [<><Term tip="Mean Reciprocal Rank: average over queries of 1/(rank of the first relevant result).">MRR</Term></>, 'How high is the first good result?', '1 / rank of first relevant', '1/2 = 0.50'],
          [<><Term tip="Normalised Discounted Cumulative Gain: rewards relevant items near the top (log discount), supports graded relevance, normalised by the ideal ranking.">nDCG@k</Term></>, 'Is the whole ranking good, best on top?', 'DCG / ideal DCG, log₂ position discount', '≈ 0.50'],
        ]}
        caption="Recall@k of the FIRST stage (k = 100–200) is the ceiling for everything downstream. Precision and MRR/nDCG of the FINAL selection are what the LLM feels."
      />
      <CodeBlock lang="python" title="eval_retrieval.py — recall@k, precision@k, hit rate, MRR, nDCG on a golden set" code={C.EVAL_PY} />
      <h3>Step 3: generation-side metrics</h3>
      <CardGrid cols={4}>
        <InfoCard icon="🧷" title="Faithfulness" color="green">
          Are the answer’s claims supported by the retrieved context? (Hallucination detector.)
        </InfoCard>
        <InfoCard icon="🎯" title="Answer relevance" color="blue">
          Does the answer actually address the question asked?
        </InfoCard>
        <InfoCard icon="🧹" title="Context precision" color="aqua">
          Were the relevant passages ranked above the irrelevant ones in what we sent?
        </InfoCard>
        <InfoCard icon="🧺" title="Context recall" color="orange">
          Does the retrieved context contain everything a reference answer needs?
        </InfoCard>
      </CardGrid>
      <p>
        These four come from <a href="https://docs.ragas.io/" target="_blank" rel="noreferrer">RAGAS</a> and are computed with an LLM judge.
        Similar metrics exist in DeepEval, TruLens, Arize Phoenix and LangSmith. Treat the judge as a model you must validate: spot-check its
        verdicts against human labels before trusting a dashboard. The broader eval workflow is covered in <PostLink to="evaluation" />.
      </p>
      <h3>Step 4: ablations, one knob at a time</h3>
      <ChartCard title="Ablation on a golden set" subtitle="Illustrative numbers showing the typical shape: hybrid lifts recall, the reranker lifts MRR the most, MMR mostly helps multi-part answers (not captured by these metrics).">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={ablation} margin={{ left: 0, right: 10, top: 10 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="cfg" {...axisProps} interval={0} tick={{ fill: '#666', fontSize: 11 }} />
            <YAxis domain={[0, 100]} {...axisProps} unit="%" />
            <Tooltip {...tooltipProps} />
            <Legend {...legendProps} />
            <Bar dataKey="recall" name="Recall@10" fill={SERIES[0]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="mrr" name="MRR" fill={SERIES[1]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <Callout type="pro" title="Online signals once you ship">
        <ul>
          <li>
            <strong>Abstain rate</strong> and <strong>top-reranker-score distribution</strong> over time. A drift down means content gaps or a broken
            index.
          </li>
          <li>
            <strong>Citation click-through</strong>, thumbs up/down, “that’s wrong” replies, follow-up rephrasings (a user who re-asks didn’t get an
            answer).
          </li>
          <li>
            <strong>Zero-result and filter-fallback rates</strong>, and per-stage latency (p50/p95).
          </li>
          <li>Log query → plan → candidate ids → reranked ids → final ids → answer → citations for every request. That log is your next golden set.</li>
        </ul>
      </Callout>

      <Section id="caching" emoji="💾">
        Caching: speed without serving stale answers
      </Section>
      <CompareTable
        columns={['Cache', 'Key → value', 'Saves', 'Staleness risk']}
        rows={[
          [<strong>Embedding cache</strong>, 'hash(text + model) → vector', 'Re-embedding unchanged chunks at ingest; repeated queries', 'None, if the model name is in the key'],
          [<strong>Retrieval cache</strong>, 'normalised query + filters + index version → ids', 'Search + rerank latency', 'Low: bump index version on re-index'],
          [
            <strong>
              <Term tip="A cache keyed by query meaning: embed the incoming question, look up the nearest previously answered question, and reuse its answer if similarity is above a threshold.">Semantic cache</Term>
            </strong>,
            'query embedding ≈ past query → answer',
            'The entire LLM call',
            'High: wrong-but-similar matches, outdated answers, ACL leaks',
          ],
          [<strong>Prompt cache</strong>, 'identical prompt prefix → model state', 'Input cost + time-to-first-token', 'None (exact match only)'],
        ]}
      />
      <CodeBlock lang="python" title="semantic_cache.py — the guard rails matter more than the cache" code={C.SEMANTIC_CACHE_PY} />
      <Callout type="danger" title="Semantic cache traps">
        <ul>
          <li>
            “How do I reset my <em>password</em>?” and “How do I reset my <em>MFA</em>?” are close in embedding space and have different answers.
            Use a very high threshold, and prefer caching only curated FAQ answers.
          </li>
          <li>
            Scope the cache by <strong>tenant and permissions</strong>. Otherwise one user’s answer, built from documents only they can see, leaks
            to another user.
          </li>
          <li>Invalidate on source change (store source ids with each entry) and on re-index. Add a TTL anyway.</li>
        </ul>
      </Callout>

      <Section id="full-example" emoji="💻">
        Putting it together: a retrieval service
      </Section>
      <p>
        Here is the whole query-time pipeline as one function: rewrite → hybrid retrieve with ACL filters → RRF → rerank → abstain check → MMR →
        budgeted assembly with ids. It reuses <code>plan_query</code>, <code>weighted_rrf</code> and <code>mmr</code> from above.{' '}
        <code>HybridStore</code> is whatever wraps your BM25 + vector backend (see <PostLink to="vector-search" />).
      </p>
      <CodeBlock lang="python" title="retrieval_service.py" code={C.SERVICE_PY} highlight={[39, 56, 60, 61, 65, 66, 71]} />
      <StatRow
        stats={[
          { value: '100', label: 'first-stage candidates', hint: 'recall ceiling' },
          { value: '20', label: 'kept after rerank', hint: 'precision' },
          { value: '≤ 8', label: 'passages in the prompt', hint: 'and ≤ 6k tokens' },
          { value: '1', label: 'threshold to abstain', hint: 'tuned on evals' },
        ]}
      />
      <Reveal title="Production hardening checklist for this function">
        <ul>
          <li>Use async clients (or a thread pool) for the embed and rerank calls; they block the event loop as written.</li>
          <li>Timeouts plus fallbacks per stage: if the reranker times out, use the RRF order; if the rewrite fails, search with the raw question.</li>
          <li>
            Precise token counting via the <code>count_tokens</code> endpoint (or a local tokenizer) instead of <code>len // 4</code>.
          </li>
          <li>Return the plan and every intermediate id list in debug mode. You’ll need them for every bug report.</li>
          <li>Pass the chunks to the generator as <code>search_result</code> blocks to get native citations.</li>
        </ul>
      </Reveal>

      <Quiz
        question="You add a reranker and MRR jumps, but recall@100 of the first stage is only 70%. What’s the ceiling problem?"
        options={[
          { text: 'None: the reranker will find the missing 30%', why: 'A reranker only reorders what it’s given. It can’t surface passages the first stage never returned.' },
          { text: 'For ~30% of questions the evidence never reaches the reranker, so you need to improve first-stage recall (hybrid, query expansion, better chunking/embeddings)', correct: true, why: 'First-stage recall caps the whole pipeline. Fix the funnel’s mouth before polishing its tip.' },
          { text: 'MRR is the wrong metric, so ignore it', why: 'MRR is fine. It just measures something different (rank of the first hit) from recall.' },
          { text: 'Increase the final k from 8 to 30', why: 'That adds noise to the prompt and still can’t include passages that were never retrieved.' },
        ]}
      />

      <Section id="production-checklist" emoji="✅">
        Production checklist
      </Section>
      <BestPractices
        title="Retrieval in production"
        groups={[
          {
            label: 'Query handling',
            icon: '✍️',
            items: [
              { level: 'must', title: 'Rewrite follow-ups into standalone queries', detail: <>Use a small fast model (<code>claude-haiku-5-5</code>) with structured output; feed it the last ~3 turns only.</> },
              { level: 'do', title: 'Fold rewrite, expansion, filters and routing into one call', detail: 'One structured-output call returns standalone query, 2–3 variants, sub-questions, whitelisted filters and a route. That’s one round-trip, not four.' },
              { level: 'do', title: 'Skip retrieval when it isn’t needed', detail: 'Route chit-chat, maths and pure rephrasing to “no retrieval”. You save latency and avoid distracting context.' },
              { level: 'avoid', title: 'Trusting LLM-extracted filters blindly', detail: 'Whitelist keys and values, validate types, and fall back to unfiltered search on zero results.' },
            ],
          },
          {
            label: 'Retrieval',
            icon: '🔎',
            items: [
              { level: 'must', title: 'Enforce permissions inside the search', detail: 'ACL / tenant filters are applied as index filters on every query, never by post-filtering the LLM’s output.' },
              { level: 'must', title: 'Use hybrid search (BM25 + vectors) fused with RRF', detail: 'Keyword search catches ids, codes and names that embeddings blur. RRF needs no score calibration.' },
              { level: 'do', title: 'Retrieve wide in stage one', detail: 'Top 50–200 candidates, tuned so first-stage recall@k ≥ ~90–95% on your golden set.' },
              { level: 'avoid', title: 'Adding raw BM25 and cosine scores, or thresholding on fused scores', detail: 'The scales are incomparable and min-max normalisation hides “nothing relevant”.' },
            ],
          },
          {
            label: 'Reranking & selection',
            icon: '🥇',
            items: [
              { level: 'must', title: 'Rerank before you generate', detail: <>A cross-encoder (<code>rerank-v5.0-fast</code>, <code>rerank-3-lite</code>, <code>bge-reranker-v2-m3</code>…) on ~100 candidates, keeping ~20. Biggest precision win per ms.</> },
              { level: 'do', title: 'Rerank against the rewritten query, with titles in the passage text', detail: 'The reranker can’t use metadata it doesn’t see or resolve pronouns it isn’t given.' },
              { level: 'do', title: 'Diversify with MMR and a per-source cap', detail: 'λ ≈ 0.7, max 2 chunks per document; expand hits to parent sections when answers need surrounding context.' },
              { level: 'avoid', title: 'Using a general LLM as the default reranker', detail: 'It’s slower and costlier, and often no better. Keep LLM listwise reranking for tiny shortlists that need reasoning.' },
            ],
          },
          {
            label: 'Context assembly',
            icon: '🧩',
            items: [
              { level: 'must', title: 'Give retrieval a fixed token budget', detail: 'E.g. ≤ 8 passages / ≤ 6k tokens for Q&A. Use a score threshold instead of a fixed k.' },
              { level: 'do', title: 'Documents first, question last, best passages at the edges', detail: 'Tag each passage with id, title, source and date. Keep the order best-first, or put the top 2 at start and end.' },
              { level: 'do', title: 'Cache the stable prefix', detail: 'System prompt and tool definitions go behind a cache breakpoint; in agent loops, retrieved docs already in history get cached too.' },
            ],
          },
          {
            label: 'Citations & grounding',
            icon: '🔗',
            items: [
              { level: 'must', title: 'Abstain when evidence is weak', detail: 'Below the tuned top-reranker-score threshold, don’t generate. Say what was searched and offer an escalation path.' },
              { level: 'do', title: 'Use native citations where available', detail: <>Claude <code>search_result</code> blocks with <code>citations.enabled</code> return exact <code>cited_text</code> plus source; prompted <code>[doc-n]</code> ids work anywhere but must be validated.</> },
              { level: 'do', title: 'Verify citations post-hoc', detail: 'Check that ids exist, then run a cheap NLI / small-LLM support check per sentence; log failures as eval cases.' },
            ],
          },
          {
            label: 'Evaluation',
            icon: '📏',
            items: [
              { level: 'must', title: 'Maintain a versioned golden set with no-answer cases', detail: '100–300 real questions labelled with relevant doc ids/quotes, plus reviewed synthetic ones; grow it from production failures.' },
              { level: 'must', title: 'Measure retrieval separately from generation', detail: 'Recall@k (stage 1), MRR/nDCG (final), then faithfulness and context precision/recall with a validated LLM judge.' },
              { level: 'do', title: 'Ablate one knob at a time', detail: 'k, RRF weights, reranker, λ, thresholds, rewrite on/off. Same golden set, same seed, recorded in a results table.' },
            ],
          },
          {
            label: 'Latency & cost',
            icon: '⏱️',
            items: [
              { level: 'do', title: 'Parallelise searches; set per-stage timeouts with fallbacks', detail: 'Reranker timeout → RRF order; rewrite failure → raw query. Track p50/p95 per stage.' },
              { level: 'do', title: 'Use agentic retrieval only where it pays', detail: 'Route easy questions to the one-shot pipeline; give agents hard budgets (tool calls, tokens, wall clock).' },
              { level: 'avoid', title: 'Semantic caches without guard rails', detail: 'Use a very high similarity threshold, scope by tenant and ACL, invalidate on source change and re-index, and add a TTL.' },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'Query time is a funnel: transform the query → retrieve wide (hybrid, filtered) → fuse with RRF → rerank → select/diversify → assemble → generate with citations → verify.',
          'Rewrite follow-ups into standalone queries. Add multi-query, HyDE, step-back, decomposition or self-query filters only when evals show the matching failure.',
          'Bi-encoders (embeddings) are fast but lossy; cross-encoders (rerankers) read query and passage together and are the biggest precision win.',
          'RRF merges lists by rank (Σ 1/(60 + rank)), so incomparable scores never have to be normalised. Never threshold on fused scores.',
          'MMR and per-source caps remove redundancy; small-to-big retrieval matches small chunks and returns their parent sections.',
          'Assemble on a token budget: documents first with ids and dates, question last, best evidence at the edges, stable prefix cached.',
          'Ground answers with citations (Claude search_result blocks give exact cited_text), verify them, and abstain below a tuned reranker-score threshold.',
          'Agentic retrieval turns search into tools the model calls iteratively. Grep/glob/read is just-in-time and always fresh; vectors scale and handle fuzzy queries. Combine them, with budgets.',
          'Measure: a golden set, recall@k for stage one, MRR/nDCG for the final ranking, faithfulness and context precision/recall for generation, and ablations one knob at a time.',
        ]}
      />

      <Section id="further-reading" emoji="📚">
        Further reading
      </Section>
      <ul>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/search-results" target="_blank" rel="noreferrer">
            Claude docs: Search results (search_result blocks with citations)
          </a>{' '}
          ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/citations" target="_blank" rel="noreferrer">
            Citations
          </a>{' '}
          ·{' '}
          <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching" target="_blank" rel="noreferrer">
            Prompt caching
          </a>{' '}
          <Badge>docs</Badge>
        </li>
        <li>
          <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/long-context-tips" target="_blank" rel="noreferrer">
            Claude docs: Long context prompting tips (documents first, query last)
          </a>
        </li>
        <li>
          <a href="https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents" target="_blank" rel="noreferrer">
            Anthropic: Effective context engineering for AI agents (just-in-time retrieval, 2025)
          </a>{' '}
          ·{' '}
          <a href="https://www.anthropic.com/news/contextual-retrieval" target="_blank" rel="noreferrer">
            Contextual Retrieval (2024)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2307.03172" target="_blank" rel="noreferrer">
            Liu et al.: Lost in the Middle (2023)
          </a>{' '}
          ·{' '}
          <a href="https://research.trychroma.com/context-rot" target="_blank" rel="noreferrer">
            Chroma: Context Rot (2025)
          </a>
        </li>
        <li>
          <a href="https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf" target="_blank" rel="noreferrer">
            Cormack et al.: Reciprocal Rank Fusion (SIGIR 2009)
          </a>{' '}
          ·{' '}
          <a href="https://www.cs.cmu.edu/~jgc/publication/The_Use_MMR_Diversity_Based_LTMIR_1998.pdf" target="_blank" rel="noreferrer">
            Carbonell &amp; Goldstein: MMR (1998)
          </a>
        </li>
        <li>
          Query transformation:{' '}
          <a href="https://arxiv.org/abs/2212.10496" target="_blank" rel="noreferrer">
            HyDE
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2310.06117" target="_blank" rel="noreferrer">
            Step-back prompting
          </a>{' '}
          · Agentic RAG:{' '}
          <a href="https://arxiv.org/abs/2310.11511" target="_blank" rel="noreferrer">
            Self-RAG
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2401.15884" target="_blank" rel="noreferrer">
            CRAG
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2403.14403" target="_blank" rel="noreferrer">
            Adaptive-RAG
          </a>
        </li>
        <li>
          Rerankers:{' '}
          <a href="https://docs.cohere.com/docs/rerank-overview" target="_blank" rel="noreferrer">
            Cohere Rerank
          </a>{' '}
          ·{' '}
          <a href="https://docs.voyageai.com/docs/reranker" target="_blank" rel="noreferrer">
            Voyage rerankers
          </a>{' '}
          ·{' '}
          <a href="https://jina.ai/models/jina-reranker-v3/" target="_blank" rel="noreferrer">
            Jina Reranker v3
          </a>{' '}
          ·{' '}
          <a href="https://huggingface.co/BAAI/bge-reranker-v2-m3" target="_blank" rel="noreferrer">
            bge-reranker-v2-m3
          </a>{' '}
          ·{' '}
          <a href="https://huggingface.co/mixedbread-ai/mxbai-rerank-large-v2" target="_blank" rel="noreferrer">
            mxbai-rerank-large-v2
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2304.09542" target="_blank" rel="noreferrer">
            RankGPT (LLM listwise reranking)
          </a>
        </li>
        <li>
          <a href="https://www.mongodb.com/company/blog/technical/case-against-llms-as-rerankers" target="_blank" rel="noreferrer">
            MongoDB/Voyage: The case against LLMs as rerankers (2025, vendor study)
          </a>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2403.12968" target="_blank" rel="noreferrer">
            LLMLingua-2: prompt compression
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2004.12832" target="_blank" rel="noreferrer">
            ColBERT: late interaction
          </a>
        </li>
        <li>
          <a href="https://docs.ragas.io/" target="_blank" rel="noreferrer">
            RAGAS docs (faithfulness, context precision/recall)
          </a>{' '}
          ·{' '}
          <a href="https://arxiv.org/abs/2309.15217" target="_blank" rel="noreferrer">
            RAGAS paper
          </a>
        </li>
      </ul>

      <p>
        Next up: retrieval finds facts in <em>documents</em>. Now let’s give agents memory of <em>users and their own past work</em>. 👉{' '}
        <PostLink to="agent-memory" />
      </p>
    </>
  )
}
