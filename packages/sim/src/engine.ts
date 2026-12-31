import { CONFLICTING_WITNESS_RUMORS } from './data/courtVoicesAndRumors.js';
import {
  getNeighborTransitionChronicle,
  pickCrisisVariant,
  pickSeasonalWeatherLine,
} from './data/crisesAndChronicles.js';
import { PALACE_DECREES } from './data/decrees.js';
import { DISPATCH_TEMPLATES, type DispatchTemplate } from './data/dispatches.js';
import { createInitialHeirs, THRONE_ROOM_CLASHES } from './data/royalHousehold.js';
import {
  DEFAULT_CUSTOM_SEAL,
  LIVER_ORACLE_SEEDS,
  SOLAR_ECLIPSE_EVENT,
} from './data/sealAndOracle.js';
import {
  createInitialRivalKings,
  createSeasonalSmugglerDeals,
} from './data/rivalKings.js';
import { createInitialNodes, createInitialRoutes, KINGDOMS, PILLAR_META } from './data/world.js';
import { buildAlternateMythQuotes, buildEpilogueReport } from './epilogue.js';
import {
  BRONZE_BATCH_COPPER,
  BRONZE_BATCH_OUTPUT,
  BRONZE_BATCH_TIMBER,
  BRONZE_BATCH_TIN,
  computeTurnForecast,
  getAssignedEscorts,
  getDroughtSeverity,
  getEffectiveRoutePiracy,
  getExodusArkCost,
  getIronResearchCost,
  getRoutePartnerNode,
  HARBOR_TRAP_BRONZE,
  HARBOR_TRAP_TIMBER,
  isRouteUsableByPlayer,
  SCRAP_BATCH_COPPER,
  SCRAP_BATCH_OUTPUT,
  SCRAP_BATCH_TIMBER,
  WALL_REPAIR_GAIN,
  WALL_REPAIR_TIMBER,
} from './forecast.js';
import {
  createInitialDistricts,
  createInitialMinisters,
  DISTRICT_FORTIFY_COST,
  getMinisterStatusFromLoyalty,
  MINISTER_FAVOR_COST_SILVER,
  REBIRTH_PROJECTS,
} from './scenarios.js';
import { chance, createPrng, generateSeedCode, nextFloat, nextInt, pick } from './prng.js';
import type {
  CampaignMode,
  ClayDispatch,
  CollapseSeedProfile,
  CounterOfferCondition,
  CounterOfferQuantity,
  CounterOfferSubstitute,
  CrisisEvent,
  CustomSealConfig,
  DistrictId,
  FiredTabletRecord,
  FlashpointId,
  GameAction,
  GameState,
  GhostDynastyEcho,
  KingdomId,
  NodeId,
  OmenId,
  PillarId,
  PillarState,
  PillarTier,
  ReceptionRating,
  ResourceId,
  SeaPeoplesGroup,
  Season,
  TurnAllocations,
} from './types.js';

const SEASONS: readonly Season[] = ['spring', 'summer', 'harvest', 'winter'];
const SEA_GROUPS: readonly SeaPeoplesGroup[] = ['sherden', 'peleset', 'tjeker', 'lukka', 'denyen'];

export interface NewGameConfig {
  kingdomId?: KingdomId;
  mode?: CampaignMode;
  seed?: string;
  omens?: OmenId[];
  customSeal?: CustomSealConfig;
  ghostEchoes?: GhostDynastyEcho[];
  flashpointId?: FlashpointId;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function defaultAllocations(): TurnAllocations {
  return {
    bronzeBatches: 0,
    useScrapSmelting: false,
    fundIronBloomery: false,
    granaryRation: 'full',
    scribeFunding: 'full',
    repairWalls: false,
    buildExodusArk: false,
  };
}

function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

function pickWeightedDispatch(
  state: GameState,
  items: readonly DispatchTemplate[],
): DispatchTemplate {
  let total = 0;
  for (const item of items) {
    total += item.weight;
  }
  const [r, nextP] = nextFloat(state.prng);
  state.prng = nextP;
  let cursor = r * total;
  for (const item of items) {
    cursor -= item.weight;
    if (cursor <= 0) return item;
  }
  return items[items.length - 1]!;
}

function generateDispatchesForTurn(state: GameState): ClayDispatch[] {
  const tinCollapsed =
    state.turn >= state.seedProfile.tinCollapseTurn ||
    state.routes.carchemish_assyria.status === 'snapped';
  const literacyTier = state.pillars.literacy.tier;

  const matchesEligibility = (t: DispatchTemplate, ignoreSeen = false): boolean => {
    if (!ignoreSeen && state.seenDispatchTemplates.includes(t.id)) return false;
    if (t.senderNode === state.homeNode) return false;
    if (t.kingdomOnly && !t.kingdomOnly.includes(state.kingdomId)) return false;
    if (t.eraOnly && t.eraOnly !== state.era) return false;
    if (t.requiresFlags && !t.requiresFlags.every((f) => state.narrativeFlags.includes(f))) {
      return false;
    }
    if (t.forbidsFlags && t.forbidsFlags.some((f) => state.narrativeFlags.includes(f))) {
      return false;
    }
    if (t.requiresMaxLiteracyTier && literacyTier > t.requiresMaxLiteracyTier) return false;
    if (t.requiresTinCollapsed && !tinCollapsed) return false;
    if (t.requiresAliveNode && state.nodes[t.requiresAliveNode].status === 'fallen') {
      // Allow a haunting "Ghost Letter" arriving 1 turn after a city falls!
      const fallenTurn = state.nodes[t.requiresAliveNode].fallenTurn;
      if (fallenTurn === undefined || state.turn - fallenTurn > 1) {
        return false;
      }
    }
    return true;
  };

  const candidates = DISPATCH_TEMPLATES.filter(
    (t) => state.turn >= t.minTurn && state.turn <= t.maxTurn && matchesEligibility(t, false),
  );

  const fallbackPool = DISPATCH_TEMPLATES.filter((t) => matchesEligibility(t, true));
  const pool = candidates.length >= 2 ? candidates : fallbackPool;

  // Diplomatic Order Tier 1 cuts off most foreign dispatches—leaving palace, oral rumors & raiders
  const filteredPool =
    state.pillars.diplomacy.tier === 1
      ? pool.filter((t) => t.senderNode === 'palace' || t.seal === 'sea_peoples')
      : pool;

  const usablePool = filteredPool.length > 0 ? filteredPool : pool;
  const count = state.turn === 1 ? 2 : Math.min(2, usablePool.length);
  const picked: ClayDispatch[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < count; i++) {
    const remaining = usablePool.filter((t) => !usedIds.has(t.id));
    if (remaining.length === 0) break;
    const tpl = pickWeightedDispatch(state, remaining);
    usedIds.add(tpl.id);
    if (!state.seenDispatchTemplates.includes(tpl.id)) {
      state.seenDispatchTemplates.push(tpl.id);
    }

    // Clear seen history only when almost all eligible templates have been seen
    if (state.seenDispatchTemplates.length >= DISPATCH_TEMPLATES.length - 4) {
      state.seenDispatchTemplates = [tpl.id];
    }

    const literacyDelayPenalty = literacyTier <= 2 ? 1 : 0;
    const lag = tpl.senderNode === 'palace' ? 0 : tpl.transitLag + literacyDelayPenalty;
    let oralRumorNote = tpl.oralRumorNote;
    if (!oralRumorNote && literacyTier <= 2) {
      const [rumor, nextP] = pick(state.prng, CONFLICTING_WITNESS_RUMORS);
      state.prng = nextP;
      oralRumorNote = rumor;
    }

    picked.push({
      id: `disp-${state.turn}-${i}-${tpl.id}`,
      templateId: tpl.id,
      senderNode: tpl.senderNode,
      senderName: tpl.senderName,
      senderTitle: tpl.senderTitle,
      seal: tpl.seal,
      sentTurn: Math.max(1, state.turn - lag),
      arrivedTurn: state.turn,
      title: tpl.title,
      body: tpl.body,
      oralRumorNote: literacyTier <= 2 ? oralRumorNote : undefined,
      chainTag: tpl.chainTag,
      mandatory: tpl.mandatory,
      choices: tpl.choices.map((c) => ({ ...c })),
      highlightNodes: [...tpl.highlightNodes],
      highlightResources: [...tpl.highlightResources],
    });
  }

  return picked;
}

export function createInitialState(config: NewGameConfig = {}): GameState {
  const kingdomId: KingdomId = config.kingdomId ?? 'ugarit';
  const mode: CampaignMode = config.mode ?? 'slice_6y';
  const seed = config.seed?.trim() || generateSeedCode();
  const omens: OmenId[] = [...(config.omens ?? [])];
  const kingdom = KINGDOMS[kingdomId];
  const maxTurns = mode === 'slice_6y' ? 24 : mode === 'grand_24y' ? 96 : 48;

  let prng = createPrng(seed);
  const [droughtOffset, p1] = nextInt(prng, 0, mode === 'slice_6y' ? 6 : 12);
  prng = p1;
  const [epicenterRoll, p2] = chance(prng, 0.5);
  prng = p2;
  const [quakeOffset, p3] = nextInt(prng, 0, mode === 'slice_6y' ? 5 : 10);
  prng = p3;
  const [tinOffset, p4] = nextInt(prng, 0, mode === 'slice_6y' ? 4 : 8);
  prng = p4;

  const isHistorical = omens.includes('historical_ugarit');
  const tinBase = omens.includes('tin_embargo')
    ? mode === 'slice_6y'
      ? 6
      : 10
    : mode === 'slice_6y'
      ? 13
      : 26;

  const seedProfile: CollapseSeedProfile = isHistorical
    ? {
        seed,
        droughtPeakTurn: mode === 'slice_6y' ? 16 : 32,
        droughtEpicenter: 'levant',
        quakeStormTurn: mode === 'slice_6y' ? 12 : 24,
        tinCollapseTurn: omens.includes('tin_embargo')
          ? mode === 'slice_6y'
            ? 6
            : 10
          : mode === 'slice_6y'
            ? 14
            : 28,
      }
    : {
        seed,
        droughtPeakTurn: (mode === 'slice_6y' ? 12 : mode === 'grand_24y' ? 28 : 24) + droughtOffset,
        droughtEpicenter: epicenterRoll ? 'anatolia' : 'levant',
        quakeStormTurn: (mode === 'slice_6y' ? 8 : mode === 'grand_24y' ? 20 : 16) + quakeOffset,
        tinCollapseTurn: tinBase + tinOffset,
      };

  const pillars = {} as Record<PillarId, PillarState>;
  const pillarIds: PillarId[] = ['metallurgy', 'literacy', 'maritime', 'agriculture', 'diplomacy'];
  for (const pid of pillarIds) {
    let tier: PillarTier = kingdom.startingPillars[pid];
    if (pid === 'literacy' && omens.includes('scribe_plague')) {
      tier = 2;
    }
    pillars[pid] = {
      id: pid,
      tier,
      stability: 82,
      history: [],
    };
  }

  const state: GameState = {
    version: 1,
    scenarioId: 'bronze_collapse_base',
    writingScript: 'cuneiform',
    era: 'bronze_collapse',
    turn: 1,
    maxTurns,
    yearIndex: 1,
    yearBce: 1192,
    season: 'spring',
    phase: 'kiln_desk',
    kingdomId,
    kingdomState: {
      nileAmbushCharges: kingdomId === 'egypt' ? 1 : 0,
      vassalsPruned: false,
      brokerageCount: 0,
      copperEmbargoesUsed: 0,
    },
    homeNode: kingdom.homeNode,
    mode,
    omens,
    seedProfile,
    prng,

    stockpile: { ...kingdom.startingStockpile },
    pillars,
    districts: createInitialDistricts(kingdomId),
    ministers: createInitialMinisters(kingdomId),
    rebirthProjectsCompleted: [],
    citadelIntegrity: 92,
    legitimacy: 78,
    scribes: kingdom.startingScribes,
    galleysTotal: kingdom.startingGalleys,
    chariotsTotal: kingdom.startingChariots,

    ironPips: kingdom.startingIronPips,
    ironStage: 'none',
    ironTemperedTurns: 0,
    exodusArks: 0,
    settledFederates: 0,
    federateGroups: [],
    refugeesSaved: 0,
    globalCollapseIndex: 14,

    nodes: createInitialNodes(kingdom.homeNode),
    routes: createInitialRoutes(),
    inTransit: [],
    seaPeoplesWaves: [
      {
        id: 'wave-init-1',
        group: 'sherden',
        strength: 28,
        targetNode: kingdom.homeNode,
        arrivesOnTurn: mode === 'slice_6y' ? 4 : 6,
        origin: 'Western Aegean',
        kind: 'fleet',
      },
    ],
    warTable: {
      scoutSkiffsTotal: kingdomId === 'hattusa' ? 1 : 2,
      scoutSkiffsUsedThisTurn: 0,
      reroutedConvoysThisTurn: false,
      harborChainTrapArmed: false,
      refugeeCamp: null,
    },
    kilnState: {
      brittleBronzeStock: 0,
      cedarStokedThisTurn: false,
      propagandaBackfireUntilTurn: 0,
    },
    diplomacy: {
      envoySentThisTurn: false,
      counterOfferUsedDispatchIds: [],
      whisperHeat: 0,
      forgeriesExposed: 0,
      royalMarriageNode: null,
      lastEnvoyLog: null,
    },
    courtIntrigue: {
      activeClash: null,
      lastClashTurn: 0,
      ministerEvidence: {},
      heirs: createInitialHeirs(kingdomId),
      scribeFocusLens: 'ledger',
      witnessPairs: [],
    },
    customSeal: config.customSeal ? { ...config.customSeal } : { ...DEFAULT_CUSTOM_SEAL },
    rituals: {
      sealRecarvedInEra: false,
      scriptReformEnacted: false,
      activeOracle: null,
      activeEclipse: null,
      eclipseOccurred: false,
    },
    ghostEchoes: config.ghostEchoes ?? [],
    rivalKings: createInitialRivalKings(kingdom.homeNode),
    exiledMonarch: null,
    smugglersCove: {
      unlocked: false,
      harborCorruption: 0,
      dealsUsedThisTurn: 0,
      deals: createSeasonalSmugglerDeals(1),
    },

    activeDispatches: [],
    seenDispatchTemplates: [],
    narrativeFlags: [],
    pendingObligations: [],

    allocations: defaultAllocations(),
    signedDecreesThisTurn: [],
    enactedDecreeIds: [],
    pendingPillarDowngrades: [],

    activeCrisis: null,
    turnEventsLog: [
      `Year 1 (1192 BCE), Spring — ${kingdom.ruler} opens the Royal Archive of ${kingdom.name}.`,
    ],
    firedTablets: [],
    epilogue: null,
    actionCount: 0,
  };

  state.activeDispatches = generateDispatchesForTurn(state);
  if (config.flashpointId) {
    state.flashpointId = config.flashpointId;
    if (config.flashpointId === 'final_week_ugarit') {
      state.maxTurns = 8;
      state.citadelIntegrity = 54;
      state.galleysTotal = 1;
      state.globalCollapseIndex = 58;
      state.seaPeoplesWaves = [
        {
          id: 'fp-ug-armada',
          group: 'sherden',
          strength: 46,
          targetNode: 'ugarit',
          arrivesOnTurn: 2,
          origin: 'Western Quay',
          kind: 'fleet',
        },
      ];
      state.turnEventsLog.push('FLASHPOINT: The Final Week of Ugarit — seven enemy ships sight the quay!');
    } else if (config.flashpointId === 'battle_nile_delta') {
      state.maxTurns = 10;
      state.kingdomState.nileAmbushCharges = 2;
      state.globalCollapseIndex = 52;
      state.seaPeoplesWaves = [
        { id: 'fp-eg-1', group: 'peleset', strength: 42, targetNode: 'pi_ramesses', arrivesOnTurn: 2, origin: 'Pelusiac Mouth', kind: 'fleet' },
        { id: 'fp-eg-2', group: 'sherden', strength: 52, targetNode: 'pi_ramesses', arrivesOnTurn: 4, origin: 'Canopic Mouth', kind: 'fleet' },
        { id: 'fp-eg-3', group: 'denyen', strength: 58, targetNode: 'pi_ramesses', arrivesOnTurn: 7, origin: 'Delta Bar', kind: 'fleet' },
      ];
      state.turnEventsLog.push('FLASHPOINT: Battle of the Nile Delta — hold the river mouths against three armadas!');
    } else if (config.flashpointId === 'starving_lion_gate') {
      state.maxTurns = 10;
      state.stockpile.grain = 110;
      state.globalCollapseIndex = 60;
      state.kingdomState.vassalsPruned = false;
      state.ministers.marshal.loyalty = 38;
      state.ministers.steward.loyalty = 35;
      state.seedProfile.droughtPeakTurn = 3;
      state.turnEventsLog.push('FLASHPOINT: The Starving Lion Gate — survive peak drought with restless vassals!');
    } else if (config.flashpointId === 'last_copper_island') {
      state.maxTurns = 12;
      state.stockpile.tin = 0;
      state.globalCollapseIndex = 48;
      state.smugglersCove.unlocked = true;
      for (const r of Object.values(state.routes)) {
        if (r.kind === 'sea' && r.to === 'ugarit') r.status = 'snapped';
      }
      state.turnEventsLog.push('FLASHPOINT: The Last Copper Island — tin severed! Race through Smuggler’s Cove and Iron.');
    }
  }
  if (state.ghostEchoes && state.ghostEchoes.length > 0) {
    const echo = state.ghostEchoes[0]!;
    if (echo.endingId === 'iron_dawn') {
      state.ironPips = clamp(state.ironPips + 1, 0, 12);
      state.turnEventsLog.push(
        `GHOST ECHO: Traders arrive bearing iron slag stamped with ${echo.ruler}’s seal (+1 Iron Pip).`,
      );
    } else if (echo.endingId === 'exodus_fleet') {
      state.stockpile.grain += 15;
      state.refugeesSaved += 20;
      state.turnEventsLog.push(
        `GHOST ECHO: Survivors from ${echo.ruler}’s cedar ark fleet land with barley jars (+15 Grain, +20 Refugees).`,
      );
    } else {
      state.turnEventsLog.push(
        `GHOST ECHO: Scribes whisper warnings from the final decree of ${echo.ruler} (${echo.endingTitle}).`,
      );
    }
  }
  return state;
}

function recordTablet(
  state: GameState,
  headline: string,
  quote: string,
  category: FiredTabletRecord['category'],
): void {
  const tier = state.pillars.literacy.tier;
  state.firedTablets.push({
    turn: state.turn,
    yearBce: state.yearBce,
    season: state.season,
    headline,
    quote,
    literacyTierAtFiring: tier,
    damaged: tier <= 2,
    category,
  });
}

function recordRivalMemory(
  state: GameState,
  nodeId: NodeId,
  memory: string,
  oath?: 'honored' | 'broken',
): void {
  const rk = state.rivalKings?.[nodeId];
  if (!rk) return;
  rk.lastMemory = memory;
  if (oath === 'honored') rk.oathsHonored += 1;
  else if (oath === 'broken') rk.oathsBroken += 1;
}

function applyPillarStabilityDelta(state: GameState, pid: PillarId, delta: number): void {
  const p = state.pillars[pid];
  p.stability = clamp(p.stability + delta, 0, 100);
  if (p.stability <= 0 && p.tier > 1 && !state.pendingPillarDowngrades.includes(pid)) {
    state.pendingPillarDowngrades.push(pid);
  }
}

function adjustMinisterLoyalty(state: GameState, pid: PillarId, delta: number): void {
  const minister = Object.values(state.ministers).find((m) => m.pillarId === pid);
  if (!minister || minister.status === 'exiled') return;
  minister.loyalty = clamp(minister.loyalty + delta, 0, 100);
  minister.status = getMinisterStatusFromLoyalty(minister.loyalty);
  if (minister.status === 'plotting') {
    state.turnEventsLog.push(
      `COURT INTRIGUE: ${minister.name} (${minister.title}) is plotting against the throne!`,
    );
  }
}

function executePillarDowngrade(
  state: GameState,
  pid: PillarId,
  voluntary: boolean,
  cause: string,
): void {
  const p = state.pillars[pid];
  if (p.tier <= 1) return;

  const fromTier = p.tier;
  const toTier = (p.tier - 1) as PillarTier;
  p.tier = toTier;
  p.stability = 68;
  p.history.push({ turn: state.turn, fromTier, toTier, cause });
  state.pendingPillarDowngrades = state.pendingPillarDowngrades.filter((id) => id !== pid);

  adjustMinisterLoyalty(state, pid, -24);

  // Voluntary dismantling extracts desperate emergency salvage!
  if (voluntary) {
    switch (pid) {
      case 'metallurgy':
        state.stockpile.bronze += 24;
        state.turnEventsLog.push('Dismantled Royal Forges: Salvaged +24 Bronze from palace armories.');
        break;
      case 'literacy':
        state.citadelIntegrity = clamp(state.citadelIntegrity + 16, 0, 100);
        state.chariotsTotal += 1;
        state.scribes = Math.max(0, state.scribes - 6);
        state.turnEventsLog.push('Conscripted Archive Scribes: +16 Citadel Integrity, +1 Chariot Levy.');
        break;
      case 'maritime':
        state.stockpile.timber += 80;
        state.stockpile.silver += 60;
        state.galleysTotal = Math.max(0, state.galleysTotal - 1);
        state.turnEventsLog.push('Broke Up Merchant Hulls: Salvaged +80 Timber and +60 Silver.');
        break;
      case 'agriculture':
        state.stockpile.grain += 145;
        state.refugeesSaved += 120;
        state.turnEventsLog.push('Abandoned Outer Estates: Seized +145 Grain into the inner citadel.');
        break;
      case 'diplomacy':
        state.stockpile.silver += 135;
        state.turnEventsLog.push('Repudiated Great King Oaths: Kept +135 Silver in the royal vault.');
        break;
    }
  } else {
    state.turnEventsLog.push(
      `PILLAR COLLAPSED: ${PILLAR_META[pid].name} fell from Tier ${fromTier} to Tier ${toTier} (${PILLAR_META[pid].tiers[toTier].title}).`,
    );
  }

  // Maritime Tier 1 permanently severs sea trade routes
  if (pid === 'maritime' && toTier === 1) {
    for (const r of Object.values(state.routes)) {
      if (r.kind === 'sea' && (r.from === state.homeNode || r.to === state.homeNode)) {
        r.status = 'snapped';
        r.escortAssigned = 0;
        r.order = undefined;
      }
    }
  }

  recordTablet(
    state,
    `${PILLAR_META[pid].name} Fell to Tier ${toTier}`,
    voluntary
      ? `By desperate decree, we dismantled ${PILLAR_META[pid].tiers[fromTier].title} to survive another season.`
      : `${PILLAR_META[pid].tiers[fromTier].title} collapsed under the weight of the catastrophe.`,
    'collapse',
  );
}

function generateCrisisForTurn(state: GameState, forecastDefense: number): CrisisEvent | null {
  // 1. Check arriving Sea Peoples wave targeting home node
  const arrivingWaveIdx = state.seaPeoplesWaves.findIndex(
    (w) => w.targetNode === state.homeNode && w.arrivesOnTurn <= state.turn,
  );
  if (arrivingWaveIdx !== -1) {
    const wave = state.seaPeoplesWaves[arrivingWaveIdx]!;
    state.seaPeoplesWaves.splice(arrivingWaveIdx, 1);

    const groupName = wave.group.charAt(0).toUpperCase() + wave.group.slice(1);
    const { galleysAssigned } = getAssignedEscorts(state);
    const galleysHome = Math.max(0, state.galleysTotal - galleysAssigned);
    const canSally = state.pillars.maritime.tier >= 3 && galleysHome >= 1 && state.stockpile.bronze >= 8;
    const canHarborChains = state.pillars.maritime.tier >= 2;
    const canFederate =
      state.pillars.diplomacy.tier >= 2 &&
      state.stockpile.grain >= 85 &&
      state.legitimacy >= 35 &&
      state.settledFederates < 3;
    const canBribe = state.stockpile.silver >= 75;

    const effectiveStrength =
      state.kingdomId === 'egypt' ? Math.min(92, wave.strength + 8) : wave.strength;
    const ambushNote =
      state.kingdomId === 'egypt' && state.kingdomState.nileAmbushCharges > 0
        ? ` Nile Mouth Ambush armed (${state.kingdomState.nileAmbushCharges} charge${state.kingdomState.nileAmbushCharges > 1 ? 's' : ''}, +22 defense included).`
        : '';

    const raidVariant = pickCrisisVariant(state.prng, 'sea_peoples_raid', {
      groupName,
      waveKind: wave.kind,
      origin: wave.origin,
      homeNodeName: state.nodes[state.homeNode].name,
      severity: effectiveStrength,
      forecastDefense,
      kingdomId: state.kingdomId,
      ambushNote,
    });
    state.prng = raidVariant.prng;

    return {
      id: `crisis-raid-${state.turn}`,
      kind: 'sea_peoples_raid',
      title: raidVariant.title,
      description: raidVariant.description,
      targetNode: state.homeNode,
      severity: effectiveStrength,
      group: wave.group,
      stances: [
        {
          id: 'sally_force',
          label: 'Sally Forth & Crush the Landing',
          requirementText: 'Maritime ≥ T3, 1+ Home Galley, 8 Bronze',
          available: canSally,
          lockedReason: !canSally ? 'Requires Maritime T3+, 1 unescorted Home Galley & 8 Bronze' : undefined,
          riskLabel: forecastDefense >= effectiveStrength ? 'Low Risk' : 'High Risk',
          summary:
            forecastDefense >= effectiveStrength
              ? 'Decisive counter-strike: shatter the force cleanly (-8 Bronze, +10 Legitimacy).'
              : 'Outnumbered sally: heavy bronze/hull losses (-14 Bronze, moderate wall damage).',
        },
        {
          id: 'harbor_chains',
          label: 'Draw Harbor Chains & Hold Citadel',
          requirementText: 'Maritime ≥ T2',
          available: canHarborChains,
          lockedReason: !canHarborChains ? 'Harbor chains already lost (Maritime T1)' : undefined,
          riskLabel: 'Moderate Risk',
          summary: 'Protect the inner palace and kiln (-8 to -16 Walls), sacrificing outer docks (-14 Maritime Stability).',
        },
        {
          id: 'settle_federates',
          label: 'Offer Frontier Settlement Pact',
          requirementText: 'Diplomacy ≥ T2, 85 Grain, Mandate ≥ 35% (<3 Pacts)',
          available: canFederate,
          lockedReason: !canFederate ? 'Requires Diplomacy T2+, 85 Grain, Mandate ≥ 35%, and fewer than 3 pacts' : undefined,
          riskLabel: 'Moderate Risk',
          summary:
            'Grant coastal villages to the migrants (-85 Grain, -16 Legitimacy, -14 Diplomacy Stability, -6 Walls). Gains +12 permanent defense & advances The New Peoples ending.',
        },
        {
          id: 'bribe_divert',
          label: 'Pay Silver & Divert Fleet Elsewhere',
          requirementText: '75 Silver',
          available: canBribe,
          lockedReason: !canBribe ? 'Requires 75 Silver' : undefined,
          riskLabel: 'Low Risk',
          summary: 'Pay 75 Silver to steer raiders toward a rival coast (spares walls, hurts regional stability).',
        },
        {
          id: 'endure_assault',
          label: 'Brace Behind Barred Gates',
          available: true,
          riskLabel: 'Desperate',
          summary: 'Absorb the assault with whatever garrison remains on the ramparts.',
        },
      ],
    };
  }

  // 2. Earthquake Storm check
  const quakeChance = state.omens.includes('great_tremor') ? 0.28 : 0.14;
  const nearQuakePeak = Math.abs(state.turn - state.seedProfile.quakeStormTurn) <= 2;
  const [quakeHit, nextP] = chance(state.prng, nearQuakePeak ? quakeChance * 2.1 : quakeChance * 0.55);
  state.prng = nextP;

  if (state.turn >= 3 && quakeHit) {
    const quakeVariant = pickCrisisVariant(state.prng, 'earthquake', {
      homeNodeName: state.nodes[state.homeNode].name,
      severity: 45,
      forecastDefense,
      kingdomId: state.kingdomId,
    });
    state.prng = quakeVariant.prng;

    return {
      id: `crisis-quake-${state.turn}`,
      kind: 'earthquake',
      title: quakeVariant.title,
      description: quakeVariant.description,
      targetNode: state.homeNode,
      severity: 45,
      stances: [
        {
          id: 'save_kiln_archive',
          label: 'Brace the Royal Archive & Kiln',
          available: true,
          riskLabel: 'Moderate Risk',
          summary: 'Protect Literacy Pillar & scribes; outer walls take -16 Integrity.',
        },
        {
          id: 'shore_walls',
          label: 'Rush Timber to the Outer Bastions',
          requirementText: '30 Timber',
          available: state.stockpile.timber >= 30,
          lockedReason: state.stockpile.timber < 30 ? 'Requires 30 Timber' : undefined,
          riskLabel: 'Low Risk',
          summary: 'Spend 30 Timber to limit wall loss (-4 Walls) while archive suffers minor cracks (-12 Literacy).',
        },
        {
          id: 'salvage_granaries',
          label: 'Dig Out the Collapsed Granaries',
          available: true,
          riskLabel: 'Moderate Risk',
          summary: 'Save food stores (+45 Grain salvaged); walls suffer -14 Integrity & -14 Literacy.',
        },
      ],
    };
  }

  // 3. Plotting Minister / Low-Legitimacy Domestic Conspiracy (probabilistic, no per-turn spam)
  const plottingMinister = Object.values(state.ministers).find((m) => m.status === 'plotting');
  if ((state.legitimacy <= 38 || Boolean(plottingMinister)) && state.turn >= 4) {
    const [plotHit, nextPlotPrng] = chance(state.prng, plottingMinister ? 0.32 : 0.22);
    state.prng = nextPlotPrng;
    if (plotHit) {
      const plotVariant = pickCrisisVariant(state.prng, 'palace_conspiracy', {
        homeNodeName: state.nodes[state.homeNode].name,
        severity: 50,
        forecastDefense,
        kingdomId: state.kingdomId,
        ministerName: plottingMinister?.name,
        ministerTitle: plottingMinister?.title,
      });
      state.prng = plotVariant.prng;

      return {
        id: `crisis-unrest-${state.turn}`,
        kind: 'palace_conspiracy',
        title: plotVariant.title,
        description: plotVariant.description,
        targetNode: state.homeNode,
        severity: 50,
        stances: [
          {
            id: 'silver_amnesty',
            label: 'Distribute Royal Silver & Grain Dole',
            requirementText: '50 Silver & 50 Grain',
            available: state.stockpile.silver >= 50 && state.stockpile.grain >= 50,
            lockedReason: 'Requires 50 Silver and 50 Grain',
            riskLabel: 'Low Risk',
            summary: 'Restore +22 Legitimacy and calm the courtyard (+24 loyalty to plotting minister).',
          },
          {
            id: 'martial_purge',
            label: 'Suppress Conspirators With Chariots',
            available: true,
            riskLabel: 'High Risk',
            summary: 'Hold order (+10 Legitimacy, exiles plotting minister) at cost of -12 Citadel Integrity and -16 Literacy Stability.',
          },
        ],
      };
    }
  }

  // 4. Labor Strike (Egypt tomb-builders from T8, or any kingdom at low legitimacy from T6)
  const egyptStrikeEligible =
    state.kingdomId === 'egypt' &&
    state.turn >= 8 &&
    (state.legitimacy <= 68 || state.globalCollapseIndex >= 32);
  const universalStrikeEligible = state.turn >= 6 && state.legitimacy <= 52;
  if (egyptStrikeEligible || universalStrikeEligible) {
    const [strikeHit, nextStrikePrng] = chance(
      state.prng,
      egyptStrikeEligible ? 0.24 : 0.16,
    );
    state.prng = nextStrikePrng;
    if (strikeHit) {
      const strikeVariant = pickCrisisVariant(state.prng, 'labor_strike', {
        homeNodeName: state.nodes[state.homeNode].name,
        severity: 42,
        forecastDefense,
        kingdomId: state.kingdomId,
      });
      state.prng = strikeVariant.prng;

      return {
        id: `crisis-strike-${state.turn}`,
        kind: 'labor_strike',
        title: strikeVariant.title,
        description: strikeVariant.description,
        targetNode: state.homeNode,
        severity: 42,
        stances: [
          {
            id: 'pay_grain_arrears',
            label: 'Release Emergency Grain & Silver Arrears',
            requirementText: '90 Grain & 60 Silver',
            available: state.stockpile.grain >= 90 && state.stockpile.silver >= 60,
            lockedReason: 'Requires 90 Grain and 60 Silver',
            riskLabel: 'Low Risk',
            summary: 'Settle wages cleanly (-90 Grain, -60 Silver, +16 Legitimacy, +10 Literacy Stability).',
          },
          {
            id: 'marshal_medjay_guards',
            label: 'Send Royal Guards & Confiscate Tools',
            available: true,
            riskLabel: 'High Risk',
            summary: 'Force them back to work (+12 Bronze salvaged, -16 Legitimacy, -10 Walls, -12 Agriculture Stability).',
          },
        ],
      };
    }
  }

  // 5. Seasonal Drought & Famine Spike (Summer or Harvest, T5+)
  if (
    (state.season === 'summer' || state.season === 'harvest') &&
    state.turn >= 5 &&
    (state.globalCollapseIndex >= 22 || state.stockpile.grain < 200)
  ) {
    const [droughtHit, nextDroughtPrng] = chance(state.prng, 0.16);
    state.prng = nextDroughtPrng;
    if (droughtHit) {
      const droughtVariant = pickCrisisVariant(state.prng, 'drought_spike', {
        homeNodeName: state.nodes[state.homeNode].name,
        severity: 44,
        forecastDefense,
        kingdomId: state.kingdomId,
      });
      state.prng = droughtVariant.prng;

      return {
        id: `crisis-drought-${state.turn}`,
        kind: 'drought_spike',
        title: droughtVariant.title,
        description: droughtVariant.description,
        targetNode: state.homeNode,
        severity: 44,
        stances: [
          {
            id: 'open_royal_cisterns',
            label: 'Buy Water Carts & Emergency Barley',
            requirementText: '45 Silver',
            available: state.stockpile.silver >= 45,
            lockedReason: state.stockpile.silver < 45 ? 'Requires 45 Silver' : undefined,
            riskLabel: 'Low Risk',
            summary: 'Spend 45 Silver to bring emergency water & barley relief (+35 Grain, +6 Legitimacy, -4 Agriculture Stability).',
          },
          {
            id: 'ration_the_granaries',
            label: 'Ration the Royal Granaries',
            available: true,
            riskLabel: 'Moderate Risk',
            summary: 'Stretch existing grain stores (-30 Grain, -8 Legitimacy) to protect the Agriculture Pillar.',
          },
          {
            id: 'abandon_dry_fields',
            label: 'Hold Inner Vaults & Abandon Dry Fields',
            available: true,
            riskLabel: 'High Risk',
            summary: 'Focus only on inner citadel vaults (+20 Silver saved, -14 Agriculture Stability, -10 Legitimacy).',
          },
        ],
      };
    }
  }

  return null;
}

function advanceSeasonAndDominoes(state: GameState): void {
  const forecast = computeTurnForecast(state);

  // 1. Apply staged Phase 2 economy & launch trade shipments
  const ironCost = getIronResearchCost(state);
  if (state.allocations.fundIronBloomery && state.ironPips < 12) {
    if (state.stockpile.timber >= ironCost.timber && state.stockpile.silver >= ironCost.silver) {
      state.stockpile.timber -= ironCost.timber;
      state.stockpile.silver -= ironCost.silver;
      state.ironPips = Math.min(12, state.ironPips + ironCost.pipsGain);
      state.turnEventsLog.push(`Bloomery Iron Furnace advanced to ${state.ironPips}/12 pips.`);
      if (state.ironPips >= 12 && state.ironStage === 'none') {
        state.ironStage = 'early';
        state.turnEventsLog.push(
          'BREAKTHROUGH: Early Bloomery Iron unlocked! Tin dependency broken (4 turns to Tempered Iron).',
        );
        recordTablet(
          state,
          'First Iron Blades Pulled From the Bloomery',
          'Our smiths drew tough grey iron from red hill-ore without a single grain of eastern tin.',
          'pivot',
        );
      }
    }
  } else if (state.ironStage === 'early') {
    state.ironTemperedTurns += 1;
    if (state.ironTemperedTurns >= (state.mode === 'slice_6y' ? 2 : 4)) {
      state.ironStage = 'tempered';
      state.turnEventsLog.push(
        'MASTERY: Quenched & Tempered Iron mastered! Full combat power with near-zero bronze upkeep.',
      );
    }
  }

  // Smelting (includes Fortified Foundry Quarter -1 Timber/batch & Loyal Foundryman +1 Bronze on 2+ batches)
  const batches = Math.max(0, state.allocations.bronzeBatches);
  const foundryFortified = state.districts?.foundry_quarter?.status === 'fortified';
  const foundrymanLoyal = state.ministers?.foundryman?.status === 'loyal';
  if (batches > 0) {
    if (
      state.allocations.useScrapSmelting &&
      (state.pillars.metallurgy.tier <= 3 || state.stockpile.tin < BRONZE_BATCH_TIN)
    ) {
      const scrapTimberPerBatch = Math.max(1, SCRAP_BATCH_TIMBER - (foundryFortified ? 1 : 0));
      const affordable = Math.min(
        batches,
        Math.floor(state.stockpile.copper / SCRAP_BATCH_COPPER),
        Math.floor(state.stockpile.timber / scrapTimberPerBatch),
      );
      if (affordable > 0) {
        state.stockpile.copper -= affordable * SCRAP_BATCH_COPPER;
        state.stockpile.timber -= affordable * scrapTimberPerBatch;
        state.stockpile.bronze += affordable * SCRAP_BATCH_OUTPUT + (foundrymanLoyal && affordable >= 2 ? 1 : 0);
        if (state.kilnState) {
          state.kilnState.brittleBronzeStock += affordable;
        }
      }
    } else {
      const bronzeTimberPerBatch = Math.max(1, BRONZE_BATCH_TIMBER - (foundryFortified ? 1 : 0));
      const affordable = Math.min(
        batches,
        Math.floor(state.stockpile.copper / BRONZE_BATCH_COPPER),
        Math.floor(state.stockpile.tin / BRONZE_BATCH_TIN),
        Math.floor(state.stockpile.timber / bronzeTimberPerBatch),
      );
      if (affordable > 0) {
        state.stockpile.copper -= affordable * BRONZE_BATCH_COPPER;
        state.stockpile.tin -= affordable * BRONZE_BATCH_TIN;
        state.stockpile.timber -= affordable * bronzeTimberPerBatch;
        state.stockpile.bronze += affordable * BRONZE_BATCH_OUTPUT + (foundrymanLoyal && affordable >= 2 ? 1 : 0);
      }
    }
  }

  // Wall repairs & Exodus Ark
  if (state.allocations.repairWalls && state.stockpile.timber >= WALL_REPAIR_TIMBER) {
    state.stockpile.timber -= WALL_REPAIR_TIMBER;
    const repairGain = WALL_REPAIR_GAIN + (state.customSeal?.authority === 'lions' ? 5 : 0);
    state.citadelIntegrity = clamp(state.citadelIntegrity + repairGain, 0, 100);
    state.turnEventsLog.push(
      `Citadel bastions mended (+${repairGain} Integrity${state.customSeal?.authority === 'lions' ? '; Twin Lions seal bonus' : ''}).`,
    );
  }

  if (state.allocations.buildExodusArk && state.exodusArks < 4) {
    const arkCost = getExodusArkCost(state);
    if (
      state.stockpile.timber >= arkCost.timber &&
      state.stockpile.silver >= arkCost.silver &&
      state.stockpile.bronze >= arkCost.bronze
    ) {
      state.stockpile.timber -= arkCost.timber;
      state.stockpile.silver -= arkCost.silver;
      state.stockpile.bronze -= arkCost.bronze;
      state.exodusArks += 1;
      state.turnEventsLog.push(`Secret Exodus Ark Hull #${state.exodusArks}/4 completed in the coves.`);
      if (state.exodusArks === 4) {
        recordTablet(
          state,
          'The Four Exodus Arks Stand Ready',
          'Four cedar-ribbed transports sit stocked with seed barley and clay archives, awaiting the king’s signal.',
          'pivot',
        );
      }
    }
  }

  // Launch outgoing route orders into maritime/overland transit
  for (const route of Object.values(state.routes)) {
    if (!route.order || !isRouteUsableByPlayer(state, route)) continue;
    const partnerId = getRoutePartnerNode(route, state.homeNode)!;
    const order = route.order;
    if (state.stockpile[order.sendResource] >= order.sendAmount) {
      state.stockpile[order.sendResource] -= order.sendAmount;
      const piracyRisk = getEffectiveRoutePiracy(state, route);
      const [raided, nextP] = chance(state.prng, piracyRisk);
      state.prng = nextP;

      if (raided) {
        state.turnEventsLog.push(
          `PIRACY ON ${route.label.toUpperCase()}: Raiders intercepted our shipment! Only 40% got through.`,
        );
        applyPillarStabilityDelta(state, 'maritime', -8);
      }
      const deliveryFactor = raided ? 0.4 : 1.0;

      if (order.mode === 'aid') {
        // Fulfill obligations or bolster neighbor directly
        const sentAmt = Math.round(order.sendAmount * deliveryFactor);
        state.nodes[partnerId].stability = clamp(state.nodes[partnerId].stability + Math.round(sentAmt / 6), 0, 100);
        state.nodes[partnerId].trust = clamp(state.nodes[partnerId].trust + 12, 0, 100);
        recordRivalMemory(state, partnerId, 'Received emergency grain aid.', 'honored');
        for (const ob of state.pendingObligations) {
          if (!ob.fulfilled && ob.targetNode === partnerId && ob.resource === order.sendResource) {
            ob.fulfilled = true;
            applyPillarStabilityDelta(state, 'diplomacy', 10);
            state.turnEventsLog.push(`Fulfilled treaty oath: ${ob.label}.`);
          }
        }
      } else if (order.receiveResource && order.receiveAmount) {
        const recv = Math.round(order.receiveAmount * deliveryFactor);
        const rerouteDelay = route.kind === 'sea' && state.warTable?.reroutedConvoysThisTurn ? 1 : 0;
        state.inTransit.push({
          id: `ship-${state.turn}-${route.id}`,
          routeId: route.id,
          from: partnerId,
          to: state.homeNode,
          resource: order.receiveResource,
          amount: recv,
          arrivesOnTurn: state.turn + route.transitTurns + rerouteDelay,
          escorted: route.escortAssigned > 0,
          kind: 'import',
        });
      }
    }
    route.order = undefined;
  }

  // Deliver shipments arriving this turn
  const stillInTransit = [];
  for (const ship of state.inTransit) {
    if (ship.arrivesOnTurn <= state.turn) {
      state.stockpile[ship.resource] += ship.amount;
      state.turnEventsLog.push(
        `Shipment arrived from ${state.nodes[ship.from].name}: +${ship.amount} ${ship.resource.toUpperCase()}.`,
      );
    } else {
      stillInTransit.push(ship);
    }
  }
  state.inTransit = stillInTransit;

  // Apply base seasonal income, harvest, upkeep, and rations
  const kingdom = KINGDOMS[state.kingdomId];
  if (state.kingdomId === 'alashiya') {
    state.stockpile.copper += 45;
  }
  const activePlayerRoutes = Object.values(state.routes).filter((r) => isRouteUsableByPlayer(state, r));
  const tariffIncome =
    state.pillars.diplomacy.tier >= 2 && !state.warTable?.harborChainTrapArmed
      ? activePlayerRoutes.length * (state.kingdomId === 'ugarit' ? 18 : 11)
      : 0;
  const envoyBonus = state.districts?.envoy_hall?.status === 'fortified' ? 12 : 0;
  const heirTradeBonus =
    (state.courtIntrigue?.heirs ?? []).filter(
      (h) => h.status === 'court' && h.auraKind === 'trade',
    ).length * 6;
  const corruptionSkim = (state.smugglersCove?.harborCorruption ?? 0) >= 40 ? 6 : 0;
  state.stockpile.silver = Math.max(
    0,
    state.stockpile.silver + tariffIncome + envoyBonus + heirTradeBonus - corruptionSkim,
  );

  if (state.season === 'harvest') {
    const drought = getDroughtSeverity(state);
    const agMult =
      state.pillars.agriculture.tier === 4
        ? 1
        : state.pillars.agriculture.tier === 3
          ? 0.8
          : state.pillars.agriculture.tier === 2
            ? 0.55
            : 0.3;
    const terraceStatus = state.districts?.royal_terraces?.status;
    const terraceMult =
      terraceStatus === 'fortified'
        ? 1.18
        : terraceStatus === 'cannibalized' || terraceStatus === 'ruined'
          ? 0.8
          : 1.0;
    const harvestGain = Math.round(kingdom.baseHarvestGrain * agMult * (1 - drought) * terraceMult);
    state.stockpile.grain += harvestGain;
    state.turnEventsLog.push(
      `Harvest yield: +${harvestGain} Grain (Drought severity ${Math.round(drought * 100)}%).`,
    );
  }

  // Timber & military bronze upkeep
  const timberBurn = state.season === 'winter' ? 24 : 10;
  state.stockpile.timber = Math.max(0, state.stockpile.timber - timberBurn);

  const { galleysAssigned, chariotsAssigned } = getAssignedEscorts(state);
  const ironDiscount = state.ironStage === 'tempered' ? 0.25 : state.ironStage === 'early' ? 0.65 : 1.0;
  const bronzeUpkeep = Math.round(
    (state.galleysTotal * 2 + state.chariotsTotal * 3 + (galleysAssigned + chariotsAssigned) * 2) *
      ironDiscount,
  );
  if (state.stockpile.bronze >= bronzeUpkeep) {
    state.stockpile.bronze -= bronzeUpkeep;
  } else {
    const gap = bronzeUpkeep - state.stockpile.bronze;
    state.stockpile.bronze = 0;
    applyPillarStabilityDelta(state, 'metallurgy', -(10 + gap));
    state.turnEventsLog.push(`Bronze armory shortfall (-${gap}): Metallurgy stability eroded.`);
  }

  // Grain rationing & starvation check (includes Loyal Steward -10% upkeep)
  const rationMult =
    state.allocations.granaryRation === 'full'
      ? 1.0
      : state.allocations.granaryRation === 'tight'
        ? 0.72
        : 0.45;
  const stewardMult = state.ministers?.steward?.status === 'loyal' ? 0.9 : 1.0;
  const grainNeeded = Math.round(kingdom.basePopulationGrainUpkeep * rationMult * stewardMult);
  if (state.allocations.granaryRation === 'tight') {
    state.legitimacy = clamp(state.legitimacy - 4, 0, 100);
  } else if (state.allocations.granaryRation === 'starvation') {
    state.legitimacy = clamp(state.legitimacy - 11, 0, 100);
    applyPillarStabilityDelta(state, 'agriculture', -12);
    applyPillarStabilityDelta(state, 'literacy', -8);
  } else {
    state.legitimacy = clamp(state.legitimacy + 2, 0, 100);
  }

  if (state.stockpile.grain >= grainNeeded) {
    state.stockpile.grain -= grainNeeded;
  } else {
    state.stockpile.grain = 0;
    state.legitimacy = clamp(state.legitimacy - 16, 0, 100);
    state.citadelIntegrity = clamp(state.citadelIntegrity - 8, 0, 100);
    applyPillarStabilityDelta(state, 'agriculture', -22);
    applyPillarStabilityDelta(state, 'literacy', -14);
    state.turnEventsLog.push('FAMINE: Granaries ran dry! Unrest surged and scribes fled the archive.');
  }

  // Scribe Guild upkeep — rising regional chaos drains the archive; Fortified House of Tablets & Loyal Archivist protect it
  const tabletsBonus = state.districts?.house_of_tablets?.status === 'fortified' ? 2 : 0;
  const archivistBonus = state.ministers?.archivist?.status === 'loyal' ? 2 : 0;
  const chaosArchiveDrain =
    (state.globalCollapseIndex >= 72 ? -3 : state.globalCollapseIndex >= 45 ? -1 : 2) +
    tabletsBonus +
    archivistBonus;
  if (state.allocations.scribeFunding === 'full') {
    if (state.stockpile.silver >= 28 && state.stockpile.grain >= 18) {
      state.stockpile.silver -= 28;
      state.stockpile.grain -= 18;
      applyPillarStabilityDelta(state, 'literacy', chaosArchiveDrain);
    } else {
      applyPillarStabilityDelta(state, 'literacy', -18);
      state.scribes = Math.max(0, state.scribes - 2);
      state.turnEventsLog.push('Could not pay full Scribal Guild stipends: Literacy stability dropped.');
    }
  } else if (state.allocations.scribeFunding === 'reduced') {
    state.stockpile.silver = Math.max(0, state.stockpile.silver - 12);
    state.stockpile.grain = Math.max(0, state.stockpile.grain - 8);
    applyPillarStabilityDelta(state, 'literacy', -13);
    state.scribes = Math.max(0, state.scribes - 1);
  } else {
    applyPillarStabilityDelta(state, 'literacy', -26);
    state.scribes = Math.max(0, state.scribes - 3);
  }

  // Check overdue diplomatic obligations
  const activeObligations = [];
  for (const ob of state.pendingObligations) {
    if (ob.fulfilled) continue;
    if (state.turn >= ob.dueOnTurn) {
      applyPillarStabilityDelta(state, 'diplomacy', -18);
      state.nodes[ob.targetNode].trust = clamp(state.nodes[ob.targetNode].trust - 22, 0, 100);
      state.nodes[ob.targetNode].stability = clamp(state.nodes[ob.targetNode].stability - 15, 0, 100);
      state.turnEventsLog.push(`BROKEN OATH: Failed to deliver ${ob.label}!`);
      recordRivalMemory(state, ob.targetNode, 'Broke a sworn treaty oath.', 'broken');
      recordTablet(
        state,
        `Broken Treaty With ${state.nodes[ob.targetNode].name}`,
        `We pledged ${ob.amount} ${ob.resource} to ${state.nodes[ob.targetNode].name}, yet sent empty air.`,
        'dispatch',
      );
    } else {
      activeObligations.push(ob);
    }
  }
  state.pendingObligations = activeObligations;

  // 2. Systemic Dominoes: Eastern Tin Severance + Neighbor AI Collapse + Living Sea Peoples spawning
  if (
    state.turn === state.seedProfile.tinCollapseTurn &&
    state.routes.carchemish_assyria.status !== 'snapped'
  ) {
    state.routes.carchemish_assyria.status = 'snapped';
    state.turnEventsLog.push(
      'SYSTEMIC SHOCK: Eastern Overland Tin Caravans permanently severed beyond the Euphrates!',
    );
    recordTablet(
      state,
      'The Tin Road Snaps',
      'No tin mules crossed the Tigris this season. Without tin, the Bronze Age itself begins to die.',
      'collapse',
    );
  }

  const paceMult =
    state.mode === 'slice_6y' ? 1.75 : state.mode === 'grand_24y' ? 0.62 : 1.0;
  for (const node of Object.values(state.nodes)) {
    if (node.isPlayer || node.status === 'fallen') continue;
    let drain = (2.2 + state.globalCollapseIndex * 0.055) * paceMult;
    if (node.id === 'mycenae') drain *= 1.45; // Aegean collapses first historically
    if (node.id === 'pi_ramesses') drain *= 0.45; // Egypt endures longest
    if (node.id === 'hattusa' && state.seedProfile.droughtEpicenter === 'anatolia') drain *= 1.3;

    const [variance, nextP] = nextInt(state.prng, -2, 3);
    state.prng = nextP;
    const prevStatus = node.status;
    node.stability = clamp(Math.round(node.stability - drain + variance), 0, 100);

    if (node.stability <= 0) {
      node.status = 'fallen';
      node.fallenTurn = state.turn;
      state.globalCollapseIndex = clamp(state.globalCollapseIndex + 16, 0, 100);
      recordRivalMemory(state, node.id, 'Fled the ash of their fallen capital.');
      const chron = getNeighborTransitionChronicle(node.id, 'fallen');
      state.turnEventsLog.push(chron.log);
      recordTablet(
        state,
        `${node.name} Turned to Ash`,
        chron.fallenTabletQuote,
        'collapse',
      );

      // Snap connected trade routes
      for (const r of Object.values(state.routes)) {
        if (r.from === node.id || r.to === node.id) {
          r.status = 'snapped';
          r.escortAssigned = 0;
          r.order = undefined;
        }
      }

      // Dynamic Living Sea Peoples: Fallen neighbor spawns a real migrant armada/ox-cart wave!
      const [group, pG] = pick(state.prng, SEA_GROUPS);
      state.prng = pG;
      const historicalBonus =
        state.omens.includes('historical_ugarit') && node.id === 'hattusa' ? 14 : 0;
      const strength = clamp(
        42 + Math.round(state.globalCollapseIndex * 0.52) + historicalBonus,
        42,
        95,
      );
      state.seaPeoplesWaves.push({
        id: `wave-fall-${state.turn}-${node.id}`,
        group,
        strength,
        targetNode: state.homeNode,
        arrivesOnTurn: state.turn + 2,
        origin: `Ruins of ${node.name}`,
        kind: node.id === 'hattusa' || node.id === 'carchemish' ? 'ox_cart' : 'fleet',
      });
    } else if (node.stability < 35) {
      node.status = 'besieged';
      if (prevStatus !== 'besieged') {
        state.turnEventsLog.push(getNeighborTransitionChronicle(node.id, 'besieged').log);
      }
    } else if (node.stability < 62) {
      node.status = 'strained';
      if (prevStatus === 'thriving') {
        state.turnEventsLog.push(getNeighborTransitionChronicle(node.id, 'strained').log);
      }
    } else {
      node.status = 'thriving';
    }
  }

  // Periodic Sea Peoples escalation even before neighbors fall
  const raidInterval =
    state.era === 'iron_rebirth'
      ? 6
      : state.mode === 'slice_6y'
        ? 3
        : state.mode === 'grand_24y'
          ? 5
          : 4;
  const hasUpcomingWave = state.seaPeoplesWaves.some((w) => w.targetNode === state.homeNode);
  if (!hasUpcomingWave && state.turn % raidInterval === 0 && state.turn < state.maxTurns - 1) {
    const [group, pG] = pick(state.prng, SEA_GROUPS);
    state.prng = pG;
    const strength =
      state.era === 'iron_rebirth'
        ? clamp(52 + Math.round((state.turn - 48) * 0.55), 52, 82)
        : clamp(
            34 + Math.round(state.turn * (state.mode === 'slice_6y' ? 2.4 : state.mode === 'grand_24y' ? 0.95 : 1.35)),
            36,
            92,
          );
    state.seaPeoplesWaves.push({
      id: `wave-sea-${state.turn}`,
      group,
      strength,
      targetNode: state.homeNode,
      arrivesOnTurn: state.turn + 2,
      origin: 'Eastern Mediterranean',
      kind: state.season === 'winter' ? 'ox_cart' : 'fleet',
    });
  }

  // Agriculture Tier 1 famine defection feeds raiders
  if (state.pillars.agriculture.tier === 1) {
    state.legitimacy = clamp(state.legitimacy - 6, 0, 100);
    state.globalCollapseIndex = clamp(state.globalCollapseIndex + 4, 0, 100);
  }

  // Global collapse rises naturally with time (and plateaus during Iron Rebirth)
  const collapseStep =
    state.era === 'iron_rebirth' ? 0 : state.mode === 'slice_6y' ? 3 : state.mode === 'grand_24y' ? 1 : 2;
  state.globalCollapseIndex = clamp(state.globalCollapseIndex + collapseStep, 0, 100);

  // Subtle historical check: auto-collapse any remaining 0-stability pillars before next turn
  for (const pid of [...state.pendingPillarDowngrades]) {
    executePillarDowngrade(state, pid, false, 'Unchecked systemic collapse');
  }

  // 3. Fire a summary tablet for the season if none fired this turn
  const firedThisTurn = state.firedTablets.some((t) => t.turn === state.turn);
  if (!firedThisTurn) {
    const literacyTier = state.pillars.literacy.tier;
    const summaryQuote =
      literacyTier >= 3
        ? `Granaries held ${state.stockpile.grain} grain and ${state.stockpile.bronze} bronze as ${state.season} closed.`
        : `Tally notches cut by hearthlight; walls stood at ${state.citadelIntegrity > 50 ? 'firm' : 'cracked'} masonry.`;
    recordTablet(
      state,
      `Season Ledger — ${state.yearBce} BCE (${state.season.toUpperCase()})`,
      summaryQuote,
      'dispatch',
    );
  }

  // 4. Check defeat or campaign completion
  if (state.citadelIntegrity <= 0) {
    state.citadelIntegrity = 0;
    state.phase = 'epilogue';
    state.epilogue = buildEpilogueReport(state, 'kiln_baked_silence');
    return;
  }

  if (state.turn >= state.maxTurns) {
    state.phase = 'epilogue';
    state.epilogue = buildEpilogueReport(state);
    return;
  }

  // 5. Advance clock to next Season
  state.turn += 1;
  const seasonIdx = (state.turn - 1) % 4;
  state.season = SEASONS[seasonIdx]!;
  state.yearIndex = Math.floor((state.turn - 1) / 4) + 1;
  state.yearBce = 1192 - (state.yearIndex - 1);
  state.phase = 'kiln_desk';
  state.activeCrisis = null;
  state.signedDecreesThisTurn = [];
  if (state.kilnState) {
    state.kilnState.cedarStokedThisTurn = false;
  }
  if (state.diplomacy) {
    state.diplomacy.envoySentThisTurn = false;
    state.diplomacy.whisperHeat = Math.max(0, state.diplomacy.whisperHeat - 8);
    state.diplomacy.counterOfferUsedDispatchIds = [];
  }
  if (state.courtIntrigue) {
    // Watchful scribes gather written trial proof on plotting ministers by next season
    for (const m of Object.values(state.ministers)) {
      if (m.status === 'plotting' && state.courtIntrigue.ministerEvidence[m.id] === 'watched') {
        state.courtIntrigue.ministerEvidence[m.id] = 'intercepted';
        state.turnEventsLog.push(
          `Watchful scribe caught ${m.name} passing a coded clay note — ready for public trial!`,
        );
      }
    }
    // Passive royal heir court auras
    for (const heir of state.courtIntrigue.heirs) {
      if (heir.status === 'court') {
        if (heir.auraKind === 'mandate') {
          state.legitimacy = clamp(state.legitimacy + 3, 0, 100);
        } else if (heir.auraKind === 'literacy') {
          applyPillarStabilityDelta(state, 'literacy', 3);
        }
      } else if (
        heir.status === 'marriage_pledge' &&
        heir.deployedNode &&
        state.nodes[heir.deployedNode]?.status === 'fallen'
      ) {
        heir.status = 'captured';
        state.legitimacy = clamp(state.legitimacy - 10, 0, 100);
        state.turnEventsLog.push(
          `TRAGEDY: ${heir.name} was captured when ${state.nodes[heir.deployedNode].name} fell!`,
        );
      }
    }
    // Spawn a Throne Room Clash every 3 seasons starting Turn 3
    if (
      !state.courtIntrigue.activeClash &&
      state.turn >= 3 &&
      state.turn - state.courtIntrigue.lastClashTurn >= 3
    ) {
      const [clashSeed, nextClashPrng] = pick(state.prng, THRONE_ROOM_CLASHES);
      state.prng = nextClashPrng;
      const mA = state.ministers[clashSeed.ministerA];
      const mB = state.ministers[clashSeed.ministerB];
      if (mA.status !== 'exiled' && mB.status !== 'exiled') {
        state.courtIntrigue.activeClash = {
          ...clashSeed,
          compromiseCostSilver: 30,
        };
        state.courtIntrigue.lastClashTurn = state.turn;
      }
    }
    state.courtIntrigue.witnessPairs = [];
  }
  if (state.customSeal) {
    if (state.customSeal.authority === 'maat') {
      state.legitimacy = clamp(state.legitimacy + 3, 0, 100);
    }
    if (state.customSeal.legacy === 'scroll_stylus') {
      applyPillarStabilityDelta(state, 'literacy', 2);
    }
  }
  if (state.rituals) {
    if (state.writingScript === 'alphabet') {
      state.pillars.literacy.tier = 4;
      state.pillars.literacy.stability = Math.max(state.pillars.literacy.stability, 88);
    }
    if (
      !state.rituals.activeOracle &&
      state.season === 'spring' &&
      state.yearIndex >= 2
    ) {
      const [oracleSeed, nextOraclePrng] = pick(state.prng, LIVER_ORACLE_SEEDS);
      state.prng = nextOraclePrng;
      state.rituals.activeOracle = { ...oracleSeed, turn: state.turn };
    }
    if (
      !state.rituals.eclipseOccurred &&
      !state.rituals.activeEclipse &&
      (state.turn === 14 || state.globalCollapseIndex >= 55)
    ) {
      state.rituals.eclipseOccurred = true;
      state.rituals.activeEclipse = { ...SOLAR_ECLIPSE_EVENT, turn: state.turn };
    }
  }
  if (state.rivalKings) {
    for (const rk of Object.values(state.rivalKings)) {
      const node = state.nodes[rk.nodeId];
      if (!node || node.isPlayer) continue;
      if (node.trust >= 78) rk.stance = 'blood_brother';
      else if (node.trust >= 52) rk.stance = 'cordial';
      else if (node.trust >= 32) rk.stance = 'suspicious';
      else rk.stance = 'bitter_rival';
      if (node.trust >= 65 || state.pillars.literacy.tier >= 4) {
        rk.agendaRevealed = true;
      }
      if (
        node.status === 'fallen' &&
        !state.exiledMonarch &&
        !state.narrativeFlags.includes(`exiled_spawned_${node.id}`)
      ) {
        state.narrativeFlags.push(`exiled_spawned_${node.id}`);
        state.exiledMonarch = {
          nodeId: node.id,
          rulerName: rk.rulerName,
          originName: node.name,
          arrivedTurn: state.turn,
        };
        state.turnEventsLog.push(
          `EXILED MONARCH: ${rk.rulerName} has fled fallen ${node.name} and begs sanctuary at our gate!`,
        );
      }
    }
  }
  if (state.smugglersCove) {
    const anySnapped = Object.values(state.routes).some(
      (r) => getRoutePartnerNode(r, state.homeNode) && r.status === 'snapped',
    );
    if (!state.smugglersCove.unlocked && (state.globalCollapseIndex > 35 || anySnapped)) {
      state.smugglersCove.unlocked = true;
      state.turnEventsLog.push(
        'UNDERGROUND COVE: Smuggler lanterns flickered open below the outer cliffs.',
      );
    }
    state.smugglersCove.dealsUsedThisTurn = 0;
    state.smugglersCove.deals = createSeasonalSmugglerDeals(state.turn);
  }
  if (state.warTable) {
    state.warTable.scoutSkiffsUsedThisTurn = 0;
    state.warTable.reroutedConvoysThisTurn = false;
    if (!state.warTable.refugeeCamp) {
      const troubledNeighbors = Object.values(state.nodes).filter(
        (n) => !n.isPlayer && (n.status === 'fallen' || n.status === 'besieged'),
      );
      const [spawnRoll, nextCampPrng] = chance(state.prng, state.globalCollapseIndex >= 14 ? 0.4 : 0.25);
      state.prng = nextCampPrng;
      const shouldSpawn =
        troubledNeighbors.length > 0 ||
        (state.turn >= 2 && spawnRoll) ||
        (state.turn === 3 && !state.narrativeFlags.some((f) => f.startsWith('refugee_camp_')));
      if (shouldSpawn) {
        const pool =
          troubledNeighbors.length > 0
            ? troubledNeighbors
            : Object.values(state.nodes).filter((n) => !n.isPlayer && n.status !== 'fallen');
        const [originNode, nextOriginPrng] = pick(state.prng, pool);
        state.prng = nextOriginPrng;
        const [famBonus, nextFamPrng] = nextInt(state.prng, 0, 50);
        state.prng = nextFamPrng;
        state.warTable.refugeeCamp = {
          id: `camp-${state.turn}`,
          originNode: originNode.id,
          originName: originNode.name,
          families: 60 + famBonus,
          arrivedTurn: state.turn,
        };
        state.turnEventsLog.push(
          `Displaced families fleeing ${originNode.name} have pitched a refugee camp outside our walls.`,
        );
      }
    }
  }

  const [weatherLine, nextWeatherPrng] = pickSeasonalWeatherLine(
    state.prng,
    state.season,
    state.globalCollapseIndex,
  );
  state.prng = nextWeatherPrng;
  const seasonTitle = state.season.charAt(0).toUpperCase() + state.season.slice(1);
  state.turnEventsLog.push(
    `Year ${state.yearIndex} (${state.yearBce} BCE), ${seasonTitle} — ${weatherLine}`,
  );

  // Act IV Iron Rebirth transition in 24-Year Grand Collapse mode!
  if (state.mode === 'grand_24y' && state.turn === 49 && state.era === 'bronze_collapse') {
    state.era = 'iron_rebirth';
    state.globalCollapseIndex = Math.max(40, state.globalCollapseIndex - 10);
    if (state.rituals) {
      state.rituals.sealRecarvedInEra = false;
    }
    state.turnEventsLog.push(
      'ACT IV: THE IRON REBIRTH — You endured the 12-Year Collapse! Upward Rebirth Projects are now unlocked (royal seal may be recarved).',
    );
    recordTablet(
      state,
      'Threshold of the Iron Age — Act IV Begins',
      'Twelve winters of ash lie behind us. Now the remnant turns from destruction to the long work of rebuilding.',
      'pivot',
    );
  }
  state.allocations = {
    ...defaultAllocations(),
    granaryRation: state.allocations.granaryRation,
    scribeFunding: state.allocations.scribeFunding,
  };
  state.activeDispatches = generateDispatchesForTurn(state);
  if (state.courtIntrigue && state.pillars.literacy.tier <= 2 && state.activeDispatches.length > 0) {
    const firstDisp = state.activeDispatches[0]!;
    const [rumorA, p1] = pick(state.prng, CONFLICTING_WITNESS_RUMORS);
    state.prng = p1;
    const altRumors = CONFLICTING_WITNESS_RUMORS.filter((r) => r !== rumorA);
    const [rumorB, p2] = pick(state.prng, altRumors.length > 0 ? altRumors : CONFLICTING_WITNESS_RUMORS);
    state.prng = p2;
    const [realSide, p3] = pick(state.prng, ['a', 'b'] as const);
    state.prng = p3;
    state.courtIntrigue.witnessPairs.push({
      dispatchId: firstDisp.id,
      witnessA: { name: 'Panicked Fisherman', claim: rumorA, voucher: 'admiral' },
      witnessB: { name: 'Harbor Captain', claim: rumorB, voucher: 'marshal' },
      realSide,
    });
  }

  // Keep turn log concise (preserve latest season transition note + forecast hint)
  if (forecast.warnings.length > 0 && state.turnEventsLog.length > 10) {
    state.turnEventsLog = state.turnEventsLog.slice(-8);
  }
}

export function getCounterOfferCost(
  quantityMode: CounterOfferQuantity,
  substitute: CounterOfferSubstitute,
): { resource: ResourceId; amount: number } {
  const mult = quantityMode === 'half' ? 0.5 : 1;
  if (substitute === 'copper') return { resource: 'copper', amount: Math.round(14 * mult) };
  if (substitute === 'timber') return { resource: 'timber', amount: Math.round(24 * mult) };
  if (substitute === 'bronze') return { resource: 'bronze', amount: Math.round(8 * mult) };
  return { resource: 'silver', amount: Math.round(28 * mult) };
}

export function evaluateCounterOfferReception(
  state: GameState,
  dispatchId: string,
  quantityMode: CounterOfferQuantity,
  substitute: CounterOfferSubstitute,
  condition: CounterOfferCondition,
): { rating: ReceptionRating; acceptChance: number; summary: string } {
  const disp = state.activeDispatches.find((d) => d.id === dispatchId);
  const senderNode = disp && disp.senderNode !== 'palace' ? state.nodes[disp.senderNode] : null;
  const trust = senderNode?.trust ?? 50;
  const desperate = senderNode?.status === 'strained' || senderNode?.status === 'besieged';
  const dipTier = state.pillars.diplomacy.tier;

  let score = 48 + Math.round((trust - 50) * 0.45) + (dipTier - 2) * 8;
  if (desperate) score += 12;
  if (quantityMode === 'full') score += 16;
  else score -= 14;

  if (substitute === 'bronze') score += 14;
  else if (substitute === 'copper') score += 8;
  else if (substitute === 'timber') score += 6;

  if (condition === 'tin_road') score -= 10;
  else if (condition === 'naval_escort') score -= 6;
  else if (condition === 'royal_pledge') score -= 4;

  if (state.customSeal?.craft === 'scales') score += 12;

  const acceptChance = clamp(Math.round(score), 12, 95);
  const rating: ReceptionRating =
    acceptChance >= 76
      ? 'generous'
      : acceptChance >= 56
        ? 'fair'
        : acceptChance >= 36
          ? 'tense'
          : 'insulting';

  const summary =
    rating === 'generous'
      ? `Likely welcomed (${acceptChance}% acceptance)`
      : rating === 'fair'
        ? `Reasonable terms (${acceptChance}% acceptance)`
        : rating === 'tense'
          ? `Risky counter (${acceptChance}% acceptance)`
          : `May offend envoy (${acceptChance}% acceptance)`;

  return { rating, acceptChance, summary };
}

export function applyAction(prevState: GameState, action: GameAction): GameState {
  if (prevState.phase === 'epilogue') {
    return prevState;
  }

  const state = cloneState(prevState);
  state.actionCount += 1;

  switch (action.type) {
    case 'ANSWER_DISPATCH': {
      if (state.phase !== 'kiln_desk') return prevState;
      const disp = state.activeDispatches.find((d) => d.id === action.dispatchId);
      if (!disp || disp.answeredChoiceId) return prevState;
      const choice = disp.choices.find((c) => c.id === action.choiceId);
      if (!choice) return prevState;

      disp.answeredChoiceId = choice.id;
      const eff = choice.effect;

      if (eff.resources) {
        for (const [res, amt] of Object.entries(eff.resources) as [ResourceId, number][]) {
          state.stockpile[res] = Math.max(0, state.stockpile[res] + amt);
        }
      }
      if (eff.legitimacy) {
        state.legitimacy = clamp(state.legitimacy + eff.legitimacy, 0, 100);
      }
      if (eff.citadelIntegrity) {
        state.citadelIntegrity = clamp(state.citadelIntegrity + eff.citadelIntegrity, 0, 100);
      }
      if (eff.scribes) {
        state.scribes = Math.max(0, state.scribes + eff.scribes);
      }
      if (eff.ironPips) {
        state.ironPips = clamp(state.ironPips + eff.ironPips, 0, 12);
        if (state.ironPips >= 12 && state.ironStage === 'none') {
          state.ironStage = 'early';
        }
      }
      if (eff.pillarStability) {
        for (const [pid, delta] of Object.entries(eff.pillarStability) as [PillarId, number][]) {
          applyPillarStabilityDelta(state, pid, delta);
        }
      }
      if (eff.nodeTrust) {
        for (const [nid, delta] of Object.entries(eff.nodeTrust) as [NodeId, number][]) {
          state.nodes[nid].trust = clamp(state.nodes[nid].trust + delta, 0, 100);
        }
      }
      if (eff.nodeStability) {
        for (const [nid, delta] of Object.entries(eff.nodeStability) as [NodeId, number][]) {
          state.nodes[nid].stability = clamp(state.nodes[nid].stability + delta, 0, 100);
        }
      }
      if (eff.createObligation) {
        state.pendingObligations.push({
          id: `ob-${state.turn}-${state.actionCount}`,
          targetNode: eff.createObligation.targetNode,
          resource: eff.createObligation.resource,
          amount: eff.createObligation.amount,
          dueOnTurn: state.turn + eff.createObligation.dueInTurns,
          label: eff.createObligation.label,
          fulfilled: false,
        });
      }
      if (eff.spawnRefugees) {
        state.refugeesSaved += eff.spawnRefugees;
      }
      if (eff.exodusArks) {
        state.exodusArks = Math.min(4, state.exodusArks + eff.exodusArks);
      }
      if (eff.settledFederates) {
        state.settledFederates += eff.settledFederates;
      }
      if (eff.setFlag && !state.narrativeFlags.includes(eff.setFlag)) {
        state.narrativeFlags.push(eff.setFlag);
      }
      if (eff.archiveQuote) {
        recordTablet(state, disp.title, eff.archiveQuote, 'dispatch');
      }

      if (disp.senderNode !== 'palace') {
        const memory =
          choice.tone === 'aid'
            ? 'Honored our urgent plea with royal aid.'
            : choice.tone === 'bargain'
              ? 'Struck a hard bargain at the archive table.'
              : choice.tone === 'refuse'
                ? 'Turned away our couriers empty-handed.'
                : `Answered our clay tablet in season ${state.turn}.`;
        recordRivalMemory(
          state,
          disp.senderNode,
          memory,
          choice.tone === 'aid' ? 'honored' : choice.tone === 'refuse' ? 'broken' : undefined,
        );
      }

      state.turnEventsLog.push(`Stamped reply to "${disp.title}": ${choice.label}.`);
      return state;
    }

    case 'SUBMIT_COUNTER_OFFER': {
      if (state.phase !== 'kiln_desk') return prevState;
      const disp = state.activeDispatches.find((d) => d.id === action.dispatchId);
      if (!disp || disp.answeredChoiceId || disp.senderNode === 'palace') return prevState;

      const cost = getCounterOfferCost(action.quantityMode, action.substitute);
      if (state.stockpile[cost.resource] < cost.amount) return prevState;

      const senderNode = state.nodes[disp.senderNode];
      const evalRes = evaluateCounterOfferReception(
        state,
        action.dispatchId,
        action.quantityMode,
        action.substitute,
        action.condition,
      );

      // Payment according to substitute & quantity (affordability verified above)
      state.stockpile[cost.resource] -= cost.amount;

      const [accepted, nextPrng] = chance(state.prng, evalRes.acceptChance / 100);
      state.prng = nextPrng;
      disp.answeredChoiceId = 'counter_offer';
      if (state.diplomacy && !state.diplomacy.counterOfferUsedDispatchIds.includes(disp.id)) {
        state.diplomacy.counterOfferUsedDispatchIds.push(disp.id);
      }

      if (accepted) {
        senderNode.trust = clamp(senderNode.trust + 6, 0, 100);
        state.legitimacy = clamp(state.legitimacy + 4, 0, 100);
        let condNote = 'terms revised';
        if (action.condition === 'tin_road') {
          state.stockpile.tin += 4;
          condNote = 'tin shipment promised (+4 Tin)';
        } else if (action.condition === 'naval_escort') {
          state.citadelIntegrity = clamp(state.citadelIntegrity + 6, 0, 100);
          condNote = 'escort squadron pledged (+6 Walls)';
        } else if (action.condition === 'royal_pledge') {
          senderNode.trust = clamp(senderNode.trust + 8, 0, 100);
          condNote = 'royal oath renewed (+8 Trust)';
        }
        recordRivalMemory(state, senderNode.id, 'Accepted our revised counter-offer.', 'honored');
        recordTablet(
          state,
          `Counter-Offer Accepted: ${disp.title}`,
          `${senderNode.name} accepted our ${action.quantityMode} counter in ${action.substitute === 'none' ? 'silver' : action.substitute} (${condNote}).`,
          'dispatch',
        );
        state.turnEventsLog.push(
          `Counter-offer accepted by ${senderNode.name} (${evalRes.rating.toUpperCase()} — ${condNote}).`,
        );
      } else {
        senderNode.trust = clamp(senderNode.trust - 8, 0, 100);
        state.legitimacy = clamp(state.legitimacy - 4, 0, 100);
        recordRivalMemory(state, senderNode.id, 'Resented our pared-down counter-offer.');
        recordTablet(
          state,
          `Counter-Offer Rejected: ${disp.title}`,
          `The envoy from ${senderNode.name} turned back angry at our pared terms.`,
          'dispatch',
        );
        state.turnEventsLog.push(
          `Counter-offer rejected by ${senderNode.name} (-8 Trust, -4 Mandate).`,
        );
      }
      return state;
    }

    case 'SEND_PROACTIVE_ENVOY': {
      if (state.phase !== 'relief_map') return prevState;
      if (!state.diplomacy || state.diplomacy.envoySentThisTurn) return prevState;
      const target = state.nodes[action.targetNode];
      if (!target || target.isPlayer || target.status === 'fallen') return prevState;

      const usingCounterfeit = Boolean(action.counterfeit);
      const archivistLoyal = state.ministers?.archivist?.status === 'loyal';
      const forgeSurcharge = usingCounterfeit && !archivistLoyal ? 25 : 0;

      if (action.purpose === 'relief_plea') {
        if (state.stockpile.silver < 35 + forgeSurcharge) return prevState;
        state.stockpile.silver -= 35 + forgeSurcharge;
        if (target.id === 'alashiya') {
          state.stockpile.copper += 18;
          state.diplomacy.lastEnvoyLog = `${target.name} dispatched +18 Copper ingots in answer to our plea.`;
        } else if (target.id === 'carchemish' || target.id === 'assyria') {
          state.stockpile.tin += 5;
          state.diplomacy.lastEnvoyLog = `${target.name} released +5 Tin bars along the northern caravan track.`;
        } else {
          state.stockpile.grain += 50;
          state.diplomacy.lastEnvoyLog = `${target.name} opened its quay stores (+50 Grain).`;
        }
        target.trust = clamp(target.trust + (usingCounterfeit ? 0 : 4), 0, 100);
        recordRivalMemory(state, target.id, 'Answered our emergency envoy plea for supplies.');
      } else if (action.purpose === 'raider_warning') {
        if (forgeSurcharge > 0 && state.stockpile.silver < forgeSurcharge) return prevState;
        state.stockpile.silver -= forgeSurcharge;
        target.trust = clamp(target.trust + 10, 0, 100);
        target.stability = clamp(target.stability + 8, 0, 100);
        state.legitimacy = clamp(state.legitimacy + 3, 0, 100);
        state.diplomacy.lastEnvoyLog = `Shared raider charts with ${target.name} (+10 Trust, +8 Stability).`;
        recordRivalMemory(state, target.id, 'Grateful for our shared raider warning charts.', 'honored');
      } else if (action.purpose === 'redirect_raiders') {
        if (state.stockpile.silver < 40 + forgeSurcharge) return prevState;
        state.stockpile.silver -= 40 + forgeSurcharge;
        const incoming = state.seaPeoplesWaves.find((w) => w.arrivesOnTurn >= state.turn);
        if (incoming) {
          incoming.strength = Math.max(12, incoming.strength - (usingCounterfeit ? 14 : 10));
          incoming.arrivesOnTurn += usingCounterfeit ? 1 : 0;
        }
        target.stability = clamp(target.stability - (usingCounterfeit ? 10 : 6), 0, 100);
        state.diplomacy.whisperHeat = clamp(
          state.diplomacy.whisperHeat + (usingCounterfeit ? 28 : 18),
          0,
          100,
        );
        state.diplomacy.lastEnvoyLog = incoming
          ? `Raider scouts steered toward ${target.name} (next fleet weakened & delayed).`
          : `False harbor charts planted along ${target.name}'s coast.`;
        recordRivalMemory(state, target.id, 'Rumors blame your scouts for recent raiders.');
      } else if (action.purpose === 'dynastic_marriage') {
        if (state.stockpile.silver < 45 + forgeSurcharge) return prevState;
        state.stockpile.silver -= 45 + forgeSurcharge;
        state.diplomacy.royalMarriageNode = target.id;
        target.trust = clamp(target.trust + 14, 0, 100);
        state.legitimacy = clamp(state.legitimacy + 8, 0, 100);
        if (!state.narrativeFlags.includes('royal_marriage_pact')) {
          state.narrativeFlags.push('royal_marriage_pact');
        }
        state.diplomacy.lastEnvoyLog = `Sealed a dynastic marriage pact with ${target.name} (+14 Trust, +8 Mandate).`;
        recordRivalMemory(state, target.id, 'Joined in a royal dynastic marriage pact.', 'honored');
      }

      // Counterfeit Seal exposure check (Whisper Network)
      if (usingCounterfeit) {
        const risk = clamp(
          0.18 +
            state.diplomacy.whisperHeat * 0.006 -
            (archivistLoyal ? 0.14 : 0) -
            (state.pillars.literacy.tier >= 4 ? 0.08 : 0) -
            (state.customSeal?.legacy === 'veiled_serpent' ? 0.15 : 0),
          0.08,
          0.78,
        );
        const [exposed, nextExpPrng] = chance(state.prng, risk);
        state.prng = nextExpPrng;
        if (exposed) {
          state.diplomacy.forgeriesExposed += 1;
          target.trust = clamp(target.trust - 16, 0, 100);
          recordRivalMemory(
            state,
            target.id,
            'Furious after exposing our counterfeit cylinder seal!',
            'broken',
          );
          if (action.spoofSender && state.nodes[action.spoofSender]) {
            state.nodes[action.spoofSender].trust = clamp(
              state.nodes[action.spoofSender].trust - 14,
              0,
              100,
            );
            recordRivalMemory(
              state,
              action.spoofSender,
              'Outraged that we forged their royal cylinder seal!',
              'broken',
            );
          }
          state.legitimacy = clamp(state.legitimacy - 10, 0, 100);
          if (!state.narrativeFlags.includes('forgery_exposed')) {
            state.narrativeFlags.push('forgery_exposed');
          }
          recordTablet(
            state,
            `Counterfeit Seal Exposed at ${target.name}`,
            `Scribes matched the crooked hematite groove on our forged letter — scandal erupted across the sea.`,
            'dispatch',
          );
          state.diplomacy.lastEnvoyLog = `SCANDAL! ${target.name} exposed our forged seal (-16 Trust, -10 Mandate)!`;
        }
      }

      state.diplomacy.envoySentThisTurn = true;
      state.turnEventsLog.push(`Royal Envoy → ${target.name}: ${state.diplomacy.lastEnvoyLog}`);
      return state;
    }

    case 'ADVANCE_TO_RELIEF_MAP': {
      if (state.phase !== 'kiln_desk') return prevState;
      const unansweredMandatory = state.activeDispatches.some(
        (d) => d.mandatory && !d.answeredChoiceId,
      );
      if (unansweredMandatory) return prevState;
      state.phase = 'relief_map';
      return state;
    }

    case 'SET_BRONZE_BATCHES': {
      if (state.phase !== 'relief_map') return prevState;
      const useScrap =
        Boolean(action.useScrap) &&
        (state.pillars.metallurgy.tier <= 3 || state.stockpile.tin < BRONZE_BATCH_TIN);
      state.allocations.useScrapSmelting = useScrap;
      const maxCopper = Math.floor(
        state.stockpile.copper / (useScrap ? SCRAP_BATCH_COPPER : BRONZE_BATCH_COPPER),
      );
      const maxTin = useScrap ? 99 : Math.floor(state.stockpile.tin / BRONZE_BATCH_TIN);
      const maxTimber = Math.floor(
        state.stockpile.timber / (useScrap ? SCRAP_BATCH_TIMBER : BRONZE_BATCH_TIMBER),
      );
      const maxAllowed = Math.max(0, Math.min(8, maxCopper, maxTin, maxTimber));
      state.allocations.bronzeBatches = clamp(Math.floor(action.batches), 0, maxAllowed);
      return state;
    }

    case 'TOGGLE_IRON_BLOOMERY': {
      if (state.phase !== 'relief_map') return prevState;
      if (state.ironPips >= 12) {
        state.allocations.fundIronBloomery = false;
        return state;
      }
      state.allocations.fundIronBloomery = action.enabled;
      return state;
    }

    case 'STOKE_BLOOMERY_CEDAR': {
      if (state.phase !== 'relief_map') return prevState;
      if (!state.kilnState || state.kilnState.cedarStokedThisTurn) return prevState;
      if (state.ironPips >= 12 || state.citadelIntegrity <= 12) return prevState;
      state.kilnState.cedarStokedThisTurn = true;
      state.ironPips = clamp(state.ironPips + 1, 0, 12);
      if (state.ironPips >= 12 && state.ironStage === 'none') {
        state.ironStage = 'early';
      }
      state.legitimacy = clamp(state.legitimacy - 8, 0, 100);
      state.citadelIntegrity = clamp(state.citadelIntegrity - 6, 0, 100);
      recordTablet(
        state,
        'Palace Cedars Fed to the Bloomery',
        'We pried beams from the upper colonnade to drive the black-iron hearth hotter.',
        'pivot',
      );
      state.turnEventsLog.push(
        'Palace cedar beams stoked into the bloomery (+1 Iron Pip now, -8 Mandate, -6 Walls).',
      );
      return state;
    }

    case 'SET_ROUTE_ORDER': {
      if (state.phase !== 'relief_map') return prevState;
      const route = state.routes[action.routeId];
      if (!route || !isRouteUsableByPlayer(state, route)) return prevState;
      route.order = action.order;
      return state;
    }

    case 'SET_ROUTE_ESCORT': {
      if (state.phase !== 'relief_map') return prevState;
      const route = state.routes[action.routeId];
      if (!route || !isRouteUsableByPlayer(state, route)) return prevState;
      const maxPerLane = route.kind === 'sea' && state.pillars.maritime.tier <= 2 ? 1 : 2;
      const { galleysAssigned, chariotsAssigned } = getAssignedEscorts(state);
      const poolTotal = route.kind === 'sea' ? state.galleysTotal : state.chariotsTotal;
      const currentlyUsedElsewhere =
        (route.kind === 'sea' ? galleysAssigned : chariotsAssigned) - route.escortAssigned;
      const available = Math.max(0, poolTotal - currentlyUsedElsewhere);
      route.escortAssigned = clamp(Math.floor(action.count), 0, Math.min(maxPerLane, available));
      return state;
    }

    case 'SHADOW_RAIDER_WAVE': {
      if (state.phase !== 'relief_map') return prevState;
      if (!state.warTable) return prevState;
      if (state.warTable.scoutSkiffsUsedThisTurn >= state.warTable.scoutSkiffsTotal) return prevState;
      const wave = state.seaPeoplesWaves.find((w) => w.id === action.waveId);
      if (!wave || wave.scouted) return prevState;
      wave.scouted = true;
      state.warTable.scoutSkiffsUsedThisTurn += 1;
      const turnsAway = Math.max(0, wave.arrivesOnTurn - state.turn);
      state.turnEventsLog.push(
        `Scout skiff shadowed the ${wave.group.toUpperCase()} ${wave.kind} from ${wave.origin}: strength ${wave.strength}, striking ${state.nodes[wave.targetNode].name} in ${turnsAway === 0 ? 'this season' : `${turnsAway} season${turnsAway > 1 ? 's' : ''}`} (+8 Defense).`,
      );
      return state;
    }

    case 'TOGGLE_CONVOYS_REROUTE': {
      if (state.phase !== 'relief_map') return prevState;
      if (!state.warTable) return prevState;
      state.warTable.reroutedConvoysThisTurn = action.enabled;
      return state;
    }

    case 'ARM_HARBOR_CHAIN_TRAP': {
      if (state.phase !== 'relief_map') return prevState;
      if (!state.warTable || state.warTable.harborChainTrapArmed) return prevState;
      if (state.pillars.maritime.tier < 2) return prevState;
      if (
        state.stockpile.bronze < HARBOR_TRAP_BRONZE ||
        state.stockpile.timber < HARBOR_TRAP_TIMBER
      ) {
        return prevState;
      }
      state.stockpile.bronze -= HARBOR_TRAP_BRONZE;
      state.stockpile.timber -= HARBOR_TRAP_TIMBER;
      state.warTable.harborChainTrapArmed = true;
      state.turnEventsLog.push(
        `Harbor Chain Trap armed across the bay (-${HARBOR_TRAP_BRONZE} Bronze, -${HARBOR_TRAP_TIMBER} Timber; +18 Defense, tariffs paused).`,
      );
      return state;
    }

    case 'RESOLVE_REFUGEE_CAMP': {
      if (state.phase !== 'relief_map') return prevState;
      const camp = state.warTable?.refugeeCamp;
      if (!camp) return prevState;

      if (action.choice === 'open_gate') {
        const hasOpenGate = state.customSeal?.legacy === 'open_gate';
        const grainCost = hasOpenGate ? 20 : 30;
        const mandateGain = hasOpenGate ? 10 : 6;
        state.stockpile.grain = Math.max(0, state.stockpile.grain - grainCost);
        state.refugeesSaved += camp.families;
        state.legitimacy = clamp(state.legitimacy + mandateGain, 0, 100);
        applyPillarStabilityDelta(state, 'metallurgy', 4);
        if (state.ironPips < 12) {
          state.ironPips = clamp(state.ironPips + 1, 0, 12);
          if (state.ironPips >= 12 && state.ironStage === 'none') {
            state.ironStage = 'early';
          }
        }
        if (!state.narrativeFlags.includes('refugee_camp_welcomed')) {
          state.narrativeFlags.push('refugee_camp_welcomed');
        }
        state.turnEventsLog.push(
          `Opened inner gates to ${camp.families} families from ${camp.originName} (-${grainCost} Grain, +${mandateGain} Mandate, +4 Metallurgy, +1 Iron Progress${hasOpenGate ? '; Open City Gate bonus' : ''}).`,
        );
      } else if (action.choice === 'levy_militia') {
        state.citadelIntegrity = clamp(state.citadelIntegrity + 12, 0, 100);
        state.stockpile.bronze += 8;
        state.legitimacy = clamp(state.legitimacy - 8, 0, 100);
        state.refugeesSaved += Math.round(camp.families * 0.5);
        if (!state.narrativeFlags.includes('refugee_camp_levied')) {
          state.narrativeFlags.push('refugee_camp_levied');
        }
        state.turnEventsLog.push(
          `Levied outer militia from the ${camp.originName} camp (+12 Walls, +8 Bronze, -8 Mandate).`,
        );
      } else {
        state.stockpile.silver += 45;
        state.stockpile.bronze += 10;
        state.legitimacy = clamp(state.legitimacy - 10, 0, 100);
        applyPillarStabilityDelta(state, 'diplomacy', -4);
        if (!state.narrativeFlags.includes('refugee_camp_turned_away')) {
          state.narrativeFlags.push('refugee_camp_turned_away');
        }
        state.turnEventsLog.push(
          `Bartered water and turned away the ${camp.originName} camp (+45 Silver, +10 Bronze, -10 Mandate, -4 Diplomacy).`,
        );
      }
      state.warTable.refugeeCamp = null;
      return state;
    }

    case 'SET_GRANARY_RATION': {
      if (state.phase !== 'relief_map') return prevState;
      state.allocations.granaryRation = action.ration;
      return state;
    }

    case 'SET_SCRIBE_FUNDING': {
      if (state.phase !== 'relief_map') return prevState;
      state.allocations.scribeFunding = action.funding;
      return state;
    }

    case 'TOGGLE_WALL_REPAIR': {
      if (state.phase !== 'relief_map') return prevState;
      state.allocations.repairWalls = action.enabled;
      return state;
    }

    case 'TOGGLE_EXODUS_ARK': {
      if (state.phase !== 'relief_map') return prevState;
      state.allocations.buildExodusArk = action.enabled && state.exodusArks < 4;
      return state;
    }

    case 'FORTIFY_DISTRICT': {
      if (state.phase !== 'relief_map') return prevState;
      const dist = state.districts[action.districtId];
      if (!dist || dist.status === 'fortified' || dist.status === 'cannibalized' || dist.status === 'ruined') {
        return prevState;
      }
      if (
        state.stockpile.timber < DISTRICT_FORTIFY_COST.timber ||
        state.stockpile.silver < DISTRICT_FORTIFY_COST.silver
      ) {
        return prevState;
      }
      state.stockpile.timber -= DISTRICT_FORTIFY_COST.timber;
      state.stockpile.silver -= DISTRICT_FORTIFY_COST.silver;
      dist.status = 'fortified';
      applyPillarStabilityDelta(state, dist.pillarId, 10);
      adjustMinisterLoyalty(state, dist.pillarId, 8);
      state.turnEventsLog.push(`Fortified ${dist.name} (-${DISTRICT_FORTIFY_COST.timber} Timber, -${DISTRICT_FORTIFY_COST.silver} Silver).`);
      return state;
    }

    case 'CANNIBALIZE_DISTRICT': {
      if (state.phase !== 'palace_decrees') return prevState;
      const dist = state.districts[action.districtId];
      if (!dist || dist.status === 'cannibalized' || dist.status === 'ruined') {
        return prevState;
      }
      dist.status = 'cannibalized';
      switch (dist.id) {
        case 'foundry_quarter':
          state.stockpile.bronze += 28;
          break;
        case 'house_of_tablets':
          state.citadelIntegrity = clamp(state.citadelIntegrity + 22, 0, 100);
          state.stockpile.timber += 20;
          applyPillarStabilityDelta(state, 'literacy', -25);
          break;
        case 'harbor_quay':
          state.stockpile.timber += 75;
          state.stockpile.silver += 60;
          break;
        case 'royal_terraces':
          state.stockpile.grain += 150;
          break;
        case 'envoy_hall':
          state.stockpile.silver += 140;
          break;
      }
      adjustMinisterLoyalty(state, dist.pillarId, -28);
      recordTablet(
        state,
        `Cannibalized ${dist.name}`,
        `By urgent seal, we stripped timber and bronze from the ${dist.name} to endure another season.`,
        'collapse',
      );
      state.turnEventsLog.push(`Cannibalized ${dist.name} for emergency salvage!`);
      return state;
    }

    case 'GRANT_MINISTER_FAVOR': {
      if (state.phase !== 'relief_map' && state.phase !== 'palace_decrees') return prevState;
      const minister = state.ministers[action.ministerId];
      if (!minister || minister.status === 'exiled') return prevState;
      if (state.stockpile.silver < MINISTER_FAVOR_COST_SILVER) return prevState;
      state.stockpile.silver -= MINISTER_FAVOR_COST_SILVER;
      minister.loyalty = clamp(minister.loyalty + 24, 0, 100);
      minister.status = getMinisterStatusFromLoyalty(minister.loyalty);
      state.turnEventsLog.push(
        `Granted royal favor to ${minister.name} (${minister.title}) -> ${minister.loyalty}% loyalty.`,
      );
      return state;
    }

    case 'EXILE_MINISTER': {
      if (state.phase !== 'relief_map' && state.phase !== 'palace_decrees') return prevState;
      const minister = state.ministers[action.ministerId];
      if (!minister || minister.status === 'exiled') return prevState;
      minister.status = 'exiled';
      minister.loyalty = 0;
      state.legitimacy = clamp(state.legitimacy - 10, 0, 100);
      recordTablet(
        state,
        `Exile of ${minister.name}`,
        `Fearing treason in the inner court, we drove ${minister.name} beyond the landward gate.`,
        'decree',
      );
      state.turnEventsLog.push(`Exiled ${minister.name} (${minister.title}) from the Royal Court.`);
      return state;
    }

    case 'ENACT_REBIRTH_PROJECT': {
      if (state.phase !== 'palace_decrees' || state.era !== 'iron_rebirth') return prevState;
      if (state.rebirthProjectsCompleted.includes(action.projectId)) return prevState;
      const spec = REBIRTH_PROJECTS.find((p) => p.id === action.projectId);
      if (!spec) return prevState;
      if (spec.requiresIron && state.ironStage === 'none') return prevState;
      if (state.stockpile.silver < spec.costSilver || state.stockpile.timber < spec.costTimber) {
        return prevState;
      }

      state.stockpile.silver -= spec.costSilver;
      state.stockpile.timber -= spec.costTimber;
      state.rebirthProjectsCompleted.push(spec.id);

      if (spec.id === 'alphabet_revival') {
        if (state.pillars.literacy.tier < 3) {
          state.pillars.literacy.tier = (state.pillars.literacy.tier + 1) as PillarTier;
        }
        state.pillars.literacy.stability = clamp(state.pillars.literacy.stability + 25, 0, 100);
        state.writingScript = 'phoenician';
      } else if (spec.id === 'iron_trade_league') {
        const snapped = Object.values(state.routes).find(
          (r) =>
            r.status === 'snapped' &&
            (r.from === state.homeNode || r.to === state.homeNode),
        );
        if (snapped) {
          snapped.status = 'active';
          const partnerId = getRoutePartnerNode(snapped, state.homeNode);
          if (partnerId && state.nodes[partnerId].status !== 'fallen') {
            state.nodes[partnerId].stability = clamp(state.nodes[partnerId].stability + 20, 0, 100);
          }
        } else if (state.pillars.maritime.tier < 3) {
          state.pillars.maritime.tier = (state.pillars.maritime.tier + 1) as PillarTier;
        }
      } else if (spec.id === 'citadel_renaissance') {
        state.citadelIntegrity = clamp(state.citadelIntegrity + 25, 0, 100);
        state.legitimacy = clamp(state.legitimacy + 18, 0, 100);
        const damaged = (Object.keys(state.districts) as DistrictId[]).find(
          (id) => state.districts[id].status === 'cannibalized' || state.districts[id].status === 'ruined',
        );
        if (damaged) {
          state.districts[damaged].status = 'intact';
        }
      }

      recordTablet(state, spec.title, spec.archiveQuote, 'pivot');
      state.turnEventsLog.push(`IRON REBIRTH COMPLETED: ${spec.title}!`);
      return state;
    }

    case 'ADVANCE_TO_DECREES': {
      if (state.phase !== 'relief_map') return prevState;
      state.phase = 'palace_decrees';
      return state;
    }

    case 'RETURN_TO_RELIEF_MAP': {
      if (state.phase !== 'palace_decrees') return prevState;
      if (state.signedDecreesThisTurn.length > 0) return prevState;
      state.phase = 'relief_map';
      return state;
    }

    case 'ENACT_DECREE': {
      if (state.phase !== 'palace_decrees') return prevState;
      const decree = PALACE_DECREES.find((d) => d.id === action.decreeId);
      if (!decree) return prevState;
      if (!decree.repeatable && state.enactedDecreeIds.includes(decree.id)) return prevState;
      if (state.signedDecreesThisTurn.includes(decree.id)) return prevState;
      if (decree.kingdomOnly && !decree.kingdomOnly.includes(state.kingdomId)) return prevState;
      if (
        decree.requiresPillar &&
        state.pillars[decree.requiresPillar.id].tier < decree.requiresPillar.minTier
      ) {
        return prevState;
      }

      // Check affordable negative resource deltas
      if (decree.resourceDelta) {
        for (const [res, amt] of Object.entries(decree.resourceDelta) as [ResourceId, number][]) {
          if (amt < 0 && state.stockpile[res] + amt < 0) return prevState;
        }
        for (const [res, amt] of Object.entries(decree.resourceDelta) as [ResourceId, number][]) {
          state.stockpile[res] = Math.max(0, state.stockpile[res] + amt);
        }
      }

      if (decree.legitimacyDelta) {
        state.legitimacy = clamp(state.legitimacy + decree.legitimacyDelta, 0, 100);
      }
      if (decree.citadelDelta) {
        state.citadelIntegrity = clamp(state.citadelIntegrity + decree.citadelDelta, 0, 100);
      }
      if (decree.scribesDelta) {
        state.scribes = Math.max(0, state.scribes + decree.scribesDelta);
      }
      if (decree.galleysDelta) {
        state.galleysTotal = Math.max(0, state.galleysTotal + decree.galleysDelta);
      }
      if (decree.chariotsDelta) {
        state.chariotsTotal = Math.max(0, state.chariotsTotal + decree.chariotsDelta);
      }
      if (decree.ironPipsDelta) {
        state.ironPips = clamp(state.ironPips + decree.ironPipsDelta, 0, 12);
        if (state.ironPips >= 12 && state.ironStage === 'none') {
          state.ironStage = 'early';
        }
      }
      if (decree.settledFederatesDelta) {
        state.settledFederates += decree.settledFederatesDelta;
      }
      if (decree.pillarStabilityDelta) {
        for (const [pid, d] of Object.entries(decree.pillarStabilityDelta) as [PillarId, number][]) {
          applyPillarStabilityDelta(state, pid, d);
        }
      }
      if (decree.nodeTrustDelta) {
        for (const [nid, d] of Object.entries(decree.nodeTrustDelta) as [NodeId, number][]) {
          state.nodes[nid].trust = clamp(state.nodes[nid].trust + d, 0, 100);
        }
      }
      if (decree.refugeesSavedDelta) {
        state.refugeesSaved += decree.refugeesSavedDelta;
      }
      if (decree.forceDowngradePillar) {
        executePillarDowngrade(state, decree.forceDowngradePillar, false, decree.title);
      }

      if (decree.id === 'egypt_nile_delta_ambush') {
        state.kingdomState.nileAmbushCharges = Math.min(2, state.kingdomState.nileAmbushCharges + 1);
      } else if (decree.id === 'hattusa_prune_vassals') {
        state.kingdomState.vassalsPruned = true;
      } else if (decree.id === 'ugarit_crossroads_brokerage') {
        state.kingdomState.brokerageCount += 1;
      } else if (decree.id === 'alashiya_copper_embargo') {
        state.kingdomState.copperEmbargoesUsed += 1;
      }

      state.signedDecreesThisTurn.push(decree.id);
      if (!state.enactedDecreeIds.includes(decree.id)) {
        state.enactedDecreeIds.push(decree.id);
      }
      recordTablet(state, decree.title, decree.archiveQuote, 'decree');
      state.turnEventsLog.push(`Sealed Palace Decree: ${decree.title}.`);
      return state;
    }

    case 'DISMANTLE_PILLAR': {
      if (
        state.phase !== 'palace_decrees' &&
        state.phase !== 'relief_map' &&
        state.phase !== 'seasons_reckoning'
      ) {
        return prevState;
      }
      if (state.pillars[action.pillarId].tier <= 1) return prevState;
      executePillarDowngrade(
        state,
        action.pillarId,
        action.voluntary,
        action.voluntary ? 'Voluntary Palace Triage' : 'Systemic Pillar Collapse',
      );
      return state;
    }

    case 'LAUNCH_EXODUS_EVACUATION': {
      if (state.exodusArks < 4) return prevState;
      state.refugeesSaved += 650 + state.scribes * 15;
      recordTablet(
        state,
        'The Final Departure West',
        'We quenched the royal hearth, sealed the clay archive in cedar chests, and raised black sails into the sunset.',
        'pivot',
      );
      state.phase = 'epilogue';
      state.epilogue = buildEpilogueReport(state, 'exodus_fleet');
      return state;
    }

    case 'ADVANCE_TO_RECKONING': {
      if (state.phase !== 'palace_decrees') return prevState;
      if (state.pendingPillarDowngrades.length > 0) return prevState;
      const forecast = computeTurnForecast(state);
      state.phase = 'seasons_reckoning';
      state.activeCrisis = generateCrisisForTurn(state, forecast.homeDefensePower);
      return state;
    }

    case 'RESOLVE_CRISIS_STANCE': {
      if (state.phase !== 'seasons_reckoning' || !state.activeCrisis) return prevState;
      if (state.activeCrisis.resolvedStanceId) return prevState;

      const crisis = state.activeCrisis;
      const stance = crisis.stances.find((s) => s.id === action.stanceId);
      if (!stance || !stance.available) return prevState;

      crisis.resolvedStanceId = stance.id;
      const forecast = computeTurnForecast(state);

      if (stance.id.startsWith('act2_')) {
        if (stance.id === 'act2_pursue_salvage') {
          if (crisis.act1BrokeThrough) {
            state.citadelIntegrity = clamp(state.citadelIntegrity - 8, 0, 100);
            state.stockpile.bronze += 10;
            crisis.outcomeText = 'Burned the landing skiffs (-8 Walls, +10 Bronze salvaged).';
          } else {
            state.stockpile.bronze += 14;
            state.legitimacy = clamp(state.legitimacy + 6, 0, 100);
            crisis.outcomeText = 'Claimed wrecks and bronze oars (+14 Bronze, +6 Mandate).';
          }
        } else if (stance.id === 'act2_brace_inner') {
          state.citadelIntegrity = clamp(state.citadelIntegrity + 6, 0, 100);
          applyPillarStabilityDelta(state, 'literacy', 5);
          crisis.outcomeText = 'Sealed the inner citadel gate (+6 Walls, +5 Literacy).';
        } else if (stance.id === 'act2_rebuild_cistern') {
          state.citadelIntegrity = clamp(state.citadelIntegrity + 6, 0, 100);
          state.legitimacy = clamp(state.legitimacy + 4, 0, 100);
          crisis.outcomeText = 'Patched cracked royal cisterns (+6 Walls, +4 Mandate).';
        } else if (stance.id === 'act2_dig_tablets') {
          applyPillarStabilityDelta(state, 'literacy', 10);
          state.stockpile.silver += 15;
          crisis.outcomeText = 'Recovered buried clay ledgers (+10 Literacy, +15 Silver).';
        } else if (stance.id === 'act2_purge_ring') {
          state.stockpile.silver += 25;
          state.legitimacy = clamp(state.legitimacy - 6, 0, 100);
          crisis.outcomeText = 'Seized conspirators’ silver chests (+25 Silver, -6 Mandate).';
        } else if (stance.id === 'act2_royal_oath') {
          state.legitimacy = clamp(state.legitimacy + 8, 0, 100);
          for (const m of Object.values(state.ministers)) {
            if (m.status !== 'exiled') {
              m.loyalty = clamp(m.loyalty + 8, 0, 100);
              m.status = getMinisterStatusFromLoyalty(m.loyalty);
            }
          }
          crisis.outcomeText = 'Court swore a fresh oath of loyalty (+8 Mandate, +8 Loyalty).';
        }
        if (crisis.outcomeText) {
          state.turnEventsLog.push(`ACT II RESOLVED: ${crisis.outcomeText}`);
          recordTablet(state, `Act II — ${crisis.title}`, crisis.outcomeText, 'crisis');
        }
        return state;
      }

      if (crisis.kind === 'sea_peoples_raid') {
        const citadelBefore = state.citadelIntegrity;
        const group = crisis.group ?? 'sherden';
        if (stance.id === 'sally_force') {
          if (forecast.homeDefensePower >= crisis.severity) {
            state.stockpile.bronze = Math.max(0, state.stockpile.bronze - 11);
            state.legitimacy = clamp(state.legitimacy + 9, 0, 100);
            crisis.outcomeText = `Victory! Your bronze counter-strike shattered the ${group.toUpperCase()} assault before they breached the quay (-11 Bronze, +9 Legitimacy).`;
          } else {
            state.stockpile.bronze = Math.max(0, state.stockpile.bronze - 18);
            state.citadelIntegrity = clamp(state.citadelIntegrity - 24, 0, 100);
            crisis.outcomeText = `Bloody stalemate! Outnumbered warriors held the beachhead at steep cost (-18 Bronze, -24 Citadel Integrity).`;
          }
        } else if (stance.id === 'harbor_chains') {
          const dmg = forecast.homeDefensePower >= crisis.severity * 0.75 ? 16 : 26;
          state.citadelIntegrity = clamp(state.citadelIntegrity - dmg, 0, 100);
          applyPillarStabilityDelta(state, 'maritime', -18);
          crisis.outcomeText = `Harbor chains held the inner palace (-${dmg} Walls), though outer dockside warehouses burned (-18 Maritime Stability).`;
        } else if (stance.id === 'settle_federates') {
          const openGate = state.customSeal?.legacy === 'open_gate';
          const legPenalty = openGate ? 8 : 16;
          const dipPenalty = openGate ? 6 : 14;
          const bonusRefugees = openGate ? 20 : 0;
          state.stockpile.grain = Math.max(0, state.stockpile.grain - 95);
          state.legitimacy = clamp(state.legitimacy - legPenalty, 0, 100);
          state.citadelIntegrity = clamp(state.citadelIntegrity - 8, 0, 100);
          applyPillarStabilityDelta(state, 'diplomacy', -dipPenalty);
          state.settledFederates += 1;
          if (!state.federateGroups.includes(group)) {
            state.federateGroups.push(group);
          }
          state.refugeesSaved += 200 + bonusRefugees;
          crisis.outcomeText = `The ${group.toUpperCase()} laid down torches and settled your coastal frontier (-95 Grain, -${legPenalty} Legitimacy, -${dipPenalty} Diplomacy, -8 Walls; +12 permanent defense${openGate ? '; Open City Gate eased tension' : ''}).`;
          recordTablet(
            state,
            `Settlement Pact With the ${group.toUpperCase()}`,
            `We gave coastal lands and barley to the ${group.toUpperCase()}, swearing them as wardens of the sea gate.`,
            'pivot',
          );
        } else if (stance.id === 'bribe_divert') {
          state.stockpile.silver = Math.max(0, state.stockpile.silver - 75);
          state.globalCollapseIndex = clamp(state.globalCollapseIndex + 5, 0, 100);
          // Hurt another alive neighbor
          const aliveOthers = Object.values(state.nodes).filter(
            (n) => !n.isPlayer && n.status !== 'fallen',
          );
          if (aliveOthers.length > 0) {
            const [victim, nextP] = pick(state.prng, aliveOthers);
            state.prng = nextP;
            victim.stability = clamp(victim.stability - 16, 0, 100);
            crisis.outcomeText = `Your silver steered the raiders away—straight toward ${victim.name}'s unprotected coast.`;
          } else {
            crisis.outcomeText = `Your silver bought one precious season of peace.`;
          }
        } else {
          const gap = Math.max(10, crisis.severity - forecast.homeDefensePower);
          const dmg = clamp(Math.round(gap * 0.62), 14, 32);
          state.citadelIntegrity = clamp(state.citadelIntegrity - dmg, 0, 100);
          state.stockpile.grain = Math.max(0, state.stockpile.grain - 40);
          applyPillarStabilityDelta(state, 'literacy', -12);
          crisis.outcomeText = `The assault battered the gates (-${dmg} Citadel Integrity, -40 Grain looted, -12 Literacy Stability).`;
        }

        if (state.warTable?.harborChainTrapArmed) {
          state.warTable.harborChainTrapArmed = false;
          state.citadelIntegrity = clamp(state.citadelIntegrity + 10, 0, 100);
          state.legitimacy = clamp(state.legitimacy + 6, 0, 100);
          if (!state.narrativeFlags.includes('harbor_chain_trap_sprung')) {
            state.narrativeFlags.push('harbor_chain_trap_sprung');
          }
          crisis.outcomeText = `${crisis.outcomeText ?? ''} Harbor Chain Trap sprung across the bay!`;
        }

        if (
          (state.kilnState?.brittleBronzeStock ?? 0) > 0 &&
          (stance.id === 'sally_force' || stance.id === 'endure_assault')
        ) {
          const [snapped, nextSnapPrng] = chance(state.prng, 0.25);
          state.prng = nextSnapPrng;
          if (snapped) {
            state.kilnState.brittleBronzeStock -= 1;
            state.citadelIntegrity = clamp(state.citadelIntegrity - 6, 0, 100);
            crisis.outcomeText = `${crisis.outcomeText ?? ''} Brittle tin-starved bronze snapped in combat (-6 Walls)!`;
          }
        }

        if (
          state.turn <= (state.kilnState?.propagandaBackfireUntilTurn ?? 0) &&
          state.citadelIntegrity < citadelBefore
        ) {
          state.kilnState.propagandaBackfireUntilTurn = 0;
          state.legitimacy = clamp(state.legitimacy - 14, 0, 100);
          crisis.outcomeText = `${crisis.outcomeText ?? ''} Citizens jeer as your gilded propaganda clashes with burning walls (-14 Mandate)!`;
        }
      } else if (crisis.kind === 'earthquake') {
        if (stance.id === 'save_kiln_archive') {
          state.citadelIntegrity = clamp(state.citadelIntegrity - 20, 0, 100);
          applyPillarStabilityDelta(state, 'literacy', 6);
          crisis.outcomeText = 'Scribes braced the clay archive shelves through the aftershocks, while outer ramparts cracked (-20 Walls).';
        } else if (stance.id === 'shore_walls') {
          state.stockpile.timber = Math.max(0, state.stockpile.timber - 30);
          state.citadelIntegrity = clamp(state.citadelIntegrity - 4, 0, 100);
          applyPillarStabilityDelta(state, 'literacy', -12);
          crisis.outcomeText = 'Cedar buttresses saved the ramparts (-30 Timber, -4 Walls), though tablets shattered in the lower archive.';
        } else {
          state.stockpile.grain += 45;
          state.citadelIntegrity = clamp(state.citadelIntegrity - 18, 0, 100);
          applyPillarStabilityDelta(state, 'literacy', -14);
          crisis.outcomeText = 'Workers rescued +45 Grain from fallen jars before fires spread (-18 Walls, -14 Literacy).';
        }
      } else if (crisis.kind === 'palace_conspiracy') {
        const plotter = Object.values(state.ministers).find((m) => m.status === 'plotting');
        if (stance.id === 'silver_amnesty') {
          state.stockpile.silver = Math.max(0, state.stockpile.silver - 50);
          state.stockpile.grain = Math.max(0, state.stockpile.grain - 50);
          state.legitimacy = clamp(state.legitimacy + 22, 0, 100);
          if (plotter) {
            plotter.loyalty = clamp(plotter.loyalty + 24, 0, 100);
            plotter.status = getMinisterStatusFromLoyalty(plotter.loyalty);
            crisis.outcomeText = `Emergency silver and barley quieted the courtyard (+22 Legitimacy); ${plotter.name} stood down (+24 loyalty).`;
          } else {
            crisis.outcomeText = 'Emergency silver and barley quieted the courtyard (+22 Legitimacy).';
          }
        } else {
          state.legitimacy = clamp(state.legitimacy + 10, 0, 100);
          state.citadelIntegrity = clamp(state.citadelIntegrity - 12, 0, 100);
          applyPillarStabilityDelta(state, 'literacy', -16);
          if (plotter) {
            plotter.status = 'exiled';
            plotter.loyalty = 0;
            crisis.outcomeText = `Chariots cleared the courtyard in blood and exiled ${plotter.name} (+10 Legitimacy, -12 Walls, -16 Literacy).`;
          } else {
            crisis.outcomeText = 'Chariots cleared the courtyard in blood (+10 Legitimacy, -12 Walls, -16 Literacy).';
          }
        }
      } else if (crisis.kind === 'labor_strike') {
        if (stance.id === 'pay_grain_arrears') {
          state.stockpile.grain = Math.max(0, state.stockpile.grain - 90);
          state.stockpile.silver = Math.max(0, state.stockpile.silver - 60);
          state.legitimacy = clamp(state.legitimacy + 16, 0, 100);
          applyPillarStabilityDelta(state, 'literacy', 10);
          crisis.outcomeText =
            'Grain and silver arrears brought the guilds back to work (-90 Grain, -60 Silver, +16 Legitimacy, +10 Literacy).';
        } else {
          state.stockpile.bronze += 12;
          state.legitimacy = clamp(state.legitimacy - 16, 0, 100);
          state.citadelIntegrity = clamp(state.citadelIntegrity - 10, 0, 100);
          applyPillarStabilityDelta(state, 'agriculture', -12);
          const guardName = state.kingdomId === 'egypt' ? 'Medjay guards' : 'Royal guards';
          crisis.outcomeText =
            `${guardName} broke the picket line and seized bronze tools (+12 Bronze, -16 Legitimacy, -10 Walls, -12 Agriculture).`;
        }
      } else if (crisis.kind === 'drought_spike') {
        if (stance.id === 'open_royal_cisterns') {
          state.stockpile.silver = Math.max(0, state.stockpile.silver - 45);
          state.stockpile.grain += 35;
          state.legitimacy = clamp(state.legitimacy + 6, 0, 100);
          applyPillarStabilityDelta(state, 'agriculture', -4);
          crisis.outcomeText =
            'Water carts and emergency barley steadied the lower town (-45 Silver, +35 Grain, +6 Legitimacy, -4 Agriculture).';
        } else if (stance.id === 'ration_the_granaries') {
          state.stockpile.grain = Math.max(0, state.stockpile.grain - 30);
          state.legitimacy = clamp(state.legitimacy - 8, 0, 100);
          crisis.outcomeText =
            'Measured rationing stretched the royal vaults through the dry spell (-30 Grain, -8 Legitimacy; Agriculture preserved).';
        } else {
          state.stockpile.silver += 20;
          state.legitimacy = clamp(state.legitimacy - 10, 0, 100);
          applyPillarStabilityDelta(state, 'agriculture', -14);
          crisis.outcomeText =
            'Outer fields were abandoned to hold inner vaults (+20 Silver saved, -14 Agriculture, -10 Legitimacy).';
        }
      }

      if (
        crisis.kind === 'sea_peoples_raid' &&
        state.kingdomId === 'egypt' &&
        state.kingdomState.nileAmbushCharges > 0
      ) {
        state.kingdomState.nileAmbushCharges -= 1;
        crisis.outcomeText = `${crisis.outcomeText ?? ''} (Nile Mouth Ambush sprung!)`.trim();
      }

      if (crisis.outcomeText) {
        state.turnEventsLog.push(`CRISIS RESOLVED: ${crisis.outcomeText}`);
        recordTablet(state, crisis.title, crisis.outcomeText, 'crisis');
      }

      // Two-Act progression for major crises (Sea Peoples, Earthquake, Palace Conspiracy)
      const isMajor =
        crisis.kind === 'sea_peoples_raid' ||
        crisis.kind === 'earthquake' ||
        crisis.kind === 'palace_conspiracy';
      if (isMajor && crisis.act !== 2 && !stance.id.startsWith('act2_')) {
        const brokeThrough = state.citadelIntegrity < 50 || state.legitimacy < 40;
        crisis.act = 2;
        crisis.act1ChoiceLabel = stance.label;
        crisis.act1BrokeThrough = brokeThrough;
        crisis.resolvedStanceId = undefined;
        crisis.stances =
          crisis.kind === 'sea_peoples_raid'
            ? [
                {
                  id: 'act2_pursue_salvage',
                  label: brokeThrough ? 'Sally to Burn Landing Boats' : 'Pursuit & Harbor Salvage',
                  available: true,
                  riskLabel: 'Moderate Risk',
                  summary: brokeThrough
                    ? 'Counter-strike the beachhead (-8 Walls, +10 Bronze salvaged).'
                    : 'Claim wrecks and prisoner oars (+14 Bronze, +6 Mandate).',
                },
                {
                  id: 'act2_brace_inner',
                  label: 'Seal Inner Citadel Gate',
                  available: true,
                  riskLabel: 'Low Risk',
                  summary: 'Protect inner archive and stabilize walls (+6 Walls, +5 Literacy).',
                },
              ]
            : crisis.kind === 'earthquake'
              ? [
                  {
                    id: 'act2_rebuild_cistern',
                    label: 'Patch Cracked Cisterns',
                    available: true,
                    riskLabel: 'Low Risk',
                    summary: 'Secure water for summer (+6 Walls, +4 Mandate).',
                  },
                  {
                    id: 'act2_dig_tablets',
                    label: 'Excavate Buried Archive Room',
                    available: true,
                    riskLabel: 'Moderate Risk',
                    summary: 'Save clay ledgers from rubble (+10 Literacy, +4 Scribes? no, +15 Silver).',
                  },
                ]
              : [
                  {
                    id: 'act2_purge_ring',
                    label: 'Sweep the Inner Courtyard',
                    available: true,
                    riskLabel: 'High Risk',
                    summary: 'Seize conspirators’ silver (+25 Silver, -6 Mandate).',
                  },
                  {
                    id: 'act2_royal_oath',
                    label: 'Demand Public Oath of Loyalty',
                    available: true,
                    riskLabel: 'Low Risk',
                    summary: 'Steady the royal household (+8 Mandate, +8 minister loyalty).',
                  },
                ];
      }

      return state;
    }

    case 'RESOLVE_COURT_CLASH': {
      if (!state.courtIntrigue?.activeClash) return prevState;
      const clash = state.courtIntrigue.activeClash;
      const mA = state.ministers[clash.ministerA];
      const mB = state.ministers[clash.ministerB];
      if (action.choice === 'back_a') {
        mA.loyalty = clamp(mA.loyalty + 14, 0, 100);
        mB.loyalty = clamp(mB.loyalty - 16, 0, 100);
        mA.status = getMinisterStatusFromLoyalty(mA.loyalty);
        mB.status = getMinisterStatusFromLoyalty(mB.loyalty);
        state.legitimacy = clamp(state.legitimacy + 3, 0, 100);
        if (clash.id === 'clash_timber_fleet_vs_forge') state.citadelIntegrity = clamp(state.citadelIntegrity + 6, 0, 100);
        else if (clash.id === 'clash_iron_monopoly') {
          state.ironPips = clamp(state.ironPips + 1, 0, 12);
          if (state.ironPips >= 12 && state.ironStage === 'none') {
            state.ironStage = 'early';
            state.turnEventsLog.push('BREAKTHROUGH: Bloomery Iron smelting unlocked through court decree!');
          }
        }
        else applyPillarStabilityDelta(state, mA.pillarId, 6);
        state.turnEventsLog.push(`Throne Room Clash: Sided with ${mA.name} over ${mB.name}.`);
      } else if (action.choice === 'back_b') {
        mB.loyalty = clamp(mB.loyalty + 14, 0, 100);
        mA.loyalty = clamp(mA.loyalty - 16, 0, 100);
        mA.status = getMinisterStatusFromLoyalty(mA.loyalty);
        mB.status = getMinisterStatusFromLoyalty(mB.loyalty);
        state.legitimacy = clamp(state.legitimacy + 3, 0, 100);
        if (clash.id === 'clash_timber_fleet_vs_forge') {
          state.ironPips = clamp(state.ironPips + 1, 0, 12);
          if (state.ironPips >= 12 && state.ironStage === 'none') {
            state.ironStage = 'early';
            state.turnEventsLog.push('BREAKTHROUGH: Bloomery Iron smelting unlocked through court decree!');
          }
        }
        else state.citadelIntegrity = clamp(state.citadelIntegrity + 5, 0, 100);
        state.turnEventsLog.push(`Throne Room Clash: Sided with ${mB.name} over ${mA.name}.`);
      } else {
        const freeDip = state.pillars.diplomacy.tier >= 4;
        if (!freeDip && state.stockpile.silver < clash.compromiseCostSilver) return prevState;
        if (!freeDip) state.stockpile.silver -= clash.compromiseCostSilver;
        mA.loyalty = clamp(mA.loyalty + 8, 0, 100);
        mB.loyalty = clamp(mB.loyalty + 8, 0, 100);
        mA.status = getMinisterStatusFromLoyalty(mA.loyalty);
        mB.status = getMinisterStatusFromLoyalty(mB.loyalty);
        state.legitimacy = clamp(state.legitimacy + 6, 0, 100);
        state.turnEventsLog.push(`Throne Room Clash: Forged a compromise between ${mA.name} and ${mB.name}.`);
      }
      recordTablet(
        state,
        `Court Ruling: ${clash.title}`,
        `Before the assembled elders, the crown chose ${action.choice === 'compromise' ? 'a costly compromise' : action.choice === 'back_a' ? mA.name : mB.name}.`,
        'dispatch',
      );
      state.courtIntrigue.activeClash = null;
      return state;
    }

    case 'INVESTIGATE_MINISTER': {
      const m = state.ministers[action.ministerId];
      if (!m || m.status === 'exiled') return prevState;
      const ev = state.courtIntrigue.ministerEvidence[action.ministerId] ?? 'none';
      if (action.method === 'watch_scribe') {
        state.courtIntrigue.ministerEvidence[action.ministerId] = ev === 'intercepted' ? 'intercepted' : 'watched';
        state.turnEventsLog.push(
          `Assigned a watchful scribe to trail ${m.name} (gathers proof next season; Note cost lowered to 12 Silver).`,
        );
      } else if (action.method === 'intercept_note') {
        const cost = ev === 'watched' ? 12 : 25;
        if (state.stockpile.silver < cost) return prevState;
        state.stockpile.silver -= cost;
        state.courtIntrigue.ministerEvidence[action.ministerId] = 'intercepted';
        state.turnEventsLog.push(`Intercepted a coded clay note bearing ${m.name}’s seal (-${cost} Silver).`);
      } else {
        if (ev === 'intercepted') {
          m.status = 'exiled';
          m.loyalty = 0;
          state.stockpile.silver += 40;
          state.legitimacy = clamp(state.legitimacy + 12, 0, 100);
          state.turnEventsLog.push(`Public trial convicted ${m.name} with written proof (+40 Silver, +12 Mandate)!`);
          recordTablet(state, `Trial of ${m.name}`, `With intercepted clay proof laid bare, the traitor’s estate passed to the crown.`, 'crisis');
        } else {
          state.legitimacy = clamp(state.legitimacy - 14, 0, 100);
          m.loyalty = clamp(m.loyalty - 20, 0, 100);
          m.status = getMinisterStatusFromLoyalty(m.loyalty);
          state.turnEventsLog.push(`Public trial of ${m.name} lacked proof — palace riot erupted (-14 Mandate)!`);
        }
        state.courtIntrigue.ministerEvidence[action.ministerId] = 'none';
      }
      return state;
    }

    case 'DEPLOY_ROYAL_HEIR': {
      const heir = state.courtIntrigue.heirs.find((h) => h.id === action.heirId);
      if (!heir || heir.status === 'captured') return prevState;
      if (heir.lastAssignedTurn === state.turn) return prevState;
      if (action.order === 'recall_court') {
        if (heir.status === 'court') return prevState;
        if (heir.status === 'marriage_pledge' && heir.deployedNode) {
          const brokenNode = state.nodes[heir.deployedNode];
          if (brokenNode) {
            brokenNode.trust = clamp(brokenNode.trust - 12, 0, 100);
            recordRivalMemory(
              state,
              brokenNode.id,
              `Stung by the recall of ${heir.name} from the marriage pact.`,
              'broken',
            );
          }
          state.legitimacy = clamp(state.legitimacy - 4, 0, 100);
          state.turnEventsLog.push(
            `${heir.name} recalled from ${brokenNode?.name ?? 'foreign court'} (-12 Trust, -4 Mandate).`,
          );
        } else {
          state.turnEventsLog.push(`${heir.name} recalled to the Royal Court.`);
        }
        heir.status = 'court';
        heir.deployedNode = undefined;
        heir.lastAssignedTurn = state.turn;
      } else if (action.order === 'lead_wall') {
        if (heir.status === 'leading_wall') return prevState;
        heir.status = 'leading_wall';
        heir.deployedNode = undefined;
        heir.lastAssignedTurn = state.turn;
        state.legitimacy = clamp(state.legitimacy + 4, 0, 100);
        state.turnEventsLog.push(`${heir.name} took command of the outer ramparts (+9 Defense, +4 Mandate).`);
      } else if (action.order === 'marriage_pledge' && action.targetNode) {
        if (heir.status === 'marriage_pledge') return prevState;
        const node = state.nodes[action.targetNode];
        if (!node || node.isPlayer || node.status === 'fallen') return prevState;
        heir.status = 'marriage_pledge';
        heir.deployedNode = node.id;
        heir.lastAssignedTurn = state.turn;
        if (!heir.marriageRewardClaimed) {
          heir.marriageRewardClaimed = true;
          node.trust = clamp(node.trust + 18, 0, 100);
          state.stockpile.grain += 35;
          state.stockpile.copper += 10;
          state.turnEventsLog.push(`${heir.name} pledged in marriage to ${node.name} (+18 Trust, +35 Grain, +10 Copper).`);
        } else {
          node.trust = clamp(node.trust + 6, 0, 100);
          state.turnEventsLog.push(`${heir.name} returned to honor the marriage alliance with ${node.name} (+6 Trust).`);
        }
        if (!state.narrativeFlags.includes('royal_marriage_pact')) {
          state.narrativeFlags.push('royal_marriage_pact');
        }
        recordRivalMemory(
          state,
          node.id,
          `Bound by royal marriage to ${heir.name}.`,
          'honored',
        );
      }
      return state;
    }

    case 'SET_SCRIBE_FOCUS_LENS': {
      state.courtIntrigue.scribeFocusLens = action.lens;
      return state;
    }

    case 'CROSS_EXAMINE_WITNESS': {
      const pair = state.courtIntrigue.witnessPairs.find((w) => w.dispatchId === action.dispatchId);
      if (!pair || pair.resolved) return prevState;
      pair.resolved = action.pick;
      const pickedVoucher = action.pick === 'a' ? pair.witnessA.voucher : pair.witnessB.voucher;
      if (action.pick === pair.realSide) {
        state.legitimacy = clamp(state.legitimacy + 5, 0, 100);
        state.ministers[pickedVoucher].loyalty = clamp(state.ministers[pickedVoucher].loyalty + 6, 0, 100);
        state.turnEventsLog.push(`Cross-examination succeeded: trusted the true witness (+5 Mandate).`);
      } else {
        state.legitimacy = clamp(state.legitimacy - 5, 0, 100);
        state.turnEventsLog.push(`Cross-examination misled the court: trusted a panicked rumor (-5 Mandate).`);
      }
      return state;
    }

    case 'REVISE_WET_TABLET': {
      if (state.phase !== 'seasons_reckoning') return prevState;
      const tablet = state.firedTablets[action.tabletIndex];
      if (!tablet || tablet.turn !== state.turn) return prevState;
      if (tablet.revisionMode && tablet.revisionMode !== 'truth') return prevState;
      tablet.originalQuote = tablet.originalQuote ?? tablet.quote;
      const alt = buildAlternateMythQuotes(tablet);
      if (action.mode === 'scraped') {
        tablet.revisionMode = 'scraped';
        tablet.quote = alt.censored;
        state.legitimacy = clamp(state.legitimacy + 6, 0, 100);
        for (const m of Object.values(state.ministers)) {
          if (m.status === 'disgruntled' || m.status === 'plotting') {
            m.loyalty = clamp(m.loyalty + 6, 0, 100);
            m.status = getMinisterStatusFromLoyalty(m.loyalty);
          }
        }
        if (!state.narrativeFlags.includes('archive_tablet_scraped')) {
          state.narrativeFlags.push('archive_tablet_scraped');
        }
        state.turnEventsLog.push(
          'Bronze stylus scraped shame from wet clay (+6 Mandate, +6 loyalty to restless court).',
        );
      } else {
        if (state.stockpile.silver < 15 && state.scribes < 2) return prevState;
        if (state.stockpile.silver >= 15) {
          state.stockpile.silver -= 15;
        } else {
          state.scribes = Math.max(0, state.scribes - 1);
        }
        tablet.revisionMode = 'propaganda';
        tablet.quote = alt.mythic;
        state.legitimacy = clamp(state.legitimacy + 10, 0, 100);
        if (state.kilnState) {
          state.kilnState.propagandaBackfireUntilTurn = Math.max(
            state.kilnState.propagandaBackfireUntilTurn,
            state.turn + 2,
          );
        }
        if (!state.narrativeFlags.includes('archive_tablet_propaganda')) {
          state.narrativeFlags.push('archive_tablet_propaganda');
        }
        state.turnEventsLog.push(
          'Scribes gilded wet clay into imperial triumph (+10 Mandate; risks backfire if walls breach).',
        );
      }
      return state;
    }

    case 'RECARVE_CYLINDER_SEAL': {
      if (state.rituals?.sealRecarvedInEra) return prevState;
      state.customSeal = { ...action.seal };
      state.rituals.sealRecarvedInEra = true;
      state.turnEventsLog.push('Royal stone-cutter engraved a new dynastic cylinder seal.');
      return state;
    }

    case 'ENACT_SCRIPT_REFORM': {
      if (state.rituals?.scriptReformEnacted || state.writingScript === 'alphabet') return prevState;
      if (state.pillars.literacy.tier > 3 && state.turn < 8) return prevState;
      state.rituals.scriptReformEnacted = true;
      state.writingScript = 'alphabet';
      state.pillars.literacy.tier = 4;
      state.pillars.literacy.stability = 92;
      state.legitimacy = clamp(state.legitimacy - 14, 0, 100);
      state.ministers.archivist.loyalty = clamp(state.ministers.archivist.loyalty - 25, 0, 100);
      state.ministers.archivist.status = getMinisterStatusFromLoyalty(state.ministers.archivist.loyalty);
      if (!state.narrativeFlags.includes('alphabet_reformed')) {
        state.narrativeFlags.push('alphabet_reformed');
      }
      state.courtIntrigue.activeClash = {
        id: 'clash_alphabet_reform',
        title: 'Uproar Over the 22-Letter Alphabet',
        ministerA: 'archivist',
        ministerB: 'steward',
        body: 'The Chief Archivist trembles in fury as harbor merchants read royal tax tablets in a single afternoon using the new 22-letter coastal script.',
        labelA: 'Placate Priests & Scribes',
        labelB: 'Empower Merchant Literacy',
        compromiseCostSilver: 30,
      };
      recordTablet(
        state,
        'Birth of the 22-Letter Alphabet',
        'We cast aside six hundred palace signs so every ship-captain and smith might preserve our memory.',
        'pivot',
      );
      state.turnEventsLog.push(
        'SCRIPT REFORM: 22-Letter Coastal Alphabet enacted! Literacy restored & decay halted (-25 Archivist Loyalty, -14 Mandate).',
      );
      return state;
    }

    case 'RESOLVE_LIVER_ORACLE': {
      const oracle = state.rituals?.activeOracle;
      if (!oracle) return prevState;
      if (action.choice === 'dismiss_priests') {
        state.stockpile.silver += 15;
        state.legitimacy = clamp(state.legitimacy - 5, 0, 100);
        state.turnEventsLog.push('Dismissed the clay-liver priests (+15 Silver, -5 Mandate).');
      } else {
        const picked = action.choice === 'heed_a' ? 'a' : 'b';
        if (picked === oracle.realOmen) {
          state.citadelIntegrity = clamp(state.citadelIntegrity + 6, 0, 100);
          state.legitimacy = clamp(state.legitimacy + 6, 0, 100);
          state.turnEventsLog.push(`Clay Liver Oracle proved true! Prepared defenses (+6 Walls, +6 Mandate).`);
        } else {
          state.stockpile.grain = Math.max(0, state.stockpile.grain - 15);
          state.legitimacy = clamp(state.legitimacy - 4, 0, 100);
          state.turnEventsLog.push(`Heeded a false temple omen (-15 Grain spent chasing shadows, -4 Mandate).`);
        }
      }
      state.rituals.activeOracle = null;
      return state;
    }

    case 'RESOLVE_SOLAR_ECLIPSE': {
      const eclipse = state.rituals?.activeEclipse;
      if (!eclipse) return prevState;
      if (action.choice === 'penitence') {
        state.stockpile.grain = Math.max(0, state.stockpile.grain - 25);
        state.legitimacy = clamp(state.legitimacy + 12, 0, 100);
        state.turnEventsLog.push('Temple penitence calmed the darkened city (-25 Grain, +12 Mandate).');
      } else if (action.choice === 'scholar_calm') {
        applyPillarStabilityDelta(state, 'literacy', 10);
        state.legitimacy = clamp(state.legitimacy + 8, 0, 100);
        state.turnEventsLog.push('Scribes explained the shadowed sun with calm records (+10 Literacy, +8 Mandate).');
      } else {
        state.stockpile.silver += 30;
        state.legitimacy = clamp(state.legitimacy - 8, 0, 100);
        state.turnEventsLog.push('Exploited eclipse awe to collect emergency vows (+30 Silver, -8 Mandate).');
      }
      if (!state.narrativeFlags.includes('solar_eclipse_endured')) {
        state.narrativeFlags.push('solar_eclipse_endured');
      }
      recordTablet(
        state,
        'The Day the Sun Was Swallowed',
        'At noon the sky turned bronze, yet the royal house kept the kiln burning through the dark.',
        'crisis',
      );
      state.rituals.activeEclipse = null;
      return state;
    }

    case 'RESOLVE_EXILED_MONARCH': {
      const exiled = state.exiledMonarch;
      if (!exiled) return prevState;
      if (action.choice === 'grant_sanctuary') {
        state.citadelIntegrity = clamp(state.citadelIntegrity + 8, 0, 100);
        state.legitimacy = clamp(state.legitimacy + 6, 0, 100);
        state.refugeesSaved += 35;
        if (!state.narrativeFlags.includes('exiled_king_sanctuary')) {
          state.narrativeFlags.push('exiled_king_sanctuary');
        }
        recordTablet(
          state,
          `Sanctuary of ${exiled.rulerName}`,
          `We opened the guest wing to the displaced monarch of ${exiled.originName}; veteran guards joined our ramparts.`,
          'dispatch',
        );
        state.turnEventsLog.push(`Granted sanctuary to ${exiled.rulerName} (+8 Walls, +6 Mandate, +35 Refugees).`);
      } else if (action.choice === 'seize_treasury') {
        state.stockpile.silver += 55;
        state.stockpile.bronze += 12;
        state.legitimacy = clamp(state.legitimacy - 14, 0, 100);
        state.turnEventsLog.push(`Seized ${exiled.rulerName}’s fleeing chests (+55 Silver, +12 Bronze, -14 Mandate).`);
      } else {
        state.stockpile.silver += 35;
        const incoming = state.seaPeoplesWaves.find((w) => w.arrivesOnTurn >= state.turn);
        if (incoming) incoming.arrivesOnTurn += 1;
        if (!state.narrativeFlags.includes('exiled_king_ransomed')) {
          state.narrativeFlags.push('exiled_king_ransomed');
        }
        recordTablet(
          state,
          `Ransom of ${exiled.rulerName}`,
          `For thirty-five talents and one quiet season, we surrendered a fallen crown at the border.`,
          'dispatch',
        );
        state.turnEventsLog.push(`Ransomed ${exiled.rulerName} (+35 Silver, next raider wave delayed 1 season).`);
      }
      state.exiledMonarch = null;
      return state;
    }

    case 'TRADE_SMUGGLER_COVE': {
      if (!state.smugglersCove?.unlocked) return prevState;
      const deal = state.smugglersCove.deals.find((d) => d.id === action.dealId);
      if (!deal || deal.purchased || state.stockpile.silver < deal.costSilver) return prevState;
      state.stockpile.silver -= deal.costSilver;
      deal.purchased = true;
      state.smugglersCove.dealsUsedThisTurn += 1;
      state.smugglersCove.harborCorruption = clamp(
        state.smugglersCove.harborCorruption + deal.corruptionGain,
        0,
        100,
      );
      if (deal.kind === 'deserter_tin_copper') {
        state.stockpile.tin += 4;
        state.stockpile.copper += 12;
      } else if (deal.kind === 'stolen_temple_grain') {
        state.stockpile.grain += 65;
      } else {
        state.ironPips = clamp(state.ironPips + 1, 0, 12);
        if (state.ironPips >= 12 && state.ironStage === 'none') state.ironStage = 'early';
        state.scribes += 1;
      }
      if (!state.narrativeFlags.includes('smuggler_cove_ledgers')) {
        state.narrativeFlags.push('smuggler_cove_ledgers');
      }
      recordTablet(
        state,
        `Underground Deal: ${deal.label}`,
        `Under shuttered quay lanterns we traded ${deal.costSilver} silver for ${deal.gainSummary}.`,
        'dispatch',
      );
      if (state.smugglersCove.harborCorruption >= 45) {
        adjustMinisterLoyalty(state, 'diplomacy', -8);
      }
      state.turnEventsLog.push(`Smuggler’s Cove: ${deal.label} (${deal.gainSummary}).`);
      return state;
    }

    case 'FIRE_KILN': {
      if (state.phase !== 'seasons_reckoning') return prevState;
      if (state.activeCrisis && !state.activeCrisis.resolvedStanceId) return prevState;
      advanceSeasonAndDominoes(state);
      return state;
    }

    default:
      return prevState;
  }
}
