import { pick, type PrngState } from '../prng.js';
import type { CrisisEvent, KingdomId, NodeId, Season } from '../types.js';

export interface CrisisVariantContext {
  groupName?: string;
  waveKind?: 'fleet' | 'ox_cart';
  origin?: string;
  homeNodeName: string;
  severity: number;
  forecastDefense: number;
  kingdomId: KingdomId;
  ambushNote?: string;
  ministerName?: string;
  ministerTitle?: string;
}

export interface CrisisVariantTemplate {
  id: string;
  kingdomPreferred?: KingdomId;
  title: (ctx: CrisisVariantContext) => string;
  description: (ctx: CrisisVariantContext) => string;
}

export const CRISIS_VARIANTS: Record<CrisisEvent['kind'], readonly CrisisVariantTemplate[]> = {
  sea_peoples_raid: [
    {
      id: 'raid_dawn_fog',
      title: (ctx) => `${ctx.groupName ?? 'Raider'} Dawn Fog Landing`,
      description: (ctx) =>
        `Out of silver sea-mist, silent ${ctx.groupName ?? 'Sea Peoples'} ${ctx.waveKind === 'fleet' ? 'oars' : 'wagons'} (${ctx.severity} strength${ctx.kingdomId === 'egypt' ? ', incl. Libyan two-front pressure' : ''}) from ${ctx.origin ?? 'the western sea'} close on ${ctx.homeNodeName}. Your Home Defense stands at ${ctx.forecastDefense}.${ctx.ambushNote ?? ''} Choose your tactical stance.`,
    },
    {
      id: 'raid_iron_shield_wall',
      title: (ctx) => `The ${ctx.groupName ?? 'Sherden'} Shield-Wall`,
      description: (ctx) =>
        `Horned helmets and riveted bronze-and-iron round shields (${ctx.severity} strength${ctx.kingdomId === 'egypt' ? ', incl. Libyan two-front pressure' : ''}) form a tight line beneath the quay of ${ctx.homeNodeName}, marching from ${ctx.origin ?? 'the outer straits'}. Home Defense stands at ${ctx.forecastDefense}.${ctx.ambushNote ?? ''} Answer their horn before the outer gate buckles.`,
    },
    {
      id: 'raid_migration_wagons',
      title: (ctx) => `${ctx.groupName ?? 'Peleset'} Migration Column`,
      description: (ctx) =>
        `Ox-carts heaped with women, hearth-pots, and bronze spears (${ctx.severity} strength${ctx.kingdomId === 'egypt' ? ', incl. Libyan two-front pressure' : ''}) roll out of ${ctx.origin ?? 'the northern hills'} toward ${ctx.homeNodeName}. They come not to raid and vanish, but to stay. Home Defense: ${ctx.forecastDefense}.${ctx.ambushNote ?? ''} Decide their fate.`,
    },
    {
      id: 'raid_harbor_blockade',
      title: (ctx) => `${ctx.groupName ?? 'Tjeker'} Harbor Blockade`,
      description: (ctx) =>
        `Black-hulled galleys from ${ctx.origin ?? 'the Aegean rim'} (${ctx.severity} strength${ctx.kingdomId === 'egypt' ? ', incl. Libyan two-front pressure' : ''}) lash prow-to-stern across the bay of ${ctx.homeNodeName}, starving the anchorage of copper and grain. Home Defense: ${ctx.forecastDefense}.${ctx.ambushNote ?? ''} Break the ring or bargain.`,
    },
    {
      id: 'raid_fire_ships',
      title: (ctx) => `Fire-Ships in the Anchorage`,
      description: (ctx) =>
        `Under a pitch-dark sky, ${ctx.groupName ?? 'raider'} crews (${ctx.severity} strength${ctx.kingdomId === 'egypt' ? ', incl. Libyan two-front pressure' : ''}) from ${ctx.origin ?? 'the open sea'} loose pitch-soaked skiffs into the docks of ${ctx.homeNodeName}. Sparks rain over the cedar warehouses. Home Defense: ${ctx.forecastDefense}.${ctx.ambushNote ?? ''} Command the harbor watch.`,
    },
  ],

  earthquake: [
    {
      id: 'quake_great_wall_shear',
      title: () => 'The Great Wall Shear',
      description: () =>
        'A thunderous roar rolls straight up through the limestone bedrock. Dressed ashlar blocks split along the western curtain wall, throwing watchmen to their knees while dust swallows the royal kiln.',
    },
    {
      id: 'quake_royal_granary',
      title: () => 'Collapse of the Royal Granary',
      description: () =>
        'Two violent jolts buckle the vaulted ceilings of the palace storehouse. Sealed barley pithoi shatter across the flagstones as trembling scribes scramble to rescue stacked wet clay.',
    },
    {
      id: 'quake_harbor_breakwater',
      title: () => 'Shattered Harbor Breakwater',
      description: () =>
        'The seafloor heaves beneath the quay, dragging stone bollards into foaming black water and tipping moored barges on their beams. Aftershocks hammer the citadel arches without pause.',
    },
    {
      id: 'quake_midnight_aftershock',
      title: () => 'Midnight Aftershock Panic',
      description: () =>
        'Torches tumble across sleeping quarters as the third tremor in a month rattles the palace timbers. Terrified citizens flood the courtyard begging the crown to save walls, bread, or the sacred archive.',
    },
    {
      id: 'quake_aqueduct_cisterns',
      title: () => 'Fractured Cisterns & Kiln Floor',
      description: () =>
        'A jagged fissure tears beneath the royal courtyard, draining half the rain cistern and tilting the baking oven walls. Every mason can mend only one ruin before nightfall.',
    },
  ],

  drought_spike: [
    {
      id: 'drought_locust_cloud',
      title: () => 'Locust Cloud From the Steppe',
      description: () =>
        'A bronze-colored haze blots out the afternoon sun. Millions of locusts drop across the terraced barley, stripping green stalks to white stubble while frantic stewards shout for emergency rations.',
    },
    {
      id: 'drought_failed_rains',
      title: () => 'The Failed Spring Rains',
      description: () =>
        'Not a single storm cloud crossed the western hills this season. Cistern steps stand bone-dry, plowing oxen collapse in dust furrows, and villagers crowd the lower gate with empty clay bowls.',
    },
    {
      id: 'drought_barley_blight',
      title: () => 'Blight in the Royal Barley',
      description: () =>
        'Rust-red rot creeps through the damp corner of the palace granary even as the fields crack beneath a scorching wind. Stewards urge swift rationing before winter famine turns the streets restless.',
    },
    {
      id: 'drought_saltwater_intrusion',
      title: () => 'Brackish Wells & Low Flood',
      description: () =>
        'Shrinking river channels draw bitter sea-salt inland, ruining low-lying orchards and forcing households to beg for fresh water from the royal hilltop cisterns.',
    },
    {
      id: 'drought_bread_riots',
      title: () => 'Bread Riots at the Palace Gate',
      description: () =>
        'Thin harvest yields double the market price of barley overnight. Angry bakers and dockhands bang copper pots against the bronze inner gate demanding that the crown unlock its private reserves.',
    },
  ],

  labor_strike: [
    {
      id: 'strike_deir_el_medina',
      kingdomPreferred: 'egypt',
      title: () => 'Deir el-Medina Tomb-Builders’ Strike',
      description: () =>
        '“We are hungry!” cry the royal necropolis artisans at the village gates. Months of late grain and silver rations have halted royal works and emboldened temple scribes to protest.',
    },
    {
      id: 'strike_harbor_chain',
      title: () => 'Harbor Dockworkers’ Chain-Drop',
      description: () =>
        'Oarsmen and quay haulers drop the heavy bronze harbor chain across the slipway and refuse to unload copper ingots until their overdue barley arrears are weighed fairly in front of witnesses.',
    },
    {
      id: 'strike_foundry_bellows',
      title: () => 'Foundry Bellows Walkout',
      description: () =>
        'Soot-stained bronzesmiths extinguish the palace crucibles at midday, protesting cut oil rations and splintered bronze tools. Without their bellows, no armor or arrowheads leave the yard.',
    },
    {
      id: 'strike_wheelwrights',
      title: () => 'Chariot Wheelwrights’ Demand',
      description: () =>
        'Master carpenters lock the cedar shed doors and lay down their bronze adzes. Cracked chariot spokes pile up unmended while the guild demands silver coin instead of clipped palace tallies.',
    },
    {
      id: 'strike_scribes_ink',
      title: () => 'Royal Scribes’ Stylus-Strike',
      description: () =>
        'Junior archivists stack blank wet clay outside the throne room and refuse to press a single inventory seal until their temple grain stipends match the garrison’s rations.',
    },
  ],

  palace_conspiracy: [
    {
      id: 'plot_royal_cup',
      title: (ctx) =>
        ctx.ministerName ? `Poison in the Cup of ${ctx.ministerName}` : 'Poison in the Royal Cup',
      description: (ctx) =>
        ctx.ministerName
          ? `A trembling cupbearer confesses that ${ctx.ministerName}, your disaffected ${ctx.ministerTitle}, paid silver to slip bitter nightshade into the evening wine. Act before the court fractures.`
          : 'A trembling cupbearer confesses that rival nobles paid silver to slip nightshade into the royal wine. Armed factions gather outside the throne room awaiting your move.',
    },
    {
      id: 'plot_bribed_captains',
      title: (ctx) =>
        ctx.ministerName
          ? `Gate Plot of ${ctx.ministerName}`
          : 'Bribed Gate Captains at Midnight',
      description: (ctx) =>
        ctx.ministerName
          ? `Watchmen intercept a wax-sealed shard proving ${ctx.ministerName} (${ctx.ministerTitle}) promised silver to leave the sea-gate barred only loosely when raiders arrive.`
          : 'Watchmen intercept a wax-sealed shard proving two outer gate captains took silver from foreign agents. Decisive action is needed before dusk.',
    },
    {
      id: 'plot_forged_abdication',
      title: (ctx) =>
        ctx.ministerName
          ? `Forged Decree of ${ctx.ministerName}`
          : 'The Forged Abdication Decree',
      description: (ctx) =>
        ctx.ministerName
          ? `A counterfeit clay tablet circulates among the temple priests claiming you yielded the seal to ${ctx.ministerName}. Silence the whisper before the garrison chooses sides.`
          : 'A counterfeit clay tablet circulates among temple elders declaring the throne vacant. Angry nobles press into the courtyard demanding proof of your mandate.',
    },
    {
      id: 'plot_harem_whispers',
      title: (ctx) =>
        ctx.ministerName ? `Conspiracy of ${ctx.ministerName}` : 'Whispers in the Inner Courtyard',
      description: (ctx) =>
        ctx.ministerName
          ? `${ctx.ministerName}, your bitter ${ctx.ministerTitle}, has been caught meeting armed factions and foreign envoys behind the colonnade. Rule swiftly before the palace splits in two.`
          : 'Starving dockworkers and disillusioned courtiers whisper behind the inner colonnade, questioning your mandate as trade falters. Armed factions wait at the threshold.',
    },
    {
      id: 'plot_outer_watch_mutiny',
      title: (ctx) =>
        ctx.ministerName
          ? `Mutiny Backed by ${ctx.ministerName}`
          : 'Mutiny of the Outer Watch',
      description: (ctx) =>
        ctx.ministerName
          ? `Disgruntled spear-men rally behind ${ctx.ministerName} (${ctx.ministerTitle}), refusing to lower their standards until the crown grants amnesty or settles the quarrel in steel.`
          : 'Half the outer watch refuses to change guard, banging bronze shields against the stone lintels until the crown answers their grievances.',
    },
  ],
};

export const SEASONAL_WEATHER_CHRONICLES: Record<
  Season,
  { early: readonly string[]; deep: readonly string[] }
> = {
  spring: {
    early: [
      'Warm coastal rain swells the cisterns as merchant sails reappear off the headland.',
      'Swallows nest beneath the archive eaves; plow-oxen break the damp valley furrows.',
      'Cedar pollen drifts down from the mountains while copper hulls test the calm straits.',
      'Clear dawn skies carry the ring of bronze hammers across the sunlit quay.',
    ],
    deep: [
      'Pale, ash-streaked clouds hang over the hills where spring rains arrived too late.',
      'Cold winds blow from burnt western harbors; fewer merchant sails greet the thaw.',
      'Green shoots struggle through cracked ochre soil as watchmen scan the misty bay.',
      'Even the temple doves are restless; scribes dry wet clay beside low hearth fires.',
    ],
  },
  summer: {
    early: [
      'Steady north winds speed cargo hulls along the copper lanes under bright skies.',
      'Cicadas buzz across the olive terraces as royal barley ripens to pale gold.',
      'Heat shimmers off the limestone bastions; harbor scribes tally brisk silver duties.',
      'Evening embers glow soft beneath open windows while diplomacy flows freely.',
    ],
    deep: [
      'Blistering desert gusts dry the upper cisterns and bake the courtyard clay white.',
      'Haze hides the horizon; lookout lamps burn early against silent raider sails.',
      'Dust devils twist through empty market stalls as water-bearers double their shifts.',
      'The sun hangs copper-red above scorched orchards; couriers arrive parched and grim.',
    ],
  },
  harvest: {
    early: [
      'Threshing sledges turn golden grain as ox-hide copper wagons rumble down the road.',
      'Priests weigh fresh barley tributes beneath garlands of late cedar boughs.',
      'Full amphorae line the cool vault walls, steady against the coming winter storms.',
      'Brother-kings exchange warm greeting tablets as autumn convoys beat the gales.',
    ],
    deep: [
      'Sparse sheaves fill barely half the royal threshing floor; rationing tallies multiply.',
      'Smoke rises from distant border hamlets as frantic carters race toward the gate.',
      'Temple overseers seal cracked pithoi under armed watch while whispers sweep the quay.',
      'Late thunder rattles the dry hills, promising little water and harsh winter seas.',
    ],
  },
  winter: {
    early: [
      'Sea lanes close beneath whitecaps while royal scribes audit the year’s baked clay.',
      'Frost dusts the northern passes; hearth smoke curls warmly above the archive hall.',
      'Galleys rest upright in dry-docks as armorers oil bronze spearheads for spring.',
      'Quiet snow-fed lamps light the palace chambers while ministers debate next year’s grain.',
    ],
    deep: [
      'Bitter gales trap desperate ships inside the bay; firewood dwindles by the hour.',
      'Frozen silence grips the mountain roads while hungry families huddle beneath the walls.',
      'Storm waves batter the outer breakwater, echoing the trembling of distant thrones.',
      'Ash and sleet stain the stone steps as the royal oven burns through the darkest night.',
    ],
  },
};

export const NEIGHBOR_STATUS_CHRONICLES: Record<
  NodeId,
  {
    strained: string;
    besieged: string;
    fallen: string;
    fallenTabletQuote: string;
  }
> = {
  ugarit: {
    strained: 'Harbor dispatches warn that piracy and grain costs have shaken the docks of Ugarit.',
    besieged: 'Watch-fires blaze along Mount Casius—Ugarit holds its inner citadel against mounting raiders.',
    fallen: 'KINGDOM FALLEN: Ugarit has burned! Its harbor beacons go dark across the Syrian sea.',
    fallenTabletQuote: 'Smoke hung over Ras Shamra for three days; the great trading crossroads of the coast is ash.',
  },
  hattusa: {
    strained: 'Caravan runners report severe drought and restless hill-clans straining Great King Suppiluliuma II at Hattusa.',
    besieged: 'Hittite dispatches grow frantic—rebellions and famine press right up to the Lion Gate of Hattusa.',
    fallen: 'KINGDOM FALLEN: Hattusa has burned! The mighty mountain citadel of the Hittites has fallen silent.',
    fallenTabletQuote: 'No seal came from the Lion Gate this season; rumors say the royal archive lies buried in charred stone.',
  },
  carchemish: {
    strained: 'Euphrates barges arrive half-empty as desert raids strain the river fortresses of Carchemish.',
    besieged: 'Carchemish closes its bronze river-gates while desperate caravans crowd beneath its ramparts.',
    fallen: 'KINGDOM FALLEN: Carchemish has fallen! The great eastern gateway of tin and grain is lost.',
    fallenTabletQuote: 'The Euphrates ferrymen fled south crying that Carchemish burned beneath a storm of chariots.',
  },
  alashiya: {
    strained: 'Copper merchants whisper that corsair raids are bleeding the coastal smelters of Alashiya.',
    besieged: 'Black smoke rises above Enkomi’s furnaces—Alashiya fights desperately to guard its copper bays.',
    fallen: 'KINGDOM FALLEN: Alashiya has burned! The copper heart of the Mediterranean is choked with ash.',
    fallenTabletQuote: 'Refugee skiffs washed ashore from Cyprus bearing soot-stained ox-hide ingots and tales of fire.',
  },
  pi_ramesses: {
    strained: 'Delta scribes report unusually low Nile floods and western border skirmishes straining Pi-Ramesses.',
    besieged: 'Sea Peoples longships mass off the Nile mouths as Pharaoh rams cedar booms across the Delta.',
    fallen: 'KINGDOM FALLEN: Pi-Ramesses has fallen! Even the mighty granary of Egypt yields to the storm.',
    fallenTabletQuote: 'Unthinkable news arrived on torn papyrus—the golden Delta city stands empty under drifting ash.',
  },
  mycenae: {
    strained: 'Aegean captains tell of cracked palace walls and vanishing scribes across Mycenae and Pylos.',
    besieged: 'Final Linear B beacons flash from the Peloponnese—the citadels of Mycenae face total encirclement.',
    fallen: 'KINGDOM FALLEN: Mycenae & Pylos have burned! Its shattered fleets now drift eastward as desperate raiders.',
    fallenTabletQuote: 'The proud palatial halls of the west are rubble; only homeless ships remain on the Aegean wave.',
  },
  assyria: {
    strained: 'Eastern mule-drivers warn that drought and border raids disrupt Assur’s distant tin roads.',
    besieged: 'The eastern road trembles under armored raids; Assur pulls its legions back behind the Tigris.',
    fallen: 'KINGDOM FALLEN: Assur & the East Road have collapsed! The final inland artery snaps forever.',
    fallenTabletQuote: 'Silence descends beyond the Tigris; no more eastern tin caravans answer our royal seals.',
  },
};

export function pickCrisisVariant(
  prng: PrngState,
  kind: CrisisEvent['kind'],
  ctx: CrisisVariantContext,
): { title: string; description: string; prng: PrngState } {
  const pool = CRISIS_VARIANTS[kind];
  if (kind === 'labor_strike' && ctx.kingdomId === 'egypt') {
    const egyptPreferred = pool.filter((v) => v.kingdomPreferred === 'egypt');
    const [usePref, p1] = pick(prng, [true, true, false]);
    const [chosen, p2] = pick(p1, usePref && egyptPreferred.length > 0 ? egyptPreferred : pool);
    return {
      title: chosen.title(ctx),
      description: chosen.description(ctx),
      prng: p2,
    };
  }
  const eligible = pool.filter(
    (v) => !v.kingdomPreferred || v.kingdomPreferred === ctx.kingdomId,
  );
  const [chosen, nextPrng] = pick(prng, eligible.length > 0 ? eligible : pool);
  return {
    title: chosen.title(ctx),
    description: chosen.description(ctx),
    prng: nextPrng,
  };
}

export function pickSeasonalWeatherLine(
  prng: PrngState,
  season: Season,
  globalCollapseIndex: number,
): [string, PrngState] {
  const band = globalCollapseIndex >= 40 ? 'deep' : 'early';
  return pick(prng, SEASONAL_WEATHER_CHRONICLES[season][band]);
}

export function getNeighborTransitionChronicle(
  nodeId: NodeId,
  status: 'strained' | 'besieged' | 'fallen',
): { log: string; fallenTabletQuote: string } {
  const entry = NEIGHBOR_STATUS_CHRONICLES[nodeId];
  return {
    log: entry[status],
    fallenTabletQuote: entry.fallenTabletQuote,
  };
}
