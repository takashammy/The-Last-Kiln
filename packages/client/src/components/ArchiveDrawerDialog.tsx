import { useEffect, useRef } from 'react';
import { KINGDOMS } from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';

export function ArchiveDrawerDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = useGameStore((s) => s.archiveDrawerOpen);
  const setOpen = useGameStore((s) => s.setArchiveDrawerOpen);
  const game = useGameStore((s) => s.game);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const kingdom = KINGDOMS[game.kingdomId];
  const intactCount = game.firedTablets.filter((t) => !t.damaged).length;
  const integrityPct =
    game.firedTablets.length === 0
      ? 100
      : Math.round((intactCount / game.firedTablets.length) * 100);

  return (
    <dialog
      ref={dialogRef}
      id="archive-drawer-dialog"
      aria-labelledby="archive-drawer-title"
      onCancel={() => setOpen(false)}
      onClose={() => setOpen(false)}
    >
      <div
        style={{
          padding: '18px 22px',
          borderBlockEnd: '1px solid var(--border-hairline)',
          background: 'var(--surface-recessed)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div>
          <div className="decree-kicker">
            ROYAL KILN VAULT • {kingdom.name.toUpperCase()} ({game.firedTablets.length} TABLETS BAKED)
          </div>
          <h1 id="archive-drawer-title" className="display-font" style={{ fontSize: '1.25rem', marginBlockStart: '3px' }}>
            Excavation Preview: Fired Clay Archive
          </h1>
        </div>
        <button
          type="button"
          id="btn-close-archive-drawer"
          autoFocus
          onClick={() => setOpen(false)}
        >
          Close Vault
        </button>
      </div>

      <div style={{ padding: '18px 22px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '8px',
            padding: '10px 12px',
            background: 'var(--surface-recessed)',
            border: '1px solid var(--border-hairline)',
            fontSize: '0.84rem',
          }}
        >
          <span>
            Current Archive Integrity: <strong className="tabular">{integrityPct}%</strong> ({intactCount} intact /{' '}
            {game.firedTablets.length - intactCount} fractured)
          </span>
          <span style={{ color: 'var(--text-muted)' }}>
            Tablets baked at Literacy T2 or T1 suffer archaeological lacunae in the Epilogue.
          </span>
        </div>

        {game.firedTablets.length === 0 ? (
          <p style={{ fontSize: '0.94rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
            The royal oven is warm, yet no decrees or dispatches have been fired into ceramic permanence.
          </p>
        ) : (
          <div className="excavated-tablet-grid">
            {[...game.firedTablets].reverse().map((t, idx) => (
              <article key={idx} className="excavated-tablet" data-damaged={t.damaged}>
                <div className="stepper-row">
                  <span className="decree-kicker">
                    T{t.turn} • {t.yearBce} BCE ({t.season.toUpperCase()})
                  </span>
                  <span className="tabular" style={{ fontSize: '0.68rem', color: 'var(--ink-500)' }}>
                    {t.damaged ? `FRACTURED (Lit T${t.literacyTierAtFiring})` : `INTACT (Lit T${t.literacyTierAtFiring})`}
                  </span>
                </div>
                <h2 className="display-font" style={{ fontSize: '0.92rem' }}>
                  {t.headline}
                </h2>
                <p style={{ fontSize: '0.86rem', fontStyle: 'italic', lineHeight: 1.48 }}>
                  “{t.quote}”
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
}
