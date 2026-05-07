# NIRMIT-FINAL-BUILD.md
# The Definitive POC Completion Spec

> **This supersedes GEMINI-POC-FIX.md.**
> Read the entire file before writing a single line of code.
> The agent has an existing codebase with a solid foundation. This document tells you
> exactly what to fix, what to add, and how to make the 2D→3D transition the centrepiece
> of the presentation. Every section is surgical — no rewrites of things that work.

---

## 0. Ground Rules

**Keep without touching:**
- `store/useStore.ts` — collision detection, advisory logic, L-shape notch, `findFirstFit` — all correct
- `lib/costing.ts` — city multipliers, `formatINR`, range logic — all correct
- `types/journey.ts` — 8 vibes, material presets, `buildAct1HandoffPayload` — all correct
- `App.tsx` — navigation model, screen routing — correct
- `Viewer3D.tsx` wall planes and `floorColor` helper — the wall geometry actually exists and is correct
- The drag/pointer logic inside `Planner2D.tsx` — keep all of it

**The real problem list (5 things):**
1. `Planner2D` renders emoji on grey rectangles — credibility killer
2. The 2D→3D transition feels like nothing happens — it needs to be the wow moment
3. `Viewer3D` has no category-specific geometry — just grey boxes
4. `ExportScreen` has empty `<div>` placeholders for both previews
5. The AI integration is a string-matching stub when it could be a real Anthropic API call

---

## 1. The 2D → 3D Transition — Make This Immaculate

This is the most important thing in the entire POC. When the user clicks "Confirm Layout →"
they should feel like the room just came alive. Here is exactly how to build it.

### 1a. The Transition Mechanic

In `PlannerScreen.tsx`, when the user switches from `'2D'` to `'3D'` (via the mode toggle)
or clicks "Confirm Layout →", do not navigate immediately. Run this sequence:

```tsx
// State for the transition
const [transitioning, setTransitioning] = useState(false);
const [transitionPhase, setTransitionPhase] = useState<'idle' | 'collapse' | 'build' | 'done'>('idle');

const handleGoTo3D = () => {
  setTransitioning(true);
  setTransitionPhase('collapse');

  // Phase 1: 2D canvas "folds away" — 400ms
  setTimeout(() => {
    setTransitionPhase('build');
  }, 400);

  // Phase 2: 3D scene "builds in" — 800ms after fold
  setTimeout(() => {
    setTransitionPhase('done');
    setTransitioning(false);
    setViewMode('3D');
  }, 1200);
};
```

The canvas wrapper responds to transition phases:

```tsx
<div
  style={{
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
    // Phase: collapse — 2D canvas slides up and fades out
    opacity: transitionPhase === 'collapse' ? 0 : 1,
    transform: transitionPhase === 'collapse'
      ? 'translateY(-20px) scale(0.97)'
      : 'translateY(0) scale(1)',
    transition: 'opacity 350ms cubic-bezier(0.45,0,0.55,1), transform 350ms cubic-bezier(0.45,0,0.55,1)',
  }}
>
  {viewMode === '2D' ? <Planner2D /> : <Viewer3D buildPhase={transitionPhase} />}
</div>
```

### 1b. Viewer3D `buildPhase` prop — the room assembles piece by piece

Add `buildPhase` prop to `Viewer3D`. When `buildPhase === 'build'`, animate each element in
with a staggered delay using `useSpring` from `@react-spring/three` (already available via
`@react-three/drei`). If spring is not available, use a simple opacity/position approach
with `useFrame` and a timer ref.

```tsx
// In Viewer3D, pass buildPhase down to SceneContent
// In SceneContent, local state tracks "assembled" flag

function SceneContent({ buildPhase }: { buildPhase?: string }) {
  const [assembled, setAssembled] = useState(false);
  const assembleTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (buildPhase === 'build') {
      assembleTimer.current = setTimeout(() => setAssembled(true), 100);
    }
    return () => { if (assembleTimer.current) clearTimeout(assembleTimer.current); };
  }, [buildPhase]);

  // Pass `assembled` and a `staggerIndex` to each mesh
  // Meshes that are not assembled: position.y = position.y - 2, opacity = 0
  // Assembled: lerp to final position over 600ms
```

The stagger order: floor first (index 0), then back wall (1), left wall (2), right wall (3),
then each furniture item in order (4+). Each one enters 80ms after the previous.

**This creates the effect of a room literally being constructed in front of the user.**

### 1c. The "room is ready" moment

When all elements are assembled, show a brief overlay badge:

```tsx
// Rendered inside the Canvas wrapper (outside Canvas, position: absolute)
{assembled && !badgeDismissed && (
  <div style={{
    position: 'absolute',
    top: 20, left: '50%',
    transform: 'translateX(-50%)',
    background: 'rgba(28,25,23,0.9)',
    backdropFilter: 'blur(8px)',
    borderRadius: 9999,
    padding: '8px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    zIndex: 20,
    animation: 'slideDown 400ms cubic-bezier(0.16,1,0.3,1)',
  }}>
    <span style={{ color: '#4ADE80', fontSize: 13 }}>✓</span>
    <span style={{ color: 'var(--n-50)', fontFamily: 'var(--f-body)', fontSize: 12,
      fontWeight: 500, letterSpacing: '0.04em' }}>
      Room assembled — drag to explore
    </span>
  </div>
)}
```

Auto-dismiss after 2.5s.

### 1d. Mode toggle visual treatment

The 2D/3D pill toggle in the PlannerScreen bottom bar:

```tsx
<div style={{
  display: 'inline-flex',
  background: 'var(--n-100)',
  border: '1px solid var(--n-200)',
  borderRadius: 9999,
  padding: 3,
  gap: 2,
}}>
  {(['2D', '3D'] as const).map(mode => (
    <button
      key={mode}
      onClick={() => mode === '3D' ? handleGoTo3D() : setViewMode('2D')}
      style={{
        padding: '6px 20px',
        borderRadius: 9999,
        border: 'none',
        fontFamily: 'var(--f-body)',
        fontSize: 13,
        fontWeight: 500,
        letterSpacing: '0.04em',
        cursor: 'pointer',
        transition: 'all 240ms cubic-bezier(0.16,1,0.3,1)',
        background: viewMode === mode ? 'var(--brand)' : 'transparent',
        color: viewMode === mode ? 'var(--n-50)' : 'var(--n-500)',
        boxShadow: viewMode === mode ? 'var(--sh-sm)' : 'none',
      }}
    >
      {mode}
    </button>
  ))}
</div>
```

---

## 2. Planner2D — Replace Emoji with Proper Furniture Shapes

Keep all drag/pointer logic. Only change the visual output.

### 2a. Furniture rectangle rendering

Replace the emoji icon rendering with this:

```tsx
// Each furniture item — replace the interior content
<div
  key={item.id}
  onPointerDown={(e) => handlePointerDown(e, item.id)}
  style={{
    position: 'absolute',
    left: (item.x * scale) - widthPx / 2,
    top: (item.y * scale) - lengthPx / 2,
    width: widthPx,
    height: lengthPx,
    transform: `rotate(${item.rotation}deg)`,
    transformOrigin: 'center center',
    background: getCategoryBg(item.code),
    border: isActive ? '2px solid var(--brand)' : `1.5px solid ${getCategoryBorder(item.code)}`,
    borderRadius: 4,
    cursor: isDragging ? 'grabbing' : 'grab',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    userSelect: 'none',
    boxShadow: isActive
      ? '0 0 0 3px rgba(28,25,23,0.15), 0 4px 12px rgba(0,0,0,0.15)'
      : isDragging
        ? '0 8px 24px rgba(0,0,0,0.2)'
        : '0 1px 4px rgba(0,0,0,0.08)',
    transition: isDragging ? 'none' : 'box-shadow 150ms, border-color 150ms, transform 150ms',
    zIndex: isActive ? 10 : isDragging ? 20 : 1,
    transform: `rotate(${item.rotation}deg) scale(${isDragging ? 1.04 : 1})`,
    overflow: 'hidden',
  }}
>
  {/* Furniture type-specific SVG shape inside */}
  <FurnitureSVGIcon code={item.code} widthPx={widthPx} heightPx={lengthPx} />

  {/* Label */}
  {widthPx > 50 && lengthPx > 32 && (
    <span style={{
      fontSize: Math.max(8, Math.min(11, widthPx / 9)),
      fontWeight: 600,
      color: 'rgba(255,255,255,0.95)',
      fontFamily: 'var(--f-body)',
      lineHeight: 1.2,
      textAlign: 'center',
      padding: '0 3px',
      pointerEvents: 'none',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      maxWidth: '90%',
      textShadow: '0 1px 2px rgba(0,0,0,0.3)',
    }}>
      {item.name}
    </span>
  )}
</div>
```

### 2b. Category colors

```tsx
function getCategoryBg(code: string): string {
  if (code.includes('bed')) return '#8B6F52';
  if (code.includes('wardrobe') || code.includes('storage')) return '#5C4A32';
  if (code.includes('desk') || code.includes('table') || code.includes('tv')) return '#7A6248';
  if (code.includes('chair') || code.includes('sofa') || code.includes('seating')) return '#9B7B5A';
  if (code.includes('nightstand') || code.includes('side')) return '#A08060';
  return '#8A7260';
}

function getCategoryBorder(code: string): string {
  // Slightly darker version of the bg
  if (code.includes('bed')) return '#6B5040';
  if (code.includes('wardrobe') || code.includes('storage')) return '#3C2E1A';
  if (code.includes('desk') || code.includes('table')) return '#5A4230';
  return '#6A5240';
}
```

### 2c. Furniture SVG icons inside the rectangles

These are tiny SVG shapes drawn in white, giving visual identity to each piece:

```tsx
function FurnitureSVGIcon({ code, widthPx, heightPx }: { code: string; widthPx: number; heightPx: number }) {
  const w = widthPx;
  const h = heightPx;
  const opacity = 0.25; // subtle ghost shape

  if (code.includes('bed')) {
    // Headboard + mattress silhouette
    return (
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} viewBox={`0 0 ${w} ${h}`}>
        {/* Headboard */}
        <rect x={w * 0.05} y={h * 0.04} width={w * 0.9} height={h * 0.22} rx={2} fill="white" opacity={opacity} />
        {/* Mattress */}
        <rect x={w * 0.08} y={h * 0.3} width={w * 0.84} height={h * 0.62} rx={3} fill="white" opacity={opacity * 0.7} />
        {/* Pillow */}
        <rect x={w * 0.18} y={h * 0.35} width={w * 0.28} height={h * 0.2} rx={2} fill="white" opacity={opacity} />
        <rect x={w * 0.54} y={h * 0.35} width={w * 0.28} height={h * 0.2} rx={2} fill="white" opacity={opacity} />
      </svg>
    );
  }
  if (code.includes('wardrobe')) {
    // Tall rectangle with door lines
    return (
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} viewBox={`0 0 ${w} ${h}`}>
        <rect x={w * 0.06} y={h * 0.06} width={w * 0.88} height={h * 0.88} rx={2} fill="none" stroke="white" strokeWidth={1} opacity={opacity * 1.5} />
        {/* Door dividers */}
        {[0.39, 0.61].map((pos, i) => (
          <line key={i} x1={w * pos} y1={h * 0.1} x2={w * pos} y2={h * 0.9} stroke="white" strokeWidth={0.8} opacity={opacity * 1.5} />
        ))}
        {/* Handle dots */}
        {[0.28, 0.5, 0.72].map((pos, i) => (
          <circle key={i} cx={w * pos} cy={h * 0.65} r={2} fill="white" opacity={opacity * 2} />
        ))}
      </svg>
    );
  }
  if (code.includes('desk') || code.includes('table')) {
    // Tabletop + 4 legs
    return (
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} viewBox={`0 0 ${w} ${h}`}>
        <rect x={w * 0.08} y={h * 0.08} width={w * 0.84} height={h * 0.84} rx={2} fill="none" stroke="white" strokeWidth={0.8} opacity={opacity * 1.5} />
        {/* Legs */}
        {[[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].map(([lx, ly], i) => (
          <rect key={i} x={w * lx - 2} y={h * ly - 2} width={4} height={4} rx={1} fill="white" opacity={opacity * 1.5} />
        ))}
      </svg>
    );
  }
  if (code.includes('chair') || code.includes('sofa')) {
    // Seat silhouette
    return (
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} viewBox={`0 0 ${w} ${h}`}>
        <rect x={w * 0.1} y={h * 0.1} width={w * 0.8} height={h * 0.25} rx={2} fill="white" opacity={opacity} />
        <rect x={w * 0.1} y={h * 0.38} width={w * 0.8} height={h * 0.5} rx={3} fill="white" opacity={opacity * 0.7} />
      </svg>
    );
  }
  if (code.includes('nightstand') || code.includes('side')) {
    return (
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} viewBox={`0 0 ${w} ${h}`}>
        <rect x={w * 0.1} y={h * 0.1} width={w * 0.8} height={h * 0.8} rx={2} fill="none" stroke="white" strokeWidth={0.8} opacity={opacity * 1.5} />
        <line x1={w * 0.1} y1={h * 0.5} x2={w * 0.9} y2={h * 0.5} stroke="white" strokeWidth={0.6} opacity={opacity} />
      </svg>
    );
  }
  // Default
  return (
    <svg width={w} height={h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} viewBox={`0 0 ${w} ${h}`}>
      <rect x={w * 0.12} y={h * 0.12} width={w * 0.76} height={h * 0.76} rx={3} fill="none" stroke="white" strokeWidth={0.8} opacity={opacity} />
    </svg>
  );
}
```

### 2d. Room canvas visual upgrades

The room container background and grid:

```tsx
// Canvas container (the div wrapping the room outline)
<div
  ref={containerRef}
  style={{
    position: 'relative',
    width: roomWidthPx,
    height: roomLengthPx,
    margin: 'auto',
    // Dot grid background
    backgroundImage: 'radial-gradient(var(--n-300) 1px, transparent 1px)',
    backgroundSize: `${scale}px ${scale}px`, // 1 unit = 1 ft grid
    backgroundColor: 'var(--n-50)',
  }}
>
  {/* Room outline */}
  <div style={{
    position: 'absolute',
    inset: 0,
    border: '2px solid var(--n-700)',
    borderRadius: 4,
    boxShadow: 'inset 0 0 0 1px rgba(28,25,23,0.04)',
    overflow: 'hidden',
    background: 'white',
  }}>
    {/* L-shape notch mask */}
    {room.shape === 'l-shape' && notchStyle && (
      <div style={{
        position: 'absolute',
        ...notchStyle,
        background: 'var(--n-100)',
        borderLeft: '2px solid var(--n-700)',
        borderBottom: '2px solid var(--n-700)',
        backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 4px, var(--n-200) 4px, var(--n-200) 5px)',
      }} />
    )}

    {/* Door arc */}
    <svg
      style={{ position: 'absolute', bottom: 0, left: roomWidthPx / 2 - 24, pointerEvents: 'none' }}
      width={48} height={24}
      viewBox="0 0 48 24"
    >
      <path d="M 0 24 A 24 24 0 0 1 24 0" fill="rgba(28,25,23,0.08)" stroke="var(--n-400)" strokeWidth="1" strokeDasharray="3 2" />
    </svg>

    {/* Furniture items */}
    {items.map(item => /* ... */)}
  </div>

  {/* Dimension labels */}
  <div style={{
    position: 'absolute', bottom: -22, left: 0, width: '100%',
    textAlign: 'center', fontSize: 11, fontFamily: 'var(--f-body)',
    color: 'var(--n-400)', letterSpacing: '0.04em'
  }}>
    {room.width} ft
  </div>
  <div style={{
    position: 'absolute', right: -28, top: 0, height: '100%',
    display: 'flex', alignItems: 'center',
    fontSize: 11, fontFamily: 'var(--f-body)',
    color: 'var(--n-400)', letterSpacing: '0.04em',
    transform: 'rotate(90deg)',
  }}>
    {room.length} ft
  </div>
</div>
```

---

## 3. Viewer3D — Category-Specific Geometry

The walls already exist in `SceneContent`. The problem is `FallbackFurniture` renders
a single grey box for everything. Replace it with this:

```tsx
function FallbackFurniture({ item, roomWidth, roomLength, active }: {
  item: Item; roomWidth: number; roomLength: number; active: boolean;
}) {
  const x = item.x - roomWidth / 2;
  const z = item.y - roomLength / 2;
  const rotY = (item.rotation * Math.PI) / 180;
  const em = active ? '#1a1208' : '#000000';
  const emI = active ? 0.25 : 0;

  function lighten(hex: string, amt: number) {
    const n = parseInt(hex.replace('#',''), 16);
    const r = Math.min(255, Math.max(0, (n >> 16) + amt));
    const g = Math.min(255, Math.max(0, ((n >> 8) & 0xff) + amt));
    const b = Math.min(255, Math.max(0, (n & 0xff) + amt));
    return '#' + [r,g,b].map(v => v.toString(16).padStart(2,'0')).join('');
  }

  if (item.code.includes('bed')) {
    return (
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* Base/platform */}
        <mesh castShadow receiveShadow position={[0, 0.12, 0]}>
          <boxGeometry args={[item.width, 0.24, item.length]} />
          <meshStandardMaterial color={lighten(item.color, -20)} roughness={0.85} emissive={em} emissiveIntensity={emI} />
        </mesh>
        {/* Mattress */}
        <mesh castShadow position={[0, 0.3, 0.04]}>
          <boxGeometry args={[item.width - 0.04, 0.18, item.length - 0.1]} />
          <meshStandardMaterial color={lighten(item.color, 30)} roughness={0.95} emissive={em} emissiveIntensity={emI} />
        </mesh>
        {/* Headboard */}
        <mesh castShadow position={[0, 0.56, -(item.length/2) + 0.06]}>
          <boxGeometry args={[item.width, 0.72, 0.1]} />
          <meshStandardMaterial color={item.color} roughness={0.7} emissive={em} emissiveIntensity={emI} />
        </mesh>
        {/* Pillows */}
        <mesh castShadow position={[-item.width * 0.2, 0.42, -(item.length/2) + 0.35]}>
          <boxGeometry args={[item.width * 0.32, 0.08, 0.42]} />
          <meshStandardMaterial color="#F5F0E8" roughness={0.98} />
        </mesh>
        <mesh castShadow position={[item.width * 0.2, 0.42, -(item.length/2) + 0.35]}>
          <boxGeometry args={[item.width * 0.32, 0.08, 0.42]} />
          <meshStandardMaterial color="#F0EBE3" roughness={0.98} />
        </mesh>
      </group>
    );
  }

  if (item.code.includes('wardrobe')) {
    const doorW = item.width / 3;
    return (
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* Main body */}
        <mesh castShadow receiveShadow position={[0, item.height / 2, 0]}>
          <boxGeometry args={[item.width, item.height, item.length]} />
          <meshStandardMaterial color={item.color} roughness={0.65} emissive={em} emissiveIntensity={emI} />
        </mesh>
        {/* Door panels with slight inset */}
        {[-doorW, 0, doorW].map((dx, i) => (
          <mesh key={i} castShadow position={[dx, item.height * 0.5, item.length / 2 + 0.005]}>
            <boxGeometry args={[doorW - 0.02, item.height * 0.9, 0.01]} />
            <meshStandardMaterial color={lighten(item.color, 15)} roughness={0.5} />
          </mesh>
        ))}
        {/* Handles */}
        {[-doorW + 0.14, 0.14, doorW + 0.14].map((dx, i) => (
          <mesh key={i} castShadow position={[dx, item.height * 0.52, item.length / 2 + 0.02]}>
            <cylinderGeometry args={[0.01, 0.01, 0.08, 8]} />
            <meshStandardMaterial color="#C8A96E" metalness={0.7} roughness={0.2} />
          </mesh>
        ))}
      </group>
    );
  }

  if (item.code.includes('desk') || item.code.includes('table') || item.code.includes('tv')) {
    const legH = 0.72;
    return (
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* Top */}
        <mesh castShadow receiveShadow position={[0, legH + 0.025, 0]}>
          <boxGeometry args={[item.width, 0.05, item.length]} />
          <meshStandardMaterial color={item.color} roughness={0.55} emissive={em} emissiveIntensity={emI} />
        </mesh>
        {/* Four legs */}
        {[
          [-(item.width/2 - 0.05), -(item.length/2 - 0.05)],
          [ (item.width/2 - 0.05), -(item.length/2 - 0.05)],
          [-(item.width/2 - 0.05),  (item.length/2 - 0.05)],
          [ (item.width/2 - 0.05),  (item.length/2 - 0.05)],
        ].map(([lx, lz], i) => (
          <mesh key={i} castShadow position={[lx as number, legH / 2, lz as number]}>
            <boxGeometry args={[0.04, legH, 0.04]} />
            <meshStandardMaterial color={lighten(item.color, -20)} roughness={0.7} />
          </mesh>
        ))}
      </group>
    );
  }

  if (item.code.includes('chair') || item.code.includes('sofa')) {
    return (
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* Seat */}
        <mesh castShadow receiveShadow position={[0, 0.42, 0.04]}>
          <boxGeometry args={[item.width, 0.1, item.length * 0.6]} />
          <meshStandardMaterial color={item.color} roughness={0.88} emissive={em} emissiveIntensity={emI} />
        </mesh>
        {/* Back */}
        <mesh castShadow position={[0, 0.68, -(item.length * 0.25)]}>
          <boxGeometry args={[item.width, 0.5, 0.1]} />
          <meshStandardMaterial color={lighten(item.color, -10)} roughness={0.85} emissive={em} emissiveIntensity={emI} />
        </mesh>
        {/* Legs */}
        {[[-item.width/2+0.06, 0.06], [item.width/2-0.06, 0.06],
          [-item.width/2+0.06, item.length*0.3], [item.width/2-0.06, item.length*0.3]
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx as number, 0.2, lz as number]}>
            <boxGeometry args={[0.04, 0.4, 0.04]} />
            <meshStandardMaterial color={lighten(item.color, -25)} roughness={0.6} />
          </mesh>
        ))}
      </group>
    );
  }

  if (item.code.includes('nightstand') || item.code.includes('side')) {
    return (
      <mesh castShadow receiveShadow position={[x, item.height / 2, z]} rotation={[0, rotY, 0]}>
        <boxGeometry args={[item.width, item.height, item.length]} />
        <meshStandardMaterial color={item.color} roughness={0.7} emissive={em} emissiveIntensity={emI} />
      </mesh>
    );
  }

  // Default fallback
  return (
    <mesh castShadow receiveShadow position={[x, item.height / 2, z]} rotation={[0, rotY, 0]}>
      <boxGeometry args={[item.width, item.height, item.length]} />
      <meshStandardMaterial color={item.color} roughness={0.72} emissive={em} emissiveIntensity={emI} />
    </mesh>
  );
}
```

Also improve the existing SceneContent lighting:

```tsx
// Replace the single directionalLight with:
<ambientLight intensity={0.65} color="#FFF8F2" />
<directionalLight
  castShadow
  position={[room.width * 0.7, 4.5, room.length * 0.5]}
  intensity={1.3}
  color="#FFF5E8"
  shadow-mapSize={[2048, 2048]}
  shadow-camera-far={40}
  shadow-camera-left={-12}
  shadow-camera-right={12}
  shadow-camera-top={12}
  shadow-camera-bottom={-12}
/>
{/* Soft fill from window side */}
<pointLight position={[room.width * 0.4, 2.2, 0]} intensity={0.5} color="#E8F0FF" />
```

---

## 4. AI Integration — Real Anthropic API Calls

This is what elevates the POC from a prototype to something that feels alive.

### 4a. What gets real AI

Two interactions get genuine Anthropic API calls. Everything else stays as local logic.

**Interaction 1 — StyleScreen AI input (the freeform prompt)**

The current `handleAi` function is a string-matching stub. Replace it with a real API call.

```tsx
// In StyleScreen.tsx

const [aiLoading, setAiLoading] = useState(false);
const [aiResult, setAiResult] = useState('');

const handleAi = async () => {
  if (!aiInput.trim()) return;
  setAiLoading(true);
  setAiResult('');

  try {
    const context = {
      roomType: room.type,
      roomWidth: room.width,
      roomLength: room.length,
      currentWallColor: materials.wallColor,
      currentFlooring: materials.flooring,
      currentWoodFinish: materials.woodFinish,
      vibe: selectedVibe?.name ?? 'not set',
      itemCount: items.length,
      userRequest: aiInput,
    };

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 400,
        system: `You are Nirmit's interior design AI for urban Indian homes.
The user is designing a room. When they describe a change, respond ONLY with a JSON object:
{
  "wallColor": "#hexcode or null",
  "flooring": "vitrified-tiles | wood-laminate | marble | null",
  "woodFinish": "string or null",
  "message": "one friendly sentence confirming what you changed, using Indian material brand names where relevant"
}
Use Asian Paints colour references for Indian contexts. Warm, practical tone. Never use null for message.
Do not include markdown or backticks. Return pure JSON only.`,
        messages: [{ role: 'user', content: JSON.stringify(context) }]
      })
    });

    const data = await response.json();
    const raw = data.content?.map((b: { type: string; text?: string }) => b.text ?? '').join('') ?? '';
    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    if (parsed.wallColor) setMaterials({ wallColor: parsed.wallColor });
    if (parsed.flooring && ['vitrified-tiles', 'wood-laminate', 'marble'].includes(parsed.flooring)) {
      setMaterials({ flooring: parsed.flooring });
    }
    if (parsed.woodFinish) setMaterials({ woodFinish: parsed.woodFinish });
    setAiResult(parsed.message ?? 'Done.');

  } catch (err) {
    setAiResult('Could not apply change. Try: "warm white walls" or "wood laminate floor".');
  } finally {
    setAiLoading(false);
    setAiInput('');
  }
};
```

The input UI in StyleScreen right panel:

```tsx
{/* AI Input section */}
<div style={{ borderTop: '1px solid var(--n-200)', paddingTop: 16, marginTop: 8 }}>
  <div style={{ fontSize: '0.625rem', fontWeight: 500, letterSpacing: '0.12em',
    textTransform: 'uppercase', color: 'var(--n-400)', marginBottom: 10 }}>
    Ask AI
  </div>
  <div style={{ display: 'flex', gap: 8 }}>
    <input
      value={aiInput}
      onChange={e => setAiInput(e.target.value)}
      onKeyDown={e => e.key === 'Enter' && handleAi()}
      placeholder="e.g. warm white walls, wood floor..."
      style={{
        flex: 1,
        padding: '8px 12px',
        fontSize: 13,
        fontFamily: 'var(--f-body)',
        border: '1px solid var(--n-300)',
        borderRadius: 9999,
        background: 'var(--n-50)',
        color: 'var(--brand)',
        outline: 'none',
      }}
    />
    <button
      onClick={handleAi}
      disabled={aiLoading || !aiInput.trim()}
      style={{
        padding: '8px 14px',
        borderRadius: 9999,
        border: 'none',
        background: 'var(--brand)',
        color: 'var(--n-50)',
        fontSize: 13,
        fontFamily: 'var(--f-body)',
        cursor: aiLoading ? 'not-allowed' : 'pointer',
        opacity: aiLoading ? 0.6 : 1,
        display: 'flex', alignItems: 'center', gap: 6,
        flexShrink: 0,
      }}
    >
      {aiLoading
        ? <span style={{ width: 12, height: 12, border: '2px solid rgba(255,255,255,0.3)',
            borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        : '→'}
    </button>
  </div>
  {aiResult && (
    <div style={{
      marginTop: 10, padding: '10px 12px',
      background: 'var(--ok-bg)', border: '1px solid var(--ok-border)',
      borderRadius: 10, fontSize: 12, color: 'var(--ok-text)', lineHeight: 1.5,
      animation: 'slideIn 300ms cubic-bezier(0.16,1,0.3,1)',
    }}>
      ✓ {aiResult}
    </div>
  )}
</div>
```

**Interaction 2 — ExportScreen "Generate The Brief →"**

When the user clicks Generate, before showing the download button, call Claude to write
a one-paragraph contractor scope summary. This gets embedded in the PDF and displayed
on screen.

```tsx
const [scopeText, setScopeText] = useState('');
const [generating, setGenerating] = useState(false);
const [ready, setReady] = useState(false);

const handleGenerate = async () => {
  setGenerating(true);
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 300,
        system: `You write formal contractor scope sections for Indian interior renovation projects.
Write ONE paragraph (4-6 sentences) that a homeowner would hand to a carpenter.
Be specific about materials, brands, and quantities. Mention Indian brands: CenturyPly, Greenlam, Hettich, Asian Paints.
Never use bullet points. Write in plain English, formal but not bureaucratic.
Do not include any preamble. Start directly with the scope.`,
        messages: [{
          role: 'user',
          content: `Write a contractor scope paragraph for:
Room: ${room.type.replace('-',' ')}, ${room.width}ft × ${room.length}ft
City: ${city ?? 'Mumbai'}
Style: ${selectedVibe?.name ?? 'Modern'}
Wall: ${selectedVibe?.materialPreset?.wallPaintName ?? 'Antique White'}
Flooring: ${materials.flooring.replace('-',' ')}
Wood finish: ${materials.woodFinish}
Hardware: ${selectedVibe?.materialPreset?.hardware ?? 'Hettich'}
Furniture: ${items.map(i => `${i.name} (${i.brand})`).join(', ')}
Total estimate: ₹${formatINR(summary.totalLow)} – ₹${formatINR(summary.totalHigh)}`
        }]
      })
    });
    const data = await response.json();
    const text = data.content?.map((b: { type: string; text?: string }) => b.text ?? '').join('') ?? '';
    setScopeText(text.trim());
  } catch {
    setScopeText(`This project covers the supply and installation of ${items.length} furniture pieces in the ${room.type.replace('-',' ')} as per the floor plan. All wood materials to be CenturyPly BWP-grade 19mm unless otherwise specified. Finish to be ${materials.woodFinish} as per the material schedule. Hardware to be ${selectedVibe?.materialPreset?.hardware ?? 'Hettich'} grade throughout.`);
  } finally {
    setGenerating(false);
    setReady(true);
  }
};
```

Display the scope text in ExportScreen above the cost breakdown, inside a styled box:

```tsx
{scopeText && (
  <div style={{
    border: '1px solid var(--n-200)',
    borderRadius: 16,
    padding: '20px 24px',
    background: 'var(--n-50)',
    animation: 'slideIn 400ms cubic-bezier(0.16,1,0.3,1)',
  }}>
    <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.12em',
      textTransform: 'uppercase', color: 'var(--n-400)', marginBottom: 12 }}>
      Contractor Scope — AI Generated
    </div>
    <p style={{ fontSize: 13, color: 'var(--n-700)', lineHeight: 1.7, margin: 0,
      fontFamily: 'var(--f-body)' }}>
      {scopeText}
    </p>
  </div>
)}
```

### 4b. The 4 AI Action Buttons (StyleScreen) — local logic is fine for these

These four buttons are fast UX moments, not deep AI. Keep them local:

```tsx
const AI_ACTIONS = [
  {
    label: 'Optimize storage',
    icon: '⊞',
    action: () => {
      const hasWardrobe = items.some(i => i.code.includes('wardrobe'));
      if (!hasWardrobe) {
        // Add a 2-door wardrobe at a sensible position
        addItem({
          code: 'wardrobe-2d', name: '2 Door Wardrobe', category: 'storage',
          width: 1.6, length: 0.62, height: 2.2, color: '#9c7b56',
          price: 29200, brand: 'Spacewood', x: room.width - 1.2, y: 1.5, rotation: 0, modelPath: ''
        });
        return 'Added a 2-door Spacewood wardrobe near the wall.';
      }
      return 'Storage is already well-covered.';
    }
  },
  {
    label: 'Open it up',
    icon: '↔',
    action: () => {
      const cheapest = [...items].sort((a, b) => a.price - b.price)[0];
      if (cheapest) {
        removeItem(cheapest.id);
        return `Removed ${cheapest.name} to free up circulation space.`;
      }
      return 'Room is already open.';
    }
  },
  {
    label: 'Vastu-align',
    icon: '◐',
    action: () => {
      const bed = items.find(i => i.code.includes('bed'));
      if (bed) {
        // Move bed to south (high y) and west (low x) — classic Vastu
        updateItem(bed.id, {
          x: Math.min(bed.width / 2 + 0.5, room.width * 0.35),
          y: Math.max(room.length - bed.length / 2 - 0.4, room.length * 0.65),
        });
        return 'Bed moved toward south-west — preferred Vastu placement.';
      }
      return 'No bed found to reposition.';
    }
  },
  {
    label: 'Budget trim',
    icon: '₹',
    action: () => {
      setMaterials({ flooring: 'vitrified-tiles', woodFinish: 'Light Oak' });
      return 'Switched to vitrified tiles and Light Oak — saves ~₹18,000.';
    }
  },
];
```

Render as buttons with loading state:

```tsx
const [actionFeedback, setActionFeedback] = useState('');
const [actionLoading, setActionLoading] = useState<string | null>(null);

const runAction = (action: typeof AI_ACTIONS[0]) => {
  setActionLoading(action.label);
  setTimeout(() => {
    const result = action.action();
    setActionFeedback(result);
    setActionLoading(null);
    setTimeout(() => setActionFeedback(''), 3500);
  }, 900);
};
```

---

## 5. PlannerScreen — Three-Column Layout

This is the correct structural layout for the screen. Many issues (squish, hidden advisories)
come from the layout being wrong.

```tsx
return (
  <div style={{
    display: 'flex',
    height: 'calc(100vh - 56px)', // 56px = AppShell header
    overflow: 'hidden',
    background: 'var(--n-50)',
  }}>

    {/* LEFT SIDEBAR — 268px, furniture catalog */}
    <aside style={{
      width: 268, flexShrink: 0,
      height: '100%', overflowY: 'auto',
      borderRight: '1px solid var(--n-200)',
      background: 'white',
      display: 'flex', flexDirection: 'column',
    }}>
      <FurnitureCatalogPanel />
    </aside>

    {/* CENTER — canvas + toolbar */}
    <main style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      overflow: 'hidden', position: 'relative',
      background: 'var(--n-50)',
    }}>
      {/* Top bar: room config */}
      <RoomConfigBar />

      {/* Canvas area */}
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        {viewMode === '2D'
          ? <Planner2D />
          : <Viewer3D buildPhase={buildPhase} />
        }
      </div>

      {/* Bottom bar: mode toggle + confirm */}
      <div style={{
        padding: '10px 24px',
        borderTop: '1px solid var(--n-200)',
        background: 'white',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <ModeToggle viewMode={viewMode} onToggle={handleModeChange} />
        <button
          className="btn-primary"
          onClick={onContinue}
          disabled={items.length === 0}
          style={{ opacity: items.length === 0 ? 0.38 : 1 }}
        >
          Confirm Layout →
        </button>
      </div>
    </main>

    {/* RIGHT SIDEBAR — 292px, cost + advisories + selected item */}
    <aside style={{
      width: 292, flexShrink: 0,
      height: '100%', overflowY: 'auto',
      borderLeft: '1px solid var(--n-200)',
      background: 'white',
      display: 'flex', flexDirection: 'column',
    }}>
      <AdvisoryPanel items={items} advisories={advisories} />
    </aside>

  </div>
);
```

---

## 6. ExportScreen — The Brief as a Real Document

Replace empty divs with actual content. Key changes from current state:

```tsx
export default function ExportScreen({ selectedVibe, city, summary, onBack, onStartOver }) {
  const room = useStore(s => s.room);
  const materials = useStore(s => s.materials);
  const items = useStore(s => s.items);
  const [generating, setGenerating] = useState(false);
  const [ready, setReady] = useState(false);
  const [scopeText, setScopeText] = useState('');
  const briefRef = useRef<HTMLDivElement>(null);

  const handleGenerate = async () => { /* AI call from Section 4b above */ };

  const handleDownload = async () => {
    if (!briefRef.current) return;
    const canvas = await html2canvas(briefRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    });
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const imgW = 210;
    const imgH = (canvas.height * imgW) / canvas.width;
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, imgW, imgH);
    pdf.save(`Nirmit-Brief-${city ?? 'Room'}-${new Date().toLocaleDateString('en-IN').replace(/\//g,'-')}.pdf`);
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--n-100)', padding: '32px 20px 80px' }}>
      <div ref={briefRef} style={{
        maxWidth: 880, margin: '0 auto',
        background: 'white',
        borderRadius: 20,
        boxShadow: 'var(--sh-xl, 0 20px 60px rgba(0,0,0,0.1))',
        overflow: 'hidden',
      }}>

        {/* Document header */}
        <div style={{ background: 'var(--brand)', padding: '28px 40px' }}>
          <div style={{ fontSize: '0.6rem', fontWeight: 500, letterSpacing: '0.18em',
            textTransform: 'uppercase', color: 'rgba(250,250,248,0.45)', marginBottom: 6 }}>
            Nirmit · Room Brief
          </div>
          <div style={{ fontFamily: 'var(--f-display)', fontSize: '2rem', fontWeight: 300,
            color: 'var(--n-50)', lineHeight: 1.1 }}>
            {selectedVibe?.name ?? 'Your Room'} — {city ?? 'India'}
          </div>
          <div style={{ marginTop: 6, fontSize: 12, color: 'rgba(250,250,248,0.45)' }}>
            {new Date().toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' })}
            {' · '}
            {room.width}ft × {room.length}ft {room.type.replace('-',' ')}
          </div>
        </div>

        <div style={{ padding: '32px 40px', display: 'flex', flexDirection: 'column', gap: 28 }}>

          {/* 2D + 3D previews — actual components, not empty divs */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={{ border: '1px solid var(--n-200)', borderRadius: 14, overflow: 'hidden' }}>
              <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--n-200)',
                background: 'var(--n-50)', fontSize: 10, fontWeight: 500,
                letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--n-400)' }}>
                2D Floor Plan
              </div>
              <div style={{ padding: 16 }}>
                <Planner2D compact={true} />
              </div>
            </div>
            <div style={{ border: '1px solid var(--n-200)', borderRadius: 14, overflow: 'hidden' }}>
              <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--n-200)',
                background: 'var(--n-50)', fontSize: 10, fontWeight: 500,
                letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--n-400)' }}>
                3D Room View
              </div>
              <div style={{ height: 200, pointerEvents: 'none' }}>
                <Viewer3D compact={true} />
              </div>
            </div>
          </div>

          {/* Specification table */}
          {/* ... full spec rows as defined in GEMINI.md Section 5 ExportScreen */}

          {/* Furniture list table */}
          {/* ... items table */}

          {/* AI-generated scope (shown after Generate is clicked) */}
          {scopeText && <ScopeTextBlock text={scopeText} />}

          {/* Cost breakdown */}
          {/* ... cost rows as defined in GEMINI.md */}

        </div>
      </div>

      {/* CTAs — outside the brief card so they don't appear in PDF */}
      <div style={{ maxWidth: 880, margin: '24px auto 0', display: 'flex',
        flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <button
          onClick={ready ? handleDownload : handleGenerate}
          disabled={generating}
          style={{
            padding: '14px 40px', borderRadius: 9999, border: 'none',
            fontFamily: 'var(--f-body)', fontSize: 15, fontWeight: 500,
            background: ready ? '#15803D' : 'var(--brand)',
            color: 'var(--n-50)', cursor: generating ? 'not-allowed' : 'pointer',
            opacity: generating ? 0.7 : 1,
            transition: 'all 300ms cubic-bezier(0.16,1,0.3,1)',
            display: 'flex', alignItems: 'center', gap: 10,
          }}
        >
          {generating
            ? <><Spinner /> Preparing your document…</>
            : ready
              ? '↓ Download The Brief'
              : 'Generate The Brief →'}
        </button>
        <button onClick={onStartOver} style={{ background: 'none', border: 'none',
          fontSize: 13, color: 'var(--n-400)', cursor: 'pointer', textDecoration: 'underline' }}>
          Start a new room
        </button>
      </div>
    </div>
  );
}
```

---

## 7. AppShell — Nirmit Wordmark + Canvas Screen Handling

```tsx
// AppShell.tsx — wordmark section
<div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
  <div style={{ fontFamily: 'var(--f-display)', fontSize: '1.375rem', fontWeight: 600,
    letterSpacing: '0.08em', color: 'var(--brand)', lineHeight: 1 }}>
    Nirmit
  </div>
  <div style={{ fontFamily: 'var(--f-body)', fontSize: '0.625rem', fontWeight: 500,
    letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--n-400)' }}>
    Interior Planning
  </div>
</div>

// Main content wrapper — distinguish canvas from editorial screens
const isCanvasScreen = screen === 'plan' || screen === 'style';

<main style={{
  padding: isCanvasScreen ? 0 : '48px 60px',
  maxWidth: isCanvasScreen ? 'none' : 1240,
  margin: isCanvasScreen ? 0 : '0 auto',
  height: isCanvasScreen ? 'calc(100vh - 56px)' : 'auto',
  overflow: isCanvasScreen ? 'hidden' : 'visible',
}}>
  {children}
</main>
```

ProgressTrail — remove amber, use brand:

```tsx
// Active dot: background white, border 2px solid var(--brand), color var(--brand)
// Done dot: background var(--brand), color var(--n-50), shows '✓'
// Connector done: background var(--brand)
// REMOVE: any class containing 'amber', 'pulse', 'ring-amber'
```

---

## 8. index.css — Add Missing Tokens

Add to the `:root` block:

```css
/* Motion easing */
--ease-snap:   cubic-bezier(0.08, 0.9, 0.3, 1);
--ease-out:    cubic-bezier(0.16, 1, 0.3, 1);
--ease-in-out: cubic-bezier(0.45, 0, 0.55, 1);
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);

/* Duration */
--dur-instant: 80ms;
--dur-fast:    150ms;
--dur-base:    240ms;
--dur-slow:    400ms;
--dur-dramatic: 600ms;
--dur-act:     800ms;
```

Add keyframes:

```css
@keyframes slideIn {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}

@keyframes slideDown {
  from { opacity: 0; transform: translateX(-50%) translateY(-8px); }
  to   { opacity: 1; transform: translateX(-50%) translateY(0); }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}
```

Remove all compatibility aliases at the bottom (`--bg-app`, `--accent-warm`, `--border-warm`, etc.).
Replace any usage of these aliases in JSX/TSX with the canonical `var(--n-*)` equivalents.

---

## 9. Build Order

Do these in sequence. Each must be visually complete and not-broken before moving on.

```
Step 1 — index.css
  Add motion tokens, duration tokens, keyframes
  Remove all compatibility aliases
  Verify Cormorant + DM Sans font imports work

Step 2 — AppShell
  Nirmit wordmark
  ProgressTrail with brand tokens (no amber)
  Canvas vs editorial main padding distinction

Step 3 — Planner2D visual
  FurnitureSVGIcon component
  Category colors getCategoryBg / getCategoryBorder
  Room canvas with dot grid and door arc SVG
  Dimension labels

Step 4 — PlannerScreen layout
  Three-column flex layout (sidebar + canvas + advisory)
  Left sidebar: furniture catalog as click-to-place buttons
  Right sidebar: cost + advisory toasts with correct semantic colors
  Mode toggle pill

Step 5 — 2D → 3D Transition
  handleGoTo3D transition phases in PlannerScreen
  Canvas wrapper responding to transitionPhase
  Viewer3D buildPhase prop
  Assembled overlay badge with auto-dismiss

Step 6 — Viewer3D geometry
  FallbackFurniture category-specific meshes
  Improved lighting (warm ambient + directional + fill)
  Camera at room.width * 0.8, not hardcoded

Step 7 — StyleScreen
  Real Anthropic API call for freeform AI input
  4 AI action buttons with local logic
  Wall swatch live update to Viewer3D
  Material section with brand labels

Step 8 — ExportScreen
  Actual Planner2D compact embedded
  Actual Viewer3D compact embedded
  Specification table from live store state
  AI contractor scope generation
  "Generate The Brief →" → AI call → "↓ Download The Brief" flow
  html2canvas + jsPDF download working

Step 9 — Polish pass
  Act-to-act page transitions (screen-exit / screen-enter)
  CostChip redesign (bottom-right, Cormorant range number)
  Verify full journey: Landing → Vibe → Context → Plan → Style → Export → PDF
```

---

## 10. Success Criteria for Presentation

The POC is presentation-ready when:

1. Full journey completes without console errors Landing → Export → PDF downloads
2. 2D canvas shows furniture as labeled colored shapes (beds have headboards, wardrobes have door lines)
3. Clicking "3D" triggers the staggered room assembly animation — floor, walls, furniture building in
4. AI input in StyleScreen calls the real Anthropic API and mutates the 3D room in real time
5. "Generate The Brief →" calls Claude, shows generated scope paragraph, then enables PDF download
6. Export screen shows actual Planner2D and Viewer3D (not empty divs)
7. All text uses Cormorant Garamond for headings, DM Sans for everything else
8. No amber on CTAs — all primary buttons are #1C1917
9. Advisories appear in right sidebar — Vastu in amber, spatial in red, clearance in green
10. The PDF contains the floor plan, 3D view thumbnail, specification table, AI scope, and cost breakdown

---

## 11. What NOT to Do

1. Do not rewrite `useStore.ts`, `costing.ts`, or `types/journey.ts`
2. Do not add a router library — the `screen` state approach in `App.tsx` is correct
3. Do not attempt to load GLTF files — `FallbackFurniture` is the sole 3D renderer
4. Do not stream the Anthropic API response — single complete response, then update
5. Do not add `outline: none` on `:focus` without `:not(:focus-visible)` qualifier
6. Do not hardcode INR amounts — always use `formatINR()` from `lib/costing.ts`
7. Do not put Cormorant on buttons or DM Sans on screen headings
8. Do not block the user with Vastu — "Keep here" suppresses, never prevents

---

*End of NIRMIT-FINAL-BUILD.md*
