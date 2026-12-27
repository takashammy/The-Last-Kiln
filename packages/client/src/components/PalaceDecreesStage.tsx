import {
  computeTurnForecast,
  PALACE_DECREES,
  PILLAR_META,
  type ResourceId,
} from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';

export function PalaceDecreesStage() {
  const game = useGameStore((s) => s.game);
  const dispatch = useGameStore((s) => s.dispatch);
  const openDismantleModal = useGameStore((s) => s.openDismantleModal);

  const forecast = computeTurnForecast(game);

  return (
    <section aria-label="Phase 3: Palace Decrees & Reverse-Tech Triage" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Projected Shortfalls & Forced Pillar Collapses */}
      {(forecast.warnings.length > 0 || game.pendingPillarDowngrades.length > 0) && (
        <div
          className="panel-surface"
          style={{
            padding: '14px 16px',
            borderColor: 'var(--crimson-500)',
            background: 'color-mix(in srgb, var(--crimson-100) 58%, var(--surface-panel))',
          }}
        >
          <h2 className="panel-title" style={{ color: 'var(--crimson-600)', marginBlockEnd: '6px' }}>
            Royal Deficit & Collapse Ledger
          </h2>
          {game.pendingPillarDowngrades.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBlockEnd: '8px' }}>
              {game.pendingPillarDowngrades.map((pid) => (
                <button
                  key={pid}
                  type="button"
                  className="btn-seal-action"
                  onClick={() => openDismantleModal(pid)}
                >
                  MANDATORY: Break {PILLAR_META[pid].name} Seal
                </button>
              ))}
            </div>
          )}
          <ul style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.88rem' }}>
            {forecast.warnings.map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Special Endgame Pivot Banner if 4/4 Exodus Arks Complete */}
      {game.exodusArks >= 4 && (
        <div
          className="panel-surface"
          style={{
            padding: '16px 18px',
            border: '2px solid var(--lapis-500)',
            background: 'linear-gradient(135deg, #efe8d8 0%, #d8e1ea 100%)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div className="decree-kicker" style={{ color: 'var(--lapis-600)' }}>
              ENDGAME PIVOT UNLOCKED — FOUR CEDAR ARKS STAND READY
            </div>
            <h2 className="display-font" style={{ fontSize: '1.15rem' }}>
              Execute the Western Exodus Evacuation
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Abandon the doomed palace before the final wave hits, carrying scribes, barley seed, and silver west.
            </p>
          </div>
          <button
            type="button"
            id="btn-launch-exodus"
            className="btn-primary-cta"
            onClick={() => dispatch({ type: 'LAUNCH_EXODUS_EVACUATION' })}
          >
            Raise Black Sails West
          </button>
        </div>
      )}

      <div className="panel-surface" style={{ padding: '14px 16px' }}>
        <div className="stepper-row" style={{ marginBlockEnd: '12px' }}>
          <div>
            <h2 className="panel-title">Emergency Palace Decrees</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Rolling your Royal Cylinder Seal enacts a decree immediately and bakes its words into clay for archaeologists 3,000 years later.
            </p>
          </div>
          <button
            type="button"
            className="btn-subtle"
            onClick={() => dispatch({ type: 'RETURN_TO_RELIEF_MAP' })}
          >
            ← Adjust Map Allocations
          </button>
        </div>

        <div className="decree-grid">
          {PALACE_DECREES.map((d) => {
            const signedThisTurn = game.signedDecreesThisTurn.includes(d.id);
            const alreadyUsedOnce = !d.repeatable && game.enactedDecreeIds.includes(d.id);
            const missingPillar =
              d.requiresPillar && game.pillars[d.requiresPillar.id].tier < d.requiresPillar.minTier;

            let unaffordable = false;
            if (d.resourceDelta) {
              for (const [res, amt] of Object.entries(d.resourceDelta) as [ResourceId, number][]) {
                if (amt < 0 && game.stockpile[res] + amt < 0) unaffordable = true;
              }
            }

            const disabled = signedThisTurn || alreadyUsedOnce || Boolean(missingPillar) || unaffordable;

            return (
              <article key={d.id} className="decree-card" data-signed={signedThisTurn}>
                <div>
                  <div className="decree-kicker">{d.inscription}</div>
                  <h3 className="display-font" style={{ fontSize: '0.96rem', marginBlock: '4px' }}>
                    {d.title}
                  </h3>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {d.summary}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    className="tabular"
                    style={{
                      fontSize: '0.75rem',
                      padding: '5px 7px',
                      background: 'rgb(27 23 20 / 0.06)',
                      borderRadius: '2px',
                    }}
                  >
                    {d.mechanicalTag}
                  </div>
                  <button
                    type="button"
                    id={`btn-decree-${d.id}`}
                    className={signedThisTurn ? 'btn-subtle' : 'btn-seal-action'}
                    disabled={disabled}
                    onClick={() => dispatch({ type: 'ENACT_DECREE', decreeId: d.id })}
                  >
                    {signedThisTurn
                      ? '✓ Sealed in Wet Clay'
                      : alreadyUsedOnce
                        ? 'Already Enacted'
                        : missingPillar
                          ? `Requires ${PILLAR_META[d.requiresPillar!.id].shortName} T${d.requiresPillar!.minTier}+`
                          : unaffordable
                            ? 'Insufficient Stockpile'
                            : 'Roll Royal Cylinder Seal'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
