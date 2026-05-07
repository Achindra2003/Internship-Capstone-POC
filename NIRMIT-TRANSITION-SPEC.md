# NIRMIT-TRANSITION-SPEC.md
# The 2D → 3D Transition — Complete Implementation

> **This file is a single-concern spec. It covers one thing: making the moment when
> the user switches from 2D to 3D into the statement piece of the entire presentation.**
>
> Do not touch anything not listed here. Every code block in this file is complete
> and paste-ready. The agent should copy, not interpret.

---

## Why the Current Build Falls Short

The current implementation toggles `viewMode` in the Zustand store and swaps the
component. The Canvas replaces the Planner2D instantly. There is no transition.
A presenter clicking "3D" gets a cut — same as clicking a browser tab.

What we need: the 2D floor plan **folds away**, then the 3D room **builds itself
from nothing**, piece by piece, in front of the viewer. Floor materialises first.
Then the back wall rises. Then the side walls. Then furniture items drop in one
after another with a stagger. Then a badge confirms it's ready.

This is achievable entirely within existing libraries (`@react-three/fiber`,
`@react-three/drei`, React state). No new packages needed.

---

## Step 1 — PlannerScreen: The Transition Controller

This is the only file that manages timing. `Viewer3D` and `Planner2D` are dumb
receivers — they do not know about the transition, they just respond to props.

### 1a. Add state to PlannerScreen

```tsx
// At the top of PlannerScreen component, alongside existing state:
const [transitionPhase, setTransitionPhase] = useState<
  'idle' | 'exit2d' | 'enter3d' | 'done'
>('idle');
```

### 1b. Replace the mode toggle handler

Find wherever `setViewMode('3D')` is called (the mode toggle button and/or
"Confirm Layout →" button). Replace the direct `setViewMode` call with this function:

```tsx
const switchTo3D = () => {
  if (transitionPhase !== 'idle') return; // already transitioning

  // Phase 1: animate 2D out (350ms)
  setTransitionPhase('exit2d');

  setTimeout(() => {
    // Actually swap the component at the midpoint
    setViewMode('3D');
    setTransitionPhase('enter3d');
  }, 350);

  setTimeout(() => {
    // Transition complete
    setTransitionPhase('done');
    // After a brief pause reset to idle so it can fire again
    setTimeout(() => setTransitionPhase('idle'), 200);
  }, 350 + 1400); // 350ms out + 1400ms build
};

const switchTo2D = () => {
  setViewMode('2D');
  setTransitionPhase('idle');
};
```

### 1c. The canvas wrapper — responds to transitionPhase

Find the `<div>` that wraps `<Planner2D />` or `<Viewer3D />` in the center panel.
Replace it with this exact wrapper:

```tsx
<div
  style={{
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: viewMode === '2D' ? 24 : 0,
    // Exit animation for 2D
    opacity: transitionPhase === 'exit2d' ? 0 : 1,
    transform: transitionPhase === 'exit2d'
      ? 'scale(0.94) translateY(-16px)'
      : 'scale(1) translateY(0)',
    transition: transitionPhase === 'exit2d'
      ? 'opacity 280ms cubic-bezier(0.45,0,0.55,1), transform 280ms cubic-bezier(0.45,0,0.55,1)'
      : transitionPhase === 'idle'
        ? 'none'
        : 'opacity 400ms cubic-bezier(0.16,1,0.3,1)',
  }}
>
  {viewMode === '2D' ? (
    <Planner2D />
  ) : (
    <Viewer3D
      buildPhase={transitionPhase}
      compact={false}
    />
  )}
</div>
```

### 1d. Mode toggle buttons — wire to new handlers

The 2D/3D pill toggle buttons:

```tsx
// 2D button
onClick={() => switchTo2D()}

// 3D button  
onClick={() => switchTo3D()}
disabled={transitionPhase !== 'idle' && transitionPhase !== 'done'}
```

"Confirm Layout →" button should also call `switchTo3D()` then navigate, or
navigate to the style screen directly (the style screen already shows 3D).
If it navigates away, just call `onContinue()` — the transition fires on the
style screen's Viewer3D mount instead.

---

## Step 2 — Viewer3D: Complete File Replacement

Replace the entire `src/components/Viewer3D.tsx` with the following.
This is the complete file — not a patch, not a partial — paste this in full.

```tsx
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useStore, type Item } from '../store/useStore';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Viewer3DProps {
  compact?: boolean;
  captureId?: string;
  buildPhase?: 'idle' | 'exit2d' | 'enter3d' | 'done';
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function floorColor(flooring: 'vitrified-tiles' | 'wood-laminate' | 'marble'): string {
  if (flooring === 'wood-laminate') return '#C4A882';
  if (flooring === 'marble') return '#E0DDD8';
  return '#D4CEC6';
}

function lighten(hex: string, amt: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (n >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 0xff) + amt));
  const b = Math.min(255, Math.max(0, (n & 0xff) + amt));
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

// ─── Animated mesh helper ─────────────────────────────────────────────────────
// Meshes "rise in" from below. Each one starts offset=-2 on Y and lerps to 0.
// `delay` is in seconds. `active` triggers the animation.

interface AnimatedGroupProps {
  active: boolean;
  delay: number;
  children: React.ReactNode;
  startY?: number;
}

function AnimatedGroup({ active, delay, children, startY = -1.8 }: AnimatedGroupProps) {
  const ref = useRef<THREE.Group>(null!);
  const startTime = useRef<number | null>(null);
  const done = useRef(false);

  useFrame(({ clock }) => {
    if (!active || done.current) return;
    if (!ref.current) return;

    if (startTime.current === null) {
      startTime.current = clock.getElapsedTime();
    }

    const elapsed = clock.getElapsedTime() - startTime.current - delay;
    if (elapsed < 0) {
      // Not started yet — keep hidden below
      ref.current.position.y = startY;
      ref.current.traverse(c => {
        const mesh = c as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          (mesh.material as THREE.MeshStandardMaterial).opacity = 0;
          (mesh.material as THREE.MeshStandardMaterial).transparent = true;
        }
      });
      return;
    }

    // Ease: exponential out over 0.7s
    const t = Math.min(elapsed / 0.7, 1);
    const eased = 1 - Math.pow(1 - t, 3); // ease-out-cubic

    ref.current.position.y = startY * (1 - eased);

    ref.current.traverse(c => {
      const mesh = c as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        (mesh.material as THREE.MeshStandardMaterial).opacity = eased;
        (mesh.material as THREE.MeshStandardMaterial).transparent = true;
      }
    });

    if (t >= 1) {
      done.current = true;
      // Snap to final state, remove transparent flag overhead
      ref.current.position.y = 0;
      ref.current.traverse(c => {
        const mesh = c as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          (mesh.material as THREE.MeshStandardMaterial).opacity = 1;
          (mesh.material as THREE.MeshStandardMaterial).transparent = false;
        }
      });
    }
  });

  return <group ref={ref}>{children}</group>;
}

// ─── Furniture: category-specific geometry ────────────────────────────────────

function RoomFurniture({ item, roomWidth, roomLength, active, delay, animating }: {
  item: Item;
  roomWidth: number;
  roomLength: number;
  active: boolean;
  delay: number;
  animating: boolean;
}) {
  const x = item.x - roomWidth / 2;
  const z = item.y - roomLength / 2;
  const rotY = (item.rotation * Math.PI) / 180;
  const em = active ? '#1a1208' : '#000000';
  const emI = active ? 0.22 : 0;

  const furniture = (() => {
    if (item.code.includes('bed')) {
      return (
        <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
          {/* Base platform */}
          <mesh castShadow receiveShadow position={[0, 0.12, 0]}>
            <boxGeometry args={[item.width, 0.24, item.length]} />
            <meshStandardMaterial color={lighten(item.color, -20)} roughness={0.85} emissive={em} emissiveIntensity={emI} />
          </mesh>
          {/* Mattress */}
          <mesh castShadow position={[0, 0.3, 0.04]}>
            <boxGeometry args={[item.width - 0.04, 0.18, item.length - 0.12]} />
            <meshStandardMaterial color={lighten(item.color, 40)} roughness={0.96} />
          </mesh>
          {/* Headboard */}
          <mesh castShadow position={[0, 0.58, -(item.length / 2) + 0.06]}>
            <boxGeometry args={[item.width, 0.74, 0.1]} />
            <meshStandardMaterial color={item.color} roughness={0.68} emissive={em} emissiveIntensity={emI} />
          </mesh>
          {/* Pillow left */}
          <mesh castShadow position={[-(item.width * 0.2), 0.42, -(item.length / 2) + 0.34]}>
            <boxGeometry args={[item.width * 0.32, 0.08, 0.42]} />
            <meshStandardMaterial color="#F6F1E9" roughness={0.97} />
          </mesh>
          {/* Pillow right */}
          <mesh castShadow position={[item.width * 0.2, 0.42, -(item.length / 2) + 0.34]}>
            <boxGeometry args={[item.width * 0.32, 0.08, 0.42]} />
            <meshStandardMaterial color="#F0EBE2" roughness={0.97} />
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
            <meshStandardMaterial color={item.color} roughness={0.62} emissive={em} emissiveIntensity={emI} />
          </mesh>
          {/* Three door panels */}
          {([-doorW, 0, doorW] as number[]).map((dx, i) => (
            <mesh key={i} castShadow position={[dx, item.height * 0.5, item.length / 2 + 0.006]}>
              <boxGeometry args={[doorW - 0.022, item.height * 0.9, 0.012]} />
              <meshStandardMaterial color={lighten(item.color, 18)} roughness={0.48} />
            </mesh>
          ))}
          {/* Handles */}
          {([-doorW + 0.15, 0.15, doorW + 0.15] as number[]).map((dx, i) => (
            <mesh key={i} position={[dx, item.height * 0.52, item.length / 2 + 0.022]}>
              <cylinderGeometry args={[0.011, 0.011, 0.09, 8]} />
              <meshStandardMaterial color="#C8A86E" metalness={0.75} roughness={0.18} />
            </mesh>
          ))}
        </group>
      );
    }

    if (item.code.includes('desk') || item.code.includes('table') || item.code.includes('tv')) {
      return (
        <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
          {/* Tabletop */}
          <mesh castShadow receiveShadow position={[0, 0.745, 0]}>
            <boxGeometry args={[item.width, 0.048, item.length]} />
            <meshStandardMaterial color={item.color} roughness={0.54} emissive={em} emissiveIntensity={emI} />
          </mesh>
          {/* Four legs */}
          {([
            [-(item.width / 2 - 0.06), -(item.length / 2 - 0.06)],
            [ (item.width / 2 - 0.06), -(item.length / 2 - 0.06)],
            [-(item.width / 2 - 0.06),  (item.length / 2 - 0.06)],
            [ (item.width / 2 - 0.06),  (item.length / 2 - 0.06)],
          ] as [number, number][]).map(([lx, lz], i) => (
            <mesh key={i} castShadow position={[lx, 0.37, lz]}>
              <boxGeometry args={[0.042, 0.74, 0.042]} />
              <meshStandardMaterial color={lighten(item.color, -18)} roughness={0.7} />
            </mesh>
          ))}
        </group>
      );
    }

    if (item.code.includes('chair') || item.code.includes('sofa')) {
      return (
        <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
          <mesh castShadow receiveShadow position={[0, 0.42, item.length * 0.06]}>
            <boxGeometry args={[item.width, 0.1, item.length * 0.62]} />
            <meshStandardMaterial color={item.color} roughness={0.88} emissive={em} emissiveIntensity={emI} />
          </mesh>
          <mesh castShadow position={[0, 0.68, -(item.length * 0.26)]}>
            <boxGeometry args={[item.width, 0.52, 0.1]} />
            <meshStandardMaterial color={lighten(item.color, -12)} roughness={0.84} emissive={em} emissiveIntensity={emI} />
          </mesh>
          {([
            [-(item.width / 2 - 0.06),  (item.length * 0.28)],
            [ (item.width / 2 - 0.06),  (item.length * 0.28)],
            [-(item.width / 2 - 0.06), -(item.length * 0.28)],
            [ (item.width / 2 - 0.06), -(item.length * 0.28)],
          ] as [number, number][]).map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.21, lz]}>
              <boxGeometry args={[0.038, 0.42, 0.038]} />
              <meshStandardMaterial color={lighten(item.color, -26)} roughness={0.6} />
            </mesh>
          ))}
        </group>
      );
    }

    // Nightstand / default
    return (
      <mesh
        castShadow receiveShadow
        position={[x, item.height / 2, z]}
        rotation={[0, rotY, 0]}
      >
        <boxGeometry args={[item.width, item.height, item.length]} />
        <meshStandardMaterial color={item.color} roughness={0.72} emissive={em} emissiveIntensity={emI} />
      </mesh>
    );
  })();

  if (!animating) {
    return furniture;
  }

  return (
    <AnimatedGroup active={animating} delay={delay} startY={-1.2}>
      {furniture}
    </AnimatedGroup>
  );
}

// ─── Scene content ─────────────────────────────────────────────────────────────

function SceneContent({ buildPhase }: { buildPhase?: Viewer3DProps['buildPhase'] }) {
  const room = useStore(s => s.room);
  const materials = useStore(s => s.materials);
  const items = useStore(s => s.items);
  const activeItemId = useStore(s => s.activeItemId);
  const setActiveItem = useStore(s => s.setActiveItem);

  // `animating` is true during the build sequence only
  const animating = buildPhase === 'enter3d';

  const CEILING_H = 2.8;
  const wc = materials.wallColor || '#F0E8D8';

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.7} color="#FFF8F2" />
      <directionalLight
        castShadow
        position={[room.width * 0.75, 5.5, room.length * 0.55]}
        intensity={1.35}
        color="#FFF4E8"
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
      />
      {/* Cool fill from window side */}
      <pointLight
        position={[room.width * 0.45, CEILING_H * 0.7, 0]}
        intensity={0.45}
        color="#DDE8F5"
      />

      {/* ── Floor (animates first, delay 0) ── */}
      <AnimatedGroup active={animating} delay={0} startY={-0.5}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          onClick={() => setActiveItem(null)}
        >
          <planeGeometry args={[room.width, room.length]} />
          <meshStandardMaterial
            color={floorColor(materials.flooring)}
            roughness={0.78}
            metalness={0.02}
          />
        </mesh>
        {/* Skirting — back */}
        <mesh position={[0, 0.06, -(room.length / 2) + 0.025]}>
          <boxGeometry args={[room.width, 0.12, 0.025]} />
          <meshStandardMaterial color={lighten(wc, -25)} roughness={0.88} />
        </mesh>
        {/* Skirting — left */}
        <mesh position={[-(room.width / 2) + 0.025, 0.06, 0]}>
          <boxGeometry args={[0.025, 0.12, room.length]} />
          <meshStandardMaterial color={lighten(wc, -25)} roughness={0.88} />
        </mesh>
      </AnimatedGroup>

      {/* ── Back wall (animates second, delay 0.12s) ── */}
      <AnimatedGroup active={animating} delay={0.12} startY={-2.0}>
        <mesh position={[0, CEILING_H / 2, -(room.length / 2)]} receiveShadow>
          <boxGeometry args={[room.width + 0.05, CEILING_H, 0.08]} />
          <meshStandardMaterial color={wc} roughness={0.9} />
        </mesh>
      </AnimatedGroup>

      {/* ── Left wall (delay 0.22s) ── */}
      <AnimatedGroup active={animating} delay={0.22} startY={-2.0}>
        <mesh position={[-(room.width / 2), CEILING_H / 2, 0]} receiveShadow>
          <boxGeometry args={[0.08, CEILING_H, room.length + 0.05]} />
          <meshStandardMaterial color={wc} roughness={0.9} />
        </mesh>
      </AnimatedGroup>

      {/* ── Right wall — slightly lighter for depth (delay 0.22s) ── */}
      <AnimatedGroup active={animating} delay={0.22} startY={-2.0}>
        <mesh position={[room.width / 2, CEILING_H / 2, 0]} receiveShadow>
          <boxGeometry args={[0.08, CEILING_H, room.length + 0.05]} />
          <meshStandardMaterial color={lighten(wc, 14)} roughness={0.9} />
        </mesh>
      </AnimatedGroup>

      {/* ── Furniture items — staggered 80ms each (delay starts at 0.38s) ── */}
      {items.map((item, index) => (
        <group
          key={item.id}
          onClick={e => { e.stopPropagation(); setActiveItem(item.id); }}
        >
          <RoomFurniture
            item={item}
            roomWidth={room.width}
            roomLength={room.length}
            active={item.id === activeItemId}
            delay={0.38 + index * 0.09}
            animating={animating}
          />
        </group>
      ))}

      {/* Contact shadows */}
      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={0.32}
        scale={Math.max(room.width, room.length) * 2.2}
        blur={2.6}
        far={5}
        color="#2C1A10"
      />

      <Environment preset="apartment" />

      <OrbitControls
        makeDefault
        target={[0, CEILING_H * 0.28, 0]}
        minDistance={5}
        maxDistance={22}
        minPolarAngle={Math.PI / 10}
        maxPolarAngle={Math.PI / 2.1}
        enablePan={false}
        dampingFactor={0.07}
        enableDamping
      />
    </>
  );
}

// ─── Overlay badge ─────────────────────────────────────────────────────────────
// Shows briefly after the build animation completes

function AssembledBadge({ show }: { show: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!show) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 2800);
    return () => clearTimeout(t);
  }, [show]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(28,25,23,0.88)',
        backdropFilter: 'blur(10px)',
        borderRadius: 9999,
        padding: '7px 18px',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        zIndex: 20,
        pointerEvents: 'none',
        animation: 'slideDown 380ms cubic-bezier(0.16,1,0.3,1)',
      }}
    >
      <span style={{ color: '#4ADE80', fontSize: 12, lineHeight: 1 }}>✓</span>
      <span style={{
        fontFamily: 'var(--f-body)',
        fontSize: 12,
        fontWeight: 500,
        color: 'rgba(250,250,248,0.92)',
        letterSpacing: '0.03em',
        whiteSpace: 'nowrap',
      }}>
        Room assembled — drag to explore
      </span>
    </div>
  );
}

// ─── Main export ───────────────────────────────────────────────────────────────

export default function Viewer3D({ compact = false, captureId, buildPhase }: Viewer3DProps) {
  const room = useStore(s => s.room);

  // Show badge when enter3d phase finishes (approximately 350 + 1400ms = 1750ms from click)
  const [showBadge, setShowBadge] = useState(false);

  useEffect(() => {
    if (buildPhase === 'done') {
      setShowBadge(true);
    }
  }, [buildPhase]);

  const cameraPos: [number, number, number] = compact
    ? [room.width * 0.65, 6.5, room.length * 0.65]
    : [room.width * 0.85, room.width * 0.72, room.length * 0.85];

  return (
    <section
      id={captureId}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        borderRadius: compact ? 12 : 0,
        background: '#F4F2EE',
      }}
    >
      <Canvas
        shadows
        camera={{ position: cameraPos, fov: compact ? 44 : 38 }}
        style={{ background: '#F4F2EE' }}
      >
        <color attach="background" args={['#F4F2EE']} />
        <SceneContent buildPhase={buildPhase} />
      </Canvas>

      {!compact && <AssembledBadge show={showBadge} />}
    </section>
  );
}
```

---

## Step 3 — Verify `slideDown` keyframe exists in index.css

The `AssembledBadge` uses `slideDown`. Add this to `index.css` if not already present:

```css
@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
```

---

## Step 4 — Verify Viewer3D is passed `buildPhase` from PlannerScreen

In `PlannerScreen.tsx`, wherever `<Viewer3D />` is rendered in the center canvas area,
confirm the prop is passed:

```tsx
<Viewer3D
  buildPhase={transitionPhase}
  compact={false}
/>
```

In `ExportScreen.tsx` and `StyleScreen.tsx`, `Viewer3D` is rendered without a transition,
so pass nothing (or `buildPhase="done"` to skip animation and show instantly):

```tsx
// StyleScreen
<Viewer3D compact={false} buildPhase="done" />

// ExportScreen
<Viewer3D compact={true} buildPhase="done" />
```

---

## How the Animation Works — Summary

| Time from click | Event |
|---|---|
| 0ms | `transitionPhase` → `'exit2d'` |
| 0–280ms | 2D canvas fades + scales down |
| 350ms | `setViewMode('3D')`, `transitionPhase` → `'enter3d'` |
| 350ms | Viewer3D mounts, `buildPhase='enter3d'` triggers AnimatedGroup |
| 350ms + 0ms | Floor rises from -0.5 |
| 350ms + 120ms | Back wall rises from -2.0 |
| 350ms + 220ms | Left + right walls rise from -2.0 |
| 350ms + 380ms | First furniture item rises |
| 350ms + 380ms + (n×90ms) | Each subsequent item rises |
| ~1750ms | `transitionPhase` → `'done'` |
| ~1800ms | `AssembledBadge` appears |
| ~4600ms | Badge auto-dismisses |

Each element uses `ease-out-cubic` (t³ deceleration) over 700ms.
The Y offset starts at -2.0 for walls (they rise further) and -1.2 for furniture.
Opacity goes 0→1 in sync with position.

---

## What NOT to Do

- Do not add `@react-spring/three` — the animation is handled entirely in `useFrame`
- Do not import `useSpring` — not needed
- Do not change `store/useStore.ts` — `viewMode` is still set there, PlannerScreen just delays when
- Do not animate in `compact` mode (ExportScreen / StyleScreen static 3D view)
- Do not put the transition timing in the Zustand store — it lives in PlannerScreen state only

---

*End of NIRMIT-TRANSITION-SPEC.md*
