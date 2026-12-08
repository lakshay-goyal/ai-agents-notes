/* Code samples for the vector-search chapter. Backticks and ${ are escaped where needed. */
import type { CodeLang } from '@/components/blog/CodeBlock'

export const METRICS_PY = `import numpy as np

a = np.array([0.9, 0.3, 0.1])          # "refund"
b = np.array([1.8, 0.6, 0.2])          # same direction, twice as long
c = np.array([0.1, 0.2, 0.95])         # "kitten"

def cosine(u, v):  return u @ v / (np.linalg.norm(u) * np.linalg.norm(v))
def dot(u, v):     return u @ v
def l2(u, v):      return np.linalg.norm(u - v)

print(cosine(a, b), dot(a, b), l2(a, b))   # 1.00  1.82  0.95  (same meaning)
print(cosine(a, c), dot(a, c), l2(a, c))   # 0.26  0.25  1.17

# Normalise once at write time -> all three metrics give the SAME ranking
unit = lambda v: v / np.linalg.norm(v)
a, b, c = unit(a), unit(b), unit(c)
# now dot(a,b) == cosine(a,b)  and  l2(a,b)**2 == 2 - 2*dot(a,b)`

export const EMBED_TABS: { label: string; lang: CodeLang; title: string; code: string }[] = [
  {
    label: 'Voyage',
    lang: 'python',
    title: 'voyage_embed.py',
    code: `import voyageai  # pip install voyageai
vo = voyageai.Client()  # VOYAGE_API_KEY

docs = vo.embed(
    ["Refunds are issued within 30 days of purchase…"],
    model="voyage-4",            # family: voyage-4-large / voyage-4 / voyage-4-lite (+ open voyage-4-nano)
    input_type="document",       # asymmetric: "document" at index time…
    output_dimension=1024,       # Matryoshka: 2048 | 1024 | 512 | 256
).embeddings

query = vo.embed(
    ["can I get my money back?"],
    model="voyage-4-lite",       # Voyage 4 models share ONE space: cheap model for queries is allowed
    input_type="query",          # …and "query" at search time
    output_dimension=1024,
).embeddings[0]`,
  },
  {
    label: 'OpenAI',
    lang: 'python',
    title: 'openai_embed.py',
    code: `from openai import OpenAI
client = OpenAI()

resp = client.embeddings.create(
    model="text-embedding-3-large",   # 3072 dims natively
    input=["Refunds are issued within 30 days of purchase…"],
    dimensions=1024,                  # Matryoshka-style shortening, already re-normalised
)
vec = resp.data[0].embedding          # no query/document input type: same call for both`,
  },
  {
    label: 'Cohere',
    lang: 'python',
    title: 'cohere_embed.py',
    code: `import cohere
co = cohere.ClientV2()

res = co.embed(
    model="embed-v4.0",
    texts=["can I get my money back?"],
    input_type="search_query",        # "search_document" when indexing
    output_dimension=1024,            # 256 | 512 | 1024 | 1536 (default)
    embedding_types=["float", "int8", "ubinary"],  # quantized vectors straight from the API
)
float_vec = res.embeddings.float_[0]
bits      = res.embeddings.ubinary[0]   # 1024 dims -> 128 bytes`,
  },
  {
    label: 'Open weights',
    lang: 'python',
    title: 'qwen3_embed.py',
    code: `from sentence_transformers import SentenceTransformer

# Apache-2.0, sizes 0.6B / 4B / 8B, 100+ languages, instruction-aware
model = SentenceTransformer("Qwen/Qwen3-Embedding-0.6B", truncate_dim=512)

q = model.encode(["can I get my money back?"], prompt_name="query",
                 normalize_embeddings=True)          # queries get an instruction prefix
d = model.encode(["Refunds are issued within 30 days…"],
                 normalize_embeddings=True)          # documents don't
print(model.similarity(q, d))`,
  },
]

export const MATRYOSHKA_PY = `import numpy as np

full = np.asarray(embed(text))          # e.g. 2048 dims from a Matryoshka-trained model
for d in (2048, 1024, 512, 256):
    v = full[:d]                        # keep the FIRST d numbers…
    v = v / np.linalg.norm(v)           # …and re-normalise (cosine needs unit length again)
    store(v, dims=d)

# Classic trick ("funnel search"): shortlist with 256-d vectors, rescore with 2048-d.`

export const PG_SCHEMA_SQL = `CREATE EXTENSION IF NOT EXISTS vector;           -- pgvector 1.x

CREATE TABLE chunks (
  id          bigserial    PRIMARY KEY,
  tenant_id   uuid         NOT NULL,
  doc_id      uuid         NOT NULL,
  lang        text         NOT NULL DEFAULT 'en',
  updated_at  timestamptz  NOT NULL DEFAULT now(),
  content     text         NOT NULL,
  embed_model text         NOT NULL,            -- 'voyage-4@1024': never mix
  embedding   halfvec(1024) NOT NULL,           -- fp16: half the RAM of vector(1024)
  tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED
);

-- Bulk-load FIRST, build indexes AFTER (much faster than incremental inserts).
SET maintenance_work_mem = '8GB';               -- the graph should fit in here
SET max_parallel_maintenance_workers = 7;       -- default 2

CREATE INDEX CONCURRENTLY chunks_hnsw ON chunks
  USING hnsw (embedding halfvec_cosine_ops)     -- opclass MUST match <=>
  WITH (m = 16, ef_construction = 128);         -- defaults are 16 / 64

CREATE INDEX chunks_tsv    ON chunks USING gin (tsv);        -- keyword side
CREATE INDEX chunks_tenant ON chunks (tenant_id, updated_at); -- filter side`

export const PG_HYBRID_SQL = `-- $1 = query embedding, $2 = raw query text, $3 = tenant_id
BEGIN;
SET LOCAL hnsw.ef_search = 100;                 -- candidate list size (default 40)
SET LOCAL hnsw.iterative_scan = relaxed_order;  -- keep scanning until enough rows
                                                -- pass the WHERE (default-on in 1.0)
WITH semantic AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY embedding <=> $1::halfvec) AS rank
  FROM chunks
  WHERE tenant_id = $3 AND updated_at > now() - interval '2 years'
  ORDER BY embedding <=> $1::halfvec            -- cosine distance -> uses chunks_hnsw
  LIMIT 50
),
keyword AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY ts_rank_cd(tsv, q) DESC) AS rank
  FROM chunks, websearch_to_tsquery('english', $2) AS q
  WHERE tenant_id = $3 AND tsv @@ q
  ORDER BY ts_rank_cd(tsv, q) DESC
  LIMIT 50
)
SELECT c.id, c.doc_id, c.content,
       COALESCE(1.0 / (60 + s.rank), 0.0)        -- Reciprocal Rank Fusion, k = 60
     + COALESCE(1.0 / (60 + k.rank), 0.0) AS rrf_score
FROM semantic s
FULL OUTER JOIN keyword k USING (id)            -- in one list or both
JOIN chunks c USING (id)
ORDER BY rrf_score DESC
LIMIT 20;                                       -- -> reranker (next chapter)
COMMIT;`

export const PG_BINARY_SQL = `-- 32x smaller index: HNSW over 1-bit codes, then exact rescoring on the full vectors
CREATE INDEX chunks_bq ON chunks
  USING hnsw ((binary_quantize(embedding)::bit(1024)) bit_hamming_ops);

SELECT id, content
FROM (
  SELECT id, content, embedding
  FROM chunks
  WHERE tenant_id = $3
  ORDER BY binary_quantize(embedding)::bit(1024)
           <~> binary_quantize($1::halfvec)     -- Hamming distance
  LIMIT 200                                     -- oversample ~10x
) candidates
ORDER BY embedding <=> $1::halfvec              -- rescore with real cosine distance
LIMIT 20;`

export const QDRANT_PY = `import os, uuid
from qdrant_client import QdrantClient, models
from fastembed import SparseTextEmbedding        # local BM25 -> sparse vectors
import voyageai

qd   = QdrantClient(url=os.environ["QDRANT_URL"], api_key=os.environ.get("QDRANT_API_KEY"))
vo   = voyageai.Client()
bm25 = SparseTextEmbedding(model_name="Qdrant/bm25")
COL  = "chunks"

# 1) Collection: named dense + sparse vectors, int8 quantization, tenant-aware HNSW
qd.create_collection(
    collection_name=COL,
    vectors_config={
        "dense": models.VectorParams(size=1024, distance=models.Distance.COSINE,
                                     on_disk=True),            # originals on SSD…
    },
    sparse_vectors_config={
        "bm25": models.SparseVectorParams(modifier=models.Modifier.IDF),
    },
    quantization_config=models.ScalarQuantization(               # …int8 copies in RAM (4x smaller)
        scalar=models.ScalarQuantizationConfig(
            type=models.ScalarType.INT8, quantile=0.99,
            memory=models.Memory.PINNED,                         # older clients: always_ram=True
        ),
    ),
    # Multi-tenant pattern: no global graph (m=0), one sub-graph per tenant (payload_m)
    hnsw_config=models.HnswConfigDiff(m=0, payload_m=16, ef_construct=128),
)

# 2) Payload indexes BEFORE ingesting, so HNSW builds filter-aware edges for them
qd.create_payload_index(COL, "tenant_id", field_schema=models.KeywordIndexParams(
    type=models.KeywordIndexType.KEYWORD, is_tenant=True))      # co-locates each tenant's data
qd.create_payload_index(COL, "lang", field_schema=models.PayloadSchemaType.KEYWORD)
qd.create_payload_index(COL, "updated_at", field_schema=models.PayloadSchemaType.DATETIME)

# 3) Upsert
def index(chunks: list[dict]) -> None:
    texts = [c["text"] for c in chunks]
    dense = vo.embed(texts, model="voyage-4", input_type="document",
                     output_dimension=1024).embeddings
    sparse = list(bm25.embed(texts))
    qd.upsert(COL, points=[
        models.PointStruct(
            id=str(uuid.uuid5(uuid.NAMESPACE_URL, c["chunk_key"])),   # stable id -> idempotent re-runs
            vector={"dense": d,
                    "bm25": models.SparseVector(indices=s.indices.tolist(), values=s.values.tolist())},
            payload={k: c[k] for k in ("tenant_id", "doc_id", "lang", "updated_at", "text")},
        )
        for c, d, s in zip(chunks, dense, sparse)
    ])

# 4) Filtered hybrid query: dense + BM25 in parallel, fused with RRF on the server
def search(tenant_id: str, text: str, k: int = 20):
    flt = models.Filter(must=[
        models.FieldCondition(key="tenant_id", match=models.MatchValue(value=tenant_id)),
        models.FieldCondition(key="lang", match=models.MatchAny(any=["en", "de"])),
        models.FieldCondition(key="updated_at",
                              range=models.DatetimeRange(gte="2025-01-01T00:00:00Z")),
    ])
    q_dense = vo.embed([text], model="voyage-4", input_type="query",
                       output_dimension=1024).embeddings[0]
    q_sparse = next(bm25.query_embed(text))
    return qd.query_points(
        COL,
        prefetch=[
            models.Prefetch(query=q_dense, using="dense", filter=flt, limit=50,
                            params=models.SearchParams(
                                hnsw_ef=128,
                                quantization=models.QuantizationSearchParams(
                                    rescore=True, oversampling=2.0))),   # int8 shortlist -> exact rescore
            models.Prefetch(query=models.SparseVector(indices=q_sparse.indices.tolist(),
                                                      values=q_sparse.values.tolist()),
                            using="bm25", filter=flt, limit=50),
        ],
        query=models.RrfQuery(rrf=models.Rrf(k=60)),   # v1.16+; older: models.FusionQuery(fusion=models.Fusion.RRF)
        limit=k,
        with_payload=["doc_id", "text"],
    ).points`

export const RECALL_PY = `import numpy as np, time

def recall_at_k(approx_ids: list[list], exact_ids: list[list], k: int = 10) -> float:
    """Fraction of the true top-k that the ANN index actually returned."""
    hits = [len(set(a[:k]) & set(e[:k])) / k for a, e in zip(approx_ids, exact_ids)]
    return float(np.mean(hits))

def benchmark(sample_queries, k=10):
    approx, exact, lat = [], [], []
    for q in sample_queries:                       # ~500-1000 REAL queries, incl. their filters
        t = time.perf_counter()
        approx.append(ann_search(q, k))            # normal path (HNSW, quantized, filtered)
        lat.append((time.perf_counter() - t) * 1000)
        exact.append(exact_search(q, k))           # Qdrant: SearchParams(exact=True)
                                                   # pgvector: SET LOCAL enable_indexscan = off
    print(f"recall@{k}: {recall_at_k(approx, exact, k):.3f}")
    print(f"p50 {np.percentile(lat, 50):.1f} ms | p95 {np.percentile(lat, 95):.1f} ms"
          f" | p99 {np.percentile(lat, 99):.1f} ms")

# Run nightly + after every index/param/model change. Alert if recall@10 < 0.95.`

export const CAPACITY_PY = `def ram_gb(n_vectors, dims, bytes_per_dim=4, hnsw_m=16, quantized_bytes=None):
    raw   = n_vectors * dims * bytes_per_dim                 # full-precision vectors
    graph = n_vectors * hnsw_m * 2 * 4 * 1.1                 # layer-0 links (2M x 4 B) + upper layers
    hot   = quantized_bytes * n_vectors if quantized_bytes else raw
    return {"raw_GB": raw / 1e9, "graph_GB": graph / 1e9, "in_RAM_GB": (hot + graph) / 1e9}

print(ram_gb(10_000_000, 1024))                        # raw 41.0 | graph 1.4 | RAM ≈ 42.4 GB
print(ram_gb(10_000_000, 1024, quantized_bytes=1024))  # int8 in RAM, fp32 on disk: RAM ≈ 11.6 GB
print(ram_gb(10_000_000, 1024, quantized_bytes=128))   # binary in RAM:            RAM ≈ 2.7 GB
# Then add ~30-50% headroom for payloads, segments being merged, and growth.`
