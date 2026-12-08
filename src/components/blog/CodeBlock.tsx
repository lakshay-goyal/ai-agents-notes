import { useState } from 'react'
import { Highlight, themes } from 'prism-react-renderer'
import { Check, Copy } from 'lucide-react'
import '@/lib/prism'

export type CodeLang =
  | 'python'
  | 'typescript'
  | 'tsx'
  | 'javascript'
  | 'jsx'
  | 'json'
  | 'yaml'
  | 'bash'
  | 'docker'
  | 'nginx'
  | 'toml'
  | 'ini'
  | 'hcl'
  | 'diff'
  | 'sql'
  | 'markdown'
  | 'go'
  | 'text'

const LANG_LABEL: Partial<Record<CodeLang, string>> = {
  python: 'Python',
  typescript: 'TypeScript',
  tsx: 'TSX',
  javascript: 'JavaScript',
  json: 'JSON',
  yaml: 'YAML',
  bash: 'Terminal',
  docker: 'Dockerfile',
  nginx: 'nginx',
  hcl: 'Terraform',
  sql: 'SQL',
}

export type CodeBlockProps = {
  code: string
  lang?: CodeLang
  /** file name or short title shown in the header */
  title?: string
  /** 1-based line numbers to highlight, e.g. [3, 4, 5] */
  highlight?: number[]
  /** show line numbers (default true for > 4 lines) */
  lineNumbers?: boolean
  /** tiny plain-English note shown under the code */
  caption?: string
}

/** Syntax-highlighted code with a copy button. Pass code as a template string; leading/trailing blank lines are trimmed. */
export function CodeBlock({ code, lang = 'python', title, highlight = [], lineNumbers, caption }: CodeBlockProps) {
  const [copied, setCopied] = useState(false)
  const src = code.replace(/^\n+|\s+$/g, '')
  const showNums = lineNumbers ?? src.split('\n').length > 4
  const prismLang = lang === 'text' ? 'markup' : lang
  return (
    <figure className="not-prose my-7">
      <div className="overflow-hidden rounded-2xl border border-[#2b2838] bg-[#1f1d2b] shadow-lift">
        <div className="flex items-center gap-3 border-b border-white/5 bg-white/[0.03] px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          </div>
          <span className="truncate font-mono text-xs text-white/60">{title ?? LANG_LABEL[lang] ?? lang}</span>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(src)
              setCopied(true)
              setTimeout(() => setCopied(false), 1400)
            }}
            className="ml-auto flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-white/50 transition hover:bg-white/10 hover:text-white"
            aria-label="Copy code"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <Highlight code={src} language={prismLang} theme={themes.oneDark}>
          {({ tokens, getLineProps, getTokenProps }) => (
            <pre className="overflow-x-auto py-4 font-mono text-[13.5px] leading-[1.7]" style={{ background: 'transparent' }}>
              {tokens.map((line, i) => {
                const hl = highlight.includes(i + 1)
                const { key: _k, ...lineProps } = getLineProps({ line }) as ReturnType<typeof getLineProps> & { key?: unknown }
                return (
                  <div
                    key={i}
                    {...lineProps}
                    className={`flex px-4 ${hl ? 'border-l-2 border-[#a78bfa] bg-[#a78bfa]/12' : 'border-l-2 border-transparent'}`}
                  >
                    {showNums && <span className="mr-4 inline-block w-6 shrink-0 select-none text-right text-white/25">{i + 1}</span>}
                    <span className="whitespace-pre">
                      {line.map((token, k) => {
                        const { key: _tk, ...tp } = getTokenProps({ token }) as ReturnType<typeof getTokenProps> & { key?: unknown }
                        return <span key={k} {...tp} />
                      })}
                    </span>
                  </div>
                )
              })}
            </pre>
          )}
        </Highlight>
      </div>
      {caption && <figcaption className="mt-2.5 px-1 text-sm text-muted">{caption}</figcaption>}
    </figure>
  )
}

/** Several code blocks behind tabs — e.g. the same thing in Python and TypeScript. */
export function CodeTabs({ tabs, caption }: { tabs: (CodeBlockProps & { label: string })[]; caption?: string }) {
  const [i, setI] = useState(0)
  const t = tabs[i]
  return (
    <div className="not-prose my-7">
      <div className="mb-[-1px] flex gap-1 overflow-x-auto no-scrollbar">
        {tabs.map((tab, j) => (
          <button
            key={tab.label}
            onClick={() => setI(j)}
            className={`whitespace-nowrap rounded-t-xl px-4 py-2 text-sm font-medium transition ${
              j === i ? 'bg-[#1f1d2b] text-white' : 'text-muted hover:bg-line/60 hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="[&>figure]:mt-0">
        <CodeBlock {...t} caption={t.caption ?? caption} />
      </div>
    </div>
  )
}
