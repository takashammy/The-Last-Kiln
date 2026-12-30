import { exportChronicleSnapshot, KINGDOMS, type EpilogueReport, type GameState } from '@last-kiln/sim';
import { getFxSprite, getVerdictStampSprite } from '../assets/assetManifest';
import { VIGNETTES } from '../assets/vignettes';
import { useGameStore } from '../store/gameStore';

function downloadExcavationPng(game: GameState, report: EpilogueReport) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const kingdom = KINGDOMS[game.kingdomId];

  // Warm limestone & museum border
  ctx.fillStyle = '#EAE2D1';
  ctx.fillRect(0, 0, 1200, 630);
  ctx.strokeStyle = '#A6772E';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 1152, 582);
  ctx.strokeStyle = 'rgba(27, 23, 20, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, 1128, 558);

  // Header band
  ctx.fillStyle = '#B54A28';
  ctx.font = '600 18px monospace';
  ctx.fillText(
    `THE LAST KILN • EXCAVATION REPORT ${report.yearExcavated} CE • ${report.trenchCode}`,
    64,
    88,
  );

  ctx.fillStyle = '#1B1714';
  ctx.font = '700 48px Georgia, serif';
  ctx.fillText(report.title, 64, 148);

  ctx.fillStyle = '#5C5145';
  ctx.font = '500 22px Georgia, serif';
  ctx.fillText(`${kingdom.name} (${kingdom.ruler}) — ${report.outcomeTier}`, 64, 188);

  // Metrics strip
  const metrics = [
    ['SEASONS', `${report.scores.turnsSurvived}/${game.maxTurns}`],
    ['ARCHIVE', `${report.scores.archiveIntegrity}%`],
    ['IRON', `${report.scores.ironProgress}%`],
    ['REFUGEES', `${report.scores.refugeesSaved}`],
    ['PILLARS T2+', `${report.scores.pillarsIntact}/5`],
  ];
  metrics.forEach(([label, val], idx) => {
    const x = 64 + idx * 218;
    ctx.fillStyle = '#DDD2BC';
    ctx.fillRect(x, 224, 198, 86);
    ctx.strokeStyle = '#A6772E';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, 224, 198, 86);

    ctx.fillStyle = '#5C5145';
    ctx.font = '600 14px monospace';
    ctx.fillText(label!, x + 16, 254);

    ctx.fillStyle = '#1B1714';
    ctx.font = '700 30px monospace';
    ctx.fillText(val!, x + 16, 294);
  });

  // Up to 2 excavated tablet quotes
  ctx.fillStyle = '#352D26';
  ctx.font = '600 16px monospace';
  ctx.fillText(`RECOVERED CLAY TABLETS • SEED ${game.seedProfile.seed}`, 64, 358);

  report.tablets.slice(0, 2).forEach((t, idx) => {
    const y = 378 + idx * 102;
    ctx.fillStyle = t.damaged ? '#D7BFA0' : '#E6D5B8';
    ctx.fillRect(64, y, 1072, 86);
    ctx.strokeStyle = '#A9895E';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(64, y, 1072, 86);

    ctx.fillStyle = '#B54A28';
    ctx.font = '700 14px monospace';
    ctx.fillText(
      `TABLET #${idx + 1} • ${t.yearBce} BCE (${t.season.toUpperCase()}) • ${t.damaged ? 'FRACTURED' : 'INTACT'} — ${t.headline}`,
      84,
      y + 28,
    );

    ctx.fillStyle = '#1B1714';
    ctx.font = 'italic 18px Georgia, serif';
    const snippet = t.quote.length > 108 ? `${t.quote.slice(0, 105)}...` : t.quote;
    ctx.fillText(`“${snippet}”`, 84, y + 60);
  });

  ctx.fillStyle = '#7A6D5E';
  ctx.font = '500 14px monospace';
  ctx.fillText('HAVEN GAMES • THE LAST KILN: BRONZE AGE COLLAPSE ARCHIVE', 64, 582);

  const link = document.createElement('a');
  link.download = `the-last-kiln-excavation-${game.seedProfile.seed.toLowerCase()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function downloadChronicleJson(game: GameState) {
  const snapshot = exportChronicleSnapshot(game);
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `the-last-kiln-chronicle-${game.seedProfile.seed.toLowerCase()}.json`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

export function EpilogueView() {
  const game = useGameStore((s) => s.game);
  const returnToTitle = useGameStore((s) => s.returnToTitle);

  const report = game.epilogue;
  if (!report) return null;
  const kingdom = KINGDOMS[game.kingdomId];

  const endingVignettes: Record<EpilogueReport['endingId'], { src: string; alt: string }> = {
    iron_dawn: {
      src: VIGNETTES.ironDawn,
      alt: 'Carved relief of a smith pulling a glowing iron blade from a stone bloomery furnace at sunrise',
    },
    exodus_fleet: {
      src: VIGNETTES.exodusFleet,
      alt: 'Carved relief of four cedar ark ships sailing from a burning coastal harbor carrying archive chests',
    },
    new_peoples: {
      src: VIGNETTES.newPeoples,
      alt: 'Carved relief of a Bronze Age king and feathered-headdress Sea Peoples envoy clasping hands beside a stone gate',
    },
    hollow_fortress: {
      src: VIGNETTES.hollowFortress,
      alt: 'Carved relief of a sealed hilltop citadel above an empty, ship-less Mediterranean sea',
    },
    kiln_baked_silence: {
      src: VIGNETTES.kilnArchive,
      alt: 'Excavated Bronze Age royal kiln chamber with recovered clay tablets',
    },
  };
  const vignette = endingVignettes[report.endingId];

  return (
    <main className="epilogue-dossier">
      <header className="folio-hero-grid">
        <div>
          <div className="folio-kicker">
            ARCHAEOLOGICAL EXCAVATION REPORT • {report.yearExcavated} CE • {report.trenchCode}
          </div>
          <h1 className="folio-title">{report.title}</h1>
          <div style={{ fontSize: '1.05rem', color: 'var(--clay-baked)', fontWeight: 600, marginBlockStart: '4px' }}>
            {report.outcomeTier}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBlockStart: '14px' }}>
            <button
              type="button"
              id="btn-download-png-card"
              className="btn-seal-action"
              onClick={() => downloadExcavationPng(game, report)}
            >
              Download Excavation Card (PNG)
            </button>
            <button
              type="button"
              id="btn-export-chronicle-json"
              className="btn-subtle"
              onClick={() => downloadChronicleJson(game)}
            >
              Export Chronicle Snapshot (DLC JSON)
            </button>
            <button type="button" id="btn-new-chronicle" className="btn-primary-cta" onClick={returnToTitle}>
              Begin Another Dynasty
            </button>
          </div>
        </div>
        <figure className="vignette-frame hero-vignette">
          <img src={vignette.src} alt={vignette.alt} />
        </figure>
      </header>

      <section className="panel-surface" style={{ padding: '20px 24px' }}>
        {report.museumVerdict && (
          <div className="museum-verdict-banner" data-verdict={report.museumVerdict.id}>
            {(() => {
              const stampSrc = getVerdictStampSprite(
                report.museumVerdict.id === 'imperial_myth'
                  ? 'stamp_verdict_myth'
                  : report.museumVerdict.id === 'gouged_archive'
                    ? 'stamp_verdict_gouged'
                    : 'stamp_verdict_honest',
              );
              return stampSrc ? (
                <img src={stampSrc} alt="" aria-hidden="true" className="verdict-stamp-img" />
              ) : null;
            })()}
            <div className="museum-verdict-copy">
              <div className="decree-kicker" style={{ marginBlockEnd: '2px' }}>
                1929 MUSEUM VERDICT — {report.museumVerdict.stampLabel}
              </div>
              <h2 className="display-font" style={{ fontSize: '1.22rem', marginBlockEnd: '4px' }}>
                {report.museumVerdict.title}
              </h2>
              <p style={{ fontSize: '0.94rem', lineHeight: 1.5 }}>{report.museumVerdict.summary}</p>
              <div className="museum-verdict-tallies tabular">
                <span>Truth Ratio: <strong>{Math.round(report.museumVerdict.truthRatio * 100)}%</strong></span>
                <span>Scraped: <strong>{report.museumVerdict.scrapedCount}</strong></span>
                <span>Gilded Myth: <strong>{report.museumVerdict.propagandaCount}</strong></span>
              </div>
            </div>
          </div>
        )}

        <h2 className="panel-title" style={{ marginBlockEnd: '8px' }}>
          Curator’s Field Summary — {kingdom.name} (Seed {game.seedProfile.seed})
        </h2>
        <p style={{ fontSize: '1.04rem', lineHeight: 1.6 }}>{report.curatorSummary}</p>

        {report.archaeologistNotes && report.archaeologistNotes.length > 0 && (
          <div className="epilogue-field-notes">
            <h3 className="decree-kicker" style={{ marginBlockEnd: '6px' }}>
              EXCAVATED STRATUM NOTES — DIRECT EVIDENCE OF YOUR REIGN
            </h3>
            <ul className="epilogue-notes-list">
              {report.archaeologistNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '10px',
            marginBlockStart: '16px',
          }}
        >
          <div className="meter-pill" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '10px' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Seasons Endured</span>
            <strong className="tabular" style={{ fontSize: '1.25rem' }}>
              {report.scores.turnsSurvived} / {game.maxTurns}
            </strong>
          </div>
          <div className="meter-pill" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '10px' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Archive Integrity</span>
            <strong className="tabular" style={{ fontSize: '1.25rem' }}>
              {report.scores.archiveIntegrity}%
            </strong>
          </div>
          <div className="meter-pill" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '10px' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Bloomery Iron</span>
            <strong className="tabular" style={{ fontSize: '1.25rem' }}>
              {report.scores.ironProgress}%
            </strong>
          </div>
          <div className="meter-pill" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '10px' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Refugees Saved</span>
            <strong className="tabular" style={{ fontSize: '1.25rem' }}>
              {report.scores.refugeesSaved}
            </strong>
          </div>
          <div className="meter-pill" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '10px' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Pillars Intact (T2+)</span>
            <strong className="tabular" style={{ fontSize: '1.25rem' }}>
              {report.scores.pillarsIntact} / 5
            </strong>
          </div>
        </div>
      </section>

      <section aria-label="Excavated Clay Tablets From the Royal Oven">
        <h2 className="panel-title" style={{ marginBlockEnd: '10px' }}>
          Catalogued Clay Tablets Recovered From the Royal Kiln ({report.tablets.length})
        </h2>
        <div className="excavated-tablet-grid">
          {report.tablets.map((t, i) => {
            const rev = t.revisionMode ?? 'truth';
            return (
              <article key={i} className="excavated-tablet" data-damaged={t.damaged} data-revision={rev}>
                {rev === 'scraped' && getFxSprite('fx_clay_gouge') && (
                  <img
                    src={getFxSprite('fx_clay_gouge')!}
                    alt=""
                    aria-hidden="true"
                    className="clay-gouge-overlay"
                  />
                )}
                <div className="stepper-row">
                  <span className="decree-kicker">
                    TABLET #{i + 1} • {t.yearBce} BCE ({t.season.toUpperCase()})
                    {rev === 'scraped' && <span className="gouged-clay-badge">GOUGED</span>}
                    {rev === 'propaganda' && <span className="gilded-myth-badge">PROPAGANDA</span>}
                  </span>
                  <span className="tabular" style={{ fontSize: '0.68rem', color: 'var(--ink-500)' }}>
                    {t.damaged ? `FRACTURED (Lit T${t.literacyTierAtFiring})` : `INTACT (Lit T${t.literacyTierAtFiring})`}
                  </span>
                </div>
                <h3 className="display-font" style={{ fontSize: '0.96rem' }}>
                  {t.headline}
                </h3>
                <p style={{ fontSize: '0.9rem', fontStyle: 'italic', lineHeight: 1.5 }}>
                  “{t.quote}”
                </p>
                {t.originalQuote && rev !== 'truth' && (
                  <p className="tablet-buried-truth">
                    Under raking light, traces remain of the earlier draft: “{t.originalQuote}”
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
