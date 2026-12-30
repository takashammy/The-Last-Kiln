import { useState } from 'react';
import { PALACE_DECREES } from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';
import { VIGNETTES } from '../assets/vignettes';
import { getEventSprite, getFxSprite, getStanceSprite } from '../assets/assetManifest';
import { soundEngine } from '../audio/soundscape';
import { ReliefMapCanvas } from './ReliefMapCanvas';

const PRESERVATION_BY_LIT: Record<number, { pct: number; label: string }> = {
  4: { pct: 100, label: 'Master Scribes — 100% Intact Firing' },
  3: { pct: 85, label: 'Strained Scribes — 85% Legible Firing' },
  2: { pct: 60, label: 'Fractured Archive — 60% Risk of Cracks' },
  1: { pct: 30, label: 'Oral Memory — 30% Calcined Survival' },
};

export function ReckoningStage() {
  const game = useGameStore((s) => s.game);
  const dispatch = useGameStore((s) => s.dispatch);
  const [firingKiln, setFiringKiln] = useState(false);
  const [coalsStoked, setCoalsStoked] = useState(false);
  const clayGougeSprite = getFxSprite('fx_clay_gouge');

  const crisis = game.activeCrisis;
  const readyToFireKiln = !crisis || Boolean(crisis.resolvedStanceId);
  const litTier = game.pillars.literacy.tier;
  const preservation = PRESERVATION_BY_LIT[litTier] ?? PRESERVATION_BY_LIT[4]!;

  // Editable wet-clay tablets created THIS turn (can be scraped or turned into gilded propaganda before firing)
  const currentTurnTablets = game.firedTablets
    .map((tablet, tabletIndex) => ({ tablet, tabletIndex }))
    .filter(({ tablet }) => tablet.turn === game.turn);

  // Build wet-clay queue fallback summary when no firedTablets exist yet this turn
  const wetQueue: { tag: string; title: string }[] = [];
  for (const d of game.activeDispatches) {
    if (d.answeredChoiceId) {
      const opt = d.choices.find((o) => o.id === d.answeredChoiceId);
      wetQueue.push({
        tag: 'DISPATCH SEAL',
        title: `${d.title}${opt ? ` — ${opt.label}` : ''}`,
      });
    }
  }
  for (const decId of game.signedDecreesThisTurn) {
    const dec = PALACE_DECREES.find((item) => item.id === decId);
    wetQueue.push({
      tag: 'PALACE DECREE',
      title: dec ? dec.title : decId.replace(/_/g, ' '),
    });
  }
  if (crisis && crisis.resolvedStanceId) {
    const chosen = crisis.stances.find((s) => s.id === crisis.resolvedStanceId);
    wetQueue.push({
      tag: 'CRISIS VERDICT',
      title: `${crisis.title}${chosen ? ` — ${chosen.label}` : ''}`,
    });
  }

  const triggerStokeCoals = () => {
    soundEngine.playHearthStoke();
    setCoalsStoked(true);
    window.setTimeout(() => setCoalsStoked(false), 950);
  };

  const triggerKilnFiring = () => {
    if (!readyToFireKiln || firingKiln) return;
    setFiringKiln(true);
    window.setTimeout(() => {
      dispatch({ type: 'FIRE_KILN' });
      setFiringKiln(false);
    }, 520);
  };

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
          : crisis.kind === 'drought_spike'
            ? 'Cracked dry fields and empty clay grain amphorae beneath a scorching Bronze Age sun'
            : 'Royal archive chamber dimly lit by embers during a palace conspiracy';

  return (
    <section
      aria-label="Phase 4: Season's Reckoning & Firing the Royal Kiln"
      className="reckoning-stage"
      data-firing={firingKiln ? 'true' : 'false'}
    >
      {crisis ? (
        <article className="crisis-banner">
          <div className="crisis-header-grid">
            <div>
              <div className="decree-kicker" style={{ color: '#f4a27e' }}>
                {crisis.act === 2 ? 'ACT II — INNER RECKONING' : 'ACT I — FIRST SHOCK'} •{' '}
                {crisis.kind.replace(/_/g, ' ').toUpperCase()}
              </div>
              {crisis.act === 2 && crisis.act1ChoiceLabel && (
                <div style={{ fontSize: '0.76rem', color: '#e9c890', marginBlockStart: '2px' }}>
                  Following Act I: <strong>{crisis.act1ChoiceLabel}</strong>
                </div>
              )}
              <h2 className="display-font" style={{ fontSize: '1.3rem', marginBlock: '4px', color: '#fff3dc' }}>
                {crisis.title}
              </h2>
              <p style={{ fontSize: '0.92rem', lineHeight: 1.5, color: '#eadcc6' }}>{crisis.description}</p>
            </div>
            <figure className="vignette-frame crisis-vignette">
              <img src={vignetteSrc} alt={vignetteAlt} />
            </figure>
          </div>

          {crisis.resolvedStanceId ? (
            <div className="reckoning-outcome-box">
              <strong className="display-font" style={{ fontSize: '0.84rem', color: 'var(--clay-baked)' }}>
                RECKONING OUTCOME
              </strong>
              <p style={{ marginBlockStart: '4px', fontSize: '0.92rem' }}>{crisis.outcomeText}</p>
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
                          style={{ inlineSize: '32px', blockSize: '32px', objectFit: 'contain' }}
                        />
                      )}
                    </div>
                    <strong className="display-font" style={{ fontSize: '0.86rem' }}>
                      {st.label}
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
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
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.48 }}>
              No storm or armada reached your inner gate this season. Revise any wet clay tablets below before firing
              the Royal Kiln to bake them into permanent history.
            </p>
          </div>
          <figure className="vignette-frame quiet-vignette">
            <img src={vignetteSrc} alt={vignetteAlt} />
          </figure>
        </div>
      )}

      <div className="reckoning-lower-grid">
        <div
          className={`kiln-chamber-card${firingKiln ? ' kiln-oven-sliding' : ''}`}
          data-firing={firingKiln ? 'true' : 'false'}
          data-stoked={coalsStoked ? 'true' : 'false'}
        >
          <div className="stepper-row">
            <h3 className="panel-title" style={{ color: '#f7e6c6' }}>
              Royal Kiln Chamber — Wet Clay Queue ({currentTurnTablets.length || wetQueue.length})
            </h3>
            <span className="tabular kiln-preservation-pill" data-low={litTier <= 2 ? 'true' : 'false'}>
              {preservation.label}
            </span>
          </div>

          <ul className="wet-clay-queue">
            {currentTurnTablets.length > 0 ? (
              currentTurnTablets.slice(-5).map(({ tablet, tabletIndex }) => {
                const rev = tablet.revisionMode ?? 'truth';
                const alreadyEdited = rev !== 'truth';
                return (
                  <li key={tabletIndex} className="wet-clay-slip" data-revision={rev}>
                    {rev === 'scraped' && clayGougeSprite && (
                      <img src={clayGougeSprite} alt="" aria-hidden="true" className="clay-gouge-overlay" />
                    )}
                    <div className="wet-clay-main">
                      <span className="wet-clay-tag">
                        {tablet.category.toUpperCase()}
                        {rev === 'propaganda' && (
                          <span className="gilded-myth-badge">GILDED MYTH</span>
                        )}
                        {rev === 'scraped' && (
                          <span className="gouged-clay-badge">SCRAPED</span>
                        )}
                      </span>
                      <span className="wet-clay-title">{tablet.headline}</span>
                      <span className="wet-clay-quote">“{tablet.quote}”</span>
                    </div>
                    {!alreadyEdited && !firingKiln && (
                      <div className="wet-clay-actions" role="group" aria-label="Revise wet clay tablet">
                        <button
                          type="button"
                          id={`btn-revise-scrape-${tabletIndex}`}
                          className="clay-edit-btn clay-scrape-btn"
                          title="Physically scrape away the original text (+6 Mandate, leaves raking-light gouge marks)"
                          onClick={() =>
                            dispatch({
                              type: 'REVISE_WET_TABLET',
                              tabletIndex,
                              mode: 'scraped',
                            })
                          }
                        >
                          Scrape (+6 Mandate)
                        </button>
                        <button
                          type="button"
                          id={`btn-revise-prop-${tabletIndex}`}
                          className="clay-edit-btn clay-prop-btn"
                          disabled={game.stockpile.silver < 15}
                          title="Rewrite as a triumph hymn (+10 Mandate, -15 Silver; risks backfire on breach)"
                          onClick={() =>
                            dispatch({
                              type: 'REVISE_WET_TABLET',
                              tabletIndex,
                              mode: 'propaganda',
                            })
                          }
                        >
                          Propaganda (+10, -15S)
                        </button>
                      </div>
                    )}
                  </li>
                );
              })
            ) : wetQueue.length > 0 ? (
              wetQueue.slice(0, 5).map((item, idx) => (
                <li key={idx} className="wet-clay-slip" data-revision="truth">
                  <div className="wet-clay-main">
                    <span className="wet-clay-tag">{item.tag}</span>
                    <span className="wet-clay-title">{item.title}</span>
                  </div>
                </li>
              ))
            ) : (
              <li className="wet-clay-slip" data-revision="truth">
                <div className="wet-clay-main">
                  <span className="wet-clay-tag">SEASON LEDGER</span>
                  <span className="wet-clay-title">Standard seasonal tribute &amp; maritime tally ready for baking.</span>
                </div>
              </li>
            )}
          </ul>

          <div className="kiln-chamber-footer">
            <span className="kiln-chamber-note">
              {firingKiln
                ? 'Embers surging — sliding tablets into the oven...'
                : readyToFireKiln
                  ? 'Edit wet clay while it is soft. Once fired, it endures 3,000 years.'
                  : 'Choose a tactical crisis stance above before firing the oven.'}
            </span>
            <div className="kiln-ember-row">
              <button
                type="button"
                id="btn-stoke-kiln-coals"
                className="kiln-coals-btn"
                data-stoked={coalsStoked ? 'true' : 'false'}
                onClick={triggerStokeCoals}
                title="Fan the cedar charcoal embers before baking"
              >
                {coalsStoked ? 'Embers Blazing!' : 'Stoke Kiln Coals'}
              </button>
              <button
                type="button"
                id="btn-chamber-fire-kiln"
                className="kiln-btn"
                disabled={!readyToFireKiln || firingKiln}
                onClick={triggerKilnFiring}
              >
                {firingKiln ? 'Baking Tablets...' : 'Fire the Royal Kiln →'}
              </button>
            </div>
          </div>
        </div>

        <div className="panel-surface reckoning-chronicle-card">
          <h3 className="panel-title">Recent Chronicle</h3>
          <ul className="reckoning-chronicle-list">
            {game.turnEventsLog.slice(-5).reverse().map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <div className="reckoning-mini-map">
            <ReliefMapCanvas interactive={false} />
          </div>
        </div>
      </div>
    </section>
  );
}
