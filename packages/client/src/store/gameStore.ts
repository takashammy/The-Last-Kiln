import { create } from 'zustand';
import {
  applyAction,
  createInitialHeirs,
  createInitialRivalKings,
  createInitialState,
  createSeasonalSmugglerDeals,
  DEFAULT_CUSTOM_SEAL,
  evaluateUnlockedCuriosities,
  type CampaignMode,
  type CustomSealConfig,
  type FlashpointId,
  type GameAction,
  type GameState,
  type KingdomId,
  type NodeId,
  type OmenId,
  type PillarId,
  type ResourceId,
  type TradeRouteId,
} from '@last-kiln/sim';
import { soundEngine } from '../audio/soundscape';
import { getSavedGhostEchoes, recordCompletedDynasty } from './metaArchive';

const SAVE_KEY = 'the-last-kiln-save-v1';

function loadSavedState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (
      parsed &&
      parsed.version === 1 &&
      parsed.stockpile &&
      parsed.pillars &&
      parsed.districts &&
      parsed.ministers &&
      parsed.kingdomState &&
      parsed.scenarioId &&
      parsed.writingScript &&
      parsed.era
    ) {
      if (!parsed.warTable) {
        parsed.warTable = {
          scoutSkiffsTotal: parsed.kingdomId === 'hattusa' ? 1 : 2,
          scoutSkiffsUsedThisTurn: 0,
          reroutedConvoysThisTurn: false,
          harborChainTrapArmed: false,
          refugeeCamp: null,
        };
      }
      if (!parsed.kilnState) {
        parsed.kilnState = {
          brittleBronzeStock: 0,
          cedarStokedThisTurn: false,
          propagandaBackfireUntilTurn: 0,
        };
      }
      if (!parsed.diplomacy) {
        parsed.diplomacy = {
          envoySentThisTurn: false,
          counterOfferUsedDispatchIds: [],
          whisperHeat: 0,
          forgeriesExposed: 0,
          royalMarriageNode: null,
          lastEnvoyLog: null,
        };
      }
      if (!parsed.courtIntrigue) {
        parsed.courtIntrigue = {
          activeClash: null,
          lastClashTurn: 0,
          ministerEvidence: {},
          heirs: createInitialHeirs(parsed.kingdomId),
          scribeFocusLens: 'ledger',
          witnessPairs: [],
        };
      }
      if (!parsed.customSeal) {
        parsed.customSeal = { ...DEFAULT_CUSTOM_SEAL };
      }
      if (!parsed.rituals) {
        parsed.rituals = {
          sealRecarvedInEra: false,
          scriptReformEnacted: false,
          activeOracle: null,
          activeEclipse: null,
          eclipseOccurred: false,
        };
      }
      if (!parsed.rivalKings) {
        parsed.rivalKings = createInitialRivalKings(parsed.homeNode);
      }
      if (parsed.exiledMonarch === undefined) {
        parsed.exiledMonarch = null;
      }
      if (!parsed.smugglersCove) {
        parsed.smugglersCove = {
          unlocked: false,
          harborCorruption: 0,
          dealsUsedThisTurn: 0,
          deals: createSeasonalSmugglerDeals(parsed.turn ?? 1),
        };
      }
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function persistState(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export interface ClientStore {
  screen: 'title' | 'playing' | 'museum';
  game: GameState;
  hasSavedGame: boolean;

  selectedDispatchId: string | null;
  selectedRouteId: TradeRouteId | null;
  highlightedNodes: NodeId[];
  highlightedResources: ResourceId[];
  dismantleModalPillar: PillarId | null;
  archiveDrawerOpen: boolean;
  settingsMenuOpen: boolean;
  activeMapToken: 'galley' | 'chariot' | 'scout' | 'barge' | null;
  draggingMapToken: { kind: 'galley' | 'chariot' | 'scout' | 'barge'; x: number; y: number } | null;

  archivistClarity: boolean;
  lighting25D: boolean;
  muted: boolean;
  ambienceOn: boolean;
  kilnFlashing: boolean;
  liveAnnouncement: string;

  startNewCampaign: (config: {
    kingdomId: KingdomId;
    mode: CampaignMode;
    seed: string;
    omens: OmenId[];
    customSeal?: CustomSealConfig;
    flashpointId?: FlashpointId;
  }) => void;
  resumeSavedCampaign: () => void;
  returnToTitle: () => void;
  openMuseumWing: () => void;
  dispatch: (action: GameAction) => void;

  setSelectedDispatch: (id: string | null) => void;
  setSelectedRoute: (id: TradeRouteId | null) => void;
  setHighlights: (nodes: NodeId[], resources: ResourceId[]) => void;
  openDismantleModal: (pillar: PillarId | null) => void;
  setArchiveDrawerOpen: (open: boolean) => void;
  setSettingsMenuOpen: (open: boolean) => void;
  setActiveMapToken: (token: 'galley' | 'chariot' | 'scout' | 'barge' | null) => void;
  setDraggingMapToken: (
    drag: { kind: 'galley' | 'chariot' | 'scout' | 'barge'; x: number; y: number } | null,
  ) => void;
  toggleArchivistClarity: () => void;
  toggleLighting25D: () => void;
  toggleMute: () => void;
  toggleAmbience: () => void;
}

const saved = typeof window !== 'undefined' ? loadSavedState() : null;
const defaultGame = saved ?? createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y' });

export const useGameStore = create<ClientStore>((set, get) => ({
  screen: 'title',
  game: defaultGame,
  hasSavedGame: saved !== null,

  selectedDispatchId: defaultGame.activeDispatches[0]?.id ?? null,
  selectedRouteId: null,
  highlightedNodes: [],
  highlightedResources: [],
  dismantleModalPillar: null,
  archiveDrawerOpen: false,
  settingsMenuOpen: false,
  activeMapToken: null,
  draggingMapToken: null,

  archivistClarity: false,
  lighting25D: true,
  muted: false,
  ambienceOn: false,
  kilnFlashing: false,
  liveAnnouncement: '',

  startNewCampaign: ({ kingdomId, mode, seed, omens, customSeal, flashpointId }) => {
    const ghostEchoes = getSavedGhostEchoes();
    const next = createInitialState({
      kingdomId,
      mode,
      seed,
      omens,
      customSeal,
      ghostEchoes,
      flashpointId,
    });
    persistState(next);
    soundEngine.playKilnFire();
    soundEngine.updateAmbienceMood(next.globalCollapseIndex, next.pillars.literacy.tier);
    set({
      screen: 'playing',
      game: next,
      hasSavedGame: true,
      selectedDispatchId: next.activeDispatches[0]?.id ?? null,
      selectedRouteId: null,
      dismantleModalPillar: null,
      archiveDrawerOpen: false,
      liveAnnouncement: `Campaign begun: ${kingdomId.toUpperCase()}, Year 1 Spring, Seed ${next.seedProfile.seed}.`,
    });
  },

  resumeSavedCampaign: () => {
    const loaded = loadSavedState();
    const g = loaded ?? get().game;
    soundEngine.playStylusTap();
    soundEngine.updateAmbienceMood(g.globalCollapseIndex, g.pillars.literacy.tier);
    set({
      screen: 'playing',
      game: g,
      selectedDispatchId: g.activeDispatches[0]?.id ?? null,
      archiveDrawerOpen: false,
      liveAnnouncement: `Resumed campaign at Turn ${g.turn}, ${g.yearBce} BCE.`,
    });
  },

  returnToTitle: () => {
    set({ screen: 'title', dismantleModalPillar: null, archiveDrawerOpen: false });
  },

  openMuseumWing: () => {
    soundEngine.playPapyrusRustle();
    set({ screen: 'museum', dismantleModalPillar: null, archiveDrawerOpen: false });
  },

  dispatch: (action) => {
    const prev = get().game;
    const next = applyAction(prev, action);
    if (next === prev) return;

    persistState(next);
    if (next.phase === 'epilogue' && next.epilogue) {
      recordCompletedDynasty(next, evaluateUnlockedCuriosities(next));
    }
    soundEngine.updateAmbienceMood(next.globalCollapseIndex, next.pillars.literacy.tier);

    // Sound effects & visceral kiln flash tied to interaction semantics
    let announcement = '';
    switch (action.type) {
      case 'ANSWER_DISPATCH':
        soundEngine.playStylusTap();
        announcement = 'Reply seal impressed into clay tablet.';
        break;
      case 'SUBMIT_COUNTER_OFFER':
        soundEngine.playCylinderSeal();
        announcement = 'Counter-offer sealed and pressed onto the envoy tablet.';
        break;
      case 'SEND_PROACTIVE_ENVOY':
        if (action.counterfeit) {
          soundEngine.playPapyrusRustle();
          soundEngine.playCylinderSeal();
        } else {
          soundEngine.playCylinderSeal();
        }
        announcement = next.diplomacy?.lastEnvoyLog ?? 'Royal envoy dispatched.';
        break;
      case 'SET_BRONZE_BATCHES':
      case 'SET_ROUTE_ORDER':
      case 'TOGGLE_IRON_BLOOMERY':
        soundEngine.playBronzePing();
        break;
      case 'RESOLVE_EXILED_MONARCH':
        soundEngine.playCylinderSeal();
        announcement = 'Royal verdict issued to the exiled monarch at the outer gate.';
        break;
      case 'TRADE_SMUGGLER_COVE':
        soundEngine.playTokenDrop();
        announcement = 'Clandestine smuggler cargo unloaded beneath shuttered quay lanterns.';
        break;
      case 'STOKE_BLOOMERY_CEDAR':
        soundEngine.playHearthStoke();
        announcement = 'Palace cedar hurled into the bloomery furnace (+1 Iron pip, -8 Mandate, -6 Walls).';
        break;
      case 'REVISE_WET_TABLET':
        if (action.mode === 'scraped') {
          soundEngine.playClayScrape();
          announcement = 'Bronze stylus scraped across wet clay (+6 Mandate; gouge marks left).';
        } else {
          soundEngine.playCylinderSeal();
          announcement = 'Tablet gilded into imperial propaganda (+10 Mandate, -15 Silver).';
        }
        break;
      case 'SET_ROUTE_ESCORT':
        soundEngine.playTokenDrop();
        announcement = 'Miniature escort positioned on the war table.';
        break;
      case 'SHADOW_RAIDER_WAVE':
        soundEngine.playTokenDrop();
        announcement = 'Scout skiff dispatched to shadow incoming raiders (+8 Defense).';
        break;
      case 'TOGGLE_CONVOYS_REROUTE':
        soundEngine.playTokenDrop();
        announcement = action.enabled
          ? 'Merchant convoys rerouted along outer sea (-65% piracy, +1 season transit).'
          : 'Merchant convoys restored to direct coastal lanes.';
        break;
      case 'ARM_HARBOR_CHAIN_TRAP':
        soundEngine.playChainRattle();
        announcement = 'Heavy bronze harbor chain trap drawn across the bay (+18 Defense).';
        break;
      case 'RESOLVE_REFUGEE_CAMP':
        soundEngine.playTokenDrop();
        announcement = 'Orders sent to the refugee camp outside the outer gate.';
        break;
      case 'ENACT_DECREE':
        soundEngine.playCylinderSeal();
        announcement = 'Royal Cylinder Seal rolled across decree.';
        break;
      case 'DISMANTLE_PILLAR':
        soundEngine.playPillarCrack();
        announcement = `${action.pillarId} pillar fractured to Tier ${next.pillars[action.pillarId].tier}.`;
        break;
      case 'RESOLVE_CRISIS_STANCE':
        soundEngine.playCylinderSeal();
        announcement = next.activeCrisis?.outcomeText ?? 'Crisis resolved.';
        break;
      case 'FIRE_KILN':
        soundEngine.playKilnFire();
        if (next.phase === 'epilogue' && next.epilogue) {
          recordCompletedDynasty(next);
        }
        announcement =
          next.phase === 'epilogue'
            ? `Campaign concluded: ${next.epilogue?.title ?? 'Epilogue'}.`
            : `Royal Kiln fired. Entering Year ${next.yearIndex} (${next.yearBce} BCE), ${next.season}.`;
        set({ kilnFlashing: true });
        setTimeout(() => set({ kilnFlashing: false }), 650);
        break;
      default:
        soundEngine.playStylusTap();
        break;
    }

    // Auto-select next unanswered dispatch on Kiln Desk
    let nextDispatchId = get().selectedDispatchId;
    if (next.phase === 'kiln_desk') {
      const unanswered = next.activeDispatches.find((d) => !d.answeredChoiceId);
      if (action.type === 'FIRE_KILN') {
        nextDispatchId = next.activeDispatches[0]?.id ?? null;
      } else if (action.type === 'ANSWER_DISPATCH' && unanswered) {
        nextDispatchId = unanswered.id;
      }
    }

    set({
      game: next,
      hasSavedGame: true,
      selectedDispatchId: nextDispatchId,
      dismantleModalPillar: null,
      liveAnnouncement: announcement || get().liveAnnouncement,
    });
  },

  setSelectedDispatch: (id) => {
    soundEngine.playStylusTap();
    set({ selectedDispatchId: id });
  },

  setSelectedRoute: (id) => {
    soundEngine.playBronzePing();
    set({ selectedRouteId: id });
  },

  setHighlights: (nodes, resources) => {
    set({ highlightedNodes: nodes, highlightedResources: resources });
  },

  openDismantleModal: (pillar) => {
    set({ dismantleModalPillar: pillar });
  },

  setArchiveDrawerOpen: (open) => {
    if (open) soundEngine.playStylusTap();
    set({ archiveDrawerOpen: open });
  },

  setSettingsMenuOpen: (open) => {
    if (open) soundEngine.playPapyrusRustle();
    set({ settingsMenuOpen: open });
  },

  setActiveMapToken: (token) => {
    if (token) soundEngine.playBronzePing();
    set({ activeMapToken: token });
  },

  setDraggingMapToken: (drag) => {
    set({ draggingMapToken: drag });
  },

  toggleArchivistClarity: () => {
    set((s) => ({
      archivistClarity: !s.archivistClarity,
      liveAnnouncement: !s.archivistClarity
        ? 'Archivist Clarity enabled: marginal figures visible.'
        : 'Archivist Clarity disabled: full diegetic literacy decay active.',
    }));
  },

  toggleLighting25D: () => {
    set((s) => ({
      lighting25D: !s.lighting25D,
      liveAnnouncement: !s.lighting25D
        ? '2.5D tabletop normal-mapped firelight enabled.'
        : '2.5D lighting paused; static tabletop backdrop active.',
    }));
  },

  toggleMute: () => {
    const nextMuted = !get().muted;
    soundEngine.setMuted(nextMuted);
    set({ muted: nextMuted });
  },

  toggleAmbience: () => {
    const { ambienceOn, game } = get();
    const next = !ambienceOn;
    soundEngine.setAmbience(next, game.globalCollapseIndex, game.pillars.literacy.tier);
    set({
      ambienceOn: next,
      liveAnnouncement: next
        ? 'Adaptive Hurrian lyre and kiln hearth ambience enabled.'
        : 'Ambient soundscape paused.',
    });
  },
}));
