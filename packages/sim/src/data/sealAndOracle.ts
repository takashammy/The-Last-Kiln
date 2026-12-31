import type {
  ActiveLiverOracle,
  ActiveSolarEclipse,
  CustomSealConfig,
  SealAuthorityMotif,
  SealCraftMotif,
  SealLegacyMotif,
} from '../types.js';

export const DEFAULT_CUSTOM_SEAL: CustomSealConfig = {
  authority: 'baal',
  craft: 'scales',
  legacy: 'scroll_stylus',
};

export interface SealMotifDef<T extends string> {
  id: T;
  label: string;
  bonus: string;
  sprite: string;
}

export const SEAL_AUTHORITY_MOTIFS: readonly SealMotifDef<SealAuthorityMotif>[] = [
  { id: 'baal', label: 'Storm God Baal', bonus: '+10% Raid Defense', sprite: 'motif_baal' },
  { id: 'maat', label: "Sun Disk of Ma'at", bonus: '+3 Mandate Recovery/season', sprite: 'motif_maat' },
  { id: 'lions', label: 'Twin Lions', bonus: '+5 Extra Wall Repair Integrity', sprite: 'motif_lions' },
];

export const SEAL_CRAFT_MOTIFS: readonly SealMotifDef<SealCraftMotif>[] = [
  { id: 'scales', label: 'Merchant Scales', bonus: '+12% Counter-Offer Acceptance', sprite: 'motif_scales' },
  { id: 'anvil', label: 'Bloomery Anvil', bonus: '-8 Silver Iron Research Cost', sprite: 'motif_anvil' },
  { id: 'cedar_hull', label: 'Cedar Hull', bonus: '-8% Sea-Lane Piracy', sprite: 'motif_cedar_hull' },
];

export const SEAL_LEGACY_MOTIFS: readonly SealMotifDef<SealLegacyMotif>[] = [
  { id: 'open_gate', label: 'Open City Gate', bonus: '+10% Refugee/Federate Trust', sprite: 'motif_open_gate' },
  { id: 'scroll_stylus', label: 'Scroll & Stylus', bonus: '+2 Archive Stability/season', sprite: 'motif_scroll_stylus' },
  { id: 'veiled_serpent', label: 'Veiled Serpent', bonus: '-15% Forgery Exposure Risk', sprite: 'motif_veiled_serpent' },
];

export function formatDynastySealName(seal: CustomSealConfig): string {
  const a = SEAL_AUTHORITY_MOTIFS.find((m) => m.id === seal.authority)?.label ?? 'Storm God';
  const c = SEAL_CRAFT_MOTIFS.find((m) => m.id === seal.craft)?.label ?? 'Scales';
  const l = SEAL_LEGACY_MOTIFS.find((m) => m.id === seal.legacy)?.label ?? 'Stylus';
  return `${a} • ${c} • ${l}`;
}

export const LIVER_ORACLE_SEEDS: readonly Omit<ActiveLiverOracle, 'turn'>[] = [
  {
    id: 'oracle_red_gall',
    title: 'Liver Omen: Swollen Red Gallbladder',
    prophecyA: 'Iron-helmed ships will strike the western quay before harvest.',
    prophecyB: 'Locust swarms from the steppe will devour the royal barley.',
    realOmen: 'a',
    scholarlyClue: 'High-literacy scribes note sea-bird migrations match the western harbor omen.',
  },
  {
    id: 'oracle_split_lobe',
    title: 'Liver Omen: Forked Palace Lobe',
    prophecyA: 'The sea will recede and swallow the harbor breakwater.',
    prophecyB: 'Whispered treason brews inside the inner scribe courtyard.',
    realOmen: 'b',
    scholarlyClue: 'Old records link the forked lobe mark to court rivalries, not earthquakes.',
  },
  {
    id: 'oracle_pale_ridge',
    title: 'Liver Omen: Pale Ash-Colored Ridge',
    prophecyA: 'Northern tin caravans will vanish beyond the mountain pass.',
    prophecyB: 'A foreign king will gift four hundred jars of oil unasked.',
    realOmen: 'a',
    scholarlyClue: 'Caravan ledgers confirm dry springs along the eastern pass.',
  },
];

export const SOLAR_ECLIPSE_EVENT: Omit<ActiveSolarEclipse, 'turn'> = {
  id: 'solar_eclipse_1185',
  title: 'The Day the Sun Was Swallowed',
  description:
    'At high noon the Mediterranean sky darkens to twilight bronze. Priests wail that the gods have abandoned the throne, and mothers bolt their doors.',
};
