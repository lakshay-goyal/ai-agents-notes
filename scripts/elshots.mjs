import { chromium } from 'playwright'
const [url, prefix] = process.argv.slice(2)
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 1000 } })
const errs = []; p.on('pageerror', e => errs.push(String(e)))
await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(800)
const figs = await p.locator('article figure, article .not-prose.my-10').all()
let i = 0
for (const f of figs) { await f.scrollIntoViewIfNeeded(); await p.waitForTimeout(700); try { await f.screenshot({ path: `${prefix}_${String(i).padStart(2,'0')}.png` }) } catch {} ; i++ }
console.log('figures:', i, errs.length ? 'ERR ' + errs.join(' | ') : 'no errors')
await b.close()
