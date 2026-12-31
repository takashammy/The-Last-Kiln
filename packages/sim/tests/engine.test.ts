import { describe, expect, it } from 'vitest';
import {
  applyAction,
  buildAlternateMythQuotes,
  computeTurnForecast,
  CONFLICTING_WITNESS_RUMORS,
  createInitialState,
  createPrng,
  CRISIS_VARIANTS,
  DISPATCH_TEMPLATES,
  DROP2_STORY_CHAINS,
  DROP3_KINGDOM_DISPATCHES,
  DROP4_COURT_CLASH_DISPATCHES,
  DROP5_REBIRTH_DISPATCHES,
  EPILOGUE_STRATUM_CATALOG,
  evaluateCounterOfferReception,
  evaluateUnlockedCuriosities,
  exportChronicleSnapshot,
  getCounterOfferCost,
  getSuggestedRouteOrders,
  KINGDOMS,
  MINISTER_REACTIVE_BARKS,
  MUSEUM_CURIOSITIES,
  NEIGHBOR_STATUS_CHRONICLES,
  PALACE_DECREES,
  SCENARIO_REGISTRY,
  SEAL_LEGACY_MOTIFS,
  SEASONAL_WEATHER_CHRONICLES,
  type GameAction,
  type GameState,
} from '../src/index.js';

function playAutoTurn(state: GameState, preferIron = true): GameState {
  let s = state;

  // Phase 1: Answer all mandatory dispatches
  if (s.phase === 'kiln_desk') {
    for (const d of s.activeDispatches) {
      if (!d.answeredChoiceId) {
        const choice = d.choices[0]!;
        s = applyAction(s, { type: 'ANSWER_DISPATCH', dispatchId: d.id, choiceId: choice.id });
      }
    }
    s = applyAction(s, { type: 'ADVANCE_TO_RELIEF_MAP' });
  }

  // Phase 2: Relief map triage
  if (s.phase === 'relief_map') {
    if (preferIron && s.ironPips < 12 && s.stockpile.timber >= 55 && s.stockpile.silver >= 45) {
      s = applyAction(s, { type: 'TOGGLE_IRON_BLOOMERY', enabled: true });
    }
    if (s.stockpile.copper >= 9 && s.stockpile.tin >= 1 && s.stockpile.timber >= 15) {
      s = applyAction(s, { type: 'SET_BRONZE_BATCHES', batches: 1 });
    }
    if (s.citadelIntegrity < 75 && s.stockpile.timber >= 30) {
      s = applyAction(s, { type: 'TOGGLE_WALL_REPAIR', enabled: true });
    }
    // Import copper or tin if low
    for (const route of Object.values(s.routes)) {
      const orders = getSuggestedRouteOrders(s, route);
      const importOrder = orders.find((o) => o.mode === 'import');
      if (importOrder && s.stockpile[importOrder.sendResource] >= importOrder.sendAmount + 30) {
        s = applyAction(s, { type: 'SET_ROUTE_ORDER', routeId: route.id, order: importOrder });
        break;
      }
    }
    s = applyAction(s, { type: 'ADVANCE_TO_DECREES' });
  }

  // Phase 3: Resolve any forced pillar collapses & advance
  if (s.phase === 'palace_decrees') {
    for (const pid of [...s.pendingPillarDowngrades]) {
      s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: pid, voluntary: false });
    }
    if (s.stockpile.grain < 80 && !s.signedDecreesThisTurn.includes('temple_grain_tithe')) {
      s = applyAction(s, { type: 'ENACT_DECREE', decreeId: 'temple_grain_tithe' });
    }
    for (const pid of [...s.pendingPillarDowngrades]) {
      s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: pid, voluntary: false });
    }
    s = applyAction(s, { type: 'ADVANCE_TO_RECKONING' });
  }

  // Phase 4: Resolve crisis stance & fire kiln
  if (s.phase === 'seasons_reckoning') {
    if (s.activeCrisis && !s.activeCrisis.resolvedStanceId) {
      const firstAvailable = s.activeCrisis.stances.find((st) => st.available)!;
      s = applyAction(s, { type: 'RESOLVE_CRISIS_STANCE', stanceId: firstAvailable.id });
    }
    s = applyAction(s, { type: 'FIRE_KILN' });
  }

  return s;
}

describe('@last-kiln/sim deterministic headless engine', () => {
  it('validates all 4 kingdoms, 12 decrees, and 45+ unique dispatches within crisp word budgets', () => {
    expect(Object.keys(KINGDOMS)).toEqual(['ugarit', 'hattusa', 'egypt', 'alashiya']);
    expect(DISPATCH_TEMPLATES.length).toBeGreaterThanOrEqual(45);
    const ids = new Set(DISPATCH_TEMPLATES.map((d) => d.id));
    expect(ids.size).toBe(DISPATCH_TEMPLATES.length);
    for (const d of DISPATCH_TEMPLATES) {
      const words = d.body.trim().split(/\s+/).length;
      expect(words).toBeGreaterThanOrEqual(35);
      expect(words).toBeLessThanOrEqual(95);
    }
  });

  it('records narrative flags on choices and attaches conflicting oral rumors at Literacy Tier 1', () => {
    let s = createInitialState({
      kingdomId: 'ugarit',
      mode: 'slice_6y',
      seed: 'KILN-1191-RM7',
      omens: ['scribe_plague'],
    });
    expect(s.pillars.literacy.tier).toBe(2);

    // Advance to decrees and dismantle Literacy 2 -> 1
    for (const d of s.activeDispatches) {
      s = applyAction(s, { type: 'ANSWER_DISPATCH', dispatchId: d.id, choiceId: d.choices[0]!.id });
    }
    expect(s.narrativeFlags.length).toBeGreaterThan(0);

    s = applyAction(s, { type: 'ADVANCE_TO_RELIEF_MAP' });
    s = applyAction(s, { type: 'ADVANCE_TO_DECREES' });
    s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: 'literacy', voluntary: true });
    expect(s.pillars.literacy.tier).toBe(1);

    s = applyAction(s, { type: 'ADVANCE_TO_RECKONING' });
    if (s.activeCrisis && !s.activeCrisis.resolvedStanceId) {
      s = applyAction(s, {
        type: 'RESOLVE_CRISIS_STANCE',
        stanceId: s.activeCrisis.stances.find((st) => st.available)!.id,
      });
    }
    s = applyAction(s, { type: 'FIRE_KILN' });

    expect(s.turn).toBe(2);
    expect(s.activeDispatches.length).toBeGreaterThan(0);
    // Every dispatch at Literacy Tier 1 carries a conflicting oral rumor warning
    for (const d of s.activeDispatches) {
      expect(Boolean(d.oralRumorNote)).toBe(true);
    }
  });

  it('produces 100% identical state on deterministic seed + replay log', () => {
    const seed = 'KILN-1186-XY9';
    let a = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed });
    let b = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed });

    const actions: GameAction[] = [
      {
        type: 'ANSWER_DISPATCH',
        dispatchId: a.activeDispatches[0]!.id,
        choiceId: a.activeDispatches[0]!.choices[0]!.id,
      },
      {
        type: 'ANSWER_DISPATCH',
        dispatchId: a.activeDispatches[1]!.id,
        choiceId: a.activeDispatches[1]!.choices[0]!.id,
      },
      { type: 'ADVANCE_TO_RELIEF_MAP' },
      { type: 'SET_BRONZE_BATCHES', batches: 2 },
      { type: 'TOGGLE_IRON_BLOOMERY', enabled: true },
      { type: 'ADVANCE_TO_DECREES' },
      { type: 'ADVANCE_TO_RECKONING' },
    ];

    for (const act of actions) {
      a = applyAction(a, act);
      b = applyAction(b, act);
    }

    expect(a).toEqual(b);
    expect(a.phase).toBe('seasons_reckoning');
  });

  it('computes 9:1 Copper-Tin alloy smelting and Bloomery Iron progress accurately', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-1192-AB1' });
    for (const d of s.activeDispatches) {
      s = applyAction(s, { type: 'ANSWER_DISPATCH', dispatchId: d.id, choiceId: d.choices[0]!.id });
    }
    s = applyAction(s, { type: 'ADVANCE_TO_RELIEF_MAP' });
    s = applyAction(s, { type: 'SET_BRONZE_BATCHES', batches: 2 });
    s = applyAction(s, { type: 'TOGGLE_IRON_BLOOMERY', enabled: true });

    const forecast = computeTurnForecast(s);
    expect(forecast.resourceDelta.copper).toBe(-18);
    expect(forecast.resourceDelta.tin).toBe(-2);
    expect(forecast.ironPipsNext).toBe(s.ironPips + 2);
  });

  it('handles voluntary Pillar dismantling, UI literacy decay damage flag, and Maritime T1 route snap', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-1190-CD2' });
    for (const d of s.activeDispatches) {
      s = applyAction(s, { type: 'ANSWER_DISPATCH', dispatchId: d.id, choiceId: d.choices[0]!.id });
    }
    s = applyAction(s, { type: 'ADVANCE_TO_RELIEF_MAP' });
    s = applyAction(s, { type: 'ADVANCE_TO_DECREES' });

    // Dismantle Literacy 4 -> 3 -> 2
    s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: 'literacy', voluntary: true });
    expect(s.pillars.literacy.tier).toBe(3);
    s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: 'literacy', voluntary: true });
    expect(s.pillars.literacy.tier).toBe(2);

    // Firing tablet at Tier 2 marks archaeological damage
    s = applyAction(s, { type: 'ENACT_DECREE', decreeId: 'melt_temple_bronze' });
    const lastTablet = s.firedTablets[s.firedTablets.length - 1]!;
    expect(lastTablet.damaged).toBe(true);
    expect(lastTablet.literacyTierAtFiring).toBe(2);

    // Dismantle Maritime 4 -> 3 -> 2 -> 1 snaps Ugarit sea routes
    s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: 'maritime', voluntary: true });
    s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: 'maritime', voluntary: true });
    s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: 'maritime', voluntary: true });
    expect(s.pillars.maritime.tier).toBe(1);
    expect(s.routes.ugarit_alashiya.status).toBe('snapped');
    expect(s.routes.ugarit_egypt.status).toBe('snapped');
  });

  it('supports completing the Exodus Fleet strategic evacuation ending', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-1188-EF3' });
    s.exodusArks = 4;
    s = applyAction(s, { type: 'LAUNCH_EXODUS_EVACUATION' });
    expect(s.phase).toBe('epilogue');
    expect(s.epilogue?.endingId).toBe('exodus_fleet');
    expect(s.epilogue?.scores.refugeesSaved).toBeGreaterThan(600);
  });

  it('completes a full 24-turn Ugarit campaign without soft-locks and generates an Epilogue', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-1185-GH4' });
    let guard = 0;
    while (s.phase !== 'epilogue' && guard < 40) {
      s = playAutoTurn(s, true);
      guard += 1;
    }
    expect(s.phase).toBe('epilogue');
    expect(s.epilogue).not.toBeNull();
    expect(s.firedTablets.length).toBeGreaterThan(5);
    expect(s.epilogue!.tablets.length).toBeGreaterThan(0);
  });

  it('exposes DLC-ready SCENARIO_REGISTRY and exports a valid ChronicleSnapshot JSON', () => {
    expect(SCENARIO_REGISTRY.length).toBe(5);
    expect(SCENARIO_REGISTRY.filter((p) => p.available).map((p) => p.id)).toEqual([
      'bronze_collapse_base',
    ]);
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-1184-SN1' });
    s.exodusArks = 4;
    s = applyAction(s, { type: 'LAUNCH_EXODUS_EVACUATION' });
    const snap = exportChronicleSnapshot(s);
    expect(snap.version).toBe(1);
    expect(snap.sourceScenario).toBe('bronze_collapse_base');
    expect(snap.endingId).toBe('exodus_fleet');
    expect(snap.survivingRoutes.length).toBeGreaterThan(0);
  });

  it('fortifies and cannibalizes Citadel Districts and shifts Minister loyalty to plotting', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'full_12y', seed: 'KILN-1187-CT2' });
    for (const d of s.activeDispatches) {
      s = applyAction(s, { type: 'ANSWER_DISPATCH', dispatchId: d.id, choiceId: d.choices[0]!.id });
    }
    s = applyAction(s, { type: 'ADVANCE_TO_RELIEF_MAP' });
    const silverBefore = s.stockpile.silver;
    s = applyAction(s, { type: 'FORTIFY_DISTRICT', districtId: 'foundry_quarter' });
    expect(s.districts.foundry_quarter.status).toBe('fortified');
    expect(s.stockpile.silver).toBe(silverBefore - 40);

    s = applyAction(s, { type: 'ADVANCE_TO_DECREES' });
    // Dismantle Metallurgy pillar (-24 loyalty) AND cannibalize Foundry Quarter (-28 loyalty) -> plotting!
    s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: 'metallurgy', voluntary: true });
    s = applyAction(s, { type: 'CANNIBALIZE_DISTRICT', districtId: 'foundry_quarter' });
    expect(s.districts.foundry_quarter.status).toBe('cannibalized');
    expect(s.ministers.foundryman.status).toBe('plotting');

    // Grant favor lifts loyalty back up
    s.stockpile.silver = 200;
    s = applyAction(s, { type: 'GRANT_MINISTER_FAVOR', ministerId: 'foundryman' });
    expect(s.ministers.foundryman.status).toBe('disgruntled');

    // Exiling a minister removes them cleanly
    s = applyAction(s, { type: 'EXILE_MINISTER', ministerId: 'foundryman' });
    expect(s.ministers.foundryman.status).toBe('exiled');
  });

  it('supports grand_24y Act IV Iron Rebirth transition and upward Alphabet Revival', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'grand_24y', seed: 'KILN-1183-GR3' });
    expect(s.maxTurns).toBe(96);
    expect(s.era).toBe('bronze_collapse');

    // Fast-forward to Turn 48 Reckoning and fire kiln into Turn 49 (Act IV)
    s.turn = 48;
    s.phase = 'seasons_reckoning';
    s.activeCrisis = null;
    s.stockpile.grain = 500;
    s.stockpile.silver = 400;
    s.stockpile.timber = 200;
    s.pillars.literacy.tier = 2;
    s = applyAction(s, { type: 'FIRE_KILN' });

    expect(s.turn).toBe(49);
    expect(s.era).toBe('iron_rebirth');

    for (const d of s.activeDispatches) {
      s = applyAction(s, { type: 'ANSWER_DISPATCH', dispatchId: d.id, choiceId: d.choices[0]!.id });
    }
    s = applyAction(s, { type: 'ADVANCE_TO_RELIEF_MAP' });
    s = applyAction(s, { type: 'ADVANCE_TO_DECREES' });
    s = applyAction(s, { type: 'ENACT_REBIRTH_PROJECT', projectId: 'alphabet_revival' });
    expect(s.pillars.literacy.tier).toBe(3);
    expect(s.writingScript).toBe('phoenician');
    expect(s.rebirthProjectsCompleted).toContain('alphabet_revival');
  });

  it('pins deterministic catastrophe schedule with the historical_ugarit Ironman Omen', () => {
    const a = createInitialState({
      kingdomId: 'ugarit',
      mode: 'full_12y',
      seed: 'SEED-ALPHA',
      omens: ['historical_ugarit'],
    });
    const b = createInitialState({
      kingdomId: 'ugarit',
      mode: 'full_12y',
      seed: 'SEED-OMEGA',
      omens: ['historical_ugarit'],
    });
    expect(a.seedProfile.droughtPeakTurn).toBe(b.seedProfile.droughtPeakTurn);
    expect(a.seedProfile.quakeStormTurn).toBe(b.seedProfile.quakeStormTurn);
    expect(a.seedProfile.tinCollapseTurn).toBe(b.seedProfile.tinCollapseTurn);
    expect(a.seedProfile.droughtEpicenter).toBe('levant');
  });

  it('enforces kingdom-exclusive signature decrees and Egypt Nile Mouth Ambush defense/consumption', () => {
    // Reject foreign exclusive decrees
    let ugarit = createInitialState({ kingdomId: 'ugarit', mode: 'full_12y', seed: 'KILN-SIG-1' });
    ugarit.phase = 'palace_decrees';
    const beforeReject = ugarit.stockpile.grain;
    ugarit = applyAction(ugarit, { type: 'ENACT_DECREE', decreeId: 'alashiya_copper_embargo' });
    expect(ugarit.stockpile.grain).toBe(beforeReject);
    expect(ugarit.enactedDecreeIds).not.toContain('alashiya_copper_embargo');

    // Accept Ugarit's own brokerage decree
    ugarit.stockpile.copper = 40;
    ugarit = applyAction(ugarit, { type: 'ENACT_DECREE', decreeId: 'ugarit_crossroads_brokerage' });
    expect(ugarit.kingdomState.brokerageCount).toBe(1);

    // Accept Hattusa's own vassal pruning decree
    let hattusa = createInitialState({ kingdomId: 'hattusa', mode: 'full_12y', seed: 'KILN-SIG-2' });
    hattusa.phase = 'palace_decrees';
    hattusa = applyAction(hattusa, { type: 'ENACT_DECREE', decreeId: 'hattusa_prune_vassals' });
    expect(hattusa.kingdomState.vassalsPruned).toBe(true);

    // Accept Alashiya's own copper embargo decree
    let alashiya = createInitialState({ kingdomId: 'alashiya', mode: 'full_12y', seed: 'KILN-SIG-3' });
    alashiya.phase = 'palace_decrees';
    const alaGrain = alashiya.stockpile.grain;
    alashiya = applyAction(alashiya, { type: 'ENACT_DECREE', decreeId: 'alashiya_copper_embargo' });
    expect(alashiya.stockpile.grain).toBe(alaGrain + 155);
    expect(alashiya.kingdomState.copperEmbargoesUsed).toBe(1);

    // Egypt starts with 1 Nile Ambush charge; boosts defense and decrements on raid
    let egypt = createInitialState({ kingdomId: 'egypt', mode: 'full_12y', seed: 'KILN-SIG-4' });
    expect(egypt.kingdomState.nileAmbushCharges).toBe(1);
    const armedDef = computeTurnForecast(egypt).homeDefensePower;
    egypt.kingdomState.nileAmbushCharges = 0;
    const unarmedDef = computeTurnForecast(egypt).homeDefensePower;
    expect(armedDef).toBeGreaterThan(unarmedDef);

    // Arm via decree and trigger raid consumption
    egypt.phase = 'palace_decrees';
    egypt.stockpile.timber = 100;
    egypt.stockpile.silver = 100;
    egypt = applyAction(egypt, { type: 'ENACT_DECREE', decreeId: 'egypt_nile_delta_ambush' });
    expect(egypt.kingdomState.nileAmbushCharges).toBe(1);

    egypt.seaPeoplesWaves = [
      {
        id: 'wave-test-egypt',
        group: 'sherden',
        strength: 30,
        targetNode: 'pi_ramesses',
        arrivesOnTurn: 1,
        origin: 'Test Sea',
        kind: 'fleet',
      },
    ];
    egypt = applyAction(egypt, { type: 'ADVANCE_TO_RECKONING' });
    expect(egypt.activeCrisis?.kind).toBe('sea_peoples_raid');
    egypt = applyAction(egypt, { type: 'RESOLVE_CRISIS_STANCE', stanceId: 'sally_force' });
    expect(egypt.kingdomState.nileAmbushCharges).toBe(0);
    expect(egypt.activeCrisis?.outcomeText).toContain('Nile Mouth Ambush sprung!');
  });

  it('keeps Act IV eraOnly iron_rebirth dispatches gated to iron_rebirth era', () => {
    const rebirthIds = new Set(
      DISPATCH_TEMPLATES.filter((d) => d.eraOnly === 'iron_rebirth').map((d) => d.id),
    );
    expect(rebirthIds.size).toBeGreaterThanOrEqual(20);

    // Act I-III must never draw eraOnly: iron_rebirth dispatches
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'grand_24y', seed: 'KILN-ERA-1' });
    for (const d of s.activeDispatches) {
      expect(rebirthIds.has(d.templateId)).toBe(false);
    }

    // Transition to Act IV (Turn 49) and verify at least one Act IV dispatch appears across samples
    let sawRebirth = false;
    for (let seedIdx = 0; seedIdx < 6 && !sawRebirth; seedIdx++) {
      let t = createInitialState({
        kingdomId: 'ugarit',
        mode: 'grand_24y',
        seed: `KILN-ERA-ACT4-${seedIdx}`,
      });
      t.turn = 48;
      t.phase = 'seasons_reckoning';
      t.activeCrisis = null;
      t.stockpile.grain = 600;
      t.stockpile.silver = 500;
      t.stockpile.timber = 300;
      t = applyAction(t, { type: 'FIRE_KILN' });
      expect(t.era).toBe('iron_rebirth');
      if (t.activeDispatches.some((d) => rebirthIds.has(d.templateId))) {
        sawRebirth = true;
      }
    }
    expect(sawRebirth).toBe(true);
  });

  it('matches forecast and resolution for district/minister bonuses and locks Phase 2 return after sealing a decree', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'full_12y', seed: 'KILN-PARITY-1' });
    for (const d of s.activeDispatches) {
      s = applyAction(s, { type: 'ANSWER_DISPATCH', dispatchId: d.id, choiceId: d.choices[0]!.id });
    }
    s = applyAction(s, { type: 'ADVANCE_TO_RELIEF_MAP' });
    s.stockpile.timber = 400;
    s.stockpile.silver = 400;
    s.stockpile.copper = 100;
    s.stockpile.tin = 10;

    // Fortify Foundry Quarter & Hall of Great Kings, smelt 2 batches (triggers loyal Foundryman +1 Bronze)
    s = applyAction(s, { type: 'FORTIFY_DISTRICT', districtId: 'foundry_quarter' });
    s = applyAction(s, { type: 'FORTIFY_DISTRICT', districtId: 'envoy_hall' });
    s = applyAction(s, { type: 'SET_BRONZE_BATCHES', batches: 2 });

    const forecast = computeTurnForecast(s);
    // Advance to decrees: before sealing, can return to map; after sealing, locked!
    s = applyAction(s, { type: 'ADVANCE_TO_DECREES' });
    const returned = applyAction(s, { type: 'RETURN_TO_RELIEF_MAP' });
    expect(returned.phase).toBe('relief_map');

    s = applyAction(returned, { type: 'ADVANCE_TO_DECREES' });
    const preFireGrain = s.stockpile.grain;
    const preFireSilver = s.stockpile.silver;
    const preFireTimber = s.stockpile.timber;
    const preFireBronze = s.stockpile.bronze;

    // Test lock-in on a branched state
    const sealed = applyAction(s, { type: 'ENACT_DECREE', decreeId: 'melt_temple_bronze' });
    const blockedReturn = applyAction(sealed, { type: 'RETURN_TO_RELIEF_MAP' });
    expect(blockedReturn.phase).toBe('palace_decrees');

    // Now fire kiln on unsealed state and verify exact forecast-to-resolution parity!
    s = applyAction(s, { type: 'ADVANCE_TO_RECKONING' });
    s.activeCrisis = null;
    const after = applyAction(s, { type: 'FIRE_KILN' });

    expect(after.stockpile.grain).toBe(preFireGrain + forecast.resourceDelta.grain);
    expect(after.stockpile.silver).toBe(preFireSilver + forecast.resourceDelta.silver);
    expect(after.stockpile.timber).toBe(preFireTimber + forecast.resourceDelta.timber);
    expect(after.stockpile.bronze).toBe(preFireBronze + forecast.resourceDelta.bronze);
  });

  it('generates dynamic 3,000-year archaeologistNotes reacting to decrees, dismantled pillars, and fallen neighbors', () => {
    const s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-EPILOGUE-1' });
    s.enactedDecreeIds.push('melt_temple_votives', 'seize_priestly_granaries');
    s.pillars.maritime.tier = 1;
    s.nodes.hattusa.status = 'fallen';
    s.refugeesSaved = 140;
    s.citadelIntegrity = 0;
    s.phase = 'seasons_reckoning';
    s.activeCrisis = null;

    const ended = applyAction(s, { type: 'FIRE_KILN' });
    expect(ended.phase).toBe('epilogue');
    expect(ended.epilogue).not.toBeNull();
    const notes = ended.epilogue?.archaeologistNotes ?? [];
    expect(notes.length).toBeGreaterThanOrEqual(4);
    expect(notes.some((n) => n.includes('Maritime'))).toBe(true);
    expect(notes.some((n) => n.includes('Sanctuary Crucible'))).toBe(true);
    expect(notes.some((n) => n.includes('Hattusa'))).toBe(true);
  });

  it('includes all 8 Stage 3 kingdom-signature dispatches properly gated per kingdom', () => {
    const stage3Ids: Record<string, string[]> = {
      ugarit: ['ugarit_rashap_abu_silver_vault', 'ugarit_amurru_border_defectors'],
      hattusa: ['hattusa_kaska_pass_ambush', 'hattusa_iron_monopoly_hearth'],
      egypt: ['egypt_deir_el_medina_walkout', 'egypt_delta_mouth_chain'],
      alashiya: ['alashiya_lukka_ransom_galley', 'alashiya_enkomi_refugee_smiths'],
    };

    for (const [kingdom, ids] of Object.entries(stage3Ids)) {
      for (const id of ids) {
        const tpl = DISPATCH_TEMPLATES.find((d) => d.id === id);
        expect(tpl, `Missing dispatch ${id}`).toBeDefined();
        expect(tpl?.kingdomOnly).toContain(kingdom);
        expect(tpl?.choices.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('provides 25 distinct crisis variants, 32 weather chronicles, and 7 neighbor transition chronicles', () => {
    const kinds = ['sea_peoples_raid', 'earthquake', 'drought_spike', 'labor_strike', 'palace_conspiracy'] as const;
    let totalVariants = 0;
    for (const k of kinds) {
      const pool = CRISIS_VARIANTS[k];
      expect(pool.length).toBeGreaterThanOrEqual(5);
      const ids = new Set(pool.map((v) => v.id));
      expect(ids.size).toBe(pool.length);
      totalVariants += pool.length;
    }
    expect(totalVariants).toBeGreaterThanOrEqual(25);

    const seasons = ['spring', 'summer', 'harvest', 'winter'] as const;
    const allLines = new Set<string>();
    for (const sea of seasons) {
      expect(SEASONAL_WEATHER_CHRONICLES[sea].early.length).toBe(4);
      expect(SEASONAL_WEATHER_CHRONICLES[sea].deep.length).toBe(4);
      for (const line of [...SEASONAL_WEATHER_CHRONICLES[sea].early, ...SEASONAL_WEATHER_CHRONICLES[sea].deep]) {
        allLines.add(line);
      }
    }
    expect(allLines.size).toBe(32);

    const nodes = ['ugarit', 'hattusa', 'carchemish', 'alashiya', 'pi_ramesses', 'mycenae', 'assyria'] as const;
    for (const nid of nodes) {
      const c = NEIGHBOR_STATUS_CHRONICLES[nid];
      expect(c.strained.length).toBeGreaterThan(10);
      expect(c.besieged.length).toBeGreaterThan(10);
      expect(c.fallen.length).toBeGreaterThan(10);
      expect(c.fallenTabletQuote.length).toBeGreaterThan(10);
    }
  });

  it('resolves drought_spike stances cleanly and records a fired crisis tablet', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-DROUGHT-1' });
    s.phase = 'seasons_reckoning';
    s.stockpile.silver = 100;
    s.stockpile.grain = 120;
    s.legitimacy = 55;
    s.activeCrisis = {
      id: 'crisis-drought-test',
      kind: 'drought_spike',
      title: 'Locust Cloud From the Steppe',
      description: 'Test locust swarm.',
      targetNode: 'ugarit',
      severity: 44,
      stances: [
        {
          id: 'open_royal_cisterns',
          label: 'Buy Water Carts & Emergency Barley',
          available: true,
          riskLabel: 'Low Risk',
          summary: 'Spend 45 Silver for +35 Grain.',
        },
        {
          id: 'ration_the_granaries',
          label: 'Ration the Royal Granaries',
          available: true,
          riskLabel: 'Moderate Risk',
          summary: '-30 Grain, -8 Legitimacy.',
        },
        {
          id: 'abandon_dry_fields',
          label: 'Hold Inner Vaults & Abandon Dry Fields',
          available: true,
          riskLabel: 'High Risk',
          summary: '+20 Silver, -14 Agriculture.',
        },
      ],
    };

    const resolvedCisterns = applyAction(s, {
      type: 'RESOLVE_CRISIS_STANCE',
      stanceId: 'open_royal_cisterns',
    });
    expect(resolvedCisterns.stockpile.silver).toBe(55);
    expect(resolvedCisterns.stockpile.grain).toBe(155);
    expect(resolvedCisterns.legitimacy).toBe(61);
    expect(resolvedCisterns.firedTablets.some((t) => t.headline === 'Locust Cloud From the Steppe')).toBe(true);

    const resolvedRation = applyAction(s, {
      type: 'RESOLVE_CRISIS_STANCE',
      stanceId: 'ration_the_granaries',
    });
    expect(resolvedRation.stockpile.grain).toBe(90);
    expect(resolvedRation.legitimacy).toBe(47);

    const resolvedAbandon = applyAction(s, {
      type: 'RESOLVE_CRISIS_STANCE',
      stanceId: 'abandon_dry_fields',
    });
    expect(resolvedAbandon.stockpile.silver).toBe(120);
    expect(resolvedAbandon.legitimacy).toBe(45);
  });

  it('includes 40 linked Drop 2 story chain dispatches with valid flag producers', () => {
    expect(DROP2_STORY_CHAINS.length).toBe(40);
    const producedFlags = new Set<string>();
    for (const d of DISPATCH_TEMPLATES) {
      for (const c of d.choices) {
        if (c.effect.setFlag) producedFlags.add(c.effect.setFlag);
      }
    }
    for (const d of DROP2_STORY_CHAINS) {
      for (const req of d.requiresFlags ?? []) {
        expect(producedFlags.has(req), `Flag "${req}" required by ${d.id} has no producer`).toBe(true);
      }
    }
  });

  it('includes 40 Drop 3 kingdom-exclusive dispatches and 28 palace decrees with 3+ signatures per kingdom', () => {
    expect(DROP3_KINGDOM_DISPATCHES.length).toBe(40);
    expect(PALACE_DECREES.length).toBeGreaterThanOrEqual(28);
    const kingdoms = ['ugarit', 'hattusa', 'egypt', 'alashiya'] as const;
    for (const k of kingdoms) {
      const exclusiveDecrees = PALACE_DECREES.filter(
        (dec) => dec.kingdomOnly?.length === 1 && dec.kingdomOnly[0] === k,
      );
      expect(exclusiveDecrees.length, `${k} exclusive decrees`).toBeGreaterThanOrEqual(3);
      const exclusiveDispatches = DISPATCH_TEMPLATES.filter(
        (tpl) => tpl.kingdomOnly?.includes(k),
      );
      expect(exclusiveDispatches.length, `${k} exclusive dispatches`).toBeGreaterThanOrEqual(20);
      const drop3PerKingdom = DROP3_KINGDOM_DISPATCHES.filter(
        (tpl) => tpl.kingdomOnly?.length === 1 && tpl.kingdomOnly[0] === k,
      );
      expect(drop3PerKingdom.length, `${k} Drop 3 dispatches`).toBe(10);
    }
  });

  it('provides 60 reactive minister barks, 40+ conflicting witness rumors, and 20 throne-room clashes', () => {
    expect(DROP4_COURT_CLASH_DISPATCHES.length).toBe(20);
    expect(CONFLICTING_WITNESS_RUMORS.length).toBeGreaterThanOrEqual(40);
    const uniqueRumors = new Set(CONFLICTING_WITNESS_RUMORS);
    expect(uniqueRumors.size).toBe(CONFLICTING_WITNESS_RUMORS.length);

    const ministers = ['archivist', 'admiral', 'foundryman', 'steward', 'marshal'] as const;
    for (const m of ministers) {
      const bank = MINISTER_REACTIVE_BARKS[m];
      const total =
        bank.loyal.length +
        bank.disgruntled.length +
        bank.plotting.length +
        bank.lowResource.length;
      expect(total, `${m} reactive barks`).toBeGreaterThanOrEqual(10);
    }
  });

  it('includes 20 Drop 5 Iron Rebirth dispatches, 45+ epilogue stratum notes, and alternate myth quotes', () => {
    expect(DROP5_REBIRTH_DISPATCHES.length).toBe(20);
    expect(DISPATCH_TEMPLATES.length).toBeGreaterThanOrEqual(240);
    const rebirthCount = DISPATCH_TEMPLATES.filter((d) => d.eraOnly === 'iron_rebirth').length;
    expect(rebirthCount).toBeGreaterThanOrEqual(44);

    expect(EPILOGUE_STRATUM_CATALOG.length).toBeGreaterThanOrEqual(45);
    const stratumIds = new Set(EPILOGUE_STRATUM_CATALOG.map((e) => e.id));
    expect(stratumIds.size).toBe(EPILOGUE_STRATUM_CATALOG.length);

    // Epilogue reacts to Drop 2 narrative flag and Drop 3 signature decree
    const s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-DROP5-EPI' });
    s.narrativeFlags.push('seed_vault_preserved');
    s.enactedDecreeIds.push('ugarit_baal_storm_vow');
    s.citadelIntegrity = 0;
    s.phase = 'seasons_reckoning';
    s.activeCrisis = null;

    const ended = applyAction(s, { type: 'FIRE_KILN' });
    const notes = ended.epilogue?.archaeologistNotes ?? [];
    expect(notes.some((n) => n.includes('Seed-Vault'))).toBe(true);
    expect(notes.some((n) => n.includes('Baal'))).toBe(true);

    const quotes = buildAlternateMythQuotes({
      turn: 12,
      yearBce: 1189,
      season: 'winter',
      headline: 'Storm at the Outer Quay',
      quote: 'We bolted the cedar gate and prayed the raiders turned north.',
      literacyTierAtFiring: 3,
      damaged: false,
      category: 'dispatch',
    });
    expect(quotes.honest.length).toBeGreaterThan(10);
    expect(quotes.censored.length).toBeGreaterThan(10);
    expect(quotes.mythic.length).toBeGreaterThan(10);
    expect(quotes.honest).not.toBe(quotes.censored);
    expect(quotes.honest).not.toBe(quotes.mythic);
    expect(quotes.censored).not.toBe(quotes.mythic);
  });

  it('supports Wave A war-table actions: scout shadowing, convoy rerouting, harbor chain trap parity & spring, and refugee camps', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-WAVEA-1' });
    s.phase = 'relief_map';
    s.stockpile.bronze = 40;
    s.stockpile.timber = 80;
    s.stockpile.grain = 200;
    s.stockpile.silver = 150;

    // 1. Scout skiff shadows incoming wave (+8 defense factor)
    const defBeforeScout = computeTurnForecast(s).homeDefensePower;
    const waveId = s.seaPeoplesWaves[0]!.id;
    s.seaPeoplesWaves[0]!.arrivesOnTurn = 2; // within turn+1 window
    s = applyAction(s, { type: 'SHADOW_RAIDER_WAVE', waveId });
    expect(s.seaPeoplesWaves[0]!.scouted).toBe(true);
    expect(s.warTable.scoutSkiffsUsedThisTurn).toBe(1);
    expect(computeTurnForecast(s).homeDefensePower).toBeGreaterThan(defBeforeScout);

    // 2. Convoy reroute cuts sea piracy & adds +1 transit turn
    s = applyAction(s, { type: 'TOGGLE_CONVOYS_REROUTE', enabled: true });
    expect(s.warTable.reroutedConvoysThisTurn).toBe(true);
    const seaRoute = s.routes.ugarit_alashiya;
    const normalOrders = getSuggestedRouteOrders(s, seaRoute);
    const ord = normalOrders.find((o) => o.mode === 'import')!;
    s = applyAction(s, { type: 'SET_ROUTE_ORDER', routeId: seaRoute.id, order: ord });

    // 3. Arm Harbor Chain Trap (deducts 6 Brz / 15 Timb, pauses tariffs, matches forecast exactly)
    const silverBeforeTrap = s.stockpile.silver;
    const forecastBeforeTrap = computeTurnForecast(s);
    s = applyAction(s, { type: 'ARM_HARBOR_CHAIN_TRAP' });
    expect(s.warTable.harborChainTrapArmed).toBe(true);
    expect(s.stockpile.bronze).toBe(34);
    expect(s.stockpile.timber).toBe(65);
    const forecastWithTrap = computeTurnForecast(s);
    expect(forecastWithTrap.resourceDelta.silver).toBeLessThan(forecastBeforeTrap.resourceDelta.silver);
    expect(forecastWithTrap.homeDefensePower).toBeGreaterThan(defBeforeScout);

    // Fire turn and confirm forecast silver parity + reroute transit delay + trap stays armed until raid
    const preFireSilver = s.stockpile.silver;
    const preFireForecast = computeTurnForecast(s);
    s = applyAction(s, { type: 'ADVANCE_TO_DECREES' });
    s = applyAction(s, { type: 'ADVANCE_TO_RECKONING' });
    s.activeCrisis = null;
    s = applyAction(s, { type: 'FIRE_KILN' });
    expect(s.stockpile.silver).toBe(preFireSilver + preFireForecast.resourceDelta.silver);
    expect(silverBeforeTrap).toBeGreaterThanOrEqual(0);
    // Rerouted sea shipment gets +1 turn delay
    const shipped = s.inTransit.find((t) => t.routeId === seaRoute.id);
    if (shipped) {
      expect(shipped.arrivesOnTurn).toBe(1 + seaRoute.transitTurns + 1);
    }

    // 4. Trap springs on Sea Peoples raid
    s.seaPeoplesWaves = [
      {
        id: 'wave-trap-test',
        group: 'sherden',
        strength: 30,
        targetNode: 'ugarit',
        arrivesOnTurn: s.turn,
        origin: 'Test Sea',
        kind: 'fleet',
      },
    ];
    s.phase = 'palace_decrees';
    s = applyAction(s, { type: 'ADVANCE_TO_RECKONING' });
    expect(s.activeCrisis?.kind).toBe('sea_peoples_raid');
    s = applyAction(s, { type: 'RESOLVE_CRISIS_STANCE', stanceId: 'endure_assault' });
    expect(s.warTable.harborChainTrapArmed).toBe(false);
    expect(s.narrativeFlags).toContain('harbor_chain_trap_sprung');
    expect(s.activeCrisis?.outcomeText).toContain('Harbor Chain Trap sprung');

    // 5. Refugee camp resolves all 3 branches cleanly
    const makeCampState = () => {
      const st = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-CAMP-1' });
      st.phase = 'relief_map';
      st.citadelIntegrity = 60;
      st.legitimacy = 50;
      st.stockpile.grain = 120;
      st.stockpile.silver = 50;
      st.stockpile.bronze = 20;
      st.ironPips = 2;
      st.warTable.refugeeCamp = {
        id: 'camp-test',
        originNode: 'mycenae',
        originName: 'Mycenae',
        families: 80,
        arrivedTurn: 2,
      };
      return st;
    };

    const opened = applyAction(makeCampState(), { type: 'RESOLVE_REFUGEE_CAMP', choice: 'open_gate' });
    expect(opened.warTable.refugeeCamp).toBeNull();
    expect(opened.stockpile.grain).toBe(90);
    expect(opened.ironPips).toBe(3);
    expect(opened.refugeesSaved).toBe(80);
    expect(opened.narrativeFlags).toContain('refugee_camp_welcomed');

    const levied = applyAction(makeCampState(), { type: 'RESOLVE_REFUGEE_CAMP', choice: 'levy_militia' });
    expect(levied.citadelIntegrity).toBe(72);
    expect(levied.stockpile.bronze).toBe(28);
    expect(levied.legitimacy).toBe(42);
    expect(levied.narrativeFlags).toContain('refugee_camp_levied');

    const bartered = applyAction(makeCampState(), { type: 'RESOLVE_REFUGEE_CAMP', choice: 'barter_away' });
    expect(bartered.stockpile.silver).toBe(95);
    expect(bartered.stockpile.bronze).toBe(30);
    expect(bartered.legitimacy).toBe(40);
    expect(bartered.narrativeFlags).toContain('refugee_camp_turned_away');
  });

  it('supports Wave B: wet-clay revision, no double edit, cedar stoking, brittle bronze, propaganda backfire, and all 3 museum verdicts', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-WAVEB-1' });
    s.phase = 'relief_map';
    s.stockpile.tin = 0; // allows desperate scrap smelting even above T2
    s.stockpile.copper = 30;
    s.stockpile.timber = 40;
    s.stockpile.silver = 100;
    s.legitimacy = 50;
    s.citadelIntegrity = 70;
    s.ironPips = 2;

    // 1. Desperate scrap smelting enabled when tin is depleted
    s = applyAction(s, { type: 'SET_BRONZE_BATCHES', batches: 1, useScrap: true });
    expect(s.allocations.useScrapSmelting).toBe(true);
    expect(s.allocations.bronzeBatches).toBe(1);

    // 2. Stoke Palace Cedar sacrifices walls & mandate for +1 instant iron pip (once per turn)
    s = applyAction(s, { type: 'STOKE_BLOOMERY_CEDAR' });
    expect(s.ironPips).toBe(3);
    expect(s.legitimacy).toBe(42);
    expect(s.citadelIntegrity).toBe(64);
    expect(s.kilnState.cedarStokedThisTurn).toBe(true);
    const repeatCedar = applyAction(s, { type: 'STOKE_BLOOMERY_CEDAR' });
    expect(repeatCedar.ironPips).toBe(3);

    // Confirm brittleBronzeStock increments when kiln fires
    s = applyAction(s, { type: 'ADVANCE_TO_DECREES' });
    s = applyAction(s, { type: 'ADVANCE_TO_RECKONING' });
    s.activeCrisis = null;

    // 3. Revise wet clay: scrape and propaganda, prevent double revision
    const scrapeIdx = s.firedTablets.findIndex((t) => t.turn === s.turn);
    expect(scrapeIdx).toBeGreaterThanOrEqual(0);
    const beforeQuote = s.firedTablets[scrapeIdx]!.quote;
    const mandBefore = s.legitimacy;
    s = applyAction(s, { type: 'REVISE_WET_TABLET', tabletIndex: scrapeIdx, mode: 'scraped' });
    expect(s.firedTablets[scrapeIdx]!.revisionMode).toBe('scraped');
    expect(s.firedTablets[scrapeIdx]!.originalQuote).toBe(beforeQuote);
    expect(s.legitimacy).toBe(mandBefore + 6);
    expect(s.narrativeFlags).toContain('archive_tablet_scraped');
    // Cannot revise twice
    const doubleEdit = applyAction(s, {
      type: 'REVISE_WET_TABLET',
      tabletIndex: scrapeIdx,
      mode: 'propaganda',
    });
    expect(doubleEdit.firedTablets[scrapeIdx]!.revisionMode).toBe('scraped');

    // Add a second current-turn tablet and gild it into propaganda
    s.firedTablets.push({
      turn: s.turn,
      yearBce: s.yearBce,
      season: s.season,
      headline: 'Grain Barge Delayed',
      quote: 'Rough gales kept the barley hulls pinned behind Cyprus.',
      literacyTierAtFiring: 4,
      damaged: false,
      category: 'dispatch',
    });
    const propIdx = s.firedTablets.length - 1;
    const silverBefore = s.stockpile.silver;
    const mandBeforeProp = s.legitimacy;
    s = applyAction(s, { type: 'REVISE_WET_TABLET', tabletIndex: propIdx, mode: 'propaganda' });
    expect(s.firedTablets[propIdx]!.revisionMode).toBe('propaganda');
    expect(s.stockpile.silver).toBe(silverBefore - 15);
    expect(s.legitimacy).toBe(mandBeforeProp + 10);
    expect(s.kilnState.propagandaBackfireUntilTurn).toBeGreaterThanOrEqual(s.turn + 2);
    expect(s.narrativeFlags).toContain('archive_tablet_propaganda');

    // Fire turn -> brittleBronzeStock gains +1 batch
    s = applyAction(s, { type: 'FIRE_KILN' });
    expect(s.kilnState.brittleBronzeStock).toBeGreaterThanOrEqual(1);

    // 4. Museum Verdict outcomes: honest_archive, gouged_archive, imperial_myth
    const honestBase = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-VERDICT-H' });
    honestBase.phase = 'seasons_reckoning';
    honestBase.activeCrisis = null;
    honestBase.citadelIntegrity = 0;
    const honestEnd = applyAction(honestBase, { type: 'FIRE_KILN' });
    expect(honestEnd.epilogue?.museumVerdict?.id).toBe('honest_archive');

    const gougedBase = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-VERDICT-G' });
    gougedBase.firedTablets = [
      { turn: 1, yearBce: 1192, season: 'spring', headline: 'T1', quote: 'a', literacyTierAtFiring: 4, damaged: false, category: 'dispatch', revisionMode: 'scraped' },
      { turn: 1, yearBce: 1192, season: 'spring', headline: 'T2', quote: 'b', literacyTierAtFiring: 4, damaged: false, category: 'dispatch', revisionMode: 'scraped' },
      { turn: 1, yearBce: 1192, season: 'spring', headline: 'T3', quote: 'c', literacyTierAtFiring: 4, damaged: false, category: 'dispatch' },
    ];
    gougedBase.phase = 'seasons_reckoning';
    gougedBase.activeCrisis = null;
    gougedBase.citadelIntegrity = 0;
    const gougedEnd = applyAction(gougedBase, { type: 'FIRE_KILN' });
    expect(gougedEnd.epilogue?.museumVerdict?.id).toBe('gouged_archive');

    const mythBase = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-VERDICT-M' });
    mythBase.firedTablets = [
      { turn: 1, yearBce: 1192, season: 'spring', headline: 'T1', quote: 'a', literacyTierAtFiring: 4, damaged: false, category: 'dispatch', revisionMode: 'propaganda' },
      { turn: 1, yearBce: 1192, season: 'spring', headline: 'T2', quote: 'b', literacyTierAtFiring: 4, damaged: false, category: 'dispatch', revisionMode: 'propaganda' },
      { turn: 1, yearBce: 1192, season: 'spring', headline: 'T3', quote: 'c', literacyTierAtFiring: 4, damaged: false, category: 'dispatch' },
    ];
    mythBase.nodes.hattusa.status = 'fallen';
    mythBase.nodes.mycenae.status = 'fallen';
    mythBase.phase = 'seasons_reckoning';
    mythBase.activeCrisis = null;
    mythBase.citadelIntegrity = 0;
    const mythEnd = applyAction(mythBase, { type: 'FIRE_KILN' });
    expect(mythEnd.epilogue?.museumVerdict?.id).toBe('imperial_myth');
  });

  it('supports Wave C: counter-offer bargaining, proactive envoys, dynastic marriage, and Whisper Network forgery exposure', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-WAVEC-1' });
    const foreignDisp = s.activeDispatches.find((d) => d.senderNode !== 'palace');
    expect(foreignDisp).toBeDefined();

    // 1. Evaluate counter-offer reception & submit
    const generousEval = evaluateCounterOfferReception(s, foreignDisp!.id, 'full', 'bronze', 'none');
    const harshEval = evaluateCounterOfferReception(s, foreignDisp!.id, 'half', 'none', 'tin_road');
    expect(generousEval.acceptChance).toBeGreaterThan(harshEval.acceptChance);

    s = applyAction(s, {
      type: 'SUBMIT_COUNTER_OFFER',
      dispatchId: foreignDisp!.id,
      quantityMode: 'half',
      substitute: 'copper',
      condition: 'royal_pledge',
    });
    expect(foreignDisp!.id && s.activeDispatches.find((d) => d.id === foreignDisp!.id)?.answeredChoiceId).toBe('counter_offer');
    expect(s.diplomacy.counterOfferUsedDispatchIds).toContain(foreignDisp!.id);

    // 2. Proactive envoys (once per season)
    s.phase = 'relief_map';
    s.stockpile.silver = 180;
    s = applyAction(s, {
      type: 'SEND_PROACTIVE_ENVOY',
      targetNode: 'alashiya',
      purpose: 'relief_plea',
    });
    expect(s.diplomacy.envoySentThisTurn).toBe(true);
    expect(s.stockpile.silver).toBe(145);
    // Blocked second send same turn
    const blocked = applyAction(s, {
      type: 'SEND_PROACTIVE_ENVOY',
      targetNode: 'hattusa',
      purpose: 'raider_warning',
    });
    expect(blocked.stockpile.silver).toBe(145);

    // Reset turn lock to test dynastic marriage & counterfeit redirect
    s.diplomacy.envoySentThisTurn = false;
    s = applyAction(s, {
      type: 'SEND_PROACTIVE_ENVOY',
      targetNode: 'pi_ramesses',
      purpose: 'dynastic_marriage',
    });
    expect(s.diplomacy.royalMarriageNode).toBe('pi_ramesses');
    expect(s.narrativeFlags).toContain('royal_marriage_pact');

    s.diplomacy.envoySentThisTurn = false;
    s.diplomacy.whisperHeat = 70;
    s.ministers.archivist.status = 'disgruntled';
    let sawExposure = false;
    for (let i = 0; i < 12; i++) {
      const trial = applyAction(
        {
          ...s,
          prng: createPrng(`KILN-FORGE-${i}`),
          diplomacy: { ...s.diplomacy, envoySentThisTurn: false },
        },
        {
          type: 'SEND_PROACTIVE_ENVOY',
          targetNode: 'hattusa',
          purpose: 'redirect_raiders',
          counterfeit: true,
          spoofSender: 'pi_ramesses',
        },
      );
      if (trial.diplomacy.forgeriesExposed > 0) {
        sawExposure = true;
        expect(trial.narrativeFlags).toContain('forgery_exposed');
        break;
      }
    }
    expect(sawExposure).toBe(true);
  });

  it('supports Wave D: Throne Room Clashes, Conspiracy Hunts, Royal Heirs, Scribe Lenses, and Two-Act Crises', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-WAVED-1' });
    // 1. Scribe Focus Lens
    s = applyAction(s, { type: 'SET_SCRIBE_FOCUS_LENS', lens: 'charts' });
    expect(s.courtIntrigue.scribeFocusLens).toBe('charts');

    // 2. Royal Heir deployment & aura
    const heir = s.courtIntrigue.heirs[1]!;
    const defBefore = computeTurnForecast(s).homeDefensePower;
    s = applyAction(s, { type: 'DEPLOY_ROYAL_HEIR', heirId: heir.id, order: 'lead_wall' });
    expect(s.courtIntrigue.heirs[1]!.status).toBe('leading_wall');
    expect(computeTurnForecast(s).homeDefensePower).toBeGreaterThan(defBefore);

    // 3. Conspiracy Hunt with intercepted proof
    s.ministers.marshal.loyalty = 15;
    s.ministers.marshal.status = 'plotting';
    s.stockpile.silver = 100;
    s = applyAction(s, { type: 'INVESTIGATE_MINISTER', ministerId: 'marshal', method: 'intercept_note' });
    expect(s.courtIntrigue.ministerEvidence.marshal).toBe('intercepted');
    s = applyAction(s, { type: 'INVESTIGATE_MINISTER', ministerId: 'marshal', method: 'public_trial' });
    expect(s.ministers.marshal.status).toBe('exiled');
    expect(s.stockpile.silver).toBe(115);

    // 4. Throne Room Clash resolution
    s.courtIntrigue.activeClash = {
      id: 'clash_timber_fleet_vs_forge',
      title: 'Test Clash',
      ministerA: 'admiral',
      ministerB: 'foundryman',
      body: 'Clash body.',
      labelA: 'Back A',
      labelB: 'Back B',
      compromiseCostSilver: 30,
    };
    s = applyAction(s, { type: 'RESOLVE_COURT_CLASH', choice: 'compromise' });
    expect(s.courtIntrigue.activeClash).toBeNull();

    // 5. Two-Act Major Crisis progression (Sea Peoples)
    s.phase = 'seasons_reckoning';
    s.activeCrisis = {
      id: 'crisis-2act-test',
      kind: 'sea_peoples_raid',
      title: 'Sherden Armada',
      description: 'Test fleet.',
      targetNode: 'ugarit',
      severity: 35,
      stances: [
        { id: 'endure_assault', label: 'Hold Walls', available: true, riskLabel: 'Moderate Risk', summary: 'Hold.' },
      ],
    };
    s = applyAction(s, { type: 'RESOLVE_CRISIS_STANCE', stanceId: 'endure_assault' });
    expect(s.activeCrisis?.act).toBe(2);
    expect(s.activeCrisis?.resolvedStanceId).toBeUndefined();
    const act2Id = s.activeCrisis!.stances[0]!.id;
    s = applyAction(s, { type: 'RESOLVE_CRISIS_STANCE', stanceId: act2Id });
    expect(s.activeCrisis?.resolvedStanceId).toBe(act2Id);
  });

  it('supports Wave E: custom cylinder seals, 22-Letter Alphabet reform, Clay Liver Oracle, and Solar Eclipse', () => {
    let s = createInitialState({
      kingdomId: 'ugarit',
      mode: 'full_12y',
      seed: 'KILN-WAVEE-1',
      customSeal: { authority: 'baal', craft: 'anvil', legacy: 'veiled_serpent' },
    });
    expect(s.customSeal.authority).toBe('baal');
    expect(s.customSeal.craft).toBe('anvil');

    // Recarve allowed once per era
    s = applyAction(s, {
      type: 'RECARVE_CYLINDER_SEAL',
      seal: { authority: 'maat', craft: 'scales', legacy: 'scroll_stylus' },
    });
    expect(s.customSeal.authority).toBe('maat');
    expect(s.rituals.sealRecarvedInEra).toBe(true);

    // 22-Letter Alphabet reform restores Literacy to T4, sets flag, and spawns clash
    s.pillars.literacy.tier = 2;
    s.pillars.literacy.stability = 30;
    s = applyAction(s, { type: 'ENACT_SCRIPT_REFORM' });
    expect(s.writingScript).toBe('alphabet');
    expect(s.pillars.literacy.tier).toBe(4);
    expect(s.narrativeFlags).toContain('alphabet_reformed');
    expect(s.courtIntrigue.activeClash?.id).toBe('clash_alphabet_reform');

    // Clay Liver Oracle resolution
    s.rituals.activeOracle = {
      id: 'oracle_test',
      turn: s.turn,
      title: 'Test Oracle',
      prophecyA: 'Raiders.',
      prophecyB: 'Locusts.',
      realOmen: 'a',
      scholarlyClue: 'Western birds.',
    };
    const wallsBefore = s.citadelIntegrity;
    s = applyAction(s, { type: 'RESOLVE_LIVER_ORACLE', choice: 'heed_a' });
    expect(s.rituals.activeOracle).toBeNull();
    expect(s.citadelIntegrity).toBeGreaterThanOrEqual(wallsBefore);

    // Solar Eclipse resolution
    s.rituals.activeEclipse = {
      id: 'eclipse_test',
      turn: s.turn,
      title: 'Test Eclipse',
      description: 'Dark noon.',
    };
    s = applyAction(s, { type: 'RESOLVE_SOLAR_ECLIPSE', choice: 'scholar_calm' });
    expect(s.rituals.activeEclipse).toBeNull();
    expect(s.narrativeFlags).toContain('solar_eclipse_endured');
  });

  it('supports Wave F: cross-campaign Ghost Dynasty echoes reflected in epilogue stratum notes', () => {
    const s = createInitialState({
      kingdomId: 'egypt',
      mode: 'slice_6y',
      seed: 'KILN-WAVEF-1',
      ghostEchoes: [
        {
          id: 'echo-ugarit-1',
          kingdomId: 'ugarit',
          ruler: 'King Ammurapi',
          endingId: 'exodus_fleet',
          endingTitle: 'The Cedar Ark Fleet',
          customSeal: { authority: 'baal', craft: 'cedar_hull', legacy: 'open_gate' },
          verdictId: 'honest_archive',
          turnsSurvived: 24,
        },
      ],
    });
    expect(s.ghostEchoes?.length).toBe(1);
    s.phase = 'seasons_reckoning';
    s.activeCrisis = null;
    s.citadelIntegrity = 0;
    const ended = applyAction(s, { type: 'FIRE_KILN' });
    expect(ended.epilogue?.archaeologistNotes?.some((n) => n.includes('King Ammurapi'))).toBe(true);
  });

  it('supports Wave G: living rival kings, exiled monarchs, smuggler cove deals, and corruption tariff parity', () => {
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-WAVEG-1' });
    expect(s.rivalKings.pi_ramesses.rulerName).toBe('Ramses III');

    // 1. Exiled monarch gate resolution (sanctuary)
    s.exiledMonarch = {
      nodeId: 'mycenae',
      rulerName: 'Wanax of Pylos',
      originName: 'Mycenae',
      arrivedTurn: 2,
    };
    const wallsBefore = s.citadelIntegrity;
    s = applyAction(s, { type: 'RESOLVE_EXILED_MONARCH', choice: 'grant_sanctuary' });
    expect(s.exiledMonarch).toBeNull();
    expect(s.citadelIntegrity).toBeGreaterThanOrEqual(wallsBefore);
    expect(s.narrativeFlags).toContain('exiled_king_sanctuary');

    // 2. Smuggler's Cove deals & corruption tariff skim parity
    s.smugglersCove.unlocked = true;
    s.smugglersCove.harborCorruption = 30;
    s.stockpile.silver = 180;
    const tinDeal = s.smugglersCove.deals[0]!;
    s = applyAction(s, { type: 'TRADE_SMUGGLER_COVE', dealId: tinDeal.id });
    expect(s.smugglersCove.harborCorruption).toBeGreaterThanOrEqual(40);
    expect(s.narrativeFlags).toContain('smuggler_cove_ledgers');

    const preFireSilver = s.stockpile.silver;
    const fc = computeTurnForecast(s);
    s.phase = 'seasons_reckoning';
    s.activeCrisis = null;
    s = applyAction(s, { type: 'FIRE_KILN' });
    expect(s.stockpile.silver).toBe(preFireSilver + fc.resourceDelta.silver);
  });

  it('supports Wave H: all 4 short Flashpoint Scenarios run cleanly to epilogue and evaluate 12 museum curiosities', () => {
    const fps = [
      { id: 'final_week_ugarit' as const, k: 'ugarit' as const, turns: 8 },
      { id: 'battle_nile_delta' as const, k: 'egypt' as const, turns: 10 },
      { id: 'starving_lion_gate' as const, k: 'hattusa' as const, turns: 10 },
      { id: 'last_copper_island' as const, k: 'alashiya' as const, turns: 12 },
    ];
    for (const fp of fps) {
      let s = createInitialState({
        kingdomId: fp.k,
        mode: 'slice_6y',
        seed: `KILN-FP-${fp.id}`,
        flashpointId: fp.id,
      });
      expect(s.maxTurns).toBe(fp.turns);
      expect(s.flashpointId).toBe(fp.id);

      let guard = 0;
      while (s.phase !== 'epilogue' && guard < 20) {
        guard += 1;
        if (s.courtIntrigue?.activeClash) {
          s = applyAction(s, { type: 'RESOLVE_COURT_CLASH', choice: 'back_a' });
        }
        if (s.rituals?.activeOracle) {
          s = applyAction(s, { type: 'RESOLVE_LIVER_ORACLE', choice: 'dismiss_priests' });
        }
        if (s.rituals?.activeEclipse) {
          s = applyAction(s, { type: 'RESOLVE_SOLAR_ECLIPSE', choice: 'scholar_calm' });
        }
        if (s.phase === 'kiln_desk') {
          for (const d of s.activeDispatches) {
            if (!d.answeredChoiceId) {
              s = applyAction(s, { type: 'ANSWER_DISPATCH', dispatchId: d.id, choiceId: d.choices[0]!.id });
            }
          }
          s = applyAction(s, { type: 'ADVANCE_TO_RELIEF_MAP' });
        }
        if (s.phase === 'relief_map') s = applyAction(s, { type: 'ADVANCE_TO_DECREES' });
        if (s.phase === 'palace_decrees') {
          for (const pid of [...s.pendingPillarDowngrades]) {
            s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: pid, voluntary: false });
          }
          s = applyAction(s, { type: 'ADVANCE_TO_RECKONING' });
        }
        if (s.phase === 'seasons_reckoning') {
          let cGuard = 0;
          while (s.activeCrisis && !s.activeCrisis.resolvedStanceId && cGuard < 3) {
            cGuard += 1;
            const st = s.activeCrisis.stances.find((x) => x.available)!;
            s = applyAction(s, { type: 'RESOLVE_CRISIS_STANCE', stanceId: st.id });
          }
          s = applyAction(s, { type: 'FIRE_KILN' });
        }
      }
      expect(s.phase).toBe('epilogue');
      expect(s.epilogue).not.toBeNull();
    }

    expect(MUSEUM_CURIOSITIES.length).toBe(12);
    const sample = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-CUR-1' });
    sample.narrativeFlags.push('alphabet_reformed', 'exiled_king_sanctuary', 'smuggler_cove_ledgers');
    const unlocked = evaluateUnlockedCuriosities(sample);
    expect(unlocked).toContain('cur_first_alphabet');
    expect(unlocked).toContain('cur_sanctuary_two_kings');
    expect(unlocked).toContain('cur_smuggler_cipher');
  });

  it('patches Royal Heir exploits, negative silver skim, unaffordable counter-offers, and court clash iron breakthrough', () => {
    // 1. Royal Heir same-turn lockout, one-time marriage dowry, and recall trust penalty
    let s = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-FIX-HEIR' });
    const heir = s.courtIntrigue.heirs[0]!;
    const grain0 = s.stockpile.grain;
    const trust0 = s.nodes.hattusa.trust;
    s = applyAction(s, {
      type: 'DEPLOY_ROYAL_HEIR',
      heirId: heir.id,
      order: 'marriage_pledge',
      targetNode: 'hattusa',
    });
    expect(s.stockpile.grain).toBe(grain0 + 35);
    expect(s.nodes.hattusa.trust).toBe(Math.min(100, trust0 + 18));
    expect(s.rivalKings.hattusa?.lastMemory).toContain(heir.name);

    // Same-turn recall is blocked
    const blockedRecall = applyAction(s, { type: 'DEPLOY_ROYAL_HEIR', heirId: heir.id, order: 'recall_court' });
    expect(blockedRecall.courtIntrigue.heirs[0]!.status).toBe('marriage_pledge');

    // Next turn recall applies trust & mandate penalty, and re-pledging later grants no second dowry
    s.turn += 1;
    const trustBeforeRecall = s.nodes.hattusa.trust;
    const mandateBeforeRecall = s.legitimacy;
    s = applyAction(s, { type: 'DEPLOY_ROYAL_HEIR', heirId: heir.id, order: 'recall_court' });
    expect(s.nodes.hattusa.trust).toBe(Math.max(0, trustBeforeRecall - 12));
    expect(s.legitimacy).toBe(Math.max(0, mandateBeforeRecall - 4));
    expect(s.rivalKings.hattusa?.lastMemory).toContain('recall');

    s.turn += 1;
    const grainBeforeRepledge = s.stockpile.grain;
    s = applyAction(s, {
      type: 'DEPLOY_ROYAL_HEIR',
      heirId: heir.id,
      order: 'marriage_pledge',
      targetNode: 'hattusa',
    });
    expect(s.stockpile.grain).toBe(grainBeforeRepledge);

    // 2. Counter-offer rejected when player cannot afford required resource
    const coState = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-FIX-CO' });
    coState.stockpile.silver = 0;
    const foreign = coState.activeDispatches.find((d) => d.senderNode !== 'palace')!;
    expect(getCounterOfferCost('full', 'none')).toEqual({ resource: 'silver', amount: 28 });
    const rejectedCo = applyAction(coState, {
      type: 'SUBMIT_COUNTER_OFFER',
      dispatchId: foreign.id,
      quantityMode: 'full',
      substitute: 'none',
      condition: 'tin_road',
    });
    expect(rejectedCo.activeDispatches.find((d) => d.id === foreign.id)?.answeredChoiceId).toBeUndefined();
    expect(rejectedCo.stockpile.tin).toBe(coState.stockpile.tin);

    // 3. Silver clamped at >= 0 when Smuggler corruption skim runs with 0 tariffs
    let neg = createInitialState({ kingdomId: 'hattusa', mode: 'slice_6y', seed: 'KILN-FIX-NEG' });
    neg.stockpile.silver = 0;
    neg.smugglersCove.harborCorruption = 50;
    neg.pillars.diplomacy.tier = 1;
    neg.phase = 'seasons_reckoning';
    neg.activeCrisis = null;
    neg = applyAction(neg, { type: 'FIRE_KILN' });
    expect(neg.stockpile.silver).toBeGreaterThanOrEqual(0);

    // 4. RESOLVE_COURT_CLASH unlocks early Iron Age when ironPips reaches 12
    let clashState = createInitialState({ kingdomId: 'hattusa', mode: 'slice_6y', seed: 'KILN-FIX-CLASH' });
    clashState.ironPips = 11;
    clashState.ironStage = 'none';
    clashState.courtIntrigue.activeClash = {
      id: 'clash_iron_monopoly',
      title: 'Iron Monopoly Clash',
      ministerA: 'foundryman',
      ministerB: 'steward',
      body: 'Test clash body',
      labelA: 'Back Foundryman',
      labelB: 'Back Steward',
      compromiseCostSilver: 30,
    };
    clashState = applyAction(clashState, { type: 'RESOLVE_COURT_CLASH', choice: 'back_a' });
    expect(clashState.ironPips).toBe(12);
    expect(clashState.ironStage).toBe('early');
  });

  it('wires lions, open_gate, scroll_stylus label, watch_scribe auto-proof, rival memories, and distinct witness claims', () => {
    // 1. Scroll & Stylus label matches +2/season effect
    const scrollMeta = SEAL_LEGACY_MOTIFS.find((m) => m.id === 'scroll_stylus')!;
    expect(scrollMeta.bonus).toContain('+2');

    // 2. Twin Lions adds +5 extra wall repair integrity
    let lions = createInitialState({
      kingdomId: 'ugarit',
      mode: 'slice_6y',
      seed: 'KILN-FIX-LIONS',
      customSeal: { authority: 'lions', craft: 'scales', legacy: 'open_gate' },
    });
    lions.citadelIntegrity = 50;
    lions.stockpile.timber = 60;
    lions.allocations.repairWalls = true;
    lions.phase = 'seasons_reckoning';
    lions.activeCrisis = null;
    lions = applyAction(lions, { type: 'FIRE_KILN' });
    expect(lions.citadelIntegrity).toBe(68); // +13 base + 5 Twin Lions

    // 3. Open City Gate reduces refugee camp grain cost (20 vs 30) and boosts Mandate (+10 vs +6)
    const campOpen = createInitialState({
      kingdomId: 'ugarit',
      mode: 'slice_6y',
      seed: 'KILN-FIX-GATE',
      customSeal: { authority: 'baal', craft: 'scales', legacy: 'open_gate' },
    });
    campOpen.phase = 'relief_map';
    campOpen.stockpile.grain = 100;
    campOpen.legitimacy = 50;
    campOpen.warTable.refugeeCamp = {
      id: 'camp-gate',
      originNode: 'mycenae',
      originName: 'Mycenae',
      families: 50,
      arrivedTurn: 1,
    };
    const resCamp = applyAction(campOpen, { type: 'RESOLVE_REFUGEE_CAMP', choice: 'open_gate' });
    expect(resCamp.stockpile.grain).toBe(80);
    expect(resCamp.legitimacy).toBe(60);

    // 4. watch_scribe discounts intercept_note to 12S and auto-upgrades to intercepted next season
    let spy = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-FIX-SPY' });
    spy.ministers.steward.status = 'plotting';
    spy.ministers.steward.loyalty = 20;
    spy = applyAction(spy, { type: 'INVESTIGATE_MINISTER', ministerId: 'steward', method: 'watch_scribe' });
    expect(spy.courtIntrigue.ministerEvidence.steward).toBe('watched');

    const sBeforeNote = spy.stockpile.silver;
    const noted = applyAction(spy, { type: 'INVESTIGATE_MINISTER', ministerId: 'steward', method: 'intercept_note' });
    expect(noted.stockpile.silver).toBe(sBeforeNote - 12);
    expect(noted.courtIntrigue.ministerEvidence.steward).toBe('intercepted');

    spy.phase = 'seasons_reckoning';
    spy.activeCrisis = null;
    spy = applyAction(spy, { type: 'FIRE_KILN' });
    expect(spy.courtIntrigue.ministerEvidence.steward).toBe('intercepted');

    // 5. Conflicting witnesses always have distinct rumor claims
    let wit = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-FIX-WIT' });
    wit.pillars.literacy.tier = 2;
    wit.phase = 'seasons_reckoning';
    wit.activeCrisis = null;
    wit = applyAction(wit, { type: 'FIRE_KILN' });
    expect(wit.courtIntrigue.witnessPairs.length).toBeGreaterThanOrEqual(1);
    for (const wp of wit.courtIntrigue.witnessPairs) {
      expect(wp.witnessA.claim).not.toBe(wp.witnessB.claim);
    }

    // 6. Rival king memory updates after proactive envoy
    let env = createInitialState({ kingdomId: 'ugarit', mode: 'slice_6y', seed: 'KILN-FIX-ENV' });
    env.phase = 'relief_map';
    env.stockpile.silver = 100;
    env = applyAction(env, {
      type: 'SEND_PROACTIVE_ENVOY',
      targetNode: 'hattusa',
      purpose: 'raider_warning',
      counterfeit: false,
    });
    expect(env.rivalKings.hattusa?.lastMemory).toContain('warning');
  });
});
