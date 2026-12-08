/* Code samples for the "Retrieval, reranking & context assembly" chapter. */

export const REWRITE_PY = `import anthropic
from typing import Literal
from pydantic import BaseModel, Field

client = anthropic.Anthropic()

class QueryPlan(BaseModel):
    # Field descriptions are part of the prompt: the model reads them.
    standalone: str = Field(description="Latest question rewritten to make sense WITHOUT history")
    variants: list[str] = Field(description="2-3 paraphrases: synonyms, product names, acronyms")
    sub_questions: list[str] = Field(description="One query per needed fact if multi-part, else []")
    filters: dict[str, str] = Field(description="Filters the user clearly implies, e.g. {'year': '2024'}")
    route: Literal["docs", "tickets", "sql", "web", "none"]   # none = chit-chat

SYSTEM = """You turn a chat turn into a search plan for our help-center index.
Allowed filter keys: product, doc_type, year, region.
Only add a filter if the user clearly implies it. Never answer the question yourself."""

def plan_query(history: list[dict], question: str) -> QueryPlan:
    # Only the last few turns matter for resolving "it" / "that one": keep it small and fast.
    recent = "\\n".join(f"{m['role']}: {m['content']}" for m in history[-6:])
    resp = client.messages.parse(
        model="claude-haiku-5-5",          # small + fast: this sits on the hot path
        max_tokens=1024,
        system=SYSTEM,
        messages=[{"role": "user",
                   "content": f"<history>\\n{recent}\\n</history>\\n<question>{question}</question>"}],
        output_format=QueryPlan,          # validated pydantic object back, no hand parsing
    )
    return resp.parsed_output

# history: user "How do I export invoices?"  assistant "Settings → Billing → Export…"
# plan_query(history, "does it work for 2024 ones too?") →
#   standalone  = "Can invoices from 2024 be exported?"
#   variants    = ["export historical invoices 2024", "download past invoices previous year"]
#   filters     = {"product": "billing", "year": "2024"}   route = "docs"`

export const HYDE_PY = `def hyde_query_vector(question: str) -> list[float]:
    """HyDE: embed a *fake answer* instead of the question.
    Answers look like documents, so they land closer to real documents in vector space."""
    fake = client.messages.create(
        model="claude-haiku-5-5",
        max_tokens=300,
        messages=[{"role": "user", "content":
            f"Write a short passage from our product docs that would answer:\\n{question}\\n"
            "It's fine to guess details — it is only used for search, never shown."}],
    ).content[-1].text
    # Embed it as a *document*, not a query — it's playing the part of a document.
    return vo.embed([fake], model="voyage-4", input_type="document").embeddings[0]`

export const RERANK_TABS = [
  {
    label: 'Cohere',
    lang: 'python' as const,
    title: 'cohere_rerank.py',
    code: `import cohere

co = cohere.ClientV2()  # reads CO_API_KEY

def rerank_cohere(query: str, docs: list[str], top_n: int = 20):
    resp = co.rerank(
        model="rerank-v5.0-fast",   # or "rerank-v5.0-pro" for max quality (check docs for current IDs)
        query=query,
        documents=docs,             # plain strings, or YAML/JSON-ish strings with title + body
        top_n=top_n,
    )
    # results are sorted best-first; .index points back into your docs list
    return [(r.index, r.relevance_score) for r in resp.results]`,
  },
  {
    label: 'Voyage',
    lang: 'python' as const,
    title: 'voyage_rerank.py',
    code: `import voyageai

vo = voyageai.Client()  # reads VOYAGE_API_KEY

def rerank_voyage(query: str, docs: list[str], top_k: int = 20):
    # Instruction-following rerankers let you steer relevance in plain English.
    steered = "Prefer official documentation over forum posts. Query: " + query
    resp = vo.rerank(query=steered, documents=docs, model="rerank-3-lite", top_k=top_k)
    return [(r.index, r.relevance_score) for r in resp.results]`,
  },
  {
    label: 'Open-source (self-hosted)',
    lang: 'python' as const,
    title: 'local_rerank.py',
    code: `from sentence_transformers import CrossEncoder

# Runs on your own GPU/CPU: no per-call fees, data never leaves your VPC.
# Other strong open models: mixedbread-ai/mxbai-rerank-large-v2, Qwen/Qwen3-Reranker-4B,
# jinaai/jina-reranker-v3 (listwise; check its licence before commercial use).
model = CrossEncoder("BAAI/bge-reranker-v2-m3", max_length=1024)

def rerank_local(query: str, docs: list[str], top_k: int = 20):
    ranked = model.rank(query, docs, top_k=top_k)   # [{"corpus_id": i, "score": s}, ...]
    return [(r["corpus_id"], float(r["score"])) for r in ranked]`,
  },
  {
    label: 'LLM listwise',
    lang: 'python' as const,
    title: 'llm_rerank.py',
    code: `from pydantic import BaseModel

class Ranking(BaseModel):
    ids: list[int]   # passage ids, most relevant first; omit irrelevant ones

def rerank_llm(query: str, docs: list[str], keep: int = 8) -> list[int]:
    """Listwise reranking: the LLM sees ALL candidates at once and orders them.
    Slow and pricey — use on a small shortlist (<= ~30) after a cheap reranker,
    or when relevance needs real reasoning ("which policy applies to contractors in DE?")."""
    listing = "\\n".join(f"[{i}] {d[:600]}" for i, d in enumerate(docs))
    resp = client.messages.parse(
        model="claude-haiku-5-5",
        max_tokens=1024,
        messages=[{"role": "user", "content":
            f"Query: {query}\\n\\nPassages:\\n{listing}\\n\\n"
            f"Return the ids of the {keep} passages that best help answer the query, best first."}],
        output_format=Ranking,
    )
    return resp.parsed_output.ids[:keep]`,
  },
]

export const RRF_PY = `def weighted_rrf(rankings: dict[str, list[str]], weights: dict[str, float] | None = None,
                 k: int = 60) -> list[tuple[str, float]]:
    """Fuse several ranked lists of doc ids. Uses ranks only — raw scores are ignored,
    so BM25's 0-30 range and cosine's 0-1 range never have to be calibrated."""
    weights = weights or {}
    fused: dict[str, float] = {}
    for name, ids in rankings.items():
        w = weights.get(name, 1.0)
        for rank, doc_id in enumerate(ids, start=1):
            fused[doc_id] = fused.get(doc_id, 0.0) + w / (k + rank)
    return sorted(fused.items(), key=lambda kv: kv[1], reverse=True)

weighted_rrf({
    "bm25":   ["A", "B", "C", "D"],
    "vector": ["C", "A", "E", "B"],
})
# → [('A', 0.0325), ('C', 0.0323), ('B', 0.0318), ('E', 0.0159), ('D', 0.0156)]`

export const MMR_PY = `import numpy as np

def mmr(query_vec: np.ndarray, doc_vecs: np.ndarray, k: int = 8, lam: float = 0.7) -> list[int]:
    """Maximal Marginal Relevance: greedily pick docs that are relevant to the query
    but NOT redundant with what we've already picked. Vectors must be L2-normalised.
    lam=1.0 → pure relevance; lam=0.5 → strong diversity."""
    relevance = doc_vecs @ query_vec            # cosine similarity to the query
    selected: list[int] = []
    candidates = list(range(len(doc_vecs)))
    while candidates and len(selected) < k:
        if selected:
            # how similar is each candidate to its closest already-selected doc?
            redundancy = (doc_vecs[candidates] @ doc_vecs[selected].T).max(axis=1)
        else:
            redundancy = np.zeros(len(candidates))
        scores = lam * relevance[candidates] - (1 - lam) * redundancy
        best = candidates[int(np.argmax(scores))]
        selected.append(best)
        candidates.remove(best)
    return selected`

export const PROMPT_LAYOUT = `<system>
You answer questions about Acme's products using ONLY the documents provided.
Cite every factual sentence with the document id in brackets, like [doc-3].
If the documents don't contain the answer, say "I couldn't find this in the docs" and
suggest who to contact. Never guess prices, dates or limits.
</system>

<documents>                                  ← stable-ish, long → goes FIRST
  <document id="doc-1" source="help/billing/export.md" updated="2026-10-02">
    <title>Exporting invoices</title>
    <content>Go to Settings → Billing → Export. You can export invoices from the last 7 years…</content>
  </document>
  <document id="doc-2" source="changelog/2026-09.md" updated="2026-09-18">
    …
  </document>
</documents>

<question>                                   ← short, volatile → goes LAST
Can I export my 2024 invoices as CSV?
</question>`

export const SEARCH_RESULT_PY = `def answer_with_citations(question: str, hits: list[Hit]) -> dict:
    # One search_result block per retrieved chunk. Split a chunk into several text
    # blocks if you want finer-grained citations — Claude cites whole blocks.
    results = [
        {
            "type": "search_result",
            "source": h.url,                       # shows up verbatim in the citation
            "title": h.title,
            "content": [{"type": "text", "text": p} for p in h.paragraphs],
            "citations": {"enabled": True},
        }
        for h in hits
    ]
    resp = client.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=4096,
        system="Answer only from the search results. If they don't answer the question, say so.",
        messages=[{"role": "user", "content": [*results, {"type": "text", "text": question}]}],
    )
    answer, cites = [], []
    for block in resp.content:
        if block.type != "text":
            continue
        answer.append(block.text)
        for c in block.citations or []:            # type == "search_result_location"
            cites.append({"source": c.source, "title": c.title, "quote": c.cited_text,
                          "result": c.search_result_index})
    return {"answer": "".join(answer), "citations": cites}`

export const SEARCH_TOOL_JSON = `{
  "name": "search_knowledge_base",
  "description": "Hybrid search over Acme's help center, runbooks and changelogs. Returns up to 8 passages with ids, titles, dates and relevance scores. Use specific keywords (error codes, product names). Call again with a DIFFERENT query if results look off-topic; after 3 unsuccessful searches, tell the user what you could not find.",
  "input_schema": {
    "type": "object",
    "properties": {
      "query":    { "type": "string", "description": "Standalone search query — no pronouns." },
      "doc_type": { "type": "string", "enum": ["any", "guide", "runbook", "changelog", "policy"] },
      "since":    { "type": "string", "format": "date", "description": "Only docs updated after this date." }
    },
    "required": ["query"],
    "additionalProperties": false
  },
  "strict": true
}`

export const SERVICE_PY = `"""retrieval_service.py — the query-time pipeline as one function.
rewrite → hybrid retrieve (with filters) → RRF → rerank → threshold → MMR → assemble with ids.
"""
import asyncio, time
from dataclasses import dataclass
import cohere, numpy as np, voyageai
# plan_query(), weighted_rrf() and mmr() are the functions shown earlier in this chapter.

co = cohere.ClientV2()
vo = voyageai.Client()

FIRST_STAGE_K = 100          # recall-oriented: cast a wide net
RERANK_KEEP = 20             # precision-oriented shortlist
FINAL_K = 8                  # what actually goes into the prompt
MIN_RERANK_SCORE = 0.30      # below this we'd rather abstain (tune on your golden set!)
CONTEXT_TOKEN_BUDGET = 6_000

@dataclass
class Chunk:
    id: str
    doc_id: str
    title: str
    url: str
    text: str
    updated: str
    vec: np.ndarray            # stored, L2-normalised document embedding

async def retrieve(question: str, history: list[dict], user: "User", store: "HybridStore") -> dict:
    t0 = time.perf_counter()

    # 1) Understand + rewrite (small model, structured output) — see plan_query() above.
    plan = plan_query(history, question)
    if plan.route == "none":
        return {"context": "", "chunks": [], "abstain": False, "plan": plan}

    # 2) Hybrid retrieval for every query variant, in parallel.
    #    ACL filter is NOT optional: users must never retrieve docs they can't open.
    queries = [plan.standalone, *plan.variants, *plan.sub_questions][:5]
    filters = {**plan.filters, "acl_groups": user.groups}
    q_vecs = vo.embed(queries, model="voyage-4", input_type="query").embeddings

    async def one(q: str, v: list[float]):
        bm25, dense = await asyncio.gather(
            store.keyword_search(q, filters, limit=FIRST_STAGE_K),
            store.vector_search(v, filters, limit=FIRST_STAGE_K),
        )
        return {f"bm25:{q}": [c.id for c in bm25], f"dense:{q}": [c.id for c in dense]}, bm25 + dense

    results = await asyncio.gather(*(one(q, v) for q, v in zip(queries, q_vecs)))
    rankings, pool = {}, {}
    for r, chunks in results:
        rankings.update(r)
        pool.update({c.id: c for c in chunks})

    # 3) Fuse all lists with RRF (ranks only — no score calibration needed).
    fused = weighted_rrf(rankings)[:FIRST_STAGE_K]
    candidates = [pool[cid] for cid, _ in fused]

    # 4) Rerank the fused shortlist with a cross-encoder against the STANDALONE query.
    rr = co.rerank(model="rerank-v5.0-fast", query=plan.standalone,
                   documents=[f"{c.title}\\n{c.text}" for c in candidates], top_n=RERANK_KEEP)
    reranked = [(candidates[r.index], r.relevance_score) for r in rr.results]

    # 5) Abstain if even the best evidence is weak — better "I don't know" than a confident guess.
    if not reranked or reranked[0][1] < MIN_RERANK_SCORE:
        return {"context": "", "chunks": [], "abstain": True, "plan": plan}
    reranked = [(c, s) for c, s in reranked if s >= MIN_RERANK_SCORE]

    # 6) Diversify: drop near-duplicates (same answer copied across 5 pages) with MMR.
    q_vec = np.asarray(q_vecs[0])
    picked = mmr(q_vec, np.stack([c.vec for c, _ in reranked]), k=FINAL_K, lam=0.7)
    final = [reranked[i] for i in sorted(picked)]          # keep reranker order among the picked

    # 7) Assemble within a token budget, best first, each with a stable id for citations.
    blocks, used = [], 0
    for n, (c, score) in enumerate(final, start=1):
        cost = len(c.text) // 4                            # rough tokens; use count_tokens for precision
        if used + cost > CONTEXT_TOKEN_BUDGET:
            break
        blocks.append(
            f'<document id="doc-{n}" source="{c.url}" updated="{c.updated}">\\n'
            f"<title>{c.title}</title>\\n<content>{c.text}</content>\\n</document>"
        )
        used += cost

    log_retrieval(question, plan, final, latency_ms=(time.perf_counter() - t0) * 1000)  # for evals later!
    return {"context": "<documents>\\n" + "\\n".join(blocks) + "\\n</documents>",
            "chunks": [c for c, _ in final[: len(blocks)]], "abstain": False, "plan": plan}`

export const EVAL_PY = `"""eval_retrieval.py — offline retrieval metrics on a golden set.
golden.jsonl lines look like: {"q": "...", "relevant": ["chunk-12", "chunk-98"], "grades": {"chunk-12": 3, "chunk-98": 1}}
"""
import json, math, statistics

def recall_at_k(ranked: list[str], relevant: set[str], k: int) -> float:
    return len(set(ranked[:k]) & relevant) / len(relevant)

def precision_at_k(ranked: list[str], relevant: set[str], k: int) -> float:
    return len(set(ranked[:k]) & relevant) / k

def hit_at_k(ranked: list[str], relevant: set[str], k: int) -> float:
    return 1.0 if set(ranked[:k]) & relevant else 0.0

def reciprocal_rank(ranked: list[str], relevant: set[str]) -> float:
    for i, cid in enumerate(ranked, start=1):
        if cid in relevant:
            return 1.0 / i
    return 0.0

def ndcg_at_k(ranked: list[str], grades: dict[str, int], k: int) -> float:
    dcg = sum((2 ** grades.get(cid, 0) - 1) / math.log2(i + 1) for i, cid in enumerate(ranked[:k], start=1))
    ideal = sorted(grades.values(), reverse=True)[:k]
    idcg = sum((2 ** g - 1) / math.log2(i + 1) for i, g in enumerate(ideal, start=1))
    return dcg / idcg if idcg else 0.0

def evaluate(search_fn, path="golden.jsonl", k=10) -> dict:
    rows = [json.loads(l) for l in open(path)]
    m = {"recall@k": [], "precision@k": [], "hit@k": [], "mrr": [], "ndcg@k": []}
    for row in rows:
        ranked = search_fn(row["q"])                     # list of chunk ids, best first
        rel = set(row["relevant"])
        m["recall@k"].append(recall_at_k(ranked, rel, k))
        m["precision@k"].append(precision_at_k(ranked, rel, k))
        m["hit@k"].append(hit_at_k(ranked, rel, k))
        m["mrr"].append(reciprocal_rank(ranked, rel))
        m["ndcg@k"].append(ndcg_at_k(ranked, row.get("grades", {c: 1 for c in rel}), k))
    return {name: round(statistics.mean(v), 3) for name, v in m.items()} | {"n": len(rows), "k": k}

# Ablation: change ONE knob at a time, same golden set, compare.
for name, fn in {"dense only": dense_search, "hybrid+rrf": hybrid_search,
                 "hybrid+rrf+rerank": hybrid_rerank_search}.items():
    print(f"{name:22s}", evaluate(fn, k=10))`

export const SYNTH_PY = `class QuestionList(BaseModel):
    questions: list[str]

def synth_questions(chunk: Chunk, n: int = 2) -> list[dict]:
    """Bootstrap a golden set: ask an LLM to write questions a real user might ask
    that THIS chunk answers. Then have humans review a sample — synthetic sets are
    too 'easy' (they reuse the chunk's own words) unless you push for paraphrase."""
    resp = client.messages.parse(
        model="claude-sonnet-5-5",
        max_tokens=1024,
        messages=[{"role": "user", "content":
            f"<chunk>{chunk.text}</chunk>\\n"
            f"Write {n} questions a customer might type that this chunk answers. "
            "Use casual wording and DIFFERENT vocabulary from the chunk. No question may be "
            "answerable without this chunk's specific facts."}],
        output_format=QuestionList,
    )
    return [{"q": q, "relevant": [chunk.id], "synthetic": True} for q in resp.parsed_output.questions]`

export const SEMANTIC_CACHE_PY = `CACHE_SIM = 0.95      # very high: "reset password" ≠ "reset MFA" can still be 0.9 similar!

def cached_answer(question: str, user: "User") -> str | None:
    q_vec = embed_query(question)
    hit = cache_index.nearest(q_vec, filters={"tenant": user.tenant, "acl_hash": user.acl_hash})
    if hit and hit.similarity >= CACHE_SIM and hit.index_version == CURRENT_INDEX_VERSION:
        metrics.incr("semantic_cache.hit")
        return hit.answer
    return None

def store_answer(question: str, user: "User", answer: str, source_ids: list[str]):
    cache_index.upsert(vector=embed_query(question), answer=answer,
                       tenant=user.tenant, acl_hash=user.acl_hash,
                       index_version=CURRENT_INDEX_VERSION,     # bump on re-index → old entries die
                       source_ids=source_ids,                   # evict when any source doc changes
                       ttl_seconds=24 * 3600)`
