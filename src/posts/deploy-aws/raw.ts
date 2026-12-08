/**
 * Tagged template for code samples: keeps backslashes (bash line continuations, "\n" in Python)
 * exactly as written. Write `\${` for a literal `${` (e.g. GitHub Actions `\${{ secrets.X }}`)
 * and `\`` for a literal backtick.
 */
export const raw = (s: TemplateStringsArray, ...v: unknown[]) =>
  String.raw(s, ...v)
    .replace(/\\\$\{/g, '${')
    .replace(/\\`/g, '`')
