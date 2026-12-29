import { useEffect } from 'react';
import { KINGDOMS } from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';

const ONBOARDING_KEY = 'last_kiln_onboarding_dismissed_v1';

export function SettingsMenuDialog() {
  const open = useGameStore((s) => s.settingsMenuOpen);
  const setOpen = useGameStore((s) => s.setSettingsMenuOpen);
  const game = useGameStore((s) => s.game);
  const muted = useGameStore((s) => s.muted);
  const ambienceOn = useGameStore((s) => s.ambienceOn);
  const lighting25D = useGameStore((s) => s.lighting25D);
  const archivistClarity = useGameStore((s) => s.archivistClarity);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const toggleAmbience = useGameStore((s) => s.toggleAmbience);
  const toggleLighting25D = useGameStore((s) => s.toggleLighting25D);
  const toggleArchivistClarity = useGameStore((s) => s.toggleArchivistClarity);
  const returnToTitle = useGameStore((s) => s.returnToTitle);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open) return null;

  const kingdom = KINGDOMS[game.kingdomId];

  const resetScribeGuide = () => {
    try {
      window.localStorage.removeItem(ONBOARDING_KEY);
    } catch {
      // Ignore storage errors
    }
    setOpen(false);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-menu-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="settings-menu-modal">
        <div className="stepper-row" style={{ marginBlockEnd: '6px' }}>
          <div>
            <div className="decree-kicker" style={{ color: '#e4b168' }}>
              ROYAL ARCHIVE MENU • {kingdom.name.toUpperCase()} ({game.yearBce} BCE)
            </div>
            <h2 id="settings-menu-title" className="display-font" style={{ fontSize: '1.28rem', color: '#fff4de', marginBlockStart: '2px' }}>
              Settings &amp; Chronicle Options
            </h2>
          </div>
          <button
            type="button"
            id="btn-close-settings"
            className="btn-subtle"
            onClick={() => setOpen(false)}
          >
            Resume Reign
          </button>
        </div>

        <div className="settings-toggle-grid">
          <div className="settings-row">
            <div>
              <strong className="settings-label">Sound Effects &amp; Clay Foley</strong>
              <div className="settings-desc">Stylus taps, cylinder seal rolls, and kiln furnace firing.</div>
            </div>
            <button type="button" className="btn-subtle" aria-pressed={!muted} onClick={toggleMute}>
              {muted ? 'Muted' : 'Sound On'}
            </button>
          </div>

          <div className="settings-row">
            <div>
              <strong className="settings-label">Hurrian Lyre &amp; Hearth Ambience</strong>
              <div className="settings-desc">Adaptive Bronze Age lyre motifs and crackling kiln firelight.</div>
            </div>
            <button type="button" className="btn-subtle" aria-pressed={ambienceOn} onClick={toggleAmbience}>
              {ambienceOn ? 'Lyre On' : 'Lyre Off'}
            </button>
          </div>

          <div className="settings-row">
            <div>
              <strong className="settings-label">2.5D Firelight &amp; Tabletop Parallax</strong>
              <div className="settings-desc">Dynamic ember lighting and sculpted relief depth across scenes.</div>
            </div>
            <button type="button" className="btn-subtle" aria-pressed={lighting25D} onClick={toggleLighting25D}>
              {lighting25D ? '2.5D On' : '2.5D Off'}
            </button>
          </div>

          <div className="settings-row">
            <div>
              <strong className="settings-label">Archivist Clarity (Accessibility)</strong>
              <div className="settings-desc">Display exact stockpile numbers even as Literacy erodes.</div>
            </div>
            <button type="button" className="btn-subtle" aria-pressed={archivistClarity} onClick={toggleArchivistClarity}>
              {archivistClarity ? 'Clarity On' : 'Clarity Off'}
            </button>
          </div>
        </div>

        <div className="settings-footer-actions">
          <button type="button" className="btn-subtle" onClick={resetScribeGuide}>
            Reset First-Turn Scribe’s Note
          </button>
          <button
            type="button"
            id="btn-settings-return-title"
            className="kiln-btn"
            onClick={() => {
              setOpen(false);
              returnToTitle();
            }}
          >
            Save &amp; Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}
