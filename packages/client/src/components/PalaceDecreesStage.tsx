import { useEffect, useRef, useState } from 'react';
import {
  computeTurnForecast,
  formatDynastySealName,
  PALACE_DECREES,
  PILLAR_META,
  SEAL_AUTHORITY_MOTIFS,
  SEAL_CRAFT_MOTIFS,
  SEAL_LEGACY_MOTIFS,
  type CustomSealConfig,
  type ResourceId,
} from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';
import { getUiSprite, getVerdictStampSprite } from '../assets/assetManifest';
import { CourtAndDistrictsPanel } from './CourtAndDistrictsPanel';

const HOLD_DURATION_MS = 460;

function CylinderSealButton({
  id,
  disabled,
  signed,
  label,
  fastMode,
  onSeal,
}: {
  id: string;
  disabled: boolean;
  signed: boolean;
  label: string;
  fastMode: boolean;
  onSeal: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const sealedRef = useRef(false);
  const kingdomId = useGameStore((s) => s.game.kingdomId);
  const rollerKey =
    kingdomId === 'hattusa'
      ? 'roller_obsidian'
      : kingdomId === 'egypt'
        ? 'roller_bronze'
        : kingdomId === 'alashiya'
          ? 'roller_terracotta'
          : 'roller_lapis';
  const rollerSprite = getUiSprite(rollerKey);

  const cancelHold = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setProgress(0);
  };

  useEffect(() => () => cancelHold(), []);

  const beginHold = () => {
    if (disabled || signed) return;
    if (fastMode || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onSeal();
      return;
    }
    sealedRef.current = false;
    startRef.current = performance.now();
    const step = (now: number) => {
      const pct = Math.min(1, (now - startRef.current) / HOLD_DURATION_MS);
      setProgress(pct);
      if (pct >= 1) {
        rafRef.current = null;
        if (!sealedRef.current) {
          sealedRef.current = true;
          setProgress(0);
          onSeal();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  return (
    <button
      type="button"
      id={id}
      className={signed ? 'btn-subtle seal-roll-btn' : 'btn-seal-action seal-roll-btn'}
      data-rolling={progress > 0 ? 'true' : 'false'}
      data-signed={signed ? 'true' : 'false'}
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.button === 0) beginHold();
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        // Native keyboard accessibility: Enter/Space triggers seal directly
        if ((e.key === 'Enter' || e.key === ' ') && !disabled && !signed) {
          e.preventDefault();
          onSeal();
        }
      }}
    >
      {!signed && progress > 0 && (
        <span
          className="seal-roll-fill"
          style={{ transform: `scaleX(${progress})` }}
          aria-hidden="true"
        />
      )}
      <span className="seal-roll-label" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
        {!signed && rollerSprite && (
          <img
            src={rollerSprite}
            alt=""
            aria-hidden="true"
            style={{
              inlineSize: '28px',
              blockSize: '18px',
              objectFit: 'contain',
              transform: progress > 0 ? `translateX(${progress * 10}px) rotate(${progress * 360}deg)` : undefined,
            }}
          />
        )}
        {progress > 0 ? 'Rolling Cylinder Seal Into Clay...' : label}
      </span>
    </button>
  );
}

export function PalaceDecreesStage() {
  const game = useGameStore((s) => s.game);
  const dispatch = useGameStore((s) => s.dispatch);
  const openDismantleModal = useGameStore((s) => s.openDismantleModal);
  const [fastSealMode, setFastSealMode] = useState(false);
  const [subTab, setSubTab] = useState<'decrees' | 'court'>('decrees');
  const [recarveOpen, setRecarveOpen] = useState(false);
  const [draftSeal, setDraftSeal] = useState<CustomSealConfig>(game.customSeal);

  const forecast = computeTurnForecast(game);
  const hasPlotting = Object.values(game.ministers).some((m) => m.status === 'plotting');
  const isRebirth = game.era === 'iron_rebirth';
  const visibleDecrees = PALACE_DECREES.filter(
    (d) => !d.kingdomOnly || d.kingdomOnly.includes(game.kingdomId),
  );

  return (
    <section aria-label="Phase 3: Palace Decrees & Reverse-Tech Triage" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div className="subtab-bar" role="tablist" aria-label="Phase 3 Views">
        <button
          type="button"
          id="btn-p3-tab-decrees"
          role="tab"
          aria-selected={subTab === 'decrees'}
          className="subtab-btn"
          onClick={() => setSubTab('decrees')}
        >
          Palace Decrees ({visibleDecrees.length})
        </button>
        <button
          type="button"
          id="btn-p3-tab-court"
          role="tab"
          aria-selected={subTab === 'court'}
          className="subtab-btn"
          onClick={() => setSubTab('court')}
        >
          {isRebirth ? 'Iron Rebirth, Salvage & Court' : 'District Salvage & Royal Court'}
          {(hasPlotting || isRebirth) && <span className="alert-dot" aria-label="Action available" />}
        </button>
        {game.kingdomId === 'egypt' && (
          <span
            id="badge-nile-ambush-p3"
            className="meter-pill tabular"
            style={{
              marginInlineStart: 'auto',
              borderColor:
                game.kingdomState.nileAmbushCharges > 0 ? 'var(--bronze-600)' : 'var(--border-hairline)',
              color:
                game.kingdomState.nileAmbushCharges > 0 ? 'var(--bronze-700, #6f4c16)' : 'var(--text-muted)',
              fontSize: '0.72rem',
            }}
          >
            Nile Ambush: <strong>{game.kingdomState.nileAmbushCharges}/2 Armed</strong>
          </span>
        )}
      </div>

      {subTab === 'court' ? (
        <CourtAndDistrictsPanel mode="decrees" />
      ) : (
        <>
          {(game.writingScript !== 'alphabet' &&
            (game.pillars.literacy.tier <= 3 || game.turn >= 8)) && (
            <div className="script-reform-banner">
              <div>
                <div className="decree-kicker" style={{ color: '#245848' }}>
                  RADICAL LITERACY GAMBLE • BIRTH OF THE ALPHABET
                </div>
                <strong className="display-font" style={{ fontSize: '0.96rem' }}>
                  Enact the 22-Letter Coastal Alphabet
                </strong>
                <div style={{ fontSize: '0.76rem', color: 'var(--ink-700)' }}>
                  Permanently halts Literacy decay &amp; restores Tier 4 clarity — angers priests (-25 Archivist Loyalty, -14 Mandate) and sparks a Throne Room Clash.
                </div>
              </div>
              <button
                type="button"
                id="btn-enact-script-reform"
                className="btn-primary-cta"
                onClick={() => dispatch({ type: 'ENACT_SCRIPT_REFORM' })}
              >
                Adopt 22-Letter Alphabet
              </button>
            </div>
          )}

          {!game.rituals?.sealRecarvedInEra && (
            <div className="script-reform-banner">
              <div>
                <div className="decree-kicker" style={{ color: 'var(--bronze-700, #6f4c16)' }}>
                  ROYAL SEAL BENCH • ONCE PER ERA
                </div>
                <strong className="display-font" style={{ fontSize: '0.94rem' }}>
                  Current Cylinder Seal: {formatDynastySealName(game.customSeal)}
                </strong>
                <div style={{ fontSize: '0.74rem', color: 'var(--ink-700)' }}>
                  Commission the royal stone-cutter to engrave fresh dynasty bonuses for this era.
                </div>
              </div>
              <button
                type="button"
                id="btn-open-recarve-seal"
                className="btn-subtle"
                onClick={() => {
                  setDraftSeal({ ...game.customSeal });
                  setRecarveOpen(true);
                }}
              >
                Recarve Seal (1×/Era)
              </button>
            </div>
          )}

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

      <div className="decrees-hall-wrap">
        <div className="stepper-row decrees-hall-header">
          <div>
            <h2 className="panel-title">Emergency Palace Decrees ({visibleDecrees.length})</h2>
            <p className="decrees-hall-sub">
              {fastSealMode
                ? 'Click any seal to enact immediately and bake its words into clay for archaeologists 3,000 years later.'
                : 'Press & hold (0.5s) to roll your Royal Cylinder Seal across wet clay—no undo once impressed.'}
            </p>
          </div>
          <div style={{ display: 'inline-flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              id="btn-fast-seal-toggle"
              className="btn-subtle"
              aria-pressed={fastSealMode}
              onClick={() => setFastSealMode((f) => !f)}
            >
              {fastSealMode ? '✓ Fast Click Seal' : 'Hold-to-Roll Seal'}
            </button>
            <button
              type="button"
              id="btn-return-to-map"
              className="btn-subtle"
              disabled={game.signedDecreesThisTurn.length > 0}
              title={
                game.signedDecreesThisTurn.length > 0
                  ? 'Map allocations are locked for this season once a Royal Cylinder Seal is rolled'
                  : 'Return to Phase 2 to adjust trade shipments or foundry allocations'
              }
              onClick={() => dispatch({ type: 'RETURN_TO_RELIEF_MAP' })}
            >
              {game.signedDecreesThisTurn.length > 0 ? 'Map Locked (Sealed)' : '← Adjust Map'}
            </button>
          </div>
        </div>

        <div className="decree-grid">
          {visibleDecrees.map((d) => {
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
            const buttonLabel = signedThisTurn
              ? '✓ Sealed in Clay'
              : alreadyUsedOnce
                ? 'Already Enacted'
                : missingPillar
                  ? `Needs ${PILLAR_META[d.requiresPillar!.id].shortName} T${d.requiresPillar!.minTier}+`
                  : unaffordable
                    ? 'Low Stockpile'
                    : fastSealMode
                      ? 'Stamp Seal'
                      : 'Hold to Roll Seal';

            const isSignature = Boolean(d.kingdomOnly);
            return (
              <article
                key={d.id}
                className="decree-card"
                data-signed={signedThisTurn}
                data-signature={isSignature ? 'true' : 'false'}
                data-used={signedThisTurn || alreadyUsedOnce ? 'true' : 'false'}
              >
                <div>
                  <div
                    className="decree-kicker"
                    style={isSignature ? { color: 'var(--bronze-700, #7c5416)' } : undefined}
                  >
                    {d.inscription}
                  </div>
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
                  <CylinderSealButton
                    id={`btn-decree-${d.id}`}
                    disabled={disabled}
                    signed={signedThisTurn}
                    label={buttonLabel}
                    fastMode={fastSealMode}
                    onSeal={() => dispatch({ type: 'ENACT_DECREE', decreeId: d.id })}
                  />
                </div>
              </article>
            );
          })}
        </div>
      </div>
        </>
      )}

      {recarveOpen && (
        <div
          className="envoy-modal-backdrop"
          style={{ zIndex: 90, pointerEvents: 'auto' }}
          role="dialog"
          aria-modal="true"
          aria-label="Recarve Royal Cylinder Seal"
        >
          <div className="envoy-modal-card" style={{ maxInlineSize: '740px' }}>
            <div className="stepper-row">
              <div>
                <div className="decree-kicker">ROYAL STONE-CUTTER • ONCE PER ERA</div>
                <h2 className="display-font" style={{ fontSize: '1.2rem' }}>
                  Recarve Your Cylinder Seal
                </h2>
              </div>
              <button
                type="button"
                className="intercept-wheel-close"
                aria-label="Close seal carver"
                onClick={() => setRecarveOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="seal-carver-grid">
              <div className="seal-band-col">
                <span className="decree-kicker" style={{ color: '#e2a45a' }}>AUTHORITY BAND</span>
                {SEAL_AUTHORITY_MOTIFS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    id={`btn-recarve-auth-${m.id}`}
                    className="seal-motif-btn"
                    aria-pressed={draftSeal.authority === m.id}
                    onClick={() => setDraftSeal((s) => ({ ...s, authority: m.id }))}
                  >
                    {getVerdictStampSprite(m.sprite) && <img src={getVerdictStampSprite(m.sprite)!} alt="" />}
                    <span><strong>{m.label}</strong><br /><span style={{ opacity: 0.85 }}>{m.bonus}</span></span>
                  </button>
                ))}
              </div>
              <div className="seal-band-col">
                <span className="decree-kicker" style={{ color: '#e2a45a' }}>CRAFT &amp; TRADE BAND</span>
                {SEAL_CRAFT_MOTIFS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    id={`btn-recarve-craft-${m.id}`}
                    className="seal-motif-btn"
                    aria-pressed={draftSeal.craft === m.id}
                    onClick={() => setDraftSeal((s) => ({ ...s, craft: m.id }))}
                  >
                    {getVerdictStampSprite(m.sprite) && <img src={getVerdictStampSprite(m.sprite)!} alt="" />}
                    <span><strong>{m.label}</strong><br /><span style={{ opacity: 0.85 }}>{m.bonus}</span></span>
                  </button>
                ))}
              </div>
              <div className="seal-band-col">
                <span className="decree-kicker" style={{ color: '#e2a45a' }}>LEGACY BAND</span>
                {SEAL_LEGACY_MOTIFS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    id={`btn-recarve-legacy-${m.id}`}
                    className="seal-motif-btn"
                    aria-pressed={draftSeal.legacy === m.id}
                    onClick={() => setDraftSeal((s) => ({ ...s, legacy: m.id }))}
                  >
                    {getVerdictStampSprite(m.sprite) && <img src={getVerdictStampSprite(m.sprite)!} alt="" />}
                    <span><strong>{m.label}</strong><br /><span style={{ opacity: 0.85 }}>{m.bonus}</span></span>
                  </button>
                ))}
              </div>
            </div>
            <div className="stepper-row" style={{ marginBlockStart: '8px' }}>
              <span style={{ fontSize: '0.74rem', color: 'var(--ink-700)' }}>
                Preview: <strong>{formatDynastySealName(draftSeal)}</strong>
              </span>
              <button
                type="button"
                id="btn-confirm-recarve-seal"
                className="btn-primary-cta"
                onClick={() => {
                  dispatch({ type: 'RECARVE_CYLINDER_SEAL', seal: draftSeal });
                  setRecarveOpen(false);
                }}
              >
                Engrave New Seal
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
