import { KINGDOMS } from './data/world.js';
import type {
  GameState,
  NodeId,
  PillarTier,
  ResourceId,
  RouteOrder,
  Stockpile,
  TradeRouteState,
  TurnForecast,
} from './types.js';

export const BRONZE_BATCH_COPPER = 9;
export const BRONZE_BATCH_TIN = 1;
export const BRONZE_BATCH_TIMBER = 2;
export const BRONZE_BATCH_OUTPUT = 10;

export const SCRAP_BATCH_COPPER = 12;
export const SCRAP_BATCH_TIMBER = 2;
export const SCRAP_BATCH_OUTPUT = 7;

export const WALL_REPAIR_TIMBER = 25;
export const WALL_REPAIR_GAIN = 13;

export const HARBOR_TRAP_BRONZE = 6;
export const HARBOR_TRAP_TIMBER = 15;

export function getIronResearchCost(state: GameState): { timber: number; silver: number; pipsGain: number } {
  const timberBase = state.kingdomId === 'hattusa' ? 30 : 40;
  const foundryDiscount = state.districts?.foundry_quarter?.status === 'fortified' ? 6 : 0;
  const ministerDiscount = state.ministers?.foundryman?.status === 'loyal' ? 4 : 0;
  return {
    timber: Math.max(16, timberBase - foundryDiscount - ministerDiscount),
    silver: Math.max(8, 20 - (state.customSeal?.craft === 'anvil' ? 8 : 0)),
    pipsGain: state.mode === 'slice_6y' ? 2 : 1,
  };
}

export function getExodusArkCost(state: GameState): { timber: number; silver: number; bronze: number } {
  if (state.kingdomId === 'ugarit') {
    return { timber: 42, silver: 38, bronze: 8 };
  }
  return { timber: 52, silver: 45, bronze: 10 };
}

export function getDroughtSeverity(state: GameState): number {
  const { droughtPeakTurn } = state.seedProfile;
  const dist = Math.abs(state.turn - droughtPeakTurn);
  const spread = state.mode === 'slice_6y' ? 8 : state.mode === 'grand_24y' ? 22 : 16;
  const bell = Math.max(0, 1 - dist / spread);
  // 0.15 baseline mild dryness up to 0.65 peak mega-drought
  let severity = 0.12 + bell * 0.52;
  if (state.kingdomId === 'egypt') {
    severity *= 0.5; // Nile inundation mitigates half of Mediterranean drought
  }
  if (state.kingdomId === 'hattusa' && state.seedProfile.droughtEpicenter === 'anatolia') {
    severity = Math.min(0.78, severity * 1.18);
  }
  return Number(severity.toFixed(2));
}

export function getAgricultureYieldMultiplier(tier: PillarTier): number {
  switch (tier) {
    case 4:
      return 1.0;
    case 3:
      return 0.8;
    case 2:
      return 0.55;
    case 1:
      return 0.3;
  }
}

export function getMetallurgyCombatMultiplier(state: GameState): number {
  if (state.ironStage === 'tempered') return 0.96;
  if (state.ironStage === 'early') return 0.76;
  switch (state.pillars.metallurgy.tier) {
    case 4:
      return 1.0;
    case 3:
      return 0.85;
    case 2:
      return 0.65;
    case 1:
      return 0.42;
  }
}

export function getTradeCostMultiplier(state: GameState): number {
  const dip = state.pillars.diplomacy.tier;
  let mult = dip === 4 ? 1.0 : dip === 3 ? 1.2 : dip === 2 ? 1.45 : 1.75;
  if (state.kingdomId === 'ugarit') {
    mult *= 0.88; // Crossroads brokerage bonus
  }
  return mult;
}

export function getRoutePartnerNode(route: TradeRouteState, homeNode: NodeId): NodeId | null {
  if (route.from === homeNode) return route.to;
  if (route.to === homeNode) return route.from;
  return null;
}

export function isRouteUsableByPlayer(state: GameState, route: TradeRouteState): boolean {
  const partner = getRoutePartnerNode(route, state.homeNode);
  if (!partner) return false;
  if (route.status === 'snapped') return false;
  if (state.nodes[partner].status === 'fallen') return false;
  if (route.kind === 'sea' && state.pillars.maritime.tier === 1) return false;
  if (state.pillars.diplomacy.tier === 1) return false;
  return true;
}

export function getEffectiveRoutePiracy(state: GameState, route: TradeRouteState): number {
  let risk = route.basePiracy + state.globalCollapseIndex * 0.003;
  if (route.kind === 'sea') {
    if (state.season === 'winter') risk += 0.25;
    if (state.pillars.maritime.tier === 3) risk += 0.14;
    if (state.pillars.maritime.tier === 2) risk += 0.26;
    if (state.districts?.harbor_quay?.status === 'fortified') risk -= 0.08;
    if (state.ministers?.admiral?.status === 'loyal') risk -= 0.06;
    if (state.customSeal?.craft === 'cedar_hull') risk -= 0.08;
  }
  if (route.status === 'strained') risk += 0.12;
  risk -= route.escortAssigned * 0.22;
  if (route.kind === 'sea' && state.warTable?.reroutedConvoysThisTurn) {
    risk *= 0.35;
  }
  return Math.max(0.04, Math.min(0.85, Number(risk.toFixed(2))));
}

export function getSuggestedRouteOrders(state: GameState, route: TradeRouteState): RouteOrder[] {
  const partnerId = getRoutePartnerNode(route, state.homeNode);
  if (!partnerId || !isRouteUsableByPlayer(state, route)) return [];

  const mult = getTradeCostMultiplier(state);
  const partner = state.nodes[partnerId];
  const orders: RouteOrder[] = [];

  // Primary import option depending on what partner exports
  const tinDry = state.turn >= state.seedProfile.tinCollapseTurn || state.routes.carchemish_assyria.status === 'snapped';

  if (partner.exports.includes('copper') && state.kingdomId !== 'alashiya') {
    orders.push({
      mode: 'import',
      sendResource: 'silver',
      sendAmount: Math.round(55 * mult),
      receiveResource: 'copper',
      receiveAmount: 45,
    });
  }
  if (partner.exports.includes('tin') && !tinDry) {
    orders.push({
      mode: 'import',
      sendResource: 'silver',
      sendAmount: Math.round(70 * mult),
      receiveResource: 'tin',
      receiveAmount: 4,
    });
  }
  if (partner.exports.includes('grain')) {
    orders.push({
      mode: 'import',
      sendResource: state.kingdomId === 'alashiya' ? 'copper' : 'silver',
      sendAmount: state.kingdomId === 'alashiya' ? 28 : Math.round(65 * mult),
      receiveResource: 'grain',
      receiveAmount: state.kingdomId === 'alashiya' ? 160 : 140,
    });
  }
  if (partner.exports.includes('timber')) {
    orders.push({
      mode: 'import',
      sendResource: 'silver',
      sendAmount: Math.round(45 * mult),
      receiveResource: 'timber',
      receiveAmount: 55,
    });
  }
  if (state.kingdomId === 'alashiya' && partner.needs.includes('copper')) {
    orders.push({
      mode: 'import',
      sendResource: 'copper',
      sendAmount: 35,
      receiveResource: 'silver',
      receiveAmount: 105,
    });
  }

  // Emergency Grain Aid to keep an ally from collapsing (prevents Sea Peoples wave + keeps trade artery open!)
  if (partner.needs.includes('grain')) {
    orders.push({
      mode: 'aid',
      sendResource: 'grain',
      sendAmount: 100,
    });
  }

  return orders;
}

export function getAssignedEscorts(state: GameState): { galleysAssigned: number; chariotsAssigned: number } {
  let galleysAssigned = 0;
  let chariotsAssigned = 0;
  for (const route of Object.values(state.routes)) {
    if (route.escortAssigned > 0) {
      if (route.kind === 'sea') galleysAssigned += route.escortAssigned;
      else chariotsAssigned += route.escortAssigned;
    }
  }
  return { galleysAssigned, chariotsAssigned };
}

export function computeTurnForecast(state: GameState): TurnForecast {
  const kingdom = KINGDOMS[state.kingdomId];
  const delta: Stockpile = {
    grain: 0,
    copper: 0,
    tin: 0,
    timber: 0,
    silver: 0,
    bronze: 0,
  };
  const warnings: string[] = [];

  // 1. Passive kingdom income (Alashiya mines + port silver tariffs)
  if (state.kingdomId === 'alashiya') {
    delta.copper += 45;
  }
  const activePlayerRoutes = Object.values(state.routes).filter((r) => isRouteUsableByPlayer(state, r));
  const tariffIncome =
    state.pillars.diplomacy.tier >= 2 && !state.warTable?.harborChainTrapArmed
      ? activePlayerRoutes.length * (state.kingdomId === 'ugarit' ? 18 : 11)
      : 0;
  const envoyBonus = state.districts?.envoy_hall?.status === 'fortified' ? 12 : 0;
  const heirTradeBonus = (state.courtIntrigue?.heirs ?? []).filter(
    (h) => h.status === 'court' && h.auraKind === 'trade',
  ).length * 6;
  const corruptionSkim = (state.smugglersCove?.harborCorruption ?? 0) >= 40 ? 6 : 0;
  delta.silver += tariffIncome + envoyBonus + heirTradeBonus - corruptionSkim;

  // 2. Harvest season grain yield
  if (state.season === 'harvest') {
    const drought = getDroughtSeverity(state);
    const agMult = getAgricultureYieldMultiplier(state.pillars.agriculture.tier);
    const terraceStatus = state.districts?.royal_terraces?.status;
    const terraceMult =
      terraceStatus === 'fortified'
        ? 1.18
        : terraceStatus === 'cannibalized' || terraceStatus === 'ruined'
          ? 0.8
          : 1.0;
    const yieldAmount = Math.round(kingdom.baseHarvestGrain * agMult * (1 - drought) * terraceMult);
    delta.grain += yieldAmount;
  }

  // 3. Seasonal timber burn (winter heating + kilns)
  delta.timber -= state.season === 'winter' ? 24 : 10;

  // 4. Population & army grain ration upkeep
  const rationMult =
    state.allocations.granaryRation === 'full'
      ? 1.0
      : state.allocations.granaryRation === 'tight'
        ? 0.72
        : 0.45;
  const stewardMult = state.ministers?.steward?.status === 'loyal' ? 0.9 : 1.0;
  const grainUpkeep = Math.round(kingdom.basePopulationGrainUpkeep * rationMult * stewardMult);
  delta.grain -= grainUpkeep;

  // 5. Scribal Archive funding
  if (state.allocations.scribeFunding === 'full') {
    delta.silver -= 28;
    delta.grain -= 18;
  } else if (state.allocations.scribeFunding === 'reduced') {
    delta.silver -= 12;
    delta.grain -= 8;
    warnings.push('Scribal Guild underfunded: Literacy stability will erode.');
  } else {
    warnings.push('Scribal Archive abandoned: Severe Literacy Pillar decay imminent!');
  }

  // 6. Foundry Bronze / Scrap smelting
  const batches = Math.max(0, state.allocations.bronzeBatches);
  const foundrymanLoyal = state.ministers?.foundryman?.status === 'loyal';
  const bronzeTimberPerBatch =
    state.districts?.foundry_quarter?.status === 'fortified'
      ? Math.max(1, BRONZE_BATCH_TIMBER - 1)
      : BRONZE_BATCH_TIMBER;
  if (batches > 0) {
    if (
      state.allocations.useScrapSmelting &&
      (state.pillars.metallurgy.tier <= 3 || state.stockpile.tin < BRONZE_BATCH_TIN)
    ) {
      delta.copper -= batches * SCRAP_BATCH_COPPER;
      delta.timber -= batches * Math.max(1, SCRAP_BATCH_TIMBER - (state.districts?.foundry_quarter?.status === 'fortified' ? 1 : 0));
      delta.bronze += batches * SCRAP_BATCH_OUTPUT + (foundrymanLoyal && batches >= 2 ? 1 : 0);
    } else {
      delta.copper -= batches * BRONZE_BATCH_COPPER;
      delta.tin -= batches * BRONZE_BATCH_TIN;
      delta.timber -= batches * bronzeTimberPerBatch;
      delta.bronze += batches * BRONZE_BATCH_OUTPUT + (foundrymanLoyal && batches >= 2 ? 1 : 0);
    }
  }

  // 7. Bloomery Iron Furnace
  const ironCost = getIronResearchCost(state);
  let ironPipsNext = state.ironPips;
  if (state.allocations.fundIronBloomery && state.ironPips < 12) {
    delta.timber -= ironCost.timber;
    delta.silver -= ironCost.silver;
    ironPipsNext = Math.min(12, state.ironPips + ironCost.pipsGain);
  }

  // 8. Wall Repair & Exodus Ark
  if (state.allocations.repairWalls) {
    delta.timber -= WALL_REPAIR_TIMBER;
  }
  if (state.allocations.buildExodusArk && state.exodusArks < 4) {
    const arkCost = getExodusArkCost(state);
    delta.timber -= arkCost.timber;
    delta.silver -= arkCost.silver;
    delta.bronze -= arkCost.bronze;
  }

  // 9. Route shipments & escort bronze upkeep
  const { galleysAssigned, chariotsAssigned } = getAssignedEscorts(state);
  for (const route of Object.values(state.routes)) {
    if (route.order && isRouteUsableByPlayer(state, route)) {
      delta[route.order.sendResource] -= route.order.sendAmount;
    }
  }

  // Military bronze upkeep (zero bronze upkeep once Tempered Iron is online!)
  const ironDiscount = state.ironStage === 'tempered' ? 0.25 : state.ironStage === 'early' ? 0.65 : 1.0;
  const militaryBronzeUpkeep = Math.round(
    (state.galleysTotal * 2 + state.chariotsTotal * 3 + (galleysAssigned + chariotsAssigned) * 2) *
      ironDiscount,
  );
  delta.bronze -= militaryBronzeUpkeep;

  // 10. Shipments arriving THIS turn
  for (const ship of state.inTransit) {
    if (ship.to === state.homeNode && ship.arrivesOnTurn <= state.turn) {
      delta[ship.resource] += ship.amount;
    }
  }

  // Compute projected stockpile
  const projected: Stockpile = {
    grain: state.stockpile.grain + delta.grain,
    copper: state.stockpile.copper + delta.copper,
    tin: state.stockpile.tin + delta.tin,
    timber: state.stockpile.timber + delta.timber,
    silver: state.stockpile.silver + delta.silver,
    bronze: state.stockpile.bronze + delta.bronze,
  };

  const unmetGrainDeficit = projected.grain < 0 ? Math.abs(projected.grain) : 0;
  const unmetBronzeDeficit = projected.bronze < 0 ? Math.abs(projected.bronze) : 0;

  if (unmetGrainDeficit > 0) {
    warnings.push(`Famine deficit of ${unmetGrainDeficit} Grain unless resolved in Decrees!`);
  }
  if (unmetBronzeDeficit > 0) {
    warnings.push(`Armory shortfall of ${unmetBronzeDeficit} Bronze: Metallurgy & defense will suffer.`);
  }
  if (projected.timber < 0) {
    warnings.push(`Timber shortfall (${Math.abs(projected.timber)}): Reduce smelting, iron, or repairs.`);
  }
  if (projected.silver < 0) {
    warnings.push(`Treasury deficit (${Math.abs(projected.silver)} Silver): Cancel orders or debase silver.`);
  }

  // Home defense power calculation
  const galleysHome = Math.max(0, state.galleysTotal - galleysAssigned);
  const chariotsHome = Math.max(0, state.chariotsTotal - chariotsAssigned);
  const combatMult = getMetallurgyCombatMultiplier(state);
  const egyptBonus = state.kingdomId === 'egypt' ? 1.12 : 1.0;
  const wallFactor = 0.55 + (state.citadelIntegrity / 100) * 0.45;
  const federateBonus = state.settledFederates * 12;
  const marshalBonus = state.ministers?.marshal?.status === 'loyal' ? 10 : 0;
  const ambushBonus =
    state.kingdomId === 'egypt' && (state.kingdomState?.nileAmbushCharges ?? 0) > 0 ? 22 : 0;
  const harborTrapBonus = state.warTable?.harborChainTrapArmed ? 18 : 0;
  const scoutBonus = state.seaPeoplesWaves.some(
    (w) => w.targetNode === state.homeNode && w.arrivesOnTurn <= state.turn + 1 && w.scouted,
  )
    ? 8
    : 0;
  const heirWallBonus = (state.courtIntrigue?.heirs ?? []).filter(
    (h) => h.status === 'leading_wall',
  ).length * 9;
  const baalMult = state.customSeal?.authority === 'baal' ? 1.1 : 1.0;
  const homeDefensePower = Math.round(
    ((galleysHome * 12 + chariotsHome * 15 + Math.max(0, projected.bronze) * 0.45) * combatMult +
      federateBonus +
      marshalBonus +
      ambushBonus +
      harborTrapBonus +
      scoutBonus +
      heirWallBonus) *
      wallFactor *
      egyptBonus *
      baalMult,
  );

  // Check imminent Sea Peoples wave
  const incomingWaves = state.seaPeoplesWaves.filter(
    (w) => w.targetNode === state.homeNode && w.arrivesOnTurn <= state.turn + 1,
  );
  if (incomingWaves.length > 0) {
    const strongest = Math.max(...incomingWaves.map((w) => w.strength));
    if (homeDefensePower < strongest) {
      warnings.push(
        `Incoming Sea Peoples force (~${strongest}) outmatches Home Defense (${homeDefensePower})!`,
      );
    }
  }

  const resources: ResourceId[] = ['grain', 'copper', 'tin', 'timber', 'silver', 'bronze'];
  for (const r of resources) {
    projected[r] = Math.round(projected[r]);
    delta[r] = Math.round(delta[r]);
  }

  return {
    resourceDelta: delta,
    projectedStockpile: projected,
    unmetGrainDeficit,
    unmetBronzeDeficit,
    homeDefensePower,
    galleysAvailable: galleysHome,
    chariotsAvailable: chariotsHome,
    ironPipsNext,
    warnings,
  };
}
