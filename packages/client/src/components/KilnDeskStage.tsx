import { useEffect, useState } from 'react';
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

  // Hold Space (when not inside a button/input) or click button to Peek Relief Map
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'm' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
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
  const tabletWear = getUiSprite(
    isGhostLetter || literacyTier <= 1
      ? 'tablet_charred'
      : literacyTier === 2
        ? 'tablet_chipped'
        : 'tablet_intact',
  );
  const crackWeb = isGhostLetter || literacyTier <= 2 ? getFxSprite('fx_crack_web') : null;

  return (
    <section aria-label="Phase 1: The Kiln Desk — Incoming Clay Dispatches">
      <div className="stepper-row" style={{ marginBlockEnd: '10px' }}>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          Read incoming cuneiform dispatches & impress your reply seal before allocating shipments.
        </div>
        <button
          type="button"
          id="btn-peek-map"
          className="btn-subtle"
          aria-pressed={peekMap}
          onClick={() => setPeekMap((p) => !p)}
        >
          {peekMap ? '← Return to Clay Tablet' : 'Peek Full Relief Map (M)'}
        </button>
      </div>

      {peekMap ? (
        <div className="panel-surface" style={{ padding: '10px' }}>
          <ReliefMapCanvas interactive={false} />
        </div>
      ) : (
        <div className="kiln-desk-grid">
          <div>
            {active ? (
              <article
                className="clay-tablet"
                style={{ overflow: 'hidden' }}
                onMouseEnter={() => setHighlights(active.highlightNodes, active.highlightResources)}
                onMouseLeave={() => setHighlights([], [])}
              >
                {tabletWear && (
                  <img
                    src={tabletWear}
                    alt=""
                    aria-hidden="true"
                    className="decay-texture-layer"
                    style={{ opacity: isGhostLetter || literacyTier <= 1 ? 0.24 : literacyTier === 2 ? 0.16 : 0.08 }}
                  />
                )}
                {crackWeb && (
                  <img
                    src={crackWeb}
                    alt=""
                    aria-hidden="true"
                    className="decay-crack-layer"
                    style={{ opacity: isGhostLetter || literacyTier <= 1 ? 0.34 : 0.18 }}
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
                <div className="tablet-header" style={{ flexDirection: 'column', gap: '8px' }}>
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
                    <SealMedallion seal={active.seal} size={44} />
                    <div>
                      <h2 className="tablet-title">{active.title}</h2>
                      <div className="tablet-meta">
                        From <strong>{active.senderName}</strong> — {active.senderTitle}
                      </div>
                    </div>
                  </div>
                </div>

                <p className="tablet-prose">{renderEmphasizedProse(active.body)}</p>

                {active.oralRumorNote && (
                  <div className="oral-rumor-strip" role="note">
                    <strong>ORAL RUMOR (LITERACY T{game.pillars.literacy.tier}):</strong> {active.oralRumorNote}
                  </div>
                )}

                <div className="reply-seal-list" role="group" aria-label="Reply Seal Choices">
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
                              style={{ inlineSize: '30px', blockSize: '30px', objectFit: 'contain', flexShrink: 0 }}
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
              </article>
            ) : (
              <div className="panel-surface" style={{ padding: '24px' }}>
                No dispatches arrived this season. Proceed to the Relief Map.
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="panel-surface">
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

            <div className="panel-surface" style={{ padding: '8px' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBlockEnd: '6px', paddingInline: '4px' }}>
                <strong>Map Reference</strong> — Hover dispatches or map nodes to inspect
              </div>
              <ReliefMapCanvas interactive={false} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
