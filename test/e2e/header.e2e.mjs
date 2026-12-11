// Header navbar, end to end, in a real browser (Playwright + Chromium).
//
//   npm run e2e                                              local build in public/
//   E2E_BASE=https://reignpropertyholdings.com npm run e2e   the live site
//
// Not part of `npm test`: it needs Playwright and a browser, which CI does
// not install. Covers the live root pages and the /v3/ preview, at desktop
// and phone sizes, in light and dark, before and after scrolling.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch {
  try { playwright = require('playwright-core'); } catch {
    playwright = createRequire('/usr/lib/node_modules/')('playwright');
  }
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

const local = !process.env.E2E_BASE;
const { server, base } = local ? await serve() : { server: null, base: process.env.E2E_BASE.replace(/\/$/, '') };
const browser = await playwright.chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ['--no-sandbox'] });

const SITES = [
  { name: 'root', prefix: '/', toggle: true },
  { name: 'v3', prefix: '/v3/', toggle: true },
];
const PAGES = ['', 'properties.html', 'apply.html', 'about.html', 'contact.html', 'property-1332-tricou-st.html'];
const SIZES = [
  { name: 'desktop', viewport: { width: 1280, height: 800 } },
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];

// Is the centre of the element the topmost thing there (not covered)?
const onTop = (page, sel) => page.$eval(sel, (el) => {
  const r = el.getBoundingClientRect();
  const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return !!hit && (hit === el || el.contains(hit));
});

for (const site of SITES) {
  for (const size of SIZES) {
    for (const scheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: size.viewport, isMobile: size.isMobile, hasTouch: size.hasTouch, colorScheme: scheme });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const tag = `${site.name} ${size.name} ${scheme}`;
      const desktop = size.name === 'desktop';

      for (const p of PAGES) {
        const url = base + site.prefix + p;
        const res = await page.goto(url, { waitUntil: 'load' });
        const label = `${tag} ${site.prefix}${p}`;
        t(`${label}: loads`, res && res.ok(), res ? String(res.status()) : 'no response');
        await page.waitForTimeout(300);
        t(`${label}: starts at the top`, (await page.evaluate(() => scrollY)) === 0);
        t(`${label}: header at the top of the screen`, (await page.$eval('header', (h) => Math.round(h.getBoundingClientRect().top))) === 0);
        t(`${label}: no sideways scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        t(`${label}: brand links home`, await page.$eval('header a.brand', (a) => a.getAttribute('href')) === site.prefix);
        t(`${label}: Apply button visible and on top`, await page.isVisible('header .nav-cta .btn-primary') && await onTop(page, 'header .nav-cta .btn-primary'));
        if (desktop) {
          t(`${label}: Resident Login visible`, await page.isVisible('header .nav-portal'));
          t(`${label}: four nav links visible`, (await page.$$eval('header .nav-links a', (as) => as.filter((a) => a.offsetParent).length)) === 4);
        } else {
          t(`${label}: menu button visible`, await page.isVisible('header .nav-toggle'));
        }
        const sw = await page.$$('header [data-theme-flip], header [data-theme-switch]');
        t(`${label}: theme toggle ${site.toggle ? 'present' : 'absent'}`, site.toggle ? sw.length === 1 : sw.length === 0);
        if (site.toggle) {
          t(`${label}: toggle on top (not covered)`, await onTop(page, 'header [data-theme-flip]'));
          const h = await page.$eval('header [data-theme-flip]', (b) => b.getBoundingClientRect().height);
          t(`${label}: toggle is at least 44px tall`, h >= 44, String(h));
        }
      }

      // Nav links really navigate (desktop) / the menu opens and navigates (phone).
      await page.goto(base + site.prefix, { waitUntil: 'load' });
      if (desktop) {
        for (const [text, file] of [['Homes', 'properties.html'], ['How to apply', 'apply.html'], ['About', 'about.html'], ['Contact', 'contact.html']]) {
          await page.click(`header .nav-links a:has-text("${text}")`);
          await page.waitForLoadState('load');
          t(`${tag}: "${text}" opens ${file}`, page.url().endsWith(site.prefix + file), page.url());
          t(`${tag}: "${text}" marked current`, await page.$eval(`header .nav-links a:has-text("${text}")`, (a) => a.getAttribute('aria-current') === 'page'));
        }
        t(`${tag}: Resident Login goes to /portal`, await page.$eval('header .nav-portal', (a) => a.getAttribute('href')) === '/portal');
      } else {
        await page.click('header .nav-toggle');
        t(`${tag}: menu opens`, await page.isVisible('.mobile-panel a[href$="properties.html"]'));
        t(`${tag}: menu button says expanded`, await page.$eval('header .nav-toggle', (b) => b.getAttribute('aria-expanded')) === 'true');
        await page.click('.mobile-panel a[href$="properties.html"]');
        await page.waitForLoadState('load');
        t(`${tag}: menu link opens Homes`, page.url().endsWith(site.prefix + 'properties.html'), page.url());
      }

      // The toggle: flips, survives a page load, works after scrolling (when
      // the 3D logo and the cards are under the sticky header) and in the footer.
      if (site.toggle) {
        const theme = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        await page.goto(base + site.prefix, { waitUntil: 'load' });
        const before = await theme();
        await page.click('header [data-theme-flip]');
        const after = await theme();
        t(`${tag}: toggle changes the page colors`, before !== after, `${before} -> ${after}`);
        t(`${tag}: toggle reports its state`, await page.$eval('header [data-theme-flip]', (b) => b.getAttribute('aria-pressed')) === (scheme === 'light' ? 'true' : 'false'));
        await page.goto(base + site.prefix + 'about.html', { waitUntil: 'load' });
        t(`${tag}: choice kept on the next page`, (await theme()) === after);
        for (const y of [300, 700, 1400]) {
          await page.goto(base + site.prefix, { waitUntil: 'load' });
          await page.evaluate((y) => scrollTo(0, y), y);
          await page.waitForTimeout(100);
          t(`${tag}: scrolled ${y}px, toggle not covered`, await onTop(page, 'header [data-theme-flip]'));
          const b1 = await theme();
          await page.click('header [data-theme-flip]');
          t(`${tag}: scrolled ${y}px, toggle still works`, (await theme()) !== b1);
        }
        await page.goto(base + site.prefix, { waitUntil: 'load' });
        const f0 = await theme();
        await page.click('footer [data-theme-flip]');
        t(`${tag}: footer toggle works`, (await theme()) !== f0);
      }

      t(`${tag}: no script errors`, errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
}

await browser.close();
if (server) server.close();
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
