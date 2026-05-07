# BHK-OS Step 2: Screen-by-Screen Build Specification

## 1) Why this document exists
Step 1 gave us full-page layout coverage.
Step 2 converts each screen into production behavior with clear interaction contracts, states, and acceptance checks.

This specification keeps two priorities balanced:
1. Strong, differentiated UI expression.
2. Strict fidelity to the original BHK-OS brief: practical clarity, cost transparency, and contractor accountability.

## 2) Non-negotiables from the original brief
1. The user is not a designer and must not feel overwhelmed.
2. Cost must stay visible and understandable from Act 2 onward.
3. Space constraints are objective and blocking where needed.
4. Vastu is advisory, respectful, and non-blocking.
5. Exported document must be contractor-usable and negotiation-ready.
6. Single-room scope remains enforced for v1.

## 3) Step 2 method for each screen
Each screen must be finished across the same 8 layers:
1. Layout behaviors.
2. Interactive states.
3. Validation and edge cases.
4. Data bindings and state contracts.
5. Motion and transitions.
6. Accessibility and keyboard flow.
7. Responsive behavior.
8. Acceptance criteria.

## 4) Screen 1: Landing
### Objective
Create trust, communicate value, and move user to Start Designing.

### Layout behaviors
1. Hero collage adapts from 2-column desktop to stacked mobile.
2. CTA block remains above fold on common laptop sizes.
3. Trust/value strips remain legible without hovering.

### Interactive states
1. Primary CTA hover, active, focus-visible.
2. Feature strips respond to hover/focus with expanded details.
3. Hero stats cards animate subtly on first viewport entry.

### Validation and edge cases
1. No dependence on animation for core comprehension.
2. If image assets fail, cards fallback to gradient placeholders.

### Data bindings
1. Static content for v1.
2. Optional analytics event: landing_start_clicked.

### Motion
1. Hero reveal with staggered rise-in.
2. Reduced-motion path disables float and parallax.

### Accessibility
1. Heading order is valid and screen-reader logical.
2. CTA and strip cards keyboard reachable.
3. Contrast for all text >= WCAG AA.

### Responsive
1. Desktop 1280+: full collage.
2. Tablet: cards compress with consistent spacing.
3. Mobile: single-column with compressed hero typography.

### Acceptance criteria
1. User can identify value proposition within 5 seconds.
2. CTA remains visible and obvious on first viewport.

## 5) Screen 2: Vibe Selection
### Objective
Capture aesthetic intent that informs arrangement and material defaults.

### Layout behaviors
1. Vibe cards in 4x2 on desktop, 2-column on tablet, 1-column on small mobile.
2. Sticky live preview board on desktop, inline on mobile.

### Interactive states
1. Hover card: slight elevation, details sharpen.
2. Selected card: strong border, status dot, sibling dimming.
3. Preview board updates on hover and selection.
4. Continue button disabled until selection exists.

### Validation and edge cases
1. Selection persistence on refresh if local persistence enabled.
2. If vibe metadata unavailable, fallback to generic defaults.

### Data bindings
1. selectedVibeId as canonical selection.
2. Preview references VIBE_OPTIONS metadata.

### Motion
1. Card focus transition 180-240ms.
2. Preview board update crossfade.

### Accessibility
1. Cards are buttons with clear labels.
2. Selected card announced with aria-pressed semantics.

### Responsive
1. Preview board collapses below card grid on tablet/mobile.

### Acceptance criteria
1. User can select vibe with keyboard or touch.
2. Continue remains locked until valid selection.

## 6) Screen 3: Context Questions
### Objective
Capture practical constraints that drive recommendations and estimate calibration.

### Layout behaviors
1. Single modal-like container with 3 micro-steps.
2. Progress indicator communicates current step clearly.

### Interactive states
1. Renting/owning card selection.
2. City chip selection.
3. Must-have multi-select chips.
4. Next disabled until required fields at each step are valid.

### Validation and edge cases
1. Home type required for step 1.
2. City required for step 2.
3. Must-haves optional for step 3.
4. Back navigation retains previously entered answers.

### Data bindings
1. contextAnswers.homeType
2. contextAnswers.city
3. contextAnswers.mustHaves

### Motion
1. Question body crossfade between micro-steps.
2. Progress bar fill animation.

### Accessibility
1. All controls keyboard operable.
2. Focus moves to next step heading after Next.

### Responsive
1. Modal width adapts with comfortable padding.

### Acceptance criteria
1. Completed context object available before entering planner.
2. User can navigate backward without losing answers.

## 7) Screen 4: 2D Planner
### Objective
Enable practical furniture arrangement with clear space warnings and advisory guidance.

### Layout behaviors
1. Left furniture rail, center canvas, right intelligence/properties panel on desktop.
2. On tablet/mobile: side rails collapse into drawers while canvas remains dominant.

### Interactive states
1. Furniture list item active state.
2. Place item from rail.
3. Drag existing item.
4. Select item.
5. Open/close contextual drawer states.
6. Continue to 3D enabled only after at least one furniture item exists.

### Validation and edge cases
1. Hard collision prevention blocks overlap and out-of-bound placement.
2. Door clearance warning appears where applicable.
3. Warning dedupe while dragging to avoid toast spam.
4. If canvas too small on mobile portrait, show rotation guidance but do not block.

### Data bindings
1. useStore.items
2. useStore.activeItemId
3. useStore.updateItemPos
4. useStore.checkCollision
5. context city and vibe display chips

### Motion
1. Place item with short "slide then settle" feedback.
2. Collision overlay pulse once then settle.
3. Vastu advisory ring uses gentler dashed animation.

### Accessibility
1. Keyboard-selectable furniture list.
2. Focusable toolbar controls.
3. Clear textual equivalents for warnings.

### Responsive
1. Desktop: three-column studio.
2. Tablet: canvas + toggled panels.
3. Mobile landscape: compact rails, sticky controls.

### Acceptance criteria
1. User can place and move furniture with immediate feedback.
2. Hard warnings and advisory are visually and semantically distinct.
3. Cost chip remains visible.

## 8) Screen 5: 2D to 3D Transition
### Objective
Create confidence that the exact same room is being translated, not regenerated.

### Layout behaviors
1. Centered transition module with status line items.
2. Back-to-plan action available during transition.

### Interactive states
1. Auto-progress after timeout or scene ready event.
2. Back action returns user to planner without data loss.

### Validation and edge cases
1. If 3D scene initialization fails, show retry action and fallback message.

### Data bindings
1. Transition timer state.
2. Potential future scene-ready flag from renderer.

### Motion
1. Progress bar sweep.
2. Reduced-motion path uses instant switch and static status text.

### Accessibility
1. Live region for status updates.

### Responsive
1. Full-width card with comfortable spacing at all sizes.

### Acceptance criteria
1. Transition never traps user.
2. User understands that 2D decisions were carried into 3D.

## 9) Screen 6: 3D Material Simulator
### Objective
Let users validate spatial feel and make material/hardware tradeoffs with live cost impact.

### Layout behaviors
1. Left: 3D canvas.
2. Right: material and AI control rail.
3. Top action row with camera presets and back action.

### Interactive states
1. Camera preset active state.
2. Wall swatch selection state.
3. Flooring tile selection state.
4. AI prompt submission state.
5. Selected object editor state (for future deep item-specific material controls).

### Validation and edge cases
1. Material selection remains available even if one texture fails to load.
2. AI errors handled with non-blocking fallback messaging.

### Data bindings
1. Selected vibe defaults.
2. Material settings object.
3. Cost summary from estimator and city context.

### Motion
1. Camera transitions with eased movement.
2. Material apply transition uses short crossfade.
3. Cost delta highlight on every update.

### Accessibility
1. Swatches include accessible labels.
2. Camera presets are keyboard operable.

### Responsive
1. Tablet/mobile controls convert to bottom sheet tabs.

### Acceptance criteria
1. User can change key material categories and see immediate visual feedback.
2. Cost chip and cost logic stay in sync with choices.

## 10) Screen 7: Export
### Objective
Deliver the accountability artifact.

### Layout behaviors
1. Side-by-side preview cards for 2D and 3D references.
2. Summary card and material snapshot card.
3. Primary download CTA always visible.

### Interactive states
1. Download idle, generating, success, failed.
2. Back to 3D and Start New Room actions.

### Validation and edge cases
1. Partial export support where preview image is missing.
2. Retry path on generation failure.

### Data bindings
1. Final cost summary.
2. Selected vibe and city.
3. Generated bill of materials preview.

### Motion
1. CTA confirmation state and progress indicator.

### Accessibility
1. Download action clear to assistive tech.
2. Document status text announced.

### Responsive
1. Card stack on mobile.
2. CTA remains above fold after summary section.

### Acceptance criteria
1. User can always produce a deliverable PDF.
2. Output includes practical scope, material names, and cost range.

## 11) Cross-screen sub-systems (must be built in Step 2)
1. Interaction language
1. Shared hover, focus, selected, disabled patterns.
2. Shared chip and card behavior.

2. State and transitions
1. Clear route/state map between all screens.
2. Back navigation preserves user work.

3. Cost visibility
1. Cost chip always visible from planner onward.
2. Cost drawer available on all Step 2+ screens.

4. Warning taxonomy
1. Error for hard space violations.
2. Advisory for Vastu and contextual suggestions.

5. Analytics and quality
1. Track drop-offs by act.
2. Track export completion and failures.

## 12) Implementation order for Step 2
1. Finalize Act 1 behavior completely.
2. Finalize planner interactions and warning channels.
3. Finalize transition and 3D simulator behavior.
4. Finalize export state machine and failure handling.
5. Finish responsive and accessibility passes.

## 13) Done definition for Step 2
Step 2 is complete only when:
1. Every screen meets its acceptance criteria.
2. Keyboard and touch paths are both usable.
3. Cost and context stay coherent across all transitions.
4. User can complete full journey and reach a reliable export state.

## 14) Act 1 detailed execution map

### 14.1) Act 1 goal and output
Act 1 must produce a complete onboarding payload for planning.

Required output object before entering Act 2:
1. selectedVibeId
2. resolved vibeConfig object
3. homeType (renting or owning)
4. city
5. mustHaves array

Quality target:
1. User completes Act 1 in less than 3 minutes on first attempt.
2. User exits Act 1 understanding what happens next in planning.
3. User sees a brief handoff moment before planner opens with presets.

### 14.2) Act 1 route map
1. landing -> vibe
2. vibe -> context
3. context -> act1-handoff
4. act1-handoff -> plan

Back navigation contract:
1. context back at step 1 returns to vibe.
2. context back at step 2/3 returns to previous micro-step.
3. vibe back returns to landing only if explicit back UI is added later.
4. act1-handoff back returns to context.

State persistence contract:
1. Leaving vibe and returning preserves selectedVibeId.
2. Leaving context and returning preserves all answers.

### 14.3) Act 1 state machine
1. landing_idle
2. landing_ready
3. vibe_unselected
4. vibe_selected
5. context_step_1
6. context_step_2
7. context_step_3
8. context_complete
9. act1_handoff_ready
10. act1_complete

Transition guards:
1. vibe_unselected -> context is blocked.
2. context_step_1 -> context_step_2 requires homeType.
3. context_step_2 -> context_step_3 requires city.
4. context_step_3 -> act1_handoff_ready requires valid vibe + context.
5. act1_handoff_ready -> act1_complete occurs when user continues or auto-advances.

### 14.4) Data contract for Act 1
Use this payload as canonical input to Act 2:

```
{
	"selectedVibeId": "modern-bombay",
	"vibeConfig": {
		"id": "modern-bombay",
		"palette": ["#F8F5EF", "#D2C8B9", "#9B8F80", "#2E2A27"],
		"suggestedFurnitureLayout": [
			{"code": "bed-queen", "x": 5, "y": 5.1},
			{"code": "wardrobe-3d", "x": 8.1, "y": 3.2},
			{"code": "tv-unit", "x": 5.1, "y": 7.9}
		],
		"materialPreset": {
			"wallPaintCode": "AP 8422",
			"flooring": "vitrified-tiles",
			"woodFinish": "Teak Grain",
			"ceiling": "pop-cove",
			"hardware": "hettich"
		}
	},
	"context": {
		"homeType": "renting",
		"city": "Mumbai",
		"mustHaves": ["WFH Desk", "Heavy Storage"]
	},
	"meta": {
		"completedAt": "ISO-8601 timestamp",
		"version": "v1"
	}
}
```

Validation rules:
1. selectedVibeId must exist in VIBE_OPTIONS.
2. vibeConfig must be resolved and attached before Act 2 route transition.
3. city must be one of supported city list values.
4. mustHaves can be empty but cannot contain unknown options.

### 14.4a) Act 1 handoff beat (context -> planner)

Purpose:
1. Prevent abrupt context-to-canvas jump.
2. Explain that planner opens with vibe-specific preset items already placed.

Handoff content requirements:
1. Show selected vibe name and palette.
2. Show number of preset furniture items being preloaded.
3. Show baseline material preset summary.
4. Show city and renting/owning context being applied.

Handoff behavior:
1. Present for around 2 seconds with progress messaging.
2. Allow manual "Enter Planner Now" action.
3. Allow Back action to context.
4. Do not lose Act 1 payload if user goes back.

### 14.5) Screen-level deep map: Landing

#### Layout and hierarchy
1. Hero statement and primary CTA are first visual anchor.
2. Trust strips and outcomes section are secondary proof.
3. Long copy never competes with CTA.

#### Interactions
1. Primary CTA click triggers route to vibe.
2. Feature strips react on hover and keyboard focus.
3. Animations are decorative only and never block comprehension.

#### Edge handling
1. If artwork fails, keep semantic text and CTA untouched.
2. Reduced-motion users get no parallax/floating effects.

#### Acceptance checks
1. CTA visible without scroll at 1366x768.
2. Keyboard tab order reaches CTA first, then interactive strips.

### 14.6) Screen-level deep map: Vibe Selection

#### Layout and hierarchy
1. Main heading communicates consequence of choice.
2. Card grid remains dominant.
3. Live preview panel clarifies downstream impact.

#### Card interactions
1. Hover state: elevate and sharpen details.
2. Selected state: border, status mark, sibling dimming.
3. Selection action updates selectedVibeId and preview.

#### Continue behavior
1. Continue disabled if no selectedVibeId.
2. Continue enabled immediately after valid selection.

#### Keyboard behavior
1. Each card is a button.
2. Enter or Space selects the focused card.
3. Continue receives focus only after cards in tab order.

#### Analytics events
1. vibe_card_viewed
2. vibe_card_selected
3. vibe_continue_clicked

#### Acceptance checks
1. Selected card persists when navigating away and back.
2. Preview updates for hover and selection without lag.

### 14.7) Screen-level deep map: Context Questions

#### Micro-step sequence
1. Step 1: homeType
2. Step 2: city
3. Step 3: mustHaves

#### Per-step behavior
1. Step 1: Show two cards for renting and owning.
2. Step 1: Keep Next disabled until one option is selected.
3. Step 2: Show city chips.
4. Step 2: Keep Next disabled until one city is selected.
5. Step 3: Show optional multi-select must-have chips.
6. Step 3: Continue remains enabled after user reaches this step.

#### Back behavior
1. Back on step 3 returns to step 2.
2. Back on step 2 returns to step 1.
3. Back on step 1 returns to vibe screen.

#### Accessibility behavior
1. Step heading announced on micro-step change.
2. Focus lands on first interactive element of new step.

#### Analytics events
1. context_step_viewed
2. context_home_type_selected
3. context_city_selected
4. context_must_have_toggled
5. context_continue_clicked

#### Acceptance checks
1. All answers persist while navigating backward.
2. Completion reliably creates valid Act 1 payload.

### 14.8) Motion spec for Act 1
1. Landing: Staggered reveal for hero and proof strips.
2. Landing: No content should start hidden for more than 300ms.
3. Vibe: Card hover transition in 180-240ms range.
4. Vibe: Preview change transition uses 180ms crossfade.
5. Context: Step transition uses 200ms crossfade with slight vertical shift.
6. Context: Progress bar fill uses 180ms timing.

Reduced motion contract:
1. All animations become instant state swaps.
2. No positional movement beyond focus outlines.

### 14.9) Accessibility checklist for Act 1
1. All interactive controls have visible focus states.
2. Color is never the sole indicator of selection.
3. ARIA labels for non-text icon controls (if introduced later).
4. Heading levels remain sequential per screen.
5. Contrast ratio target: WCAG AA minimum.

### 14.10) Responsive rules for Act 1
1. Landing: Hero becomes stacked on tablet/mobile.
2. Landing: CTA remains in first viewport.
3. Vibe: Desktop uses 4-column grid.
4. Vibe: Tablet uses 2-column grid.
5. Vibe: Mobile uses single-column cards.
6. Context: Modal remains centered with minimum side padding.
7. Context: Chips wrap naturally without horizontal clipping.

### 14.11) Implementation slices for Act 1
1. Slice A: Landing interaction and accessibility pass.
2. Slice B: Vibe card states and preview board behavior.
3. Slice C: Context micro-step machine and validation guards.
4. Slice D: Persistence and back-navigation integrity.
5. Slice E: Analytics hooks and reduced-motion fallback.

Definition of done per slice:
1. Unit-level behavior is testable.
2. Keyboard path is complete.
3. No regression in route transitions.

### 14.12) QA matrix for Act 1
1. Happy path: Landing -> Vibe select -> Context complete -> Plan.
2. Validation path: Try continuing without vibe selection.
3. Validation path: Try progressing context without required fields.
4. Navigation path: Complete step 3 then back to step 1 and forward again.
5. Navigation path: Return to vibe and confirm context answers persist.
6. Accessibility path: Complete Act 1 using keyboard only.
7. Accessibility path: Verify focus ring and labels at each control.
8. Responsive path: Test common desktop, tablet, and mobile widths.
9. Responsive path: Confirm no clipped cards/chips and no hidden CTA.

### 14.13) Handoff contract to Act 2
Before route change to plan screen:
1. selectedVibeId valid.
2. vibeConfig resolved with palette, preset layout, and material preset.
3. context.homeType valid.
4. context.city valid.
5. context.mustHaves normalized.

If any guard fails:
1. Keep user in context.
2. Show inline guidance near required control.
