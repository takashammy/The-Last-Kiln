import { useState } from 'react';
import {
  generateSeedCode,
  KINGDOMS,
  SCENARIO_REGISTRY,
  type CampaignMode,
  type KingdomId,
  type OmenId,
} from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';
import { VIGNETTES } from '../assets/vignettes';
import { getDlcCrestSprite, getKingdomPlaqueSprite } from '../assets/assetManifest';
import { SealMedallion } from './Glyphs';

const KINGDOM_IDS: KingdomId[] = ['ugarit', 'hattusa', 'egypt', 'alashiya'];

const DLC_CREST_MAP: Record<string, string> = {
  oars_of_the_sea: 'dlc_oars_of_the_sea',
  ashes_of_the_aegean: 'dlc_ashes_of_the_aegean',
  eastern_gate: 'dlc_eastern_gate',
  phoenician_dawn: 'dlc_phoenician_dawn',
};

const OMENS: { id: OmenId; label: string; desc: string }[] = [
  {
    id: 'scribe_plague',
    label: 'Scribe Plague',
    desc: 'Begin at Literacy Tier 2 — fractured UI & pictograms from Day 1.',
  },
  {
    id: 'tin_embargo',
    label: 'Tin Embargo',
    desc: 'Eastern overland tin caravans collapse early — forcing an urgent Iron Pivot.',
  },
  {
    id: 'great_tremor',
    label: 'The Great Tremor',
    desc: 'Aegean earthquake storms strike twice as often across the Mediterranean.',
  },
  {
    id: 'historical_ugarit',
    label: 'Historical Ugarit (Ironman)',
    desc: 'Fixed historical catastrophe timeline and harsher Sea Peoples wave if Hattusa falls.',
  },
];

export function TitleScreen() {
  const hasSavedGame = useGameStore((s) => s.hasSavedGame);
  const savedGame = useGameStore((s) => s.game);
  const startNewCampaign = useGameStore((s) => s.startNewCampaign);
  const resumeSavedCampaign = useGameStore((s) => s.resumeSavedCampaign);

  const [kingdomId, setKingdomId] = useState<KingdomId>('ugarit');
  const [mode, setMode] = useState<CampaignMode>('slice_6y');
  const [seed, setSeed] = useState<string>(() => generateSeedCode(1192));
  const [omens, setOmens] = useState<OmenId[]>([]);

  const toggleOmen = (id: OmenId) => {
    setOmens((curr) => (curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id]));
  };

  const plannedExpansions = SCENARIO_REGISTRY.filter((s) => !s.available);

  return (
    <main className="title-folio">
      <header className="folio-hero-grid">
        <div>
          <div className="folio-kicker">HAVEN GAMES • LATE BRONZE AGE COLLAPSE (c. 1192–1168 BCE)</div>
          <h1 className="folio-title">THE LAST KILN</h1>
          <p style={{ maxInlineSize: '62ch', marginBlockStart: '8px', fontSize: '1.03rem', color: 'var(--text-secondary)' }}>
            A reverse-tech-tree survival strategy and epistolary crisis simulator. Copper and tin arteries snap,
            displaced Sea Peoples swell from fallen neighbors, your own Palace Archive UI erodes as scribes vanish,
            and every desperate decree is fired in clay for archaeologists 3,000 years later.
          </p>
          {hasSavedGame && savedGame.phase !== 'epilogue' && (
            <div style={{ marginBlockStart: '14px' }}>
              <button
                type="button"
                id="btn-resume-campaign"
                className="btn-primary-cta"
                onClick={resumeSavedCampaign}
              >
                Resume {KINGDOMS[savedGame.kingdomId].name} (T{savedGame.turn}/{savedGame.maxTurns})
              </button>
            </div>
          )}
        </div>

        <figure className="vignette-frame hero-vignette">
          <img
            src={VIGNETTES.kilnArchive}
            alt="Engraved Bronze Age terracotta royal baking kiln surrounded by stacked clay tablets and stone cylinder seals inside a limestone archive chamber"
          />
        </figure>
      </header>

      <section aria-label="Choose Your Bronze Age Kingdom">
        <div className="stepper-row" style={{ marginBlockEnd: '10px' }}>
          <h2 className="panel-title">1. Select Your Seat of Power</h2>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Ugarit is the signature recommended first campaign
          </span>
        </div>

        <div className="kingdom-grid">
          {KINGDOM_IDS.map((id) => {
            const k = KINGDOMS[id];
            const selected = kingdomId === id;
            const plaque = getKingdomPlaqueSprite(id);
            return (
              <button
                key={id}
                type="button"
                id={`btn-kingdom-${id}`}
                className="kingdom-card"
                aria-pressed={selected}
                onClick={() => setKingdomId(id)}
              >
                {plaque && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      paddingBlock: '2px 4px',
                      marginBlockEnd: '2px',
                    }}
                  >
                    <img
                      src={plaque}
                      alt=""
                      aria-hidden="true"
                      style={{ inlineSize: '100%', maxInlineSize: '188px', blockSize: '112px', objectFit: 'contain' }}
                    />
                  </div>
                )}
                <div className="stepper-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <SealMedallion seal={id} size={34} />
                    <strong className="display-font" style={{ fontSize: '1.06rem' }}>
                      {k.name}
                    </strong>
                  </div>
                  <span className="risk-tag">{k.difficulty}</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--clay-baked)', fontWeight: 600 }}>
                  {k.ruler} — {k.subtitle}
                </div>
                <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  <strong>Strength:</strong> {k.strengthSummary}
                </p>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                  <strong>Vulnerability:</strong> {k.vulnerabilitySummary}
                </p>
                <div
                  className="tabular"
                  style={{
                    fontSize: '0.73rem',
                    paddingBlockStart: '6px',
                    borderBlockStart: '1px solid var(--border-hairline)',
                    color: 'var(--ink-700)',
                  }}
                >
                  Pillars: Met T{k.startingPillars.metallurgy} • Lit T{k.startingPillars.literacy} • Sea T
                  {k.startingPillars.maritime} • Ag T{k.startingPillars.agriculture} • Dip T
                  {k.startingPillars.diplomacy}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section
        className="panel-surface"
        aria-label="Campaign Settings and Collapse Seed"
        style={{ padding: '18px 20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h2 className="panel-title">2. Campaign Horizon</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            <button
              type="button"
              id="btn-mode-slice"
              className="seg-btn"
              aria-pressed={mode === 'slice_6y'}
              style={{ padding: '10px 6px' }}
              onClick={() => setMode('slice_6y')}
            >
              <strong>6-Year</strong>
              <div style={{ fontSize: '0.7rem', opacity: 0.85 }}>24 Turns (~20 min)</div>
            </button>
            <button
              type="button"
              id="btn-mode-full"
              className="seg-btn"
              aria-pressed={mode === 'full_12y'}
              style={{ padding: '10px 6px' }}
              onClick={() => setMode('full_12y')}
            >
              <strong>12-Year</strong>
              <div style={{ fontSize: '0.7rem', opacity: 0.85 }}>48 Turns (~60 min)</div>
            </button>
            <button
              type="button"
              id="btn-mode-grand"
              className="seg-btn"
              aria-pressed={mode === 'grand_24y'}
              style={{ padding: '10px 6px' }}
              onClick={() => setMode('grand_24y')}
            >
              <strong>24-Year Grand</strong>
              <div style={{ fontSize: '0.7rem', opacity: 0.85 }}>96 Turns • Rebirth</div>
            </button>
          </div>

          <div style={{ marginBlockStart: '6px' }}>
            <label htmlFor="seed-input" style={{ display: 'block', fontSize: '0.8rem', marginBlockEnd: '4px', color: 'var(--text-secondary)' }}>
              Deterministic Collapse Seed (Drought, Quakes & Tin Severance):
            </label>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                id="seed-input"
                type="text"
                className="tabular"
                value={seed}
                onChange={(e) => setSeed(e.target.value.toUpperCase())}
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--surface-recessed)',
                  borderRadius: '3px',
                }}
              />
              <button
                type="button"
                className="btn-subtle"
                onClick={() => setSeed(generateSeedCode(Math.floor(Math.random() * 99999)))}
              >
                Roll Seed
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 className="panel-title">3. Omens of the Eclipse (Optional Modifiers)</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '6px' }}>
            {OMENS.map((o) => {
              const active = omens.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  id={`btn-omen-${o.id}`}
                  className="seg-btn"
                  aria-pressed={active}
                  style={{ textAlign: 'start', padding: '8px 10px' }}
                  onClick={() => toggleOmen(o.id)}
                >
                  <strong>{active ? '✓ ' : ''}{o.label}</strong>
                  <div style={{ fontSize: '0.72rem', opacity: 0.88 }}>{o.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
        <button
          type="button"
          id="btn-start-campaign"
          className="kiln-btn"
          style={{ paddingInline: '28px', paddingBlock: '12px', fontSize: '0.96rem' }}
          onClick={() => startNewCampaign({ kingdomId, mode, seed, omens })}
        >
          Open the Royal Archive as {KINGDOMS[kingdomId].name} →
        </button>
      </div>

      {/* DLC-Ready ScenarioPack Architecture Roadmap Strip */}
      <section className="panel-surface" style={{ padding: '14px 18px' }} aria-label="Planned Chronicle Expansions">
        <div className="stepper-row" style={{ marginBlockEnd: '10px', flexWrap: 'wrap' }}>
          <h2 className="panel-title">Chronicle Expansion Roadmap (ScenarioPack-Ready Engine)</h2>
          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            Export any finished campaign as a Chronicle JSON snapshot for future sequel eras
          </span>
        </div>
        <div className="expansion-strip">
          {plannedExpansions.map((exp) => {
            const crestKey = DLC_CREST_MAP[exp.id] ?? `dlc_${exp.id}`;
            const crest = getDlcCrestSprite(crestKey);
            return (
              <article key={exp.id} className="expansion-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBlockEnd: '4px' }}>
                  {crest && (
                    <img
                      src={crest}
                      alt=""
                      aria-hidden="true"
                      style={{ inlineSize: '42px', blockSize: '42px', objectFit: 'contain', flexShrink: 0 }}
                    />
                  )}
                  <div>
                    <div className="decree-kicker" style={{ color: 'var(--verdigris-600)' }}>
                      {exp.dlcBadge}
                    </div>
                    <div className="tabular" style={{ fontSize: '0.64rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Script: {exp.defaultScript.replace('_', ' ')}
                    </div>
                  </div>
                </div>
                <h3 className="display-font" style={{ fontSize: '0.88rem', marginBlock: '2px' }}>
                  {exp.title}
                </h3>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                  {exp.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
