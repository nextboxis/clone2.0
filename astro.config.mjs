import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://prismscience.org',
  vite: {
    plugins: [tailwindcss()],
    build: {
      rollupOptions: {
        external: [
          '/assets/3d/protein-hero-prepare.mg6BF33V.js',
          '/assets/3d/protein-hero.build_mxj8f6iv.js',
        ],
      },
    },
  },
});
