import { useState } from 'react';
import { formatDynastySealName, MUSEUM_CURIOSITIES } from '@last-kiln/sim';
import { getUiSprite, getVerdictStampSprite } from '../assets/assetManifest';
import { loadMetaArchive, type DynastyArchiveEntry } from '../store/metaArchive';

export function MuseumWingView({ onClose }: { onClose: () => void }) {
  const meta = loadMetaArchive();
  const [selectedDynasty, setSelectedDynasty] = useState<DynastyArchiveEntry | null>(
    meta.dynasties[0] ?? null,
  );
  const plaqueImg = getUiSprite('museum_wing_plaque');

  return (
    <main className="museum-wing-stage" aria-label="Permanent Royal Museum Wing">
      <header className="museum-wing-header" style={plaqueImg ? { backgroundImage: `linear-gradient(180deg, rgb(247 238 218 / 0.88) 0%, rgb(228 212 182 / 0.92) 100%), url(${plaqueImg})` } : undefined}>
        <div>
          <div className="folio-kicker">1929 ARCHAEOLOGICAL EXHIBITION • PERMANENT ARCHIVE</div>
          <h1 className="display-font" style={{ fontSize: '1.75rem', color: '#24180c' }}>
            The Royal Museum Wing
          </h1>
          <p style={{ fontSize: '0.88rem', color: '#4d3c28' }}>
            {meta.dynasties.length} archived reign{meta.dynasties.length === 1 ? '' : 's'} •{' '}
            {meta.unlockedCuriosities.length}/{MUSEUM_CURIOSITIES.length} curiosities unlocked
          </p>
        </div>
        <button type="button" id="btn-close-museum" className="kiln-btn" onClick={onClose}>
          ← Return to Title
        </button>
      </header>

      <section className="museum-section-card">
        <h2 className="panel-title" style={{ marginBlockEnd: '8px' }}>
          Hall of Dynasties ({meta.dynasties.length})
        </h2>
        {meta.dynasties.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: 'var(--ink-700)', fontStyle: 'italic' }}>
            No completed reigns yet. Finish any campaign or 8-turn Flashpoint Scenario to raise its pedestal here.
          </p>
        ) : (
          <div className="dynasty-pedestal-grid">
            {meta.dynasties.map((d) => {
              const stampKey =
                d.verdictId === 'imperial_myth'
                  ? 'stamp_verdict_myth'
                  : d.verdictId === 'gouged_archive'
                    ? 'stamp_verdict_gouged'
                    : 'stamp_verdict_honest';
              const stamp = getVerdictStampSprite(stampKey);
              return (
                <button
                  key={d.id}
                  type="button"
                  className="dynasty-pedestal-card"
                  aria-pressed={selectedDynasty?.id === d.id}
                  onClick={() => setSelectedDynasty(d)}
                >
                  {stamp && <img src={stamp} alt="" className="pedestal-stamp-img" />}
                  <div style={{ textAlign: 'left' }}>
                    <div className="decree-kicker">{d.kingdomName} • {d.turnsSurvived}/{d.maxTurns}T</div>
                    <strong className="display-font" style={{ fontSize: '0.88rem' }}>{d.endingTitle}</strong>
                    <div style={{ fontSize: '0.72rem', color: 'var(--ink-700)' }}>{d.verdictTitle}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {selectedDynasty && (
          <article className="dynasty-detail-box">
            <div className="stepper-row">
              <strong className="display-font" style={{ fontSize: '1rem' }}>
                {selectedDynasty.kingdomName} — {selectedDynasty.ruler} ({selectedDynasty.endingTitle})
              </strong>
              <span className="tabular" style={{ fontSize: '0.72rem', color: 'var(--ink-600)' }}>
                Seal: {formatDynastySealName(selectedDynasty.customSeal)}
              </span>
            </div>
            {selectedDynasty.tablets.slice(0, 3).map((t, i) => (
              <p key={i} style={{ fontSize: '0.78rem', fontStyle: 'italic', color: 'var(--ink-800)' }}>
                <strong>{t.headline}:</strong> “{t.quote}”
              </p>
            ))}
          </article>
        )}
      </section>

      <section className="museum-section-card">
        <h2 className="panel-title" style={{ marginBlockEnd: '8px' }}>
          Curiosities Display Case ({meta.unlockedCuriosities.length}/{MUSEUM_CURIOSITIES.length})
        </h2>
        <div className="curiosity-grid">
          {MUSEUM_CURIOSITIES.map((cur) => {
            const unlocked = meta.unlockedCuriosities.includes(cur.id);
            return (
              <article key={cur.id} className="curiosity-card" data-unlocked={unlocked}>
                <div className="stepper-row">
                  <strong className="display-font" style={{ fontSize: '0.84rem' }}>{cur.title}</strong>
                  <span className="status-chip" data-status={unlocked ? 'loyal' : 'intact'}>
                    {unlocked ? 'ON DISPLAY' : 'LOCKED'}
                  </span>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--clay-baked)', fontWeight: 600 }}>
                  {cur.requirement}
                </div>
                <p style={{ fontSize: '0.74rem', color: 'var(--ink-700)', lineHeight: 1.32 }}>
                  {unlocked ? cur.curatorNote : 'Complete this historical milestone in any reign to uncover the relic.'}
                </p>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
