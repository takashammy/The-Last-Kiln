import type { KingdomId, MinisterId, RoyalHeirState } from '../types.js';

export interface HeirTemplate {
  id: string;
  name: string;
  title: string;
  auraSummary: string;
  auraKind: 'trade' | 'defense' | 'literacy' | 'mandate';
}

export const ROYAL_HOUSEHOLD_TEMPLATES: Record<KingdomId, readonly HeirTemplate[]> = {
  ugarit: [
    {
      id: 'ug_tharyelli',
      name: 'Queen Mother Tharyelli',
      title: 'Elder Regent',
      auraSummary: '+4 Mandate stability each season while in court',
      auraKind: 'mandate',
    },
    {
      id: 'ug_niqmaddu',
      name: 'Prince Niqmaddu',
      title: 'Crown Heir',
      auraSummary: '+8 Citadel Defense when leading outer walls',
      auraKind: 'defense',
    },
    {
      id: 'ug_abimilku',
      name: 'Lord Abimilku',
      title: 'Harbor Prince',
      auraSummary: '+6 Silver tariffs each season while in court',
      auraKind: 'trade',
    },
  ],
  hattusa: [
    {
      id: 'ht_puduhepa',
      name: 'Queen Regent Puduhepa',
      title: 'Keeper of Treaties',
      auraSummary: '+5 Scribal clarity & Mandate while in court',
      auraKind: 'literacy',
    },
    {
      id: 'ht_hartapu',
      name: 'Prince Hartapu',
      title: 'Lion Gate Captain',
      auraSummary: '+10 Citadel Defense when leading outer walls',
      auraKind: 'defense',
    },
    {
      id: 'ht_kuzzi',
      name: 'Prince Kuzzi-Teshub',
      title: 'Viceroy Envoy',
      auraSummary: '+6 Silver tribute from mountain roads',
      auraKind: 'trade',
    },
  ],
  egypt: [
    {
      id: 'eg_tiye',
      name: 'Queen Mother Tiye-Merenese',
      title: 'Mistress of Karnak',
      auraSummary: '+4 Mandate each season while in court',
      auraKind: 'mandate',
    },
    {
      id: 'eg_ramesses_iv',
      name: 'Prince Heqamaatre',
      title: 'Chariot Heir',
      auraSummary: '+10 Defense on the Delta walls',
      auraKind: 'defense',
    },
    {
      id: 'eg_pentawer',
      name: 'Prince Khaemwaset',
      title: 'Royal Scribe-Prince',
      auraSummary: '+4 Archive stability while in court',
      auraKind: 'literacy',
    },
  ],
  alashiya: [
    {
      id: 'al_eshuwa',
      name: 'Lady Eshuwa',
      title: 'Copper Guild Patron',
      auraSummary: '+8 Silver harbor trade while in court',
      auraKind: 'trade',
    },
    {
      id: 'al_kush_heir',
      name: 'Prince Enkomi',
      title: 'Foundry Heir',
      auraSummary: '+8 Defense when leading coastal ramparts',
      auraKind: 'defense',
    },
    {
      id: 'al_kition',
      name: 'Princess Tirynsia',
      title: 'Aegean Envoy',
      auraSummary: '+4 Mandate while in court',
      auraKind: 'mandate',
    },
  ],
};

export function createInitialHeirs(kingdomId: KingdomId): RoyalHeirState[] {
  return ROYAL_HOUSEHOLD_TEMPLATES[kingdomId].map((h) => ({
    ...h,
    status: 'court',
  }));
}

export interface CourtClashSeed {
  id: string;
  title: string;
  ministerA: MinisterId;
  ministerB: MinisterId;
  body: string;
  labelA: string;
  labelB: string;
}

export const THRONE_ROOM_CLASHES: readonly CourtClashSeed[] = [
  {
    id: 'clash_timber_fleet_vs_forge',
    title: 'Last Cedar Beams: Galleys or Bloomery?',
    ministerA: 'admiral',
    ministerB: 'foundryman',
    body: 'Both the Admiral and Chief Foundryman burst before the throne demanding sixty seasoned cedar beams—one for war-galley oars, the other for white-hot iron charcoal.',
    labelA: 'Side with Admiral (Oars & Defense)',
    labelB: 'Side with Foundryman (Bloomery Iron)',
  },
  {
    id: 'clash_grain_scribes_vs_guard',
    title: 'Empty Amphorae: Archive or Garrison?',
    ministerA: 'archivist',
    ministerB: 'marshal',
    body: 'With barley tight, the Chief Archivist begs to keep the scribal school fed while the Marshal insists every spare loaf belongs to the spearman watch.',
    labelA: 'Feed Scribes (Protect Archive)',
    labelB: 'Feed Garrison (Strengthen Walls)',
  },
  {
    id: 'clash_silver_tax_vs_relief',
    title: 'Merchant Customs: Hoard or Forgive?',
    ministerA: 'steward',
    ministerB: 'admiral',
    body: 'The Royal Steward wants harsh harbor duties to fill the treasury; the Admiral warns foreign captains will sail straight past our mole.',
    labelA: 'Back Steward (+Silver, Risky Trade)',
    labelB: 'Back Admiral (+Trust & Harbor Peace)',
  },
  {
    id: 'clash_records_vs_secrecy',
    title: 'Gate Ledgers: Public Truth or Silence?',
    ministerA: 'archivist',
    ministerB: 'steward',
    body: 'The Archivist demands our losses be baked faithfully into clay; the Steward fears panicked citizens will riot if the real grain deficit leaks.',
    labelA: 'Back Archivist (+Literacy Integrity)',
    labelB: 'Back Steward (+Mandate Calm)',
  },
  {
    id: 'clash_iron_monopoly',
    title: 'Black Metal: Royal Vault or Militia?',
    ministerA: 'foundryman',
    ministerB: 'marshal',
    body: 'Our first hammered iron ingots sit cooling on the anvil. The Foundryman wants to study them for better furnaces; the Marshal demands blades at the gate tonight.',
    labelA: 'Back Foundryman (+1 Iron Pip)',
    labelB: 'Back Marshal (+8 Walls)',
  },
];
