# Static Assets (`public/assets/`)

All downloaded and self-hosted assets organized by domain:

| Folder | Contents | Referenced By |
| :--- | :--- | :--- |
| `./3d/` | `protein-hero.build_mxj8f6iv.js`, `protein-hero-prepare.mg6BF33V.js`, `protein-hero-surface.worker-B7O576bh.js`, `protein-poster.webp` | `src/components/ProteinHero.astro`, `src/scripts/protein-hero.ts` |
| `./fonts/lay-grotesk/` | `LayGrotesk-Regular.woff2`, `LayGrotesk-Medium.woff2` | `src/styles/global.css`, `src/layouts/BaseLayout.astro` |
| `./fonts/ft-polar-mono/` | `FTPolarMono-Regular.woff2` | `src/styles/global.css`, `src/layouts/BaseLayout.astro` |
| `./images/brand/` | `favicon.png`, `og-image.jpg` | `src/layouts/BaseLayout.astro` |
| `./images/people/` | 23 high-resolution portrait images (`slug.{jpg,png}`) | `src/data/people.ts`, `/people`, `/people/[slug]`, `/research/[slug]` |
| `./images/research/` | 7 high-resolution research thumbnails (`research-1..7.{jpg,png}`) | `/research`, `/research/[slug]` |
| `./images/science/` | 6 scientific figures (`figure-1..6.{jpg,png}`) | `/science/[slug]` |

## Invariants

- Do not rename files inside `./3d/` without updating the worker URL in `protein-hero-prepare.mg6BF33V.js` and the dynamic import paths in `src/scripts/protein-hero.ts`.
