import vignetteEarthquake from './vignette-earthquake.png';
import vignetteExodusFleet from './vignette-exodus-fleet.png';
import vignetteHollowFortress from './vignette-hollow-fortress.png';
import vignetteIronDawn from './vignette-iron-dawn.png';
import vignetteKilnArchive from './vignette-kiln-archive.png';
import vignetteNewPeoples from './vignette-new-peoples.png';
import vignetteSeaPeoples from './vignette-sea-peoples.png';

export const VIGNETTES = {
  kilnArchive: vignetteKilnArchive,
  seaPeoples: vignetteSeaPeoples,
  earthquake: vignetteEarthquake,
  ironDawn: vignetteIronDawn,
  exodusFleet: vignetteExodusFleet,
  newPeoples: vignetteNewPeoples,
  hollowFortress: vignetteHollowFortress,
} as const;
