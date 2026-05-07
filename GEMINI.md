# GEMINI.md — Nirmit POC Build Specification

> **Read this entire file before touching any code.**
> This is the authoritative spec. Every screen, every component, every interaction is decided here.
> The agent must not invent design decisions. If something isn't specified, ask — don't guess.

---

## 0. Project Overview

**Nirmit** is a browser-based interior design and budgeting tool for urban Indian homeowners aged 28–35. They live in 2BHK apartments in Mumbai/Bangalore/Pune/Delhi and have a ₹3–6L budget. They are not designers. They have been, or are afraid of being, scammed by a contractor.

The product has one output: **The Brief** — a PDF the user puts on a carpenter's table. The carpenter cannot fake scope, substitute materials, or inflate the bill when the user has this document. That is the product.

The journey is four acts:
1. **Vibe & Context** — pick a style direction, answer 3 questions
2. **2D Floor Planner** — shape the room, arrange furniture, cost builds as a range
3. **3D Material Simulator** — see the room in 3D, pick materials, cost narrows
4. **The Brief** — review and download the document

---

## 1. What Exists in the Codebase — Keep vs Rebuild

### ✅ KEEP — solid, do not rewrite

| File | Why keep |
|---|---|
| `store/useStore.ts` | Excellent state model. Collision detection, advisory computation, room config, materials, item management all work correctly. |
| `lib/costing.ts` | City labor multipliers and cost range logic are correct. Keep all of it. |
| `types/journey.ts` | Type definitions, vibe option data, city/must-have constants, handoff payload builder — all correct. Keep the 8 vibes, do not reduce to 5. |
| `index.css` (tokens only) | The `:root` token block is already aligned with the design system. Keep the CSS variable definitions. Remove the compatibility aliases at the bottom (`--bg-app`, `--accent-warm`, etc.) — they create naming confusion. |

### 🔴 REBUILD — complete visual overhaul required

| File | Problem |
|---|---|
| `screens/LandingScreen.tsx` | Amber CTAs, "Guaranteed Exact Estimate" copy is misleading, generic layout, "N." background letter is awkward, Unsplash images may not load |
| `screens/VibeSelectionScreen.tsx` | Binary quiz mechanic is fine, but analyzing screen uses bouncing dots which is generic, visual treatment of choice cards is not editorial |
| `screens/ContextQuestionsScreen.tsx` | Logic is correct but visual treatment needs full rebuild to match design system |
| `screens/PlannerScreen.tsx` | The 2D/3D split layout exists but visually wrong everywhere — panel treatment, toolbar, furniture catalog is a `<select>` dropdown |
| `screens/StyleScreen.tsx` | AI prompt is string-matching (acceptable for POC), but wall swatches are plain circles, material panel has no brand names, 3D is an afterthought |
| `screens/ExportScreen.tsx` | The 2D/3D preview panels are literally empty `<div>` elements — broken |
| `components/Planner2D.tsx` | Drag mechanics work but furniture is rendered as emoji (🛏️) on colored rectangles — completely wrong aesthetic |
| `components/Viewer3D.tsx` | GLTF paths `/assets/3d-models/...` don't exist in the project — will 404. Fallback box geometry is acceptable for POC but camera/lighting needs work |
| `components/shell/AppShell.tsx` | Says "Nirmit" everywhere — product is called **Nirmit**. Header layout is cluttered. |
| `components/shell/ProgressTrail.tsx` | Uses amber ring (`ring-amber-200/70`) which violates design system — rings must be brand (#1C1917) |
| `components/shell/CostChip.tsx` | Concept is right, visual treatment needs updating to design system |
| `components/shell/CostDrawer.tsx` | Rebuild to match cost widget spec |

### 🟡 DELETE

- `screens/Act1HandoffScreen.tsx` — not part of the final journey
- `screens/TransitionScreen.tsx` — transitions are in-component, not separate screens
- `App.css` — unused
- All compatibility alias variables at bottom of `index.css`

---

## 2. Product Name & Branding

**The product is called Nirmit.** Remove all instances of "Nirmit" from the codebase.

- Wordmark: `BHK·OS` — Cormorant Garamond, font-weight 600, letter-spacing 0.1em
- Tagline in header: `Interior Planning` — DM Sans, 10px, uppercase, letter-spacing 0.2em, n-400 color
- The wordmark dot (·) is a visual separator, not decorative — it must render as a centered dot, not a period

---

## 3. Design System — Single Source of Truth

All tokens are already in `index.css`. Use them. Never hardcode a color, spacing value, or font. Never use Tailwind's default color palette (no `stone-800`, `amber-200`, `text-white` — use the CSS variable equivalents instead).

### Typography

```
Display headings:  font-family: var(--f-display)  [Cormorant Garamond]
All UI text:       font-family: var(--f-body)      [DM Sans]
```

**Cormorant Garamond is used for:**
- Landing hero headline
- Act headings (one per screen)
- Vibe names on cards
- Cost range numbers (the `₹2.4L – ₹4.1L` display)
- The Brief download confirmation heading

**DM Sans is used for:**
- All buttons
- All inputs and labels
- Navigation, step indicator, breadcrumbs
- Toast titles and body
- Badge text
- All secondary/muted text
- Every piece of UI text that the user acts on

**NEVER** put Cormorant on a button. **NEVER** put DM Sans on an act heading.

### Color Rules

```css
Primary CTA button:    background: var(--brand)    [#1C1917 warm off-black]
Vastu advisory:        var(--vastu-bg/border/text)  [amber family — ONLY for Vastu]
Space constraint:      var(--clash-bg/border/text)  [red family — ONLY for collisions]
Confirmation/ok:       var(--ok-bg/border/text)     [green family — ONLY for success]
Page background:       var(--n-50)
Cards/surfaces:        white or var(--n-100)
Dividers/borders:      var(--n-200) or var(--n-300)
Body text:             var(--brand) or var(--n-600)
Muted/secondary text:  var(--n-500) or var(--n-400)
```

**Never use amber/warm tones on CTAs.** The amber in the current codebase (`var(--accent-warm)`) must be removed. All primary buttons use `var(--brand)` (#1C1917).

### Buttons — Three Variants

```css
/* Primary — one per screen */
.btn-primary {
  background: var(--brand);
  color: var(--n-50);
  border-radius: 9999px;
  padding: 10px 24px;
  font-family: var(--f-body);
  font-size: 14px;
  font-weight: 500;
  transition: background 150ms, transform 240ms cubic-bezier(0.16,1,0.3,1), box-shadow 240ms;
}
.btn-primary:hover { background: var(--n-800); transform: translateY(-1px); box-shadow: var(--sh-md); }
.btn-primary:active { background: var(--n-900); transform: translateY(0); transition-duration: 80ms; }
.btn-primary:focus-visible { outline: 2px solid var(--brand); outline-offset: 3px; }
.btn-primary:disabled { opacity: 0.38; cursor: not-allowed; transform: none; }

/* Secondary */
.btn-secondary {
  background: transparent;
  color: var(--brand);
  border: 1px solid var(--n-300);
  border-radius: 9999px;
  padding: 10px 24px;
}
.btn-secondary:hover { border-color: var(--brand); background: var(--n-100); }

/* Ghost */
.btn-ghost {
  background: transparent;
  color: var(--n-600);
  border: 1px solid transparent;
  border-radius: 9999px;
  padding: 10px 24px;
}
.btn-ghost:hover { color: var(--brand); background: var(--n-100); }
```

### Motion Contract — Use These Exactly

Every animation uses one of these easing values. Never write a raw `cubic-bezier` inline:

```
--ease-snap:     cubic-bezier(0.08, 0.9, 0.3, 1)    /* furniture snap to grid */
--ease-out:      cubic-bezier(0.16, 1, 0.3, 1)       /* most UI transitions */
--ease-in-out:   cubic-bezier(0.45, 0, 0.55, 1)      /* crossfades, vibe switch */
--ease-spring:   cubic-bezier(0.34, 1.56, 0.64, 1)   /* checkmarks, confirmation moments */
```

Duration tokens:
```
--dur-instant:  80ms    /* button active press */
--dur-fast:     150ms   /* hover states, input focus */
--dur-base:     240ms   /* most component transitions */
--dur-slow:     400ms   /* toast enter, cost update */
--dur-dramatic: 600ms   /* vibe room crossfade, panel slides */
--dur-act:      800ms   /* act-to-act page transitions */
```

**Reduced-motion rule:** Wrap all `@keyframes` and transition properties in:
```css
@media (prefers-reduced-motion: no-preference) { ... }
```
Reduced-motion fallback: keep opacity transitions ≤150ms, remove all transform animations.

### Focus Rings

```css
:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 3px;
  border-radius: inherit;
}
:focus:not(:focus-visible) {
  outline: none;
}
```

Never suppress `:focus-visible`. Never write `outline: none` on `:focus` alone.

---

## 4. App Shell — `AppShell.tsx`

The shell wraps all screens except Landing (Landing is full-bleed, no shell).

### Header

```
Height: 56px
Background: rgba(250,250,248,0.92) with backdrop-filter: blur(12px)
Border-bottom: 1px solid var(--n-200)
Position: sticky top-0 z-index: 50
```

**Header layout (three columns):**
- Left: BHK·OS wordmark + tagline
- Center: `<ProgressTrail>` step indicator
- Right: empty on Acts 1–2, cost pill on Acts 3–4

**Wordmark:**
```tsx
<div style={{ fontFamily: 'var(--f-display)', fontSize: '1.25rem', fontWeight: 600, letterSpacing: '0.1em' }}>
  BHK<span style={{ display: 'inline-block', width: 4, height: 4, background: 'var(--brand)', borderRadius: '50%', margin: '0 2px', verticalAlign: 'middle' }}/>OS
</div>
<div style={{ fontFamily: 'var(--f-body)', fontSize: '0.625rem', fontWeight: 500, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--n-400)' }}>
  Interior Planning
</div>
```

### ProgressTrail Component

Four steps: **Vibe · Layout · Materials · The Brief**

```
Step dot: 28×28px circle
  - done:   background var(--brand), color var(--n-50), contains "✓"
  - active: background white, border 2px solid var(--brand), color var(--brand)
  - idle:   background var(--n-100), border 1px solid var(--n-200), color var(--n-400)

Connector line: 48px × 1px
  - done:   background var(--brand), transition width 400ms var(--ease-out)
  - pending: background var(--n-200)

Step label: 10px DM Sans, font-weight 500, uppercase, letter-spacing 0.04em
  - active: color var(--brand)
  - others: color var(--n-400)

Transitions:
  - dot state change: all 400ms var(--ease-out)
  - checkmark appear: transform scale(0→1) 240ms var(--ease-spring)
  - line fill: width 0→100% 400ms var(--ease-out)
```

**No amber rings, no pulse animations.** The current `progress-pulse` animation class must be removed.

### CostChip (ambient cost display)

Visible only on screens: `plan`, `style`, `export`.

Position: fixed, bottom-right, `bottom: 24px right: 24px`, z-index 40.

```
Container: white card, border 1px solid var(--n-200), border-radius 16px, padding 12px 16px
  shadow: var(--sh-sm), hover: var(--sh-md) + translateY(-1px)

Label:   "TOTAL ESTIMATE" — 10px DM Sans, uppercase, letter-spacing 0.1em, color var(--n-400)
Range:   "₹2.4L – ₹4.1L" — Cormorant Garamond, 1.5rem, font-weight 400, color var(--brand)
Conf:    "42% confident" — 11px DM Sans, color var(--n-500)
Track:   3px height, background var(--n-100), fill background var(--brand), border-radius 2px
         fill width = confidence %, transition: width 400ms var(--ease-out)
```

Clicking the chip opens `CostDrawer` which slides up from the bottom.

---

## 5. Screen-by-Screen Build Spec

---

### SCREEN 1 — Landing (`LandingScreen.tsx`)

**Purpose:** Convert a skeptical Indian homeowner in 5 seconds. They should feel: "this was made for me."

**Layout:** Full-bleed, no AppShell. Two-column at ≥1024px, single column below.

**Left column (editorial):**

```
Eyebrow:   "For the Indian Homeowner" — 11px DM Sans, uppercase, letter-spacing 0.22em, var(--n-400)
           Preceded by a 32px horizontal rule line in var(--n-300)
           Animate: fade + translateY(8px→0) 600ms on mount, delay 100ms

Headline:  Cormorant Garamond, clamp(2.75rem, 5vw, 4.5rem), font-weight 300, line-height 1.03
           "Design your room.
            Own the conversation."
           The second line is italic, color var(--n-500)
           Animate: fade + translateY(16px→0) 800ms, delay 200ms

Body:      "Get a detailed layout and a room specification your contractor can't argue with.
            In 15 minutes, from your browser."
           16px DM Sans, color var(--n-600), max-width 52ch, line-height 1.7
           Animate: fade 600ms, delay 400ms

CTA row:   [Start Designing →]  [Secure · Free · Browser-based]
           Button: btn-primary, lg size (padding 14px 32px, font-size 15px)
           Beside text: 11px DM Sans, uppercase, letter-spacing 0.1em, var(--n-400)
           Animate: fade + translateY(8px→0) 600ms, delay 600ms
```

**Right column (product preview card):**

```
Container: white card, border 1px solid var(--n-200), border-radius 24px, padding 24px
           shadow: var(--sh-lg)
           Animate: fade + scale(0.97→1) 800ms var(--ease-out), delay 300ms

Inside, three stacked sections:

  [1] Cost display (dark panel)
      Background: var(--brand), border-radius 16px, padding 20px
      Label:  "ESTIMATED RANGE" — 10px DM Sans, uppercase, letter-spacing 0.14em, rgba(250,250,248,0.5)
      Amount: "₹1.2L – ₹5.8L" — Cormorant, 3rem, font-weight 300, color var(--n-50)
              Runs a countUp animation from 0 on mount over 1.5s easeOutExpo
      Note:   "Narrows as you design" — 11px DM Sans, rgba(250,250,248,0.5)

  [2] Room preview (the statement piece)
      Height: 220px, border-radius 12px, background var(--n-100)
      Inside: an SVG isometric room silhouette — drawn in code, NOT a photo
        - Simple isometric box outline: three visible faces (floor, left wall, right wall)
        - Floor: var(--n-200), left wall: var(--n-100), right wall: var(--n-50)
        - One furniture silhouette: a bed shape in var(--n-300)
        - Thin 1px lines in var(--n-200) for wall/floor edges
        - Corner label "12 × 14 ft" — 10px DM Sans, var(--n-400)
        - This communicates "room planner" without needing a photo or real 3D engine

  [3] Material spec preview
      Three rows: [Material name] [Cost]
        "CenturyPly BWP 19mm"    "₹45,200"
        "Greenlam Matte Finish"  "₹18,500"
        "Hettich Quadro V6"      "₹12,800"
      Separated by 1px var(--n-100) dividers
      Font: 12px DM Sans, names in var(--n-700), costs in var(--brand) font-weight 500
```

**Background treatment (the statement piece):**
- Radial gradient: `radial-gradient(ellipse 80% 60% at 75% 40%, rgba(122,92,56,0.06) 0%, transparent 70%)`
- Subtle dot grid overlay: `background-image: radial-gradient(var(--n-300) 1px, transparent 1px); background-size: 32px 32px; opacity: 0.4`
- Both on `position: absolute; inset: 0; pointer-events: none`
- **No giant letters. No blurred circles. No Unsplash images. No `animate-pulse` blobs.**

---

### SCREEN 2 — Vibe Selection (`VibeSelectionScreen.tsx`)

**Concept:** A binary image quiz that maps to one of the 8 vibes. The quiz mechanic is good — keep it. The visual treatment needs full rebuild.

**Quiz flow:**
- 4 rounds of binary choice
- Answers build a bitmask → mapped to a vibe ID (keep existing `VIBE_MAPPING` logic)
- After round 4: show a brief "analyzing" state → navigate to Context

**Layout (each round):**

```
Header (centered, above cards):
  Progress dots: 4 pills, 28px × 6px
    - completed: background var(--brand)
    - current: background var(--brand), opacity 0.4
    - pending: background var(--n-200)
    Transition: background 400ms var(--ease-out)

  Heading: Cormorant, clamp(2.5rem, 4vw, 3.5rem), font-weight 300, centered
    "Which feels more like" — normal weight
    " you?" — italic, color var(--n-500)

  Sub: "Go with your first instinct." — 14px DM Sans, var(--n-500), centered

Cards area (below header, takes remaining height):
  Two cards side by side (gap 16px desktop, 12px tablet)
  Each card:
    Height: fills remaining viewport height minus header (~55vh minimum)
    Border-radius: 20px
    Overflow: hidden
    cursor: pointer
    border: 2px solid transparent
    transition: all 400ms cubic-bezier(0.16,1,0.3,1)
    
    Background: a CSS gradient that represents the option's visual feel
      (Do NOT use Unsplash URLs — they are unreliable and slow)
    
      Option 0 backgrounds by round:
        Round 0 "Light and airy":   linear-gradient(160deg, #F5F0E8, #E8DFD0)
        Round 1 "Sparse/minimal":   linear-gradient(160deg, #FAFAF8, #F0EDE6)
        Round 2 "Natural organic":  linear-gradient(160deg, #EEE8DC, #D8CDB8)
        Round 3 "Warm wood tones":  linear-gradient(160deg, #F0E4D0, #D4B896)
      
      Option 1 backgrounds by round:
        Round 0 "Dark and rich":    linear-gradient(160deg, #1C1410, #2E2018)
        Round 1 "Full/layered":     linear-gradient(160deg, #1E1C1A, #332E28)
        Round 2 "Clean geometric":  linear-gradient(160deg, #E8E8E6, #D0CECC)
        Round 3 "White/neutral":    linear-gradient(160deg, #FAFAF8, #EEECE8)
    
    Inside card: centered vertically and horizontally
      Option label: Cormorant, 1.75rem, font-weight 400
        Light options: color var(--brand)
        Dark options: color var(--n-50)
      
      Below label: a small SVG icon representing the option
        Light/airy: sun-like radial lines (4 lines from center)
        Dark/rich: filled square
        Sparse: 3 evenly spaced horizontal lines
        Full/layered: 6 lines close together
        Natural: organic curved blob outline
        Geometric: grid of 4 squares
        Warm wood: 3 horizontal grain lines
        White/neutral: single circle outline
        All icons: 32×32px, 1.5px stroke, current color
    
    Selected state: border-color var(--brand), scale(0.97)
    Other-card-selected: scale(0.91), opacity(0), blur(4px), pointer-events: none
    Transition: scale 400ms var(--ease-out), opacity 300ms, filter 300ms
    
    Checkmark overlay (when selected):
      Centered circle, 64×64px, background white, border-radius 50%
      Contains a check SVG in var(--brand)
      Enter: scale(0→1) 240ms var(--ease-spring)
```

**Analyzing screen (after round 4, shown for 2.4s):**
```
Full screen, centered
Layout: flex-col, items-center, justify-center, gap: 32px

Text sequence (stagger with setTimeout):
  t=0:    "Reading your instincts"  — Cormorant, 2.5rem, font-weight 300, var(--brand)
  t=800:  "Mapping the space"       — Cormorant, 2.5rem, font-weight 300, var(--n-400)
  t=1600: "Preparing your vibe"     — Cormorant, 2.5rem, font-weight 300, var(--n-300)

Each line: fade in opacity(0→1) 400ms var(--ease-out), then fade to lighter color at t+800ms

Below: a thin 240px horizontal progress bar
  Background: var(--n-200), height: 2px, border-radius: 1px
  Fill: var(--brand), animates width 0→100% over 2.4s linear
  
NO bouncing dots. NO "System Analysis" heading. NO generic loading state.
```

---

### SCREEN 3 — Context Questions (`ContextQuestionsScreen.tsx`)

**Layout:** Full-screen, centered single column, max-width 560px, no sidebar.

**Each question shown one at a time** (animate in, previous animates out).

**Header (persistent):**
```
"Tell us about your space" — Cormorant, 2rem, font-weight 400, var(--brand)
Progress: "Question 2 of 4" — 12px DM Sans, var(--n-400)
```

**Question 1 — Renting or Owned:**
```
Q label:  Cormorant italic, 1.5rem, "Is this room rented or owned?"
Two cards (side by side):
  Card size: 200px × 120px, border 2px solid var(--n-200), border-radius 16px
  Selected: border-color var(--brand), background var(--n-50)
  Label: 14px DM Sans font-weight 500, var(--brand)
  Sub: 11px DM Sans, var(--n-500)
    Renting: "No permanent changes"
    Owned: "Structural options available"
```

**Question 2 — City:**
```
Q label: Cormorant italic, "Which city?"
8 city pills in a flex-wrap row:
  Pill: border 1px solid var(--n-200), border-radius 9999px, padding 8px 16px
  Selected: background var(--brand), color var(--n-50), border-color var(--brand)
  Font: 13px DM Sans font-weight 500
  Transition: all 150ms var(--ease-out)
```

**Question 3 — Budget:**
```
Q label: Cormorant italic, "What is your target budget?"
Three cards (stacked on mobile, row on desktop):
  Economical: "₹1.5L – ₹3L"
  Mid-range:  "₹3L – ₹6L"
  Premium:    "₹6L+"
  Each shows the range large (Cormorant 1.25rem) + a 1-line description (11px DM Sans, var(--n-500))
```

**Question 4 — Must Haves:**
```
Q label: Cormorant italic, "Any non-negotiables?"
6 toggle chips in flex-wrap:
  Mandir Space / WFH Desk / Heavy Storage / Maid-Friendly Layout / Pet Zone / Reading Nook
  Default: border var(--n-200), color var(--n-600)
  Selected: background var(--brand), color var(--n-50), border-color var(--brand)
  Sub note: "Pick any. These pre-load into your layout."
```

**Continue button:**
```
"Continue →" — btn-primary, full-width below the question
Disabled state until the required selection is made
```

**Question transition animation:**
```
Outgoing: translateX(0→-24px) + opacity(1→0), 200ms var(--ease-in-out)
Incoming: translateX(24px→0) + opacity(0→1), 300ms var(--ease-out), delay 200ms
```

---

### SCREEN 4 — Planner (`PlannerScreen.tsx`)

**This is the product's core screen. Build it with the most care.**

**Layout:** Full viewport height. Two panels side by side. No page scroll.

```
Left panel (canvas, 68% width):
  - Sticky header bar inside: room shape selector + dimension inputs
  - Main area: Planner2D canvas (the room, furniture)
  - Bottom bar: 2D/3D mode toggle

Right panel (32% width):
  - Furniture catalog (scrollable)
  - Selected item controls
  - Advisory/Vastu section
  - "Confirm Layout →" button pinned to bottom
```

**Canvas area (Planner2D):**

See Planner2D section below for the full canvas spec. The canvas wrapper inside PlannerScreen should have:
- Background: `var(--n-100)`
- A subtle dot grid overlay: `radial-gradient(var(--n-300) 1px, transparent 1px)`, `background-size: 24px 24px`, opacity 0.5
- The room outline sits centered in this canvas area

**Room shape selector (in canvas header bar):**

5 preset buttons shown as small SVG thumbnails:
```
Rectangle | Alcove Rectangle | L-shape | Corner Pillar | Bathroom Cutout
Each: 52px × 40px button, border 1px solid var(--n-200), border-radius 8px
Selected: border-color var(--brand), background var(--n-100)
Contains a minimal SVG shape representation (solid line outlines, no fill)
```

**Dimension inputs:**
```
Width: input[type=number], 64px wide, suffix "ft", placeholder "12"
Length: input[type=number], 64px wide, suffix "ft", placeholder "14"
Both use the standard .input class from design system
```

**Mode toggle (bottom of canvas):**
```
Pill toggle: [  2D  |  3D  ]
  Background: var(--n-100), border: 1px solid var(--n-200), border-radius 9999px
  Active half: background var(--brand), color var(--n-50), border-radius 9999px
  Transition: 240ms var(--ease-out)
  Position: centered horizontally, 16px from canvas bottom edge
```

**Right panel — Furniture Catalog:**

Header: "Add Furniture" — 14px DM Sans font-weight 500, var(--brand)

Furniture items grouped by category: Beds · Storage · Tables · Seating · Accent

Each item rendered as a draggable chip:
```
Height: 44px, border: 1px solid var(--n-200), border-radius 8px, padding 0 12px
Background: white, shadow: var(--sh-xs)
Left: a small icon (see below), Right: name + dimensions + price

Icon: 24×24px, a simple SVG silhouette of the furniture type
  (not emoji — proper line SVG shapes)
  bed-queen: rectangular outline with headboard line
  wardrobe: tall rectangle with two vertical door lines
  desk: rectangle with L-shape for monitor stand
  chair: square with 4 small dots for legs
  etc.

Name: 13px DM Sans font-weight 500, var(--brand)
Size: 11px DM Sans, var(--n-500) e.g. "2.0 × 1.7m"
Price: 11px DM Sans, var(--n-400) e.g. "₹34,500"

Hover: box-shadow var(--sh-sm), border-color var(--n-400)
Drag start: scale(0.97), cursor grabbing
```

Dragging a chip onto the canvas places the item using the existing `addItem` store action.

**Right panel — Selected Item Controls:**

Appears below catalog when an item is selected:
```
Panel: border-top 1px solid var(--n-200), padding-top 16px
Header: item name (14px DM Sans font-weight 500) + "×" dismiss button

Controls row:
  [↻ Rotate] — btn-ghost sm, calls rotateItem(id)
  [🗑 Remove] — btn-ghost sm, color var(--clash-label), calls removeItem(id)

Below: item metadata (size, brand, price) in 11px DM Sans, var(--n-500)
```

**Right panel — Advisory Section:**

```
Section header: "Space & Vastu" — 11px DM Sans, uppercase, letter-spacing 0.08em, var(--n-400)

Constraint advisories (spatial): shown as clash-colored toasts
Vastu advisories: shown as vastu-colored toasts
See toast spec below for visual treatment.

"Keep here" on vastu toasts: calls a local state suppressor
  — once "Keep here" is clicked, that advisory string is added to a Set
  — advisories in that Set never render again in this session
```

**Toast component used in advisory section:**

```tsx
// Vastu toast
<div style={{
  display: 'flex', gap: 12, padding: '12px 16px',
  background: 'var(--vastu-bg)', border: '1px solid var(--vastu-border)',
  borderRadius: 12, marginBottom: 8
}}>
  <span style={{ color: 'var(--vastu-label)', fontSize: 13, flexShrink: 0, marginTop: 2 }}>◐</span>
  <div style={{ flex: 1 }}>
    <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--vastu-text)', marginBottom: 3 }}>
      {title}
    </p>
    <p style={{ fontSize: 12, color: 'var(--vastu-text)', opacity: 0.82, lineHeight: 1.55, marginBottom: 10 }}>
      {message}
    </p>
    <div style={{ display: 'flex', gap: 8 }}>
      <button className="toast-action-btn">Move it</button>
      <button className="toast-action-btn" onClick={() => suppress(id)}>Keep here</button>
    </div>
  </div>
</div>

// Constraint toast — same structure but clash colors, icon ⊘, no action buttons (just the warning)
```

**Confirm button (pinned bottom of right panel):**
```
"Confirm Layout →" — btn-primary, full-width
Disabled until at least 1 furniture item is placed
onClick → calls onContinue() which navigates to Style screen
```

---

### Planner2D Component (`components/Planner2D.tsx`)

The drag logic and coordinate system are correct — keep them. Rebuild only the visual rendering.

**Canvas rendering:**

The room outline:
```
Rectangle rooms: white background, border 2px solid var(--n-700), border-radius 4px
L-shape rooms: use an SVG clipPath to mask the notch area — the notch is shown with
  a diagonal crosshatch pattern (thin 1px lines at 45°, var(--n-200), opacity 0.5)
  indicating "not your space"

Internal grid lines: 24px apart, 0.5px stroke, var(--n-200), opacity 0.4

Dimension labels:
  Width: centered below the room, "12 ft" — 11px DM Sans, var(--n-400)
  Length: centered to the right (rotated -90°), "14 ft" — 11px DM Sans, var(--n-400)

Door indicator: a small arc at the bottom-center of the room wall
  Arc: 24px radius, 1px stroke, var(--n-400), from 270° to 360°
  This represents the door swing clearance zone
```

Furniture items:
```
Each item is a positioned div inside the canvas container:
  position: absolute
  background: derived from vibe's --v*-wood color with 0.85 opacity
  border: 1.5px solid same color at 1.0 opacity
  border-radius: 4px
  
  Contains:
    - Item name: 10px DM Sans, white, font-weight 500, centered
    - Size: 9px DM Sans, rgba(255,255,255,0.7), centered below name
  
  Selected state:
    outline: 2px solid var(--brand)
    outline-offset: 2px
    box-shadow: 0 0 0 4px rgba(28,25,23,0.12)
    Transition: outline 150ms var(--ease-out)
  
  Drag cursor: grab (default), grabbing (while dragging)
  
  Color coding by category:
    beds:     use vibe's --v*-wood (brownish)
    storage:  use vibe's --v*-deep (darker)
    tables:   use vibe's --v*-muted (medium)
    seating:  use vibe's --v*-accent
    accent:   var(--n-400)
```

**NOTE:** The canvas uses a coordinate system where 1 unit = 1 foot in room space.
The `scale` variable converts room units to pixels: `scale = canvasWidthPx / room.width`.
Do not break this — keep the existing coordinate math.

---

### Viewer3D Component (`components/Viewer3D.tsx`)

The GLTF model paths `/assets/3d-models/...` do not exist in the project. **Do not attempt to load them.** Use only the fallback box geometry — `FallbackFurniture` is the sole renderer for the POC.

**Improvements to the 3D scene:**

Camera:
```
Default position: [8, 8, 8] (isometric-ish angle)
Target: [0, 0, 0]
fov: 35 (tighter = more architectural)
OrbitControls: enabled but constrained
  minPolarAngle: Math.PI / 6   (30° — can't go below horizon)
  maxPolarAngle: Math.PI / 2.2 (don't go under the floor)
  enablePan: false
  minDistance: 6
  maxDistance: 24
```

Scene setup:
```tsx
<Canvas shadows camera={{ position: [8, 8, 8], fov: 35 }}>
  <color attach="background" args={[wallColor]} />
  
  {/* Lighting */}
  <ambientLight intensity={0.6} />
  <directionalLight
    position={[6, 8, 4]}
    intensity={1.2}
    castShadow
    shadow-mapSize={[2048, 2048]}
    shadow-camera-far={40}
  />
  
  {/* Floor */}
  <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
    <planeGeometry args={[room.width, room.length]} />
    <meshStandardMaterial color={floorColor(materials.flooring)} roughness={0.8} />
  </mesh>
  
  {/* Walls — back and left */}
  <mesh position={[0, room.height/2, -room.length/2]}>
    <boxGeometry args={[room.width, room.height, 0.05]} />
    <meshStandardMaterial color={materials.wallColor} roughness={0.9} />
  </mesh>
  <mesh position={[-room.width/2, room.height/2, 0]}>
    <boxGeometry args={[0.05, room.height, room.length]} />
    <meshStandardMaterial color={materials.wallColor} roughness={0.9} />
  </mesh>
  
  {/* Furniture */}
  {items.map(item => <FallbackFurniture key={item.id} ... />)}
  
  <ContactShadows position={[0, 0.01, 0]} opacity={0.3} scale={20} blur={2} />
  <OrbitControls ... />
</Canvas>
```

Room height: add `const ROOM_HEIGHT = 2.8` — standard Indian apartment ceiling.

**FallbackFurniture improvements:**
```
Instead of a single box, use category-specific geometry:

beds (code includes 'bed'):
  - Main platform: boxGeometry [width, 0.25, length]
  - Headboard: boxGeometry [width, 0.6, 0.08] positioned at the head end
  - Color: item.color (from catalog)

wardrobes (code includes 'wardrobe'):
  - Single tall box: [width, height, length]
  - Door line: thin box [0.01, height*0.8, 0.01] at center front
  - Color: item.color

desks/tables (code includes 'desk' or 'table'):
  - Tabletop: [width, 0.04, length] at height 0.73
  - 4 legs: [0.05, 0.73, 0.05] at corners
  - Color: item.color

Default (everything else):
  - Single box: [width, height, length]
  - Color: item.color

Active/selected highlight:
  emissive: active ? '#1a1512' : '#000000'
  emissiveIntensity: active ? 0.3 : 0
```

---

### SCREEN 5 — Style / Materials (`StyleScreen.tsx`)

**Layout:** Same two-panel layout as Planner. Left: 3D viewer (70%). Right: material controls (30%).

**Left panel:**
- Viewer3D fills it completely
- Small view-angle buttons: Corner · Front · Top — these change the OrbitControls target
- No text, no overlays on the 3D view itself

**Right panel — Material Controls:**

```
Header: "Materials" — Cormorant, 1.25rem, font-weight 400, var(--brand)
Sub: "Changes apply to your room instantly." — 12px DM Sans, var(--n-500)

Section: Wall Color
  Label: "WALL" — 10px DM Sans uppercase var(--n-400)
  6 swatches in a row (32×32px circles):
    Each: border 2px solid transparent, selected: border-color var(--brand)
    Colors: the WALL_SWATCHES array (keep existing)
  Below selected swatch: show the Asian Paints code e.g. "AP 8178 · Antique White"
  Swatch selected: transition on room wall color in Viewer3D, 600ms var(--ease-in-out)

Section: Flooring
  Label: "FLOORING" — same treatment
  3 option pills: Vitrified Tiles · Wood Laminate · Marble
  Selected: background var(--brand), color var(--n-50)
  Unselected: border var(--n-200), color var(--n-600)
  Each pill also shows a small colored square (24px) showing the floor color

Section: Wood Finish
  Label: "WOOD FINISH" — same treatment
  Dropdown select: standard .input styling
  Options from WOODS array (keep existing)

Section: AI Actions (4 specific buttons, not a freeform input)
  Label: "AI ACTIONS" — same treatment
  Four buttons (full-width, btn-secondary each):
    "Optimize storage"   — adds storage-first furniture suggestions
    "Open it up"         — removes least-critical item, shifts remaining
    "Vastu-align"        — moves flagged items to compliant positions
    "Budget trim"        — suggests material downgrades
  
  On click: button enters loading state (spinner + "Working…")
  On complete (2s timeout for POC): show result as a success toast
  For POC: implement simple local logic, not actual Gemini API calls
    "Optimize storage" → call addItem with a wardrobe if space allows
    "Open it up" → remove the item with the smallest price
    "Vastu-align" → move bed to store's setRoomConfig with standard south-wall position
    "Budget trim" → switch woodFinish to 'Light Oak', flooring to 'vitrified-tiles'
```

**Continue button:**
```
"Continue to The Brief →" — btn-primary, pinned to bottom of right panel
```

---

### SCREEN 6 — The Brief / Export (`ExportScreen.tsx`)

**This screen is the product's climax.** It must feel consequential.

**Layout:** Single column, max-width 900px, centered, 80px vertical padding.

**Header:**
```
Eyebrow: "ACT 4 · THE BRIEF" — 10px DM Sans, uppercase, letter-spacing 0.2em, var(--n-400)
Heading: "Your room is ready." — Cormorant, clamp(2.5rem,4vw,3.5rem), font-weight 300, var(--brand)
Sub: "This is the document your contractor will sign off on." — 15px DM Sans, var(--n-600)
```

**Preview grid:**
```
Two cards side by side:
  [1] "2D Floor Plan" — renders <Planner2D compact={true} /> (not an empty div)
      compact mode: maxEdge=280px, no drag interaction, items shown as static
  [2] "3D Room View"  — renders a static screenshot-like view
      Use a Viewer3D with OrbitControls disabled, fixed camera at [6, 6, 6]
      Reduced interaction: no mouse events, pointer-events: none
```

**Specification table:**
```
"Project Specification" heading — Cormorant 1.5rem

Table rows:
  Room         [type] · [W]ft × [L]ft · [shape]
  City         [city]
  Style        [vibe name]
  Wall         [wallPaintName] · [wallPaintCode]
  Flooring     [flooring type]
  Wood Finish  [woodFinish]
  Hardware     [hardware brand]

Then: Furniture line items
  Each item: [name] · [brand] · [dimensions] · [₹price]

Then: Cost summary rows:
  Furniture range:  ₹[furnitureLow] – ₹[furnitureHigh]
  Materials:        ₹[materialCost]
  Labour ([city]):  ₹[laborCost]
  ─────────────────────────────────
  TOTAL:            ₹[totalLow] – ₹[totalHigh]
  Total row in Cormorant, 1.5rem, var(--brand)
```

**Generate button:**
```
"Generate The Brief →" — btn-primary, lg size, centered below the table

On click:
  1. Button enters loading state: spinner + "Preparing your document…"
  2. After 1.5s: button text becomes "Download The Brief →"
  3. On "Download" click: use existing jsPDF + html2canvas logic from PlannerScreen
     to actually generate and download the PDF

The button must NOT say "Export PDF". It must say "Generate The Brief →" and then "Download The Brief →".
This naming is not negotiable — it's the product's core CTA.
```

**Start over link:**
```
Below the button: ghost text link "Start a new room →"
Font: 13px DM Sans, var(--n-500), no underline on default, underline on hover
```

---

## 6. Vibe Data — Keep All 8

The 8 vibes in `types/journey.ts` are correct and well-specified. Do not reduce to 5.

The vibe's `palette` array is used to color furniture items in the 2D canvas:
```
palette[0] → lightest (room background tint for 2D canvas background)
palette[1] → light accent (secondary furniture)
palette[2] → mid (primary furniture color)
palette[3] → deep (wardrobe/storage items)
```

Apply these to the 2D canvas via a derived color function:
```ts
function getVibeColors(vibe: VibeOption) {
  return {
    canvasBg:   vibe.palette[0],
    secondary:  vibe.palette[1],
    primary:    vibe.palette[2],
    storage:    vibe.palette[3],
  }
}
```

The 3D scene uses `item.color` which is set per-item in the catalog. Keep that.

---

## 7. Navigation Architecture

```
'landing' → no AppShell, full-bleed
'vibe'    → AppShell, step 1 (no cost chip)
'context' → AppShell, step 1 (no cost chip)
'plan'    → AppShell, step 2, show cost chip
'style'   → AppShell, step 3, show cost chip
'export'  → AppShell, step 4, show cost chip
```

`screen` state lives in `App.tsx`. All navigation goes through `navigate(screen)` which:
1. Sets the new screen
2. Closes the cost drawer
3. Scrolls to top (for non-canvas screens)

**Act-to-act page transitions:**
```
Outgoing screen: opacity 1→0, 300ms var(--ease-in-out)
Incoming screen: opacity 0→1 + translateY(24px→0), 500ms var(--ease-out), delay 100ms

Implement in App.tsx with React state:
  const [transitioning, setTransitioning] = useState(false)
  On navigate: setTransitioning(true) → wait 300ms → update screen → setTransitioning(false)
  CSS class 'screen-exit' applies outgoing animation
  CSS class 'screen-enter' applies incoming animation
```

---

## 8. File Structure to Produce

Keep the existing flat structure. Add only:
```
src/
  components/
    ui/
      Badge.tsx       — all badge variants
      Button.tsx      — all button variants
      Toast.tsx       — toast component with all variants
      CostWidget.tsx  — the cost display widget
    canvas/
      RoomShape.tsx   — SVG room shape selector thumbnails
      FurnitureChip.tsx — draggable furniture catalog item
```

Do not create a `pages/` directory, `layouts/`, or any routing library. The existing `screen` state approach in `App.tsx` is correct for this single-page POC.

---

## 9. Things the Agent Must NOT Do

1. **Do not use Tailwind's named colors** (`stone-800`, `amber-200`, `text-white`, `bg-gray-100`). Use CSS variable equivalents from the token system.

2. **Do not load Unsplash images.** They are unreliable and require internet. All backgrounds are CSS gradients or SVG.

3. **Do not attempt to load GLTF files** from `/assets/3d-models/...`. They do not exist. Use `FallbackFurniture` only.

4. **Do not put amber/warm on CTAs.** All primary buttons are `var(--brand)` (#1C1917).

5. **Do not call the product "Nirmit".** It is Nirmit throughout.

6. **Do not use the `font-meta` class** — it is DM Sans. Just use `var(--f-body)`.

7. **Do not create a new state management system.** The existing Zustand store in `useStore.ts` is complete. Use it.

8. **Do not invent animations** not in the motion contract (Chapter 06 of design system). No `animate-bounce`, no `animate-pulse` on UI elements.

9. **Do not use `outline: none` on `:focus`** without the `:not(:focus-visible)` qualifier.

10. **Do not block the user with Vastu.** Vastu toasts have "Keep here" which suppresses the advisory. Space constraint toasts warn but never prevent action.

11. **Do not show a single cost number** until the export screen. Always show a range (₹X – ₹Y) with a confidence percentage.

12. **Do not put paragraph text in Cormorant Garamond.** Cormorant is display-only. Body paragraphs, descriptions, and notes are DM Sans.

---

## 10. Build Order

Build in this sequence. Each step must be visually complete before moving to the next.

```
Step 1: index.css cleanup
  - Remove all compatibility aliases (--bg-app, --accent-warm, etc.)
  - Add motion tokens (--ease-snap, --ease-out, --ease-in-out, --ease-spring)
  - Add duration tokens (--dur-instant through --dur-act)
  - Verify font imports are Cormorant + DM Sans only

Step 2: Global component primitives
  - Button.tsx (all 3 variants, all 7 states)
  - Badge.tsx (all variants)
  - Toast.tsx (vastu, clash, ok variants)
  - CostWidget.tsx (range display with confidence bar)

Step 3: AppShell rebuild
  - Nirmit wordmark
  - ProgressTrail with correct brand tokens (no amber)
  - CostChip redesign
  - CostDrawer rebuild

Step 4: LandingScreen
  - Two-column layout
  - SVG isometric room preview
  - CountUp animation
  - Dot grid background
  - Correct copy and CTAs

Step 5: VibeSelectionScreen
  - Binary quiz with CSS gradient backgrounds (no Unsplash)
  - Analyzing state (text sequence, no bouncing dots)

Step 6: ContextQuestionsScreen
  - One-question-at-a-time with slide transition
  - All 4 question types

Step 7: Planner2D visual rebuild
  - Room outline with grid lines
  - Furniture as labeled rectangles (no emoji)
  - Selected state with outline
  - Dimension labels

Step 8: PlannerScreen layout
  - Two-panel layout
  - Room shape selector (SVG thumbnails)
  - Furniture catalog with SVG icons
  - Advisory toasts

Step 9: Viewer3D improvements
  - Camera position and constraints
  - Wall geometry
  - Improved FallbackFurniture (bed with headboard, wardrobe with door line)

Step 10: StyleScreen rebuild
  - Material control panels
  - 4 AI action buttons (local logic, no Gemini for POC)
  - Wall color → Viewer3D live update

Step 11: ExportScreen rebuild
  - Actual Planner2D embedded (not empty div)
  - Specification table
  - "Generate The Brief →" / "Download The Brief →" flow

Step 12: Act transitions
  - Screen enter/exit animations
  - Verify all navigation paths work
```

---

## 11. Scope — What Is NOT in This POC

These are explicitly out of scope. Do not attempt them:

- Gemini API calls (all AI actions use local logic)
- PDF generation fidelity (basic jsPDF output is acceptable)
- Real GLTF 3D models (box geometry only)
- Mobile layout (desktop only, min-width 1024px)
- User accounts or data persistence
- Multi-room planning
- Contractor contract template
- Walking path clearance visualization
- Free-draw wall creation
- Streaming AI responses

---

## 12. Success Criteria for the POC

The POC is complete when:

1. A user can go from Landing → Vibe quiz → Context questions → Planner → Style → Export without any errors
2. The 2D canvas shows furniture as labeled rectangles, draggable, with collision detection working
3. The 3D view shows the same room from a sensible fixed angle with wall, floor, and furniture boxes
4. The cost range is always shown as a range with a confidence %, updates when furniture is added/removed
5. Vastu advisories appear as amber toasts with "Keep here" that suppresses them
6. Space constraint advisories appear as red toasts
7. The Export screen shows the Planner2D component embedded (not an empty div)
8. "Generate The Brief →" → loading → "Download The Brief →" → triggers PDF download
9. Every screen uses Cormorant Garamond for headings and DM Sans for UI text
10. No amber/warm on any CTA button — all primary buttons are #1C1917
11. The product is named Nirmit throughout, not Nirmit

---

*End of GEMINI.md*
