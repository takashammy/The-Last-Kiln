import {
  computeTurnForecast,
  KINGDOMS,
  type ResourceId,
} from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';
import { getFxSprite, getUiSprite } from '../assets/assetManifest';
import {
  formatDiegeticResource,
  RESOURCE_LABELS,
  ResourceGlyph,
  SealMedallion,
} from './Glyphs';

const RESOURCES: ResourceId[] = ['grain', 'copper', 'tin', 'timber', 'silver', 'bronze'];

export function TopArchiveBar() {
  const game = useGameStore((s) => s.game);
  const highlightedResources = useGameStore((s) => s.highlightedResources);
  const archivistClarity = useGameStore((s) => s.archivistClarity);
  const lighting25D = useGameStore((s) => s.lighting25D);
  const muted = useGameStore((s) => s.muted);
  const ambienceOn = useGameStore((s) => s.ambienceOn);
  const toggleArchivistClarity = useGameStore((s) => s.toggleArchivistClarity);
  const toggleLighting25D = useGameStore((s) => s.toggleLighting25D);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const toggleAmbience = useGameStore((s) => s.toggleAmbience);
  const setSettingsMenuOpen = useGameStore((s) => s.setSettingsMenuOpen);

  const forecast = computeTurnForecast(game);
  const literacyTier = game.pillars.literacy.tier;
  const kingdom = KINGDOMS[game.kingdomId];
  const seasonLabel = game.season.charAt(0).toUpperCase() + game.season.slice(1);
  const crackWeb = literacyTier <= 2 ? getFxSprite('fx_crack_web') : null;

  const focusLens = game.courtIntrigue?.scribeFocusLens ?? 'ledger';
  const courtClear = literacyTier >= 3 || archivistClarity || focusLens === 'court';
  const ledgerClear = literacyTier >= 4 || archivistClarity || focusLens === 'ledger';

  return (
    <header className="archive-header" data-literacy-tier={literacyTier}>
      {crackWeb && (
        <img
          src={crackWeb}
          alt=""
          aria-hidden="true"
          className="decay-crack-layer"
          style={{ opacity: literacyTier === 1 ? 0.36 : 0.18 }}
        />
      )}
      {/* Hairline SVG clay fracture overlay that surfaces at Literacy Tier <= 2 */}
      <svg
        className="archive-header-cracks"
        viewBox="0 0 1200 72"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M210 0 L224 22 L214 44 L232 72 M640 0 L626 28 L645 48 L636 72 M980 0 L994 32 L982 54 L998 72"
          stroke="#3d241b"
          strokeWidth="1.2"
          fill="none"
          strokeDasharray="4 2"
        />
      </svg>

      <div className="archive-brand">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <SealMedallion seal={game.kingdomId} size={30} />
          <div>
            <h1>{kingdom.name}</h1>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {kingdom.ruler} • Seed <span className="tabular">{game.seedProfile.seed}</span>
            </div>
          </div>
        </div>
        <div className="archive-date-chip">
          <strong className="display-font">{game.yearBce} BCE</strong>
          <span>•</span>
          <span>{seasonLabel}</span>
          <span className="tabular" style={{ color: 'var(--text-muted)' }}>
            T{game.turn}/{game.maxTurns}
          </span>
        </div>
      </div>

      <div className="resource-strip" role="group" aria-label="Royal Storehouses">
        {RESOURCES.map((res) => {
          const val = game.stockpile[res];
          const delta = forecast.resourceDelta[res];
          const effectiveResTier = literacyTier <= 3 && focusLens === 'ledger' ? 4 : literacyTier;
          const formatted = formatDiegeticResource(res, val, delta, effectiveResTier);
          const isHighlighted = highlightedResources.includes(res);
          const showExactMarginal = archivistClarity && !ledgerClear;

          return (
            <div
              key={res}
              className="resource-cell"
              data-severity={formatted.severity}
              data-highlighted={isHighlighted}
              title={`${RESOURCE_LABELS[res]}: ${
                ledgerClear
                  ? `${val} (projected ${delta >= 0 ? '+' : ''}${delta})${literacyTier <= 3 && focusLens === 'ledger' ? ' [Vault Ledger Lens]' : ''}`
                  : `${formatted.primary} (${formatted.secondary})`
              }`}
            >
              <ResourceGlyph resource={res} severity={formatted.severity} size={20} />
              <div className="resource-cell-text">
                <span className="resource-name">
                  {literacyTier >= 3 || ledgerClear ? RESOURCE_LABELS[res] : RESOURCE_LABELS[res].slice(0, 3)}
                </span>
                <span className="resource-val tabular">
                  <span>{formatted.primary}</span>
                  <span className="resource-delta" data-neg={delta < 0}>
                    {formatted.secondary}
                  </span>
                </span>
                {showExactMarginal && (
                  <span className="clarity-footnote">
                    [{val} {delta >= 0 ? `+${delta}` : delta}]
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="header-meters">
        <div
          className="meter-pill"
          title={`Citadel Wall Integrity (0% = Capital Falls)${literacyTier < 3 && focusLens === 'court' ? ' [Court Dossiers Lens]' : ''}`}
        >
          <span>Walls</span>
          <strong
            className="tabular"
            style={{ color: game.citadelIntegrity <= 35 ? 'var(--crimson-500)' : 'inherit' }}
          >
            {courtClear
              ? `${game.citadelIntegrity}%`
              : game.citadelIntegrity > 65
                ? 'Firm'
                : game.citadelIntegrity > 35
                  ? 'Cracked'
                  : 'Breaching'}
          </strong>
        </div>

        <div
          className="meter-pill"
          title={`Royal Legitimacy & Palace Order${literacyTier < 3 && focusLens === 'court' ? ' [Court Dossiers Lens]' : ''}`}
        >
          <span>Mandate</span>
          <strong className="tabular">
            {courtClear
              ? `${game.legitimacy}%`
              : game.legitimacy > 55
                ? 'Heeded'
                : 'Restless'}
          </strong>
        </div>

        <div
          className="meter-pill"
          title="Literacy & Archive Tier controls UI fidelity"
          style={{
            borderColor: literacyTier <= 2 ? 'var(--clay-baked)' : undefined,
          }}
        >
          <span>Archive</span>
          <strong className="display-font">T{literacyTier}</strong>
        </div>

        <div className="header-controls">
          <button
            type="button"
            id="btn-lighting-25d"
            className="btn-subtle"
            aria-pressed={lighting25D}
            onClick={toggleLighting25D}
            title="Toggle real-time 2.5D normal-mapped kiln firelight and tabletop parallax"
          >
            2.5D
          </button>
          <button
            type="button"
            id="btn-archivist-clarity"
            className="btn-subtle btn-with-medallion"
            aria-pressed={archivistClarity}
            onClick={toggleArchivistClarity}
            title="Accessibility toggle: shows faint exact marginal numbers even when Literacy degrades"
          >
            {getUiSprite('util_clarity') && (
              <img src={getUiSprite('util_clarity')!} alt="" aria-hidden="true" className="util-medallion-icon" />
            )}
            Clarity
          </button>
          <button
            type="button"
            id="btn-ambience-toggle"
            className="btn-subtle btn-with-medallion"
            aria-pressed={ambienceOn}
            onClick={toggleAmbience}
            title="Toggle adaptive Hurrian lyre and crackling kiln hearth soundscape"
          >
            {getUiSprite('util_lyre') && (
              <img src={getUiSprite('util_lyre')!} alt="" aria-hidden="true" className="util-medallion-icon" />
            )}
            {ambienceOn ? 'Lyre On' : 'Lyre'}
          </button>
          <button
            type="button"
            id="btn-audio-mute"
            className="btn-subtle btn-with-medallion"
            aria-pressed={muted}
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {getUiSprite(muted ? 'util_mute' : 'util_sound') && (
              <img
                src={getUiSprite(muted ? 'util_mute' : 'util_sound')!}
                alt=""
                aria-hidden="true"
                className="util-medallion-icon"
              />
            )}
            {muted ? 'Muted' : 'Sound'}
          </button>
          <button
            type="button"
            id="btn-menu-title"
            className="btn-subtle btn-with-medallion"
            onClick={() => setSettingsMenuOpen(true)}
            title="Open Royal Archive Settings & Pause Menu"
          >
            {getUiSprite('util_menu') && (
              <img src={getUiSprite('util_menu')!} alt="" aria-hidden="true" className="util-medallion-icon" />
            )}
            Menu
          </button>
        </div>
      </div>
    </header>
  );
}
