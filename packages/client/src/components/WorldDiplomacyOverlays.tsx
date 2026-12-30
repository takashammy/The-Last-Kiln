import { useState } from 'react';
import { getUiSprite, getVerdictStampSprite } from '../assets/assetManifest';
import { useGameStore } from '../store/gameStore';

export function WorldDiplomacyOverlays() {
  const game = useGameStore((s) => s.game);
  const dispatch = useGameStore((s) => s.dispatch);
  const [kingsOpen, setKingsOpen] = useState(false);
  const [coveOpen, setCoveOpen] = useState(false);

  const exiled = game.exiledMonarch;
  const cove = game.smugglersCove;
  const foreignKings = Object.values(game.rivalKings ?? {}).filter(
    (rk) => rk.nodeId !== game.homeNode,
  );
  const crownImg = getVerdictStampSprite('crown_exiled_king');
  const lanternImg = getUiSprite('smuggler_cove_lantern');

  return (
    <>
      {exiled && (
        <div className="exiled-monarch-banner" role="alert">
          {crownImg && (
            <img src={crownImg} alt="" aria-hidden="true" style={{ inlineSize: '42px', blockSize: '42px', objectFit: 'contain' }} />
          )}
          <div style={{ flex: 1, minInlineSize: '200px' }}>
            <div className="decree-kicker" style={{ color: '#f2b866' }}>EXILED MONARCH AT YOUR GATE</div>
            <strong className="display-font">{exiled.rulerName}</strong> — displaced from fallen {exiled.originName}
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              id="btn-exile-sanctuary"
              className="btn-primary-cta"
              style={{ padding: '5px 12px', minBlockSize: '30px', fontSize: '0.7rem' }}
              onClick={() => dispatch({ type: 'RESOLVE_EXILED_MONARCH', choice: 'grant_sanctuary' })}
            >
              Grant Sanctuary (+8W, +6M)
            </button>
            <button
              type="button"
              id="btn-exile-seize"
              className="btn-subtle"
              style={{ fontSize: '0.68rem' }}
              onClick={() => dispatch({ type: 'RESOLVE_EXILED_MONARCH', choice: 'seize_treasury' })}
            >
              Seize Treasury (+55S, -14M)
            </button>
            <button
              type="button"
              id="btn-exile-ransom"
              className="btn-subtle"
              style={{ fontSize: '0.68rem' }}
              onClick={() => dispatch({ type: 'RESOLVE_EXILED_MONARCH', choice: 'ransom_king' })}
            >
              Ransom (+35S, Delay Raid)
            </button>
          </div>
        </div>
      )}

      <div className="war-table-floating-triggers">
        <button
          type="button"
          id="btn-rival-kings"
          className="btn-subtle"
          onClick={() => setKingsOpen(true)}
        >
          Rival Kings ({foreignKings.length})
        </button>
        {cove?.unlocked && (
          <button
            type="button"
            id="btn-smuggler-cove"
            className="btn-subtle smuggler-cove-btn"
            onClick={() => setCoveOpen(true)}
          >
            {lanternImg && (
              <img src={lanternImg} alt="" aria-hidden="true" style={{ inlineSize: '18px', blockSize: '18px' }} />
            )}
            Smuggler’s Cove ({cove.harborCorruption}%)
          </button>
        )}
      </div>

      {kingsOpen && (
        <div className="envoy-modal-backdrop" role="dialog" aria-modal="true" aria-label="Living Rival Kings Dossier">
          <div className="envoy-modal-card">
            <div className="stepper-row">
              <div>
                <div className="decree-kicker">EASTERN MEDITERRANEAN MONARCHS</div>
                <h2 className="display-font" style={{ fontSize: '1.18rem' }}>Living Rival Kings</h2>
              </div>
              <button type="button" className="intercept-wheel-close" onClick={() => setKingsOpen(false)}>×</button>
            </div>
            <div className="rival-kings-grid">
              {foreignKings.map((rk) => {
                const node = game.nodes[rk.nodeId];
                return (
                  <article key={rk.nodeId} className="rival-king-card">
                    <div className="stepper-row">
                      <strong className="display-font" style={{ fontSize: '0.86rem' }}>{rk.rulerName}</strong>
                      <span className="stance-pill" data-stance={rk.stance}>
                        {rk.stance.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--ink-600)' }}>
                      {node?.name} • {node?.status.toUpperCase()} • Trust {node?.trust ?? 50}%
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--ink-800)' }}>
                      <strong>Agenda:</strong>{' '}
                      {rk.agendaRevealed ? rk.secretAgenda : 'Hidden — earn higher Trust or Literacy T4'}
                    </div>
                    <div style={{ fontSize: '0.68rem', fontStyle: 'italic', color: 'var(--ink-600)' }}>
                      {rk.lastMemory}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {coveOpen && cove && (
        <div className="envoy-modal-backdrop" role="dialog" aria-modal="true" aria-label="Underground Smuggler's Cove">
          <div className="envoy-modal-card">
            <div className="stepper-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {lanternImg && <img src={lanternImg} alt="" style={{ inlineSize: '36px', blockSize: '36px' }} />}
                <div>
                  <div className="decree-kicker">SHADOW ECONOMY • HARBOR CORRUPTION {cove.harborCorruption}%</div>
                  <h2 className="display-font" style={{ fontSize: '1.18rem' }}>Underground Smuggler’s Cove</h2>
                </div>
              </div>
              <button type="button" className="intercept-wheel-close" onClick={() => setCoveOpen(false)}>×</button>
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--ink-700)' }}>
              {cove.harborCorruption >= 40
                ? 'High corruption active: corrupt captains skim -6 Silver from seasonal tariffs and leave incriminating clay receipts.'
                : 'At 40%+ Harbor Corruption, dishonest harbor captains begin skimming -6 Silver/season from royal tariffs.'}
            </div>
            <div className="oracle-btn-col">
              {cove.deals.map((deal) => (
                <div key={deal.id} className="smuggler-deal-card">
                  <div>
                    <strong className="display-font" style={{ fontSize: '0.86rem' }}>{deal.label}</strong>
                    <div style={{ fontSize: '0.72rem', color: 'var(--ink-700)' }}>
                      {deal.gainSummary} • <span style={{ color: '#8c2e24' }}>{deal.costSummary}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-primary-cta"
                    style={{ padding: '5px 12px', minBlockSize: '30px', fontSize: '0.7rem' }}
                    disabled={deal.purchased || game.stockpile.silver < deal.costSilver}
                    onClick={() => dispatch({ type: 'TRADE_SMUGGLER_COVE', dealId: deal.id })}
                  >
                    {deal.purchased ? 'Purchased' : `Buy (-${deal.costSilver}S)`}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
