import { useEffect, useState } from 'react';
import {
  evaluateCounterOfferReception,
  getCounterOfferCost,
  type CounterOfferCondition,
  type CounterOfferQuantity,
  type CounterOfferSubstitute,
} from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';
import { getEventSprite, getFxSprite, getUiSprite } from '../assets/assetManifest';
import { SealMedallion } from './Glyphs';
import { ReliefMapCanvas } from './ReliefMapCanvas';

function resolveDispatchHeaderSprite(
  seal: string,
  chainTag: string | undefined,
  highlightResources: readonly string[],
): string | null {
  const tag = (chainTag ?? '').toLowerCase();
  if (tag.includes('quake') || tag.includes('tremor')) return getEventSprite('dsp_quake_header');
  if (tag.includes('iron') || tag.includes('foundry') || seal === 'foundry') return getEventSprite('dsp_iron_header');
  if (tag.includes('court') || tag.includes('conspiracy') || seal === 'scribe') return getEventSprite('dsp_court_header');
  if (seal === 'sea_peoples' || tag.includes('fleet') || tag.includes('sea')) return getEventSprite('dsp_fleet_header');
  if (highlightResources.includes('tin') || highlightResources.includes('copper')) return getEventSprite('dsp_tin_header');
  if (highlightResources.includes('grain')) return getEventSprite('dsp_grain_header');
  return getEventSprite('dsp_court_header');
}

function renderEmphasizedProse(body: string) {
  const parts = body.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((chunk, i) => {
    if (chunk.startsWith('**') && chunk.endsWith('**')) {
      return <strong key={i}>{chunk.slice(2, -2)}</strong>;
    }
    return <span key={i}>{chunk}</span>;
  });
}

export function KilnDeskStage() {
  const game = useGameStore((s) => s.game);
  const selectedDispatchId = useGameStore((s) => s.selectedDispatchId);
  const setSelectedDispatch = useGameStore((s) => s.setSelectedDispatch);
  const setHighlights = useGameStore((s) => s.setHighlights);
  const dispatch = useGameStore((s) => s.dispatch);

  const [peekMap, setPeekMap] = useState(false);
  const [bargainOpen, setBargainOpen] = useState(false);
  const [bargainQty, setBargainQty] = useState<CounterOfferQuantity>('half');
  const [bargainSub, setBargainSub] = useState<CounterOfferSubstitute>('none');
  const [bargainCond, setBargainCond] = useState<CounterOfferCondition>('none');

  // Press Space or M (when not inside a button/input) to Peek Relief Map
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInteractive =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLButtonElement;
      if (!isInteractive && (e.key === 'm' || e.key === 'M' || e.code === 'Space')) {
        if (e.code === 'Space') e.preventDefault();
        setPeekMap((p) => !p);
      }
      if (e.key === 'Escape' && peekMap) {
        setPeekMap(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [peekMap]);

  const active =
    game.activeDispatches.find((d) => d.id === selectedDispatchId) ??
    game.activeDispatches[0] ??
    null;

  const senderNode =
    active && active.senderNode !== 'palace' ? game.nodes[active.senderNode] : null;
  const isGhostLetter = senderNode?.status === 'fallen';
  const transitAge = active ? Math.max(0, active.arrivedTurn - active.sentTurn) : 0;
  const literacyTier = game.pillars.literacy.tier;
  const headerRelief = active
    ? resolveDispatchHeaderSprite(active.seal, active.chainTag, active.highlightResources)
    : null;
  const wearState =
    isGhostLetter || literacyTier <= 1
      ? 'charred'
      : literacyTier === 2
        ? 'chipped'
        : 'intact';
  const crackWeb = isGhostLetter || literacyTier <= 2 ? getFxSprite('fx_crack_web') : null;

  return (
    <section aria-label="Phase 1: The Kiln Desk — Incoming Clay Dispatches" className="kiln-desk-stage">
      <div className="stepper-row kiln-desk-topbar">
        <div className="kiln-desk-caption">
          Read incoming cuneiform dispatches &amp; impress your reply seal before allocating shipments.
        </div>
        <button
          type="button"
          id="btn-peek-map"
          className="btn-subtle"
          aria-pressed={peekMap}
          onClick={() => setPeekMap((p) => !p)}
        >
          {peekMap ? '← Return to Tablet' : 'Peek Map (Space / M)'}
        </button>
      </div>

      {peekMap ? (
        <div className="carved-map-inset" style={{ padding: '8px' }}>
          <ReliefMapCanvas interactive={false} cropMapOnly={true} />
        </div>
      ) : (
        <div className="kiln-desk-grid">
          <div>
            {active ? (
              <article
                className="clay-tablet"
                data-wear={wearState}
                onMouseEnter={() => setHighlights(active.highlightNodes, active.highlightResources)}
                onMouseLeave={() => setHighlights([], [])}
              >
                {crackWeb && (
                  <img
                    src={crackWeb}
                    alt=""
                    aria-hidden="true"
                    className="decay-crack-layer"
                    style={{ opacity: isGhostLetter || literacyTier <= 1 ? 0.3 : 0.16 }}
                  />
                )}
                {headerRelief && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginBlockEnd: '-4px', position: 'relative', zIndex: 1 }}>
                    <img
                      src={headerRelief}
                      alt=""
                      aria-hidden="true"
                      style={{ inlineSize: '100%', maxInlineSize: '360px', blockSize: '64px', objectFit: 'contain' }}
                    />
                  </div>
                )}
                <div className="tablet-header" style={{ flexDirection: 'column', gap: '8px', position: 'relative', zIndex: 1 }}>
                  <div className="stepper-row" style={{ inlineSize: '100%' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <div className="decree-kicker">
                        CLAY DISPATCH • {active.mandatory ? 'MANDATORY ROYAL SEAL' : 'ARCHIVE COUNSEL'}
                      </div>
                      {active.chainTag && <span className="chain-pill">{active.chainTag}</span>}
                    </div>
                    <span className="transit-badge" data-ghost={isGhostLetter}>
                      {isGhostLetter
                        ? 'SENDER FALLEN • GHOST TABLET'
                        : transitAge === 0
                          ? 'Delivered This Season'
                          : `${transitAge} Season${transitAge > 1 ? 's' : ''} in Transit`}
                    </span>
                  </div>

                  <div className="tablet-sender">
                    <SealMedallion seal={active.seal} size={46} />
                    <div>
                      <h2 className="tablet-title">{active.title}</h2>
                      <div className="tablet-meta">
                        From <strong>{active.senderName}</strong> — {active.senderTitle}
                      </div>
                    </div>
                  </div>
                </div>

                <p className="tablet-prose" style={{ position: 'relative', zIndex: 1 }}>
                  {renderEmphasizedProse(active.body)}
                </p>

                {active.oralRumorNote && (
                  <div className="oral-rumor-strip" role="note" style={{ position: 'relative', zIndex: 1 }}>
                    <strong>ORAL RUMOR (LITERACY T{game.pillars.literacy.tier}):</strong> {active.oralRumorNote}
                  </div>
                )}

                {game.pillars.literacy.tier <= 3 && (
                  <div className="scribe-lens-bar" style={{ position: 'relative', zIndex: 1 }}>
                    <span className="decree-kicker">SCRIBE FOCUS LENS:</span>
                    {(
                      [
                        { id: 'ledger', label: 'Vault Ledger', icon: 'icon_lens_ledger', tip: 'Sharpens exact Storehouse resource counts and projections.' },
                        { id: 'charts', label: 'Harbor Charts', icon: 'icon_lens_charts', tip: 'Reveals exact sea-lane piracy risk percentages.' },
                        { id: 'court', label: 'Court Dossiers', icon: 'icon_lens_court', tip: 'Sharpens exact Walls, Mandate, and Minister Loyalty figures.' },
                      ] as const
                    ).map((lens) => (
                      <button
                        key={lens.id}
                        type="button"
                        id={`btn-lens-${lens.id}`}
                        className="lens-chip-btn"
                        aria-pressed={game.courtIntrigue?.scribeFocusLens === lens.id}
                        title={lens.tip}
                        onClick={() => dispatch({ type: 'SET_SCRIBE_FOCUS_LENS', lens: lens.id })}
                      >
                        {getUiSprite(lens.icon) && (
                          <img src={getUiSprite(lens.icon)!} alt="" aria-hidden="true" style={{ inlineSize: '16px', blockSize: '16px' }} />
                        )}
                        {lens.label}
                      </button>
                    ))}
                  </div>
                )}

                {(() => {
                  const pair = game.courtIntrigue?.witnessPairs?.find((w) => w.dispatchId === active.id);
                  if (!pair) return null;
                  return (
                    <div className="witness-cross-box" style={{ position: 'relative', zIndex: 1 }}>
                      <div className="decree-kicker" style={{ marginBlockEnd: '4px' }}>
                        CONFLICTING WITNESSES — CROSS-EXAMINE
                      </div>
                      <div className="witness-pair-grid">
                        <button
                          type="button"
                          id="btn-witness-a"
                          className="witness-card-btn"
                          disabled={Boolean(pair.resolved)}
                          data-picked={pair.resolved === 'a'}
                          onClick={() => dispatch({ type: 'CROSS_EXAMINE_WITNESS', dispatchId: active.id, pick: 'a' })}
                        >
                          <strong>{pair.witnessA.name}</strong>
                          <span className="witness-voucher">Vouched by {game.ministers[pair.witnessA.voucher]?.name}</span>
                          <em>“{pair.witnessA.claim}”</em>
                        </button>
                        <button
                          type="button"
                          id="btn-witness-b"
                          className="witness-card-btn"
                          disabled={Boolean(pair.resolved)}
                          data-picked={pair.resolved === 'b'}
                          onClick={() => dispatch({ type: 'CROSS_EXAMINE_WITNESS', dispatchId: active.id, pick: 'b' })}
                        >
                          <strong>{pair.witnessB.name}</strong>
                          <span className="witness-voucher">Vouched by {game.ministers[pair.witnessB.voucher]?.name}</span>
                          <em>“{pair.witnessB.claim}”</em>
                        </button>
                      </div>
                    </div>
                  );
                })()}

                <div className="reply-seal-list" role="group" aria-label="Reply Seal Choices" style={{ position: 'relative', zIndex: 1 }}>
                  {active.choices.map((choice) => {
                    const chosen = active.answeredChoiceId === choice.id;
                    const locked = Boolean(active.answeredChoiceId);
                    const waxKey = `wax_${choice.tone}_${chosen ? 'pressed' : 'rest'}`;
                    const waxSprite = getUiSprite(waxKey) ?? getUiSprite(`wax_note_${chosen ? 'pressed' : 'rest'}`);
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        id={`btn-dispatch-choice-${choice.id}`}
                        className="reply-seal-btn"
                        data-tone={choice.tone}
                        data-chosen={chosen}
                        disabled={locked}
                        onClick={() =>
                          dispatch({
                            type: 'ANSWER_DISPATCH',
                            dispatchId: active.id,
                            choiceId: choice.id,
                          })
                        }
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                          {waxSprite && (
                            <img
                              src={waxSprite}
                              alt=""
                              aria-hidden="true"
                              style={{ inlineSize: '32px', blockSize: '32px', objectFit: 'contain', flexShrink: 0 }}
                            />
                          )}
                          <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span className="reply-seal-label">
                              {chosen ? '✓ SEALED: ' : ''}
                              {choice.label}
                            </span>
                            <span className="reply-seal-stakes">{choice.stakesSummary}</span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {!active.answeredChoiceId && active.senderNode !== 'palace' && (() => {
                  const preview = evaluateCounterOfferReception(
                    game,
                    active.id,
                    bargainQty,
                    bargainSub,
                    bargainCond,
                  );
                  const cost = getCounterOfferCost(bargainQty, bargainSub);
                  const canAfford = game.stockpile[cost.resource] >= cost.amount;
                  const resLabel = cost.resource.charAt(0).toUpperCase() + cost.resource.slice(1);
                  return (
                    <div className="bargain-wrap" style={{ position: 'relative', zIndex: 1 }}>
                      <button
                        type="button"
                        id="btn-toggle-bargain"
                        className="btn-subtle bargain-toggle-btn"
                        aria-expanded={bargainOpen}
                        onClick={() => setBargainOpen((o) => !o)}
                      >
                        {bargainOpen ? 'Hide Counter-Offer ▲' : 'Press Counter-Offer (3 Dials) ▼'}
                      </button>

                      {bargainOpen && (
                        <div className="bargain-strip" id="panel-bargain-strip">
                          <div className="bargain-strip-head">
                            <span className="decree-kicker">ENVOY COUNTER-OFFER</span>
                            <span className="reception-pill" data-rating={preview.rating} id="badge-reception">
                              {preview.rating.toUpperCase()} • {preview.acceptChance}%
                            </span>
                          </div>
                          <div className="bargain-dials">
                            <label className="bargain-dial">
                              <span>Quantity</span>
                              <select
                                className="carved-select"
                                value={bargainQty}
                                onChange={(e) => setBargainQty(e.target.value as CounterOfferQuantity)}
                              >
                                <option value="full">Full Measure</option>
                                <option value="half">Half Measure</option>
                              </select>
                            </label>
                            <label className="bargain-dial">
                              <span>Substitute</span>
                              <select
                                className="carved-select"
                                value={bargainSub}
                                onChange={(e) => setBargainSub(e.target.value as CounterOfferSubstitute)}
                              >
                                <option value="none">Silver (28)</option>
                                <option value="copper">Copper (14)</option>
                                <option value="timber">Timber (24)</option>
                                <option value="bronze">Bronze (8)</option>
                              </select>
                            </label>
                            <label className="bargain-dial">
                              <span>Condition</span>
                              <select
                                className="carved-select"
                                value={bargainCond}
                                onChange={(e) => setBargainCond(e.target.value as CounterOfferCondition)}
                              >
                                <option value="none">No Condition</option>
                                <option value="tin_road">Demand +4 Tin</option>
                                <option value="naval_escort">Naval Escort (+6W)</option>
                                <option value="royal_pledge">Royal Oath (+8T)</option>
                              </select>
                            </label>
                          </div>
                          <div className="bargain-strip-foot">
                            <span style={{ fontSize: '0.72rem', color: canAfford ? 'var(--ink-700)' : '#8c2e24', fontWeight: canAfford ? 400 : 600 }}>
                              {canAfford
                                ? `${preview.summary} (Costs ${cost.amount} ${resLabel})`
                                : `Insufficient storehouse — need ${cost.amount} ${resLabel}.`}
                            </span>
                            <button
                              type="button"
                              id="btn-submit-counter-offer"
                              className="clay-edit-btn clay-prop-btn"
                              disabled={!canAfford}
                              onClick={() => {
                                if (!canAfford) return;
                                dispatch({
                                  type: 'SUBMIT_COUNTER_OFFER',
                                  dispatchId: active.id,
                                  quantityMode: bargainQty,
                                  substitute: bargainSub,
                                  condition: bargainCond,
                                });
                                setBargainOpen(false);
                              }}
                            >
                              {canAfford ? `Seal (-${cost.amount} ${resLabel})` : `Need ${cost.amount} ${resLabel}`}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </article>
            ) : (
              <div className="panel-surface" style={{ padding: '24px' }}>
                No dispatches arrived this season. Proceed to the Relief Map.
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="panel-surface felt-tray-panel">
              <div className="panel-header">
                <h2 className="panel-title">Courier Basket ({game.activeDispatches.length})</h2>
                <span className="tabular" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {game.activeDispatches.filter((d) => d.answeredChoiceId).length}/
                  {game.activeDispatches.length} Sealed
                </span>
              </div>
              <div className="dispatch-inbox-list">
                {game.activeDispatches.map((d) => {
                  const isSelected = active?.id === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      className="dispatch-tab-btn"
                      data-active={isSelected}
                      onClick={() => setSelectedDispatch(d.id)}
                      onMouseEnter={() => setHighlights(d.highlightNodes, d.highlightResources)}
                      onMouseLeave={() => setHighlights([], [])}
                    >
                      <SealMedallion seal={d.seal} size={30} />
                      <div style={{ flex: 1, minInlineSize: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{d.title}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {d.senderName} • {d.answeredChoiceId ? 'Sealed ✓' : d.mandatory ? 'Awaiting Seal' : 'Optional'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="carved-map-inset">
              <div className="map-inset-caption">
                <strong>Mediterranean Relief</strong> — Hover dispatches or cities
              </div>
              <ReliefMapCanvas interactive={false} cropMapOnly={true} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
