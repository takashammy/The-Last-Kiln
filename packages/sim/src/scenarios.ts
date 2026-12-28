import type {
  CampaignMode,
  ChronicleSnapshot,
  DistrictId,
  DistrictState,
  GameState,
  KingdomId,
  MinisterId,
  MinisterState,
  MinisterStatus,
  NodeId,
  RebirthProjectId,
  ScenarioPackId,
  TradeRouteId,
  WritingScript,
} from './types.js';

export interface ScenarioPack {
  id: ScenarioPackId;
  title: string;
  eraLabel: string;
  defaultScript: WritingScript;
  available: boolean;
  dlcBadge: string;
  description: string;
  factionIds: string[];
  supportedModes: CampaignMode[];
}

export const SCENARIO_REGISTRY: ScenarioPack[] = [
  {
    id: 'bronze_collapse_base',
    title: 'The Last Kiln: Collapse & Rebirth',
    eraLabel: 'c. 1192–1168 BCE • Eastern Mediterranean',
    defaultScript: 'cuneiform',
    available: true,
    dlcBadge: 'BASE GAME',
    description:
      'Command Ugarit, Hattusa, New Kingdom Egypt, or Alashiya through snapping copper-tin arteries, dynamic Sea Peoples, and dying palace literacy.',
    factionIds: ['ugarit', 'hattusa', 'egypt', 'alashiya'],
    supportedModes: ['slice_6y', 'full_12y', 'grand_24y'],
  },
  {
    id: 'oars_of_the_sea',
    title: 'The Oars of the Sea',
    eraLabel: 'c. 1190–1175 BCE • Nomadic Fleet Campaign',
    defaultScript: 'nomad_tallies',
    available: false,
    dlcBadge: 'PLANNED EXPANSION I',
    description:
      'Play as the migrating Sea Peoples Confederation—a moving floating city of galleys and ox-carts carving out an Iron Age homeland.',
    factionIds: ['peleset', 'sherden', 'tjeker'],
    supportedModes: ['full_12y', 'grand_24y'],
  },
  {
    id: 'ashes_of_the_aegean',
    title: 'Ashes of the Aegean',
    eraLabel: 'c. 1210–1185 BCE • Linear-B Collapse',
    defaultScript: 'linear_b',
    available: false,
    dlcBadge: 'PLANNED EXPANSION II',
    description:
      'Shift west to Mycenae, Pylos, and Wilusa (Troy) as palace clay ledgers vanish into the Greek Dark Ages.',
    factionIds: ['mycenae', 'pylos', 'troy'],
    supportedModes: ['full_12y', 'grand_24y'],
  },
  {
    id: 'eastern_gate',
    title: 'The Eastern Gate',
    eraLabel: 'c. 1200–1155 BCE • Mesopotamia & Tin Road',
    defaultScript: 'cuneiform',
    available: false,
    dlcBadge: 'PLANNED EXPANSION III',
    description:
      'Rule Kassite Babylon, Middle Assyria, or Elam—weaponizing the Central Asian Tin Tap while managing canal silt and Aramean raids.',
    factionIds: ['babylon', 'assyria', 'elam'],
    supportedModes: ['full_12y', 'grand_24y'],
  },
  {
    id: 'phoenician_dawn',
    title: 'The Phoenician Dawn',
    eraLabel: 'c. 1175–1000 BCE • Upward Iron Age Sequel',
    defaultScript: 'phoenician',
    available: false,
    dlcBadge: 'PLANNED EXPANSION IV',
    description:
      'Import your finished Base-Game ChronicleSnapshot save and rebuild upward across Tyre, Sidon, Tartessos, and Carthage with the 30-sign alphabet.',
    factionIds: ['tyre', 'sidon', 'byblos', 'exodus_colony'],
    supportedModes: ['grand_24y'],
  },
];

export const DISTRICT_FORTIFY_COST = { timber: 35, silver: 40 };
export const MINISTER_FAVOR_COST_SILVER = 45;

export function getMinisterStatusFromLoyalty(loyalty: number): MinisterStatus {
  if (loyalty >= 50) return 'loyal';
  if (loyalty >= 25) return 'disgruntled';
  return 'plotting';
}

export function createInitialDistricts(_kingdomId: KingdomId): Record<DistrictId, DistrictState> {
  return {
    foundry_quarter: {
      id: 'foundry_quarter',
      name: 'Foundry Quarter',
      pillarId: 'metallurgy',
      status: 'intact',
      bonusSummary: 'Fortified: -1 Timber/Bronze batch & -6 Timber for Iron Bloomery.',
      salvageSummary: 'Cannibalize: +28 Bronze immediately (-28 Foundryman loyalty).',
    },
    house_of_tablets: {
      id: 'house_of_tablets',
      name: 'House of Tablets',
      pillarId: 'literacy',
      status: 'intact',
      bonusSummary: 'Fortified: +10 Literacy stability & slower archive erosion.',
      salvageSummary: 'Cannibalize: +22 Walls & +20 Timber (-25 Literacy, -28 Archivist loyalty).',
    },
    harbor_quay: {
      id: 'harbor_quay',
      name: 'Harbor Quay & Chain',
      pillarId: 'maritime',
      status: 'intact',
      bonusSummary: 'Fortified: -8% sea lane piracy attrition across all fleets.',
      salvageSummary: 'Cannibalize: +75 Timber & +60 Silver (-28 Admiral loyalty).',
    },
    royal_terraces: {
      id: 'royal_terraces',
      name: 'Royal Irrigated Terraces',
      pillarId: 'agriculture',
      status: 'intact',
      bonusSummary: 'Fortified: +18% Harvest grain yield (Cannibalized: -20%).',
      salvageSummary: 'Cannibalize: +150 Grain into citadel vaults (-28 Steward loyalty).',
    },
    envoy_hall: {
      id: 'envoy_hall',
      name: 'Hall of Great Kings',
      pillarId: 'diplomacy',
      status: 'intact',
      bonusSummary: 'Fortified: +12 Silver tariff revenue every season.',
      salvageSummary: 'Cannibalize: +140 Silver from envoy coffers (-28 Marshal loyalty).',
    },
  };
}

export function createInitialMinisters(kingdomId: KingdomId): Record<MinisterId, MinisterState> {
  const names: Record<KingdomId, Record<MinisterId, { name: string; title: string }>> = {
    ugarit: {
      archivist: { name: "Rap'anu", title: 'Chief Archivist' },
      admiral: { name: 'Yabninu', title: 'Harbor Admiral' },
      foundryman: { name: 'Tuthaliya', title: 'Master Foundryman' },
      steward: { name: 'Ili-malku', title: 'Granary Steward' },
      marshal: { name: 'Urtenu', title: 'Chariot Marshal' },
    },
    hattusa: {
      archivist: { name: 'Piha-walwi', title: 'Scribe-Lord of Bogazkoy' },
      admiral: { name: 'Kurunta', title: 'Warden of Cilicia' },
      foundryman: { name: 'Zida', title: 'Keeper of Black Ore' },
      steward: { name: 'Muwatalli', title: 'High Granary Master' },
      marshal: { name: 'Hannutti', title: 'Commander of Chariots' },
    },
    egypt: {
      archivist: { name: 'Bay', title: 'Royal Scribe of Pi-Ramesses' },
      admiral: { name: 'Amenmose', title: 'Delta Fleet Admiral' },
      foundryman: { name: 'Khonsu', title: 'Foreman of Artisans' },
      steward: { name: 'Pairy', title: 'Overseer of the Two Granaries' },
      marshal: { name: 'Vizier To', title: 'Lord of the Nile Watch' },
    },
    alashiya: {
      archivist: { name: 'Abdi-Heba', title: 'Factor of Enkomi' },
      admiral: { name: 'Kakar', title: 'Admiral of the Copper Strait' },
      foundryman: { name: 'Nergal-uballit', title: 'Master of Troodos Mines' },
      steward: { name: 'Eshuwara', title: 'Prefect of Provisions' },
      marshal: { name: 'Sinaranu', title: 'Captain of Quay Chains' },
    },
  };

  const n = names[kingdomId];
  return {
    archivist: {
      id: 'archivist',
      name: n.archivist.name,
      title: n.archivist.title,
      pillarId: 'literacy',
      loyalty: 74,
      status: 'loyal',
      traitName: 'Double-Kiln Copyist',
      traitDesc: 'Loyal (50+): +2 Literacy stability recovery against archive chaos.',
    },
    admiral: {
      id: 'admiral',
      name: n.admiral.name,
      title: n.admiral.title,
      pillarId: 'maritime',
      loyalty: 70,
      status: 'loyal',
      traitName: 'Reef Pilot',
      traitDesc: 'Loyal (50+): -6% sea route piracy attrition.',
    },
    foundryman: {
      id: 'foundryman',
      name: n.foundryman.name,
      title: n.foundryman.title,
      pillarId: 'metallurgy',
      loyalty: 68,
      status: 'loyal',
      traitName: 'Charcoal Savant',
      traitDesc: 'Loyal (50+): -4 Timber for Bloomery Iron & +1 Bronze on 2+ batches.',
    },
    steward: {
      id: 'steward',
      name: n.steward.name,
      title: n.steward.title,
      pillarId: 'agriculture',
      loyalty: 72,
      status: 'loyal',
      traitName: 'Sealed Pithoi',
      traitDesc: 'Loyal (50+): -10% seasonal grain ration upkeep.',
    },
    marshal: {
      id: 'marshal',
      name: n.marshal.name,
      title: n.marshal.title,
      pillarId: 'diplomacy',
      loyalty: 66,
      status: 'loyal',
      traitName: 'Wall Disciplinarian',
      traitDesc: 'Loyal (50+): +10 permanent Home Defense power.',
    },
  };
}

export interface RebirthProjectSpec {
  id: RebirthProjectId;
  title: string;
  costSilver: number;
  costTimber: number;
  requiresIron?: boolean;
  summary: string;
  archiveQuote: string;
}

export const REBIRTH_PROJECTS: RebirthProjectSpec[] = [
  {
    id: 'alphabet_revival',
    title: 'Standardize the 30-Sign Alphabet',
    costSilver: 80,
    costTimber: 35,
    summary: 'Restores Literacy Pillar +1 Tier (up to T3) and +25 Stability — forging leaner Iron Age literacy.',
    archiveQuote: 'From the ashes of six hundred court wedges, our children learned thirty clear signs.',
  },
  {
    id: 'iron_trade_league',
    title: 'Charter the Iron Trade League',
    costSilver: 95,
    costTimber: 30,
    requiresIron: true,
    summary: 'Requires Iron unlocked. Reopens 1 snapped trade route (or lifts Maritime +1 Tier up to T3) and stabilizes ally.',
    archiveQuote: 'With iron tools and fearless skiffs, our merchants knit the dark sea back together.',
  },
  {
    id: 'citadel_renaissance',
    title: 'Rebuild the Lower Citadel Quarter',
    costSilver: 70,
    costTimber: 75,
    summary: '+25 Citadel Integrity, +18 Legitimacy, and restores 1 cannibalized or ruined District back to Intact.',
    archiveQuote: 'New limestone blocks rose above the charred stratum; the city dared to build upward again.',
  },
];

export function exportChronicleSnapshot(state: GameState): ChronicleSnapshot {
  const fallenNodes = (Object.keys(state.nodes) as NodeId[]).filter(
    (id) => state.nodes[id].status === 'fallen',
  );
  const survivingRoutes = (Object.keys(state.routes) as TradeRouteId[]).filter(
    (id) => state.routes[id].status !== 'snapped',
  );
  return {
    version: 1,
    exportedAtTurn: state.turn,
    sourceScenario: state.scenarioId,
    kingdomId: state.kingdomId,
    seed: state.seedProfile.seed,
    endingId: state.epilogue?.endingId ?? 'hollow_fortress',
    yearBceEnded: state.yearBce,
    ironStage: state.ironStage,
    literacyTier: state.pillars.literacy.tier,
    settledFederates: state.settledFederates,
    refugeesSaved: state.refugeesSaved,
    fallenNodes,
    survivingRoutes,
    narrativeFlags: [...state.narrativeFlags],
    firedTablets: [...state.firedTablets],
  };
}
