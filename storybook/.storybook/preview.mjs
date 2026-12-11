/** Light and dark come from the toolbar; Reign's CSS and the shared tokens both read data-theme. */
const preview = {
  globalTypes: {
    theme: { description: 'Color scheme', toolbar: { title: 'Theme', items: ['light', 'dark'], dynamicTitle: true } },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, ctx) => {
      const mode = ctx.globals.theme ?? 'light';
      document.documentElement.setAttribute('data-theme', mode);
      document.body.classList.add('v2');
      return Story();
    },
  ],
};
export default preview;
