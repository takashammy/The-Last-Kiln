import { z } from 'zod';
import { CHAIN_AND_KINGDOM_DISPATCHES } from './dispatchesChains.js';
import { CORE_DISPATCHES, type DispatchTemplate } from './dispatchesCore.js';
import { DROP2_STORY_CHAINS } from './dispatchesDrop2Chains.js';
import { DROP3_KINGDOM_DISPATCHES } from './dispatchesDrop3Kingdoms.js';
import { DROP4_COURT_CLASH_DISPATCHES } from './courtVoicesAndRumors.js';
import { DROP5_REBIRTH_DISPATCHES } from './dispatchesDrop5Rebirth.js';
import { KINGDOM_DISPATCHES } from './dispatchesKingdoms.js';
import { REBIRTH_AND_COURT_DISPATCHES } from './dispatchesRebirth.js';

export type { DispatchTemplate };
export {
  DROP2_STORY_CHAINS,
  DROP3_KINGDOM_DISPATCHES,
  DROP4_COURT_CLASH_DISPATCHES,
  DROP5_REBIRTH_DISPATCHES,
};

const NodeIdEnum = z.enum([
  'ugarit',
  'hattusa',
  'carchemish',
  'alashiya',
  'pi_ramesses',
  'mycenae',
  'assyria',
]);

const ResourceIdEnum = z.enum(['grain', 'copper', 'tin', 'timber', 'silver', 'bronze']);
const KingdomIdEnum = z.enum(['ugarit', 'hattusa', 'egypt', 'alashiya']);
const PillarTierEnum = z.union([z.literal(4), z.literal(3), z.literal(2), z.literal(1)]);

const DispatchChoiceSchema = z.object({
  id: z.string(),
  label: z.string(),
  tone: z.enum(['aid', 'bargain', 'refuse', 'bold', 'note']),
  stakesSummary: z.string(),
  effect: z.object({
    resources: z
      .object({
        grain: z.number().optional(),
        copper: z.number().optional(),
        tin: z.number().optional(),
        timber: z.number().optional(),
        silver: z.number().optional(),
        bronze: z.number().optional(),
      })
      .optional(),
    legitimacy: z.number().optional(),
    citadelIntegrity: z.number().optional(),
    scribes: z.number().optional(),
    ironPips: z.number().optional(),
    exodusArks: z.number().optional(),
    settledFederates: z.number().optional(),
    pillarStability: z
      .object({
        metallurgy: z.number().optional(),
        literacy: z.number().optional(),
        maritime: z.number().optional(),
        agriculture: z.number().optional(),
        diplomacy: z.number().optional(),
      })
      .optional(),
    nodeTrust: z
      .object({
        ugarit: z.number().optional(),
        hattusa: z.number().optional(),
        carchemish: z.number().optional(),
        alashiya: z.number().optional(),
        pi_ramesses: z.number().optional(),
        mycenae: z.number().optional(),
        assyria: z.number().optional(),
      })
      .optional(),
    nodeStability: z
      .object({
        ugarit: z.number().optional(),
        hattusa: z.number().optional(),
        carchemish: z.number().optional(),
        alashiya: z.number().optional(),
        pi_ramesses: z.number().optional(),
        mycenae: z.number().optional(),
        assyria: z.number().optional(),
      })
      .optional(),
    createObligation: z
      .object({
        targetNode: NodeIdEnum,
        resource: ResourceIdEnum,
        amount: z.number().positive(),
        dueInTurns: z.number().int().positive(),
        label: z.string(),
      })
      .optional(),
    spawnRefugees: z.number().optional(),
    setFlag: z.string().optional(),
    archiveQuote: z.string().optional(),
  }),
});

const DispatchTemplateSchema = z.object({
  id: z.string(),
  minTurn: z.number().int().min(1),
  maxTurn: z.number().int().min(1),
  weight: z.number().positive(),
  senderNode: z.union([NodeIdEnum, z.literal('palace')]),
  senderName: z.string(),
  senderTitle: z.string(),
  seal: z.enum(['ugarit', 'hattusa', 'egypt', 'alashiya', 'carchemish', 'sea_peoples', 'scribe', 'foundry']),
  transitLag: z.number().int().min(0).max(3),
  title: z.string(),
  body: z.string().min(40),
  oralRumorNote: z.string().optional(),
  chainTag: z.string().optional(),
  mandatory: z.boolean(),
  highlightNodes: z.array(NodeIdEnum),
  highlightResources: z.array(ResourceIdEnum),
  requiresAliveNode: NodeIdEnum.optional(),
  kingdomOnly: z.array(KingdomIdEnum).optional(),
  eraOnly: z.enum(['bronze_collapse', 'iron_rebirth']).optional(),
  requiresFlags: z.array(z.string()).optional(),
  forbidsFlags: z.array(z.string()).optional(),
  requiresMaxLiteracyTier: PillarTierEnum.optional(),
  requiresTinCollapsed: z.boolean().optional(),
  choices: z.array(DispatchChoiceSchema).min(2).max(3),
});

export const DISPATCH_TEMPLATES: DispatchTemplate[] = [
  ...CORE_DISPATCHES,
  ...CHAIN_AND_KINGDOM_DISPATCHES,
  ...DROP2_STORY_CHAINS,
  ...DROP3_KINGDOM_DISPATCHES,
  ...DROP4_COURT_CLASH_DISPATCHES,
  ...DROP5_REBIRTH_DISPATCHES,
  ...KINGDOM_DISPATCHES,
  ...REBIRTH_AND_COURT_DISPATCHES,
].map((d) => DispatchTemplateSchema.parse(d));
