# Prism Science Clone (`prismscience.org`)

Local 1:1 clone of `https://prismscience.org/` built with **Astro 5 + Tailwind CSS v4 + TypeScript + Three.js + Lenis**.

## Directory Structure

```text
clone 1/
├── astro.config.mjs            # Astro 5 + @tailwindcss/vite configuration
├── package.json                # Dependencies and npm scripts
├── tsconfig.json               # Strict TypeScript config
├── public/
│   └── assets/                 # Ordered static asset hub (see ./public/assets/README.md)
│       ├── 3d/                 # Real Lysozyme 8DYZ WebGL engine, worker & poster fallback
│       ├── fonts/              # Self-hosted LayGrotesk & FTPolarMono WOFF2 fonts
│       └── images/
│           ├── brand/          # favicon.png, og-image.jpg
│           ├── people/         # 23 downloaded member portrait photos (16 wired on /people)
│           ├── research/       # 7 downloaded research article thumbnails
│           └── science/        # 6 downloaded scientific figures for /science/*
└── src/
    ├── components/             # Astro wrappers (ProteinHero, PipelineDiagram, GlowingSticks, Ticks, PrismLogo, SiteHeader, SiteFooter)
    ├── data/                   # Typed static data modules (site, science, research, people, careers)
    ├── layouts/                # BaseLayout.astro (ClientRouter, Lenis, SticksCurtain)
    ├── lib/                    # Shared GLSL ES 3.00 shaders, OKLab palette, motion math
    ├── pages/                  # All 37 static routes (/, /about, /science/*, /research/*, /people/*, /careers, /legal/*)
    ├── scripts/                # Native Web Component controllers (no React/client framework overhead)
    └── styles/                 # global.css (Tailwind v4 @theme tokens, @layer base, .graphic-* keyframes)
```

## Interface & Key Web Components

- **`<protein-hero>`** (`src/components/ProteinHero.astro` + `src/scripts/protein-hero.ts`): Dynamically imports `/assets/3d/protein-hero.build_mxj8f6iv.js` and `/assets/3d/protein-hero-prepare.mg6BF33V.js` (which spawns `/assets/3d/protein-hero-surface.worker-B7O576bh.js`). Falls back to `/assets/3d/protein-poster.webp` if WebGL fails.
- **`<glowing-sticks>`** (`src/scripts/glowing-sticks.ts`): Two-pass WebGL2 GLSL ES 3.00 ribbon shader (`#663be3` → `#5b8cff` → `#fff3ea` in OKLab) with pointer-hold disruption bubble.
- **`<sticks-curtain>`** (`src/scripts/sticks-curtain.ts`): Diagonal watercolor wipe curtain bound to Astro `ClientRouter` transitions.
- **`<pipeline-diagram>`** (`src/components/PipelineDiagram.astro` + `src/scripts/pipeline-diagram.ts`): Exact extracted production SVG (`data-plate`, `data-beam`, `data-prism`) with elastic rubber-band drag physics.
- **`<ticks-canvas>`** (`src/scripts/ticks.ts`): Twinkling corner-faded 2D canvas bar matrix used on the Slate Problem card, all 4 Bento cards, and subpage header corners.

## Invariants

- All custom element rules live inside `@layer base` in `src/styles/global.css` so Tailwind v4 utility classes (`absolute`, `inset-0`, etc.) always override cleanly.
- `--spacing` remains Tailwind's standard `0.25rem` (4px base unit) so sizing/spacing utilities render true to scale.
- All static assets reside under `public/assets/` grouped by media domain (`3d`, `fonts`, `images/*`).

## Verification

```bash
npm run build    # Static build -> dist/ (37 routes)
npm run preview  # Serve built site on http://127.0.0.1:4321/
```
