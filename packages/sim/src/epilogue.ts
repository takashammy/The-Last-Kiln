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

export interface EpilogueStratumEntry {
  id: string;
  priority: number;
  predicate: (state: GameState) => boolean;
  render: (
    state: GameState,
    kingdomName: string,
    ruler: string,
    archiveIntegrity: number,
  ) => string;
}

export const EPILOGUE_STRATUM_CATALOG: readonly EpilogueStratumEntry[] = [
  // Core institutional triage & survival
  {
    id: 'institutional_triage',
    priority: 100,
    predicate: (s) => Object.values(s.pillars).some((p) => p.tier === 1),
    render: (s, _k, ruler) => {
      const names = Object.values(s.pillars)
        .filter((p) => p.tier === 1)
        .map((p) => p.id.charAt(0).toUpperCase() + p.id.slice(1))
        .join(', ');
      return `Institutional Triage Stratum: Royal seals show ${ruler} deliberately dismantled ${names} to keep the citadel standing during the height of the collapse.`;
    },
  },
  {
    id: 'unbroken_institutions',
    priority: 95,
    predicate: (s) => Object.values(s.pillars).every((p) => p.tier > 1),
    render: () =>
      `Unbroken Institutions: Remarkably, none of the five royal pillars ever fell to ruin—an extraordinary administrative feat in the 12th century BCE.`,
  },
  {
    id: 'fallen_neighbors_horizon',
    priority: 92,
    predicate: (s) =>
      Object.values(s.nodes).some((n) => n.id !== KINGDOMS[s.kingdomId].homeNode && n.status === 'fallen'),
    render: (s) => {
      const fallen = Object.values(s.nodes)
        .filter((n) => n.id !== KINGDOMS[s.kingdomId].homeNode && n.status === 'fallen')
        .map((n) => n.name);
      return `Regional Ash Horizon: Correspondence with ${fallen.join(', ')} ceases abruptly in the upper clay baskets—testimony to neighboring kingdoms lost to the collapse.`;
    },
  },
  // Core & legacy decree evidence
  {
    id: 'decree_melt_temple_bronze',
    priority: 94,
    predicate: (s) =>
      s.enactedDecreeIds.includes('melt_temple_votives') ||
      s.enactedDecreeIds.includes('melt_temple_bronze'),
    render: () =>
      `Sanctuary Crucible Evidence: Excavators uncovered melted bronze tripod legs and sacred spear-sockets inside the palace foundry, confirming the temple votives were sacrificed for the walls.`,
  },
  {
    id: 'decree_seize_priestly_granaries',
    priority: 82,
    predicate: (s) =>
      s.enactedDecreeIds.includes('seize_priestly_granaries') ||
      s.enactedDecreeIds.includes('temple_grain_tithe'),
    render: () =>
      `Priestly Granary Tallies: Broken temple clay locks and emergency barley ration dockets prove the crown requisitioned sacred seed-reserves to stave off winter famine.`,
  },
  {
    id: 'decree_conscript_scribes',
    priority: 76,
    predicate: (s) =>
      s.enactedDecreeIds.includes('conscript_scribes') ||
      s.enactedDecreeIds.includes('conscript_junior_scribes'),
    render: () =>
      `Stylus to Spear: Junior archive apprentices vanish from the scribal colophons mid-reign, their names reappearing on coastal watchtower roster ostraca.`,
  },
  {
    id: 'decree_seize_foreign_hulls',
    priority: 72,
    predicate: (s) => s.enactedDecreeIds.includes('seize_foreign_hulls'),
    render: () =>
      `Impressed Merchant Hulls: Harbor mud yields half-burned anchors bearing foreign Cypriot and Aegean chisel-marks alongside royal requisition stamps.`,
  },
  {
    id: 'decree_strip_palace_cedars',
    priority: 71,
    predicate: (s) => s.enactedDecreeIds.includes('strip_palace_cedars'),
    render: () =>
      `Sawn Roof-Beams: Forensic timber analysis shows the grand throne hall’s cedar beams were unbolted and hauled down to the outer gatehouse and shipyards.`,
  },
  {
    id: 'decree_abandon_outer_hamlets',
    priority: 70,
    predicate: (s) => s.enactedDecreeIds.includes('abandon_outer_hamlets'),
    render: () =>
      `Depopulated Hinterland: Survey trenches outside the citadel show outer farming hamlets were evacuated in orderly fashion—doors barred, tools carried inside the inner walls.`,
  },
  {
    id: 'decree_royal_silver_debasing',
    priority: 74,
    predicate: (s) => s.enactedDecreeIds.includes('royal_silver_debasing'),
    render: () =>
      `Debased Treasury Hoard: Metallurgical assays on late-reign hacksilber pouches reveal up to a quarter lead-copper adulteration beneath thin royal silver stamps.`,
  },
  {
    id: 'decree_commission_archive_copies',
    priority: 73,
    predicate: (s) => s.enactedDecreeIds.includes('commission_archive_copies'),
    render: () =>
      `Twin Kiln Deposits: Two nearly identical sets of treaty tablets lay buried across separate courtyards—deliberate disaster-proofing by a foresighted palace.`,
  },
  {
    id: 'decree_evacuate_civilian_skiffs',
    priority: 69,
    predicate: (s) => s.enactedDecreeIds.includes('evacuate_civilian_skiffs'),
    render: () =>
      `Empty Slipway Rings: Bronze mooring rings along the secondary jetty stand polished smooth, marking hasty civilian departures during the crisis years.`,
  },
  {
    id: 'decree_charcoal_coppicing_corvee',
    priority: 68,
    predicate: (s) => s.enactedDecreeIds.includes('charcoal_coppicing_corvee'),
    render: () =>
      `Hillside Ash Pits: Pollen cores record sudden waves of oak charcoal pits replacing olive pollen—evidence of forced fuel levies to keep the kilns roaring.`,
  },
  {
    id: 'decree_frontier_federate_charter',
    priority: 75,
    predicate: (s) => s.enactedDecreeIds.includes('frontier_federate_charter'),
    render: () =>
      `Dual-Script Boundary Stones: Frontier stelae bear both palace seals and unfamiliar Aegean warrior emblems granting arable land for shield-service.`,
  },
  {
    id: 'decree_scorch_outer_granaries',
    priority: 77,
    predicate: (s) => s.enactedDecreeIds.includes('scorch_outer_granaries'),
    render: () =>
      `Deliberate Burn Layer: Suburbs beyond the ditch show clean carbonized barley heaps—intentionally torched so advancing raiders would starve outside the wall.`,
  },
  {
    id: 'decree_auction_royal_heirlooms',
    priority: 72,
    predicate: (s) => s.enactedDecreeIds.includes('auction_royal_heirlooms'),
    render: () =>
      `Scattered Palace Gold: Lapis seals and ivory inlays bearing the royal name later surface in private merchant houses—sold to buy emergency grain and arms.`,
  },
  {
    id: 'decree_emergency_barge_impressment',
    priority: 67,
    predicate: (s) => s.enactedDecreeIds.includes('emergency_barge_impressment'),
    render: () =>
      `Rebuilt River Barges: Pitch-patched hulls discovered in silt beds bear hasty military rowing benches nailed over ordinary merchant grain-holds.`,
  },
  {
    id: 'decree_hearth_charcoal_levy',
    priority: 66,
    predicate: (s) => s.enactedDecreeIds.includes('hearth_charcoal_levy'),
    render: () =>
      `Cold Domestic Hearths: Lower-town kitchens show unusually sparse winter ash—proof that families surrendered firewood for the royal smelting furnaces.`,
  },
  {
    id: 'decree_royal_scribe_sanctuary',
    priority: 74,
    predicate: (s) => s.enactedDecreeIds.includes('royal_scribe_sanctuary'),
    render: () =>
      `Foreign Handwriting Clusters: Three distinct regional cuneiform dialects appear side-by-side in the scriptorium floor, showing exiled scribes were sheltered inside.`,
  },
  // All 12 Kingdom Signature Decrees
  {
    id: 'sig_ugarit_brokerage',
    priority: 78,
    predicate: (s) => s.enactedDecreeIds.includes('ugarit_crossroads_brokerage'),
    render: () =>
      `Crossroads Balance Weights: Standard Hittite, Egyptian, and Cypriot stone weights sit grouped on one counter—proof Ugarit brokered neutral metal deals amid war.`,
  },
  {
    id: 'sig_ugarit_baal_storm_vow',
    priority: 86,
    predicate: (s) => s.enactedDecreeIds.includes('ugarit_baal_storm_vow'),
    render: () =>
      `Votive Anchor Wall of Baal: Seventeen limestone ship-anchors consecrated to the Storm God lie stacked inside the temple precinct as an emergency pledge of deliverance.`,
  },
  {
    id: 'sig_ugarit_archive_kiln_sealing',
    priority: 83,
    predicate: (s) => s.enactedDecreeIds.includes('ugarit_archive_kiln_sealing'),
    render: () =>
      `Sealed Oven Vault: Excavators broke open a bricked-up kiln doorway in 1929 to find intact clay dispatches arranged neatly in their final baskets.`,
  },
  {
    id: 'sig_hattusa_prune_vassals',
    priority: 79,
    predicate: (s) => s.enactedDecreeIds.includes('hattusa_prune_vassals'),
    render: () =>
      `Canceled Vassal Oaths: Broken seal-bullae from abandoned western frontier outposts confirm Hattusa pulled its chariots inward to guard the plateau heartland.`,
  },
  {
    id: 'sig_hattusa_chalybian_monopoly',
    priority: 84,
    predicate: (s) => s.enactedDecreeIds.includes('hattusa_chalybian_monopoly'),
    render: () =>
      `Black-Ore Ingot Stash: High-carbon iron blooms stamped with the royal lightning-mark lie cached behind double-bolted citadel foundry doors.`,
  },
  {
    id: 'sig_hattusa_lion_gate_corvee',
    priority: 80,
    predicate: (s) => s.enactedDecreeIds.includes('hattusa_lion_gate_corvee'),
    render: () =>
      `Cyclopean Emergency Buttresses: Rough-dressed rubble braces packed behind the Lion Gate testify to round-the-clock corvee masonry under siege threat.`,
  },
  {
    id: 'sig_egypt_nile_delta_ambush',
    priority: 79,
    predicate: (s) => s.enactedDecreeIds.includes('egypt_nile_delta_ambush'),
    render: () =>
      `Silt-Buried Grappling Hooks: Twisted bronze hooks and scorched reed arrows along the Delta mouth mark where invading longships ran into a lethal river trap.`,
  },
  {
    id: 'sig_egypt_karnak_treasury_loan',
    priority: 81,
    predicate: (s) => s.enactedDecreeIds.includes('egypt_karnak_treasury_loan'),
    render: () =>
      `Karnak Loan Papyrus: Temple scribes logged extraordinary bullion transfers from Amun’s inner treasury to keep northern frontier garrisons fed and paid.`,
  },
  {
    id: 'sig_egypt_medjay_desert_levy',
    priority: 78,
    predicate: (s) => s.enactedDecreeIds.includes('egypt_medjay_desert_levy'),
    render: () =>
      `Medjay Patrol Ostraca: Desert way-station shards record swift Nubian scout columns guarding caravan wells from opportunists along the Sinai track.`,
  },
  {
    id: 'sig_alashiya_copper_embargo',
    priority: 79,
    predicate: (s) => s.enactedDecreeIds.includes('alashiya_copper_embargo'),
    render: () =>
      `Embargoed Oxhide Stacks: Unshipped copper hides bearing canceled export tags fill the island customs storehouse, proving metal was withheld for survival grain.`,
  },
  {
    id: 'sig_alashiya_ingot_god_mint',
    priority: 82,
    predicate: (s) => s.enactedDecreeIds.includes('alashiya_ingot_god_mint'),
    render: () =>
      `Bronze Ingot-God Sanctuary: Newly cast miniature copper ingots stamped with horned warrior figures confirm religious vows backed the island’s late silver credit.`,
  },
  {
    id: 'sig_alashiya_enkomi_iron_charter',
    priority: 83,
    predicate: (s) => s.enactedDecreeIds.includes('alashiya_enkomi_iron_charter'),
    render: () =>
      `Enkomi Bi-Metallic Knives: Bronze-riveted iron daggers emerge from the late workshop layer—direct evidence island smiths fused immigrant and Cypriot craft.`,
  },
  // Drop 2 Story Chain Narrative Flags
  {
    id: 'flag_seed_vault_preserved',
    priority: 88,
    predicate: (s) => s.narrativeFlags.includes('seed_vault_preserved'),
    render: () =>
      `Preserved Seed-Vault Jar: Carbonized emmer and barley sealed cleanly in beeswax jars reveal the crown defended future harvests even during peak hunger.`,
  },
  {
    id: 'flag_seed_vault_raided',
    priority: 80,
    predicate: (s) => s.narrativeFlags.includes('seed_vault_raided'),
    render: () =>
      `Empty Seed Silo: The great stone seed-vault stood swept bare to the plaster floor—sacrificed in one desperate winter to feed a riotous town.`,
  },
  {
    id: 'flag_mycenae_scribe_housed',
    priority: 77,
    predicate: (s) => s.narrativeFlags.includes('mycenae_scribe_housed'),
    render: () =>
      `Linear-B Clay Fragment: A lone western palace tablet discovered far from Greece proves an exiled Mycenaean clerk spent his final years sheltered here.`,
  },
  {
    id: 'flag_sherden_boy_raised',
    priority: 76,
    predicate: (s) => s.narrativeFlags.includes('sherden_boy_raised'),
    render: () =>
      `Horned Helmet Heirloom: A child-sized Sherden leather crest preserved beside a royal tutor’s bench hints at a hostage raised into bridge-building loyalty.`,
  },
  {
    id: 'flag_sherden_clan_sworn',
    priority: 78,
    predicate: (s) => s.narrativeFlags.includes('sherden_clan_sworn'),
    render: () =>
      `Sherden Guard Barracks: Distinct horned-helm cheekpieces lie inside the palace gatehouse—proof fierce northern raiders swore oath as crown bodyguards.`,
  },
  {
    id: 'flag_plague_ship_burned',
    priority: 79,
    predicate: (s) => s.narrativeFlags.includes('plague_ship_burned'),
    render: () =>
      `Quarantine Ash Shoal: Charred keel ribs still lie outside the harbor bar where a fever-struck merchant vessel was put to the torch before landing.`,
  },
  {
    id: 'flag_iron_cult_sanctuary',
    priority: 80,
    predicate: (s) =>
      s.narrativeFlags.includes('iron_cult_sanctuary') ||
      s.narrativeFlags.includes('iron_cult_sworn'),
    render: () =>
      `Sacred Anvil Shrine: Ritual iron tongs buried beneath hearth-ash show smiths fused bloomery secrecy with sworn sanctuary guilds inside the walls.`,
  },
  {
    id: 'flag_tin_thief_exposed',
    priority: 74,
    predicate: (s) => s.narrativeFlags.includes('tin_thief_exposed'),
    render: () =>
      `Public Scales Judgment: A bronze plaque nailed beside the customs house warns smugglers of confiscated tin ingots and royal justice.`,
  },
  {
    id: 'flag_egypt_architect_kept',
    priority: 77,
    predicate: (s) => s.narrativeFlags.includes('egypt_architect_kept'),
    render: () =>
      `Egyptian Cornice Molding: Unexpected lotus-shaped cistern arches inside the fortress reflect the hand of a fleeing Nilotic master builder.`,
  },
  {
    id: 'flag_oxhide_wreck_salvaged',
    priority: 75,
    predicate: (s) => s.narrativeFlags.includes('oxhide_wreck_salvaged'),
    render: () =>
      `Diving-Recovered Ingots: Barnacle-crusted copper slabs stacked in the foundry courtyard testify to daring winter salvage off the reef.`,
  },
  {
    id: 'flag_ashkelon_prophet_patron',
    priority: 75,
    predicate: (s) => s.narrativeFlags.includes('ashkelon_prophet_patron'),
    render: () =>
      `Ashkelon Oracle Shards: Written prophecies warning of fire and seven hungry years circulated openly with the royal seal of tolerance.`,
  },
  {
    id: 'flag_pylos_charts_kept',
    priority: 76,
    predicate: (s) => s.narrativeFlags.includes('pylos_charts_kept'),
    render: () =>
      `Stolen Coastal Soundings: Ink-annotated reef charts preserved in the archive guided merchants safely through western Aegean straits.`,
  },
  {
    id: 'flag_harbor_chain_trap_sprung',
    priority: 81,
    predicate: (s) => s.narrativeFlags.includes('harbor_chain_trap_sprung'),
    render: () =>
      `Twisted Sea-Chain Links: Heavy bronze boom-chains dredged from the silted harbor mouth still carry splintered enemy cedar wedged inside their rings.`,
  },
  {
    id: 'flag_refugee_camp_turned_away',
    priority: 77,
    predicate: (s) => s.narrativeFlags.includes('refugee_camp_turned_away'),
    render: () =>
      `Barred Outer Camp: Cold fire-rings and broken pottery just outside the outer ditch mark where displaced families traded their last bronze for water before marching on.`,
  },
  {
    id: 'flag_archive_tablet_scraped',
    priority: 87,
    predicate: (s) =>
      s.narrativeFlags.includes('archive_tablet_scraped') ||
      s.firedTablets.some((t) => t.revisionMode === 'scraped'),
    render: () =>
      `Raking-Light Erasures: Beneath a harsh lamp angle, curators spotted bronze-stylus gouge grooves across baked palace tablets where shameful defeats were hastily smoothed away.`,
  },
  {
    id: 'flag_archive_tablet_propaganda',
    priority: 87,
    predicate: (s) =>
      s.narrativeFlags.includes('archive_tablet_propaganda') ||
      s.firedTablets.some((t) => t.revisionMode === 'propaganda'),
    render: () =>
      `Gilded Boast Formula: Late-reign royal inscriptions switch abruptly to sweeping triumph hymns—far grander than the charred arrow-debris unearthed in the same courtyard.`,
  },
  {
    id: 'flag_forgery_exposed',
    priority: 86,
    predicate: (s) =>
      s.narrativeFlags.includes('forgery_exposed') || (s.diplomacy?.forgeriesExposed ?? 0) > 0,
    render: () =>
      `The Counterfeit Cylinder: Curators discovered a duplicate hematite seal carved slightly askew—proof the palace stamped forged foreign dispatches to misdirect rivals.`,
  },
  {
    id: 'flag_royal_marriage_pact',
    priority: 84,
    predicate: (s) =>
      s.narrativeFlags.includes('royal_marriage_pact') || Boolean(s.diplomacy?.royalMarriageNode),
    render: () =>
      `Bridal Dowry Tablets: Inventory lists of lapis beads, linen robes, and diplomatic rings reveal a desperate dynastic marriage sealed beneath falling walls.`,
  },
  {
    id: 'flag_alphabet_reformed',
    priority: 95,
    predicate: (s) =>
      s.narrativeFlags.includes('alphabet_reformed') || s.writingScript === 'alphabet',
    render: () =>
      `Cradle of the Alphabet: Excavation revealed sleek 22-letter coastal script replacing 600-sign cuneiform—preserved verbatim as humanity’s earliest alphabetic archive.`,
  },
  {
    id: 'flag_solar_eclipse_endured',
    priority: 83,
    predicate: (s) => s.narrativeFlags.includes('solar_eclipse_endured'),
    render: () =>
      `The Darkened Sun Tablet: An astronomical note records the noon sky turning to bronze, paired with royal decrees holding the terrified city calm.`,
  },
  {
    id: 'flag_ghost_dynasty_echo',
    priority: 82,
    predicate: (s) => (s.ghostEchoes?.length ?? 0) > 0,
    render: (s) =>
      `Inherited Seal Echo: Stratigraphy shows trade goods stamped with the seal of an older fallen court (${s.ghostEchoes![0]!.ruler}), linking successive reigns across the ash.`,
  },
  {
    id: 'flag_exiled_king_sanctuary',
    priority: 85,
    predicate: (s) => s.narrativeFlags.includes('exiled_king_sanctuary'),
    render: () =>
      `Sanctuary of Two Kings: Double royal signet rings found in the guest wing attest that a displaced rival monarch sheltered beneath this palace roof.`,
  },
  {
    id: 'flag_exiled_king_ransomed',
    priority: 84,
    predicate: (s) => s.narrativeFlags.includes('exiled_king_ransomed'),
    render: () =>
      `The Ransomed Crown: A terse treaty receipt documents a fugitive king traded back across the sea for one quiet season.`,
  },
  {
    id: 'flag_smuggler_cove_ledgers',
    priority: 86,
    predicate: (s) =>
      s.narrativeFlags.includes('smuggler_cove_ledgers') ||
      (s.smugglersCove?.harborCorruption ?? 0) >= 25,
    render: () =>
      `Smuggler’s Cove Tallies: Stashed beneath false floor tiles near the outer jetty lay ciphered oil and tin receipts bypassing royal customs.`,
  },
  // Districts, refugees, federates, ministers, Iron Rebirth & literacy
  {
    id: 'refugees_quarter',
    priority: 81,
    predicate: (s) => s.refugeesSaved >= 100,
    render: (s, kingdomName) =>
      `Foreign Quarters: Over ${s.refugeesSaved} displaced families left Aegean and Anatolian loom-weights in the lower town, proving ${kingdomName} opened its gates when others barred theirs.`,
  },
  {
    id: 'settled_federates_horizon',
    priority: 79,
    predicate: (s) => s.settledFederates >= 1,
    render: (s) =>
      `Federate Villages: ${s.settledFederates} new coastal enclaves yield mixed Canaanite and monochrome Aegean pottery—evidence of permanent diplomatic synthesis.`,
  },
  {
    id: 'cannibalized_districts',
    priority: 73,
    predicate: (s) =>
      Object.values(s.districts).some((d) => d.status === 'cannibalized' || d.status === 'ruined'),
    render: (s) => {
      const lost = Object.values(s.districts)
        .filter((d) => d.status === 'cannibalized' || d.status === 'ruined')
        .map((d) => d.name);
      return `Stripped Palace Quarters: Archaeology confirms ${lost.join(', ')} was systematically dismantled for emergency stone, timber, and bronze salvage.`;
    },
  },
  {
    id: 'exiled_ministers',
    priority: 72,
    predicate: (s) => Object.values(s.ministers).some((m) => m.status === 'exiled'),
    render: (s) => {
      const exiled = Object.values(s.ministers)
        .filter((m) => m.status === 'exiled')
        .map((m) => m.title);
      return `Chiseled-Out Cartouches: Defaced chair plaques belonging to ${exiled.join(', ')} mark bitter throne-room purges during the crisis years.`;
    },
  },
  {
    id: 'iron_rebirth_alphabet',
    priority: 85,
    predicate: (s) => s.rebirthProjectsCompleted.includes('alphabet_revival'),
    render: () =>
      `Phoenician Transition Layer: Heavy cuneiform wedges give way abruptly to flowing twenty-two-letter alphabetic inscriptions painted cleanly on sherds.`,
  },
  {
    id: 'iron_rebirth_league',
    priority: 84,
    predicate: (s) => s.rebirthProjectsCompleted.includes('iron_trade_league'),
    render: () =>
      `Iron Age Maritime League: Standardized harbor amphorae stamped across four independent ports prove free merchant cities replaced dead bronze empires.`,
  },
  {
    id: 'literacy_preservation_status',
    priority: 65,
    predicate: () => true,
    render: (s, _k, _r, archiveIntegrity) =>
      s.pillars.literacy.tier <= 2
        ? `Calcined Archive Warning: Because the scribal corps eroded to Tier ${s.pillars.literacy.tier}, ${100 - archiveIntegrity}% of recovered tablets show heat-fractures and missing lines.`
        : `Master Scribal Preservation: High-tier archivists maintained the royal oven cleanly—${archiveIntegrity}% of fired tablets emerged legible three millennia later.`,
  },
];

export function buildAlternateMythQuotes(tablet: FiredTabletRecord): {
  honest: string;
  censored: string;
  mythic: string;
} {
  const honest = tablet.quote.trim();
  const shortCore = honest
    .replace(/[.!?]+$/, '')
    .split(/\s+/)
    .slice(0, 10)
    .join(' ');

  return {
    honest,
    censored: `By royal decree, the public ledger records only that the crown acted firmly regarding "${tablet.headline}" — further margin notes remain sealed.`,
    mythic: `Three centuries later, hearth-bards sang that ${shortCore} — until storm-gods bowed before the unbroken kiln.`,
  };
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

  // Dynamic 3,000-year archaeological findings ranked by relevance (up to 6 notes)
  const archaeologistNotes = EPILOGUE_STRATUM_CATALOG.filter((entry) => entry.predicate(state))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 6)
    .map((entry) => entry.render(state, kingdom.name, kingdom.ruler, archiveIntegrity));

  const scrapedCount = state.firedTablets.filter((t) => t.revisionMode === 'scraped').length;
  const propagandaCount = state.firedTablets.filter((t) => t.revisionMode === 'propaganda').length;
  const totalCount = Math.max(1, state.firedTablets.length);
  const truthCount = state.firedTablets.length - scrapedCount - propagandaCount;
  const truthRatio = Number((Math.max(0, truthCount) / totalCount).toFixed(2));
  const fallenRivals = Object.values(state.nodes).filter(
    (n) => !n.isPlayer && n.status === 'fallen',
  ).length;

  const museumVerdict: NonNullable<EpilogueReport['museumVerdict']> =
    propagandaCount >= 2 && (propagandaCount >= scrapedCount || fallenRivals >= 2)
      ? {
          id: 'imperial_myth',
          title: 'The Myth of the Undefeated King',
          stampLabel: 'IMPERIAL MYTH',
          summary:
            fallenRivals >= 2
              ? `With ${fallenRivals} rival archives turned to ash, modern textbooks largely accepted ${kingdom.ruler}’s gilded boasts—remembering a desperate siege as a golden imperial age.`
              : `${kingdom.ruler}’s scribes gilded ${propagandaCount} tablets into sweeping triumph hymns, casting an enduring legend over the ruins.`,
          truthRatio,
          scrapedCount,
          propagandaCount,
        }
      : scrapedCount >= 2 || truthRatio < 0.75
        ? {
            id: 'gouged_archive',
            title: 'The Gouged Archive',
            stampLabel: 'EVIDENCE OF CENSORSHIP',
            summary: `Under raking light, 1929 excavators uncovered ${scrapedCount} physically scraped clay erasures and ${propagandaCount} rewritten boasts—exposing royal cover-ups beside the ash horizon.`,
            truthRatio,
            scrapedCount,
            propagandaCount,
          }
        : {
            id: 'honest_archive',
            title: 'The Honest Archive',
            stampLabel: 'VERIFIED ARCHIVE',
            summary: `With ${Math.round(truthRatio * 100)}% of baked tablets left unedited, ${kingdom.name}’s kiln became the Rosetta Stone of the Bronze Age Collapse—trusted verbatim three millennia later.`,
            truthRatio,
            scrapedCount,
            propagandaCount,
          };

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
    archaeologistNotes,
    museumVerdict,
  };
}
