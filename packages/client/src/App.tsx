import { useEffect } from 'react';
import { KINGDOMS } from '@last-kiln/sim';
import { ArchiveDrawerDialog } from './components/ArchiveDrawerDialog';
import { DismantleDialog } from './components/DismantleDialog';
import { EpilogueView } from './components/EpilogueView';
import { KilnDeskStage } from './components/KilnDeskStage';
import { PalaceDecreesStage } from './components/PalaceDecreesStage';
import { PhaseFooter } from './components/PhaseFooter';
import { PillarRail } from './components/PillarRail';
import { ReckoningStage } from './components/ReckoningStage';
import { ReliefMapStage } from './components/ReliefMapStage';
import { RightTray } from './components/RightTray';
import { TitleScreen } from './components/TitleScreen';
import { TopArchiveBar } from './components/TopArchiveBar';
import { useGameStore } from './store/gameStore';

export function App() {
  const screen = useGameStore((s) => s.screen);
  const game = useGameStore((s) => s.game);
  const archivistClarity = useGameStore((s) => s.archivistClarity);
  const kilnFlashing = useGameStore((s) => s.kilnFlashing);
  const liveAnnouncement = useGameStore((s) => s.liveAnnouncement);

  // Keep viewport cleanly anchored to Top Archive Bar on screen & phase transitions
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen, game.phase]);

  // Sync dynamic document title per Modern Web Guidance SPA accessibility best practice
  useEffect(() => {
    if (screen === 'title') {
      document.title = 'The Last Kiln — The Bronze Age Collapse (c. 1192–1180 BCE)';
    } else if (game.phase === 'epilogue' && game.epilogue) {
      document.title = `${game.epilogue.title} | The Last Kiln`;
    } else {
      const k = KINGDOMS[game.kingdomId].name;
      document.title = `${k} • ${game.yearBce} BCE (${game.season}) | The Last Kiln`;
    }
  }, [screen, game.kingdomId, game.yearBce, game.season, game.phase, game.epilogue]);

  if (screen === 'title') {
    return (
      <>
        <TitleScreen />
        <div className="visually-hidden" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
      </>
    );
  }

  if (game.phase === 'epilogue') {
    return (
      <>
        <EpilogueView />
        <div className="visually-hidden" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
      </>
    );
  }

  const literacyTier = game.pillars.literacy.tier;

  return (
    <div
      className="desk-shell"
      data-literacy-tier={literacyTier}
      data-archivist-clarity={archivistClarity}
      data-writing-script={game.writingScript}
      data-era={game.era}
    >
      <a href="#main-stage" className="visually-hidden">
        Skip to active palace desk stage
      </a>

      <TopArchiveBar />

      <div className="desk-workspace">
        <PillarRail />

        <main id="main-stage" tabIndex={-1}>
          {game.phase === 'kiln_desk' && <KilnDeskStage />}
          {game.phase === 'relief_map' && <ReliefMapStage />}
          {game.phase === 'palace_decrees' && <PalaceDecreesStage />}
          {game.phase === 'seasons_reckoning' && <ReckoningStage />}
        </main>

        <RightTray />
      </div>

      <PhaseFooter />

      <DismantleDialog />
      <ArchiveDrawerDialog />
      <div className="decay-vignette" aria-hidden="true" />
      {kilnFlashing && <div className="kiln-flash-overlay" aria-hidden="true" />}

      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
    </div>
  );
}

export default App;
