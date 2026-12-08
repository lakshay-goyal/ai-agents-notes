import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { postBySlug } from '@/content/posts'

/** Link to another chapter by slug. <PostLink to="memory-and-rag">memory chapter</PostLink> */
export function PostLink({ to, children }: { to: string; children?: ReactNode }) {
  const p = postBySlug(to)
  return (
    <Link to={`/post/${to}`} className="text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent">
      {children ?? (p ? `${p.emoji} ${p.title}` : to)}
    </Link>
  )
}
