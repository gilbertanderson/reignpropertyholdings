# design-sync: design2code sync for Reign

Reign regenerates its shared theme from Gilbert Anderson's design tokens with design2code
(https://github.com/gilbertanderson/design2code). This folder is vendored from
gilbertanderson.github.io/design-sync.

- `tokens.json`: the shared tokens in the W3C Design Tokens format, the same file as `design/ga-tokens.json`.
  It keeps the design2code/Figma token shape, so when the Figma design system file becomes the source, the
  tokens exported from Figma replace it and Reign re-syncs.
- `design2code/skill.mjs`: design2code's generators.
- `sync.mjs reign` writes `public/v2/css/theme.css`; `sync.mjs reign --check` fails if it is stale.

`npm run design2code` / `npm run design2code:check` at the repo root. Reign's Storybook is in `storybook/`
(`npm run build-storybook` there); CI runs the check and builds it.
