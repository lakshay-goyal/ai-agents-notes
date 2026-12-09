import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { motion, useScroll, useSpring } from 'motion/react'
import { BookOpen } from 'lucide-react'
import { POSTS } from '@/content/posts'
import { useReadPosts } from '@/lib/progress'
import { ThemeToggle } from './ThemeToggle'

export function Shell({ children }: { children: ReactNode }) {
  const loc = useLocation()
  const read = useReadPosts()
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30 })
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const target = (loc.state as { scrollTo?: string } | null)?.scrollTo
    if (target) {
      const t = window.setTimeout(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' }), 80)
      return () => window.clearTimeout(t)
    }
    window.scrollTo(0, 0)
  }, [loc.pathname, loc.state])

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const pct = Math.round((read.length / POSTS.length) * 100)

  return (
    <div className="min-h-screen">
      <header className={`sticky top-0 z-40 transition ${scrolled ? 'border-b border-line bg-paper/85 backdrop-blur-md' : 'bg-transparent'}`}>
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-lg shadow-soft">🤖</span>
            <span className="font-display text-[19px] font-semibold tracking-tight text-ink">
              AI Agents <span className="text-accent">Notes</span>
            </span>
          </Link>
          <nav className="ml-auto flex items-center gap-1 text-sm">
            <Link to="/" className="hidden rounded-lg px-3 py-2 font-medium text-ink-soft hover:bg-line/50 hover:text-ink sm:block">
              Home
            </Link>
            <Link to="/" state={{ scrollTo: 'chapters', at: Date.now() }} className="flex items-center gap-1.5 rounded-lg px-3 py-2 font-medium text-ink-soft hover:bg-line/50 hover:text-ink">
              <BookOpen size={16} /> Chapters
            </Link>
            <div className="ml-2 hidden items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 sm:flex" title="Chapters you've marked as read">
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-aqua transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-xs font-semibold text-ink-soft">
                {read.length}/{POSTS.length}
              </span>
            </div>
            <ThemeToggle className="ml-1.5" />
          </nav>
        </div>
        {loc.pathname.startsWith('/post/') && <motion.div className="absolute bottom-0 left-0 right-0 h-[3px] origin-left bg-gradient-to-r from-accent via-blue to-aqua" style={{ scaleX: progress }} />}
      </header>
      <main>{children}</main>
      <footer className="mt-24 border-t border-line py-10 text-center text-sm text-muted">
        Personal notes on building production-ready AI agents · made with 🧡 and a lot of isometric blocks
      </footer>
    </div>
  )
}
