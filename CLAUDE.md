# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

BHK-OS Core Engine POC is an interactive proof-of-concept for an India-first room planning product. The system guides users through a 4-act journey: taste/context capture → 2D layout planning → 3D visualization → contractor-facing export.

**Stack**: React 19 + TypeScript + Vite + Tailwind CSS 4 + React Three Fiber (3D) + Zustand (state) + Konva (2D canvas)

## Directory Structure

### Core Directories

- **`src/screens/`** — The 8 journey screens (LandingScreen, IntakeScreen, GeneratingScreen, VisionsScreen, PlannerScreen, StyleScreen, ExportScreen, etc.). Each represents a distinct act or beat in the user journey.

- **`src/components/`** — Reusable UI components organized by concern:
  - `shell/` — AppShell wraps all screens with header, cost tracking, and progress trails
  - `ui/` — Atomic buttons, badges, toasts, drawers
  - `planner/` — Planner2D (Konva-based 2D canvas interaction), FurnitureItem rendering
  - `ai/` — AIChatOverlay for design guidance (placeholder shell currently)
  - `quotation/`, `layout/`, `demo/` — Feature-specific components

- **`src/store/`** — Zustand store (useStore.ts) manages:
  - Room config (dimensions, type, shape)
  - Placed items with position/rotation/material state
  - Material/finish selections
  - Setter methods for mutations

- **`src/types/`** — TypeScript definitions:
  - `journey.ts` — JourneyScreen union, ContextAnswers, MaterialPreset types, VIBE_OPTIONS
  - `types.ts` — Core Item, RoomConfig, MaterialConfig types

- **`src/solver/`** — Layout solving and collision logic:
  - `layoutSolver.ts` — Generates initial layouts based on room dimensions and vibe
  - `layoutService.ts` — Helper for layout manipulation

- **`src/lib/`** — Business logic services:
  - `costing.ts` — Cost estimation by city and item selection
  - `materialService.ts` — Material spec lookups and finishes
  - `scopeService.ts` — Scope/BOM generation
  - `billOfQuantities.ts`, `itemBuilders.ts` — Item catalog and cost helpers
  - `pdfGenerator.ts` — Dossier PDF shell (partial implementation)

- **`src/data/`**, **`src/catalog/`** — Static data: vibes, furniture catalog, city-specific pricing, model mappings

- **`src/engine/`, `src/ai/`** — AI integration shells (currently stubs/placeholders)

### Build & Config

- **`vite.config.ts`** — Vite + React + Tailwind plugins
- **`tsconfig.app.json`** — App-specific TypeScript settings
- **`eslint.config.js`** — Flat config with React hooks/refresh plugins
- **`.env`** — Environment secrets (not in repo)
- **`copyAssets.cjs`** — Build helper to copy 3D models to dist/

## Key Patterns

### Journey Navigation

App.tsx manages screen state and navigation. Each screen receives context (contextAnswers, selectedVibe, items) and callbacks (onContinue, onBack). Flow is linear but can branch on layout selection.

```
landing → intake → generating → visions → plan → style → export
```

### State Management

- **Global mutable state** — Items, room config, materials via useStore (Zustand)
- **Local ephemeral state** — Screen navigation, UI modals in App.tsx (useState)
- **Journey context** — contextAnswers (home type, city, budget, room dims, etc.) passed down and mutated via setContextAnswers

**Unit conversions**: Solver works in meters; planner works in feet. Conversion happens at boundaries (GeneratingScreen sets items from solver output, multiplying by 3.28084).

### Vibe System

VIBE_OPTIONS in journey.ts defines taste archetypes (Modern Bombay, Earthy Comfort, etc.):
- Palette (wall colors)
- MaterialPreset (flooring, wood finish, ceiling, hardware)
- Suggested furniture seeding for layout generation

Selected vibe drives initial layout seeding, materials, and 3D palette.

### 2D ↔ 3D Sync

PlannerScreen (2D, Konva) and StyleScreen (3D, React Three Fiber) both consume the same item list from useStore. Position/rotation changes in 2D sync to 3D in real time via shared store mutations.

## Commands

```bash
# Development
npm run dev              # Start Vite dev server (http://localhost:5173)

# Build & Check
npm run build           # TypeScript check + Vite production build → dist/
npm run lint            # ESLint check (no auto-fix configured)

# Preview
npm run preview         # Serve dist/ locally for production build testing
```

**No test runner is configured.** Tests would require setup (Vitest, jest-dom, React Testing Library).

## Implementation Notes

### Known Stubs / Staged Work

1. **AI redesign** — AIChatOverlay is a placeholder. chatEngine.ts and prompts.ts exist but are not yet wired.
2. **PDF generation** — pdfGenerator.ts has partial structure; Act 4 export shows a demo CTA, not actual generation.
3. **Advanced planner UX** — Undo stack, property editing panels, keyboard shortcuts are staged.
4. **Accessibility** — ARIA labels, focus management, and responsive hardening are incomplete.

### 3D Model Loading

- Models live in `public/models/` (gltf/glb format)
- `modelMapping.ts` links item codes to model paths
- Models are loaded in Viewer3D.tsx using React Three Fiber `<useGLTF />`
- `copyAssets.cjs` copies assets to dist during build

### Costing

`costing.ts` estimates material costs by:
1. City-based pricing tier lookup (Mumbai, Delhi, Bangalore data)
2. Item-specific mark-ups (brands, finishes)
3. Material finish premiums (flooring, wood, hardware)

## Architecture Decisions

### Why Zustand?

Lightweight store for planner state. Avoids context prop-drilling for items/room config and provides real-time 2D ↔ 3D sync.

### Why Konva for 2D?

Canvas-based planning UI with native collision detection, drag/drop, and snapping. Konva provides shape rendering and event handling out of the box.

### Why React Three Fiber?

3D rendering in React component model. Drei utilities provide lighting, controls, and model loading. Synchronizes with Zustand for live material/item changes.

### Vite over CRA?

Fast HMR, smaller bundle, Rolldown bundler integration, native ES modules. Tailwind 4 integrates cleanly via `@tailwindcss/vite` plugin.

## Testing & Linting

- **Type checking**: Run `npm run build` (tsc -b) before commits.
- **Linting**: ESLint config covers React hooks and refresh rules. Run `npm run lint` to check. No auto-fix configured; fix manually.
- **No unit/integration tests**: Tests would be needed for solver logic, costing, and UI interactions if expanding.

## Performance Considerations

- 3D scene rendering is GPU-bound. Complex geometry or many models can stall on lower-end devices.
- Konva 2D canvas uses requestAnimationFrame for smooth drag interactions.
- Consider memoization of expensive computations (e.g., cost summaries, layout rankings) if profiling shows bottlenecks.

## Common Gotchas

1. **Unit mixing**: Solver outputs meters; planner uses feet. Check boundaries (App.tsx visions handler) for conversion logic.
2. **Vibe payload not applied**: Ensure selectedVibe is resolved before building act1Payload in App.tsx.
3. **3D model not rendering**: Check `modelMapping.ts` for code→path mapping, and verify model files exist in `public/models/`.
4. **Cost estimates off by city**: Verify city-specific pricing in costing.ts matches context answers.
