import { useState } from 'react';
import {
  DEFAULT_CUSTOM_SEAL,
  FLASHPOINT_SCENARIOS,
  generateSeedCode,
  KINGDOMS,
  SCENARIO_REGISTRY,
  SEAL_AUTHORITY_MOTIFS,
  SEAL_CRAFT_MOTIFS,
  SEAL_LEGACY_MOTIFS,
  type CampaignMode,
  type CustomSealConfig,
  type KingdomId,
  type OmenId,
} from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';
import {
  getDlcCrestSprite,
  getKingdomPlaqueSprite,
  getVerdictStampSprite,
} from '../assets/assetManifest';
import { loadMetaArchive, setGhostEchoesEnabled } from '../store/metaArchive';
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
  const openMuseumWing = useGameStore((s) => s.openMuseumWing);

  const [kingdomId, setKingdomId] = useState<KingdomId>('ugarit');
  const [mode, setMode] = useState<CampaignMode>('slice_6y');
  const [seed, setSeed] = useState<string>(() => generateSeedCode(1192));
  const [omens, setOmens] = useState<OmenId[]>([]);
  const [customSeal, setCustomSeal] = useState<CustomSealConfig>({ ...DEFAULT_CUSTOM_SEAL });
  const [meta, setMeta] = useState(() => loadMetaArchive());

  const toggleOmen = (id: OmenId) => {
    setOmens((curr) => (curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id]));
  };

  const plannedExpansions = SCENARIO_REGISTRY.filter((s) => !s.available);

  return (
    <main className="title-folio">
      <header className="folio-hero-bar">
        <div className="folio-hero-title-col">
          <div className="folio-kicker">HAVEN GAMES • LATE BRONZE AGE COLLAPSE (c. 1192–1168 BCE)</div>
          <h1 className="folio-title">THE LAST KILN</h1>
        </div>
        <p className="folio-lead">
          Dismantle a Bronze Age palace piece by piece to survive the collapse. Trade arteries snap, Sea Peoples swell
          from fallen neighbors, your Archive interface erodes as scribes vanish, and every decree bakes in clay for
          archaeologists 3,000 years later.
        </p>
        <div className="folio-hero-actions">
          {hasSavedGame && savedGame.phase !== 'epilogue' && (
            <button
              type="button"
              id="btn-resume-campaign"
              className="btn-primary-cta"
              onClick={resumeSavedCampaign}
            >
              Resume {KINGDOMS[savedGame.kingdomId].name} (T{savedGame.turn}/{savedGame.maxTurns})
            </button>
          )}
          <button
            type="button"
            id="btn-start-campaign"
            className="kiln-btn"
            onClick={() => startNewCampaign({ kingdomId, mode, seed, omens, customSeal })}
          >
            Begin Reign as {KINGDOMS[kingdomId].name} →
          </button>
          <button
            type="button"
            id="btn-open-museum"
            className="btn-subtle"
            onClick={openMuseumWing}
          >
            Enter Royal Museum Wing
          </button>
          {meta.dynasties.length > 0 && (
            <label className="ghost-echo-toggle">
              <input
                type="checkbox"
                id="chk-ghost-echoes"
                checked={meta.ghostEchoesEnabled}
                onChange={(e) => setMeta(setGhostEchoesEnabled(e.target.checked))}
              />
              <span>Carry Past Dynasty Echoes ({meta.dynasties.length})</span>
            </label>
          )}
        </div>
      </header>

      <section aria-label="Choose Your Bronze Age Kingdom">
        <div className="stepper-row" style={{ marginBlockEnd: '6px' }}>
          <h2 className="panel-title">1. Select Your Seat of Power</h2>
          <span className="folio-hint">Ugarit is the signature recommended first campaign</span>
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
                  <div className="kingdom-plaque-wrap">
                    <img src={plaque} alt="" aria-hidden="true" className="kingdom-plaque-img" />
                  </div>
                )}
                <div className="kingdom-head-row">
                  <div className="kingdom-name-wrap">
                    <SealMedallion seal={id} size={28} />
                    <strong className="display-font kingdom-name-text">{k.name}</strong>
                  </div>
                  <span className="risk-tag">{k.difficulty}</span>
                </div>
                <div className="kingdom-ruler-line">
                  {k.ruler} — {k.subtitle}
                </div>
                <p className="kingdom-desc">
                  <strong>Strength:</strong> {k.strengthSummary}
                </p>
                <p className="kingdom-desc kingdom-vuln">
                  <strong>Vulnerability:</strong> {k.vulnerabilitySummary}
                </p>
                <div className="tabular kingdom-pillars-line">
                  Met T{k.startingPillars.metallurgy} • Lit T{k.startingPillars.literacy} • Sea T
                  {k.startingPillars.maritime} • Ag T{k.startingPillars.agriculture} • Dip T
                  {k.startingPillars.diplomacy}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section
        className="title-setup-band"
        aria-label="Campaign Settings and Collapse Seed"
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

      <section className="flashpoint-strip-section" aria-label="Short Flashpoint Scenarios">
        <div className="stepper-row">
          <strong className="display-font" style={{ fontSize: '0.88rem', color: '#f3e4c4' }}>
            Flashpoint Scenarios (Quick 8–12 Turn Challenges)
          </strong>
          <span className="disclosure-hint">Instant high-tension historical crises</span>
        </div>
        <div className="flashpoint-grid">
          {FLASHPOINT_SCENARIOS.map((fp) => (
            <button
              key={fp.id}
              type="button"
              id={`btn-fp-${fp.id}`}
              className="flashpoint-card-btn"
              onClick={() =>
                startNewCampaign({
                  kingdomId: fp.kingdomId,
                  mode: 'slice_6y',
                  seed: `FP-${fp.id.toUpperCase()}`,
                  omens: [],
                  customSeal,
                  flashpointId: fp.id,
                })
              }
            >
              <div className="flashpoint-card-head">
                {getVerdictStampSprite(fp.sprite) && (
                  <img src={getVerdictStampSprite(fp.sprite)!} alt="" />
                )}
                <div>
                  <div style={{ fontSize: '0.62rem', color: '#e2a45a', fontWeight: 700 }}>{fp.subtitle}</div>
                  <strong className="display-font" style={{ fontSize: '0.8rem' }}>{fp.title}</strong>
                </div>
              </div>
              <span style={{ fontSize: '0.68rem', color: '#dfd0b4', lineHeight: 1.28 }}>{fp.description}</span>
            </button>
          ))}
        </div>
      </section>

      <details className="seal-carver-disclosure" open>
        <summary>
          <span>4. Carve Your Royal Cylinder Seal (3 Bands • Passive Dynasty Bonuses)</span>
          <span className="disclosure-hint">Click to toggle ▾</span>
        </summary>
        <div className="seal-carver-grid">
          <div className="seal-band-col">
            <span className="decree-kicker" style={{ color: '#e2a45a' }}>AUTHORITY BAND</span>
            {SEAL_AUTHORITY_MOTIFS.map((m) => (
              <button
                key={m.id}
                type="button"
                id={`btn-seal-auth-${m.id}`}
                className="seal-motif-btn"
                aria-pressed={customSeal.authority === m.id}
                onClick={() => setCustomSeal((s) => ({ ...s, authority: m.id }))}
              >
                {getVerdictStampSprite(m.sprite) && <img src={getVerdictStampSprite(m.sprite)!} alt="" />}
                <span><strong>{m.label}</strong><br /><span style={{ opacity: 0.8 }}>{m.bonus}</span></span>
              </button>
            ))}
          </div>
          <div className="seal-band-col">
            <span className="decree-kicker" style={{ color: '#e2a45a' }}>CRAFT &amp; TRADE BAND</span>
            {SEAL_CRAFT_MOTIFS.map((m) => (
              <button
                key={m.id}
                type="button"
                id={`btn-seal-craft-${m.id}`}
                className="seal-motif-btn"
                aria-pressed={customSeal.craft === m.id}
                onClick={() => setCustomSeal((s) => ({ ...s, craft: m.id }))}
              >
                {getVerdictStampSprite(m.sprite) && <img src={getVerdictStampSprite(m.sprite)!} alt="" />}
                <span><strong>{m.label}</strong><br /><span style={{ opacity: 0.8 }}>{m.bonus}</span></span>
              </button>
            ))}
          </div>
          <div className="seal-band-col">
            <span className="decree-kicker" style={{ color: '#e2a45a' }}>LEGACY BAND</span>
            {SEAL_LEGACY_MOTIFS.map((m) => (
              <button
                key={m.id}
                type="button"
                id={`btn-seal-legacy-${m.id}`}
                className="seal-motif-btn"
                aria-pressed={customSeal.legacy === m.id}
                onClick={() => setCustomSeal((s) => ({ ...s, legacy: m.id }))}
              >
                {getVerdictStampSprite(m.sprite) && <img src={getVerdictStampSprite(m.sprite)!} alt="" />}
                <span><strong>{m.label}</strong><br /><span style={{ opacity: 0.8 }}>{m.bonus}</span></span>
              </button>
            ))}
          </div>
        </div>
      </details>

      <details className="title-roadmap-disclosure">
        <summary>
          <span>Future Chronicle Expansions ({plannedExpansions.length} Planned)</span>
          <span className="disclosure-hint">Optional post-launch roadmap ▾</span>
        </summary>
        <div className="expansion-strip" style={{ marginBlockStart: '10px' }}>
          {plannedExpansions.map((exp) => {
            const crestKey = DLC_CREST_MAP[exp.id] ?? `dlc_${exp.id}`;
            const crest = getDlcCrestSprite(crestKey);
            return (
              <article key={exp.id} className="expansion-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBlockEnd: '4px' }}>
                  {crest && (
                    <img
                      src={crest}
                      alt=""
                      aria-hidden="true"
                      style={{ inlineSize: '36px', blockSize: '36px', objectFit: 'contain', flexShrink: 0 }}
                    />
                  )}
                  <div>
                    <div className="decree-kicker" style={{ color: 'var(--verdigris-600)' }}>
                      {exp.dlcBadge}
                    </div>
                    <h3 className="display-font" style={{ fontSize: '0.84rem', marginBlock: '1px' }}>
                      {exp.title}
                    </h3>
                  </div>
                </div>
                <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)', lineHeight: 1.38 }}>
                  {exp.description}
                </p>
              </article>
            );
          })}
        </div>
      </details>
    </main>
  );
}
