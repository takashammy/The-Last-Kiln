import type { FlashpointId, KingdomId } from '../types.js';

export interface FlashpointDefinition {
  id: FlashpointId;
  title: string;
  subtitle: string;
  kingdomId: KingdomId;
  turns: number;
  badge: string;
  sprite: string;
  description: string;
}

export const FLASHPOINT_SCENARIOS: readonly FlashpointDefinition[] = [
  {
    id: 'final_week_ugarit',
    title: 'The Final Week of Ugarit',
    subtitle: '8 Turns • High-Tension Siege',
    kingdomId: 'ugarit',
    turns: 8,
    badge: 'fp_final_week',
    sprite: 'fp_final_week',
    description:
      'Outer armies are gone, ramparts sit cracked at 54%, and seven enemy ships sight the quay on Turn 1.',
  },
  {
    id: 'battle_nile_delta',
    title: 'The Battle of the Nile Delta',
    subtitle: '10 Turns • Naval & Tactical',
    kingdomId: 'egypt',
    turns: 10,
    badge: 'fp_nile_delta',
    sprite: 'fp_nile_delta',
    description:
      'Command Ramses III with two armed river-mouth ambushes against back-to-back Sea Peoples armadas.',
  },
  {
    id: 'starving_lion_gate',
    title: 'The Starving Lion Gate',
    subtitle: '10 Turns • Landlocked Survival',
    kingdomId: 'hattusa',
    turns: 10,
    badge: 'fp_lion_gate',
    sprite: 'fp_lion_gate',
    description:
      'Hold Hattusa through peak Anatolian mega-drought with depleted granaries and two restless vassal princes.',
  },
  {
    id: 'last_copper_island',
    title: 'The Last Copper Island',
    subtitle: '12 Turns • Economic Siege',
    kingdomId: 'alashiya',
    turns: 12,
    badge: 'fp_copper_island',
    sprite: 'fp_copper_island',
    description:
      'Tin is 100% severed from Turn 1—race through Smuggler’s Cove and bloomery iron-smiths to endure piracy.',
  },
];
