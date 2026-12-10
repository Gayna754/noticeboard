import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    outDir: 'static/fixloop',
    emptyOutDir: true,
    rollupOptions: { input: resolve(import.meta.dirname, 'index.html') }
  }
});
