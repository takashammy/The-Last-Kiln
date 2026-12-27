import type { PillarId, PillarTier, ResourceId, SealEmblem } from '@last-kiln/sim';
import {
  getPillarSprite,
  getResourceSprite,
  getSealSprite,
  getUiSprite,
} from '../assets/assetManifest';

export const RESOURCE_LABELS: Record<ResourceId, string> = {
  grain: 'Grain',
  copper: 'Copper',
  tin: 'Tin',
  timber: 'Timber',
  silver: 'Silver',
  bronze: 'Bronze',
};

const CRITICAL_THRESHOLDS: Record<ResourceId, number> = {
  grain: 110,
  copper: 18,
  tin: 2,
  timber: 30,
  silver: 45,
  bronze: 14,
};

export function isResourceCritical(resource: ResourceId, amount: number): boolean {
  return amount <= CRITICAL_THRESHOLDS[resource];
}

/**
 * Diegetic Literacy Formatter:
 * Tier 4 -> exact tabular numeral & delta ("420 (-78)")
 * Tier 3 -> rounded ~estimate & qualitative trend ("~400 ↓")
 * Tier 2 -> qualitative vessel state ("Half-Jar", "Scant")
 * Tier 1 -> carved cuneiform tally notches only ("||||", "I", "∅")
 */
export function formatDiegeticResource(
  resource: ResourceId,
  value: number,
  delta: number,
  literacyTier: PillarTier,
): { primary: string; secondary: string; severity: 'ok' | 'warn' | 'crit' } {
  const crit = CRITICAL_THRESHOLDS[resource];
  const severity: 'ok' | 'warn' | 'crit' =
    value <= crit ? 'crit' : value <= crit * 2 ? 'warn' : 'ok';

  if (literacyTier === 4) {
    const sign = delta > 0 ? `+${delta}` : `${delta}`;
    return {
      primary: `${value}`,
      secondary: delta === 0 ? '±0' : sign,
      severity,
    };
  }

  if (literacyTier === 3) {
    const step = resource === 'tin' ? 2 : resource === 'bronze' ? 5 : 25;
    const approx = Math.round(value / step) * step;
    const trend = delta > 5 ? 'Rising' : delta < -5 ? 'Falling' : 'Steady';
    return {
      primary: `~${approx}`,
      secondary: trend,
      severity,
    };
  }

  if (literacyTier === 2) {
    const label =
      value <= 0
        ? 'Empty'
        : value <= crit
          ? 'Scant'
          : value <= crit * 2.2
            ? 'Half'
            : value <= crit * 4
              ? 'Full'
              : 'Brimming';
    const arrow = delta > 8 ? '▲' : delta < -8 ? '▼' : '·';
    return {
      primary: label,
      secondary: arrow,
      severity,
    };
  }

  // Tier 1: Oral Rumor Only — carved tally notches, zero digits
  const notchCount =
    value <= 0 ? 0 : value <= crit ? 1 : value <= crit * 2 ? 2 : value <= crit * 3.5 ? 3 : 4;
  const notches = notchCount === 0 ? '∅' : 'I'.repeat(notchCount);
  const rumor = severity === 'crit' ? 'ALARM' : delta < -12 ? 'Ebbing' : 'Rumor';
  return {
    primary: notches,
    secondary: rumor,
    severity,
  };
}

export function ResourceGlyph({
  resource,
  severity = 'ok',
  size = 20,
}: {
  resource: ResourceId;
  severity?: 'ok' | 'warn' | 'crit';
  size?: number;
}) {
  const sprite = getResourceSprite(resource, severity);
  const bowl = getUiSprite(
    severity === 'crit' ? 'bowl_cracked' : severity === 'warn' ? 'bowl_chipped' : 'bowl_intact',
  );
  if (sprite) {
    return (
      <span
        className="resource-bowl-slot"
        style={{
          inlineSize: `${size + 8}px`,
          blockSize: `${size + 8}px`,
          backgroundImage: bowl ? `url(${bowl})` : undefined,
        }}
        aria-hidden="true"
      >
        <img src={sprite} alt="" width={size} height={size} style={{ objectFit: 'contain' }} />
      </span>
    );
  }

  const stroke =
    severity === 'crit'
      ? 'var(--crimson-500)'
      : severity === 'warn'
        ? 'var(--clay-baked)'
        : 'currentColor';

  switch (resource) {
    case 'grain':
      // Amphora vessel (shows hairline crack when warning/critical!)
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M9 3h6M10 3v3c-3 1.5-4.5 4.5-4 8.5C6.5 18 9 20.5 12 21c3-.5 5.5-3 6-6.5.5-4-1-7-4-8.5V3"
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M7.5 6.5c-2 0-3 1.5-2.5 3.5M16.5 6.5c2 0 3 1.5 2.5 3.5" stroke={stroke} strokeWidth="1.4" />
          {severity !== 'ok' && (
            <path d="M12.5 9.5L10.5 13l2.2 2.2-1.5 3.3" stroke="var(--crimson-500)" strokeWidth="1.5" />
          )}
        </svg>
      );
    case 'copper':
      // Classic Bronze Age Cypriot ox-hide copper ingot!
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 6c2 2 14 2 16 0-1.5 3.5-1.5 8.5 0 12-2-2-14-2-16 0 1.5-3.5 1.5-8.5 0-12Z"
            stroke={stroke}
            strokeWidth="1.7"
            fill="rgb(181 74 40 / 0.14)"
            strokeLinejoin="round"
          />
          <path d="M9 12h6" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'tin':
      // Central Asian trapezoidal tin bar with purity stamp
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M5 17L7.5 8h9L19 17H5Z"
            stroke={stroke}
            strokeWidth="1.7"
            fill="rgb(108 161 149 / 0.18)"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12.5" r="1.5" fill={stroke} />
        </svg>
      );
    case 'timber':
      // Cut Levantine cedar log
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <ellipse cx="6.5" cy="12" rx="2.5" ry="4.5" stroke={stroke} strokeWidth="1.6" />
          <path d="M6.5 7.5h11c1.4 0 2.5 2 2.5 4.5s-1.1 4.5-2.5 4.5h-11" stroke={stroke} strokeWidth="1.6" />
          <path d="M10.5 10.5h6M11.5 13.8h5" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'silver':
      // Hacksilver coiled shekel ring
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7" stroke={stroke} strokeWidth="1.7" />
          <circle cx="12" cy="12" r="3.2" stroke={stroke} strokeWidth="1.3" strokeDasharray="3 2" />
          <path d="M12 5v2M12 17v2" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'bronze':
      // Bronze Age leaf-shaped spearhead
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3c3.2 4 4.2 8.2 2.2 12.2L12 17l-2.2-1.8C7.8 11.2 8.8 7 12 3Z"
            stroke={stroke}
            strokeWidth="1.7"
            fill="rgb(199 153 72 / 0.24)"
            strokeLinejoin="round"
          />
          <path d="M12 5v16" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}

export function PillarGlyph({
  pillar,
  tier = 4,
  size = 18,
}: {
  pillar: PillarId;
  tier?: PillarTier;
  size?: number;
}) {
  const sprite = getPillarSprite(pillar, tier);
  if (sprite) {
    return (
      <img
        src={sprite}
        alt=""
        width={size}
        height={size}
        aria-hidden="true"
        style={{ objectFit: 'contain', flexShrink: 0 }}
      />
    );
  }

  switch (pillar) {
    case 'metallurgy':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 11h16l-2 4H7l-3-4Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M8 15v4h8v-4M12 4v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'literacy':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M7.5 8h5M7.5 12h9M7.5 16h6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'maritime':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 15c2.5 3.5 15.5 3.5 18 0H3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 15V5l6 6h-6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'agriculture':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 21V4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M12 8c-3-1-4-3-4-4 2 0 4 1 4 4Zm0 0c3-1 4-3 4-4-2 0-4 1-4 4Zm0 5c-3-1-4-3-4-4 2 0 4 1 4 4Zm0 0c3-1 4-3 4-4-2 0-4 1-4 4Z" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case 'diplomacy':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8.5 12h7M12 8.5v7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}

export function SealMedallion({ seal, size = 36 }: { seal: SealEmblem; size?: number }) {
  const sealSprite = getSealSprite(seal);
  if (sealSprite) {
    return (
      <img
        src={sealSprite}
        alt={`${seal} royal seal`}
        width={size}
        height={size}
        style={{ objectFit: 'contain', flexShrink: 0, borderRadius: '50%' }}
      />
    );
  }

  const palette: Record<SealEmblem, { bg: string; fg: string; label: string }> = {
    ugarit: { bg: '#28466E', fg: '#EAE2D1', label: 'UGA' },
    hattusa: { bg: '#7A1C18', fg: '#E7D1A0', label: 'HAT' },
    egypt: { bg: '#A6772E', fg: '#1B1714', label: 'KMT' },
    alashiya: { bg: '#B54A28', fg: '#F3EDE0', label: 'ALA' },
    carchemish: { bg: '#2F6A60', fg: '#F3EDE0', label: 'CAR' },
    sea_peoples: { bg: '#3D241B', fg: '#E89238', label: 'SEA' },
    scribe: { bg: '#5C5145', fg: '#F3EDE0', label: 'ARC' },
    foundry: { bg: '#4E2D1B', fg: '#E7D1A0', label: 'FRG' },
  };
  const p = palette[seal];

  const renderEmblem = () => {
    switch (seal) {
      case 'ugarit':
        // Ba'al lightning spear & coastal anchor
        return (
          <g stroke={p.fg} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 9v21M14 14h12" />
            <path d="M13 24c1.5 4 4.5 6 7 6s5.5-2 7-6" />
            <path d="M20 7l2.2 3.6h-4.4L20 7Z" fill={p.fg} stroke="none" />
            <path d="M11 19l3-1.5-2 3.5" strokeWidth="1.2" />
            <path d="M29 19l-3-1.5 2 3.5" strokeWidth="1.2" />
          </g>
        );
      case 'hattusa':
        // Hittite winged solar disc
        return (
          <g stroke={p.fg} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="20" cy="18" r="4.2" fill={p.fg} fillOpacity="0.22" />
            <path d="M6 16c4 0 7 1.2 9.5 2M34 16c-4 0-7 1.2-9.5 2" />
            <path d="M7.5 19.5c3.5 0 6 .8 8.2 1.5M32.5 19.5c-3.5 0-6 .8-8.2 1.5" strokeWidth="1.2" />
            <path d="M16.5 23l-3.5 7M23.5 23l3.5 7M20 22.5v8" strokeWidth="1.4" />
            <circle cx="20" cy="18" r="1.4" fill={p.fg} stroke="none" />
          </g>
        );
      case 'egypt':
        // Winged solar cartouche / scarab crest
        return (
          <g stroke={p.fg} fill="none" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
            <rect x="15.5" y="12.5" width="9" height="14.5" rx="4.5" fill="#EAE2D1" fillOpacity="0.25" />
            <circle cx="20" cy="10.2" r="2.6" fill={p.fg} stroke="none" />
            <path d="M15.5 17.5C11.5 15 9 16 7 19.5c3 1 6 .8 8.5-.2" />
            <path d="M24.5 17.5c4-2.5 6.5-1.5 8.5 2-3 1-6 .8-8.5-.2" />
            <path d="M17.5 21.5h5M18 18h4M13.5 29.5h13" strokeWidth="1.4" />
          </g>
        );
      case 'alashiya':
        // Cypriot ox-hide copper ingot & sea trident
        return (
          <g stroke={p.fg} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M11 16c2 1.5 16 1.5 18 0-1.2 3.2-1.2 7.2 0 10.5-2-1.5-16-1.5-18 0 1.2-3.3 1.2-7.3 0-10.5Z"
              fill={p.fg}
              fillOpacity="0.2"
            />
            <path d="M20 8.5v7.5M16.5 11.5c0 2 1.5 3.2 3.5 3.2s3.5-1.2 3.5-3.2" />
            <circle cx="20" cy="21.2" r="1.4" fill={p.fg} stroke="none" />
          </g>
        );
      default:
        return (
          <text
            x="20"
            y="23.5"
            textAnchor="middle"
            fill={p.fg}
            fontSize="9.5"
            fontWeight="700"
            fontFamily="Cinzel, Georgia, serif"
            letterSpacing="1"
          >
            {p.label}
          </text>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      role="img"
      aria-label={`${seal} royal seal`}
      style={{ flexShrink: 0 }}
    >
      <circle cx="20" cy="20" r="18" fill={p.bg} stroke="#1B1714" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="14.8" fill="none" stroke={p.fg} strokeWidth="0.9" strokeDasharray="2 2" />
      {renderEmblem()}
    </svg>
  );
}
