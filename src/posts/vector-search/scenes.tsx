import type { ReactElement } from 'react'
import { FlowPlayer, IsoBlock, IsoConnector, IsoLabel, IsoOrb, IsoPlatform, IsoScene, IsoText } from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. Contrastive training                                                    */
/* -------------------------------------------------------------------------- */
export function ContrastiveScene() {
  return (
    <IsoScene unit={40} maxHeight={330} label="Contrastive learning: a query is pulled toward its matching passage and pushed away from non-matching passages">
      <IsoPlatform x={0} y={0} w={9.5} d={6} />
      <IsoBlock x={4} y={2.4} z={0.25} h={0.7} color="violet" icon="❓" label="Query" sublabel="“reset my password”" />
      <IsoBlock x={7.2} y={0.6} z={0.25} h={0.7} color="green" icon="✅" label="Positive" sublabel="“Settings → Reset password”" labelPos="top" />
      <IsoBlock x={1.2} y={4.2} z={0.25} h={0.7} color="red" icon="🪤" label="Hard negative" sublabel="“Admin password policy”" />
      <IsoBlock x={0.6} y={0.8} z={0.25} h={0.7} color="slate" icon="🧾" label="Easy negative" sublabel="“Pricing page”" labelPos="top" />
      <IsoConnector from={[5.0, 2.6, 0.6]} to={[7.2, 1.3, 0.6]} color="green" packets={2} label="pull together" />
      <IsoConnector from={[4.0, 3.1, 0.6]} to={[2.2, 4.4, 0.6]} color="red" dashed packets={1} label="push apart" />
      <IsoConnector from={[4.0, 2.6, 0.6]} to={[1.6, 1.3, 0.6]} color="red" dashed packets={1} />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. HNSW: layered graph search                                              */
/* -------------------------------------------------------------------------- */
type NodeDef = { id: string; x: number; y: number; layers: number[] }
const NODES: NodeDef[] = [
  { id: 'A', x: 1, y: 0.62, layers: [0, 1, 2] },
  { id: 'B', x: 5, y: 2.11, layers: [0, 1, 2] },
  { id: 'C', x: 2.4, y: 2.85, layers: [0, 1] },
  { id: 'D', x: 6.9, y: 1.74, layers: [0, 1] },
  { id: 'E', x: 6.2, y: 2.91, layers: [0] },
  { id: 'F', x: 2.2, y: 1.55, layers: [0] },
  { id: 'G', x: 4.1, y: 0.68, layers: [0] },
  { id: 'H', x: 7.4, y: 3.16, layers: [0] },
  { id: 'I', x: 4.9, y: 3.41, layers: [0] },
]
const EDGES: Record<number, [string, string][]> = {
  2: [['A', 'B']],
  1: [
    ['A', 'B'],
    ['A', 'C'],
    ['B', 'C'],
    ['B', 'D'],
  ],
  0: [
    ['A', 'F'],
    ['A', 'G'],
    ['F', 'C'],
    ['G', 'B'],
    ['B', 'D'],
    ['D', 'E'],
    ['D', 'H'],
    ['E', 'I'],
    ['C', 'I'],
    ['B', 'E'],
  ],
}
/** search-path edges, keyed `${layer}${from}${to}` */
const PATH_EDGES = ['2AB', '1BD', '0DE', '0DH', '0EI']
const LZ = [0, 4.4, 8.8]
const Q = { x: 6.6, y: 2.6 }
const byId = (id: string) => NODES.find((n) => n.id === id)!

export function HnswFlow() {
  return (
    <FlowPlayer
      title="HNSW search, layer by layer"
      steps={[
        {
          title: 'A stack of graphs',
          body: 'Every vector lives on layer 0. Each one is also promoted to higher layers with exponentially decreasing probability, so upper layers are sparse “express lanes” with long-range links — like a skip list, but for nearest neighbours.',
          active: NODES.flatMap((n) => n.layers.map((l) => `${n.id}${l}`)),
        },
        {
          title: 'Start at the entry point, top layer',
          body: 'A search always begins at one fixed entry point on the top layer. The red orb marks where the query vector would sit.',
          active: ['A2', 'Q2'],
        },
        {
          title: 'Greedy hops on the sparse layer',
          body: 'Look at your neighbours; jump to whichever is closer to the query. Repeat until no neighbour is closer. Long links cover a big chunk of space per hop.',
          active: ['A2', 'B2', '2AB', 'Q2'],
        },
        {
          title: 'Drop down and keep going',
          body: 'From the local best, go down one layer (same node) and continue greedily with the denser links there. B → D gets us closer.',
          active: ['B2', 'B1', 'vB', 'D1', '1BD', 'Q1'],
        },
        {
          title: 'Layer 0: beam search with efSearch',
          body: (
            <>
              On the bottom layer, instead of one greedy walker we keep a priority list of the best <code>efSearch</code> candidates seen so far and
              expand their neighbours until the list stops improving. Bigger <code>efSearch</code> = more nodes visited = higher recall, more latency.
            </>
          ),
          active: ['D1', 'vD', 'D0', 'E0', 'H0', 'I0', '0DE', '0DH', '0EI', 'Q0'],
        },
        {
          title: 'Return the top-k',
          body: 'The best k candidates (here E, H, I) come back. We compared against ~6 of 9 vectors; at 10M vectors a typical search touches a few thousand. That is the whole trick: O(log N)-ish instead of O(N).',
          active: ['E0', 'H0', 'I0', 'Q0'],
        },
      ]}
    >
      {({ isActive, isDim }) => {
        const out: ReactElement[] = []
        LZ.forEach((z, l) => {
          out.push(<IsoPlatform key={`p${l}`} x={0} y={0} w={8.4} d={4.1} z={z} h={0.12} color={l === 0 ? 'paper' : 'white'} glass={l > 0} />)
          out.push(<IsoText key={`t${l}`} x={0.25} y={3.95} z={z + 0.15} text={l === 0 ? 'LAYER 0 · EVERY VECTOR' : l === 1 ? 'LAYER 1' : 'LAYER 2 · EXPRESS LANES'} size={10} color="#b9ae9c" />)
          for (const [a, b] of EDGES[l]) {
            const key = `${l}${a}${b}`
            const A = byId(a)
            const B = byId(b)
            const on = isActive(key)
            out.push(
              <IsoConnector
                key={key}
                from={[A.x, A.y, z + 0.33]}
                to={[B.x, B.y, z + 0.33]}
                color={on ? 'red' : 'slate'}
                animated={on}
                arrow={on}
                packets={1}
                width={on ? 3 : 1.5}
                active={on}
                dim={!on && !PATH_EDGES.includes(key) && isDim(key)}
              />,
            )
          }
          for (const n of NODES.filter((nn) => nn.layers.includes(l))) {
            const id = `${n.id}${l}`
            out.push(
              <IsoBlock
                key={id}
                x={n.x - 0.25}
                y={n.y - 0.25}
                z={z + 0.15}
                w={0.5}
                d={0.5}
                h={0.35}
                color={n.id === 'A' ? 'yellow' : 'blue'}
                topText={n.id}
                active={isActive(id)}
                dim={isDim(id)}
              />,
            )
          }
          out.push(<IsoOrb key={`q${l}`} x={Q.x} y={Q.y} z={z + 0.2} r={0.2} color="red" active={isActive(`Q${l}`)} dim={isDim(`Q${l}`)} />)
        })
        // descents between layers
        out.push(<IsoConnector key="vB" from={[byId('B').x, byId('B').y, LZ[2] + 0.1]} to={[byId('B').x, byId('B').y, LZ[1] + 0.55]} color="violet" dashed active={isActive('vB')} dim={!isActive('vB')} />)
        out.push(<IsoConnector key="vD" from={[byId('D').x, byId('D').y, LZ[1] + 0.1]} to={[byId('D').x, byId('D').y, LZ[0] + 0.55]} color="violet" dashed active={isActive('vD')} dim={!isActive('vD')} />)
        out.push(<IsoLabel key="lq" x={Q.x} y={Q.y} z={0.2} text="query" variant="dark" dy={30} />)
        out.push(<IsoLabel key="le" x={1} y={1} z={LZ[2] + 0.7} text="entry point" dy={-10} />)
        return (
          <IsoScene unit={32} maxHeight={620} sort={false} label="Three stacked layers of an HNSW graph with a search path descending from the top layer to the query on layer 0">
            {out}
          </IsoScene>
        )
      }}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Filtering strategies                                                    */
/* -------------------------------------------------------------------------- */
const COLS = 6
const ROWS = 4
const CELLS = Array.from({ length: COLS * ROWS }, (_, i) => ({ i, x: 0.7 + (i % COLS) * 1.35, y: 0.7 + Math.floor(i / COLS) * 1.35 }))
const ACME = new Set([0, 5, 14, 17, 20, 23])
const FQ = { x: 3.9, y: 2.6 }
const dist = (c: { x: number; y: number }) => Math.hypot(c.x + 0.3 - FQ.x, c.y + 0.3 - FQ.y)
const TOP10 = new Set([...CELLS].sort((a, b) => dist(a) - dist(b)).slice(0, 10).map((c) => c.i))
const SURVIVORS = [...TOP10].filter((i) => ACME.has(i))
const ACME_ORDER = [...ACME].sort((a, b) => dist(CELLS[a]) - dist(CELLS[b]))

export function FilterFlow() {
  return (
    <FlowPlayer
      title="Three ways to answer “nearest chunks WHERE tenant = acme”"
      steps={[
        { title: 'The setup', body: '24 chunks in one index. Only 6 (orange) belong to tenant acme — a 25% filter. In real life it is often 0.1%: one customer out of thousands.', active: ['acme', 'q'] },
        { title: 'Post-filter, step 1: ANN ignores the filter', body: 'Ask the index for the 10 nearest chunks to the query, regardless of tenant.', active: ['top10', 'q'] },
        {
          title: 'Post-filter, step 2: apply the WHERE afterwards',
          body: `Drop the ones that aren’t acme. You asked for 10 results and got ${SURVIVORS.length}. With a 0.1% filter you’d usually get zero — the classic “filter kills recall” bug.`,
          active: ['survivors', 'rejected', 'q'],
        },
        { title: 'Pre-filter: WHERE first, then exact scan', body: 'Find all acme rows (via a normal B-tree/payload index), then brute-force just those. Perfect recall and great when few rows match — but it gets slow when the filter matches millions.', active: ['acme', 'scan', 'q'] },
        {
          title: 'Filter-aware graph traversal',
          body: 'Walk the ANN graph but only count nodes that pass the filter, with extra edges or 2-hop expansion so the walk doesn’t get stranded (Qdrant filterable HNSW / ACORN, Weaviate ACORN, pgvector iterative scans). The modern default.',
          active: ['acme', 'walk', 'q'],
        },
      ]}
    >
      {({ step, isActive }) => (
        <IsoScene unit={40} maxHeight={380} label="A grid of chunks; some belong to tenant acme; a query searches with different filtering strategies">
          <IsoPlatform x={0} y={0} w={8.6} d={6} />
          {CELLS.map((c) => {
            const acme = ACME.has(c.i)
            let on = false
            let color: 'orange' | 'white' | 'red' = acme ? 'orange' : 'white'
            if (isActive('acme') && acme) on = true
            if (isActive('top10') && TOP10.has(c.i)) on = true
            if (step === 2) {
              if (SURVIVORS.includes(c.i)) on = true
              else if (TOP10.has(c.i)) {
                on = true
                color = 'red'
              }
            }
            return (
              <IsoBlock
                key={c.i}
                x={c.x}
                y={c.y}
                z={0.25}
                w={0.6}
                d={0.6}
                h={on ? 0.6 : 0.3}
                color={color}
                topText={step === 2 && color === 'red' ? '✕' : undefined}
                active={on && color !== 'red'}
                dim={!on}
              />
            )
          })}
          <IsoOrb x={FQ.x} y={FQ.y} z={0.5} r={0.28} color="violet" icon="🔎" active={isActive('q')} />
          {isActive('scan') &&
            ACME_ORDER.map((i) => <IsoConnector key={`s${i}`} from={[FQ.x, FQ.y, 0.7]} to={[CELLS[i].x + 0.3, CELLS[i].y + 0.3, 0.7]} color="aqua" dashed packets={1} arrow={false} />)}
          {isActive('walk') &&
            ACME_ORDER.slice(0, 4).map((i, k) => {
              const from = k === 0 ? [FQ.x, FQ.y, 0.7] : [CELLS[ACME_ORDER[k - 1]].x + 0.3, CELLS[ACME_ORDER[k - 1]].y + 0.3, 0.7]
              return <IsoConnector key={`w${i}`} from={from as [number, number, number]} to={[CELLS[i].x + 0.3, CELLS[i].y + 0.3, 0.7]} color="green" packets={1} />
            })}
          <IsoLabel x={FQ.x} y={FQ.y} z={0.25} text={step === 2 ? `got ${SURVIVORS.length} of 10` : 'query (tenant acme)'} variant="dark" dy={-64} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
