import type {
  NodeId,
  RivalMonarchState,
  SmugglerDeal,
} from '../types.js';

const RIVAL_SEEDS: Record<NodeId, { rulerName: string; agenda: string }> = {
  ugarit: {
    rulerName: 'King Ammurapi',
    agenda: 'Buying time with silver while quietly packing cedar ark hulls.',
  },
  hattusa: {
    rulerName: 'Suppiluliuma II',
    agenda: 'Consolidating loyal vassals and hiding bloomery iron samples.',
  },
  pi_ramesses: {
    rulerName: 'Ramses III',
    agenda: 'Fortifying the Pelusiac river mouths against incoming armadas.',
  },
  alashiya: {
    rulerName: 'Kushmeshusha',
    agenda: 'Leveraging copper ingots for emergency western grain convoys.',
  },
  mycenae: {
    rulerName: 'Wanax of Pylos',
    agenda: 'Preparing elite bronze chariots for a desperate coastal stand.',
  },
  carchemish: {
    rulerName: 'Talmi-Teshub',
    agenda: 'Guarding the Euphrates crossing and hoarding northern tin bars.',
  },
  assyria: {
    rulerName: 'Ashur-dan',
    agenda: 'Securing caravan taxes and eyeing weakened Hittite border towns.',
  },
};

export function createInitialRivalKings(homeNode: NodeId): Record<NodeId, RivalMonarchState> {
  const out = {} as Record<NodeId, RivalMonarchState>;
  for (const [nid, info] of Object.entries(RIVAL_SEEDS) as [NodeId, { rulerName: string; agenda: string }][]) {
    out[nid] = {
      nodeId: nid,
      rulerName: info.rulerName,
      stance: nid === homeNode ? 'blood_brother' : 'cordial',
      secretAgenda: info.agenda,
      agendaRevealed: false,
      oathsHonored: 0,
      oathsBroken: 0,
      lastMemory: 'Exchange of greetings sealed in clay at the dawn of the reign.',
    };
  }
  return out;
}

export function createSeasonalSmugglerDeals(turn: number): SmugglerDeal[] {
  return [
    {
      id: `smug_tin_${turn}`,
      kind: 'deserter_tin_copper',
      label: 'Deserter Tin & Copper Casks',
      costSummary: '-35 Silver • +12% Corruption',
      gainSummary: '+4 Tin, +12 Copper',
      costSilver: 35,
      corruptionGain: 12,
      purchased: false,
    },
    {
      id: `smug_grain_${turn}`,
      kind: 'stolen_temple_grain',
      label: 'Stolen Temple Grain Sacks',
      costSummary: '-30 Silver • +15% Corruption',
      gainSummary: '+65 Grain',
      costSilver: 30,
      corruptionGain: 15,
      purchased: false,
    },
    {
      id: `smug_iron_${turn}`,
      kind: 'runaway_iron_smiths',
      label: 'Runaway Foreign Iron-Smiths',
      costSummary: '-45 Silver • +18% Corruption',
      gainSummary: '+1 Iron Pip, +1 Scribe',
      costSilver: 45,
      corruptionGain: 18,
      purchased: false,
    },
  ];
}
