import { computeTurnForecast } from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';

export function RightTray() {
  const game = useGameStore((s) => s.game);
  const dispatch = useGameStore((s) => s.dispatch);
  const setArchiveDrawerOpen = useGameStore((s) => s.setArchiveDrawerOpen);

  const forecast = computeTurnForecast(game);
  const latestTablet = game.firedTablets[game.firedTablets.length - 1];
  const openObligations = game.pendingObligations.filter((o) => !o.fulfilled);

  const canFireFromTray =
    game.phase === 'seasons_reckoning' &&
    (!game.activeCrisis || Boolean(game.activeCrisis.resolvedStanceId));

  return (
    <aside className="right-tray" aria-label="Palace Desk Status & Royal Kiln">
      {/* Survival Pivots Tracker */}
      <div className="panel-surface" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <h2 className="panel-title">Endgame Pivots</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem' }}>
          <div className="stepper-row">
            <span>Bloomery Iron</span>
            <strong className="tabular">
              {game.ironStage === 'tempered'
                ? 'Tempered ✓'
                : game.ironStage === 'early'
                  ? 'Early Iron'
                  : `${game.ironPips}/12 Pips`}
            </strong>
          </div>
          <div className="stepper-row">
            <span>Exodus Arks</span>
            <strong className="tabular">{game.exodusArks}/4 Hulls</strong>
          </div>
          <div className="stepper-row">
            <span>Settled Federates</span>
            <strong className="tabular">{game.settledFederates}/2 Pacts</strong>
          </div>
          <div className="stepper-row">
            <span>Refugees Sheltered</span>
            <strong className="tabular">{game.refugeesSaved}</strong>
          </div>
          <div className="stepper-row">
            <span>Home Forces</span>
            <strong className="tabular">
              {forecast.galleysAvailable} Gal • {forecast.chariotsAvailable} Char
            </strong>
          </div>
        </div>
      </div>

      {/* Pending Oaths & Maritime Transit */}
      <div className="panel-surface" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <h2 className="panel-title">Oaths & Sea Transit</h2>
        {openObligations.length === 0 && game.inTransit.length === 0 ? (
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            No pending treaty deliveries or ships at sea.
          </p>
        ) : (
          <ul style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.78rem' }}>
            {openObligations.map((ob) => (
              <li
                key={ob.id}
                style={{
                  padding: '6px 8px',
                  background: 'var(--crimson-100)',
                  border: '1px solid var(--crimson-500)',
                  borderRadius: '2px',
                }}
              >
                <strong>Oath Due T{ob.dueOnTurn}:</strong> {ob.label} ({ob.amount} {ob.resource})
              </li>
            ))}
            {game.inTransit.map((s) => (
              <li
                key={s.id}
                style={{
                  padding: '6px 8px',
                  background: 'var(--surface-recessed)',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: '2px',
                }}
              >
                +{s.amount} {s.resource.toUpperCase()} from {game.nodes[s.from].name} (Arrives T
                {s.arrivesOnTurn})
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* The Royal Kiln Firebox */}
      <div className="kiln-box">
        <div className="stepper-row">
          <h2 className="panel-title" style={{ color: '#E7D1A0' }}>
            The Royal Kiln
          </h2>
          <span className="tabular" style={{ fontSize: '0.74rem', color: '#E89238' }}>
            {game.firedTablets.length} Fired
          </span>
        </div>

        <p style={{ fontSize: '0.8rem', color: '#DDD2BC', lineHeight: 1.45 }}>
          {latestTablet
            ? `“${latestTablet.quote}”`
            : 'Wet clay tablets wait for the furnace. Every decree you seal will outlive your dynasty by 3,000 years.'}
        </p>

        <button
          type="button"
          id="btn-open-archive-drawer"
          style={{
            background: 'rgb(255 247 236 / 0.1)',
            color: '#E7D1A0',
            borderColor: 'rgb(231 209 160 / 0.4)',
            fontSize: '0.76rem',
            paddingBlock: '5px',
          }}
          onClick={() => setArchiveDrawerOpen(true)}
        >
          Inspect Fired Clay Archive ({game.firedTablets.length})
        </button>

        {canFireFromTray && (
          <button
            type="button"
            id="btn-fire-kiln-tray"
            className="kiln-btn"
            onClick={() => dispatch({ type: 'FIRE_KILN' })}
          >
            Fire Kiln → Season {game.turn + 1}
          </button>
        )}
      </div>
    </aside>
  );
}
