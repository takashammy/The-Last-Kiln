import type { GameState } from '../types.js';

export interface MuseumCuriosityDef {
  id: string;
  title: string;
  requirement: string;
  curatorNote: string;
  evaluate: (state: GameState) => boolean;
}

export const MUSEUM_CURIOSITIES: readonly MuseumCuriosityDef[] = [
  {
    id: 'cur_first_alphabet',
    title: 'The First 22-Letter Alphabet',
    requirement: 'Enact Script Reform during a reign',
    curatorNote: 'A sleek coastal abjad that permanently liberated memory from the 600-sign palace wedge script.',
    evaluate: (s) => s.writingScript === 'alphabet' || s.narrativeFlags.includes('alphabet_reformed'),
  },
  {
    id: 'cur_undefeated_lie',
    title: 'The Undefeated Lie',
    requirement: 'Finish with the Imperial Myth verdict',
    curatorNote: 'Gilded royal boast hymns that fooled nineteenth-century textbooks despite ash beneath the floors.',
    evaluate: (s) => s.epilogue?.museumVerdict?.id === 'imperial_myth',
  },
  {
    id: 'cur_honest_scribe',
    title: 'The Last Honest Scribe',
    requirement: 'Finish with the Honest Archive verdict',
    curatorNote: 'Unscraped clay receipts prized by archaeologists as the Rosetta Stone of the Collapse.',
    evaluate: (s) => s.epilogue?.museumVerdict?.id === 'honest_archive',
  },
  {
    id: 'cur_gouged_tablet',
    title: 'The Gouged Confession',
    requirement: 'Finish with the Gouged Archive verdict',
    curatorNote: 'Bronze-stylus erasure marks revealed under raking excavation lamp light.',
    evaluate: (s) => s.epilogue?.museumVerdict?.id === 'gouged_archive',
  },
  {
    id: 'cur_four_cedar_arks',
    title: 'The Four Cedar Arks',
    requirement: 'Achieve the Exodus Fleet ending',
    curatorNote: 'Cargo manifests tracing four ark hulls packed with archive chests and surviving families.',
    evaluate: (s) => s.epilogue?.endingId === 'exodus_fleet',
  },
  {
    id: 'cur_iron_dawn_blade',
    title: 'The Bloomery Dawn Blade',
    requirement: 'Achieve the Iron Dawn ending',
    curatorNote: 'An early hammered iron spearhead freed from shattered eastern tin roads.',
    evaluate: (s) => s.epilogue?.endingId === 'iron_dawn',
  },
  {
    id: 'cur_new_peoples_treaty',
    title: 'Seal of Two Peoples',
    requirement: 'Achieve the New Peoples ending',
    curatorNote: 'A bilingual clay pact uniting Bronze Age citizens with settled feathered-helm newcomers.',
    evaluate: (s) => s.epilogue?.endingId === 'new_peoples',
  },
  {
    id: 'cur_sanctuary_two_kings',
    title: 'Sanctuary of Two Kings',
    requirement: 'Grant sanctuary to an exiled rival monarch',
    curatorNote: 'Paired royal signet rings discovered side by side inside the inner guest wing.',
    evaluate: (s) => s.narrativeFlags.includes('exiled_king_sanctuary'),
  },
  {
    id: 'cur_harbor_chain_link',
    title: 'The Scorched Boom Link',
    requirement: 'Spring a Harbor Chain Trap against raiders',
    curatorNote: 'A warped bronze link pulled from the silt of the inner anchorage.',
    evaluate: (s) => s.narrativeFlags.includes('harbor_chain_trap_sprung'),
  },
  {
    id: 'cur_smuggler_cipher',
    title: 'The Smuggler’s Cipher Shard',
    requirement: 'Trade through the Underground Smuggler’s Cove',
    curatorNote: 'Coded oil-and-tin tallies hidden beneath cracked jetty stones.',
    evaluate: (s) => s.narrativeFlags.includes('smuggler_cove_ledgers'),
  },
  {
    id: 'cur_darkened_sun',
    title: 'The Bronze Noon Eclipse',
    requirement: 'Endure the rare Solar Eclipse omen',
    curatorNote: 'A dated astronomical shard confirming the sky turned bronze at high noon.',
    evaluate: (s) => s.narrativeFlags.includes('solar_eclipse_endured'),
  },
  {
    id: 'cur_counterfeit_cylinder',
    title: 'The Crooked Hematite Seal',
    requirement: 'Have a Whisper Network counterfeit seal exposed',
    curatorNote: 'A duplicate carving whose slightly tilted lion betrayed a palace spy.',
    evaluate: (s) => s.narrativeFlags.includes('forgery_exposed'),
  },
];

export function evaluateUnlockedCuriosities(state: GameState): string[] {
  return MUSEUM_CURIOSITIES.filter((c) => c.evaluate(state)).map((c) => c.id);
}
