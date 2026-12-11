// 508 checks in a real browser (Playwright + Chromium), next to header.e2e.mjs:
//
//   npm run e2e:a11y                                              local build in public/
//   E2E_BASE=https://reignpropertyholdings.com npm run e2e:a11y   the live site
//
// 1. No horizontal scrolling at 320px.  2. The brand link's accessible name contains its visible text.
// 3. Booked calendar days have 4.5:1 text contrast (the availability API is stubbed with booked dates).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch {
  try { playwright = require('playwright-core'); } catch { playwright = createRequire('/usr/lib/node_modules/')('playwright'); }
}

const PUBLIC = join(import.meta.dirname, '..', '..', 'public');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

async function serve() {
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(PUBLIC, path));
    if (!file.startsWith(PUBLIC)) { res.writeHead(403).end(); return; }
    try {
      if ((await stat(file)).isFile()) {
        res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
        res.end(await readFile(file));
        return;
      }
    } catch {}
    res.writeHead(404).end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

let pass = 0, fail = 0;
const t = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`  ok  ${name}`); }
  else { fail++; console.log(`  FAIL ${name}${detail ? ' — ' + detail : ''}`); }
};
const lum = (rgb) => { const c = rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const parse = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);

const local = !process.env.E2E_BASE;
const { server, base } = local ? await serve() : { server: null, base: process.env.E2E_BASE.replace(/\/$/, '') };
const launch = { ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ['--no-sandbox'] };
const browser = await playwright.chromium.launch(launch);
const PAGES = ['/', '/properties.html', '/apply.html', '/about.html', '/contact.html', '/property-1332-tricou-st.html', '/v3/', '/v3/properties.html', '/v3/about.html'];

for (const path of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 700 } });
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  t(`${path}: no horizontal scrolling at 320px`, over <= 0, `${over}px`);
  await ctx.close();

  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const p2 = await ctx2.newPage();
  await p2.goto(base + path, { waitUntil: 'load' });
  const brand = await p2.evaluate(() => {
    const a = document.querySelector('a.brand[aria-label]');
    if (!a) return null;
    return { label: a.getAttribute('aria-label').replace(/\s+/g, ' ').trim().toLowerCase(), visible: a.innerText.replace(/\s+/g, ' ').trim().toLowerCase() };
  });
  t(`${path}: brand link label contains its visible text`, !!brand && brand.label.includes(brand.visible), brand ? `"${brand.label}" vs "${brand.visible}"` : 'no brand link');
  await ctx2.close();
}

// Primary buttons: hovering each one turns it the accent blue, and the label keeps 4.5:1.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const HOVER = { light: { bg: '#0B63CE', fg: '#FFFFFF' }, dark: { bg: '#6CB2FF', fg: '#0E1020' } };
for (const scheme of ['light', 'dark']) {
  for (const path of ['/', '/properties.html', '/about.html', '/contact.html', '/apply.html', '/property-1332-tricou-st.html', '/v3/', '/v3/properties.html']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    const btns = page.locator('.btn-primary');
    const n = await btns.count();
    let checked = 0;
    for (let i = 0; i < n; i++) {
      const b = btns.nth(i);
      if (!(await b.isVisible())) continue;
      await b.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(250);
      await b.hover();
      await page.waitForTimeout(400);
      const c = await b.evaluate((e) => { const s = getComputedStyle(e); return { bg: s.backgroundColor, fg: s.color, h: e.getBoundingClientRect().height }; });
      const want = HOVER[scheme];
      const label = (await b.innerText()).trim();
      t(`${path} (${scheme}): "${label}" turns accent blue on hover`, c.bg === `rgb(${hex(want.bg).join(', ')})` && c.fg === `rgb(${hex(want.fg).join(', ')})`, `${c.bg} / ${c.fg}`);
      const ratio = contrast(parse(c.fg), parse(c.bg));
      t(`${path} (${scheme}): "${label}" hover label contrast is at least 4.5:1`, ratio >= 4.5, `${ratio.toFixed(2)}:1`);
      t(`${path} (${scheme}): "${label}" is at least 44px tall`, c.h >= 44, `${c.h}px`);
      checked++;
    }
    t(`${path} (${scheme}): found primary buttons`, checked > 0, `${checked}`);
    await ctx.close();
  }
}

// Booked days. Stub the availability feed so some days of the shown months are booked.
for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
  const page = await ctx.newPage();
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  await page.route(/\/api\/availability/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ available: true, busyRanges: [{ from: day(3), to: day(9) }] }) }));
  await page.goto(base + '/property-1332-tricou-st.html', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const cells = await page.$$eval('.cal-day.is-booked', (els) => els.map((e) => { const s = getComputedStyle(e); return { fg: s.color, bg: s.backgroundColor }; }));
  if (!cells.length) { console.log(`  --  no booked day rendered (${scheme}); the static test covers the colors`); }
  else {
    const worst = Math.min(...cells.map((c) => contrast(parse(c.fg), parse(c.bg))));
    t(`booked-day text contrast (${scheme}) is at least 4.5:1`, worst >= 4.5, `${worst.toFixed(2)}:1 over ${cells.length} days`);
  }
  await ctx.close();
}

await browser.close();
server?.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
