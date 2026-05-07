# BHK-OS Core Engine POC

This repository is the interactive proof-of-concept for BHK-OS: an India-first room planning product that combines spatial practicality, cost clarity, and contractor accountability.

## POC intent

The goal is not full production completeness yet.
The goal is a stakeholder-demoable end-to-end journey where each act explains value clearly:

1. Act 1: capture taste and context.
2. Act 2: create a practical 2D layout with collision logic.
3. Act 3: validate look and materials in 3D.
4. Act 4: present contractor-facing handoff structure.

## What is live in this POC

1. Multi-screen 4-act journey with persistent progress and cost visibility.
2. Vibe selection plus context capture (home type, city, must-haves).
3. Explicit Act 1 handoff beat before planner entry.
4. Payload-driven plan setup from resolved vibe configuration.
5. 2D drag interactions with collision and boundary checks.
6. 2D and 3D item synchronization.
7. Material simulation shell and export summary shell.
8. Per-screen demo guidance strip that explains:
   - what is working now,
   - what is staged for next build.

## What is staged (not complete yet)

1. Full AI redesign behavior in Act 3 (currently guided placeholder).
2. Final PDF generation pipeline in Act 4 (currently demo placeholder CTA).
3. Complete object property editing, undo stack, and advanced clearance analytics.
4. Full production-grade accessibility and responsive hardening across all edge cases.

## Demo walkthrough script (5 to 7 minutes)

1. Landing:
   - Frame the core promise: design taste + practical proof.
2. Vibe and context:
   - Select a vibe.
   - Capture ownership and city context.
   - Explain the handoff beat that summarizes resolved payload.
3. Planner:
   - Show seeded starter layout from selected vibe.
   - Add a furniture item from left rail.
   - Drag furniture to show collision constraints.
4. Transition + 3D:
   - Show continuity from 2D to 3D.
   - Change materials and camera views.
5. Export:
   - Show summary and contractor-facing structure.
   - Call out that final PDF generation is the next implementation milestone.

## Design system alignment

The current POC styling is aligned toward the final BHK-OS design language:

1. Typeface pair: Cormorant Garamond + DM Sans.
2. Brand-primary CTA model using warm off-black (#1C1917).
3. Semantic warning and advisory colors.
4. Warm neutral UI chrome with expressive vibe identity carried by room content.

## Stack

1. React + TypeScript + Vite
2. Tailwind + custom tokenized CSS
3. Zustand for planner state
4. React Three Fiber + Drei for 3D scene rendering

## Run locally

```bash
npm install
npm run dev
```

Build check:

```bash
npm run build
```

## Immediate next milestones

1. Implement real dossier PDF generation with itemized BOM.
2. Expand planner intelligence panel with actionable recommendations.
3. Add richer keyboard equivalents and accessibility auditing for canvas interactions.
4. Harden responsive behavior for laptop and tablet-specific planning workflows.
