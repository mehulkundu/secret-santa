import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { checkDesign } from './scripts/check-design.mjs';

// Every build (npm run build, npm run dev, npx vite build) fails on design-system drift. See CLAUDE.md.
const designCheck: Plugin = {
  name: 'design-check',
  buildStart() {
    const errors = checkDesign();
    if (errors.length) this.error(`Design check failed (${errors.length}). See CLAUDE.md, "Design system rules".\n\n${errors.join('\n')}`);
  },
};

export default defineConfig({
  root: 'web',
  plugins: [designCheck, react(), tailwindcss()],
  resolve: { alias: { '@': resolve(import.meta.dirname, 'web/src') } },
  build: { outDir: '../dist', emptyOutDir: true },
});
