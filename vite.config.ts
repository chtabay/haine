import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base relatif + HashRouter => fonctionne sur GitHub Pages quel que soit le nom du repo,
// sans 404.html ni BASE_PATH.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
  },
});
