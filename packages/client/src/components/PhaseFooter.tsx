import type { TurnPhase } from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';

const STEPS: { id: TurnPhase; label: string }[] = [
  { id: 'kiln_desk', label: '1. The Kiln Desk' },
  { id: 'relief_map', label: '2. Relief Map & Alloy' },
  { id: 'palace_decrees', label: '3. Palace Decrees' },
  { id: 'seasons_reckoning', label: '4. Season’s Reckoning' },
];

export function PhaseFooter() {
  const game = useGameStore((s) => s.game);
  const dispatch = useGameStore((s) => s.dispatch);

  const currentIdx = STEPS.findIndex((st) => st.id === game.phase);
  const unansweredMandatory = game.activeDispatches.some(
    (d) => d.mandatory && !d.answeredChoiceId,
  );
  const hasPendingCollapse = game.pendingPillarDowngrades.length > 0;
  const unresolvedCrisis = Boolean(game.activeCrisis && !game.activeCrisis.resolvedStanceId);

  let ctaLabel = '';
  let ctaDisabled = false;
  let onCta = () => {};

  if (game.phase === 'kiln_desk') {
    ctaLabel = unansweredMandatory
      ? 'Seal Mandatory Dispatches First'
      : 'Open Relief Map →';
    ctaDisabled = unansweredMandatory;
    onCta = () => dispatch({ type: 'ADVANCE_TO_RELIEF_MAP' });
  } else if (game.phase === 'relief_map') {
    ctaLabel = 'Convene Palace Decrees →';
    onCta = () => dispatch({ type: 'ADVANCE_TO_DECREES' });
  } else if (game.phase === 'palace_decrees') {
    ctaLabel = hasPendingCollapse
      ? 'Break Collapsing Pillar Seal First'
      : 'Enter Season’s Reckoning →';
    ctaDisabled = hasPendingCollapse;
    onCta = () => dispatch({ type: 'ADVANCE_TO_RECKONING' });
  } else if (game.phase === 'seasons_reckoning') {
    ctaLabel = unresolvedCrisis
      ? 'Choose Tactical Crisis Stance'
      : 'Fire the Royal Kiln → Next Season';
    ctaDisabled = unresolvedCrisis;
    onCta = () => dispatch({ type: 'FIRE_KILN' });
  }

  return (
    <footer className="phase-footer">
      <nav aria-label="Seasonal Turn Phases" className="phase-stepper">
        {STEPS.map((st, idx) => (
          <span
            key={st.id}
            className="phase-step-pill"
            data-current={st.id === game.phase}
            data-complete={idx < currentIdx}
            aria-current={st.id === game.phase ? 'step' : undefined}
          >
            {st.label}
          </span>
        ))}
      </nav>

      <button
        type="button"
        id="btn-phase-advance"
        className="btn-primary-cta"
        disabled={ctaDisabled}
        onClick={onCta}
      >
        {ctaLabel}
      </button>
    </footer>
  );
}
