import { useState } from 'react';
import type { TurnPhase } from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';

const STORAGE_KEY = 'last_kiln_onboarding_dismissed_v1';

const PHASE_HINTS: Partial<Record<TurnPhase, { label: string; text: string }>> = {
  kiln_desk: {
    label: 'SCRIBE’S NOTE • STEP 1 OF 4',
    text: 'Read each clay dispatch in your Courier Basket and stamp one royal reply before opening the War-Table Map.',
  },
  relief_map: {
    label: 'SCRIBE’S NOTE • STEP 2 OF 4',
    text: 'Inspect sea-lane risks, smelt Copper & Tin into Bronze or invest in Bloomery Iron, then convene Palace Decrees.',
  },
  palace_decrees: {
    label: 'SCRIBE’S NOTE • STEP 3 OF 4',
    text: 'Hold to roll your royal cylinder seal on any emergency decree (irreversible once impressed), or proceed to Season’s Reckoning.',
  },
  seasons_reckoning: {
    label: 'SCRIBE’S NOTE • STEP 4 OF 4',
    text: 'Resolve any seasonal crisis, then Fire the Royal Kiln to bake this season’s wet clay tablets into permanent history.',
  },
};

export function FirstTurnGuide() {
  const turn = useGameStore((s) => s.game.turn);
  const phase = useGameStore((s) => s.game.phase);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (dismissed || turn !== 1) return null;
  const hint = PHASE_HINTS[phase];
  if (!hint) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // Ignore storage failures in private windows
    }
  };

  return (
    <aside className="first-turn-guide" aria-label="First-turn scribe orientation">
      <div className="first-turn-guide-copy">
        <span className="first-turn-guide-tag">{hint.label}</span>
        <span className="first-turn-guide-text">{hint.text}</span>
      </div>
      <button
        type="button"
        id="btn-dismiss-scribe-guide"
        className="first-turn-guide-dismiss"
        onClick={dismiss}
      >
        Dismiss
      </button>
    </aside>
  );
}
