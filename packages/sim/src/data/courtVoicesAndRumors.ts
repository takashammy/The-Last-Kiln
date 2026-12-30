import type { DispatchTemplate } from './dispatchesCore.js';
import type { MinisterId, MinisterStatus, Stockpile } from '../types.js';

export interface MinisterBarkBank {
  loyal: readonly string[];
  disgruntled: readonly string[];
  plotting: readonly string[];
  lowResource: readonly string[];
}

export const MINISTER_REACTIVE_BARKS: Record<MinisterId, MinisterBarkBank> = {
  archivist: {
    loyal: [
      'Every treaty is double-copied in red clay; ash cannot erase what we fire twice.',
      'The apprentices worked by tallow until cockcrow. Our ledgers balance to the last shekel.',
      'Seal it cleanly, Sovereign. Three thousand winters from now, strangers will still read your word.',
    ],
    disgruntled: [
      'My junior clerks are drilling with blunted spears instead of reeds. Who will check the grain math?',
      'Each pillar you tear down forgets a hundred treaties. Please let the kiln keep its voice.',
      'I have buried three older archives already. Do not ask me to watch the ink dry on yours.',
    ],
    plotting: [
      'Blank tablets wait in the cellar—unsigned by you, ready for whoever answers the gate.',
      'History remembers the scribe who survived, not the king who burned his own library.',
      'Certain merchants ask whether a palace without records still owns its harbor taxes.',
    ],
    lowResource: [
      'Without silver for tallow or timber for firing wood, wet clay crumbles back to mud.',
      'Our reed baskets stand empty and the oven cools. Even memory needs fuel, my lord.',
      'No ration barley reached the scriptorium this morning; my best copyists faint over the wet slabs.',
    ],
  },
  admiral: {
    loyal: [
      'Oars greased, pitch caulked, and lookout fires dry. Give the word and my captains clear the shoals.',
      'Two galleys slipped past the night fog with cedar to spare. The sea still bows to us.',
      'Our rowers sing the old reef-hymn at dawn. No raider steals this anchorage cheaply.',
    ],
    disgruntled: [
      'You expect my hulls to stop bronze-beaked raiders on splintered oars and half rations.',
      'My captains watch neighboring harbors burn while you cut the timber budget again.',
      'A fleet moored behind unpaid watchmen is only firewood waiting for a torch.',
    ],
    plotting: [
      'The western sea is wide, and a dozen merchant families would happily pay me to sail without your seal.',
      'Harbor pilots obey the man who pays their oar-bonus, not the voice on the high terrace.',
      'When the beacon goes dark tonight, do not assume it was the wind that snuffed it.',
    ],
    lowResource: [
      'Not a cedar plank left in the slipway to patch a stove-in hull before the squalls hit.',
      'My hulls drift on dry ballast—no timber for masts, no bronze for rams, no wind of mercy.',
      'The rowers chew dried lentils and salt spray. Hunger snaps oars faster than any storm.',
    ],
  },
  foundryman: {
    loyal: [
      'The bellows roar sweet and even tonight. Every ingot rings clear like a temple bell.',
      'My smiths poured clean bronze before sunrise and still had charcoal left to test the black ore.',
      'Give me good oak and steady ore, Sovereign, and I will hammer a new age out of ash.',
    ],
    disgruntled: [
      'You melt ancestors’ tripods today and complain my slag runs sour tomorrow. Give us clean tin.',
      'My apprentices blister their hands for stale barley while the scribes keep full lamps.',
      'Every time you raid the smithy roof beams, the kiln cools another degree toward ruin.',
    ],
    plotting: [
      'The armorers who forge the spearheads decide which faction holds the palace stairs at midnight.',
      'Keep starving the bloomery, and my hammers will remember the name of a wealthier patron.',
      'Black iron obeys heat, not royal titles. Remember who holds the tongs.',
    ],
    lowResource: [
      'Copper sits idle with no tin to marry it, and the furnaces choke on green wet twigs.',
      'Our crucibles have gone cold—without tin or charcoal, bronze is just a memory.',
      'I cannot forge shields from decrees! Bring me timber, copper, or a quiet grave.',
    ],
  },
  steward: {
    loyal: [
      'Granary locks checked twice, weevil pots sealed in ash. Every neighborhood eats until harvest.',
      'The threshing floors cleared ahead of the rain. Our barley tally matches the royal weight.',
      'Refugees waited quietly at the cisterns today. Fair measure keeps knives in their belts.',
    ],
    disgruntled: [
      'Three districts demanded double rations while the outer cisterns dropped another hand’s depth.',
      'You spend silver like rainwater and expect me to conjure lentils out of cracked clay.',
      'The market women stop cursing the sea raiders when the royal loaf shrinks below a fist.',
    ],
    plotting: [
      'He who keeps the granary keys chooses which quarter starves first—and which riots at dawn.',
      'The bakeries and water-carriers already listen to my tallymen more closely than your heralds.',
      'A hungry crowd forgives a usurper faster than an empty bowl.',
    ],
    lowResource: [
      'Dust scrapes the bottom of the barley bins. One bad gale and we boil chaff for soup.',
      'The treasury chest echoes when I drop a single shekel inside. Nothing left to borrow against.',
      'We have neither grain to calm the square nor silver to buy a sack from the hills.',
    ],
  },
  marshal: {
    loyal: [
      'Axles oiled, horse-blankets dry, and gate-bars checked at every watch. The wall holds firm.',
      'My runners drilled the beacon relay twice before dusk. No column catches us asleep.',
      'The spearmen slept in their greaves without a murmur. Stand tall on the terrace, Sovereign.',
    ],
    disgruntled: [
      'Chariot wheels split on sun-baked clay because you cut timber to patch harbor sheds.',
      'My archers count crooked reeds and dull copper heads while raiders sharpen long iron blades.',
      'Soldiers guard a king who guards them back. Leave my wall-crews unpaid and watch them blink.',
    ],
    plotting: [
      'The night watch changes at my whistle, not yours. Sleep lightly behind thin cedar doors.',
      'Old veterans whisper that a shield-wall needs a captain, not a committee of anxious clerks.',
      'Every cracked lintel along the rampart invites my captains to pick their own morning orders.',
    ],
    lowResource: [
      'No bronze left to tip a fresh quiver, no silver to pay the mercenary shield-bearers.',
      'Horses go thin on straw and salt while the foundry gives us mended bronze scraps.',
      'A breach in the outer wall cannot be plugged with royal parchment or hollow oaths.',
    ],
  },
};

export interface MinisterBarkContext {
  turn: number;
  stockpile: Stockpile;
  citadelIntegrity: number;
  ironStage: 'none' | 'early' | 'tempered';
}

export function getMinisterReactiveBark(
  ministerId: MinisterId,
  status: MinisterStatus,
  ctx: MinisterBarkContext,
): string {
  if (status === 'exiled') {
    return 'Seat empty—sealed in wax after exile.';
  }
  const bank = MINISTER_REACTIVE_BARKS[ministerId];
  const isLowStock =
    (ministerId === 'steward' && (ctx.stockpile.grain < 60 || ctx.stockpile.silver < 25)) ||
    (ministerId === 'admiral' && (ctx.stockpile.timber < 25 || ctx.stockpile.grain < 45)) ||
    (ministerId === 'foundryman' &&
      (ctx.stockpile.copper < 18 || ctx.stockpile.tin < 3 || ctx.stockpile.timber < 20)) ||
    (ministerId === 'archivist' && (ctx.stockpile.silver < 25 || ctx.stockpile.timber < 20)) ||
    (ministerId === 'marshal' &&
      (ctx.stockpile.bronze < 6 || ctx.stockpile.silver < 25 || ctx.citadelIntegrity < 45));

  const pool =
    status === 'plotting'
      ? bank.plotting
      : isLowStock
        ? bank.lowResource
        : status === 'disgruntled'
          ? bank.disgruntled
          : bank.loyal;

  const idx = (ctx.turn + ministerId.charCodeAt(0) + ministerId.charCodeAt(1)) % pool.length;
  return pool[idx]!;
}

export const CONFLICTING_WITNESS_RUMORS: readonly string[] = [
  'Harbor porters swear the courier arrived half-drowned and spoke contradictory figures.',
  'No clerk remains to verify the wax impression; two watchmen argue over its meaning.',
  'Charcoal tally notches smeared in last night’s rain—exact quantities rest on oral gossip.',
  'Refugees at the lower gate whisper the exact opposite of what this runner claims.',
  'One muleteer says twelve wagons wait at the pass; his twin brother swears there were only four sacks.',
  'A dockside salt-seller read the emblem upside down and started a rumor of immediate surrender.',
  'Two shepherds argue whether the dust cloud was a friendly grain caravan or painted chariot raiders.',
  'The messenger collapsed before finishing his second sentence; the tavern boy improvised the rest.',
  'Smoke stains blackened the bottom half of the reed tally, so the tribute figure could be doubled or halved.',
  'One lookout swore he saw seven dark sails; the night sentry insists it was just driftwood and foam.',
  'Without a bilingual scribe, the interpreter confused the word for "peace gift" with "ransom demand."',
  'A drunken oar-master insists the envoy’s seal belongs to a city that burned two winters ago.',
  'Fishermen dragged the courier’s leather satchel from the tide; half the numbers washed straight off.',
  'The gatehouse drummer signaled relief, while the tower watch beat the alarm for three straight hours.',
  'Half the refugees insist the northern king is dead; the other half claim he marched south yesterday.',
  'A blacksmith swore the seal stamp looked carved from soft fig wood instead of true palace hematite.',
  'The boy runner memorized the message as a rhyming song and lost the final verse crossing the ford.',
  'Two tavern keepers wagered a jar of wine on whether "three thousand" meant shields, sacks, or fleeing families.',
  'An old widow insists this letter arrived by pigeon during the eclipse—a dreadful omen no clerk can check.',
  'The customs guard swapped two clay envelopes by mistake before his morning beer wore off.',
  'Three charcoal-burners claim the cedar forest is untouched; a terrified forester swears it glows red all night.',
  'The caravan master speaks only three words of our tongue and smiled grimly when he named the price.',
  'A baker claims the envoy’s cloak bore royal purple; the dyer says it was just cheap berry juice.',
  'Two watchmen counted the enemy campfires separately and disagreed by nearly a hundred flames.',
  'The clay tablet cracked cleanly through the word "ally," leaving only a jagged guess at who owes whom.',
  'A ferryman heard the captain curse our harbor tax, yet the messenger brought a polite greeting.',
  'No surviving scribe remembers whether that foreign stamp means "urgent warning" or "routine invoice."',
  'One shepherd swears the wells ran bitter with sulfur; another insists they tasted sweeter than honey.',
  'The courier traded his bronze badge for bread in the village, so we have only his word he is royal.',
  'Two apprentices guessed different years from the faded rim marks, shifting the pledge by a whole season.',
  'A fleeing carpenter says the border bridge still stands; a muddy ox-driver insists he watched it collapse.',
  'Half the market hears rumors of a vast silver gift; the other half boards up shutters fearing a tax raid.',
  'The runner pointed west when describing the northern fleet, confusing every captain at the quay.',
  'Rain turned the unbaked mud note into pancake dough; a blind priest claimed he could read it by thumb.',
  'A potter swears the seal ring belonged to a dead prince whose body vanished in the harbor fire.',
  'Three sailors disagree whether the foreign ship carried copper ingots, salted fish, or armed stowaways.',
  'The guard captain scratched out two lines because he thought they looked "too pessimistic" for morale.',
  'A herdsman insists he heard distant trumpets in the mist; his dog only barked at a pack of hyenas.',
  'Two refugee wives remember the same treaty as either a grain promise or an oath to send archers.',
  'The dock clerk copied the ledger onto broken jar shards, then dropped the basket down the cistern steps.',
  'An oil merchant claims the treaty was signed at harvest; the priest swears it happened before the frost.',
  'Nobody can confirm whether the black ash coating this messenger’s tunic came from a hearth or a burning wall.',
  'A crippled soldier swore the courier smelled of cedar smoke from a palace that swore itself safe last week.',
  'One harbor diver saw sunken amphorae stacked neat; his partner claimed the hull was hammered open from inside.',
];

export const DROP4_COURT_CLASH_DISPATCHES: DispatchTemplate[] = [
  // 1. Archivist vs Admiral (2 clashes)
  {
    id: 'd4_clash_archivist_admiral_1',
    minTurn: 4,
    maxTurn: 60,
    weight: 2.5,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Chief Archivist vs. Harbor Admiral',
    seal: 'scribe',
    transitLag: 0,
    title: 'Reed Lamps or Pine Pitch?',
    body: 'The Archivist and Harbor Admiral shout across your cedar desk over the last barrels of resin and cedar oil. The Archivist begs to light the night scriptorium so vital treaties are copied before dawn. The Admiral demands every drop to caulk leaking galley hulls before the raiding winds turn north. Only one side gets the stores tonight.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['timber'],
    choices: [
      {
        id: 'back_archivist_lamps',
        label: 'Fuel the Night Scriptorium',
        tone: 'aid',
        stakesSummary: '+6 Literacy, +1 Scribe, -10 Timber, -4 Legitimacy.',
        effect: {
          pillarStability: { literacy: 6 },
          scribes: 1,
          resources: { timber: -10 },
          legitimacy: -4,
        },
      },
      {
        id: 'back_admiral_pitch',
        label: 'Caulk the Harbor Galleys',
        tone: 'bold',
        stakesSummary: '+6 Maritime, -10 Timber, -4 Literacy.',
        effect: {
          pillarStability: { maritime: 6, literacy: -4 },
          resources: { timber: -10 },
        },
      },
      {
        id: 'split_resin_barrels',
        label: 'Split the Oil Barrels Evenly (-15 Silver)',
        tone: 'bargain',
        stakesSummary: '-15 Silver, +3 Literacy, +3 Maritime, +4 Legitimacy.',
        effect: {
          resources: { silver: -15 },
          pillarStability: { literacy: 3, maritime: 3 },
          legitimacy: 4,
        },
      },
    ],
  },
  {
    id: 'd4_clash_archivist_admiral_2',
    minTurn: 10,
    maxTurn: 72,
    weight: 2.3,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Chief Archivist vs. Harbor Admiral',
    seal: 'alashiya',
    transitLag: 0,
    title: 'Ballast Tablets at the Pier',
    body: 'A departing captain threatens to dump three heavy crates of antique shipping records into the quay to make room for copper ballast and spare oars. The Archivist clutches a wooden crate like a child, warning those ledgers prove our treaty claims forever. The Admiral insists heavier hulls sink slower—and silver copper pays the crew.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['copper', 'silver'],
    choices: [
      {
        id: 'save_archive_crates',
        label: 'Keep the Antique Ledgers Dry',
        tone: 'aid',
        stakesSummary: '+5 Literacy, +5 Legitimacy, -10 Copper.',
        effect: {
          pillarStability: { literacy: 5 },
          legitimacy: 5,
          resources: { copper: -10 },
        },
      },
      {
        id: 'load_copper_ballast',
        label: 'Ship Copper & Spare Oars',
        tone: 'bold',
        stakesSummary: '+18 Copper, +4 Maritime, -6 Literacy.',
        effect: {
          resources: { copper: 18 },
          pillarStability: { maritime: 4, literacy: -6 },
        },
      },
      {
        id: 'hire_second_skiff',
        label: 'Hire a Light Skiff (-18 Silver)',
        tone: 'bargain',
        stakesSummary: '-18 Silver, +12 Copper, +4 Literacy, +3 Legitimacy.',
        effect: {
          resources: { silver: -18, copper: 12 },
          pillarStability: { literacy: 4 },
          legitimacy: 3,
        },
      },
    ],
  },

  // 2. Archivist vs Foundryman (2 clashes)
  {
    id: 'd4_clash_archivist_foundryman_1',
    minTurn: 5,
    maxTurn: 68,
    weight: 2.5,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Chief Archivist vs. Master Foundryman',
    seal: 'foundry',
    transitLag: 0,
    title: 'One Kiln, Two Crafts',
    body: 'Thick cedar smoke billows from the courtyard as your Archivist and Master Foundryman lock jaws before the steps. The Foundryman insists the double-walled firing kiln must be cleared tonight to smelt urgent bronze spearheads before dawn. The Archivist warns four baskets of wet peace-treaty clay will crack to useless dust if pulled out half-baked.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['bronze', 'timber'],
    choices: [
      {
        id: 'bake_treaty_tablets',
        label: 'Finish Firing the Treaty Clay',
        tone: 'aid',
        stakesSummary: '+6 Literacy, +5 Diplomacy, -4 Bronze.',
        effect: {
          pillarStability: { literacy: 6, diplomacy: 5 },
          resources: { bronze: -4 },
        },
      },
      {
        id: 'smelt_bronze_heads',
        label: 'Clear the Kiln for Bronze Spears',
        tone: 'bold',
        stakesSummary: '+8 Bronze, +5 Metallurgy, -6 Literacy.',
        effect: {
          resources: { bronze: 8 },
          pillarStability: { metallurgy: 5, literacy: -6 },
        },
      },
      {
        id: 'build_field_oven',
        label: 'Build a Temporary Mud Oven (-16 Timber)',
        tone: 'bargain',
        stakesSummary: '-16 Timber, +4 Bronze, +4 Literacy.',
        effect: {
          resources: { timber: -16, bronze: 4 },
          pillarStability: { literacy: 4 },
        },
      },
    ],
  },
  {
    id: 'd4_clash_archivist_foundryman_2',
    minTurn: 12,
    maxTurn: 80,
    weight: 2.2,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Chief Archivist vs. Master Foundryman',
    seal: 'foundry',
    transitLag: 0,
    title: 'Secret Slag vs. Open Books',
    body: 'Your Master Foundryman demands every apprentice smith swear blood-silence and stop handing iron-trial tallies to the royal scribes. He fears foreign spies buy copies straight out of the archive baskets. The Archivist fires back that hidden experiments breed stolen charcoal, crooked weights, and ruined batches nobody can ever repeat.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['silver'],
    choices: [
      {
        id: 'mandate_open_ledgers',
        label: 'Audit Every Foundry Batch Openly',
        tone: 'aid',
        stakesSummary: '+20 Silver, +5 Literacy, -4 Metallurgy.',
        effect: {
          resources: { silver: 20 },
          pillarStability: { literacy: 5, metallurgy: -4 },
        },
      },
      {
        id: 'seal_foundry_secrets',
        label: 'Keep Bloomery Notes Locked Away',
        tone: 'bold',
        stakesSummary: '+2 Iron Progress, +5 Metallurgy, -5 Literacy.',
        effect: {
          ironPips: 2,
          pillarStability: { metallurgy: 5, literacy: -5 },
        },
      },
      {
        id: 'cipher_code_tablets',
        label: 'Draft a Royal Guild Cipher (-12 Silver)',
        tone: 'bargain',
        stakesSummary: '-12 Silver, +1 Iron Progress, +3 Literacy, +3 Metallurgy.',
        effect: {
          resources: { silver: -12 },
          ironPips: 1,
          pillarStability: { literacy: 3, metallurgy: 3 },
        },
      },
    ],
  },

  // 3. Archivist vs Steward (2 clashes)
  {
    id: 'd4_clash_archivist_steward_1',
    minTurn: 3,
    maxTurn: 55,
    weight: 2.4,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Chief Archivist vs. Granary Steward',
    seal: 'scribe',
    transitLag: 0,
    title: 'Barley Bins or Archive Shelves?',
    body: 'The Steward demands the dry vaulted cellar beneath the western colonnade to pack extra emergency barley before the autumn damp spoils it outdoors. The Archivist blocks the doorway with arms wide, warning that moving eight hundred baked tablets into open sheds guarantees roof leaks, crushed shelves, and lost tax records during winter storms.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['grain'],
    choices: [
      {
        id: 'protect_tablet_vault',
        label: 'Keep the Dry Vault for Tablets',
        tone: 'aid',
        stakesSummary: '+6 Literacy, +5 Legitimacy, -15 Grain.',
        effect: {
          pillarStability: { literacy: 6 },
          legitimacy: 5,
          resources: { grain: -15 },
        },
      },
      {
        id: 'store_barley_cellar',
        label: 'Stack Emergency Barley Inside',
        tone: 'bold',
        stakesSummary: '+45 Grain, +4 Agriculture, -5 Literacy.',
        effect: {
          resources: { grain: 45 },
          pillarStability: { agriculture: 4, literacy: -5 },
        },
      },
      {
        id: 'line_shed_pitch',
        label: 'Tar-Line the Outer Sheds (-15 Timber)',
        tone: 'bargain',
        stakesSummary: '-15 Timber, +25 Grain, +4 Literacy.',
        effect: {
          resources: { timber: -15, grain: 25 },
          pillarStability: { literacy: 4 },
        },
      },
    ],
  },
  {
    id: 'd4_clash_archivist_steward_2',
    minTurn: 8,
    maxTurn: 66,
    weight: 2.3,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Chief Archivist vs. Granary Steward',
    seal: 'scribe',
    transitLag: 0,
    title: 'Cancel the Old Peasant Debts?',
    body: 'The Granary Steward waves a fistful of cracked debt-tokens, urging you to smash every old barley loan tablet so starving farmers stop fleeing into the hills. The Archivist warns that wiping royal ledgers teaches every village chief never to pay taxes again—and leaves the palace blind to who still owes seed.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['grain', 'silver'],
    choices: [
      {
        id: 'enforce_debt_tablets',
        label: 'Enforce the Sealed Ledgers',
        tone: 'refuse',
        stakesSummary: '+25 Silver, +4 Literacy, -7 Legitimacy.',
        effect: {
          resources: { silver: 25 },
          pillarStability: { literacy: 4 },
          legitimacy: -7,
        },
      },
      {
        id: 'smash_debt_tokens',
        label: 'Declare a Jubilee & Smash Debts',
        tone: 'aid',
        stakesSummary: '+10 Legitimacy, +6 Agriculture, -20 Silver.',
        effect: {
          legitimacy: 10,
          pillarStability: { agriculture: 6 },
          resources: { silver: -20 },
        },
      },
      {
        id: 'defer_two_harvests',
        label: 'Defer Half Until Next Harvest',
        tone: 'bargain',
        stakesSummary: '+20 Grain, +4 Legitimacy, +2 Literacy.',
        effect: {
          resources: { grain: 20 },
          legitimacy: 4,
          pillarStability: { literacy: 2 },
        },
      },
    ],
  },

  // 4. Archivist vs Marshal (2 clashes)
  {
    id: 'd4_clash_archivist_marshal_1',
    minTurn: 4,
    maxTurn: 62,
    weight: 2.5,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Chief Archivist vs. Chariot Marshal',
    seal: 'hattusa',
    transitLag: 0,
    title: 'Reed Stylus or Ash Spear?',
    body: 'The Chariot Marshal slams a cracked helmet on the table and demands twelve healthy junior scribes be drafted immediately onto the outer rampart watch. The Archivist warns those boys are the only apprentices left who know how to draft trade contracts, track grain theft, and verify incoming herald seals.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['silver'],
    choices: [
      {
        id: 'spare_scribe_boys',
        label: 'Keep the Apprentices at Their Desks',
        tone: 'aid',
        stakesSummary: '+2 Scribes, +5 Literacy, -6 Citadel Integrity.',
        effect: {
          scribes: 2,
          pillarStability: { literacy: 5 },
          citadelIntegrity: -6,
        },
      },
      {
        id: 'draft_clerks_wall',
        label: 'Put Every Clerk on the Wall',
        tone: 'bold',
        stakesSummary: '+9 Citadel Integrity, -2 Scribes, -6 Literacy.',
        effect: {
          citadelIntegrity: 9,
          scribes: -2,
          pillarStability: { literacy: -6 },
        },
      },
      {
        id: 'hire_watch_substitutes',
        label: 'Pay Hill Mercenaries Instead (-25 Silver)',
        tone: 'bargain',
        stakesSummary: '-25 Silver, +7 Citadel Integrity, +1 Scribe.',
        effect: {
          resources: { silver: -25 },
          citadelIntegrity: 7,
          scribes: 1,
        },
      },
    ],
  },
  {
    id: 'd4_clash_archivist_marshal_2',
    minTurn: 14,
    maxTurn: 80,
    weight: 2.2,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Chief Archivist vs. Chariot Marshal',
    seal: 'scribe',
    transitLag: 0,
    title: 'Burn the Truth or Hide the Panic?',
    body: 'A grim runner just reported a burned frontier village and thirty stolen sheep. The Marshal insists you seal the tablet quietly and print a triumphant story so the market stays calm before nightfall. The Archivist trembles with fury, warning that once the crown lies in baked clay, even allies stop trusting our ink.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: [],
    choices: [
      {
        id: 'record_true_loss',
        label: 'Record the Unvarnished Truth',
        tone: 'aid',
        stakesSummary: '+6 Literacy, +5 Diplomacy, -5 Legitimacy.',
        effect: {
          pillarStability: { literacy: 6, diplomacy: 5 },
          legitimacy: -5,
        },
      },
      {
        id: 'issue_bold_cover',
        label: 'Proclaim a Border Skirmish Won',
        tone: 'bold',
        stakesSummary: '+8 Legitimacy, -6 Literacy, -4 Diplomacy.',
        effect: {
          legitimacy: 8,
          pillarStability: { literacy: -6, diplomacy: -4 },
        },
      },
      {
        id: 'seal_two_versions',
        label: 'File True Copy, Speak Calmly',
        tone: 'bargain',
        stakesSummary: '+3 Legitimacy, +3 Literacy, -10 Silver.',
        effect: {
          legitimacy: 3,
          pillarStability: { literacy: 3 },
          resources: { silver: -10 },
        },
      },
    ],
  },

  // 5. Admiral vs Foundryman (2 clashes)
  {
    id: 'd4_clash_admiral_foundryman_1',
    minTurn: 5,
    maxTurn: 68,
    weight: 2.4,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Harbor Admiral vs. Master Foundryman',
    seal: 'alashiya',
    transitLag: 0,
    title: 'Bronze Rams or Iron Picks?',
    body: 'Your Harbor Admiral and Master Foundryman stand toe to toe over the last mound of seasoned oak charcoal and shining ingots. The Admiral cries that three war galleys sit unarmed without heavy bronze prow-rams to smash raiding hulls. The Foundryman swears his new furnace trials will die cold if diverted to ship fittings today.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['bronze', 'timber'],
    choices: [
      {
        id: 'cast_galley_rams',
        label: 'Cast Heavy Bronze Prow-Rams',
        tone: 'aid',
        stakesSummary: '+6 Maritime, +5 Citadel Integrity, -10 Bronze.',
        effect: {
          pillarStability: { maritime: 6 },
          citadelIntegrity: 5,
          resources: { bronze: -10 },
        },
      },
      {
        id: 'feed_bloomery_furnace',
        label: 'Push Charcoal to Iron Trials',
        tone: 'bold',
        stakesSummary: '+2 Iron Progress, +6 Metallurgy, -5 Maritime.',
        effect: {
          ironPips: 2,
          pillarStability: { metallurgy: 6, maritime: -5 },
        },
      },
      {
        id: 'buy_pine_charcoal',
        label: 'Buy Extra Mountain Charcoal (-22 Silver)',
        tone: 'bargain',
        stakesSummary: '-22 Silver, +1 Iron Progress, +4 Maritime.',
        effect: {
          resources: { silver: -22 },
          ironPips: 1,
          pillarStability: { maritime: 4 },
        },
      },
    ],
  },
  {
    id: 'd4_clash_admiral_foundryman_2',
    minTurn: 11,
    maxTurn: 76,
    weight: 2.2,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Harbor Admiral vs. Master Foundryman',
    seal: 'foundry',
    transitLag: 0,
    title: 'Ship the Copper or Melt It Home?',
    body: 'A wealthy northern merchant docked under gray sails offering top silver and dry wheat for twenty raw copper hides—if they load before sunset. The Admiral cheers that one cargo keeps the harbor payroll fat for months. The Foundryman snarls that selling raw metal while our own spear-racks rust invites ruin.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['copper', 'silver', 'grain'],
    choices: [
      {
        id: 'export_copper_cargo',
        label: 'Load Copper for Silver & Wheat',
        tone: 'bargain',
        stakesSummary: '-18 Copper, +32 Silver, +25 Grain, -4 Metallurgy.',
        effect: {
          resources: { copper: -18, silver: 32, grain: 25 },
          pillarStability: { metallurgy: -4 },
        },
      },
      {
        id: 'keep_copper_foundry',
        label: 'Keep Every Ingot for Our Forges',
        tone: 'bold',
        stakesSummary: '+6 Metallurgy, +4 Bronze, -5 Maritime.',
        effect: {
          pillarStability: { metallurgy: 6, maritime: -5 },
          resources: { bronze: 4 },
        },
      },
      {
        id: 'sell_half_ingots',
        label: 'Sell Half & Demand Tin Samples',
        tone: 'aid',
        stakesSummary: '-9 Copper, +16 Silver, +3 Tin, +3 Maritime.',
        effect: {
          resources: { copper: -9, silver: 16, tin: 3 },
          pillarStability: { maritime: 3 },
        },
      },
    ],
  },

  // 6. Admiral vs Steward (2 clashes)
  {
    id: 'd4_clash_admiral_steward_1',
    minTurn: 3,
    maxTurn: 60,
    weight: 2.5,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Harbor Admiral vs. Granary Steward',
    seal: 'sea_peoples',
    transitLag: 0,
    title: 'Sea Biscuit or City Bread?',
    body: 'Sixty sweating rowers crowded the quay gate demanding double barley loaves before sailing out into choppy pirate waters. The Admiral warns starving oarsmen drop their benches mid-battle and lose the fleet. The Granary Steward clutches his tally sticks, swearing those exact sacks are promised to hungry weavers and widows in the lower town.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['grain'],
    choices: [
      {
        id: 'feed_fleet_rowers',
        label: 'Double Rations for the Rowers',
        tone: 'bold',
        stakesSummary: '-25 Grain, +6 Maritime, -6 Legitimacy.',
        effect: {
          resources: { grain: -25 },
          pillarStability: { maritime: 6 },
          legitimacy: -6,
        },
      },
      {
        id: 'feed_lower_town',
        label: 'Guard the Lower Town Loaves',
        tone: 'aid',
        stakesSummary: '+8 Legitimacy, +4 Agriculture, -6 Maritime.',
        effect: {
          legitimacy: 8,
          pillarStability: { agriculture: 4, maritime: -6 },
        },
      },
      {
        id: 'buy_salted_fish',
        label: 'Issue Salted Fish & Fig Cakes (-18 Silver)',
        tone: 'bargain',
        stakesSummary: '-18 Silver, +3 Maritime, +4 Legitimacy.',
        effect: {
          resources: { silver: -18 },
          pillarStability: { maritime: 3 },
          legitimacy: 4,
        },
      },
    ],
  },
  {
    id: 'd4_clash_admiral_steward_2',
    minTurn: 10,
    maxTurn: 70,
    weight: 2.2,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Harbor Admiral vs. Granary Steward',
    seal: 'ugarit',
    transitLag: 0,
    title: 'Close the Refugee Slipways?',
    body: 'Three overloaded fishing barges wallow outside the harbor chain carrying seventy soaked farmers begging for land and cistern water. The Steward pleads that every mouth drains our thinning winter grain bins. The Admiral argues hard—among those soaked passengers sit veteran oar-makers, rope-braiders, and pilots our battered navy desperately needs.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['grain', 'timber'],
    choices: [
      {
        id: 'welcome_skilled_barge',
        label: 'Open the Chain & Take Them In',
        tone: 'aid',
        stakesSummary: '+70 Refugees, +5 Maritime, -25 Grain.',
        effect: {
          spawnRefugees: 70,
          pillarStability: { maritime: 5 },
          resources: { grain: -25 },
        },
      },
      {
        id: 'turn_barges_away',
        label: 'Keep the Chain Raised & Give Water',
        tone: 'refuse',
        stakesSummary: '+15 Grain, -6 Legitimacy, -4 Diplomacy.',
        effect: {
          resources: { grain: 15 },
          legitimacy: -6,
          pillarStability: { diplomacy: -4 },
        },
      },
      {
        id: 'hire_artisans_only',
        label: 'Admit Shipwrights, Pay Rest Off (-18 Silver)',
        tone: 'bargain',
        stakesSummary: '-18 Silver, +35 Refugees, +3 Maritime, +10 Timber.',
        effect: {
          resources: { silver: -18, timber: 10 },
          spawnRefugees: 35,
          pillarStability: { maritime: 3 },
        },
      },
    ],
  },

  // 7. Admiral vs Marshal (2 clashes)
  {
    id: 'd4_clash_admiral_marshal_1',
    minTurn: 4,
    maxTurn: 66,
    weight: 2.5,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Harbor Admiral vs. Chariot Marshal',
    seal: 'sea_peoples',
    transitLag: 0,
    title: 'Fight on the Waves or on the Wall?',
    body: 'The Harbor Admiral and Chariot Marshal nearly draw bronze blades in the colonnade over this season’s iron-tipped arrow reserve and timber repair budget. The Admiral swears one volley off the reef stops raiders before their boots touch sand. The Marshal scoffs that ships splinter in one bad storm—only high stone walls save women and grain.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['timber', 'bronze'],
    choices: [
      {
        id: 'arm_harbor_fleet',
        label: 'Prioritize the Coastal Fleet',
        tone: 'bold',
        stakesSummary: '+7 Maritime, -10 Timber, -4 Citadel Integrity.',
        effect: {
          pillarStability: { maritime: 7 },
          resources: { timber: -10 },
          citadelIntegrity: -4,
        },
      },
      {
        id: 'arm_high_walls',
        label: 'Fortify the Gatehouse Ramparts',
        tone: 'aid',
        stakesSummary: '+10 Citadel Integrity, -10 Timber, -5 Maritime.',
        effect: {
          citadelIntegrity: 10,
          resources: { timber: -10 },
          pillarStability: { maritime: -5 },
        },
      },
      {
        id: 'fortify_harbor_chain',
        label: 'Reinforce the Sea-Chain Towers (-24 Silver)',
        tone: 'bargain',
        stakesSummary: '-24 Silver, +6 Citadel Integrity, +4 Maritime.',
        effect: {
          resources: { silver: -24 },
          citadelIntegrity: 6,
          pillarStability: { maritime: 4 },
        },
      },
    ],
  },
  {
    id: 'd4_clash_admiral_marshal_2',
    minTurn: 12,
    maxTurn: 80,
    weight: 2.2,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Harbor Admiral vs. Chariot Marshal',
    seal: 'egypt',
    transitLag: 0,
    title: 'Intercept at Sea or Lure Ashore?',
    body: 'Scouts report hostile oarsmen nosing along the western cove after sunset. The Admiral wants permission to sortie before moonrise and surprise them while their hulls ride heavy with loot. The Marshal warns leaving the harbor unguarded invites a second squadron right behind them—better to hide archers in the reeds and crush them wading ashore.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['silver'],
    choices: [
      {
        id: 'night_sea_sortie',
        label: 'Launch a Dawn Sea Sortie',
        tone: 'bold',
        stakesSummary: '+6 Maritime, +18 Silver loot, -5 Citadel Integrity.',
        effect: {
          pillarStability: { maritime: 6 },
          resources: { silver: 18 },
          citadelIntegrity: -5,
        },
      },
      {
        id: 'reed_marsh_ambush',
        label: 'Set a Shore Ambush Behind the Wall',
        tone: 'aid',
        stakesSummary: '+9 Citadel Integrity, +6 Legitimacy, -5 Maritime.',
        effect: {
          citadelIntegrity: 9,
          legitimacy: 6,
          pillarStability: { maritime: -5 },
        },
      },
      {
        id: 'signal_false_beacon',
        label: 'Rig False Reef Lanterns (-12 Timber)',
        tone: 'bargain',
        stakesSummary: '-12 Timber, +5 Citadel Integrity, +4 Maritime, +10 Silver.',
        effect: {
          resources: { timber: -12, silver: 10 },
          citadelIntegrity: 5,
          pillarStability: { maritime: 4 },
        },
      },
    ],
  },

  // 8. Foundryman vs Steward (2 clashes)
  {
    id: 'd4_clash_foundryman_steward_1',
    minTurn: 4,
    maxTurn: 66,
    weight: 2.5,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Master Foundryman vs. Granary Steward',
    seal: 'foundry',
    transitLag: 0,
    title: 'Bread Ovens or Smelting Hearths?',
    body: 'Wood-cutters returned from the ridge with only one wagon-train of seasoned oak before the mudslides closed the road. The Foundryman demands every billet to keep the hot bronze and iron hearths from cracking on cool-down. The Steward cries that the city’s public bakeries go cold by tomorrow night without dry fuel for the bread ovens.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['timber', 'grain'],
    choices: [
      {
        id: 'wood_to_smelters',
        label: 'Keep the Foundry Hearths Roaring',
        tone: 'bold',
        stakesSummary: '+6 Metallurgy, +1 Iron Progress, -6 Legitimacy.',
        effect: {
          pillarStability: { metallurgy: 6 },
          ironPips: 1,
          legitimacy: -6,
        },
      },
      {
        id: 'wood_to_bakeries',
        label: 'Fire the City Bread Ovens',
        tone: 'aid',
        stakesSummary: '+8 Legitimacy, +5 Agriculture, -5 Metallurgy.',
        effect: {
          legitimacy: 8,
          pillarStability: { agriculture: 5, metallurgy: -5 },
        },
      },
      {
        id: 'buy_scrub_brush',
        label: 'Send Carts for Dry Scrub Wood (-16 Silver)',
        tone: 'bargain',
        stakesSummary: '-16 Silver, +4 Metallurgy, +4 Agriculture.',
        effect: {
          resources: { silver: -16 },
          pillarStability: { metallurgy: 4, agriculture: 4 },
        },
      },
    ],
  },
  {
    id: 'd4_clash_foundryman_steward_2',
    minTurn: 9,
    maxTurn: 74,
    weight: 2.3,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Master Foundryman vs. Granary Steward',
    seal: 'foundry',
    transitLag: 0,
    title: 'Plowshares or Spear-Sockets?',
    body: 'Village headmen hauled in six cracked bronze hoes and sickles ahead of spring sowing, begging the royal smiths to recast them immediately. The Foundryman snaps that his apprentices have zero spare hours—every mold is packed for war spears and shield bosses. The Steward warns without repaired plows, nobody harvests a single bushel come summer.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['grain', 'bronze'],
    choices: [
      {
        id: 'recast_farm_tools',
        label: 'Recast the Village Plows First',
        tone: 'aid',
        stakesSummary: '+35 Grain, +6 Agriculture, -5 Bronze.',
        effect: {
          resources: { grain: 35, bronze: -5 },
          pillarStability: { agriculture: 6 },
        },
      },
      {
        id: 'keep_war_molds',
        label: 'Pour Only Spear-Sockets & Bosses',
        tone: 'bold',
        stakesSummary: '+8 Bronze, +5 Metallurgy, -5 Agriculture.',
        effect: {
          resources: { bronze: 8 },
          pillarStability: { metallurgy: 5, agriculture: -5 },
        },
      },
      {
        id: 'pay_night_smiths',
        label: 'Pay Night Smiths Double Barley (-20 Grain)',
        tone: 'bargain',
        stakesSummary: '-20 Grain, +4 Bronze, +5 Agriculture, +3 Metallurgy.',
        effect: {
          resources: { grain: -20, bronze: 4 },
          pillarStability: { agriculture: 5, metallurgy: 3 },
        },
      },
    ],
  },

  // 9. Foundryman vs Marshal (2 clashes)
  {
    id: 'd4_clash_foundryman_marshal_1',
    minTurn: 6,
    maxTurn: 72,
    weight: 2.4,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Master Foundryman vs. Chariot Marshal',
    seal: 'hattusa',
    transitLag: 0,
    title: 'Trust Brittle Iron on the Wall?',
    body: 'The Chariot Marshal snaps a new dark-grey iron spearhead across his knee on the palace floor, roaring that he refuses to send men onto the rampart with untested slag! The Foundryman turns purple, swearing the first quench missed its oil dip—only field testing proves how quickly bloomery steel outcuts soft bronze.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['bronze', 'silver'],
    choices: [
      {
        id: 'stick_to_bronze',
        label: 'Issue Proven Tin-Bronze Arms',
        tone: 'aid',
        stakesSummary: '+7 Citadel Integrity, +5 Legitimacy, -5 Metallurgy.',
        effect: {
          citadelIntegrity: 7,
          legitimacy: 5,
          pillarStability: { metallurgy: -5 },
        },
      },
      {
        id: 'arm_iron_vanguard',
        label: 'Arm One Vanguard Squad in Iron',
        tone: 'bold',
        stakesSummary: '+2 Iron Progress, +6 Metallurgy, -4 Citadel Integrity.',
        effect: {
          ironPips: 2,
          pillarStability: { metallurgy: 6 },
          citadelIntegrity: -4,
        },
      },
      {
        id: 'fund_oil_quench_tests',
        label: 'Fund Controlled Yard Trials (-20 Silver)',
        tone: 'bargain',
        stakesSummary: '-20 Silver, +1 Iron Progress, +4 Citadel Integrity, +3 Metallurgy.',
        effect: {
          resources: { silver: -20 },
          ironPips: 1,
          citadelIntegrity: 4,
          pillarStability: { metallurgy: 3 },
        },
      },
    ],
  },
  {
    id: 'd4_clash_foundryman_marshal_2',
    minTurn: 13,
    maxTurn: 80,
    weight: 2.2,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Master Foundryman vs. Chariot Marshal',
    seal: 'foundry',
    transitLag: 0,
    title: 'Melt the Old Gate-Hinges?',
    body: 'Desperate for scrap bronze, the Foundryman asks permission to pry down the heavy decorative lion-hinges and ceremonial doorplates lining the southern bastion. The Marshal glares straight through him, shouting those thick plates absorb battering-ram shock and remind every frightened citizen that the inner citadel cannot fall.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['copper', 'bronze'],
    choices: [
      {
        id: 'pry_gate_bronze',
        label: 'Melt the Bastion Plates into Bronze',
        tone: 'bold',
        stakesSummary: '+18 Copper, +6 Bronze, -7 Citadel Integrity.',
        effect: {
          resources: { copper: 18, bronze: 6 },
          citadelIntegrity: -7,
        },
      },
      {
        id: 'leave_bastion_intact',
        label: 'Leave the Gate-Plates Standing',
        tone: 'aid',
        stakesSummary: '+6 Citadel Integrity, +5 Legitimacy, -4 Metallurgy.',
        effect: {
          citadelIntegrity: 6,
          legitimacy: 5,
          pillarStability: { metallurgy: -4 },
        },
      },
      {
        id: 'replace_timber_iron',
        label: 'Patch Hinges with Oak Beams (-18 Timber)',
        tone: 'bargain',
        stakesSummary: '-18 Timber, +10 Copper, +4 Bronze.',
        effect: {
          resources: { timber: -18, copper: 10, bronze: 4 },
        },
      },
    ],
  },

  // 10. Steward vs Marshal (2 clashes)
  {
    id: 'd4_clash_steward_marshal_1',
    minTurn: 3,
    maxTurn: 60,
    weight: 2.5,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Granary Steward vs. Chariot Marshal',
    seal: 'ugarit',
    transitLag: 0,
    title: 'Barracks Silver or Seed Barley?',
    body: 'The Chariot Marshal demands immediate silver back-pay before the mercenary spear-company marches off to join the raiders. The Granary Steward pounds the table, waving empty market receipts: if you empty the chest on soldiers today, not one merchant caravan will haul seed barley over the hills before winter hits.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['silver', 'grain'],
    choices: [
      {
        id: 'pay_mercenary_silver',
        label: 'Pay the Watch Their Silver',
        tone: 'bold',
        stakesSummary: '-25 Silver, +9 Citadel Integrity, -15 Grain.',
        effect: {
          resources: { silver: -25, grain: -15 },
          citadelIntegrity: 9,
        },
      },
      {
        id: 'buy_seed_barley',
        label: 'Buy Winter Seed Barley First',
        tone: 'aid',
        stakesSummary: '+45 Grain, +5 Agriculture, -6 Citadel Integrity.',
        effect: {
          resources: { grain: 45 },
          pillarStability: { agriculture: 5 },
          citadelIntegrity: -6,
        },
      },
      {
        id: 'grant_land_plots',
        label: 'Offer Veterans Outer Farm Plots',
        tone: 'bargain',
        stakesSummary: '+5 Citadel Integrity, +20 Grain, -5 Legitimacy.',
        effect: {
          citadelIntegrity: 5,
          resources: { grain: 20 },
          legitimacy: -5,
        },
      },
    ],
  },
  {
    id: 'd4_clash_steward_marshal_2',
    minTurn: 10,
    maxTurn: 72,
    weight: 2.3,
    senderNode: 'palace',
    senderName: 'Throne Room Dispute',
    senderTitle: 'Granary Steward vs. Chariot Marshal',
    seal: 'hattusa',
    transitLag: 0,
    title: 'Clear the Outer Orchards?',
    body: 'The Marshal wants axemen to fell the ancient olive groves growing within bowshot of the eastern curtain wall so raiders cannot creep up under leaf cover. The Steward bursts into open protest—those gnarled trees feed oil to every lamp and kitchen across the entire valley for another fifty harvests.',
    chainTag: 'Court Clash',
    mandatory: false,
    highlightNodes: [],
    highlightResources: ['timber', 'grain'],
    choices: [
      {
        id: 'fell_olive_groves',
        label: 'Clear the Trees for a Clean Field',
        tone: 'bold',
        stakesSummary: '+22 Timber, +8 Citadel Integrity, -6 Agriculture.',
        effect: {
          resources: { timber: 22 },
          citadelIntegrity: 8,
          pillarStability: { agriculture: -6 },
        },
      },
      {
        id: 'spare_ancient_groves',
        label: 'Spare the Ancient Olive Trees',
        tone: 'aid',
        stakesSummary: '+25 Grain, +6 Agriculture, +5 Legitimacy, -5 Citadel Integrity.',
        effect: {
          resources: { grain: 25 },
          pillarStability: { agriculture: 6 },
          legitimacy: 5,
          citadelIntegrity: -5,
        },
      },
      {
        id: 'prune_low_branches',
        label: 'Trim Low Brush & Post Lookouts (-14 Silver)',
        tone: 'bargain',
        stakesSummary: '-14 Silver, +10 Timber, +4 Citadel Integrity, +3 Agriculture.',
        effect: {
          resources: { silver: -14, timber: 10 },
          citadelIntegrity: 4,
          pillarStability: { agriculture: 3 },
        },
      },
    ],
  },
];
