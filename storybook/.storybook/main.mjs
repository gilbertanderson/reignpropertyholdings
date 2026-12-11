// Reign's Storybook (static HTML site). It shows Reign's own primary buttons, styled by the same
// /v2/css files the root pages and /v3/ load, next to the shared design system tokens, which
// design-sync/sync.mjs generates with design2code into public/v2/css/theme.css.
/** @type {import('@storybook/html-vite').StorybookConfig} */
const config = {
  framework: { name: '@storybook/html-vite', options: {} },
  stories: ['../stories/**/*.stories.mjs'],
  staticDirs: ['../../public'],
  viteFinal: async (cfg) => ({ ...cfg, base: './' }),
};
export default config;
