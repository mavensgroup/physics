# Physics Teaching Hub (`course-hub`)

Unified, static multi-course hub for **Dr. Rudra Banerjee (Department of Physics & Nanotechnology, SRMIST)** — hosting lecture notes PDFs, 2027 AI-resilient question banks, guided classroom demos, and prediction-gated numerical workbenches on **GitHub Pages** at zero cost.

## Directory Architecture

```text
course-hub/
├── public/courses/<course-id>/      # Compiled lecture notes & question bank PDFs
├── src/
│   ├── courses/                     # Pure declarative course manifests (units, PDFs, lazy loader)
│   │   ├── registry.ts              # Register new courses here
│   │   └── classical-mechanics.ts
│   ├── labs/<course-id>/            # Pure declarative .ts demos & workbenches (zero UI/canvas code)
│   ├── physics/                     # Shared pure-TS numerical integrators & 3D SO(3) algebra
│   ├── studio/                      # Unified layout, renderers (scene2d/plot2d/scene3d/bars/matrix),
│   │                                # walkthroughs, Prediction Gates, local progress & Print/MD export
│   └── styles/                      # Single source of macOS light/dark tokens & studio layout
└── scripts/verify-architecture.mjs  # Enforces zero rendering/DOM/colour code in labs, physics & courses
```

## Adding Your Next Course (e.g. Mathematical Methods or Computational Physics)

1. Drop compiled PDFs into `public/courses/<course-id>/`.
2. Add pure-TS demos/workbenches in `src/labs/<course-id>/` and export an array from `index.ts`.
3. Create `src/courses/<course-id>.ts` (units, PDFs, `loadLabs: () => import(...)`) and add it to `src/courses/registry.ts`.
4. Run `npm run build` — courses are automatically code-split per subject and verified by `verify-architecture.mjs`.

## Commands

```bash
npm run dev      # Start local dev server
npm run check    # Architecture guardrail + TypeScript strict check
npm run build    # Production build into dist/ (ready for GitHub Pages)
```
