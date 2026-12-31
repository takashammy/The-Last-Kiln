import type { PrngState } from './prng.js';

export type KingdomId = 'ugarit' | 'hattusa' | 'egypt' | 'alashiya';
export type CampaignMode = 'slice_6y' | 'full_12y' | 'grand_24y';
export type FlashpointId =
  | 'final_week_ugarit'
  | 'battle_nile_delta'
  | 'starving_lion_gate'
  | 'last_copper_island';
export type WritingScript =
  | 'cuneiform'
  | 'linear_b'
  | 'hieratic'
  | 'phoenician'
  | 'alphabet'
  | 'nomad_tallies';
export type ScenarioPackId =
  | 'bronze_collapse_base'
  | 'oars_of_the_sea'
  | 'ashes_of_the_aegean'
  | 'eastern_gate'
  | 'phoenician_dawn';
export type CampaignEra = 'bronze_collapse' | 'iron_rebirth';
export type Season = 'spring' | 'summer' | 'harvest' | 'winter';
export type TurnPhase =
  | 'kiln_desk'
  | 'relief_map'
  | 'palace_decrees'
  | 'seasons_reckoning'
  | 'epilogue';

export type PillarId =
  | 'metallurgy'
  | 'literacy'
  | 'maritime'
  | 'agriculture'
  | 'diplomacy';

export type PillarTier = 4 | 3 | 2 | 1;

export type ResourceId =
  | 'grain'
  | 'copper'
  | 'tin'
  | 'timber'
  | 'silver'
  | 'bronze';

export type Stockpile = Record<ResourceId, number>;

export type NodeId =
  | 'ugarit'
  | 'hattusa'
  | 'carchemish'
  | 'alashiya'
  | 'pi_ramesses'
  | 'mycenae'
  | 'assyria';

export type TradeRouteId =
  | 'ugarit_alashiya'
  | 'ugarit_hattusa'
  | 'ugarit_egypt'
  | 'ugarit_carchemish'
  | 'carchemish_assyria'
  | 'alashiya_egypt'
  | 'mycenae_alashiya'
  | 'hattusa_carchemish';

export type SeaPeoplesGroup =
  | 'sherden'
  | 'peleset'
  | 'tjeker'
  | 'lukka'
  | 'denyen';

export type SealEmblem =
  | 'ugarit'
  | 'hattusa'
  | 'egypt'
  | 'alashiya'
  | 'carchemish'
  | 'sea_peoples'
  | 'scribe'
  | 'foundry';

export type OmenId =
  | 'scribe_plague'
  | 'great_tremor'
  | 'tin_embargo'
  | 'historical_ugarit';

export type LegacyEndingId =
  | 'iron_dawn'
  | 'hollow_fortress'
  | 'new_peoples'
  | 'exodus_fleet'
  | 'kiln_baked_silence';

export interface PillarDowngradeEvent {
  turn: number;
  fromTier: PillarTier;
  toTier: PillarTier;
  cause: string;
}

export interface PillarState {
  id: PillarId;
  tier: PillarTier;
  stability: number; // 0..100
  history: PillarDowngradeEvent[];
}

export interface MapNodeState {
  id: NodeId;
  name: string;
  title: string;
  region: string;
  x: number; // SVG relief coordinate (0..1000)
  y: number; // SVG relief coordinate (0..620)
  status: 'thriving' | 'strained' | 'besieged' | 'fallen';
  stability: number; // 0..100 for AI resilience
  trust: number; // 0..100 with player
  exports: ResourceId[];
  needs: ResourceId[];
  isPlayer: boolean;
  fallenTurn?: number;
}

export interface RouteOrder {
  mode: 'import' | 'aid';
  sendResource: ResourceId;
  sendAmount: number;
  receiveResource?: ResourceId;
  receiveAmount?: number;
}

export interface TradeRouteState {
  id: TradeRouteId;
  from: NodeId;
  to: NodeId;
  label: string;
  primaryResource: ResourceId;
  kind: 'sea' | 'land';
  transitTurns: number;
  basePiracy: number; // 0..1
  status: 'active' | 'strained' | 'snapped';
  escortAssigned: number;
  order?: RouteOrder;
  /** Quadratic Bezier control point for inlaid SVG wire rendering */
  curveX: number;
  curveY: number;
}

export interface InTransitShipment {
  id: string;
  routeId: TradeRouteId;
  from: NodeId;
  to: NodeId;
  resource: ResourceId;
  amount: number;
  arrivesOnTurn: number;
  escorted: boolean;
  kind: 'import' | 'aid';
}

export interface SeaPeoplesWave {
  id: string;
  group: SeaPeoplesGroup;
  strength: number; // 15..100
  targetNode: NodeId;
  arrivesOnTurn: number;
  origin: string;
  kind: 'fleet' | 'ox_cart';
  scouted?: boolean;
}

export interface RefugeeCampState {
  id: string;
  originNode: NodeId;
  originName: string;
  families: number;
  arrivedTurn: number;
}

export interface WarTableState {
  scoutSkiffsTotal: number;
  scoutSkiffsUsedThisTurn: number;
  reroutedConvoysThisTurn: boolean;
  harborChainTrapArmed: boolean;
  refugeeCamp: RefugeeCampState | null;
}

export interface DispatchEffect {
  resources?: Partial<Stockpile>;
  legitimacy?: number;
  citadelIntegrity?: number;
  scribes?: number;
  ironPips?: number;
  exodusArks?: number;
  settledFederates?: number;
  pillarStability?: Partial<Record<PillarId, number>>;
  nodeTrust?: Partial<Record<NodeId, number>>;
  nodeStability?: Partial<Record<NodeId, number>>;
  createObligation?: {
    targetNode: NodeId;
    resource: ResourceId;
    amount: number;
    dueInTurns: number;
    label: string;
  };
  spawnRefugees?: number;
  setFlag?: string;
  archiveQuote?: string;
}

export interface DispatchChoice {
  id: string;
  label: string;
  tone: 'aid' | 'bargain' | 'refuse' | 'bold' | 'note';
  stakesSummary: string;
  effect: DispatchEffect;
}

export interface ClayDispatch {
  id: string;
  templateId: string;
  senderNode: NodeId | 'palace';
  senderName: string;
  senderTitle: string;
  seal: SealEmblem;
  sentTurn: number;
  arrivedTurn: number;
  title: string;
  body: string;
  oralRumorNote?: string;
  chainTag?: string;
  mandatory: boolean;
  answeredChoiceId?: string;
  choices: DispatchChoice[];
  highlightNodes: NodeId[];
  highlightResources: ResourceId[];
}

export interface PendingObligation {
  id: string;
  targetNode: NodeId;
  resource: ResourceId;
  amount: number;
  dueOnTurn: number;
  label: string;
  fulfilled: boolean;
}

export interface PalaceDecreeSpec {
  id: string;
  title: string;
  inscription: string;
  summary: string;
  mechanicalTag: string;
  repeatable: boolean;
  minTurn?: number;
  requiresPillar?: { id: PillarId; minTier: PillarTier };
  kingdomOnly?: KingdomId[];
  resourceDelta?: Partial<Stockpile>;
  legitimacyDelta?: number;
  citadelDelta?: number;
  scribesDelta?: number;
  galleysDelta?: number;
  chariotsDelta?: number;
  ironPipsDelta?: number;
  settledFederatesDelta?: number;
  pillarStabilityDelta?: Partial<Record<PillarId, number>>;
  forceDowngradePillar?: PillarId;
  nodeTrustDelta?: Partial<Record<NodeId, number>>;
  refugeesSavedDelta?: number;
  archiveQuote: string;
}

export interface CrisisStance {
  id: string;
  label: string;
  requirementText?: string;
  available: boolean;
  lockedReason?: string;
  riskLabel: 'Low Risk' | 'Moderate Risk' | 'High Risk' | 'Desperate';
  summary: string;
}

export interface CrisisEvent {
  id: string;
  kind:
    | 'sea_peoples_raid'
    | 'earthquake'
    | 'drought_spike'
    | 'labor_strike'
    | 'palace_conspiracy';
  title: string;
  description: string;
  targetNode: NodeId;
  severity: number; // 1..100
  group?: SeaPeoplesGroup;
  stances: CrisisStance[];
  resolvedStanceId?: string;
  outcomeText?: string;
  act?: 1 | 2;
  act1ChoiceLabel?: string;
  act1BrokeThrough?: boolean;
}

export type TabletRevisionMode = 'truth' | 'scraped' | 'propaganda';
export type MuseumVerdictId = 'honest_archive' | 'gouged_archive' | 'imperial_myth';

export interface FiredTabletRecord {
  turn: number;
  yearBce: number;
  season: Season;
  headline: string;
  quote: string;
  literacyTierAtFiring: PillarTier;
  damaged: boolean;
  category: 'decree' | 'dispatch' | 'collapse' | 'crisis' | 'pivot';
  revisionMode?: TabletRevisionMode;
  originalQuote?: string;
}

export interface KilnFoundryState {
  brittleBronzeStock: number;
  cedarStokedThisTurn: boolean;
  propagandaBackfireUntilTurn: number;
}

export type CounterOfferQuantity = 'full' | 'half';
export type CounterOfferSubstitute = 'none' | 'copper' | 'timber' | 'bronze';
export type CounterOfferCondition = 'none' | 'tin_road' | 'naval_escort' | 'royal_pledge';
export type EnvoyPurpose = 'relief_plea' | 'raider_warning' | 'redirect_raiders' | 'dynastic_marriage';
export type ReceptionRating = 'insulting' | 'tense' | 'fair' | 'generous';

export interface DiplomacyState {
  envoySentThisTurn: boolean;
  counterOfferUsedDispatchIds: string[];
  whisperHeat: number;
  forgeriesExposed: number;
  royalMarriageNode: NodeId | null;
  lastEnvoyLog: string | null;
}

export type ScribeFocusLens = 'ledger' | 'charts' | 'court';
export type ConspiracyEvidence = 'none' | 'watched' | 'intercepted';

export interface RoyalHeirState {
  id: string;
  name: string;
  title: string;
  auraSummary: string;
  auraKind: 'trade' | 'defense' | 'literacy' | 'mandate';
  status: 'court' | 'marriage_pledge' | 'leading_wall' | 'captured';
  deployedNode?: NodeId;
  marriageRewardClaimed?: boolean;
  lastAssignedTurn?: number;
}

export interface ActiveCourtClash {
  id: string;
  title: string;
  ministerA: MinisterId;
  ministerB: MinisterId;
  body: string;
  labelA: string;
  labelB: string;
  compromiseCostSilver: number;
}

export interface WitnessCrossExam {
  dispatchId: string;
  witnessA: { name: string; claim: string; voucher: MinisterId };
  witnessB: { name: string; claim: string; voucher: MinisterId };
  realSide: 'a' | 'b';
  resolved?: 'a' | 'b';
}

export interface CourtIntrigueState {
  activeClash: ActiveCourtClash | null;
  lastClashTurn: number;
  ministerEvidence: Partial<Record<MinisterId, ConspiracyEvidence>>;
  heirs: RoyalHeirState[];
  scribeFocusLens: ScribeFocusLens;
  witnessPairs: WitnessCrossExam[];
}

export type SealAuthorityMotif = 'baal' | 'maat' | 'lions';
export type SealCraftMotif = 'scales' | 'anvil' | 'cedar_hull';
export type SealLegacyMotif = 'open_gate' | 'scroll_stylus' | 'veiled_serpent';

export interface CustomSealConfig {
  authority: SealAuthorityMotif;
  craft: SealCraftMotif;
  legacy: SealLegacyMotif;
}

export interface ActiveLiverOracle {
  id: string;
  turn: number;
  title: string;
  prophecyA: string;
  prophecyB: string;
  realOmen: 'a' | 'b';
  scholarlyClue: string;
}

export interface ActiveSolarEclipse {
  id: string;
  turn: number;
  title: string;
  description: string;
}

export interface RitualsAndSealState {
  sealRecarvedInEra: boolean;
  scriptReformEnacted: boolean;
  activeOracle: ActiveLiverOracle | null;
  activeEclipse: ActiveSolarEclipse | null;
  eclipseOccurred: boolean;
}

export interface GhostDynastyEcho {
  id: string;
  kingdomId: KingdomId;
  ruler: string;
  endingId: LegacyEndingId;
  endingTitle: string;
  customSeal: CustomSealConfig;
  verdictId: MuseumVerdictId;
  turnsSurvived: number;
}

export type RivalMonarchStance = 'blood_brother' | 'cordial' | 'suspicious' | 'bitter_rival';

export interface RivalMonarchState {
  nodeId: NodeId;
  rulerName: string;
  stance: RivalMonarchStance;
  secretAgenda: string;
  agendaRevealed: boolean;
  oathsHonored: number;
  oathsBroken: number;
  lastMemory: string;
}

export interface ExiledMonarchEvent {
  nodeId: NodeId;
  rulerName: string;
  originName: string;
  arrivedTurn: number;
}

export type SmugglerDealKind = 'deserter_tin_copper' | 'stolen_temple_grain' | 'runaway_iron_smiths';

export interface SmugglerDeal {
  id: string;
  kind: SmugglerDealKind;
  label: string;
  costSummary: string;
  gainSummary: string;
  costSilver: number;
  corruptionGain: number;
  purchased: boolean;
}

export interface SmugglersCoveState {
  unlocked: boolean;
  harborCorruption: number;
  dealsUsedThisTurn: number;
  deals: SmugglerDeal[];
}

export interface CollapseSeedProfile {
  seed: string;
  droughtPeakTurn: number;
  droughtEpicenter: 'anatolia' | 'levant';
  quakeStormTurn: number;
  tinCollapseTurn: number;
}

export interface TurnAllocations {
  bronzeBatches: number;
  useScrapSmelting: boolean;
  fundIronBloomery: boolean;
  granaryRation: 'full' | 'tight' | 'starvation';
  scribeFunding: 'full' | 'reduced' | 'none';
  repairWalls: boolean;
  buildExodusArk: boolean;
}

export interface TurnForecast {
  resourceDelta: Stockpile;
  projectedStockpile: Stockpile;
  unmetGrainDeficit: number;
  unmetBronzeDeficit: number;
  homeDefensePower: number;
  galleysAvailable: number;
  chariotsAvailable: number;
  ironPipsNext: number;
  warnings: string[];
}

export interface EpilogueReport {
  endingId: LegacyEndingId;
  title: string;
  outcomeTier: string;
  yearExcavated: number;
  trenchCode: string;
  curatorSummary: string;
  scores: {
    yearsEndured: number;
    turnsSurvived: number;
    refugeesSaved: number;
    archiveIntegrity: number;
    ironProgress: number;
    pillarsIntact: number;
  };
  tablets: FiredTabletRecord[];
  archaeologistNotes?: string[];
  museumVerdict?: {
    id: MuseumVerdictId;
    title: string;
    stampLabel: string;
    summary: string;
    truthRatio: number;
    scrapedCount: number;
    propagandaCount: number;
  };
}

export interface KingdomDefinition {
  id: KingdomId;
  name: string;
  ruler: string;
  subtitle: string;
  difficulty: 'Signature' | 'Hard' | 'Tactical' | 'Economic';
  homeNode: NodeId;
  strengthSummary: string;
  vulnerabilitySummary: string;
  uniqueMechanicTitle: string;
  uniqueMechanicDesc: string;
  startingStockpile: Stockpile;
  startingPillars: Record<PillarId, PillarTier>;
  startingGalleys: number;
  startingChariots: number;
  startingScribes: number;
  startingIronPips: number;
  baseHarvestGrain: number;
  basePopulationGrainUpkeep: number;
}

export type DistrictId =
  | 'foundry_quarter'
  | 'house_of_tablets'
  | 'harbor_quay'
  | 'royal_terraces'
  | 'envoy_hall';

export type DistrictStatus = 'intact' | 'fortified' | 'cannibalized' | 'ruined';

export interface DistrictState {
  id: DistrictId;
  name: string;
  pillarId: PillarId;
  status: DistrictStatus;
  bonusSummary: string;
  salvageSummary: string;
}

export type MinisterId = 'archivist' | 'admiral' | 'foundryman' | 'steward' | 'marshal';
export type MinisterStatus = 'loyal' | 'disgruntled' | 'plotting' | 'exiled';

export interface MinisterState {
  id: MinisterId;
  name: string;
  title: string;
  pillarId: PillarId;
  loyalty: number; // 0..100
  status: MinisterStatus;
  traitName: string;
  traitDesc: string;
}

export type RebirthProjectId =
  | 'alphabet_revival'
  | 'iron_trade_league'
  | 'citadel_renaissance';

export interface ChronicleSnapshot {
  version: 1;
  exportedAtTurn: number;
  sourceScenario: ScenarioPackId;
  kingdomId: KingdomId;
  seed: string;
  endingId: LegacyEndingId;
  yearBceEnded: number;
  ironStage: GameState['ironStage'];
  literacyTier: PillarTier;
  settledFederates: number;
  refugeesSaved: number;
  fallenNodes: NodeId[];
  survivingRoutes: TradeRouteId[];
  narrativeFlags: string[];
  firedTablets: FiredTabletRecord[];
}

export interface KingdomState {
  nileAmbushCharges: number; // Egypt: 0..2, each grants +22 defense on next raid and consumes 1 on raid resolution
  vassalsPruned: boolean; // Hattusa
  brokerageCount: number; // Ugarit
  copperEmbargoesUsed: number; // Alashiya
}

export interface GameState {
  version: number;
  scenarioId: ScenarioPackId;
  writingScript: WritingScript;
  era: CampaignEra;
  turn: number; // 1..maxTurns
  maxTurns: number; // 24 (slice), 48 (full), or 96 (grand)
  yearIndex: number; // 1..24
  yearBce: number; // 1192..1168
  season: Season;
  phase: TurnPhase;
  kingdomId: KingdomId;
  kingdomState: KingdomState;
  homeNode: NodeId;
  mode: CampaignMode;
  omens: OmenId[];
  seedProfile: CollapseSeedProfile;
  prng: PrngState;

  stockpile: Stockpile;
  pillars: Record<PillarId, PillarState>;
  districts: Record<DistrictId, DistrictState>;
  ministers: Record<MinisterId, MinisterState>;
  rebirthProjectsCompleted: RebirthProjectId[];
  citadelIntegrity: number; // 0..100 (0 = capital falls)
  legitimacy: number; // 0..100
  scribes: number;
  galleysTotal: number;
  chariotsTotal: number;

  ironPips: number; // 0..12
  ironStage: 'none' | 'early' | 'tempered';
  ironTemperedTurns: number;
  exodusArks: number; // 0..4
  settledFederates: number;
  federateGroups: SeaPeoplesGroup[];
  refugeesSaved: number;
  globalCollapseIndex: number; // 0..100

  nodes: Record<NodeId, MapNodeState>;
  routes: Record<TradeRouteId, TradeRouteState>;
  inTransit: InTransitShipment[];
  seaPeoplesWaves: SeaPeoplesWave[];
  warTable: WarTableState;
  kilnState: KilnFoundryState;
  diplomacy: DiplomacyState;
  courtIntrigue: CourtIntrigueState;
  customSeal: CustomSealConfig;
  rituals: RitualsAndSealState;
  ghostEchoes?: GhostDynastyEcho[];
  rivalKings: Record<NodeId, RivalMonarchState>;
  flashpointId?: FlashpointId;
  exiledMonarch: ExiledMonarchEvent | null;
  smugglersCove: SmugglersCoveState;

  activeDispatches: ClayDispatch[];
  seenDispatchTemplates: string[];
  narrativeFlags: string[];
  pendingObligations: PendingObligation[];

  allocations: TurnAllocations;
  signedDecreesThisTurn: string[];
  enactedDecreeIds: string[];
  pendingPillarDowngrades: PillarId[];

  activeCrisis: CrisisEvent | null;
  turnEventsLog: string[];
  firedTablets: FiredTabletRecord[];
  epilogue: EpilogueReport | null;

  actionCount: number;
}

export type GameAction =
  | { type: 'ANSWER_DISPATCH'; dispatchId: string; choiceId: string }
  | {
      type: 'SUBMIT_COUNTER_OFFER';
      dispatchId: string;
      quantityMode: CounterOfferQuantity;
      substitute: CounterOfferSubstitute;
      condition: CounterOfferCondition;
    }
  | {
      type: 'SEND_PROACTIVE_ENVOY';
      targetNode: NodeId;
      purpose: EnvoyPurpose;
      counterfeit?: boolean;
      spoofSender?: NodeId;
    }
  | { type: 'RESOLVE_COURT_CLASH'; choice: 'back_a' | 'back_b' | 'compromise' }
  | {
      type: 'INVESTIGATE_MINISTER';
      ministerId: MinisterId;
      method: 'watch_scribe' | 'intercept_note' | 'public_trial';
    }
  | {
      type: 'DEPLOY_ROYAL_HEIR';
      heirId: string;
      order: 'marriage_pledge' | 'lead_wall' | 'recall_court';
      targetNode?: NodeId;
    }
  | { type: 'SET_SCRIBE_FOCUS_LENS'; lens: ScribeFocusLens }
  | { type: 'CROSS_EXAMINE_WITNESS'; dispatchId: string; pick: 'a' | 'b' }
  | { type: 'RECARVE_CYLINDER_SEAL'; seal: CustomSealConfig }
  | { type: 'ENACT_SCRIPT_REFORM' }
  | { type: 'RESOLVE_LIVER_ORACLE'; choice: 'heed_a' | 'heed_b' | 'dismiss_priests' }
  | { type: 'RESOLVE_SOLAR_ECLIPSE'; choice: 'penitence' | 'scholar_calm' | 'exploit_awe' }
  | { type: 'RESOLVE_EXILED_MONARCH'; choice: 'grant_sanctuary' | 'seize_treasury' | 'ransom_king' }
  | { type: 'TRADE_SMUGGLER_COVE'; dealId: string }
  | { type: 'ADVANCE_TO_RELIEF_MAP' }
  | { type: 'SET_BRONZE_BATCHES'; batches: number; useScrap?: boolean }
  | { type: 'TOGGLE_IRON_BLOOMERY'; enabled: boolean }
  | { type: 'STOKE_BLOOMERY_CEDAR' }
  | { type: 'SET_ROUTE_ORDER'; routeId: TradeRouteId; order?: RouteOrder }
  | { type: 'SET_ROUTE_ESCORT'; routeId: TradeRouteId; count: number }
  | { type: 'SHADOW_RAIDER_WAVE'; waveId: string }
  | { type: 'TOGGLE_CONVOYS_REROUTE'; enabled: boolean }
  | { type: 'ARM_HARBOR_CHAIN_TRAP' }
  | { type: 'RESOLVE_REFUGEE_CAMP'; choice: 'open_gate' | 'levy_militia' | 'barter_away' }
  | { type: 'SET_GRANARY_RATION'; ration: 'full' | 'tight' | 'starvation' }
  | { type: 'SET_SCRIBE_FUNDING'; funding: 'full' | 'reduced' | 'none' }
  | { type: 'TOGGLE_WALL_REPAIR'; enabled: boolean }
  | { type: 'TOGGLE_EXODUS_ARK'; enabled: boolean }
  | { type: 'FORTIFY_DISTRICT'; districtId: DistrictId }
  | { type: 'CANNIBALIZE_DISTRICT'; districtId: DistrictId }
  | { type: 'GRANT_MINISTER_FAVOR'; ministerId: MinisterId }
  | { type: 'EXILE_MINISTER'; ministerId: MinisterId }
  | { type: 'ENACT_REBIRTH_PROJECT'; projectId: RebirthProjectId }
  | { type: 'ADVANCE_TO_DECREES' }
  | { type: 'RETURN_TO_RELIEF_MAP' }
  | { type: 'ENACT_DECREE'; decreeId: string }
  | { type: 'DISMANTLE_PILLAR'; pillarId: PillarId; voluntary: boolean }
  | { type: 'LAUNCH_EXODUS_EVACUATION' }
  | { type: 'ADVANCE_TO_RECKONING' }
  | { type: 'RESOLVE_CRISIS_STANCE'; stanceId: string }
  | { type: 'REVISE_WET_TABLET'; tabletIndex: number; mode: 'scraped' | 'propaganda' }
  | { type: 'FIRE_KILN' };
