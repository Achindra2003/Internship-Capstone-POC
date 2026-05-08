import type { ReactNode } from 'react';
import type { CostSummary } from '../../lib/costing';
import type { JourneyScreen } from '../../types/journey';
import CostChip from './CostChip';
import CostDrawer from './CostDrawer';
import ProgressTrail from './ProgressTrail';

interface AppShellProps {
  children: ReactNode;
  screen: JourneyScreen;
  currentStep: number;
  showCost: boolean;
  costSummary: CostSummary;
  costOpen: boolean;
  onCostOpen: () => void;
  onCostClose: () => void;
  onBack?: () => void;
}

export default function AppShell({
  children,
  screen,
  currentStep,
  showCost,
  costSummary,
  costOpen,
  onCostOpen,
  onCostClose,
  onBack,
}: AppShellProps) {
  const isFullWidthScreen = screen === 'plan' || screen === 'style' || screen === 'visions' || screen === 'generating';
  const isFixedViewportScreen = screen === 'plan' || screen === 'style' || screen === 'generating';

  return (
    <div className="min-h-screen bg-[var(--n-50)] text-[var(--brand)]">
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          borderBottom: '1px solid var(--n-200)',
          background: 'rgba(250,250,248,0.92)',
          backdropFilter: 'blur(12px)',
          padding: '0 32px',
          height: 56,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', maxWidth: 1440, margin: '0 auto' }}>
          {/* Left: Back button + Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 200 }}>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '6px 16px', borderRadius: 9999,
                  border: '1px solid var(--n-300)',
                  background: 'white',
                  color: 'var(--n-600)',
                  fontSize: 13,
                  fontFamily: 'var(--f-body)',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 180ms ease',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                }}
                onMouseOver={e => {
                  e.currentTarget.style.borderColor = 'var(--brand)';
                  e.currentTarget.style.color = 'var(--brand)';
                  e.currentTarget.style.transform = 'translateX(-2px)';
                }}
                onMouseOut={e => {
                  e.currentTarget.style.borderColor = 'var(--n-300)';
                  e.currentTarget.style.color = 'var(--n-600)';
                  e.currentTarget.style.transform = 'translateX(0)';
                }}
              >
                ← Back
              </button>
            )}
            <img src="/nirmit-logo.svg" alt="Nirmit" style={{ height: 28, width: 'auto', opacity: 0.9 }} />
          </div>

          {/* Center: Progress trail */}
          <ProgressTrail currentStep={currentStep} />

          {/* Right: balance spacer */}
          <div style={{ minWidth: 200 }} />
        </div>
      </header>

      {showCost && <CostChip summary={costSummary} onClick={onCostOpen} />}

      <main style={{
        padding: isFullWidthScreen ? 0 : '48px 60px',
        maxWidth: isFullWidthScreen ? 'none' : 1240,
        margin: isFullWidthScreen ? 0 : '0 auto',
        height: isFixedViewportScreen ? 'calc(100vh - 56px)' : 'auto',
        overflow: isFixedViewportScreen ? 'hidden' : 'visible',
      }}>
        {children}
      </main>

      {showCost && <CostDrawer summary={costSummary} open={costOpen} onClose={onCostClose} />}
    </div>
  );
}
