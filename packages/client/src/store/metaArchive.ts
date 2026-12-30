import type {
  CustomSealConfig,
  FiredTabletRecord,
  GameState,
  GhostDynastyEcho,
  KingdomId,
  LegacyEndingId,
  MuseumVerdictId,
} from '@last-kiln/sim';
import { KINGDOMS } from '@last-kiln/sim';

const META_KEY = 'the-last-kiln-meta-v1';

export interface DynastyArchiveEntry {
  id: string;
  timestamp: string;
  kingdomId: KingdomId;
  kingdomName: string;
  ruler: string;
  endingId: LegacyEndingId;
  endingTitle: string;
  outcomeTier: string;
  customSeal: CustomSealConfig;
  verdictId: MuseumVerdictId;
  verdictTitle: string;
  turnsSurvived: number;
  maxTurns: number;
  tablets: FiredTabletRecord[];
  archaeologistNotes: string[];
  unlockedCuriosities: string[];
}

export interface MetaArchiveData {
  dynasties: DynastyArchiveEntry[];
  unlockedCuriosities: string[];
  ghostEchoesEnabled: boolean;
}

const DEFAULT_META: MetaArchiveData = {
  dynasties: [],
  unlockedCuriosities: [],
  ghostEchoesEnabled: true,
};

export function loadMetaArchive(): MetaArchiveData {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return { ...DEFAULT_META };
    const parsed = JSON.parse(raw) as Partial<MetaArchiveData>;
    return {
      dynasties: Array.isArray(parsed.dynasties) ? parsed.dynasties : [],
      unlockedCuriosities: Array.isArray(parsed.unlockedCuriosities)
        ? parsed.unlockedCuriosities
        : [],
      ghostEchoesEnabled:
        typeof parsed.ghostEchoesEnabled === 'boolean' ? parsed.ghostEchoesEnabled : true,
    };
  } catch {
    return { ...DEFAULT_META };
  }
}

export function saveMetaArchive(data: MetaArchiveData): void {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

export function setGhostEchoesEnabled(enabled: boolean): MetaArchiveData {
  const current = loadMetaArchive();
  const next: MetaArchiveData = { ...current, ghostEchoesEnabled: enabled };
  saveMetaArchive(next);
  return next;
}

export function getSavedGhostEchoes(): GhostDynastyEcho[] {
  const meta = loadMetaArchive();
  if (!meta.ghostEchoesEnabled || meta.dynasties.length === 0) return [];
  return meta.dynasties.slice(0, 3).map((d) => ({
    id: d.id,
    kingdomId: d.kingdomId,
    ruler: d.ruler,
    endingId: d.endingId,
    endingTitle: d.endingTitle,
    customSeal: d.customSeal,
    verdictId: d.verdictId,
    turnsSurvived: d.turnsSurvived,
  }));
}

export function recordCompletedDynasty(
  game: GameState,
  unlockedCuriosities: string[] = [],
): MetaArchiveData {
  const current = loadMetaArchive();
  if (!game.epilogue) return current;

  const entryId = `${game.seedProfile.seed}-${game.kingdomId}-${game.turn}`;
  if (current.dynasties.some((d) => d.id === entryId)) {
    return current;
  }

  const kingdom = KINGDOMS[game.kingdomId];
  const entry: DynastyArchiveEntry = {
    id: entryId,
    timestamp: new Date().toISOString(),
    kingdomId: game.kingdomId,
    kingdomName: kingdom.name,
    ruler: kingdom.ruler,
    endingId: game.epilogue.endingId,
    endingTitle: game.epilogue.title,
    outcomeTier: game.epilogue.outcomeTier,
    customSeal: game.customSeal,
    verdictId: game.epilogue.museumVerdict?.id ?? 'honest_archive',
    verdictTitle: game.epilogue.museumVerdict?.title ?? 'The Honest Archive',
    turnsSurvived: game.epilogue.scores.turnsSurvived,
    maxTurns: game.maxTurns,
    tablets: game.epilogue.tablets.slice(0, 8),
    archaeologistNotes: game.epilogue.archaeologistNotes ?? [],
    unlockedCuriosities,
  };

  const mergedCuriosities = Array.from(
    new Set([...current.unlockedCuriosities, ...unlockedCuriosities]),
  );

  const next: MetaArchiveData = {
    ...current,
    dynasties: [entry, ...current.dynasties].slice(0, 12),
    unlockedCuriosities: mergedCuriosities,
  };
  saveMetaArchive(next);
  return next;
}
