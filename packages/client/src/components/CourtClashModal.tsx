import { getMinisterSprite, getUiSprite } from '../assets/assetManifest';
import { useGameStore } from '../store/gameStore';

export function CourtClashModal() {
  const game = useGameStore((s) => s.game);
  const dispatch = useGameStore((s) => s.dispatch);

  const clash = game.courtIntrigue?.activeClash;
  if (!clash) return null;

  const mA = game.ministers[clash.ministerA];
  const mB = game.ministers[clash.ministerB];
  const spriteA = getMinisterSprite(clash.ministerA, mA.status);
  const spriteB = getMinisterSprite(clash.ministerB, mB.status);
  const bgFrame = getUiSprite('frame_clash_split');
  const freeDip = game.pillars.diplomacy.tier >= 4;
  const canCompromise = freeDip || game.stockpile.silver >= clash.compromiseCostSilver;

  return (
    <div
      className="clash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Throne Room Clash"
    >
      <div
        className="clash-modal-card"
        style={bgFrame ? { backgroundImage: `url(${bgFrame})` } : undefined}
      >
        <div className="decree-kicker" style={{ textAlign: 'center' }}>
          THRONE ROOM CLASH • TWO MINISTERS DEMAND YOUR RULING
        </div>
        <h2 className="display-font" style={{ textAlign: 'center', fontSize: '1.35rem', marginBlock: '2px 6px' }}>
          {clash.title}
        </h2>
        <p style={{ textAlign: 'center', fontSize: '0.9rem', lineHeight: 1.45, color: 'var(--ink-800)', maxInlineSize: '64ch', marginInline: 'auto' }}>
          {clash.body}
        </p>

        <div className="clash-duel-grid">
          <div className="clash-side-card">
            {spriteA && <img src={spriteA} alt={mA.name} className="clash-portrait" />}
            <strong className="display-font">{mA.name}</strong>
            <span style={{ fontSize: '0.72rem', color: 'var(--ink-600)' }}>
              {mA.title} • Loyalty {mA.loyalty}%
            </span>
            <button
              type="button"
              id="btn-clash-back-a"
              className="btn-primary-cta"
              onClick={() => dispatch({ type: 'RESOLVE_COURT_CLASH', choice: 'back_a' })}
            >
              {clash.labelA}
            </button>
          </div>

          <div className="clash-vs-badge display-font">VS</div>

          <div className="clash-side-card">
            {spriteB && <img src={spriteB} alt={mB.name} className="clash-portrait" />}
            <strong className="display-font">{mB.name}</strong>
            <span style={{ fontSize: '0.72rem', color: 'var(--ink-600)' }}>
              {mB.title} • Loyalty {mB.loyalty}%
            </span>
            <button
              type="button"
              id="btn-clash-back-b"
              className="btn-primary-cta"
              onClick={() => dispatch({ type: 'RESOLVE_COURT_CLASH', choice: 'back_b' })}
            >
              {clash.labelB}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginBlockStart: '8px' }}>
          <button
            type="button"
            id="btn-clash-compromise"
            className="btn-subtle"
            disabled={!canCompromise}
            onClick={() => dispatch({ type: 'RESOLVE_COURT_CLASH', choice: 'compromise' })}
          >
            {freeDip
              ? 'Forge a Diplomatic Compromise (Free at Diplomacy T4)'
              : `Forge a Compromise (-${clash.compromiseCostSilver} Silver • +8 Loyalty Both)`}
          </button>
        </div>
      </div>
    </div>
  );
}
