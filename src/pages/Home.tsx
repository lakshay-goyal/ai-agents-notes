import { Link, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { ArrowRight, Clock } from 'lucide-react'
import { PARTS, POSTS } from '@/content/posts'
import { useReadPosts } from '@/lib/progress'
import { IsoAgent, IsoBlock, IsoConnector, IsoDatabase, IsoOrb, IsoPerson, IsoPlatform, IsoScene, IsoServer, IsoText } from '@/components/iso'

function HeroScene() {
  return (
    <IsoScene unit={46} maxHeight={520} label="An AI agent in the middle of its world: an LLM brain, tools, memory and a user">
      <IsoPlatform x={0} y={0} w={7} d={6} color="#f1ebe0" />
      <IsoText x={2.3} y={5.75} z={0.25} text="AGENT RUNTIME" size={13} color="#b9ae9c" />

      {/* connectors */}
      <IsoConnector from={[3.6, 3.1, 0.9]} to={[1.6, 1.0, 1.4]} color="violet" bidirectional duration={2.4} arrow={false} />
      <IsoConnector from={[4.2, 2.8, 0.6]} to={[5.6, 1.0, 0.6]} color="blue" route="elbow-x" duration={1.8} />
      <IsoConnector from={[4.2, 3.4, 0.6]} to={[5.6, 3.1, 0.6]} color="orange" route="elbow-x" duration={2.1} />
      <IsoConnector from={[3.2, 3.9, 0.5]} to={[1.5, 4.6, 0.5]} color="aqua" route="elbow-y" duration={2.6} bidirectional arrow={false} />
      <IsoConnector from={[6.3, 5.2, 0.6]} to={[4.4, 4.1, 0.6]} color="pink" duration={2} />

      <IsoOrb x={1.4} y={1} z={1.1} r={0.65} color="violet" icon="🧠" label="LLM brain" labelPos="top" />
      <IsoAgent x={3} y={2.6} z={0.25} s={1.25} label="Your agent" active float />
      <IsoBlock x={5.3} y={0.5} z={0.25} w={0.9} d={0.9} h={0.8} color="blue" icon="🔍" label="Web search" />
      <IsoBlock x={5.3} y={2.6} z={0.25} w={0.9} d={0.9} h={0.6} color="orange" icon="🧮" label="Run code" />
      <IsoDatabase x={1.3} y={4.6} z={0.25} label="Memory" icon="💾" />
      <IsoServer x={3.3} y={0.4} z={0.25} s={0.8} units={2} label="APIs" labelPos="top" />
      <IsoPerson x={6.4} y={5.3} z={0.25} label="You" />
    </IsoScene>
  )
}

function Staircase() {
  const nav = useNavigate()
  return (
    <IsoScene unit={50} maxHeight={420} label="The learning path: eight parts, climbing like stairs">
      <IsoPlatform x={-0.3} y={-(PARTS.length - 1) * 1.3 - 0.3} w={1.6} d={(PARTS.length - 1) * 1.3 + 1.6} h={0.2} color="#efe8dc" />
      {PARTS.map((p, i) => (
        <IsoBlock
          key={p.id}
          x={0}
          y={-i * 1.3}
          z={0.2}
          w={1}
          d={1}
          h={0.45 + i * 0.45}
          color={p.color}
          icon={p.emoji}
          label={`${p.n}. ${p.title}`}
          labelPos="top"
          title={p.blurb}
          onClick={() => {
            nav('/')
            document.getElementById(`part-${p.id}`)?.scrollIntoView({ behavior: 'smooth' })
          }}
        />
      ))}
      <IsoAgent x={1.3} y={-(PARTS.length - 1) * 1.3 + 0.2} z={0.2} s={0.6} float label="you, climbing" />
    </IsoScene>
  )
}

export default function Home() {
  const read = useReadPosts()
  const totalMin = POSTS.reduce((a, p) => a + p.minutes, 0)
  const firstUnread = POSTS.find((p) => !read.includes(p.slug)) ?? POSTS[0]

  return (
    <div>
      {/* HERO */}
      <section className="paper-dots border-b border-line">
        <div className="mx-auto grid max-w-[1300px] items-center gap-6 px-5 pt-10 pb-16 lg:grid-cols-[1fr_1.15fr]">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-sm font-medium text-ink-soft shadow-soft">
              <span className="h-2 w-2 animate-pulse rounded-full bg-aqua" /> My personal field guide · {POSTS.length} chapters
            </div>
            <h1 className="mt-6 font-display text-[3rem] font-semibold leading-[1.03] tracking-tight text-ink sm:text-[4.2rem]">
              Master <span className="relative whitespace-nowrap text-accent">AI agents<svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" preserveAspectRatio="none"><path d="M2 9 Q 50 2 100 7 T 198 5" stroke="var(--color-yellow)" strokeWidth="4" fill="none" strokeLinecap="round" /></svg></span>
              <br />
              from zero to production.
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted">
              Plain-English, highly visual notes on how AI agents work, how RAG and memory really work under the hood, how to build agents with and without frameworks, and how to evaluate, secure, optimise and deploy them to the cloud.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={`/post/${firstUnread.slug}`} className="group flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-paper shadow-lift transition hover:bg-accent">
                {read.length ? 'Continue reading' : 'Start with chapter 1'} <ArrowRight size={18} className="transition group-hover:translate-x-1" />
              </Link>
              <a href="#chapters" onClick={(e) => { e.preventDefault(); document.getElementById('chapters')?.scrollIntoView({ behavior: 'smooth' }) }} className="rounded-full border border-line-strong bg-card px-6 py-3.5 font-semibold text-ink transition hover:border-accent">
                Browse chapters
              </a>
            </div>
            <div className="mt-10 flex gap-8 text-sm">
              {[
                [POSTS.length, 'chapters'],
                [PARTS.length, 'parts'],
                [`~${Math.round(totalMin / 60)}h`, 'of reading'],
                [`${read.length}`, 'read so far'],
              ].map(([v, l]) => (
                <div key={String(l)}>
                  <div className="font-display text-2xl font-semibold text-ink">{v}</div>
                  <div className="text-muted">{l}</div>
                </div>
              ))}
            </div>
          </motion.div>
          <div>
            <HeroScene />
          </div>
        </div>
      </section>

      {/* LEARNING PATH */}
      <section className="mx-auto max-w-[1100px] px-5 pt-20">
        <div className="text-center">
          <div className="text-sm font-bold uppercase tracking-widest text-accent">The learning path</div>
          <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink">Eight steps up the staircase 🪜</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted">Each part builds on the one before. Click a step to jump to its chapters.</p>
        </div>
        <div className="mt-6">
          <Staircase />
        </div>
      </section>

      {/* CHAPTERS */}
      <section id="chapters" className="mx-auto max-w-[1100px] scroll-mt-20 px-5 pt-16">
        {PARTS.map((part) => {
          const posts = POSTS.filter((p) => p.part === part.id)
          return (
            <div key={part.id} id={`part-${part.id}`} className="scroll-mt-24 pt-12">
              <div className="mb-5 flex items-end gap-4">
                <div className="text-4xl">{part.emoji}</div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-muted">Part {part.n}</div>
                  <h3 className="font-display text-2xl font-semibold text-ink">{part.title}</h3>
                </div>
                <p className="ml-auto hidden max-w-md text-right text-sm text-muted md:block">{part.blurb}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {posts.map((p, i) => {
                  const done = read.includes(p.slug)
                  return (
                    <motion.div key={p.slug} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                      <Link to={`/post/${p.slug}`} className="group relative flex h-full flex-col rounded-3xl border border-line bg-card p-6 shadow-soft transition hover:-translate-y-1 hover:border-accent/40 hover:shadow-lift">
                        <div className="flex items-start justify-between">
                          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-paper text-3xl transition group-hover:scale-110 group-hover:rotate-[-6deg]">{p.emoji}</span>
                          <span className="font-display text-3xl font-semibold text-line-strong">{String(p.n).padStart(2, '0')}</span>
                        </div>
                        <div className="mt-4 font-display text-xl font-semibold leading-snug text-ink group-hover:text-accent">{p.title}</div>
                        <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-muted">{p.subtitle}</p>
                        <div className="mt-4 flex items-center gap-3 text-xs text-muted">
                          <span className="flex items-center gap-1">
                            <Clock size={13} /> {p.minutes} min
                          </span>
                          <span>· {p.level}</span>
                          {done && <span className="ml-auto rounded-full bg-aqua-soft px-2 py-0.5 font-semibold text-aqua-ink">✓ Read</span>}
                        </div>
                      </Link>
                    </motion.div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </section>
    </div>
  )
}
