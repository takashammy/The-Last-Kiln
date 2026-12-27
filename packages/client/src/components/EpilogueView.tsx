import { KINGDOMS } from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';

export function EpilogueView() {
  const game = useGameStore((s) => s.game);
  const returnToTitle = useGameStore((s) => s.returnToTitle);

  const report = game.epilogue;
  if (!report) return null;
  const kingdom = KINGDOMS[game.kingdomId];

  return (
    <main className="epilogue-dossier">
      <header className="folio-hero">
        <div>
          <div className="folio-kicker">
            ARCHAEOLOGICAL EXCAVATION REPORT • {report.yearExcavated} CE • {report.trenchCode}
          </div>
          <h1 className="folio-title">{report.title}</h1>
          <div style={{ fontSize: '1.05rem', color: 'var(--clay-baked)', fontWeight: 600, marginBlockStart: '4px' }}>
            {report.outcomeTier}
          </div>
        </div>
        <button type="button" id="btn-new-chronicle" className="btn-primary-cta" onClick={returnToTitle}>
          Begin Another Dynasty
        </button>
      </header>

      <section className="panel-surface" style={{ padding: '20px 24px' }}>
        <h2 className="panel-title" style={{ marginBlockEnd: '8px' }}>
          Curator’s Field Summary — {kingdom.name} (Seed {game.seedProfile.seed})
        </h2>
        <p style={{ fontSize: '1.06rem', lineHeight: 1.65 }}>{report.curatorSummary}</p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '10px',
            marginBlockStart: '18px',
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
          {report.tablets.map((t, i) => (
            <article key={i} className="excavated-tablet" data-damaged={t.damaged}>
              <div className="stepper-row">
                <span className="decree-kicker">
                  TABLET #{i + 1} • {t.yearBce} BCE ({t.season.toUpperCase()})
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
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
