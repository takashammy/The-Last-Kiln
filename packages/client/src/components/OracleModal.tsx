import { getFxSprite, getUiSprite } from '../assets/assetManifest';
import { useGameStore } from '../store/gameStore';

export function OracleModal() {
  const game = useGameStore((s) => s.game);
  const dispatch = useGameStore((s) => s.dispatch);

  const oracle = game.rituals?.activeOracle;
  const eclipse = game.rituals?.activeEclipse;
  if (!oracle && !eclipse) return null;

  if (eclipse) {
    const eclipseImg = getFxSprite('fx_solar_eclipse');
    return (
      <div className="clash-modal-backdrop" style={{ zIndex: 92, pointerEvents: 'auto' }} role="dialog" aria-modal="true" aria-label="Solar Eclipse">
        <div className="envoy-modal-card eclipse-modal-card">
          <div className="decree-kicker" style={{ textAlign: 'center', color: '#f2b866' }}>
            CELESTIAL OMEN • RARE SOLAR ECLIPSE
          </div>
          {eclipseImg && (
            <img src={eclipseImg} alt="Darkened sun eclipse" className="eclipse-hero-img" />
          )}
          <h2 className="display-font" style={{ textAlign: 'center', fontSize: '1.35rem', color: '#fff3dc' }}>
            {eclipse.title}
          </h2>
          <p style={{ textAlign: 'center', fontSize: '0.9rem', lineHeight: 1.48, color: '#e6d4b8' }}>
            {eclipse.description}
          </p>
          <div className="oracle-btn-col">
            <button
              type="button"
              id="btn-eclipse-penitence"
              className="btn-primary-cta"
              onClick={() => dispatch({ type: 'RESOLVE_SOLAR_ECLIPSE', choice: 'penitence' })}
            >
              Order Temple Penitence (-25 Grain → +12 Mandate)
            </button>
            <button
              type="button"
              id="btn-eclipse-scholar"
              className="btn-subtle"
              onClick={() => dispatch({ type: 'RESOLVE_SOLAR_ECLIPSE', choice: 'scholar_calm' })}
            >
              Publish Astronomical Records (+10 Literacy, +8 Mandate)
            </button>
            <button
              type="button"
              id="btn-eclipse-exploit"
              className="btn-subtle"
              onClick={() => dispatch({ type: 'RESOLVE_SOLAR_ECLIPSE', choice: 'exploit_awe' })}
            >
              Exploit Sacred Awe (+30 Silver, -8 Mandate)
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!oracle) return null;
  const liverImg = getUiSprite('clay_liver_oracle');
  const showClue = game.pillars.literacy.tier >= 3 || game.ministers.archivist.status === 'loyal';

  return (
    <div className="clash-modal-backdrop" style={{ zIndex: 91, pointerEvents: 'auto' }} role="dialog" aria-modal="true" aria-label="Annual Clay Liver Oracle">
      <div className="envoy-modal-card">
        <div className="stepper-row" style={{ alignItems: 'center', gap: '12px' }}>
          {liverImg && (
            <img src={liverImg} alt="Inscribed clay liver divination model" className="oracle-liver-img" />
          )}
          <div style={{ flex: 1 }}>
            <div className="decree-kicker">ANNUAL SPRING DIVINATION • YEAR {game.yearIndex}</div>
            <h2 className="display-font" style={{ fontSize: '1.22rem' }}>{oracle.title}</h2>
            {showClue && (
              <div style={{ fontSize: '0.76rem', color: '#2b5e4c', fontWeight: 600, marginBlockStart: '4px' }}>
                Scholarly Clue: {oracle.scholarlyClue}
              </div>
            )}
          </div>
        </div>
        <div className="oracle-btn-col">
          <button
            type="button"
            id="btn-oracle-a"
            className="btn-subtle oracle-choice-btn"
            onClick={() => dispatch({ type: 'RESOLVE_LIVER_ORACLE', choice: 'heed_a' })}
          >
            <strong>Heed First Omen:</strong> “{oracle.prophecyA}”
          </button>
          <button
            type="button"
            id="btn-oracle-b"
            className="btn-subtle oracle-choice-btn"
            onClick={() => dispatch({ type: 'RESOLVE_LIVER_ORACLE', choice: 'heed_b' })}
          >
            <strong>Heed Second Omen:</strong> “{oracle.prophecyB}”
          </button>
          <button
            type="button"
            id="btn-oracle-dismiss"
            className="btn-subtle"
            onClick={() => dispatch({ type: 'RESOLVE_LIVER_ORACLE', choice: 'dismiss_priests' })}
          >
            Dismiss the Priests (+15 Silver, -5 Mandate)
          </button>
        </div>
      </div>
    </div>
  );
}
