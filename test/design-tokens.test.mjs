// Reign runs on Gilbert Anderson's design system (gilbertanderson.com/storybook/). The site is
// static CSS, so base.css mirrors the tokens under its own custom-property names. This suite
// checks every mirrored value against design/ga-tokens.json, a copy of the system's tokens.json
// (refresh it from gilbertanderson.github.io/frontend/src/design/tokens.json when the system
// changes). The name mapping matches the Foundations/Sites story in that Storybook.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

let pass = 0, fail = 0;
const t = (name, cond, extra = '') => {
  if (cond) { pass++; console.log(`  ok  ${name}`); }
  else { fail++; console.log(`  FAIL ${name}${extra ? ` (${extra})` : ''}`); }
};

const root = join(import.meta.dirname, '..');
const tokens = JSON.parse(readFileSync(join(root, 'design', 'ga-tokens.json'), 'utf8'));
const css = readFileSync(join(root, 'public', 'v2', 'css', 'base.css'), 'utf8');

// token name -> Reign custom property
const MAP = {
  bg: '--bg', 'bg-alt': '--bg-alt', surface: '--surface', ink: '--ink-900', soft: '--ink-700',
  muted: '--ink-500', faint: '--ink-300', line: '--line', accent: '--blue-600',
  'accent-strong': '--blue-700', 'accent-tint': '--blue-50', warm: '--warm',
  'ok-bg': '--status-ok-bg', 'ok-line': '--status-ok-line', 'ok-ink': '--status-ok-ink',
  'bad-bg': '--status-bad-bg', 'bad-line': '--status-bad-line', 'bad-ink': '--status-bad-ink',
};

// The first :root block is light; the explicit :root[data-theme="dark"] block is dark, and
// the prefers-color-scheme block must say the same as it.
const block = (re) => { const m = re.exec(css); return m ? m[1] : ''; };
const light = block(/^:root\s*\{([\s\S]*?)^\}/m);
const dark = block(/^:root\[data-theme="dark"\]\s*\{([\s\S]*?)^\}/m);
const media = block(/:root:not\(\[data-theme="light"\]\)\s*\{([\s\S]*?)^\s{2}\}/m);
const read = (b, prop) => (new RegExp(`${prop}:\\s*([^;]+);`).exec(b)?.[1] ?? '').trim().toUpperCase();

t('found the light, dark and OS-dark blocks', !!light && !!dark && !!media);
for (const [token, prop] of Object.entries(MAP)) {
  for (const [mode, b] of [['light', light], ['dark', dark], ['os-dark', media]]) {
    const want = tokens.color[mode === 'light' ? 'light' : 'dark'][token].$value.toUpperCase();
    const got = read(b, prop);
    t(`${mode} ${prop} = color.${token}`, got === want, `${got || 'missing'} vs ${want}`);
  }
}
// The label on the solid ink button is the page background.
t('light --on-ink = color.bg', read(light, '--on-ink') === tokens.color.light.bg.$value.toUpperCase());
t('dark --on-ink = color.bg', read(dark, '--on-ink') === tokens.color.dark.bg.$value.toUpperCase());
for (const [k, prop] of [['sm', '--radius-sm']]) t(`${prop} = radius.${k}`, read(light, prop) === `${tokens.radius[k].$value.value}PX`);
t('--radius = radius.lg', read(light, '--radius') === `${tokens.radius.lg.$value.value}PX`);
t('--touch = size.touch', read(light, '--touch') === `${tokens.size.touch.$value.value}PX`);
t('--cta = size.cta', read(light, '--cta') === `${tokens.size.cta.$value.value}PX`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
