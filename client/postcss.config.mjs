export default {
  plugins: {
    // Explicit config path because builds run from the project root.
    tailwindcss: { config: './tailwind.config.mjs' },
    autoprefixer: {},
  },
};
