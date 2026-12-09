import { lazy, Suspense, useEffect, useState, type ComponentType, type LazyExoticComponent } from 'react'
import { Link, useParams } from 'react-router'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, Clock } from 'lucide-react'
import { PARTS, POSTS, partOf, postBySlug, type PostMeta } from '@/content/posts'
import { toggleRead, useReadPosts } from '@/lib/progress'

/**
 * Chapter components are lazy-loaded. Create each `lazy()` ONCE and cache it:
 * recreating it during render makes React's Suspense/transition retry with a
 * brand-new (still unresolved) component, which shows the old chapter forever
 * until a manual refresh.
 */
const chapterCache = new Map<string, LazyExoticComponent<ComponentType>>()

function chapterFor(post: PostMeta): LazyExoticComponent<ComponentType> {
  let Content = chapterCache.get(post.slug)
  if (!Content) {
    Content = lazy(post.load)
    chapterCache.set(post.slug, Content)
  }
  return Content
}

const LEVEL_CLS = {
  Beginner: 'bg-aqua-soft text-aqua-ink',
  Intermediate: 'bg-blue-soft text-blue',
  Advanced: 'bg-pink-soft text-pink-ink',
}

function Sidebar({ current }: { current: string }) {
  const read = useReadPosts()
  return (
    <nav className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-3 pb-10 no-scrollbar">
      {PARTS.map((part) => (
        <div key={part.id} className="mb-5">
          <div className="mb-1.5 flex items-center gap-1.5 px-2 text-[11px] font-bold uppercase tracking-widest text-muted">
            <span>{part.emoji}</span> {part.n}. {part.title}
          </div>
          {POSTS.filter((p) => p.part === part.id).map((p) => {
            const isCur = p.slug === current
            const done = read.includes(p.slug)
            return (
              <Link
                key={p.slug}
                to={`/post/${p.slug}`}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13.5px] leading-snug transition ${isCur ? 'bg-card font-semibold text-ink shadow-soft' : 'text-ink-soft hover:bg-line/40 hover:text-ink'}`}
              >
                <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] ${done ? 'bg-aqua text-on-solid' : 'border border-line-strong'}`}>{done && '✓'}</span>
                <span>{p.title}</span>
              </Link>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

function Toc({ slug }: { slug: string }) {
  const [items, setItems] = useState<{ id: string; text: string }[]>([])
  const [activeId, setActiveId] = useState<string>('')

  useEffect(() => {
    const collect = () => {
      const hs = Array.from(document.querySelectorAll('article h2[id]')) as HTMLElement[]
      setItems(hs.map((h) => ({ id: h.id, text: (h.textContent ?? '').replace(/#$/, '').trim() })))
    }
    collect()
    const art = document.querySelector('article')
    const mo = new MutationObserver(() => collect())
    if (art) mo.observe(art, { childList: true, subtree: true })
    return () => mo.disconnect()
  }, [slug])

  useEffect(() => {
    const on = () => {
      let cur = ''
      for (const it of items) {
        const el = document.getElementById(it.id)
        if (el && el.getBoundingClientRect().top < 140) cur = it.id
      }
      setActiveId(cur)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [items])

  if (!items.length) return null
  return (
    <div className="sticky top-24">
      <div className="mb-3 text-[11px] font-bold uppercase tracking-widest text-muted">On this page</div>
      <ul className="space-y-1 border-l border-line">
        {items.map((it) => (
          <li key={it.id}>
            <button
              onClick={() => document.getElementById(it.id)?.scrollIntoView({ behavior: 'smooth' })}
              className={`-ml-px block border-l-2 py-1 pl-3 text-left text-[13px] leading-snug transition ${activeId === it.id ? 'border-accent font-medium text-ink' : 'border-transparent text-muted hover:text-ink'}`}
            >
              {it.text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function PostPage() {
  const { slug = '' } = useParams()
  const post = postBySlug(slug)
  const read = useReadPosts()
  const Content = post ? chapterFor(post) : null

  if (!post || !Content) {
    return (
      <div className="mx-auto max-w-xl px-5 py-32 text-center">
        <div className="text-6xl">🧭</div>
        <h1 className="mt-4 font-display text-3xl font-semibold">Chapter not found</h1>
        <Link to="/" className="mt-6 inline-block text-accent underline">
          Back to all chapters
        </Link>
      </div>
    )
  }

  const idx = POSTS.findIndex((p) => p.slug === slug)
  const prev = POSTS[idx - 1]
  const next = POSTS[idx + 1]
  const part = partOf(post.part)
  const done = read.includes(slug)

  return (
    <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-8 px-5 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_200px]">
      <aside className="hidden pt-10 lg:block">
        <Sidebar current={slug} />
      </aside>

      <div className="min-w-0 pt-10">
        <div className="mx-auto max-w-[760px]">
          <motion.header key={slug} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-full bg-card px-3 py-1 font-medium text-ink-soft shadow-soft">
                {part.emoji} Part {part.n} · {part.title}
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${LEVEL_CLS[post.level]}`}>{post.level}</span>
              <span className="flex items-center gap-1 text-muted">
                <Clock size={14} /> {post.minutes} min read
              </span>
            </div>
            <div className="mt-7 text-6xl">{post.emoji}</div>
            <h1 className="mt-4 font-display text-[2.6rem] font-semibold leading-[1.1] tracking-tight text-ink sm:text-[3.2rem]">
              <span className="mr-3 text-accent/50">{String(post.n).padStart(2, '0')}</span>
              {post.title}
            </h1>
            <p className="mt-4 text-xl leading-relaxed text-muted">{post.subtitle}</p>
            <hr className="mt-9 border-line" />
          </motion.header>

          <article className="prose-blog mt-8">
            <Suspense
              fallback={
                <div className="space-y-4 py-10">
                  {[90, 75, 85, 60].map((w, i) => (
                    <div key={i} className="h-4 animate-pulse rounded bg-line" style={{ width: `${w}%` }} />
                  ))}
                </div>
              }
            >
              <Content />
            </Suspense>
          </article>

          <div className="mt-16 flex justify-center">
            <button
              onClick={() => toggleRead(slug)}
              className={`flex items-center gap-2 rounded-full px-6 py-3 font-semibold shadow-soft transition ${done ? 'bg-aqua text-on-solid' : 'border-2 border-dashed border-aqua/60 bg-card text-ink hover:bg-aqua-soft'}`}
            >
              <Check size={18} /> {done ? 'Marked as read — nice work!' : 'Mark this chapter as read'}
            </button>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {prev ? (
              <Link to={`/post/${prev.slug}`} className="group rounded-2xl border border-line bg-card p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-accent/40">
                <div className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted">
                  <ArrowLeft size={14} /> Previous
                </div>
                <div className="mt-2 font-display text-lg font-semibold text-ink group-hover:text-accent">
                  {prev.emoji} {prev.title}
                </div>
              </Link>
            ) : (
              <div />
            )}
            {next && (
              <Link to={`/post/${next.slug}`} className="group rounded-2xl border border-line bg-card p-5 text-right shadow-soft transition hover:-translate-y-0.5 hover:border-accent/40">
                <div className="flex items-center justify-end gap-1 text-xs font-semibold uppercase tracking-wider text-muted">
                  Next <ArrowRight size={14} />
                </div>
                <div className="mt-2 font-display text-lg font-semibold text-ink group-hover:text-accent">
                  {next.emoji} {next.title}
                </div>
              </Link>
            )}
          </div>
        </div>
      </div>

      <aside className="hidden pt-10 xl:block">
        <Toc slug={slug} />
      </aside>
    </div>
  )
}
