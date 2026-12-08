// Usage: node scripts/shot.mjs <url> <out.png> [width] [fullPage]
import { chromium } from 'playwright'
const [url, out, width = '1440', full = 'true'] = process.argv.slice(2)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 }, deviceScaleFactor: 1 })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(1200)
// scroll through so whileInView animations fire
await page.evaluate(async () => {
  document.documentElement.style.scrollBehavior = 'auto'
  for (let y = 0; y < document.body.scrollHeight; y += 350) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 400)) }
  window.scrollTo(0, 0)
})
await page.waitForTimeout(800)
await page.screenshot({ path: out, fullPage: full === 'true' })
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors')
await browser.close()
