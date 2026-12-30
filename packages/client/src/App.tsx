import { useEffect, useState } from 'react';
import { KINGDOMS } from '@last-kiln/sim';
import type { SceneBackdropKey } from './assets/assetManifest';
import { ArchiveDrawerDialog } from './components/ArchiveDrawerDialog';
import { CourtClashModal } from './components/CourtClashModal';
import { DismantleDialog } from './components/DismantleDialog';
import { EpilogueView } from './components/EpilogueView';
import { ExcavationTrenchView } from './components/ExcavationTrenchView';
import { FirstTurnGuide } from './components/FirstTurnGuide';
import { KilnDeskStage } from './components/KilnDeskStage';
import { MuseumWingView } from './components/MuseumWingView';
import { OracleModal } from './components/OracleModal';
import { PalaceDecreesStage } from './components/PalaceDecreesStage';
import { PhaseFooter } from './components/PhaseFooter';
import { PillarRail } from './components/PillarRail';
import { ReckoningStage } from './components/ReckoningStage';
import { ReliefMapStage } from './components/ReliefMapStage';
import { RightTray } from './components/RightTray';
import { SettingsMenuDialog } from './components/SettingsMenuDialog';
import { TabletopStage25D } from './components/TabletopStage25D';
import { TitleScreen } from './components/TitleScreen';
import { TopArchiveBar } from './components/TopArchiveBar';
import { useGameStore } from './store/gameStore';

export function App() {
  const screen = useGameStore((s) => s.screen);
  const game = useGameStore((s) => s.game);
  const archivistClarity = useGameStore((s) => s.archivistClarity);
  const lighting25D = useGameStore((s) => s.lighting25D);
  const kilnFlashing = useGameStore((s) => s.kilnFlashing);
  const liveAnnouncement = useGameStore((s) => s.liveAnnouncement);
  const [excavationDone, setExcavationDone] = useState(false);

  // Keep viewport cleanly anchored to Top Archive Bar on screen & phase transitions
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (game.phase !== 'epilogue') {
      setExcavationDone(false);
    }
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

  const literacyTier = game.pillars.literacy.tier;

  const activeScene: SceneBackdropKey =
    screen === 'title'
      ? 'title'
      : game.phase === 'epilogue'
        ? 'epilogue'
        : literacyTier === 1
          ? 'literacy_decay_t1'
          : game.phase === 'kiln_desk'
            ? game.era === 'iron_rebirth'
              ? 'desk_iron_rebirth'
              : game.kingdomId === 'ugarit'
                ? 'kiln_desk'
                : (`desk_${game.kingdomId}` as SceneBackdropKey)
            : game.phase === 'relief_map'
              ? 'relief_map'
              : game.phase === 'palace_decrees'
                ? game.globalCollapseIndex > 70
                  ? 'siege_twilight'
                  : 'decrees_court'
                : 'reckoning_kiln';

  const backdrop = (
    <TabletopStage25D
      scene={activeScene}
      globalCollapseIndex={screen === 'title' ? 18 : game.globalCollapseIndex}
      literacyTier={screen === 'title' ? 4 : literacyTier}
      era={screen === 'title' ? 'bronze_collapse' : game.era}
      kilnFlashing={kilnFlashing}
      enabled={lighting25D}
      lockProjection={screen === 'playing' && game.phase === 'relief_map'}
    />
  );

  if (screen === 'title') {
    return (
      <>
        {backdrop}
        <TitleScreen />
        <div className="visually-hidden" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
      </>
    );
  }

  if (screen === 'museum') {
    return (
      <>
        {backdrop}
        <MuseumWingView onClose={() => useGameStore.getState().returnToTitle()} />
        <div className="visually-hidden" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
      </>
    );
  }

  if (game.phase === 'epilogue') {
    return (
      <>
        {backdrop}
        {excavationDone ? (
          <EpilogueView />
        ) : (
          <ExcavationTrenchView onComplete={() => setExcavationDone(true)} />
        )}
        <div className="visually-hidden" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
      </>
    );
  }

  return (
    <>
      {backdrop}
      <div
        className="desk-shell"
        data-phase={game.phase}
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
            <FirstTurnGuide />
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
        <SettingsMenuDialog />
        <CourtClashModal />
        <OracleModal />
        <div className="decay-vignette" aria-hidden="true" />
        {kilnFlashing && <div className="kiln-flash-overlay" aria-hidden="true" />}

        <div className="visually-hidden" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
      </div>
    </>
  );
}

export default App;
