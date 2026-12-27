import { useGameStore } from '../store/gameStore';
import { VIGNETTES } from '../assets/vignettes';
import { getEventSprite, getStanceSprite } from '../assets/assetManifest';
import { ReliefMapCanvas } from './ReliefMapCanvas';

export function ReckoningStage() {
  const game = useGameStore((s) => s.game);
  const dispatch = useGameStore((s) => s.dispatch);

  const crisis = game.activeCrisis;
  const readyToFireKiln = !crisis || Boolean(crisis.resolvedStanceId);

  const vignetteSrc = !crisis
    ? game.era === 'iron_rebirth'
      ? VIGNETTES.ironDawn
      : VIGNETTES.kilnArchive
    : crisis.kind === 'sea_peoples_raid'
      ? VIGNETTES.seaPeoples
      : crisis.kind === 'earthquake'
        ? VIGNETTES.earthquake
        : crisis.kind === 'labor_strike'
          ? (getEventSprite('evt_04_labor_strike') ?? VIGNETTES.kilnArchive)
          : crisis.kind === 'palace_conspiracy'
            ? (getEventSprite('evt_03_palace_conspiracy') ?? VIGNETTES.kilnArchive)
            : (getEventSprite('evt_05_drought_famine') ?? VIGNETTES.kilnArchive);

  const vignetteAlt = !crisis
    ? game.era === 'iron_rebirth'
      ? 'Carved relief of an Iron Age smith drawing a forged blade from a bloomery furnace at sunrise'
      : 'Engraved terracotta royal baking kiln glowing beside stacked clay tablets in the archive chamber'
    : crisis.kind === 'sea_peoples_raid'
      ? 'Carved stone relief of horned-helmet Sea Peoples war galleys closing on a fortified Mediterranean harbor'
      : crisis.kind === 'earthquake'
        ? 'Carved limestone colonnade fracturing and amphorae shattering during an Aegean earthquake storm'
        : crisis.kind === 'labor_strike'
          ? 'Royal archive chamber dimly lit as necropolis artisans strike for unpaid grain rations'
          : 'Royal archive chamber dimly lit by embers during a palace conspiracy';

  return (
    <section
      aria-label="Phase 4: Season's Reckoning & Firing the Royal Kiln"
      style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
    >
      {crisis ? (
        <article className="crisis-banner">
          <div className="crisis-header-grid">
            <div>
              <div className="decree-kicker" style={{ color: 'var(--crimson-600)' }}>
                SEASONAL CRISIS — {crisis.kind.replace(/_/g, ' ').toUpperCase()}
              </div>
              <h2 className="display-font" style={{ fontSize: '1.35rem', marginBlock: '4px' }}>
                {crisis.title}
              </h2>
              <p style={{ fontSize: '0.96rem', lineHeight: 1.55 }}>{crisis.description}</p>
            </div>
            <figure className="vignette-frame crisis-vignette">
              <img src={vignetteSrc} alt={vignetteAlt} />
            </figure>
          </div>

          {crisis.resolvedStanceId ? (
            <div
              style={{
                padding: '14px 16px',
                background: 'var(--surface-panel)',
                border: '1.5px solid var(--bronze-500)',
                borderRadius: '3px',
              }}
            >
              <strong className="display-font" style={{ fontSize: '0.86rem' }}>
                RECKONING OUTCOME:
              </strong>
              <p style={{ marginBlockStart: '4px', fontSize: '0.95rem' }}>{crisis.outcomeText}</p>
            </div>
          ) : (
            <div className="stance-grid" role="group" aria-label="Tactical Crisis Stances">
              {crisis.stances.map((st) => {
                const stanceSprite = st.available
                  ? getStanceSprite(st.id)
                  : (getStanceSprite('locked_socket') ?? getStanceSprite(st.id));
                return (
                  <button
                    key={st.id}
                    type="button"
                    id={`btn-stance-${st.id}`}
                    className="stance-btn"
                    disabled={!st.available}
                    onClick={() => dispatch({ type: 'RESOLVE_CRISIS_STANCE', stanceId: st.id })}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span className="risk-tag">{st.riskLabel}</span>
                      {stanceSprite && (
                        <img
                          src={stanceSprite}
                          alt=""
                          aria-hidden="true"
                          style={{ inlineSize: '34px', blockSize: '34px', objectFit: 'contain' }}
                        />
                      )}
                    </div>
                    <strong className="display-font" style={{ fontSize: '0.88rem' }}>
                      {st.label}
                    </strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {st.summary}
                    </span>
                    {st.requirementText && (
                      <span className="tabular" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {st.available ? `Req: ${st.requirementText}` : `Locked: ${st.lockedReason}`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </article>
      ) : (
        <div className="panel-surface quiet-horizon-grid">
          <div>
            <div className="decree-kicker">QUIET HORIZON — WATCHTOWERS REPORT NO DIRECT LANDING</div>
            <h2 className="display-font" style={{ fontSize: '1.15rem', marginBlock: '4px' }}>
              The Kiln Awaits This Season’s Tablets
            </h2>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              No storm or armada reached your inner gate this season. Fire the Royal Kiln to resolve maritime shipments,
              check regional kingdom stability across the Mediterranean, and step into the next season.
            </p>
          </div>
          <figure className="vignette-frame quiet-vignette">
            <img src={vignetteSrc} alt={vignetteAlt} />
          </figure>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(240px, 0.85fr)', gap: '12px', alignItems: 'start' }}>
        <ReliefMapCanvas interactive={false} />

        <div className="panel-surface" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 className="panel-title">Recent Chronicle</h3>
          <ul style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {game.turnEventsLog.slice(-6).reverse().map((line, i) => (
              <li key={i} style={{ paddingBlockEnd: '5px', borderBlockEnd: '1px solid var(--border-hairline)' }}>
                {line}
              </li>
            ))}
          </ul>
          {readyToFireKiln && (
            <p style={{ fontSize: '0.78rem', color: 'var(--clay-baked)', fontStyle: 'italic' }}>
              Ready to bake this season’s archive in the Royal Kiln →
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
