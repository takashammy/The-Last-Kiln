import {
  DISTRICT_FORTIFY_COST,
  getMinisterReactiveBark,
  MINISTER_FAVOR_COST_SILVER,
  PILLAR_META,
  REBIRTH_PROJECTS,
  type DistrictId,
  type MinisterId,
} from '@last-kiln/sim';
import { getDistrictSprite, getMinisterSprite, getVerdictStampSprite } from '../assets/assetManifest';
import { useGameStore } from '../store/gameStore';

const DISTRICT_ORDER: DistrictId[] = [
  'foundry_quarter',
  'house_of_tablets',
  'harbor_quay',
  'royal_terraces',
  'envoy_hall',
];

const MINISTER_ORDER: MinisterId[] = [
  'archivist',
  'admiral',
  'foundryman',
  'steward',
  'marshal',
];

const DISTRICT_SIGILS: Record<DistrictId, string> = {
  foundry_quarter: 'FRG',
  house_of_tablets: 'ARC',
  harbor_quay: 'QUY',
  royal_terraces: 'TER',
  envoy_hall: 'ENV',
};

export function CourtAndDistrictsPanel({ mode }: { mode: 'map' | 'decrees' }) {
  const game = useGameStore((s) => s.game);
  const dispatch = useGameStore((s) => s.dispatch);
  const archivistClarity = useGameStore((s) => s.archivistClarity);
  const focusLens = game.courtIntrigue?.scribeFocusLens ?? 'ledger';
  const courtClear = game.pillars.literacy.tier >= 3 || archivistClarity || focusLens === 'court';

  const canAffordFortify =
    game.stockpile.timber >= DISTRICT_FORTIFY_COST.timber &&
    game.stockpile.silver >= DISTRICT_FORTIFY_COST.silver;
  const canAffordFavor = game.stockpile.silver >= MINISTER_FAVOR_COST_SILVER;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* ACT IV: IRON REBIRTH PROJECTS (Unlocked Turn 49+ in 24-Year Grand Collapse Mode) */}
      {mode === 'decrees' && game.era === 'iron_rebirth' && (
        <section
          className="panel-surface rebirth-panel"
          aria-label="Act IV: Iron Rebirth Projects"
        >
          <div className="stepper-row" style={{ marginBlockEnd: '10px', flexWrap: 'wrap' }}>
            <div>
              <div className="decree-kicker" style={{ color: 'var(--verdigris-600)' }}>
                ACT IV: THE IRON REBIRTH — UPWARD RECONSTRUCTION UNLOCKED
              </div>
              <h2 className="display-font" style={{ fontSize: '1.1rem' }}>
                Forge a New Civilization From the Ash
              </h2>
            </div>
            <span className="chain-pill" style={{ background: 'var(--verdigris-600)' }}>
              {game.rebirthProjectsCompleted.length}/{REBIRTH_PROJECTS.length} Complete
            </span>
          </div>

          <div className="district-grid">
            {REBIRTH_PROJECTS.map((proj) => {
              const done = game.rebirthProjectsCompleted.includes(proj.id);
              const missingIron = Boolean(proj.requiresIron && game.ironStage === 'none');
              const affordable =
                game.stockpile.silver >= proj.costSilver &&
                game.stockpile.timber >= proj.costTimber;
              return (
                <article key={proj.id} className="district-card" data-status={done ? 'fortified' : 'intact'}>
                  <div>
                    <div className="decree-kicker" style={{ color: 'var(--verdigris-600)' }}>
                      {proj.costSilver} SILVER • {proj.costTimber} TIMBER
                    </div>
                    <h3 className="display-font" style={{ fontSize: '0.94rem', marginBlock: '4px' }}>
                      {proj.title}
                    </h3>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {proj.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    id={`btn-rebirth-${proj.id}`}
                    className={done ? 'btn-subtle' : 'btn-primary-cta'}
                    disabled={done || missingIron || !affordable}
                    onClick={() =>
                      dispatch({ type: 'ENACT_REBIRTH_PROJECT', projectId: proj.id })
                    }
                  >
                    {done
                      ? '✓ Completed'
                      : missingIron
                        ? 'Requires Bloomery Iron'
                        : !affordable
                          ? 'Insufficient Stockpile'
                          : 'Begin Rebirth Project'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 5 CITADEL DISTRICTS */}
      <section className="panel-surface" aria-label="Citadel Districts">
        <div className="stepper-row" style={{ marginBlockEnd: '10px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h2 className="panel-title">Citadel Districts (5 Quarters)</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {mode === 'map'
                ? `Fortify districts (${DISTRICT_FORTIFY_COST.timber} Timber, ${DISTRICT_FORTIFY_COST.silver} Silver) for lasting passive bonuses and minister loyalty.`
                : 'Cannibalize standing districts for desperate emergency salvage—permanently weakening their output and angering their minister.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <span className="status-chip" data-status="fortified">
              {Object.values(game.districts).filter((d) => d.status === 'fortified').length} FORTIFIED
            </span>
            <span className="status-chip" data-status="intact">
              {Object.values(game.districts).filter((d) => d.status === 'intact').length} STANDING
            </span>
            {Object.values(game.districts).some((d) => d.status === 'cannibalized' || d.status === 'ruined') && (
              <span className="status-chip" data-status="cannibalized">
                {Object.values(game.districts).filter((d) => d.status === 'cannibalized' || d.status === 'ruined').length} SALVAGED
              </span>
            )}
          </div>
        </div>

        <div className="district-grid">
          {DISTRICT_ORDER.map((id) => {
            const d = game.districts[id];
            const isFortified = d.status === 'fortified';
            const isCannibalized = d.status === 'cannibalized' || d.status === 'ruined';
            const distSprite = getDistrictSprite(id, d.status);

            return (
              <article key={id} className="district-card" data-status={d.status}>
                <div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', marginBlockEnd: '6px' }}>
                    <div className="district-tile-slot" data-status={d.status} aria-hidden="true">
                      {distSprite ? (
                        <img src={distSprite} alt="" />
                      ) : (
                        <span className="display-font">{DISTRICT_SIGILS[id]}</span>
                      )}
                    </div>
                    <div style={{ flex: 1, minInlineSize: 0 }}>
                      <div className="stepper-row" style={{ marginBlockEnd: '3px' }}>
                        <span className="decree-kicker">{PILLAR_META[d.pillarId].shortName}</span>
                        <span className="status-chip" data-status={d.status}>
                          {d.status.toUpperCase()}
                        </span>
                      </div>
                      <h3 className="display-font" style={{ fontSize: '0.92rem' }}>{d.name}</h3>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', marginBlockStart: '4px' }}>
                    {d.bonusSummary}
                  </p>
                  <p style={{ fontSize: '0.76rem', color: 'var(--crimson-600)', marginBlockStart: '4px' }}>
                    {d.salvageSummary}
                  </p>
                </div>

                {mode === 'map' ? (
                  <button
                    type="button"
                    id={`btn-fortify-${id}`}
                    className="btn-subtle"
                    disabled={isFortified || isCannibalized || !canAffordFortify}
                    onClick={() => dispatch({ type: 'FORTIFY_DISTRICT', districtId: id })}
                  >
                    {isFortified
                      ? '✓ Fortified'
                      : isCannibalized
                        ? 'Stripped / Ruined'
                        : `Fortify (${DISTRICT_FORTIFY_COST.timber}T, ${DISTRICT_FORTIFY_COST.silver}S)`}
                  </button>
                ) : (
                  <button
                    type="button"
                    id={`btn-cannibalize-${id}`}
                    className={isCannibalized ? 'btn-subtle' : 'btn-seal-action'}
                    disabled={isCannibalized}
                    onClick={() => dispatch({ type: 'CANNIBALIZE_DISTRICT', districtId: id })}
                  >
                    {isCannibalized ? 'Already Cannibalized' : 'Cannibalize for Salvage'}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* 5-MINISTER LIVING ROYAL COURT */}
      <section className="panel-surface" aria-label="The Living Royal Court">
        <div className="stepper-row" style={{ marginBlockEnd: '10px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h2 className="panel-title">The Living Royal Court (5 Ministers)</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Dismantling Pillars or cannibalizing Districts angers advisors. Plotting ministers (&lt;25 loyalty) spark Palace Conspiracies.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <span className="status-chip" data-status="loyal">
              {Object.values(game.ministers).filter((m) => m.status === 'loyal').length} LOYAL
            </span>
            {Object.values(game.ministers).some((m) => m.status === 'plotting') ? (
              <span className="status-chip" data-status="plotting">
                {Object.values(game.ministers).filter((m) => m.status === 'plotting').length} PLOTTING — CONSPIRACY RISK
              </span>
            ) : (
              <span className="status-chip" data-status="intact">
                COURT ORDER STABLE
              </span>
            )}
          </div>
        </div>

        <div className="district-grid">
          {MINISTER_ORDER.map((id) => {
            const m = game.ministers[id];
            const isExiled = m.status === 'exiled';
            const portraitSprite = getMinisterSprite(id, m.status);
            const initials = m.name
              .split(/\s|-/)
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase() ?? '')
              .join('');

            return (
              <article key={id} className="minister-card" data-status={m.status}>
                <div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', alignItems: 'center', textAlign: 'center', marginBlockEnd: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '4px' }}>
                      <div className="minister-coin-frame" data-status={m.status} aria-hidden="true" style={{ inlineSize: '42px', blockSize: '42px', flexShrink: 0 }}>
                        {portraitSprite ? (
                          <img src={portraitSprite} alt="" />
                        ) : (
                          <span className="display-font">{initials}</span>
                        )}
                      </div>
                      <span className="status-chip" data-status={m.status} style={{ fontSize: '0.56rem', padding: '1px 5px', flexShrink: 0 }}>
                        {m.status.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ width: '100%', minInlineSize: 0, textAlign: 'left' }}>
                      <div className="decree-kicker" style={{ fontSize: '0.56rem', lineHeight: 1.15 }}>{m.title}</div>
                      <h3 className="display-font" style={{ fontSize: '0.86rem', lineHeight: 1.15, overflowWrap: 'anywhere' }}>{m.name}</h3>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    <strong>{m.traitName}:</strong> {m.traitDesc}
                  </div>
                  {!isExiled && (
                    <p
                      style={{
                        fontSize: '0.71rem',
                        fontStyle: 'italic',
                        color: 'var(--text-secondary)',
                        marginBlockStart: '5px',
                        lineHeight: 1.25,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      “{getMinisterReactiveBark(id, m.status, {
                        turn: game.turn,
                        stockpile: game.stockpile,
                        citadelIntegrity: game.citadelIntegrity,
                        ironStage: game.ironStage,
                      })}”
                    </p>
                  )}
                </div>

                {!isExiled && (
                  <>
                    <div>
                      <div className="stepper-row" style={{ fontSize: '0.72rem', marginBlockEnd: '3px' }}>
                        <span>Loyalty</span>
                        <span className="tabular">
                          {courtClear
                            ? `${m.loyalty}%`
                            : m.loyalty >= 65
                              ? 'Steadfast'
                              : m.loyalty >= 40
                                ? 'Restless'
                                : 'Scheming'}
                        </span>
                      </div>
                      <div className="stability-bar-track" aria-hidden="true">
                        <div
                          className="stability-bar-fill"
                          data-low={m.loyalty < 40}
                          style={{ width: `${m.loyalty}%` }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      <button
                        type="button"
                        id={`btn-favor-${id}`}
                        className="btn-subtle"
                        style={{ flex: '1 1 82px', padding: '3px 6px', fontSize: '0.62rem', minInlineSize: 0 }}
                        title={`Grant Favor (-${MINISTER_FAVOR_COST_SILVER} Silver, +24% Loyalty)`}
                        disabled={!canAffordFavor || m.loyalty >= 100}
                        onClick={() => dispatch({ type: 'GRANT_MINISTER_FAVOR', ministerId: id })}
                      >
                        Favor (-{MINISTER_FAVOR_COST_SILVER}S)
                      </button>
                      <button
                        type="button"
                        id={`btn-exile-${id}`}
                        className="btn-dismantle"
                        style={{ flex: '0 0 auto', padding: '3px 7px', fontSize: '0.62rem' }}
                        title="Exile minister (-10 Legitimacy, stops conspiracy)"
                        onClick={() => dispatch({ type: 'EXILE_MINISTER', ministerId: id })}
                      >
                        Exile
                      </button>
                    </div>

                    {m.status === 'plotting' && (() => {
                      const ev = game.courtIntrigue?.ministerEvidence?.[id] ?? 'none';
                      const noteCost = ev === 'watched' ? 12 : 25;
                      return (
                        <div className="conspiracy-hunt-strip">
                          <span className="decree-kicker" style={{ fontSize: '0.58rem' }}>
                            EVIDENCE: {ev.toUpperCase()}
                          </span>
                          <div className="conspiracy-hunt-btns">
                            <button
                              type="button"
                              id={`btn-hunt-watch-${id}`}
                              className="clay-edit-btn clay-scrape-btn"
                              disabled={ev !== 'none'}
                              title="Free: assigns a scribe to watch this minister — gathers trial proof automatically next season & cuts immediate Note cost to 12 Silver"
                              onClick={() => dispatch({ type: 'INVESTIGATE_MINISTER', ministerId: id, method: 'watch_scribe' })}
                            >
                              Watch
                            </button>
                            <button
                              type="button"
                              id={`btn-hunt-intercept-${id}`}
                              className="clay-edit-btn clay-prop-btn"
                              disabled={game.stockpile.silver < noteCost || ev === 'intercepted'}
                              title={ev === 'watched' ? 'Discounted by your watchful scribe!' : 'Immediate proof before public trial'}
                              onClick={() => dispatch({ type: 'INVESTIGATE_MINISTER', ministerId: id, method: 'intercept_note' })}
                            >
                              Note (-{noteCost}S)
                            </button>
                            <button
                              type="button"
                              id={`btn-hunt-trial-${id}`}
                              className="btn-dismantle"
                              onClick={() => dispatch({ type: 'INVESTIGATE_MINISTER', ministerId: id, method: 'public_trial' })}
                            >
                              Trial
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* ROYAL HOUSEHOLD — 3 LIVING HEIRS */}
      <section className="panel-surface" aria-label="Royal Household & Heirs">
        <div className="stepper-row" style={{ marginBlockEnd: '8px' }}>
          <div>
            <h2 className="panel-title">Royal Household &amp; Heirs (3 Bloodline Figures)</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Keep heirs in court for passive auras, deploy them to lead outer walls (+9 Defense), or pledge a marriage to stabilize an ally (1 order/season).
            </p>
          </div>
          {getVerdictStampSprite('heir_crest_royal') && (
            <img
              src={getVerdictStampSprite('heir_crest_royal')!}
              alt=""
              aria-hidden="true"
              style={{ inlineSize: '36px', blockSize: '36px', objectFit: 'contain' }}
            />
          )}
        </div>
        <div className="heir-strip-grid">
          {(game.courtIntrigue?.heirs ?? []).map((heir) => {
            const firstAlly = Object.values(game.nodes).find((n) => !n.isPlayer && n.status !== 'fallen');
            const lockedThisTurn = heir.lastAssignedTurn === game.turn;
            return (
              <article key={heir.id} className="heir-card" data-status={heir.status}>
                <div className="stepper-row">
                  <strong className="display-font" style={{ fontSize: '0.88rem' }}>{heir.name}</strong>
                  <span className="status-chip" data-status={heir.status === 'captured' ? 'plotting' : 'loyal'}>
                    {heir.status.replace(/_/g, ' ').toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--clay-baked)', fontWeight: 600 }}>{heir.title}</div>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.3 }}>{heir.auraSummary}</p>
                {heir.status !== 'captured' && (
                  <>
                    <div className="heir-actions">
                      <button
                        type="button"
                        className="btn-subtle"
                        style={{ fontSize: '0.62rem', padding: '3px 7px' }}
                        disabled={lockedThisTurn || heir.status === 'leading_wall'}
                        onClick={() => dispatch({ type: 'DEPLOY_ROYAL_HEIR', heirId: heir.id, order: 'lead_wall' })}
                      >
                        Lead Wall
                      </button>
                      {firstAlly && (
                        <button
                          type="button"
                          className="btn-subtle"
                          style={{ fontSize: '0.62rem', padding: '3px 7px' }}
                          disabled={lockedThisTurn || heir.status === 'marriage_pledge'}
                          onClick={() =>
                            dispatch({
                              type: 'DEPLOY_ROYAL_HEIR',
                              heirId: heir.id,
                              order: 'marriage_pledge',
                              targetNode: firstAlly.id,
                            })
                          }
                        >
                          Pledge ({firstAlly.name})
                        </button>
                      )}
                      {heir.status !== 'court' && (
                        <button
                          type="button"
                          className="btn-subtle"
                          style={{ fontSize: '0.62rem', padding: '3px 7px' }}
                          disabled={lockedThisTurn}
                          title={
                            heir.status === 'marriage_pledge'
                              ? 'Recalling from a marriage pact costs -12 Trust, -4 Mandate'
                              : 'Recall heir to court'
                          }
                          onClick={() => dispatch({ type: 'DEPLOY_ROYAL_HEIR', heirId: heir.id, order: 'recall_court' })}
                        >
                          Recall
                        </button>
                      )}
                    </div>
                    {lockedThisTurn && (
                      <div style={{ fontSize: '0.64rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        Orders issued this season
                      </div>
                    )}
                  </>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
