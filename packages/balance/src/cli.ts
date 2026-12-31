import {
  applyAction,
  computeTurnForecast,
  createInitialState,
  getSuggestedRouteOrders,
  REBIRTH_PROJECTS,
  type CampaignMode,
  type GameState,
  type KingdomId,
  type LegacyEndingId,
} from '@last-kiln/sim';

type BotArchetype = 'novice' | 'iron_pivot' | 'federator' | 'exodus';

function runBotTurn(state: GameState, bot: BotArchetype): GameState {
  let s = state;

  // Phase 1: Kiln Desk
  if (s.phase === 'kiln_desk') {
    for (const d of s.activeDispatches) {
      if (d.answeredChoiceId) continue;
      let chosen = d.choices[0]!;
      if (bot === 'iron_pivot') {
        const ironChoice = d.choices.find((c) => (c.effect.ironPips ?? 0) > 0);
        if (ironChoice) chosen = ironChoice;
      } else if (bot === 'exodus') {
        const arkChoice = d.choices.find((c) => c.id === 'approve_secret_keels');
        if (arkChoice) chosen = arkChoice;
      } else if (bot === 'novice') {
        // Novice tends to hoard grain and refuse costly aid
        const refuse = d.choices.find((c) => c.tone === 'refuse');
        if (refuse) chosen = refuse;
      }
      s = applyAction(s, { type: 'ANSWER_DISPATCH', dispatchId: d.id, choiceId: chosen.id });
    }
    s = applyAction(s, { type: 'ADVANCE_TO_RELIEF_MAP' });
  }

  // Phase 2: Relief Map
  if (s.phase === 'relief_map') {
    if (bot === 'iron_pivot' && s.ironPips < 12 && s.stockpile.timber >= 45 && s.stockpile.silver >= 30) {
      s = applyAction(s, { type: 'TOGGLE_IRON_BLOOMERY', enabled: true });
    }
    if (bot === 'exodus' && s.exodusArks < 4 && s.stockpile.timber >= 42 && s.stockpile.silver >= 36 && s.stockpile.bronze >= 8) {
      s = applyAction(s, { type: 'TOGGLE_EXODUS_ARK', enabled: true });
    }

    if (s.stockpile.bronze < 24 && s.stockpile.copper >= 9 && s.stockpile.tin >= 1 && s.stockpile.timber >= 20) {
      s = applyAction(s, { type: 'SET_BRONZE_BATCHES', batches: 1 });
    } else if (s.stockpile.bronze < 18 && s.pillars.metallurgy.tier <= 2 && s.stockpile.copper >= 12) {
      s = applyAction(s, { type: 'SET_BRONZE_BATCHES', batches: 1, useScrap: true });
    }

    if (s.citadelIntegrity < 70 && s.stockpile.timber >= 30) {
      s = applyAction(s, { type: 'TOGGLE_WALL_REPAIR', enabled: true });
    }

    if (s.stockpile.grain < 130) {
      s = applyAction(s, { type: 'SET_GRANARY_RATION', ration: 'tight' });
    } else {
      s = applyAction(s, { type: 'SET_GRANARY_RATION', ration: 'full' });
    }

    if (s.stockpile.silver < 50 && bot === 'novice') {
      s = applyAction(s, { type: 'SET_SCRIBE_FUNDING', funding: 'none' });
    } else if (s.stockpile.silver < 70) {
      s = applyAction(s, { type: 'SET_SCRIBE_FUNDING', funding: 'reduced' });
    } else {
      s = applyAction(s, { type: 'SET_SCRIBE_FUNDING', funding: 'full' });
    }

    // Trade orders
    for (const route of Object.values(s.routes)) {
      const orders = getSuggestedRouteOrders(s, route);
      if (orders.length === 0) continue;
      if (bot === 'exodus' && s.stockpile.timber < 55) {
        const timberImport = orders.find((o) => o.receiveResource === 'timber');
        if (timberImport && s.stockpile[timberImport.sendResource] >= timberImport.sendAmount + 20) {
          s = applyAction(s, { type: 'SET_ROUTE_ORDER', routeId: route.id, order: timberImport });
          break;
        }
      }
      if (s.stockpile.grain < 180) {
        const grainImport = orders.find((o) => o.receiveResource === 'grain');
        if (grainImport && s.stockpile[grainImport.sendResource] >= grainImport.sendAmount + 20) {
          s = applyAction(s, { type: 'SET_ROUTE_ORDER', routeId: route.id, order: grainImport });
          break;
        }
      }
      if (s.stockpile.tin < 3) {
        const tinImport = orders.find((o) => o.receiveResource === 'tin');
        if (tinImport && s.stockpile[tinImport.sendResource] >= tinImport.sendAmount + 20) {
          s = applyAction(s, { type: 'SET_ROUTE_ORDER', routeId: route.id, order: tinImport });
          break;
        }
      }
    }

    s = applyAction(s, { type: 'ADVANCE_TO_DECREES' });
  }

  // Phase 3: Palace Decrees
  if (s.phase === 'palace_decrees') {
    if (bot === 'exodus' && s.exodusArks >= 4) {
      return applyAction(s, { type: 'LAUNCH_EXODUS_EVACUATION' });
    }
    const forecast = computeTurnForecast(s);
    if (forecast.unmetGrainDeficit > 0 && !s.signedDecreesThisTurn.includes('temple_grain_tithe')) {
      s = applyAction(s, { type: 'ENACT_DECREE', decreeId: 'temple_grain_tithe' });
    }
    if (forecast.unmetBronzeDeficit > 0 && !s.enactedDecreeIds.includes('melt_temple_bronze')) {
      s = applyAction(s, { type: 'ENACT_DECREE', decreeId: 'melt_temple_bronze' });
    }
    // Kingdom signature decrees
    if (
      s.kingdomId === 'alashiya' &&
      s.stockpile.grain < 220 &&
      s.stockpile.copper >= 35 &&
      !s.signedDecreesThisTurn.includes('alashiya_copper_embargo')
    ) {
      s = applyAction(s, { type: 'ENACT_DECREE', decreeId: 'alashiya_copper_embargo' });
    } else if (
      s.kingdomId === 'egypt' &&
      s.kingdomState.nileAmbushCharges === 0 &&
      s.stockpile.timber >= 55 &&
      s.stockpile.silver >= 50 &&
      !s.signedDecreesThisTurn.includes('egypt_nile_delta_ambush')
    ) {
      s = applyAction(s, { type: 'ENACT_DECREE', decreeId: 'egypt_nile_delta_ambush' });
    } else if (
      s.kingdomId === 'hattusa' &&
      s.stockpile.grain < 160 &&
      !s.enactedDecreeIds.includes('hattusa_prune_vassals')
    ) {
      s = applyAction(s, { type: 'ENACT_DECREE', decreeId: 'hattusa_prune_vassals' });
    } else if (
      s.kingdomId === 'ugarit' &&
      s.stockpile.silver < 120 &&
      s.stockpile.copper >= 30 &&
      !s.signedDecreesThisTurn.includes('ugarit_crossroads_brokerage')
    ) {
      s = applyAction(s, { type: 'ENACT_DECREE', decreeId: 'ugarit_crossroads_brokerage' });
    }
    if (
      bot === 'iron_pivot' &&
      s.pillars.literacy.tier <= 2 &&
      s.turn >= 8 &&
      s.writingScript !== 'alphabet'
    ) {
      s = applyAction(s, { type: 'ENACT_SCRIPT_REFORM' });
    }
    if (
      bot === 'iron_pivot' &&
      s.pillars.literacy.tier === 2 &&
      s.pillars.literacy.stability < 40 &&
      s.stockpile.silver >= 90 &&
      s.stockpile.timber >= 25 &&
      !s.signedDecreesThisTurn.includes('commission_archive_copies')
    ) {
      s = applyAction(s, { type: 'ENACT_DECREE', decreeId: 'commission_archive_copies' });
    }
    for (const pid of [...s.pendingPillarDowngrades]) {
      s = applyAction(s, { type: 'DISMANTLE_PILLAR', pillarId: pid, voluntary: false });
    }
    const plotting = Object.values(s.ministers).find((m) => m.status === 'plotting');
    if (plotting && s.stockpile.silver >= 65) {
      s = applyAction(s, { type: 'GRANT_MINISTER_FAVOR', ministerId: plotting.id });
    }
    if (s.era === 'iron_rebirth') {
      for (const proj of REBIRTH_PROJECTS) {
        if (s.rebirthProjectsCompleted.includes(proj.id)) continue;
        if (proj.requiresIron && s.ironStage === 'none') continue;
        if (s.stockpile.silver >= proj.costSilver && s.stockpile.timber >= proj.costTimber) {
          s = applyAction(s, { type: 'ENACT_REBIRTH_PROJECT', projectId: proj.id });
          break;
        }
      }
    }
    s = applyAction(s, { type: 'ADVANCE_TO_RECKONING' });
  }

  // Resolve any blocking Throne Room Clash
  if (s.courtIntrigue?.activeClash) {
    s = applyAction(s, {
      type: 'RESOLVE_COURT_CLASH',
      choice: s.stockpile.silver >= 35 ? 'compromise' : 'back_a',
    });
  }

  // Resolve Wave E Liver Oracle / Solar Eclipse if active
  if (s.rituals?.activeOracle) {
    s = applyAction(s, {
      type: 'RESOLVE_LIVER_ORACLE',
      choice: s.pillars.literacy.tier >= 3 ? 'heed_a' : 'dismiss_priests',
    });
  }
  if (s.rituals?.activeEclipse) {
    s = applyAction(s, {
      type: 'RESOLVE_SOLAR_ECLIPSE',
      choice: s.pillars.literacy.tier >= 3 ? 'scholar_calm' : 'penitence',
    });
  }

  // Phase 4: Reckoning & Kiln
  if (s.phase === 'seasons_reckoning') {
    let crisisGuard = 0;
    while (s.activeCrisis && !s.activeCrisis.resolvedStanceId && crisisGuard < 3) {
      crisisGuard += 1;
      let stance = s.activeCrisis.stances.find((st) => st.available)!;
      if (s.activeCrisis.kind === 'labor_strike') {
        const pay = s.activeCrisis.stances.find((st) => st.id === 'pay_grain_arrears' && st.available);
        if (pay && bot !== 'novice') stance = pay;
      } else if (bot === 'federator') {
        const fed = s.activeCrisis.stances.find((st) => st.id === 'settle_federates' && st.available);
        if (fed) stance = fed;
      } else if (bot === 'novice') {
        // Novice fights passively or absorbs hits
        const passive = s.activeCrisis.stances.find((st) => st.id === 'endure_assault' && st.available);
        if (passive) stance = passive;
      } else {
        const sally = s.activeCrisis.stances.find((st) => st.id === 'sally_force' && st.available);
        const chains = s.activeCrisis.stances.find((st) => st.id === 'harbor_chains' && st.available);
        const shore = s.activeCrisis.stances.find((st) => st.id === 'shore_walls' && st.available);
        stance = sally ?? chains ?? shore ?? stance;
      }
      s = applyAction(s, { type: 'RESOLVE_CRISIS_STANCE', stanceId: stance.id });
    }
    s = applyAction(s, { type: 'FIRE_KILN' });
  }

  return s;
}

function simulateBatch(
  kingdomId: KingdomId,
  mode: CampaignMode,
  bot: BotArchetype,
  runs: number,
) {
  const endings: Record<LegacyEndingId, number> = {
    iron_dawn: 0,
    hollow_fortress: 0,
    new_peoples: 0,
    exodus_fleet: 0,
    kiln_baked_silence: 0,
  };
  let totalTurns = 0;
  let softLocks = 0;
  let totalLiteracyTier = 0;

  for (let i = 0; i < runs; i++) {
    let s = createInitialState({
      kingdomId,
      mode,
      seed: `MC-${kingdomId.toUpperCase()}-${bot}-${i}`,
    });
    let guard = 0;
    while (s.phase !== 'epilogue' && guard < 130) {
      s = runBotTurn(s, bot);
      guard += 1;
    }
    if (s.phase !== 'epilogue' || !s.epilogue) {
      softLocks += 1;
      continue;
    }
    endings[s.epilogue.endingId] += 1;
    totalTurns += s.turn;
    totalLiteracyTier += s.pillars.literacy.tier;
  }

  const survived = runs - endings.kiln_baked_silence - softLocks;
  const survivalRate = ((survived / runs) * 100).toFixed(1);
  const avgTurns = (totalTurns / runs).toFixed(1);
  const avgLit = (totalLiteracyTier / runs).toFixed(2);

  console.log(
    `${kingdomId.padEnd(9)} | ${mode.padEnd(9)} | ${bot.padEnd(10)} | Surv: ${survivalRate.padStart(5)}% | AvgT: ${avgTurns.padStart(4)} | LitT: ${avgLit} | ` +
      `Iron:${endings.iron_dawn} Hol:${endings.hollow_fortress} New:${endings.new_peoples} Exo:${endings.exodus_fleet} Fall:${endings.kiln_baked_silence} | Locks:${softLocks}`,
  );
}

const RUNS = Number(process.argv[2] ?? 150);
const t0 = performance.now();
console.log(`\nTHE LAST KILN — Headless Monte Carlo Balance Telemetry (${RUNS} seeds per cell)`);
console.log('--------------------------------------------------------------------------------------------------------------');
const kingdoms: KingdomId[] = ['ugarit', 'hattusa', 'egypt', 'alashiya'];
const bots: BotArchetype[] = ['novice', 'iron_pivot', 'federator', 'exodus'];

for (const k of kingdoms) {
  for (const b of bots) {
    simulateBatch(k, 'slice_6y', b, RUNS);
  }
}
console.log('--------------------------------------------------------------------------------------------------------------');
for (const k of kingdoms) {
  simulateBatch(k, 'full_12y', 'iron_pivot', Math.max(30, Math.floor(RUNS / 2)));
}
console.log('--------------------------------------------------------------------------------------------------------------');
for (const k of kingdoms) {
  simulateBatch(k, 'grand_24y', 'iron_pivot', Math.max(20, Math.floor(RUNS / 3)));
}
const dt = ((performance.now() - t0) / 1000).toFixed(2);
console.log(`Completed in ${dt}s with headless Node.js simulation engine.\n`);
