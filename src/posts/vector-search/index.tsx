import type { ReactNode } from 'react'
import {
  Badge,
  BestPractices,
  Callout,
  CardGrid,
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
  Section,
  StatRow,
  Step,
  Steps,
  Tabs,
  Term,
} from '@/kit'
import * as C from './code'
import { BruteForceChart, FilterRecallChart, MatryoshkaChart, MemoryChart, TradeoffChart } from './charts'
import { ContrastiveScene, FilterFlow, HnswFlow } from './scenes'
import { IvfExplorer, MaxSimGrid, PqDiagram, SemanticSpace } from './widgets'

const ext = { target: '_blank', rel: 'noreferrer' } as const
/** JetBrains Mono turns <=> into a ⟺ ligature — confusing for SQL operators, so switch ligatures off. */
const noLig = { fontVariantLigatures: 'none' } as const
const NoLig = ({ children }: { children: ReactNode }) => <div style={noLig}>{children}</div>

export default function Post() {
  return (
    <>
      <Lead>
        Every RAG system and most agent memories come down to one question, asked millions of times a day: <em>“which stored vectors are closest to
        this one?”</em> This chapter goes under the hood: what embeddings actually are, how they’re trained, how to pick a model, the maths of
        similarity, the index structures (HNSW, IVF, PQ, DiskANN) that make search fast, quantization, filtering, hybrid search, which database to
        choose, and how to run it all in production without silently losing recall.
      </Lead>
      <p>
        You’ve met embeddings and vector databases briefly in <PostLink to="memory-and-rag" />, and seen where they sit in the pipeline in{' '}
        <PostLink to="rag-fundamentals" />. How documents get chunked and embedded is in <PostLink to="ingestion-pipelines" />. Here we zoom in on the
        search engine itself.
      </p>
      <StatRow
        stats={[
          { value: '1,024', label: 'typical dimensions', hint: 'numbers per vector' },
          { value: '4 KB', label: 'per float32 vector', hint: '1,024 × 4 bytes' },
          { value: '~41 GB', label: 'for 10M vectors', hint: 'before any index' },
          { value: '1–10 ms', label: 'ANN query time', hint: 'vs seconds brute force' },
        ]}
      />

      <Section id="embeddings-math" emoji="🧭">
        Embeddings: from intuition to maths
      </Section>
      <p>
        An <Term tip="A fixed-length list of numbers that represents the meaning of a piece of text (or image, audio…), produced by an embedding model so that similar meanings get nearby vectors.">embedding</Term>{' '}
        is a list of numbers, say 1,024 of them, that pins a piece of text to a point in space. Each number is one <strong>dimension</strong>. You
        can’t picture 1,024 dimensions, but you don’t need to: everything you know about points and arrows on paper still works. Two texts that mean
        similar things point in similar directions.
      </p>
      <Callout type="eli5">
        Imagine describing every sentence with 1,024 sliders: “how much is this about money?”, “how angry is it?”, “is it about code?”… Real
        dimensions aren’t that tidy or human-readable, but the idea is the same: a sentence becomes a position on all the sliders at once, and similar
        sentences have similar slider settings.
      </Callout>
      <SemanticSpace />
      <p>
        Mathematically, a vector <code>v = [v₁, v₂, …, v_d]</code> has a <strong>direction</strong> and a <strong>length</strong> (its{' '}
        <Term tip="The length of a vector: the square root of the sum of its squared components, ‖v‖ = √(v₁² + … + v_d²).">norm</Term>{' '}
        <code>‖v‖</code>). For meaning, direction is what counts. Length often encodes things like how long or “confident” the input was, which is
        mostly noise for retrieval. That’s why the toy above changes its answer when you switch metrics, and why it stops changing once you normalise.
      </p>

      <h3>How embedding models learn: contrastive training</h3>
      <p>
        Embedding models are usually transformer encoders (or decoder LLMs adapted as encoders) that read the text and pool the hidden states into
        one vector. They are trained with <Term tip="Training that shows the model pairs that should be similar (query + relevant passage) and pairs that shouldn't, and adjusts it so positives score higher than negatives. The usual loss is InfoNCE.">contrastive learning</Term>:
        show the model millions of (query, relevant passage) pairs and push its vectors so the true pair scores higher than every other passage in
        the batch.
      </p>
      <Figure caption="Contrastive learning: the matching passage is pulled closer; others in the batch are pushed away. ‘Hard negatives’ (look relevant, aren’t) teach the finest distinctions.">
        <ContrastiveScene />
      </Figure>
      <Reveal title="The loss function, for the curious (InfoNCE)">
        <p>
          For a query <code>q</code>, its positive passage <code>p⁺</code> and the other passages in the batch <code>pⱼ</code>, the model minimises:
        </p>
        <CodeBlock lang="text" code={`loss = -log(  exp(sim(q, p⁺) / τ)  /  Σⱼ exp(sim(q, pⱼ) / τ)  )`} />
        <p>
          It’s just softmax cross-entropy where the “correct class” is the true passage. <code>τ</code> (temperature) sharpens the distribution.
          Bigger batches = more negatives = better embeddings, which is why labs train with huge batches, mined hard negatives, and often a final
          stage of synthetic LLM-generated query/passage pairs.
        </p>
      </Reveal>
      <Callout type="info" title="Why this matters to you">
        A model only knows the notion of “similar” it was trained on. General web-trained models can be weak on your jargon (legal clauses, part
        numbers, internal codenames). That’s the reason for domain models (code, law, finance), fine-tuning, and hybrid search later in this chapter.
      </Callout>

      <Section id="choosing-a-model" emoji="🧪">
        Choosing an embedding model (late 2026)
      </Section>
      <CompareTable
        columns={['Model', 'Dims (default → shrinkable)', 'Notable', 'Access']}
        rows={[
          [<strong>Voyage 4 family</strong>, '1024 (2048 / 512 / 256)', <>voyage-4-large, -4, -4-lite share <em>one</em> vector space; 32K context; domain models (code, law, finance)</>, 'API (MongoDB) + open voyage-4-nano'],
          [<strong>OpenAI text-embedding-3-large / -small</strong>, '3072 / 1536 (any via dimensions)', 'Ubiquitous, cheap; no query/document input type; dated (Jan 2024) but still a fine baseline', 'API'],
          [<strong>Cohere embed-v4.0</strong>, '1536 (1024 / 512 / 256)', '~128K context, text + images in one space, int8/binary output built in, 100+ languages', 'API, Bedrock, Azure, OCI'],
          [<strong>Google gemini-embedding-2</strong>, '3072 (1536 / 768 …)', 'Natively multimodal: text, image, video, audio, PDFs in one space', 'Gemini API, Vertex AI'],
          [<strong>Qwen3-Embedding (0.6B / 4B / 8B)</strong>, 'up to 4096 (MRL)', 'Apache-2.0, top of open-weight MTEB boards, instruction-aware, multilingual', 'Open weights'],
          [<strong>BGE-M3, nomic-embed, EmbeddingGemma, jina-embeddings</strong>, '768–1024', 'Small, self-hostable; BGE-M3 emits dense + sparse + multi-vector at once', 'Open weights'],
        ]}
        caption="Names and dimension options verified against vendor docs (Dec 2026). Prices and rankings move monthly — re-check before choosing."
      />
      <Callout type="warn" title="How to read the MTEB leaderboard (and how not to)">
        <p>
          The <a href="https://huggingface.co/spaces/mteb/leaderboard" {...ext}>MTEB leaderboard</a> averages scores over dozens of tasks
          (retrieval, clustering, classification, STS…) in many languages. It’s the best public starting point, but:
        </p>
        <ul>
          <li>
            <strong>Look at the Retrieval column</strong>, not the overall average: clustering scores don’t help your RAG.
          </li>
          <li>
            <strong>Results are mostly self-reported</strong> and some models have trained on data overlapping the benchmarks. Top-ranked ≠ best on
            your data.
          </li>
          <li>Ranking gaps of 1–2 points are usually noise. Latency, price, context length, licence and hosting often matter more.</li>
          <li>
            <strong>The only benchmark that counts is yours</strong>: 100–500 real queries with known-relevant chunks, scored by recall@k (see{' '}
            <PostLink to="retrieval-and-reranking" /> and <PostLink to="evaluation" />).
          </li>
        </ul>
      </Callout>

      <h3>Asymmetric inputs: queries aren’t documents</h3>
      <p>
        A query (“refund window EU?”) looks nothing like the passage that answers it. Many models are trained{' '}
        <Term tip="The model treats queries and documents differently (via an input_type flag or an instruction prefix), because short questions and long passages have different shapes.">asymmetrically</Term>{' '}
        and want to know which one they’re looking at: Voyage <code>input_type="query" | "document"</code>, Cohere{' '}
        <code>"search_query" | "search_document"</code>, Gemini task types, Qwen3/E5-style instruction prefixes. Forgetting this costs real recall.
      </p>
      <CodeTabs tabs={C.EMBED_TABS} />

      <h3>Matryoshka embeddings: shrink without re-embedding</h3>
      <p>
        <Term tip="Matryoshka Representation Learning: training so that the first d numbers of a vector are themselves a good, smaller embedding. You can truncate 2,048 → 256 dims and keep most of the quality.">Matryoshka embeddings</Term>{' '}
        are trained so the <em>first</em> N numbers form a good embedding on their own, like nested dolls. Cut a 2,048-dim vector to 512 and you
        store 4× less while keeping most of the quality. Most current API models support it via an <code>output_dimension</code> /{' '}
        <code>dimensions</code> parameter.
      </p>
      <MatryoshkaChart />
      <CodeBlock lang="python" title="truncate + re-normalise" code={C.MATRYOSHKA_PY} />

      <CardGrid cols={2}>
        <InfoCard icon="🌍" title="Multilingual" color="blue">
          Modern models map “refund” and “Rückerstattung” near each other, so one index can serve many languages (cross-lingual retrieval). Test
          your low-resource languages explicitly: quality is uneven, and keyword search needs per-language analysers.
        </InfoCard>
        <InfoCard icon="🖼️" title="Multimodal" color="pink">
          Cohere embed-v4, gemini-embedding-2, voyage-multimodal and open models like jina/ColQwen put images (screenshots, slides, scanned PDF
          pages) in the same space as text, so a text query can retrieve a chart without OCR.
        </InfoCard>
      </CardGrid>

      <Section id="similarity" emoji="📐">
        Similarity metrics: cosine, dot, L2
      </Section>
      <CompareTable
        columns={['Metric', 'Formula', 'Range / meaning', 'Use when']}
        rows={[
          [<strong>Cosine similarity</strong>, <code>a·b / (‖a‖‖b‖)</code>, '−1…1, higher = closer; ignores length', 'The default for text embeddings'],
          [<strong>Dot product</strong>, <code>Σ aᵢbᵢ</code>, 'unbounded; rewards long vectors', 'Model docs say so, or vectors are already unit length (then = cosine, and cheapest)'],
          [<strong>Euclidean (L2)</strong>, <code>√Σ(aᵢ − bᵢ)²</code>, '0…∞, lower = closer', 'Image/vision features, some classic ANN libraries; = cosine ranking if normalised'],
          [<strong>Hamming</strong>, 'count of differing bits', '0…d, lower = closer', 'Binary-quantized vectors (1 bit per dim)'],
        ]}
      />
      <CodeBlock lang="python" title="metrics.py: the whole maths in a few lines" code={C.METRICS_PY} />
      <Callout type="pro" title="The rule of thumb">
        Use whatever metric the model card says (almost always cosine). Most hosted models already return unit-length vectors; if you normalise at
        write time, cosine, dot and L2 give <strong>identical rankings</strong> (because <code style={noLig}>‖a−b‖² = 2 − 2·a·b</code>), so let the database use
        the cheapest one. The real bug to avoid: an index built for one metric queried with another (e.g. pgvector{' '}
        <code>vector_l2_ops</code> index + <code style={noLig}>&lt;=&gt;</code> cosine query = <strong>no index used</strong>, silent full scan).
      </Callout>

      <Section id="knn-vs-ann" emoji="🐢">
        Exact kNN vs approximate (ANN)
      </Section>
      <p>
        <Term tip="k-Nearest Neighbours: the k stored vectors closest to the query. 'Exact' kNN compares the query with every vector.">Exact kNN</Term>{' '}
        is trivial: compare the query with every vector, keep the best k. Cost: <code>O(N × d)</code>. For 10M vectors × 1,024 dims that’s ~10
        billion multiply-adds and ~41 GB read from memory <em>per query</em>. Fine for 50K vectors; hopeless for 100M at 100 queries/second.
      </p>
      <BruteForceChart />
      <p>
        <Term tip="Approximate Nearest Neighbour search: an index that finds most of the true nearest neighbours while touching only a tiny fraction of the vectors. Trades a little recall for huge speed-ups.">ANN</Term>{' '}
        indexes cheat cleverly: they organise vectors so a query only visits a few thousand of them. The price is that they sometimes miss a true
        neighbour. We measure that with{' '}
        <Term tip="Of the true top-k nearest neighbours (from exact search), the fraction the ANN index returned. recall@10 = 0.95 means 9.5 of the true 10, on average.">recall@k</Term>:
        0.95–0.99 is typical in production.
      </p>
      <Callout type="tip">
        Under ~100K vectors (or after a strict filter leaves only a few thousand), exact search is often <em>faster</em> than an index and has
        perfect recall. Good databases switch to brute force automatically below a threshold (Qdrant’s <code>full_scan_threshold</code>, for
        example).
      </Callout>

      <Section id="hnsw" emoji="🕸️">
        HNSW: the graph that runs the world
      </Section>
      <p>
        <Term tip="Hierarchical Navigable Small World: a multi-layer proximity graph. Search greedily hops through sparse upper layers, then does a beam search on the dense bottom layer. The default ANN index in most vector databases.">HNSW</Term>{' '}
        (Malkov &amp; Yashunin, 2016) is the default index in pgvector, Qdrant, Weaviate, Elasticsearch/OpenSearch, Redis, MongoDB and more. Each
        vector is a node linked to its nearest neighbours, and a few nodes also live on sparse upper layers that act like motorways.
      </p>
      <Callout type="analogy">
        Finding a house in a new country: take a flight to the right region (top layer), a train to the right city (middle layer), then walk the
        streets asking “is the next house closer?” (layer 0). You never visit most of the country.
      </Callout>
      <HnswFlow />
      <CompareTable
        columns={['Knob', 'What it controls', 'Typical', 'Turn it up →']}
        rows={[
          [<code>M</code>, 'Links per node (layer 0 gets 2M)', '16 (12–48)', 'Better recall on hard data; more RAM, slower build'],
          [<><code>efConstruction</code> (<code>ef_construct</code>)</>, 'Candidate list size while building', '64–200', 'Better graph quality; slower build (query speed unaffected)'],
          [<><code>efSearch</code> (<code>hnsw_ef</code>, <code>hnsw.ef_search</code>)</>, 'Candidate list size at query time (must be ≥ k)', '40–200', 'Higher recall, higher latency. Tune per query, no rebuild!'],
        ]}
      />
      <CardGrid cols={3}>
        <InfoCard icon="🧠" title="Memory cost" color="orange">
          Vectors + graph. Graph ≈ <code>N × 2M × 4 bytes</code> (+ ~10% for upper layers): ~1.4 GB for 10M vectors at M = 16. The vectors
          (41 GB at fp32) dominate, and HNSW wants it all <strong>in RAM</strong>: random hops on disk are slow.
        </InfoCard>
        <InfoCard icon="⏱️" title="Build cost" color="yellow">
          Every insert is itself a search, so builds are <code>~O(N log N)</code>: minutes for 1M, hours for 100M. Bulk-load first, then build with
          parallel workers. Rebuilds after big changes are a real ops cost.
        </InfoCard>
        <InfoCard icon="🗑️" title="Deletes" color="red">
          Deleting a node can cut paths through the graph. Most engines mark deletes as tombstones and repair/vacuum later; heavy churn slowly
          lowers recall until you compact or rebuild.
        </InfoCard>
      </CardGrid>

      <Section id="ivf-pq" emoji="🗂️">
        IVF and product quantization
      </Section>
      <p>
        <Term tip="Inverted File index: k-means splits vectors into nlist clusters; a query only scans the nprobe clusters whose centroids are closest.">IVF</Term>{' '}
        (inverted file) takes the opposite approach to graphs: run k-means to split vectors into <code>nlist</code> clusters, and at query time scan
        only the <code>nprobe</code> clusters with the nearest centroids. Cheap to build, small, easy to shard, but the borders between clusters are
        where recall leaks. Drag the slider:
      </p>
      <IvfExplorer />
      <p>
        Rules of thumb: <code>nlist ≈ √N</code> (pgvector suggests <code>rows / 1000</code> up to 1M rows, <code>√rows</code> beyond), start{' '}
        <code>nprobe ≈ √nlist</code> and tune up until recall is met. IVF needs training data, so build it <em>after</em> loading representative
        data, and retrain if your data drifts a lot.
      </p>
      <h3>Product quantization (PQ): compress the vectors themselves</h3>
      <p>
        <Term tip="Product Quantization: split each vector into m sub-vectors and replace each with the id of its nearest centroid in a learned 256-entry codebook. 1,024 floats (4 KB) can become 64 bytes.">PQ</Term>{' '}
        attacks memory: chop each vector into sub-vectors and replace each piece with a 1-byte codebook id.{' '}
        <strong>IVF-PQ</strong> = IVF clustering + PQ codes inside each cluster: the classic recipe for billion-scale search in FAISS and Milvus,
        usually followed by a <em>refine</em> step that re-ranks the shortlist with full vectors.
      </p>
      <PqDiagram />

      <Section id="diskann-scann" emoji="💽">
        DiskANN, ScaNN, GPUs and the trade-off triangle
      </Section>
      <CardGrid cols={3}>
        <InfoCard icon="💽" title="DiskANN / Vamana" color="blue">
          Microsoft’s graph index designed for <strong>SSD</strong>: compressed (PQ) vectors in RAM steer the search, full vectors and graph live on
          NVMe and are read in a few batched hops. Billions of vectors on one machine with ~5–10% of the RAM. Used in Milvus, SQL Server/Azure,
          pgvectorscale’s <em>StreamingDiskANN</em>.
        </InfoCard>
        <InfoCard icon="⚡" title="ScaNN" color="green">
          Google’s library: partitioning + <em>anisotropic</em> quantization (it compresses so that inner products, not raw coordinates, stay
          accurate) + exact re-ranking. Powers Vertex AI Vector Search and AlloyDB’s ScaNN index.
        </InfoCard>
        <InfoCard icon="🎮" title="GPU indexes" color="accent">
          NVIDIA cuVS / CAGRA build graphs 10×+ faster on GPUs and serve very high batch throughput. Worth it for massive builds or re-indexes; overkill
          for most agent workloads.
        </InfoCard>
      </CardGrid>
      <TradeoffChart />
      <CompareTable
        columns={['Index', 'Strength', 'Weakness', 'Reach for it when']}
        highlightCol={0}
        rows={[
          ['Flat (brute force)', 'Perfect recall, zero build', 'O(N) per query', '< ~100K vectors, or tiny filtered subsets'],
          ['HNSW', 'Best recall/latency in RAM; incremental inserts', 'RAM-hungry; slow builds; deletes degrade', 'The default up to tens of millions per node'],
          ['IVF-Flat', 'Small, fast build, shards well', 'Recall drops at cluster borders; needs training', 'Large, fairly static data; budget RAM'],
          ['IVF-PQ', 'Tiny memory footprint', 'Lossy; needs refine step', 'Hundreds of millions → billions'],
          ['DiskANN', 'Billion-scale on SSD, cheap RAM', 'Needs fast NVMe; more complex', 'Too big for RAM, still need low latency'],
        ]}
      />

      <Quiz
        question="Your HNSW recall@10 dropped from 0.97 to 0.91 after the corpus grew. What’s the cheapest first fix?"
        options={[
          { text: 'Rebuild with M = 64', why: 'Might help, but costs a full rebuild and much more RAM. Try the free knob first.' },
          { text: 'Raise efSearch (e.g. 40 → 120) and re-measure', correct: true, why: 'efSearch is a query-time setting: no rebuild, instant to try. You pay a little latency for recall.' },
          { text: 'Switch to dot product', why: 'If vectors are normalised the ranking is identical, so it changes nothing.' },
          { text: 'Lower k to 5', why: 'That hides the problem rather than fixing it.' },
        ]}
      />

      <Section id="quantization" emoji="🗜️">
        Quantization: same search, a fraction of the RAM
      </Section>
      <p>
        Vectors are the bulk of your bill, and RAM is the expensive part.{' '}
        <Term tip="Storing vectors with fewer bits per dimension (float16, int8, 1-bit, or PQ codes) to cut memory and speed up distance maths, usually with a rescoring step to recover accuracy.">Quantization</Term>{' '}
        stores a compressed copy for the fast search and (optionally) keeps the full vectors on disk for a final rescore.
      </p>
      <MemoryChart />
      <CompareTable
        columns={['Type', 'Bytes / dim', 'Compression', 'Recall impact', 'Notes']}
        rows={[
          [<strong>float16 / bfloat16</strong>, '2', '2×', 'Negligible', <>Free win. pgvector <code>halfvec</code>.</>],
          [<strong>Scalar int8</strong>, '1', '4×', 'Small (~1%); near zero with rescoring', 'Per-dimension min/max (or quantile) mapped to −128…127. Safe default.'],
          [<strong>Binary (1-bit)</strong>, '1/8', '32×', 'Large alone; good with oversample + rescore', 'Keep sign of each dim; Hamming distance is a single CPU instruction. Best on ≥ 1,024-dim models trained for it.'],
          [<strong>1.5 / 2-bit, RaBitQ-style</strong>, '~1/4', '16–21×', 'Between int8 and binary', 'Newer middle ground (e.g. Qdrant 1.15+ encodings, Elasticsearch BBQ).'],
          [<strong>Product quantization</strong>, 'm/d', '16–64×', 'Moderate; needs refine', 'Learned codebooks; billion-scale.'],
        ]}
      />
      <Pipeline
        stages={[
          { icon: '🗜️', title: 'Search compressed', desc: 'int8 / binary in RAM', color: 'blue', detail: 'Run HNSW over the quantized copies. Very fast, slightly noisy distances.' },
          { icon: '🎣', title: 'Oversample', desc: 'take k × 2–10', color: 'orange', detail: 'Ask for more candidates than you need (oversampling 2.0 = 2k) so the true top-k are almost surely in the shortlist.' },
          { icon: '🎯', title: 'Rescore', desc: 'full vectors', color: 'green', detail: 'Load the full-precision vectors for just those candidates (from RAM or SSD) and compute exact distances.' },
          { icon: '✅', title: 'Top-k', desc: 'near-exact', color: 'aqua', detail: 'Typically recovers ~99% of the recall of uncompressed search at a fraction of the RAM.' },
        ]}
        caption="Quantize → oversample → rescore: the standard production recipe. Click a stage."
      />
      <Callout type="pro" title="Worked example: 10M × 1,024 dims">
        fp32 in RAM: ~41 GB + ~1.4 GB graph → a 64 GB box. int8 in RAM with fp32 on SSD for rescoring: ~10 GB + graph → a 16 GB box. Binary + rescore:
        ~1.3 GB + graph. Same queries, 4–15× less RAM. Several APIs (Cohere, Voyage) can return int8/binary embeddings directly.
      </Callout>

      <Section id="filtering" emoji="🔍">
        Metadata filtering: where recall goes to die
      </Section>
      <p>
        Real queries are never just “nearest vectors”: they’re nearest vectors <em>that this user may see</em>, in English, updated this year, from
        the HR space. How the engine combines the filter with the ANN search matters more than almost any other choice.
      </p>
      <FilterFlow />
      <FilterRecallChart />
      <CompareTable
        columns={['Strategy', 'How', 'Good when', 'Breaks when']}
        rows={[
          [<strong>Post-filter</strong>, 'ANN top-N, then drop non-matching', 'Filter matches most rows', 'Selective filters → too few (or zero) results'],
          [<strong>Pre-filter + exact</strong>, 'Filter via B-tree/payload index, brute-force the survivors', 'Few matches (≲ 10–50K)', 'Filter matches millions: becomes a full scan'],
          [<strong>Filter-aware ANN</strong>, 'Traverse graph, skip non-matching; extra edges / 2-hop expansion (ACORN) / iterative scans', 'Most real workloads', 'Very selective multi-field filters: verify recall'],
          [<strong>Partition / shard by key</strong>, 'Separate index (or sub-graph) per tenant or category', 'Hard boundaries (tenants, languages)', 'Thousands of tiny partitions in engines not built for it'],
        ]}
      />
      <Callout type="warn" title="pgvector specifics">
        Classic pgvector HNSW was a post-filter: it fetched <code>ef_search</code> (40) candidates and applied your <code>WHERE</code>, so selective
        filters returned too few rows. <strong>Iterative index scans</strong> (0.8+, enabled by default for HNSW in 1.0) keep scanning until enough
        rows pass. For very selective filters, also add a B-tree on the filter column (the planner may pick exact search), use partial indexes for a
        few hot values, or partition the table.
      </Callout>
      <h3>Multi-tenancy</h3>
      <CompareTable
        columns={['Pattern', 'Isolation', 'Cost at 10K tenants', 'Notes']}
        highlightCol={0}
        rows={[
          ['Shared index + tenant_id filter', 'Logical (bugs leak data!)', 'Cheapest', 'Needs filter-aware ANN; Qdrant is_tenant / payload_m, Weaviate/Pinecone handle it natively'],
          ['Partition / namespace per tenant', 'Strong', 'Good if engine supports many', 'Pinecone namespaces, Weaviate tenants, turbopuffer namespaces, Postgres partitions'],
          ['Collection / DB per tenant', 'Strongest', 'High overhead per tenant', 'Only for a handful of big, regulated tenants'],
        ]}
      />
      <Callout type="danger">
        The tenant filter is a <strong>security boundary</strong>. Enforce it server-side from the authenticated session (Postgres row-level
        security, a mandatory filter in your retrieval service). Never let the LLM or the client supply <code>tenant_id</code>. See{' '}
        <PostLink to="security-and-guardrails" />.
      </Callout>

      <Quiz
        question="A support bot serves 4,000 customers from one HNSW index with a post-filter on customer_id. Small customers report “no relevant docs found”. Why?"
        options={[
          { text: 'Their embeddings are worse', why: 'Same model for everyone, so that’s not it.' },
          { text: 'The ANN returns the global top-N first; a small customer owns ~0.01% of chunks, so almost none survive the filter', correct: true, why: 'Classic filter-kills-recall. Use filter-aware search, per-tenant partitions, or pre-filter + exact scan for small tenants.' },
          { text: 'efConstruction is too low', why: 'Graph quality isn’t the issue; the filter is applied after the ANN shortlist.' },
        ]}
      />

      <Section id="hybrid" emoji="🔀">
        Hybrid search: dense + keywords + sparse
      </Section>
      <p>
        Dense vectors capture meaning but blur exact tokens. Ask for <code>ERR-4012</code>, <code>SKU 88-1043-B</code>, “Priya Raman” or{' '}
        <code>pg_stat_statements</code> and a pure vector search returns things that are <em>about</em> errors, SKUs or people. Keyword search
        (<Term tip="Best Matching 25: the classic keyword ranking function. Scores by term frequency, weighted by how rare the term is (IDF), normalised by document length.">BM25</Term>)
        nails those. Production systems run both.
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="🧠" title="Dense" color="accent">
          Meaning, paraphrases, cross-lingual. Weak on rare tokens, IDs, negation, new jargon.
        </InfoCard>
        <InfoCard icon="🔤" title="BM25 / full-text" color="orange">
          Exact terms, codes, names, quotes. No synonyms (“refund” ≠ “money back”). Needs per-language analysers.
        </InfoCard>
        <InfoCard icon="✨" title="Learned sparse (SPLADE)" color="green">
          <Term tip="SPLADE and similar models output a sparse vector over the vocabulary: weights for words in the text plus related words it expands to. Keyword-style index, semantic-ish matching.">SPLADE</Term>-style
          models output weighted vocabulary terms, including expansions (“refund” → “reimbursement”). Runs on an inverted index.
        </InfoCard>
      </CardGrid>
      <h3>Fusing the lists: RRF vs weighted scores</h3>
      <p>
        BM25 scores (0–30ish) and cosine scores (0–1) aren’t comparable, so you can’t just add them.{' '}
        <Term tip="Reciprocal Rank Fusion: each document's fused score is Σ 1/(k + rank) over the lists it appears in (k ≈ 60). Uses ranks, not scores, so no calibration needed.">RRF</Term>{' '}
        ignores scores and uses ranks: <code>score(d) = Σ 1 / (k + rank(d))</code>, with <code>k = 60</code> by convention.
      </p>
      <CompareTable
        columns={['Chunk', 'Dense rank', 'BM25 rank', 'RRF score (k = 60)', 'Final']}
        rows={[
          ['“ERR-4012: token expired…”', '7', '1', '1/67 + 1/61 = 0.0313', <Badge color="green">#1</Badge>],
          ['“Auth errors overview”', '1', '9', '1/61 + 1/69 = 0.0309', <Badge color="blue">#2</Badge>],
          ['“Session timeouts explained”', '2', '—', '1/62 = 0.0161', '#3'],
          ['“Changelog v4.0.12”', '—', '2', '1/62 = 0.0161', '#4'],
        ]}
        caption="Being decent in both lists beats being top in only one: that’s why RRF is robust."
      />
      <p>
        The alternative is a <strong>weighted score</strong>: normalise each list (min-max or distribution-based, e.g. Qdrant DBSF) and combine
        with <code>α·dense + (1−α)·keyword</code>. It can beat RRF once tuned on an eval set, but α drifts with every model or data change. Start with
        RRF; weight it (Qdrant 1.17+ and others support weighted RRF) only if evals justify it. Then rerank the fused list with a cross-encoder:
        that’s <PostLink to="retrieval-and-reranking" />.
      </p>

      <Section id="late-interaction" emoji="🎛️">
        Multi-vector &amp; late interaction: ColBERT, ColPali
      </Section>
      <p>
        A single vector per chunk squashes everything into one point. <Term tip="Keep one vector per token (ColBERT) or image patch (ColPali); score a document by matching each query token to its best document token (MaxSim) and summing. More precise than one vector per chunk, at much higher storage cost.">Late interaction</Term>{' '}
        models like <strong>ColBERT</strong> keep a small vector <em>per token</em> and score with “MaxSim”: each query token finds its best-matching
        document token.
      </p>
      <MaxSimGrid />
      <CardGrid cols={2}>
        <InfoCard icon="📈" title="Why use it" color="green">
          Noticeably better on fine-grained and out-of-domain queries; great as a <em>reranking</em> stage. <strong>ColPali / ColQwen</strong> do the
          same over image patches of PDF pages: retrieve slides, tables and scans without OCR or chunking.
        </InfoCard>
        <InfoCard icon="💸" title="What it costs" color="red">
          300 tokens × 128 dims per chunk ≈ 300× the vectors of a single embedding. Mitigations: binarise token vectors, pool/prune tokens, use
          MUVERA-style fixed-size encodings for the first pass, then MaxSim only on the shortlist. Supported in Vespa, Qdrant (multivectors), Weaviate,
          LanceDB.
        </InfoCard>
      </CardGrid>

      <Section id="vector-dbs" emoji="🗄️">
        The vector database landscape
      </Section>
      <CompareTable
        columns={['Option', 'Shape', 'Standout features', 'Pick it when…']}
        rows={[
          [<strong>pgvector (+ pgvectorscale)</strong>, 'Postgres extension', 'HNSW/IVFFlat, halfvec/bit/sparsevec, iterative scans; pgvectorscale adds StreamingDiskANN + SBQ + label filters', 'You already run Postgres. Joins, transactions, RLS, one backup.'],
          [<strong>Qdrant</strong>, 'OSS (Rust) + cloud', 'Filterable HNSW + ACORN, rich quantization, sparse + multivector, server-side fusion, tenant indexes', 'Heavy filtering, hybrid, self-hosting with control'],
          [<strong>Weaviate</strong>, 'OSS (Go) + cloud', 'Built-in BM25 hybrid, native multi-tenancy, vectorizer modules', 'Batteries-included hybrid + many tenants'],
          [<strong>Pinecone</strong>, 'Managed, serverless', 'Zero ops, namespaces, integrated embedding/rerank, dedicated read nodes', 'You want no infrastructure at all'],
          [<strong>Milvus / Zilliz</strong>, 'OSS distributed + cloud', 'Every index type (HNSW, IVF-PQ, DiskANN, GPU CAGRA), separate storage/compute', 'Hundreds of millions → billions'],
          [<strong>Chroma</strong>, 'Embedded OSS + cloud', 'Dead-simple API, local-first', 'Prototypes, notebooks, small apps'],
          [<strong>LanceDB</strong>, 'Embedded, columnar (Lance) on object storage', 'IVF-PQ, multimodal data lake, versioning', 'Multimodal/ML pipelines, cheap big storage'],
          [<strong>turbopuffer</strong>, 'Serverless on object storage', 'Cheap cold storage + SSD/RAM cache; vector + BM25; huge namespace counts', 'Many tenants, mostly cold data, cost-sensitive'],
          [<strong>Elasticsearch / OpenSearch</strong>, 'Search engines', 'Mature BM25 + HNSW + quantization (BBQ), aggregations', 'You already run them for search/logs'],
          [<strong>Redis</strong>, 'In-memory', 'Very low latency, vector sets/RedisVL, semantic caching', 'Small hot sets, caches, agent short-term memory'],
          [<strong>MongoDB Atlas Vector Search</strong>, 'Document DB feature', 'Vectors next to documents, Voyage models integrated', 'Your app data lives in MongoDB'],
          [<strong>Amazon S3 Vectors</strong>, 'Vector storage in S3 (GA Dec 2025)', 'Up to 2B vectors/index, pay per GB + query; ~100 ms+ latency', 'Huge, infrequently queried archives; Bedrock KBs'],
        ]}
      />
      <Callout type="tip" title="Start with Postgres. Leave it for a reason.">
        <p>
          For most agent apps (under ~10–20M chunks, moderate QPS), <strong>pgvector is the right first answer</strong>: vectors live next to the
          rows they describe, permissions are a <code>JOIN</code> or row-level security, and there’s one thing to back up and monitor. Move to a
          dedicated engine when you hit a concrete wall:
        </p>
        <ul>
          <li>The HNSW index no longer fits in RAM on a sensible instance, and halfvec/binary/pgvectorscale aren’t enough.</li>
          <li>Vector queries or index builds hurt your OLTP workload (or you need a separate read replica just for search).</li>
          <li>Very selective multi-field filters at scale, thousands of tenants, or built-in hybrid/multivector you’d otherwise hand-roll.</li>
          <li>Hundreds of millions of vectors, or you want serverless “pay for what’s queried” economics.</li>
        </ul>
      </Callout>

      <Section id="pgvector-code" emoji="🐘">
        Hands-on: pgvector with filtered hybrid search
      </Section>
      <p>A realistic schema: tenant column, model tag, fp16 vectors, a generated full-text column, and indexes built after the bulk load.</p>
      <NoLig>
        <CodeBlock lang="sql" title="schema.sql" code={C.PG_SCHEMA_SQL} />
      </NoLig>
      <p>
        The query: filtered vector search and filtered keyword search in two CTEs, fused with RRF in SQL. One round trip, and tenancy enforced in
        the same place as your other data.
      </p>
      <NoLig>
        <CodeBlock lang="sql" title="hybrid_search.sql" code={C.PG_HYBRID_SQL} highlight={[3, 4, 9, 10, 21, 22, 24]} />
      </NoLig>
      <Reveal title="Scaling pgvector further: binary quantization + rescoring">
        <NoLig>
          <CodeBlock lang="sql" title="binary_rescore.sql" code={C.PG_BINARY_SQL} />
        </NoLig>
        <p>
          For more scale on Postgres, <a href="https://github.com/timescale/pgvectorscale" {...ext}>pgvectorscale</a> adds a StreamingDiskANN index
          with statistical binary quantization and label-based filtered search (<code>smallint[]</code> labels with the <code>&amp;&amp;</code>{' '}
          operator).
        </p>
      </Reveal>
      <Callout type="warn" title="pgvector gotchas">
        <ul>
          <li>
            The operator must match the index’s opclass: <code>halfvec_cosine_ops</code> ↔ <code style={noLig}>&lt;=&gt;</code>, <code>_l2_ops</code> ↔{' '}
            <code style={noLig}>&lt;-&gt;</code>, <code>_ip_ops</code> ↔ <code style={noLig}>&lt;#&gt;</code> (negative inner product). Check with <code>EXPLAIN</code>.
          </li>
          <li>
            HNSW limits: <code>vector</code> up to 2,000 dims, <code>halfvec</code> up to 4,000. A 3,072-dim model needs halfvec or Matryoshka
            truncation.
          </li>
          <li>
            You need <code>ORDER BY distance LIMIT k</code> for the index to kick in. A <code>WHERE distance &lt; 0.3</code> alone does a full scan.
          </li>
        </ul>
      </Callout>

      <Section id="qdrant-code" emoji="🦀">
        Hands-on: Qdrant with payload filters, quantization and hybrid
      </Section>
      <p>
        The same design in a dedicated engine: named dense + BM25 sparse vectors, int8 quantization in RAM with originals on disk, tenant-aware
        HNSW, payload indexes created <em>before</em> ingest, and server-side RRF.
      </p>
      <CodeBlock lang="python" title="qdrant_hybrid.py" code={C.QDRANT_PY} highlight={[21, 24, 28, 33, 56, 71, 76]} />
      <Callout type="info">
        For selective multi-field filters Qdrant (1.16+) also offers ACORN at query time (<code>"acorn": {'{"enable": true}'}</code> in search
        params): it explores neighbours-of-neighbours when direct neighbours fail the filter. It costs extra latency, so enable it only for queries
        where measured filtered recall is too low.
      </Callout>

      <Section id="operating" emoji="🛠️">
        Operating vector search in production
      </Section>
      <Tabs
        tabs={[
          {
            label: '📏 Capacity',
            content: (
              <>
                <p>
                  Size RAM from first principles before picking instance types: <strong>vectors × dims × bytes</strong>, plus the graph, plus payloads,
                  plus headroom for segment merges and growth.
                </p>
                <CodeBlock lang="python" title="capacity.py" code={C.CAPACITY_PY} />
              </>
            ),
          },
          {
            label: '🏗️ Builds & updates',
            content: (
              <ul>
                <li>
                  <strong>Bulk-load, then index.</strong> Building HNSW over loaded data with parallel workers is much faster than inserting into a live
                  index. Give the build enough memory (<code>maintenance_work_mem</code> in Postgres).
                </li>
                <li>
                  <strong>Updates = delete + insert.</strong> Tombstones accumulate; engines repair in the background (Qdrant’s optimizer, Milvus
                  compaction) or need <code>VACUUM</code> / <code>REINDEX CONCURRENTLY</code> (pgvector). Watch recall after heavy churn.
                </li>
                <li>
                  <strong>Idempotent ids</strong> (hash of doc id + chunk index) make re-runs safe. Incremental sync is covered in{' '}
                  <PostLink to="ingestion-pipelines" />.
                </li>
              </ul>
            ),
          },
          {
            label: '🌐 Sharding & HA',
            content: (
              <ul>
                <li>
                  <strong>Shard</strong> when one node’s RAM or build time is maxed. Hash sharding spreads load but every query fans out to all shards
                  (latency = slowest shard). Sharding by tenant keeps queries on one shard.
                </li>
                <li>
                  <strong>Replicate</strong> for read throughput and availability: 2–3 replicas per shard, across zones.
                </li>
                <li>
                  <strong>Backups:</strong> snapshot the DB, but also keep the source text, chunk metadata and <code>embed_model</code>, so you can
                  always rebuild the index from scratch. Embeddings are derived data; the expensive part is re-embedding.
                </li>
              </ul>
            ),
          },
          {
            label: '🎯 Recall & SLOs',
            content: (
              <>
                <p>
                  ANN quality fails <em>silently</em>: no errors, just slightly worse answers. Measure recall@k against exact search on real queries
                  (with their filters), and track latency percentiles, not averages. A typical SLO: <strong>recall@10 ≥ 0.95, p95 &lt; 50 ms, p99
                  &lt; 150 ms</strong> for the vector stage.
                </p>
                <CodeBlock lang="python" title="recall_check.py" code={C.RECALL_PY} />
              </>
            ),
          },
        ]}
      />
      <h3>Migrating to a new embedding model (without downtime)</h3>
      <p>
        Vectors from different models live in different spaces: you can’t compare them. (The Voyage 4 family’s shared space is a deliberate
        exception, but moving from Voyage 3 to 4 still needs a re-embed.) A model upgrade is therefore a data migration:
      </p>
      <Steps>
        <Step title="Version everything">
          Store <code>embed_model</code> (name + dims + version) on every row or collection. Collection/index names like{' '}
          <code>chunks_voyage4_1024</code> plus an alias that your app reads.
        </Step>
        <Step title="Dual-write">New and updated chunks are embedded with both models and written to both indexes.</Step>
        <Step title="Backfill">
          Re-embed the existing corpus into the new index with a batch job (use batch APIs: often ~50% cheaper), rate-limited and resumable.
        </Step>
        <Step title="Shadow-evaluate">
          Run your eval set (and a sample of live queries) against both. Compare recall@k, answer quality and latency. Re-tune efSearch, fusion
          weights and reranker cutoffs: score distributions change with the model.
        </Step>
        <Step title="Flip the alias, then clean up">
          Switch reads to the new index (or ramp 10% → 100%). Keep the old index for a rollback window, then stop dual-writing and delete it.
        </Step>
      </Steps>

      <Quiz
        question="You need 50M chunks × 1,536-dim float32 searchable at p95 < 50 ms. Roughly how much RAM do the raw vectors need, and what’s the usual fix?"
        options={[
          { text: '~7.7 GB; nothing to fix', why: '50M × 1,536 × 4 bytes ≈ 307 GB, not 7.7.' },
          { text: '~307 GB; quantize (int8 or binary) in RAM, keep full vectors on SSD for rescoring, or use a disk-based index', correct: true, why: 'int8 → ~77 GB, binary → ~9.6 GB in RAM, then rescore the shortlist with full vectors. DiskANN-style indexes are the other route.' },
          { text: '~307 GB; switch from cosine to dot product', why: 'The metric doesn’t change storage at all.' },
        ]}
      />

      <Section id="production-checklist" emoji="✅">
        Production checklist
      </Section>
      <BestPractices
        groups={[
          {
            label: 'Embeddings',
            icon: '🧭',
            items: [
              { level: 'must', title: 'Use one model per index, and record it', detail: <>Store <code>embed_model</code> (name, version, dims) with every vector. Mixing spaces produces confident garbage with no error.</> },
              { level: 'must', title: 'Use the right input type for queries vs documents', detail: <><code>input_type="query"</code>/<code>"document"</code> (or the model’s instruction prefix). Getting it wrong silently costs recall.</> },
              { level: 'do', title: 'Choose by your own eval, not MTEB rank', detail: 'Shortlist 3 models from the Retrieval column, run 100–500 real queries, compare recall@10, latency and price.' },
              { level: 'do', title: 'Use Matryoshka to right-size dimensions', detail: '1,024 or 512 dims often keep ~98–99% of quality for half to a quarter of the RAM. Re-normalise after truncating.' },
            ],
          },
          {
            label: 'Index',
            icon: '🕸️',
            items: [
              { level: 'must', title: 'Match the index metric to the query operator', detail: <>Check <code>EXPLAIN</code>: a cosine query on an L2 index silently falls back to a full scan.</> },
              { level: 'do', title: 'Start HNSW at M = 16, efConstruction 100–200, then tune efSearch', detail: 'efSearch is a free, query-time knob. Raise it until recall@10 hits target, then stop.' },
              { level: 'do', title: 'Bulk-load, then build; give builds memory and workers', detail: <>Postgres: <code>maintenance_work_mem</code>, <code>max_parallel_maintenance_workers</code>, <code>CREATE INDEX CONCURRENTLY</code>.</> },
              { level: 'avoid', title: 'An ANN index for tiny collections', detail: 'Under ~100K vectors (or per-tenant subsets of a few thousand) exact search is fast and perfect.' },
            ],
          },
          {
            label: 'Filtering & tenancy',
            icon: '🔐',
            items: [
              { level: 'must', title: 'Enforce tenant/ACL filters server-side', detail: 'Derive tenant_id from the authenticated session; use RLS or a mandatory filter in the retrieval service. Never from the LLM.' },
              { level: 'must', title: 'Test recall with filters applied', detail: 'Benchmark filtered queries for your smallest tenants. Post-filtering can return 0 results with no error.' },
              { level: 'do', title: 'Index payload fields before ingest; use tenant-aware layouts', detail: <>Qdrant payload indexes + <code>is_tenant</code>, pgvector iterative scans / partitions, namespaces in Pinecone/turbopuffer.</> },
            ],
          },
          {
            label: 'Hybrid',
            icon: '🔀',
            items: [
              { level: 'do', title: 'Run BM25 (or SPLADE) alongside dense and fuse with RRF', detail: 'k = 60, top 50 from each side. Keyword search rescues IDs, error codes, names and new jargon.' },
              { level: 'avoid', title: 'Adding raw BM25 and cosine scores', detail: 'Different scales. Use RRF, or normalise and tune weights on an eval set.' },
              { level: 'do', title: 'Hand the fused top 50–100 to a reranker', detail: <>Vector search optimises recall; precision comes next. See <PostLink to="retrieval-and-reranking" />.</> },
            ],
          },
          {
            label: 'Ops & scaling',
            icon: '🛠️',
            items: [
              { level: 'must', title: 'Track recall@k against exact search, nightly and after every change', detail: 'ANN regressions are silent. Alert if recall@10 drops below ~0.95.' },
              { level: 'must', title: 'Keep source text and metadata so you can rebuild', detail: 'Treat vectors as derived data; backups must allow a full re-embed and re-index.' },
              { level: 'do', title: 'Set p95/p99 latency SLOs for the vector stage', detail: 'E.g. p95 < 50 ms. Watch tail latency during index builds, merges and fan-out across shards.' },
              { level: 'do', title: 'Migrate models with dual-write → backfill → shadow eval → alias flip', detail: 'Never re-embed in place. Keep the old index for rollback.' },
              { level: 'avoid', title: 'Ignoring delete/update churn', detail: 'Tombstones degrade HNSW. Schedule compaction / VACUUM / REINDEX and watch recall.' },
            ],
          },
          {
            label: 'Cost',
            icon: '💸',
            items: [
              { level: 'do', title: 'Quantize: halfvec/int8 by default, binary + rescore at scale', detail: '2–32× less RAM with ~no recall loss when you oversample and rescore.' },
              { level: 'do', title: 'Start on Postgres; move for a measured reason', detail: 'RAM ceiling, OLTP interference, filter/tenant scale or 100M+ vectors, not hype.' },
              { level: 'avoid', title: 'Re-embedding the corpus on a whim', detail: 'Use batch APIs and caches; pin model versions; budget migrations like any other data migration.' },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'An embedding is a point in a high-dimensional space; contrastive training makes direction encode meaning.',
          'Pick models by your own recall@k eval; use query/document input types; Matryoshka lets you shrink dimensions cheaply.',
          'Normalise vectors and cosine, dot and L2 rank identically: just make the index metric match the query operator.',
          'Exact search is O(N). ANN indexes (HNSW in RAM, IVF/PQ for compression, DiskANN for SSD) trade a little recall for 100–10,000× speed.',
          'Quantize → oversample → rescore cuts RAM 4–32× with near-zero recall loss.',
          'Filters can silently destroy recall. Use filter-aware search, partitions for tenants, and test with filters on.',
          'Hybrid (dense + BM25/SPLADE, fused with RRF) beats either alone, especially for IDs and names.',
          'Start with pgvector; measure recall and p95/p99 continuously; migrate models with dual-write and an alias flip.',
        ]}
      />

      <Section id="further-reading" emoji="📚">
        Further reading
      </Section>
      <ul>
        <li>
          <a href="https://arxiv.org/abs/1603.09320" {...ext}>Malkov &amp; Yashunin: Efficient and robust ANN search using HNSW graphs</a>{' '}
          <Badge>paper</Badge>
        </li>
        <li>
          <a href="https://proceedings.neurips.cc/paper/2019/hash/09853c7fb1d3f8ee67a61b8bf4a7f8e6-Abstract.html" {...ext}>Subramanya et al.: DiskANN (NeurIPS 2019)</a>{' '}
          <Badge>paper</Badge>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2205.13147" {...ext}>Kusupati et al.: Matryoshka Representation Learning</a> <Badge>paper</Badge>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2403.04871" {...ext}>Patel et al.: ACORN, predicate-agnostic filtered vector search</a> <Badge>paper</Badge>
        </li>
        <li>
          <a href="https://arxiv.org/abs/2004.12832" {...ext}>Khattab &amp; Zaharia: ColBERT</a> and{' '}
          <a href="https://arxiv.org/abs/2407.01449" {...ext}>Faysse et al.: ColPali</a> <Badge>paper</Badge>
        </li>
        <li>
          <a href="https://github.com/pgvector/pgvector" {...ext}>pgvector README</a> (HNSW, iterative scans, halfvec, binary quantization, hybrid){' '}
          · <a href="https://github.com/timescale/pgvectorscale" {...ext}>pgvectorscale</a> <Badge color="blue">docs</Badge>
        </li>
        <li>
          Qdrant docs: <a href="https://qdrant.tech/documentation/guides/quantization/" {...ext}>quantization</a> ·{' '}
          <a href="https://qdrant.tech/documentation/search-design/vector-search-filtering/" {...ext}>filtering</a> ·{' '}
          <a href="https://qdrant.tech/documentation/concepts/hybrid-queries/" {...ext}>hybrid queries</a> ·{' '}
          <a href="https://qdrant.tech/documentation/manage-data/multitenancy/" {...ext}>multitenancy</a> <Badge color="blue">docs</Badge>
        </li>
        <li>
          <a href="https://huggingface.co/spaces/mteb/leaderboard" {...ext}>MTEB leaderboard</a> ·{' '}
          <a href="https://www.mongodb.com/products/updates/the-voyage-4-series-now-available" {...ext}>Voyage 4 announcement</a> ·{' '}
          <a href="https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models/gemini/embedding-2" {...ext}>Gemini Embedding 2</a> ·{' '}
          <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/model-parameters-embed-v4.html" {...ext}>Cohere Embed v4</a> ·{' '}
          <a href="https://huggingface.co/Qwen/Qwen3-Embedding-8B" {...ext}>Qwen3-Embedding</a>
        </li>
        <li>
          <a href="https://aws.amazon.com/about-aws/whats-new/2025/12/amazon-s3-vectors-generally-available" {...ext}>Amazon S3 Vectors GA</a> ·{' '}
          <a href="https://ann-benchmarks.com" {...ext}>ann-benchmarks.com</a> (recall vs QPS for many libraries)
        </li>
        <li>
          <a href="https://www.pinecone.io/learn/series/faiss/" {...ext}>Pinecone: Faiss: The Missing Manual</a>: friendly deep-dives on IVF, PQ and
          HNSW
        </li>
      </ul>

      <p>
        Next up: <PostLink to="retrieval-and-reranking" />: turning a good candidate list into the right five chunks.
      </p>
    </>
  )
}
