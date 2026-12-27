# The Last Kiln — The Bronze Age Collapse (c. 1192–1180 BCE)

A **reverse-tech-tree grand survival strategy** and **epistolary crisis simulator** set during the Late Bronze Age Collapse. Instead of climbing upward, you manage controlled descent across 12 escalating years (48 seasonal turns) or a 6-year (24-turn) accelerated campaign—watching copper and tin arteries snap, Sea Peoples confederations swell from fallen neighbors, and your own Palace Archive UI degrade from crisp numerals to pictograms and oral rumor as scribes vanish.

## Monorepo Architecture

```text
packages/
├── sim/      # Pure headless TypeScript simulation core (zero DOM deps, deterministic PRNG)
├── balance/  # Headless Monte Carlo balance CLI (thousands of automated runs in seconds)
└── client/   # React 19 + Vite + Zustand 2.5D tabletop relief UI & live Tier 4→1 UI decay
docs/
└── MASTER_DESIGN_PLAN.md  # Full studio Game Design & Production Master Plan
```

## Quick Start

```bash
pnpm install
pnpm dev        # Launch playable Phase 1 client (http://localhost:5173)
pnpm test       # Run deterministic simulation & replay unit tests (Vitest)
pnpm balance    # Run Monte Carlo balance telemetry across seeded campaigns
pnpm typecheck  # Strict TypeScript checks across all packages
pnpm build      # Production build verification
```
