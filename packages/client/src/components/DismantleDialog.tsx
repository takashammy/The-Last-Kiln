import { useEffect, useRef } from 'react';
import { PILLAR_META, type PillarId, type PillarTier } from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';

const SALVAGE_PREVIEW: Record<PillarId, string> = {
  metallurgy: 'Voluntary Salvage: +24 Bronze stripped from royal palace armories.',
  literacy: 'Voluntary Salvage: +16 Citadel Integrity & +1 Chariot Levy (at cost of -6 Scribes & live UI decay!).',
  maritime: 'Voluntary Salvage: +80 Cedar Timber & +60 Silver from broken merchant hulls (-1 Galley).',
  agriculture: 'Voluntary Salvage: +145 Grain pulled inside the walls & +120 Refugees sheltered.',
  diplomacy: 'Voluntary Salvage: +135 Silver withheld from Great King treaty tributes.',
};

export function DismantleDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pillarId = useGameStore((s) => s.dismantleModalPillar);
  const game = useGameStore((s) => s.game);
  const openDismantleModal = useGameStore((s) => s.openDismantleModal);
  const dispatch = useGameStore((s) => s.dispatch);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (pillarId && !dlg.open) {
      dlg.showModal();
    } else if (!pillarId && dlg.open) {
      dlg.close();
    }
  }, [pillarId]);

  if (!pillarId) {
    return <dialog ref={dialogRef} aria-labelledby="dismantle-heading" />;
  }

  const p = game.pillars[pillarId];
  const meta = PILLAR_META[pillarId];
  const isForced = game.pendingPillarDowngrades.includes(pillarId);
  const nextTier = Math.max(1, p.tier - 1) as PillarTier;

  return (
    <dialog
      ref={dialogRef}
      id="dismantle-pillar-dialog"
      aria-labelledby="dismantle-heading"
      onCancel={(e) => {
        if (isForced) {
          e.preventDefault();
        } else {
          openDismantleModal(null);
        }
      }}
      onClose={() => openDismantleModal(null)}
    >
      <div
        style={{
          padding: '20px 24px',
          borderBlockEnd: '1px solid var(--border-hairline)',
          background: 'var(--surface-recessed)',
        }}
      >
        <div className="decree-kicker">
          {isForced ? 'MANDATORY SYSTEMIC COLLAPSE' : 'REVERSE TECH TREE — VOLUNTARY TRIAGE'}
        </div>
        <h1 id="dismantle-heading" className="display-font" style={{ fontSize: '1.35rem', marginBlockStart: '4px' }}>
          Break the Seal of {meta.name} (Tier {p.tier} → Tier {nextTier})
        </h1>
      </div>

      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <p style={{ lineHeight: 1.55 }}>
          A dismantled Bronze Age institution <strong>cannot be rebuilt</strong> during the Collapse.
          Breaking this seal permanently shifts <strong>{meta.name}</strong> from{' '}
          <em>{meta.tiers[p.tier].title}</em> down to <strong>{meta.tiers[nextTier].title}</strong>.
        </p>

        <div
          style={{
            padding: '12px 14px',
            background: 'var(--surface-recessed)',
            border: '1px solid var(--border-strong)',
            borderRadius: '3px',
          }}
        >
          <div style={{ fontWeight: 600, marginBlockEnd: '4px' }}>
            New Reality at Tier {nextTier}:
          </div>
          <div style={{ fontSize: '0.92rem' }}>{meta.tiers[nextTier].summary}</div>
        </div>

        {!isForced && (
          <div
            style={{
              padding: '12px 14px',
              background: 'color-mix(in srgb, var(--bronze-200) 45%, var(--surface-panel))',
              border: '1px solid var(--bronze-500)',
              borderRadius: '3px',
              fontSize: '0.92rem',
            }}
          >
            {SALVAGE_PREVIEW[pillarId]}
          </div>
        )}

        {pillarId === 'literacy' && (
          <div
            style={{
              padding: '10px 14px',
              background: 'var(--crimson-100)',
              border: '1px solid var(--crimson-500)',
              color: 'var(--crimson-600)',
              fontSize: '0.88rem',
            }}
          >
            <strong>Diegetic Warning:</strong> Lowering Literacy will visibly degrade your Palace Archive interface right now!
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginBlockStart: '8px' }}>
          {!isForced && (
            <button
              type="button"
              autoFocus
              onClick={() => openDismantleModal(null)}
            >
              Preserve Pillar
            </button>
          )}
          <button
            type="button"
            id="btn-confirm-dismantle"
            className="btn-seal-action"
            autoFocus={isForced}
            onClick={() =>
              dispatch({
                type: 'DISMANTLE_PILLAR',
                pillarId,
                voluntary: !isForced,
              })
            }
          >
            Fracture Pillar to Tier {nextTier}
          </button>
        </div>
      </div>
    </dialog>
  );
}
