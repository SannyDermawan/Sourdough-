import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const starter = (path: string) => fileURLToPath(new URL(`../starter/${path}`, import.meta.url));

// Template apps live in ../starter/apps. In a copied project they sit next to their
// helpers and import them with "./", so the same imports are resolved here.
const helpers = ['./chain.js', './TxNote', './types', './wallet'];

export default defineConfig({
  plugins: [
    {
      name: 'starter-apps',
      enforce: 'pre',
      resolveId(id, importer) {
        if (importer?.includes('/starter/apps/') && helpers.includes(id)) {
          return this.resolve(starter(`web/src/${id.slice(2)}`), importer, { skipSelf: true });
        }
      },
    },
    react(),
    tailwindcss(),
  ],
  resolve: { dedupe: ['react', 'react-dom'] },
  server: { fs: { allow: ['..'] } },
});
