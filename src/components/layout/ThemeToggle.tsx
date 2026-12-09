import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/theme'

/** Light / dark switch for the whole notebook. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const { isDark, toggle } = useTheme()
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`group relative flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-card text-ink-soft shadow-soft transition hover:border-accent/50 hover:text-accent ${className}`}
    >
      <Sun
        size={17}
        className={`absolute transition-all duration-300 ${isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`}
      />
      <Moon
        size={17}
        className={`absolute transition-all duration-300 ${isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`}
      />
    </button>
  )
}
