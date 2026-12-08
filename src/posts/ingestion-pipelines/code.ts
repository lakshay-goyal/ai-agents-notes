/* Code samples for the "Ingestion: from raw docs to an index" chapter. */

export const PARSE_DOCLING = `# pip install docling
from docling.datamodel.base_models import InputFormat
from docling.datamodel.pipeline_options import PdfPipelineOptions
from docling.document_converter import DocumentConverter, PdfFormatOption

opts = PdfPipelineOptions(
    do_ocr=True,              # OCR pages that have no text layer (scans, photos)
    do_table_structure=True,  # rebuild rows/columns instead of a soup of words
)
converter = DocumentConverter(
    format_options={InputFormat.PDF: PdfFormatOption(pipeline_options=opts)}
)

result = converter.convert("contracts/acme-msa-2026.pdf")   # also .docx .pptx .html .png …
doc = result.document                                         # a structured DoclingDocument

markdown = doc.export_to_markdown()   # headings, lists and tables as Markdown
# Keep the structure too — page numbers, bounding boxes, reading order —
# so a chunk can later say "page 7, section 4.2" and the UI can highlight it.
structured = doc.export_to_dict()`

export const PARSE_VLM = `# Vision-LLM parsing: send the hard page (chart, messy table, handwriting)
# to a multimodal model and ask for faithful Markdown. Slower and pricier
# per page than OCR — use it as a *fallback* for pages the cheap parser fumbles.
import base64, anthropic

client = anthropic.Anthropic()

def page_to_markdown(pdf_bytes: bytes) -> str:
    msg = client.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=4096,
        messages=[{
            "role": "user",
            "content": [
                {"type": "document", "source": {
                    "type": "base64", "media_type": "application/pdf",
                    "data": base64.standard_b64encode(pdf_bytes).decode(),
                }},
                {"type": "text", "text": (
                    "Transcribe this page to GitHub-flavoured Markdown. Keep heading levels. "
                    "Render tables as Markdown tables. For each chart or figure write "
                    "'[Figure: <title>] <one-paragraph description incl. key numbers>'. "
                    "Do not summarise or invent text. Output only the Markdown."
                )},
            ],
        }],
    )
    return msg.content[0].text`

export const CLEAN_PY = `# pip install datasketch trafilatura lingua-language-detector presidio-analyzer presidio-anonymizer
import hashlib, re, unicodedata
import trafilatura
from datasketch import MinHash, MinHashLSH
from lingua import LanguageDetectorBuilder
from presidio_analyzer import AnalyzerEngine
from presidio_anonymizer import AnonymizerEngine

def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)          # ﬁ → fi, full-width → ASCII
    text = re.sub(r"-\\n(?=[a-z])", "", text)            # re-join hy-\\nphenated words
    text = re.sub(r"[ \\t]+", " ", text)
    return re.sub(r"\\n{3,}", "\\n\\n", text).strip()

# 1) Boilerplate: pull the main article out of an HTML page (drops nav, footer, cookie banners)
def html_main_text(html: str) -> str | None:
    return trafilatura.extract(html, include_tables=True, output_format="markdown")

# 2) Exact duplicates: hash of the *normalized* text
def exact_key(text: str) -> str:
    return hashlib.sha256(normalize(text).lower().encode()).hexdigest()

# 3) Near duplicates: MinHash over word 5-gram "shingles" + LSH buckets
lsh = MinHashLSH(threshold=0.85, num_perm=128)   # ≈ Jaccard ≥ 0.85 counts as "same doc"

def minhash(text: str) -> MinHash:
    words = normalize(text).lower().split()
    m = MinHash(num_perm=128)
    for i in range(max(1, len(words) - 4)):
        m.update(" ".join(words[i:i + 5]).encode())
    return m

def is_near_duplicate(doc_id: str, text: str) -> list[str]:
    m = minhash(text)
    dupes = lsh.query(m)          # ids of docs we already kept that look the same
    if not dupes:
        lsh.insert(doc_id, m)
    return dupes

# 4) Language detection (route to the right embedding model / analyzer)
detector = LanguageDetectorBuilder.from_all_languages().build()
def language(text: str) -> str | None:
    lang = detector.detect_language_of(text[:2000])
    return lang.iso_code_639_1.name.lower() if lang else None

# 5) PII redaction BEFORE anything leaves your network or lands in the index
analyzer, anonymizer = AnalyzerEngine(), AnonymizerEngine()
def redact(text: str) -> str:
    hits = analyzer.analyze(text=text, language="en",
                            entities=["EMAIL_ADDRESS", "PHONE_NUMBER", "CREDIT_CARD", "IBAN_CODE"])
    return anonymizer.anonymize(text=text, analyzer_results=hits).text`

export const CHUNKERS_PY = `# pip install langchain-text-splitters tiktoken
from langchain_text_splitters import (
    Language, MarkdownHeaderTextSplitter, RecursiveCharacterTextSplitter,
)

# --- 1. Recursive: the sensible default -----------------------------------
# Tries to split on "\\n\\n", then "\\n", then ". ", then " " — so it breaks at the
# biggest natural boundary that keeps each piece under the size limit.
recursive = RecursiveCharacterTextSplitter.from_tiktoken_encoder(
    encoding_name="cl100k_base", chunk_size=400, chunk_overlap=60,   # tokens, not chars
)

# --- 2. Structure-aware: split on headings first, keep the heading path ---
md_splitter = MarkdownHeaderTextSplitter(
    headers_to_split_on=[("#", "h1"), ("##", "h2"), ("###", "h3")],
    strip_headers=False,
)

def structure_aware(markdown: str) -> list[dict]:
    chunks = []
    for section in md_splitter.split_text(markdown):          # one Document per section
        path = " > ".join(v for k, v in section.metadata.items() if k.startswith("h"))
        for piece in recursive.split_text(section.page_content):   # long sections → sub-split
            chunks.append({"text": piece, "section_path": path})
    return chunks

# --- 3. Code-aware: split at class / def boundaries, not mid-function -----
py_splitter = RecursiveCharacterTextSplitter.from_language(
    language=Language.PYTHON, chunk_size=1200, chunk_overlap=0,   # characters here
)

# --- 4. Parent–child (small-to-big) ------------------------------------------
# Embed small children for precise matching; hand the LLM the bigger parent.
def parent_child(markdown: str):
    parents, children = [], []
    big = RecursiveCharacterTextSplitter.from_tiktoken_encoder(chunk_size=1500, chunk_overlap=0)
    small = RecursiveCharacterTextSplitter.from_tiktoken_encoder(chunk_size=200, chunk_overlap=20)
    for p_i, parent in enumerate(big.split_text(markdown)):
        parents.append({"parent_id": p_i, "text": parent})                 # stored, NOT embedded
        for child in small.split_text(parent):
            children.append({"parent_id": p_i, "text": child})              # embedded + indexed
    return parents, children`

export const SEMANTIC_PY = `# pip install chonkie   — a small, fast chunking library with many strategies
from chonkie import SemanticChunker

# Embeds each sentence, then starts a new chunk where similarity between
# neighbouring sentences drops below the threshold (= a topic shift).
chunker = SemanticChunker(
    embedding_model="minishlab/potion-base-8M",  # tiny static embedding model, CPU-fast
    threshold=0.6,
    chunk_size=512,
)
for c in chunker.chunk(text):
    print(c.token_count, c.text[:60])`

export const METADATA_JSON = `{
  "chunk_id":      "drive:1Hx9…#a41f09c2e7d15b3e",
  "doc_id":        "drive:1Hx9…",
  "tenant_id":     "acme",
  "acl":           ["group:finance", "user:priya@acme.com"],
  "source":        "google_drive",
  "uri":           "https://drive.google.com/file/d/1Hx9…",
  "title":         "Travel & Expense Policy 2026",
  "section_path":  "Travel Policy > International > Per-diem rates",
  "page":          7,
  "ord":           12,
  "lang":          "en",
  "doc_type":      "policy",
  "source_modified_at": "2026-11-28T09:14:00Z",
  "ingested_at":   "2026-12-01T02:00:11Z",
  "doc_version":   4,
  "content_hash":  "sha256:9f2c…",
  "parser":        "docling-2.x",
  "chunker":       "md-headings+recursive-400/60",
  "embed_model":   "voyage-4",
  "embed_dim":     1024,
  "context":       "From ACME's 2026 T&E policy, per-diem section…",
  "questions":     ["What is the London per-diem?", "…"]
}`

export const CONTEXT_BATCH_PY = `# Contextual chunk headers for a whole corpus, cheaply:
#   prompt caching  → the full document is paid for ~once per doc, not once per chunk
#   Message Batches → 50% off, results within 24h (fine for offline ingestion)
import anthropic
client = anthropic.Anthropic()

PROMPT = """Here is a chunk from the document above:
<chunk>{chunk}</chunk>
Write 1–2 sentences that situate this chunk within the whole document
(what it is about, which entity/period/section) to improve search retrieval.
Answer only with the context."""

def build_requests(doc_id: str, doc_text: str, chunks: list[dict]) -> list[dict]:
    reqs = []
    for c in chunks:
        reqs.append({
            "custom_id": c["chunk_id"].replace("#", "_")[:64],
            "params": {
                "model": "claude-haiku-5-5",
                "max_tokens": 150,
                "system": [{
                    "type": "text",
                    "text": f"<document>\\n{doc_text}\\n</document>",
                    "cache_control": {"type": "ephemeral"},   # same prefix for every chunk of this doc
                }],
                "messages": [{"role": "user", "content": PROMPT.format(chunk=c["text"])}],
            },
        })
    return reqs

# Group requests doc-by-doc so cache hits line up, then submit:
batch = client.messages.batches.create(requests=build_requests(doc_id, doc_text, chunks))
# …poll client.messages.batches.retrieve(batch.id) until processing_status == "ended",
# then stream client.messages.batches.results(batch.id) and store each text as chunk["context"].
# Embed  context + "\\n\\n" + chunk_text  (and index it for BM25 too).`

export const SCHEMA_SQL = `CREATE EXTENSION IF NOT EXISTS vector;

-- One row per source document: the "ledger" that makes sync incremental.
CREATE TABLE documents (
  doc_id        text PRIMARY KEY,              -- stable id from the source, e.g. 'drive:1Hx9…'
  tenant_id     text NOT NULL,
  uri           text NOT NULL,
  acl           text[] NOT NULL,               -- who may see it (copied onto every chunk)
  content_hash  text,                          -- sha256 of the raw bytes we last indexed
  pipeline_ver  text,                          -- parser+chunker+embed model "recipe" version
  status        text NOT NULL DEFAULT 'pending', -- pending | indexed | failed | deleted
  attempts      int  NOT NULL DEFAULT 0,
  last_error    text,
  source_modified_at timestamptz,
  indexed_at    timestamptz
);

-- One row per chunk. chunk_id is deterministic, so re-running is an idempotent upsert.
CREATE TABLE chunks (
  chunk_id      text PRIMARY KEY,
  doc_id        text NOT NULL REFERENCES documents(doc_id) ON DELETE CASCADE,
  tenant_id     text NOT NULL,
  acl           text[] NOT NULL,
  ord           int  NOT NULL,                 -- position in the document
  section_path  text,
  text          text NOT NULL,
  context       text,                          -- contextual header (optional)
  chunk_hash    text NOT NULL,
  embed_model   text NOT NULL,                 -- never mix models in one index!
  embedding     vector(1024) NOT NULL
);
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX ON chunks (tenant_id);
CREATE INDEX ON chunks USING gin (acl);
CREATE INDEX ON chunks (doc_id);

-- Where each connector got to, so a crash resumes instead of restarting.
CREATE TABLE sync_state (source text PRIMARY KEY, cursor text, updated_at timestamptz);`

export const WORKER_PY = `"""
ingest_worker.py — a resumable, incremental ingestion worker.
  source changes ─► parse ─► chunk ─► embed (only new chunks) ─► upsert ─► delete stale

pip install "psycopg[binary]" pgvector numpy voyageai docling langchain-text-splitters tiktoken
"""
import hashlib, logging, random, time
from dataclasses import dataclass
from typing import Iterator, Literal

import numpy as np
import psycopg
import voyageai
from pgvector.psycopg import register_vector

from parsing import parse_to_markdown          # e.g. the Docling snippet above
from chunking import structure_aware           # heading-aware + recursive splitter

log = logging.getLogger("ingest")
EMBED_MODEL, EMBED_DIM = "voyage-4", 1024
PIPELINE_VER = f"docling2|md+rec400/60|{EMBED_MODEL}@{EMBED_DIM}"   # bump → re-index
BATCH, MAX_ATTEMPTS = 128, 5
vo = voyageai.Client()                          # reads VOYAGE_API_KEY


@dataclass
class Change:
    doc_id: str
    op: Literal["upsert", "delete"]
    uri: str = ""
    tenant_id: str = ""
    acl: tuple[str, ...] = ()
    modified_at: str | None = None


def sha256(b: bytes | str) -> str:
    return hashlib.sha256(b if isinstance(b, bytes) else b.encode()).hexdigest()


def chunk_id(doc_id: str, text: str, seen: dict[str, int]) -> str:
    """Content-addressed id: an unchanged paragraph keeps its id (and embedding)
    even if text is inserted above it. 'seen' disambiguates repeated paragraphs."""
    h = sha256(text)[:16]
    n = seen.get(h, 0); seen[h] = n + 1
    return f"{doc_id}#{h}" + (f"-{n}" if n else "")


def embed_with_backoff(texts: list[str]) -> list[list[float]]:
    """Batch embed with exponential backoff + jitter on 429s / 5xx / timeouts."""
    out: list[list[float]] = []
    for i in range(0, len(texts), BATCH):
        batch = texts[i:i + BATCH]
        for attempt in range(6):
            try:
                r = vo.embed(batch, model=EMBED_MODEL, input_type="document",
                             output_dimension=EMBED_DIM)
                out.extend(r.embeddings)
                break
            except (voyageai.error.RateLimitError, voyageai.error.ServiceUnavailableError,
                    voyageai.error.Timeout, voyageai.error.APIConnectionError) as e:
                if attempt == 5:
                    raise
                sleep = min(60, 2 ** attempt) + random.random()   # 1s,2s,4s… + jitter
                log.warning("embed retry %s in %.1fs: %s", attempt + 1, sleep, e)
                time.sleep(sleep)
    return out


def index_document(conn: psycopg.Connection, ch: Change, raw: bytes) -> str:
    """Make the index match this document exactly. Safe to run twice."""
    raw_hash = sha256(raw)
    row = conn.execute("SELECT content_hash, pipeline_ver FROM documents WHERE doc_id=%s",
                       (ch.doc_id,)).fetchone()
    if row and row[0] == raw_hash and row[1] == PIPELINE_VER:
        # ① content unchanged → skip the expensive work, but permissions may have changed!
        with conn.transaction():
            conn.execute("UPDATE documents SET acl=%s WHERE doc_id=%s", (list(ch.acl), ch.doc_id))
            conn.execute("UPDATE chunks SET acl=%s WHERE doc_id=%s AND acl IS DISTINCT FROM %s",
                         (list(ch.acl), ch.doc_id, list(ch.acl)))
        return "unchanged"

    markdown = parse_to_markdown(raw, ch.uri)                 # ② parse + clean
    seen: dict[str, int] = {}
    chunks = [{**c, "ord": i, "chunk_id": chunk_id(ch.doc_id, c["text"], seen)}
              for i, c in enumerate(structure_aware(markdown))]  # ③ chunk
    if not chunks:
        raise ValueError("parser produced no text (scanned PDF without OCR?)")

    # ④ Reuse embeddings for chunks we already have (same id + same model).
    ids = [c["chunk_id"] for c in chunks]
    have = {cid for (cid,) in conn.execute(
        "SELECT chunk_id FROM chunks WHERE chunk_id = ANY(%s) AND embed_model=%s",
        (ids, EMBED_MODEL))}
    todo = [c for c in chunks if c["chunk_id"] not in have]
    vecs = embed_with_backoff([f"{c['section_path']}\\n\\n{c['text']}" for c in todo])

    with conn.transaction():                                  # ⑤ atomic swap per doc
        conn.execute("""
            INSERT INTO documents (doc_id, tenant_id, uri, acl, status, source_modified_at)
            VALUES (%s,%s,%s,%s,'pending',%s)
            ON CONFLICT (doc_id) DO UPDATE SET uri=EXCLUDED.uri, acl=EXCLUDED.acl,
              tenant_id=EXCLUDED.tenant_id, source_modified_at=EXCLUDED.source_modified_at""",
            (ch.doc_id, ch.tenant_id, ch.uri, list(ch.acl), ch.modified_at))
        for c, v in zip(todo, vecs):
            conn.execute("""
                INSERT INTO chunks (chunk_id, doc_id, tenant_id, acl, ord, section_path,
                                    text, chunk_hash, embed_model, embedding)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                ON CONFLICT (chunk_id) DO NOTHING""",
                (c["chunk_id"], ch.doc_id, ch.tenant_id, list(ch.acl), c["ord"],
                 c["section_path"], c["text"], sha256(c["text"]), EMBED_MODEL, np.array(v)))
        # Existing chunks: refresh position + permissions (ACLs change without content changing!)
        conn.execute("""
            UPDATE chunks SET acl=%s, tenant_id=%s,
              ord = array_position(%s::text[], chunk_id) - 1
            WHERE doc_id=%s AND chunk_id = ANY(%s)""",
            (list(ch.acl), ch.tenant_id, ids, ch.doc_id, ids))
        # ⑥ Delete chunks that no longer exist in the new version of the doc
        stale = conn.execute("DELETE FROM chunks WHERE doc_id=%s AND NOT (chunk_id = ANY(%s))",
                             (ch.doc_id, ids)).rowcount
        conn.execute("""UPDATE documents SET content_hash=%s, pipeline_ver=%s, status='indexed',
                        attempts=0, last_error=NULL, indexed_at=now() WHERE doc_id=%s""",
                     (raw_hash, PIPELINE_VER, ch.doc_id))
    log.info("indexed %s: %d chunks, %d embedded, %d reused, %d stale removed",
             ch.doc_id, len(chunks), len(todo), len(have), stale)
    return "indexed"


def delete_document(conn: psycopg.Connection, doc_id: str) -> None:
    with conn.transaction():
        conn.execute("DELETE FROM chunks WHERE doc_id=%s", (doc_id,))
        # keep a tombstone row so a late, out-of-order "upsert" event can't resurrect it
        conn.execute("UPDATE documents SET status='deleted', content_hash=NULL, indexed_at=now() "
                     "WHERE doc_id=%s", (doc_id,))


def run(source, conn: psycopg.Connection) -> None:
    """source.changes(cursor) yields (page_of_changes, next_cursor) — see the connector section."""
    cur = conn.execute("SELECT cursor FROM sync_state WHERE source=%s", (source.name,)).fetchone()
    cursor = cur[0] if cur else None
    for page, next_cursor in source.changes(cursor):
        stats = {"indexed": 0, "unchanged": 0, "deleted": 0, "failed": 0}
        for ch in page:
            try:
                if ch.op == "delete":
                    delete_document(conn, ch.doc_id); stats["deleted"] += 1
                else:
                    stats[index_document(conn, ch, source.fetch(ch))] += 1
            except Exception as e:                     # one bad doc must not stop the run
                stats["failed"] += 1
                log.exception("failed %s", ch.doc_id)
                conn.execute("""
                    INSERT INTO documents (doc_id, tenant_id, uri, acl, status, attempts, last_error)
                    VALUES (%s,%s,%s,%s,'failed',1,%s)
                    ON CONFLICT (doc_id) DO UPDATE SET status='failed',
                      attempts = documents.attempts + 1, last_error = EXCLUDED.last_error""",
                    (ch.doc_id, ch.tenant_id, ch.uri, list(ch.acl), repr(e)[:2000]))
                # docs with attempts >= MAX_ATTEMPTS are your dead-letter queue: alert + inspect
        # Checkpoint only AFTER the page is done → a crash replays at most one page (idempotent!)
        conn.execute("""INSERT INTO sync_state VALUES (%s,%s,now())
                        ON CONFLICT (source) DO UPDATE SET cursor=EXCLUDED.cursor, updated_at=now()""",
                     (source.name, next_cursor))
        log.info("page done %s cursor=%s", stats, next_cursor)


if __name__ == "__main__":
    from connectors import DriveSource                  # your connector (see above)
    with psycopg.connect("postgresql://localhost/rag", autocommit=True) as conn:
        register_vector(conn)
        run(DriveSource(folder_id="…"), conn)`

export const QDRANT_PY = `# Same idea on Qdrant. Point ids must be UUIDs or integers,
# so derive a *deterministic* UUID from the chunk id with uuid5.
import uuid
from qdrant_client import QdrantClient, models

qc = QdrantClient(url="http://localhost:6333")
NS = uuid.UUID("6f1c3e1a-0000-4000-8000-000000000000")    # any fixed namespace

def point_id(chunk_id: str) -> str:
    return str(uuid.uuid5(NS, chunk_id))                    # same input → same UUID, forever

def upsert_doc(collection: str, doc_id: str, chunks: list[dict], vectors: list[list[float]]):
    qc.upsert(collection, wait=True, points=[
        models.PointStruct(
            id=point_id(c["chunk_id"]), vector=v,
            payload={"doc_id": doc_id, "chunk_id": c["chunk_id"], "tenant_id": c["tenant_id"],
                     "acl": c["acl"], "text": c["text"], "section_path": c["section_path"],
                     "embed_model": "voyage-4"},
        ) for c, v in zip(chunks, vectors)
    ])
    # Delete this doc's points that are NOT in the new chunk set (stale chunks)
    keep = [point_id(c["chunk_id"]) for c in chunks]
    qc.delete(collection, wait=True, points_selector=models.FilterSelector(filter=models.Filter(
        must=[models.FieldCondition(key="doc_id", match=models.MatchValue(value=doc_id))],
        must_not=[models.HasIdCondition(has_id=keep)],
    )))

# Index the payload fields you filter on (tenant_id as a tenant key = faster per-tenant search)
qc.create_payload_index("docs_v2", "tenant_id",
    field_schema=models.KeywordIndexParams(type=models.KeywordIndexType.KEYWORD, is_tenant=True))
qc.create_payload_index("docs_v2", "doc_id", field_schema=models.PayloadSchemaType.KEYWORD)`

export const CONNECTOR_PY = `# A pull connector for Google Drive using the Changes API.
# The "page token" is the cursor: store it, and next run asks "what changed since?"
from googleapiclient.discovery import build

class DriveSource:
    name = "google_drive"

    def __init__(self, creds):
        self.svc = build("drive", "v3", credentials=creds)

    def changes(self, cursor: str | None):
        if cursor is None:                       # first run: full backfill, then switch to changes
            start = self.svc.changes().getStartPageToken().execute()["startPageToken"]  # BEFORE listing
            for page in self._full_listing():    # files().list(...) every file once
                yield page, None                 # crash mid-backfill → redo it (it's idempotent)
            cursor = start                       # edits made during the backfill get replayed
        while True:
            resp = self.svc.changes().list(
                pageToken=cursor, includeRemoved=True, pageSize=100,
                fields="nextPageToken,newStartPageToken,changes(fileId,removed,file(id,name,"
                       "mimeType,modifiedTime,md5Checksum,trashed,permissions(emailAddress,role)))",
            ).execute()
            page = [self._to_change(c) for c in resp["changes"]]
            if "nextPageToken" in resp:
                cursor = resp["nextPageToken"]; yield page, cursor
            else:                                # caught up: remember where "now" is
                yield page, resp["newStartPageToken"]; return

    def _to_change(self, c):
        f = c.get("file") or {}
        if c.get("removed") or f.get("trashed"):
            return Change(doc_id=f"drive:{c['fileId']}", op="delete")
        acl = tuple(f"user:{p['emailAddress']}" for p in f.get("permissions", []) if "emailAddress" in p)
        return Change(doc_id=f"drive:{f['id']}", op="upsert", acl=acl,
                      uri=f"https://drive.google.com/file/d/{f['id']}",
                      tenant_id="acme", modified_at=f.get("modifiedTime"))
    # fetch(change) → files().get_media(...) for binaries, files().export(...) for Google Docs`

export const BLUEGREEN_PY = `# Blue/green re-index with Qdrant collection aliases.
# Queries always hit the alias "docs"; you never point the app at a physical collection.
from qdrant_client import QdrantClient, models
qc = QdrantClient(url="http://localhost:6333")

# 1) Build green next to blue (new model → new dimension is fine: it's a new collection)
qc.create_collection("docs_v3", vectors_config=models.VectorParams(size=1536, distance=models.Distance.COSINE))
backfill_all_documents(target="docs_v3", embed_model="new-model")   # + dual-write new changes to both

# 2) Gate on evaluation: the golden set must not regress
assert recall_at_k("docs_v3", golden_set, k=10) >= recall_at_k("docs", golden_set, k=10) - 0.005

# 3) Atomic flip — one call, no downtime, instant rollback = flip back
qc.update_collection_aliases(change_aliases_operations=[
    models.DeleteAliasOperation(delete_alias=models.DeleteAlias(alias_name="docs")),
    models.CreateAliasOperation(create_alias=models.CreateAlias(collection_name="docs_v3", alias_name="docs")),
])
# 4) Keep docs_v2 for a few days, then drop it.`

export const BLUEGREEN_SQL = `-- pgvector flavour: the app reads a VIEW; swap what the view points at.
CREATE TABLE chunks_v3 (LIKE chunks INCLUDING ALL);
ALTER TABLE chunks_v3 ALTER COLUMN embedding TYPE vector(1536);
-- … backfill chunks_v3, build its HNSW index, run evals …
BEGIN;
  CREATE OR REPLACE VIEW chunks_live AS SELECT * FROM chunks_v3;  -- atomic for readers
COMMIT;`

export const JOBS_SQL = `-- The simplest durable work queue: a Postgres table + SKIP LOCKED.
-- Any number of workers can run this loop; each row is claimed by exactly one.
UPDATE ingest_jobs SET status='running', started_at=now(), worker=$1
WHERE id = (
  SELECT id FROM ingest_jobs
  WHERE status='queued' AND run_after <= now()
  ORDER BY priority DESC, id
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
RETURNING id, doc_id, op;
-- On failure: status='queued', attempts=attempts+1, run_after=now()+backoff
-- When attempts >= 5: status='dead'   ← dead-letter queue, alert on it`

export const ERASURE_SQL = `-- Right-to-erasure (GDPR Art. 17) for one person: every copy, every derived artefact.
BEGIN;
  -- 1) Find docs about/by the subject (assumes you extracted subject_ids at ingestion)
  CREATE TEMP TABLE erase AS
    SELECT doc_id FROM documents WHERE subject_ids @> ARRAY['person:8812'];
  -- 2) Chunks + vectors (embeddings are derived personal data too)
  DELETE FROM chunks WHERE doc_id IN (SELECT doc_id FROM erase);
  -- 3) Tombstone so a stale connector page can't re-ingest it
  UPDATE documents SET status='deleted', content_hash=NULL
    WHERE doc_id IN (SELECT doc_id FROM erase);
  INSERT INTO erasure_log (subject, doc_count, at) VALUES ('person:8812', (SELECT count(*) FROM erase), now());
COMMIT;
-- 4) Then: purge parsed-markdown cache, raw-file blob store, contextual-header cache,
--    the shadow (green) index if a re-index is in flight, and backups per your retention policy.`
