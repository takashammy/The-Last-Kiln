import { KINGDOMS } from './data/world.js';
import type { EpilogueReport, FiredTabletRecord, GameState, LegacyEndingId } from './types.js';

function applyArchaeologicalLacuna(text: string, damaged: boolean): string {
  if (!damaged) return text;
  const words = text.split(' ');
  if (words.length < 7) return `${text} [...surface calcined...]`;
  const cutStart = Math.floor(words.length * 0.55);
  const cutEnd = Math.min(words.length - 1, cutStart + 2);
  return [
    ...words.slice(0, cutStart),
    '[...tablet fractured...]',
    ...words.slice(cutEnd + 1),
  ].join(' ');
}

export function determineEndingId(state: GameState, forced?: LegacyEndingId): LegacyEndingId {
  if (forced) return forced;
  if (state.citadelIntegrity <= 0) return 'kiln_baked_silence';

  const ironDone = state.ironStage === 'early' || state.ironStage === 'tempered';
  const literacyOk = state.pillars.literacy.tier >= 2;

  if (ironDone && literacyOk) {
    return 'iron_dawn';
  }
  if (state.settledFederates >= 2) {
    return 'new_peoples';
  }
  return 'hollow_fortress';
}

export function buildEpilogueReport(state: GameState, forced?: LegacyEndingId): EpilogueReport {
  const endingId = determineEndingId(state, forced);
  const kingdom = KINGDOMS[state.kingdomId];
  const intactPillars = Object.values(state.pillars).filter((p) => p.tier >= 2).length;
  const undamagedCount = state.firedTablets.filter((t) => !t.damaged).length;
  const archiveIntegrity =
    state.firedTablets.length === 0
      ? 0
      : Math.round((undamagedCount / state.firedTablets.length) * 100);

  const meta: Record<
    LegacyEndingId,
    { title: string; outcomeTier: string; curatorSummary: string }
  > = {
    iron_dawn: {
      title: 'I. The Iron Dawn',
      outcomeTier: 'True Victory — Forge of a New Age',
      curatorSummary: `Excavations in the upper foundry stratum of ${kingdom.name} reveal an unbroken transition from tin-bronze to quenched bloomery iron, accompanied by readable royal tablets. While surrounding palaces turned to ash, ${kingdom.ruler} dismantled the old world cleanly enough to step across the threshold of the Iron Age.`,
    },
    hollow_fortress: {
      title: 'II. The Hollow Fortress',
      outcomeTier: 'Pyrrhic Survival — Unconquered, Yet Alone',
      curatorSummary: `The citadel walls of ${kingdom.name} never breached—a remarkable defensive feat attested by layers of arrowhead debris outside the sea gate. Yet the trade seals vanish abruptly after Year ${Math.max(4, state.yearIndex - 2)}. ${kingdom.ruler} saved the palace, but inherited an impoverished, inward-looking island in a darkened sea.`,
    },
    new_peoples: {
      title: 'III. The New Peoples',
      outcomeTier: 'Cultural Synthesis — Hybrid Successor State',
      curatorSummary: `In the destruction horizon of ${kingdom.name}, archaeologists uncovered Aegean-style monochrome pottery resting peacefully beside royal Canaanite seals. Rather than bleed dry against the migrations, ${kingdom.ruler} federated the Sea Peoples into the frontier—birthing a resilient Iron Age hybrid dynasty.`,
    },
    exodus_fleet: {
      title: 'IV. The Exodus Fleet',
      outcomeTier: 'Strategic Survival — The Western Colony',
      curatorSummary: `When excavators opened the palace oven of ${kingdom.name}, the treasury and seed vaults were completely empty—not looted, but deliberately packed. Centuries later, identical royal seal impressions and alphabet tablets reappear far across the western sea, proving ${kingdom.ruler} carried the ember of civilization into exile.`,
    },
    kiln_baked_silence: {
      title: 'V. The Kiln-Baked Silence',
      outcomeTier: 'Tragic Legacy — Preserved by Fire',
      curatorSummary: `A thick stratum of charred cedar and ash seals the palace courtyard of ${kingdom.name}. Ironically, the very conflagration that ended ${kingdom.ruler}’s reign baked the royal oven’s wet clay tablets to ceramic permanence—preserving every desperate decree and unsent plea for three thousand years.`,
    },
  };

  // Pick up to 6 most evocative fired tablets across the campaign for the Excavation Dossier
  const rawTablets = state.firedTablets;
  const sampled: FiredTabletRecord[] = [];
  if (rawTablets.length <= 6) {
    sampled.push(...rawTablets);
  } else {
    const indices = [
      0,
      Math.floor(rawTablets.length * 0.22),
      Math.floor(rawTablets.length * 0.45),
      Math.floor(rawTablets.length * 0.68),
      Math.floor(rawTablets.length * 0.85),
      rawTablets.length - 1,
    ];
    const seen = new Set<number>();
    for (const idx of indices) {
      if (!seen.has(idx) && rawTablets[idx]) {
        seen.add(idx);
        sampled.push(rawTablets[idx]!);
      }
    }
  }

  const excavatedTablets: FiredTabletRecord[] = sampled.map((t) => ({
    ...t,
    quote: applyArchaeologicalLacuna(t.quote, t.damaged),
  }));

  const trenchCode = `TRENCH-${kingdom.id.slice(0, 3).toUpperCase()}-${state.seedProfile.seed.slice(-3)}`;

  return {
    endingId,
    title: meta[endingId].title,
    outcomeTier: meta[endingId].outcomeTier,
    yearExcavated: 1929 + (state.turn % 14),
    trenchCode,
    curatorSummary: meta[endingId].curatorSummary,
    scores: {
      yearsEndured: state.yearIndex,
      turnsSurvived: state.turn,
      refugeesSaved: state.refugeesSaved,
      archiveIntegrity,
      ironProgress: Math.round((state.ironPips / 12) * 100),
      pillarsIntact: intactPillars,
    },
    tablets: excavatedTablets,
  };
}
