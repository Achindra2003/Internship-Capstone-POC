# GEMINI-POC-FIX.md — Nirmit POC: Fix What's Actually Broken

> **Read this before touching anything.**
> The agent has already done structural work. This file is NOT a rewrite instruction.
> It is a surgical fix list for the 5 specific things that are broken or unusable.
> Fix them in order. Do not refactor anything else.

---

## The 5 Problems to Fix

1. **Product name "Nirmit" is not applied to the UI** — it still says generic things or nothing
2. **Planner2D is squished and furniture drag has no satisfying feedback** — vastu/space triggers exist in state but the toast UI is invisible/broken
3. **2D → 3D feels like nothing happens** — the transition is a screen but the 3D scene is a grey void
4. **The Handoff / Export screen is weak** — content is placeholder, doesn't feel like a real document
5. **Everything is squished** — padding collapsed, layout cramped, nothing has room to breathe

Fix these 5. Do not touch vibe selection, context questions, or landing unless a specific line below says to.

---

## Fix 1 — Apply "Nirmit" everywhere it's missing

**Places that need the name:**

`AppShell.tsx` header left section:
```tsx
// Replace whatever wordmark is there with:
<div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
  <div style={{
    fontFamily: 'var(--f-display)',
    fontSize: '1.375rem',
    fontWeight: 600,
    letterSpacing: '0.08em',
    color: 'var(--brand)',
    lineHeight: 1
  }}>
    Nirmit
  </div>
  <div style={{
    fontFamily: 'var(--f-body)',
    fontSize: '0.625rem',
    fontWeight: 500,
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
    color: 'var(--n-400)'
  }}>
    Interior Planning
  </div>
</div>
```

`LandingScreen.tsx` — the eyebrow line should say:
```
"Nirmit — For the Indian Homeowner"
```

`ExportScreen.tsx` — the document header should say:
```
"Nirmit · Room Brief"
```
as a small label above the main heading.

`<title>` in `index.html`:
```html
<title>Nirmit — Interior Planning</title>
```

---

## Fix 2 — PlannerScreen: Layout, Canvas, Drag Feel, and Advisory Toasts

### 2a. Fix the squished layout

The PlannerScreen root layout must be:
```tsx
// PlannerScreen.tsx root return:
<div style={{
  display: 'flex',
  height: '100vh',
  overflow: 'hidden',
  background: 'var(--n-50)'
}}>
  {/* LEFT SIDEBAR — furniture tools, 280px fixed */}
  <aside style={{
    width: 280,
    flexShrink: 0,
    height: '100%',
    overflowY: 'auto',
    borderRight: '1px solid var(--n-200)',
    background: 'white',
    display: 'flex',
    flexDirection: 'column',
    gap: 0
  }}>
    {/* contents below */}
  </aside>

  {/* CENTER — canvas, takes all remaining space */}
  <main style={{
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    position: 'relative'
  }}>
    {/* Room config bar at top */}
    <div style={{
      padding: '12px 20px',
      borderBottom: '1px solid var(--n-200)',
      background: 'white',
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      flexShrink: 0
    }}>
      {/* room shape + dimensions */}
    </div>

    {/* Canvas fills remaining height */}
    <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
      <Planner2D />
    </div>

    {/* Bottom bar: mode toggle + confirm */}
    <div style={{
      padding: '12px 20px',
      borderTop: '1px solid var(--n-200)',
      background: 'white',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexShrink: 0
    }}>
      <ModeToggle />
      <button
        className="btn-primary"
        onClick={onContinue}
        disabled={items.length === 0}
      >
        Confirm Layout →
      </button>
    </div>
  </main>

  {/* RIGHT SIDEBAR — advisories + cost, 300px fixed */}
  {/* Only shown when items.length > 0 or there are advisories */}
  <aside style={{
    width: 300,
    flexShrink: 0,
    height: '100%',
    overflowY: 'auto',
    borderLeft: '1px solid var(--n-200)',
    background: 'white',
    display: 'flex',
    flexDirection: 'column'
  }}>
    {/* cost + advisories — contents below */}
  </aside>
</div>
```

### 2b. Left sidebar contents (furniture catalog)

```tsx
// Sidebar header
<div style={{ padding: '20px 20px 12px', borderBottom: '1px solid var(--n-200)', flexShrink: 0 }}>
  <p style={{ fontFamily: 'var(--f-display)', fontSize: '1.25rem', fontWeight: 400, color: 'var(--brand)', marginBottom: 4 }}>
    Add Furniture
  </p>
  <p style={{ fontSize: '0.75rem', color: 'var(--n-500)' }}>
    Click to place in room
  </p>
</div>

// Furniture items (scrollable below header)
<div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6, overflowY: 'auto', flex: 1 }}>
  {CATALOG.map(item => (
    <button
      key={item.code}
      onClick={() => addItem({ ...item, id: '', x: room.width/2, y: room.length/2, rotation: 0 })}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 12px',
        border: '1px solid var(--n-200)',
        borderRadius: 10,
        background: 'white',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'all 150ms',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'var(--n-400)';
        e.currentTarget.style.boxShadow = 'var(--sh-sm)';
        e.currentTarget.style.transform = 'translateX(2px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'var(--n-200)';
        e.currentTarget.style.boxShadow = 'none';
        e.currentTarget.style.transform = 'translateX(0)';
      }}
    >
      {/* Color indicator for the furniture category */}
      <div style={{
        width: 36,
        height: 36,
        borderRadius: 8,
        background: getCategoryColor(item.category),  // see below
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 16
      }}>
        {getCategoryEmoji(item.category)}  {/* only emoji, not furniture name */}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--brand)', marginBottom: 2 }}>
          {item.name}
        </div>
        <div style={{ fontSize: 11, color: 'var(--n-500)' }}>
          {item.width}m × {item.length}m · ₹{(item.price/1000).toFixed(0)}K
        </div>
      </div>
    </button>
  ))}
</div>

// Category colors:
function getCategoryColor(cat: string): string {
  const map: Record<string, string> = {
    bed: '#F0E8D8',
    storage: '#E8E4DC',
    table: '#EDEAE4',
    seating: '#F5F0E8',
    accent: '#F8F5F0',
  };
  return map[cat] ?? '#F4F3EE';
}
function getCategoryEmoji(cat: string): string {
  const map: Record<string, string> = {
    bed: '🛏', storage: '🗄', table: '🪴', seating: '🪑', accent: '🏮'
  };
  return map[cat] ?? '▦';
}
```

### 2c. Planner2D canvas — furniture visual

Replace the current furniture rendering with this. **Keep all drag logic.** Only change the visual output of each furniture rectangle:

```tsx
// Each furniture item rendered as a positioned div:
{items.map((item) => {
  const fp = getFootprint(item.width, item.length, item.rotation);
  const widthPx = fp.width * scale;
  const lengthPx = fp.length * scale;
  const isActive = item.id === activeItemId;
  const isDragging = dragState?.id === item.id;

  // Color by category
  const bgColors: Record<string, string> = {
    bed: '#C4A882',
    storage: '#8B7355',
    table: '#A89070',
    seating: '#B8976A',
  };
  const catKey = Object.keys(bgColors).find(k => item.code.includes(k)) ?? 'table';
  const bg = bgColors[catKey];

  return (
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
        background: bg,
        border: isActive
          ? '2px solid var(--brand)'
          : '1.5px solid ' + bg + 'cc',
        borderRadius: 4,
        cursor: isDragging ? 'grabbing' : 'grab',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        boxShadow: isActive
          ? '0 0 0 3px rgba(28,25,23,0.15), var(--sh-md)'
          : isDragging
            ? 'var(--sh-lg)'
            : 'var(--sh-xs)',
        transition: isDragging
          ? 'none'
          : 'box-shadow 150ms, border-color 150ms',
        zIndex: isActive ? 10 : 1,
        // Scale up slightly when dragging
        scale: isDragging ? '1.04' : '1',
      }}
    >
      <span style={{
        fontSize: Math.max(9, Math.min(11, widthPx / 8)),
        fontWeight: 500,
        color: 'rgba(255,255,255,0.95)',
        fontFamily: 'var(--f-body)',
        lineHeight: 1.2,
        textAlign: 'center',
        padding: '0 4px',
        pointerEvents: 'none',
        overflow: 'hidden',
        maxWidth: '100%',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
      }}>
        {item.name}
      </span>
      {widthPx > 60 && lengthPx > 40 && (
        <span style={{
          fontSize: 9,
          color: 'rgba(255,255,255,0.6)',
          fontFamily: 'var(--f-body)',
          pointerEvents: 'none',
        }}>
          {item.width}×{item.length}m
        </span>
      )}
    </div>
  );
})}
```

### 2d. Advisory toasts — make them actually visible

The problem: advisories exist in Zustand state but the toast UI in the right sidebar is too small and plain to notice. Fix it:

**Right sidebar — advisory section:**

```tsx
// Right sidebar: Advisories + cost
<div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

  {/* Cost at top */}
  <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--n-200)' }}>
    <div style={{ fontSize: '0.625rem', fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--n-400)', marginBottom: 4 }}>
      Running Estimate
    </div>
    <div style={{ fontFamily: 'var(--f-display)', fontSize: '1.5rem', fontWeight: 400, color: 'var(--brand)', lineHeight: 1 }}>
      ₹{formatINR(costSummary.totalLow)} – ₹{formatINR(costSummary.totalHigh)}
    </div>
    <div style={{ fontSize: 11, color: 'var(--n-500)', marginTop: 4 }}>
      {items.length} items · {costSummary.city} rates
    </div>
    {/* Confidence bar */}
    <div style={{ height: 3, background: 'var(--n-100)', borderRadius: 2, marginTop: 8 }}>
      <div style={{
        height: '100%',
        width: Math.min(20 + items.length * 8, 85) + '%',
        background: 'var(--brand)',
        borderRadius: 2,
        transition: 'width 400ms cubic-bezier(0.16,1,0.3,1)'
      }} />
    </div>
  </div>

  {/* Selected item controls */}
  {activeItem && (
    <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--n-200)', background: 'var(--n-50)' }}>
      <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--n-400)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
        Selected
      </div>
      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--brand)', marginBottom: 8 }}>
        {activeItem.name}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => rotateItem(activeItem.id)}
          style={{
            flex: 1, padding: '6px 8px', borderRadius: 9999,
            border: '1px solid var(--n-300)', background: 'white',
            fontSize: 12, color: 'var(--brand)', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4
          }}
        >
          ↻ Rotate
        </button>
        <button
          onClick={() => { removeItem(activeItem.id); setActiveItem(null); }}
          style={{
            flex: 1, padding: '6px 8px', borderRadius: 9999,
            border: '1px solid var(--clash-border)', background: 'var(--clash-bg)',
            fontSize: 12, color: 'var(--clash-label)', cursor: 'pointer',
          }}
        >
          Remove
        </button>
      </div>
    </div>
  )}

  {/* Advisories — the important part */}
  <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
    {advisories.spatial.length === 0 && advisories.vastu.length === 0 && items.length > 0 && (
      <div style={{
        padding: '12px 14px',
        background: 'var(--ok-bg)',
        border: '1px solid var(--ok-border)',
        borderRadius: 12,
        fontSize: 12,
        color: 'var(--ok-text)',
        lineHeight: 1.5,
        display: 'flex',
        gap: 8
      }}>
        <span>✓</span>
        <span>All clear — layout and Vastu checks passed.</span>
      </div>
    )}

    {advisories.spatial.map((msg, i) => (
      <div key={i} style={{
        padding: '14px',
        background: 'var(--clash-bg)',
        border: '1px solid var(--clash-border)',
        borderRadius: 12,
        animation: 'slideIn 300ms cubic-bezier(0.16,1,0.3,1)',
      }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
          <span style={{ fontSize: 13, color: 'var(--clash-label)', flexShrink: 0 }}>⊘</span>
          <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--clash-text)', lineHeight: 1.4 }}>
            Space constraint
          </span>
        </div>
        <p style={{ fontSize: 11, color: 'var(--clash-text)', opacity: 0.85, lineHeight: 1.55, margin: 0 }}>
          {msg}
        </p>
      </div>
    ))}

    {advisories.vastu.filter(msg => !suppressedVastu.has(msg)).map((msg, i) => (
      <div key={i} style={{
        padding: '14px',
        background: 'var(--vastu-bg)',
        border: '1px solid var(--vastu-border)',
        borderRadius: 12,
        animation: 'slideIn 300ms cubic-bezier(0.16,1,0.3,1)',
      }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
          <span style={{ fontSize: 13, color: 'var(--vastu-label)', flexShrink: 0 }}>◐</span>
          <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--vastu-text)', lineHeight: 1.4 }}>
            Vastu advisory
          </span>
        </div>
        <p style={{ fontSize: 11, color: 'var(--vastu-text)', opacity: 0.85, lineHeight: 1.55, marginBottom: 10 }}>
          {msg}
        </p>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            style={{
              fontSize: 11, fontWeight: 500, padding: '4px 10px',
              borderRadius: 9999, border: '1px solid var(--vastu-border)',
              background: 'transparent', color: 'var(--vastu-label)', cursor: 'pointer'
            }}
          >
            Move it
          </button>
          <button
            onClick={() => setSuppressedVastu(prev => new Set([...prev, msg]))}
            style={{
              fontSize: 11, fontWeight: 500, padding: '4px 10px',
              borderRadius: 9999, border: '1px solid var(--vastu-border)',
              background: 'transparent', color: 'var(--vastu-label)', cursor: 'pointer'
            }}
          >
            Keep here
          </button>
        </div>
      </div>
    ))}
  </div>
</div>
```

**Add local state for suppressed vastu:**
```tsx
const [suppressedVastu, setSuppressedVastu] = useState<Set<string>>(new Set());
```

**Add the slideIn keyframe to index.css:**
```css
@keyframes slideIn {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}
```

---

## Fix 3 — 2D → 3D: Make the Viewer3D actually show a room

The TransitionScreen is fine as a bridge. The issue is that when 3D loads, the user sees a grey box in a grey void. Fix the Viewer3D scene so it looks like a room.

**Viewer3D.tsx — full scene replacement:**

```tsx
export default function Viewer3D({ compact = false }: Viewer3DProps) {
  const room = useStore(s => s.room);
  const items = useStore(s => s.items);
  const materials = useStore(s => s.materials);
  const activeItemId = useStore(s => s.activeItemId);

  const CEILING_H = 2.8;
  const wallColor = materials.wallColor || '#F0E8D8';
  const flrColor = floorColor(materials.flooring);

  return (
    <Canvas
      shadows
      camera={{ position: [room.width * 0.9, room.width * 0.7, room.length * 0.9], fov: 38 }}
      style={{ background: '#F4F3EE' }}
    >
      {/* Sky color — warm off-white, not grey */}
      <color attach="background" args={['#F4F3EE']} />

      {/* Lighting */}
      <ambientLight intensity={0.7} color="#FFF8F0" />
      <directionalLight
        position={[room.width, CEILING_H + 3, room.length * 0.6]}
        intensity={1.4}
        color="#FFF5E8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={50}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
      />
      {/* Fill light from window side */}
      <pointLight position={[0, CEILING_H * 0.8, 0]} intensity={0.4} color="#F0F8FF" />

      {/* FLOOR */}
      <mesh receiveShadow position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[room.width, room.length]} />
        <meshStandardMaterial color={flrColor} roughness={0.75} metalness={0.02} />
      </mesh>

      {/* BACK WALL */}
      <mesh receiveShadow position={[0, CEILING_H / 2, -room.length / 2]}>
        <boxGeometry args={[room.width + 0.1, CEILING_H, 0.08]} />
        <meshStandardMaterial color={wallColor} roughness={0.92} />
      </mesh>

      {/* LEFT WALL */}
      <mesh receiveShadow position={[-room.width / 2, CEILING_H / 2, 0]}>
        <boxGeometry args={[0.08, CEILING_H, room.length + 0.1]} />
        <meshStandardMaterial color={wallColor} roughness={0.92} />
      </mesh>

      {/* RIGHT WALL — slightly lighter for depth */}
      <mesh receiveShadow position={[room.width / 2, CEILING_H / 2, 0]}>
        <boxGeometry args={[0.08, CEILING_H, room.length + 0.1]} />
        <meshStandardMaterial color={lightenHex(wallColor, 15)} roughness={0.92} />
      </mesh>

      {/* SKIRTING BOARDS — thin strip at floor level */}
      <mesh position={[0, 0.06, -room.length / 2 + 0.04]}>
        <boxGeometry args={[room.width, 0.12, 0.02]} />
        <meshStandardMaterial color={lightenHex(wallColor, -20)} roughness={0.9} />
      </mesh>
      <mesh position={[-room.width / 2 + 0.04, 0.06, 0]}>
        <boxGeometry args={[0.02, 0.12, room.length]} />
        <meshStandardMaterial color={lightenHex(wallColor, -20)} roughness={0.9} />
      </mesh>

      {/* FURNITURE */}
      {items.map(item => (
        <RoomFurniture
          key={item.id}
          item={item}
          roomWidth={room.width}
          roomLength={room.length}
          active={item.id === activeItemId}
        />
      ))}

      {/* Contact shadow for grounding */}
      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={0.35}
        scale={Math.max(room.width, room.length) * 2}
        blur={2.5}
        far={4}
        color="#2C1810"
      />

      <OrbitControls
        target={[0, CEILING_H * 0.3, 0]}
        minPolarAngle={Math.PI / 8}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={compact ? 8 : 5}
        maxDistance={compact ? 14 : 22}
        enablePan={false}
        dampingFactor={0.08}
        enableDamping
      />

      {!compact && <Environment preset="apartment" />}
    </Canvas>
  );
}

// Furniture renderer — proper category shapes
function RoomFurniture({ item, roomWidth, roomLength, active }: {
  item: Item, roomWidth: number, roomLength: number, active: boolean
}) {
  const x = item.x - roomWidth / 2;
  const z = item.y - roomLength / 2;
  const rotY = (item.rotation * Math.PI) / 180;
  const emissive = active ? '#1a1208' : '#000000';
  const emissiveIntensity = active ? 0.25 : 0;
  const color = item.color;

  if (item.code.includes('bed')) {
    return (
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* Mattress platform */}
        <mesh castShadow receiveShadow position={[0, 0.2, 0]}>
          <boxGeometry args={[item.width, 0.28, item.length]} />
          <meshStandardMaterial color={color} roughness={0.8} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        {/* Headboard */}
        <mesh castShadow position={[0, 0.52, -item.length / 2 + 0.06]}>
          <boxGeometry args={[item.width, 0.65, 0.1]} />
          <meshStandardMaterial color={lightenHex(color, -25)} roughness={0.7} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        {/* Pillow */}
        <mesh castShadow position={[0, 0.37, -item.length / 2 + 0.28]}>
          <boxGeometry args={[item.width * 0.7, 0.07, 0.4]} />
          <meshStandardMaterial color="#F8F5F0" roughness={0.95} />
        </mesh>
      </group>
    );
  }

  if (item.code.includes('wardrobe')) {
    return (
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* Main body */}
        <mesh castShadow receiveShadow position={[0, item.height / 2, 0]}>
          <boxGeometry args={[item.width, item.height, item.length]} />
          <meshStandardMaterial color={color} roughness={0.65} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        {/* Door divider lines */}
        {[-item.width/3, 0, item.width/3].map((dx, i) => (
          <mesh key={i} position={[dx, item.height / 2, item.length / 2]}>
            <boxGeometry args={[0.012, item.height * 0.85, 0.012]} />
            <meshStandardMaterial color={lightenHex(color, -30)} roughness={0.5} />
          </mesh>
        ))}
        {/* Handles */}
        {[-item.width/3 + 0.12, 0.12, item.width/3 + 0.12].map((dx, i) => (
          <mesh key={i} position={[dx, item.height * 0.5, item.length / 2 + 0.02]}>
            <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
            <meshStandardMaterial color="#C8B090" metalness={0.6} roughness={0.3} />
          </mesh>
        ))}
      </group>
    );
  }

  if (item.code.includes('desk') || item.code.includes('table') || item.code.includes('tv')) {
    return (
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* Tabletop */}
        <mesh castShadow receiveShadow position={[0, 0.73, 0]}>
          <boxGeometry args={[item.width, 0.04, item.length]} />
          <meshStandardMaterial color={color} roughness={0.6} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        {/* Legs */}
        {[
          [-item.width/2 + 0.05, -item.length/2 + 0.05],
          [item.width/2 - 0.05, -item.length/2 + 0.05],
          [-item.width/2 + 0.05, item.length/2 - 0.05],
          [item.width/2 - 0.05, item.length/2 - 0.05],
        ].map(([lx, lz], i) => (
          <mesh key={i} castShadow position={[lx, 0.36, lz]}>
            <boxGeometry args={[0.04, 0.73, 0.04]} />
            <meshStandardMaterial color={lightenHex(color, -15)} roughness={0.7} />
          </mesh>
        ))}
      </group>
    );
  }

  // Default: clean box
  return (
    <mesh
      castShadow
      receiveShadow
      position={[x, item.height / 2, z]}
      rotation={[0, rotY, 0]}
    >
      <boxGeometry args={[item.width, item.height, item.length]} />
      <meshStandardMaterial
        color={color}
        roughness={0.7}
        metalness={0.05}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

// Helper
function lightenHex(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

function floorColor(flooring: string): string {
  if (flooring === 'wood-laminate') return '#C4A882';
  if (flooring === 'marble') return '#E8E5DF';
  return '#D6D0C8'; // vitrified tiles
}
```

**StyleScreen 2D/3D toggle:**

The StyleScreen should show the Viewer3D as the primary content, with a compact mode selector at the top to switch between Corner View, Front View, and Top View. Pass a `cameraPreset` prop to Viewer3D that changes the initial camera position:

```tsx
const CAMERA_PRESETS = {
  corner: (w: number, l: number) => [w * 0.9, w * 0.7, l * 0.9] as [number, number, number],
  front:  (w: number, l: number) => [0, w * 0.4, l * 1.4] as [number, number, number],
  top:    (w: number, l: number) => [0, w * 1.8, 0.1] as [number, number, number],
};
```

---

## Fix 4 — ExportScreen: A Real Handoff Document

The current ExportScreen has empty div placeholders. Replace with actual content.

**Layout:**
```
Full width, single column, max-width 880px, centered, padding 60px 40px.
Background: white with a subtle border at top (4px solid var(--brand))
```

**Structure:**

```tsx
export default function ExportScreen({ selectedVibe, city, summary, onBack, onStartOver }) {
  const room = useStore(s => s.room);
  const materials = useStore(s => s.materials);
  const items = useStore(s => s.items);
  const [generating, setGenerating] = useState(false);
  const [ready, setReady] = useState(false);

  const handleGenerate = () => {
    setGenerating(true);
    setTimeout(() => { setGenerating(false); setReady(true); }, 2000);
  };

  const totalItems = items.length;
  const totalFurnitureCost = items.reduce((sum, item) => sum + (item.price || 0), 0);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--n-50)', padding: '40px 20px' }}>
      <div style={{
        maxWidth: 900,
        margin: '0 auto',
        background: 'white',
        borderRadius: 24,
        boxShadow: 'var(--sh-lg)',
        overflow: 'hidden',
      }}>

        {/* Document header bar */}
        <div style={{
          background: 'var(--brand)',
          padding: '24px 40px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
        }}>
          <div>
            <div style={{ fontSize: '0.625rem', fontWeight: 500, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'rgba(250,250,248,0.5)', marginBottom: 8 }}>
              Nirmit · Room Brief
            </div>
            <div style={{ fontFamily: 'var(--f-display)', fontSize: '1.875rem', fontWeight: 300, color: 'var(--n-50)', lineHeight: 1.1 }}>
              {selectedVibe?.name ?? 'Your Room'} — {city ?? 'India'}
            </div>
            <div style={{ fontSize: 12, color: 'rgba(250,250,248,0.5)', marginTop: 6 }}>
              Generated {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.625rem', fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(250,250,248,0.45)', marginBottom: 4 }}>
              Total Estimate
            </div>
            <div style={{ fontFamily: 'var(--f-display)', fontSize: '1.5rem', fontWeight: 300, color: 'var(--n-50)' }}>
              ₹{formatINR(summary.totalLow)} – ₹{formatINR(summary.totalHigh)}
            </div>
          </div>
        </div>

        {/* Content area */}
        <div style={{ padding: '32px 40px', display: 'flex', flexDirection: 'column', gap: 32 }}>

          {/* Previews */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={{ border: '1px solid var(--n-200)', borderRadius: 16, overflow: 'hidden' }}>
              <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--n-200)', background: 'var(--n-50)' }}>
                <span style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--n-400)' }}>2D Floor Plan</span>
              </div>
              <div style={{ padding: 12 }}>
                <Planner2D compact={true} />
              </div>
            </div>
            <div style={{ border: '1px solid var(--n-200)', borderRadius: 16, overflow: 'hidden' }}>
              <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--n-200)', background: 'var(--n-50)' }}>
                <span style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--n-400)' }}>3D Room View</span>
              </div>
              <div style={{ height: 220 }}>
                <Viewer3D compact={true} />
              </div>
            </div>
          </div>

          {/* Room spec */}
          <div>
            <div style={{ fontFamily: 'var(--f-display)', fontSize: '1.25rem', fontWeight: 400, color: 'var(--brand)', marginBottom: 16 }}>
              Room Specification
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <tbody>
                {[
                  ['Room type', room.type.replace('-', ' ')],
                  ['Dimensions', `${room.width} ft × ${room.length} ft`],
                  ['Layout', room.shape === 'l-shape' ? 'L-shaped' : 'Rectangle'],
                  ['City', city ?? '—'],
                  ['Style', selectedVibe?.name ?? '—'],
                  ['Wall paint', `${selectedVibe?.materialPreset?.wallPaintName ?? '—'} (${selectedVibe?.materialPreset?.wallPaintCode ?? '—'})`],
                  ['Flooring', materials.flooring.replace('-', ' ')],
                  ['Wood finish', materials.woodFinish],
                  ['Hardware', selectedVibe?.materialPreset?.hardware ?? '—'],
                ].map(([label, value]) => (
                  <tr key={label} style={{ borderBottom: '1px solid var(--n-100)' }}>
                    <td style={{ padding: '9px 0', color: 'var(--n-500)', width: '40%' }}>{label}</td>
                    <td style={{ padding: '9px 0', color: 'var(--brand)', fontWeight: 500, textTransform: 'capitalize' }}>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Furniture list */}
          {items.length > 0 && (
            <div>
              <div style={{ fontFamily: 'var(--f-display)', fontSize: '1.25rem', fontWeight: 400, color: 'var(--brand)', marginBottom: 16 }}>
                Furniture ({totalItems} items)
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--n-200)' }}>
                    <th style={{ padding: '6px 0', textAlign: 'left', fontWeight: 500, color: 'var(--n-400)', fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Item</th>
                    <th style={{ padding: '6px 0', textAlign: 'left', fontWeight: 500, color: 'var(--n-400)', fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Brand</th>
                    <th style={{ padding: '6px 0', textAlign: 'left', fontWeight: 500, color: 'var(--n-400)', fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Size</th>
                    <th style={{ padding: '6px 0', textAlign: 'right', fontWeight: 500, color: 'var(--n-400)', fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--n-100)' }}>
                      <td style={{ padding: '8px 0', color: 'var(--brand)', fontWeight: 500 }}>{item.name}</td>
                      <td style={{ padding: '8px 0', color: 'var(--n-500)' }}>{item.brand}</td>
                      <td style={{ padding: '8px 0', color: 'var(--n-500)' }}>{item.width}m × {item.length}m</td>
                      <td style={{ padding: '8px 0', color: 'var(--brand)', fontWeight: 500, textAlign: 'right' }}>₹{item.price.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Cost breakdown */}
          <div style={{ background: 'var(--n-50)', borderRadius: 16, padding: '20px 24px' }}>
            <div style={{ fontFamily: 'var(--f-display)', fontSize: '1.25rem', fontWeight: 400, color: 'var(--brand)', marginBottom: 16 }}>
              Cost Breakdown
            </div>
            {[
              ['Furniture', `₹${formatINR(summary.furnitureLow)} – ₹${formatINR(summary.furnitureHigh)}`],
              ['Materials', `₹${formatINR(summary.materialCost)}`],
              [`Labour (${city ?? 'city'} rate)`, `₹${formatINR(summary.laborCost)}`],
            ].map(([label, val]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--n-200)', fontSize: 13 }}>
                <span style={{ color: 'var(--n-600)' }}>{label}</span>
                <span style={{ color: 'var(--brand)', fontWeight: 500 }}>{val}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 0', fontSize: 18 }}>
              <span style={{ fontFamily: 'var(--f-display)', fontWeight: 400, color: 'var(--brand)' }}>Total</span>
              <span style={{ fontFamily: 'var(--f-display)', fontWeight: 400, color: 'var(--brand)' }}>
                ₹{formatINR(summary.totalLow)} – ₹{formatINR(summary.totalHigh)}
              </span>
            </div>
            <p style={{ fontSize: 11, color: 'var(--n-400)', marginTop: 8 }}>
              Estimate based on {city ?? 'local'} contractor rates. Actual costs may vary ±15%.
            </p>
          </div>

          {/* Contractor scope note */}
          <div style={{ border: '1px solid var(--n-200)', borderRadius: 12, padding: '16px 20px' }}>
            <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--n-400)', marginBottom: 8 }}>
              Contractor Scope — What is included
            </div>
            <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {[
                `Supply and placement of ${totalItems} furniture items as per floor plan`,
                `${materials.flooring.replace('-', ' ')} flooring installation`,
                `Wall painting — ${selectedVibe?.materialPreset?.wallPaintName ?? 'as specified'}`,
                `Hardware fittings — ${selectedVibe?.materialPreset?.hardware ?? 'standard grade'}`,
                'Cleanup post-installation',
              ].map(line => (
                <li key={line} style={{ fontSize: 12, color: 'var(--n-600)', lineHeight: 1.5 }}>{line}</li>
              ))}
            </ul>
          </div>

          {/* CTA */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, paddingTop: 8 }}>
            <button
              onClick={ready ? undefined : handleGenerate}
              disabled={generating}
              style={{
                fontFamily: 'var(--f-body)',
                fontSize: 15,
                fontWeight: 500,
                padding: '14px 40px',
                borderRadius: 9999,
                border: 'none',
                background: ready ? '#16A34A' : 'var(--brand)',
                color: 'var(--n-50)',
                cursor: generating ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                opacity: generating ? 0.7 : 1,
                transition: 'all 300ms cubic-bezier(0.16,1,0.3,1)',
                transform: generating ? 'none' : undefined,
              }}
            >
              {generating && <span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />}
              {generating ? 'Preparing document…' : ready ? '✓ Download The Brief →' : 'Generate The Brief →'}
            </button>
            <button
              onClick={onStartOver}
              style={{ background: 'none', border: 'none', fontSize: 13, color: 'var(--n-400)', cursor: 'pointer', textDecoration: 'underline' }}
            >
              Start a new room
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
```

**Add spin keyframe to index.css if not already there:**
```css
@keyframes spin {
  to { transform: rotate(360deg); }
}
```

---

## Fix 5 — Global Spacing and Breathing Room

Add these to `index.css`. They fix the squished appearance globally:

```css
/* Ensure the AppShell header doesn't compress */
header {
  padding: 0 40px;
}

/* All screens wrapped by AppShell — give them proper padding */
main.nirmit-main {
  padding: 0; /* canvas screens manage their own layout */
}

/* For non-canvas screens (vibe, context, export) */
.screen-padded {
  padding: 48px 60px;
  max-width: 1240px;
  margin: 0 auto;
}
```

In `AppShell.tsx`, change the `<main>` element:
```tsx
// For canvas screens (plan, style): no padding, full height
// For editorial screens (vibe, context, export): use .screen-padded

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

---

## Summary — What the Agent Builds in This Pass

| # | What | Where |
|---|---|---|
| 1 | "Nirmit" wordmark and name everywhere | AppShell, Landing, Export, index.html |
| 2 | Three-column planner layout (sidebar + canvas + advisory) | PlannerScreen.tsx |
| 3 | Furniture as labeled colored rectangles (not emoji on grey) | Planner2D.tsx |
| 4 | Advisory toasts visible in right sidebar with "Keep here" | PlannerScreen.tsx |
| 5 | Viewer3D with walls, floor, category-specific furniture | Viewer3D.tsx |
| 6 | ExportScreen with actual content, real 2D/3D embedded | ExportScreen.tsx |
| 7 | "Generate The Brief →" → loading → "Download The Brief →" | ExportScreen.tsx |
| 8 | Global spacing fix for non-canvas screens | AppShell.tsx + index.css |

**Do not change:** VibeSelectionScreen, ContextQuestionsScreen, LandingScreen internals, store/useStore.ts, lib/costing.ts, types/journey.ts.

---

*End of GEMINI-POC-FIX.md*
