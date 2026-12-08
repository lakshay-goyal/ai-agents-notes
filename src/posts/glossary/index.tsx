import type { ReactElement } from 'react'
import {
  Callout,
  Figure,
  IsoBlock,
  IsoDocs,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoText,
  KeyTakeaways,
  Lead,
  PostLink,
  Section,
} from '@/kit'
import { GlossaryExplorer } from './GlossaryExplorer'
import { TERMS } from './terms'

const BOOK_COLORS = ['violet', 'blue', 'orange', 'aqua', 'yellow', 'pink', 'green', 'red'] as const
/** shelves: [z of the plank top, list of book widths] */
const SHELVES: [number, number[]][] = [
  [0.35, [0.28, 0.22, 0.3, 0.26, 0.2, 0.34, 0.24, 0.28, 0.22, 0.3, 0.26, 0.24, 0.3, 0.22, 0.28, 0.26, 0.2]],
  [1.2, [0.3, 0.24, 0.2, 0.32, 0.26, 0.22, 0.28, 0.3, 0.24, 0.2, 0.26, 0.3, 0.22, 0.28, 0.24, 0.3]],
  [2.05, [0.22, 0.28, 0.3, 0.24, 0.26, 0.2, 0.32, 0.24, 0.28, 0.22, 0.3, 0.26, 0.24, 0.28, 0.2]],
]

function Books() {
  const out: ReactElement[] = []
  SHELVES.forEach(([z, widths], si) => {
    let x = 0.75
    widths.forEach((w, bi) => {
      const h = 0.55 + ((bi * 7 + si * 3) % 4) * 0.06
      out.push(
        <IsoBlock
          key={`b${si}-${bi}`}
          x={x}
          y={0.35}
          z={z}
          w={w - 0.02}
          d={0.55}
          h={h}
          color={BOOK_COLORS[(bi * 3 + si * 5) % BOOK_COLORS.length]}
          shine={false}
        />,
      )
      x += w + 0.03
    })
  })
  return out
}

function LibraryScene() {
  return (
    <IsoScene unit={40} maxHeight={380} label="A cosy isometric library: a tall bookshelf of colourful books, a reading desk with notes and a reader.">
      <IsoPlatform x={0} y={0} w={7.5} d={5} />
      <IsoText x={7.2} y={0.6} z={0.25} text="THE AGENT LIBRARY" size={12} color="#b9ae9c" axis="y" />
      {/* back panel + side panels + planks */}
      <IsoBlock x={0.5} y={0.15} z={0.25} w={5.6} d={0.2} h={2.9} color="#a0715a" shine={false} />
      <IsoBlock x={0.5} y={0.35} z={0.25} w={0.2} d={0.6} h={2.9} color="#b8846b" shine={false} />
      <IsoBlock x={5.9} y={0.35} z={0.25} w={0.2} d={0.6} h={2.9} color="#b8846b" shine={false} />
      <IsoBlock x={0.7} y={0.35} z={0.25} w={5.2} d={0.6} h={0.1} color="#c99a80" shine={false} />
      <IsoBlock x={0.7} y={0.35} z={1.1} w={5.2} d={0.6} h={0.1} color="#c99a80" shine={false} />
      <IsoBlock x={0.7} y={0.35} z={1.95} w={5.2} d={0.6} h={0.1} color="#c99a80" shine={false} />
      <IsoBlock x={0.5} y={0.15} z={3.15} w={5.6} d={0.8} h={0.12} color="#a0715a" shine={false} />
      {Books()}
      {/* reading desk */}
      <IsoBlock x={2.6} y={2.6} z={0.25} w={2.2} d={1.2} h={0.75} color="yellow" topText="A–Z" />
      <IsoDocs x={3.7} y={2.75} z={1.0} s={0.7} count={4} />
      <IsoPerson x={3.4} y={4.45} z={0.25} label="You, learning" />
      <IsoOrb x={6.6} y={2.3} z={0.6} r={0.45} icon="📖" color="violet" label={`${TERMS.length} terms`} />
      <IsoLabel x={3.3} y={0.5} z={4.3} text="Every term from the course" variant="dark" />
    </IsoScene>
  )
}

export default function Post() {
  return (
    <>
      <Lead>
        Every bit of jargon from these notes, in one place, explained in one or two plain-English sentences. Search it, filter it by topic, jump by
        letter — and follow the links back to the chapter where each idea is explained properly.
      </Lead>

      <Figure bare>
        <LibraryScene />
      </Figure>

      <Callout type="eli5" title="How to use this page">
        <p>
          Type in the search box and the list filters as you type (it searches the definitions too, so “memory” finds RAG, sessions and
          compaction). Click a coloured chip to show only one topic — click several to combine them. The letters jump you down the page.
        </p>
      </Callout>

      <Section id="terms" emoji="📖">
        The glossary
      </Section>
      <GlossaryExplorer />

      <Section id="wrap-up" emoji="🎒">
        Wrap-up
      </Section>
      <Callout type="tip" title="Learning trick">
        <p>
          Pick five terms you <em>can’t</em> explain yet, read their definitions, then open the linked chapters. Explaining a term out loud in your own
          words (to a rubber duck, if needed) is the fastest way to make it stick.
        </p>
      </Callout>
      <KeyTakeaways
        items={[
          'Most agent jargon boils down to five ideas: a model, a loop, tools, memory (context) and checks (evals & guardrails).',
          'Basics → Building → Tools/Memory → Quality → Security → Production → Deployment is also a good learning order.',
          'When a new buzzword appears, ask: which of those five ideas is it really about?',
        ]}
      />
      <p>
        Back to the start: <PostLink to="llm-basics" /> · or revisit the map of frameworks in <PostLink to="frameworks-landscape" />.
      </p>
    </>
  )
}
