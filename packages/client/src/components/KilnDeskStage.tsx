import { useGameStore } from '../store/gameStore';
import { SealMedallion } from './Glyphs';
import { ReliefMapCanvas } from './ReliefMapCanvas';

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

  const active =
    game.activeDispatches.find((d) => d.id === selectedDispatchId) ??
    game.activeDispatches[0] ??
    null;

  const senderNode =
    active && active.senderNode !== 'palace' ? game.nodes[active.senderNode] : null;
  const isGhostLetter = senderNode?.status === 'fallen';
  const transitAge = active ? Math.max(0, active.arrivedTurn - active.sentTurn) : 0;

  return (
    <section aria-label="Phase 1: The Kiln Desk — Incoming Clay Dispatches">
      <div className="kiln-desk-grid">
        <div>
          {active ? (
            <article
              className="clay-tablet"
              onMouseEnter={() => setHighlights(active.highlightNodes, active.highlightResources)}
              onMouseLeave={() => setHighlights([], [])}
            >
              <div className="tablet-header" style={{ flexDirection: 'column', gap: '8px' }}>
                <div className="stepper-row" style={{ inlineSize: '100%' }}>
                  <div className="decree-kicker">
                    CLAY DISPATCH • {active.mandatory ? 'MANDATORY ROYAL SEAL' : 'ARCHIVE COUNSEL'}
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

              <div className="reply-seal-list" role="group" aria-label="Reply Seal Choices">
                {active.choices.map((choice) => {
                  const chosen = active.answeredChoiceId === choice.id;
                  const locked = Boolean(active.answeredChoiceId);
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
                      <span className="reply-seal-label">
                        {chosen ? '✓ SEALED: ' : ''}
                        {choice.label}
                      </span>
                      <span className="reply-seal-stakes">{choice.stakesSummary}</span>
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
              <strong>Map Reference</strong> — Hover dispatches to highlight sender kingdoms
            </div>
            <ReliefMapCanvas interactive={false} />
          </div>
        </div>
      </div>
    </section>
  );
}
