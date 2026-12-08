// The apply page's renter journey and the optional TurboTenant extras endpoint.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LISTINGS } from '../functions/_shared/turbotenant.js';
import { config, embedUrl, onRequest } from '../functions/api/turbotenant.js';

let pass = 0, fail = 0;
const t = (name, cond) => {
  if (cond) { pass++; console.log(`  ok  ${name}`); }
  else { fail++; console.log(`  FAIL ${name}`); }
};

const html = readFileSync(join(import.meta.dirname, '..', 'public', 'apply.html'), 'utf8');

// --- Journey structure --------------------------------------------------------
for (const id of ['step-home', 'step-ready', 'step-account', 'step-review', 'step-move-in']) {
  t(`has section #${id}`, new RegExp(`<section[^>]*id="${id}"`).test(html));
  t(`step nav links to #${id}`, html.includes(`href="#${id}"`));
}
t('loads apply.js after main.js', html.indexOf('js/apply.js') > html.indexOf('js/main.js'));
t('no iframe is hard-coded (embed is injected only when configured)', !/<iframe/i.test(html));
t('links the resident portal', html.includes('href="/portal"'));

// --- Home picker agrees with LISTINGS ----------------------------------------
for (const [slug, listing] of Object.entries(LISTINGS)) {
  const option = new RegExp(`<a[^>]*href="([^"]+)"[^>]*data-apply-slug="${slug}"`).exec(html);
  t(`${slug}: has a picker option`, !!option);
  if (!option) continue;
  if (listing.available === false) {
    t(`${slug}: closed listing links its page, not /apply`, option[1].replace(/^\//, '') === listing.page.replace(/^\//, ''));
  } else {
    t(`${slug}: open listing links /apply/${slug}`, option[1] === `/apply/${slug}`);
  }
}
t('every /apply/ link on the page is an open listing', [...html.matchAll(/href="\/apply\/([^"]+)"/g)].every(([, s]) => LISTINGS[s] && LISTINGS[s].available !== false));

// --- /api/turbotenant ---------------------------------------------------------
t('nothing configured -> all null', JSON.stringify(config({})) === JSON.stringify({ embed: null, showings: null, prescreen: null }));
t('embed uses the hash route', embedUrl({ TURBOTENANT_EMBED_OWNER_ID: 'abc123' }) === 'https://rental.turbotenant.com/embedpropertylist.html#/abc123');
t('embed id with unsafe characters is rejected', embedUrl({ TURBOTENANT_EMBED_OWNER_ID: 'abc"/><script>' }) === null);
t('embed id is trimmed', embedUrl({ TURBOTENANT_EMBED_OWNER_ID: '  abc123 ' }) !== null);
t('non-TurboTenant showing link is rejected', config({ TURBOTENANT_SHOWING_URL: 'https://evil.example/x' }).showings === null);
t('http showing link is rejected', config({ TURBOTENANT_SHOWING_URL: 'http://rental.turbotenant.com/x' }).showings === null);
{
  const c = config({ TURBOTENANT_PRESCREEN_URL: 'https://rental.turbotenant.com/prescreen/x' });
  t('prescreen link gets attribution', c.prescreen && c.prescreen.includes('utm_source=reignpropertyholdings.com') && c.prescreen.includes('utm_content=prescreen'));
}
{
  const res = await onRequest({ request: new Request('https://x/api/turbotenant'), env: { TURBOTENANT_EMBED_OWNER_ID: 'abc123' } });
  const body = await res.json();
  t('endpoint returns JSON config', res.status === 200 && body.embed && body.showings === null);
  const post = await onRequest({ request: new Request('https://x/api/turbotenant', { method: 'POST' }), env: {} });
  t('endpoint rejects POST', post.status === 405);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
