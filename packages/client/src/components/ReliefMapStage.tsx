import { useState } from 'react';
import {
  BRONZE_BATCH_COPPER,
  BRONZE_BATCH_OUTPUT,
  BRONZE_BATCH_TIMBER,
  BRONZE_BATCH_TIN,
  computeTurnForecast,
  getEffectiveRoutePiracy,
  getExodusArkCost,
  getIronResearchCost,
  getRoutePartnerNode,
  getSuggestedRouteOrders,
  isRouteUsableByPlayer,
  SCRAP_BATCH_COPPER,
  SCRAP_BATCH_OUTPUT,
  SCRAP_BATCH_TIMBER,
  WALL_REPAIR_GAIN,
  WALL_REPAIR_TIMBER,
  type TradeRouteId,
} from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';
import { CourtAndDistrictsPanel } from './CourtAndDistrictsPanel';
import { ReliefMapCanvas } from './ReliefMapCanvas';

export function ReliefMapStage() {
  const game = useGameStore((s) => s.game);
  const selectedRouteId = useGameStore((s) => s.selectedRouteId);
  const setSelectedRoute = useGameStore((s) => s.setSelectedRoute);
  const dispatch = useGameStore((s) => s.dispatch);
  const [subTab, setSubTab] = useState<'map' | 'court'>('map');

  const forecast = computeTurnForecast(game);
  const hasPlotting = Object.values(game.ministers).some((m) => m.status === 'plotting');
  const playerRoutes = Object.values(game.routes).filter((r) =>
    getRoutePartnerNode(r, game.homeNode) !== null,
  );
  const activeRoute =
    (selectedRouteId ? game.routes[selectedRouteId] : null) ??
    playerRoutes.find((r) => isRouteUsableByPlayer(game, r)) ??
    playerRoutes[0]!;

  const partnerId = getRoutePartnerNode(activeRoute, game.homeNode);
  const partnerNode = partnerId ? game.nodes[partnerId] : null;
  const usable = isRouteUsableByPlayer(game, activeRoute);
  const suggestedOrders = getSuggestedRouteOrders(game, activeRoute);
  const piracyPct = Math.round(getEffectiveRoutePiracy(game, activeRoute) * 100);
  const ironCost = getIronResearchCost(game);
  const arkCost = getExodusArkCost(game);
  const canScrap = game.pillars.metallurgy.tier <= 2;

  return (
    <section aria-label="Phase 2: The Relief Map — Supply Chain, Alloy Crucible & Domestic Triage">
      <div className="subtab-bar" role="tablist" aria-label="Phase 2 Views">
        <button
          type="button"
          id="btn-p2-tab-map"
          role="tab"
          aria-selected={subTab === 'map'}
          className="subtab-btn"
          onClick={() => setSubTab('map')}
        >
          Relief Map & Alloy Foundry
        </button>
        <button
          type="button"
          id="btn-p2-tab-court"
          role="tab"
          aria-selected={subTab === 'court'}
          className="subtab-btn"
          onClick={() => setSubTab('court')}
        >
          Royal Court & Citadel Districts
          {hasPlotting && <span className="alert-dot" aria-label="Minister plotting" />}
        </button>
      </div>

      {subTab === 'court' ? (
        <CourtAndDistrictsPanel mode="map" />
      ) : (
        <>
          <ReliefMapCanvas interactive={true} />

          <div className="triage-grid">
            {/* 1. Selected Trade Route Dispatch Dial & Escorts */}
            <div className="panel-surface triage-box">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <h2 className="panel-title">Trade Artery & Escorts</h2>
            <select
              aria-label="Select trade route"
              value={activeRoute.id}
              onChange={(e) => setSelectedRoute(e.target.value as TradeRouteId)}
              style={{
                inlineSize: '100%',
                padding: '5px 8px',
                fontSize: '0.8rem',
                background: 'var(--surface-recessed)',
                border: '1px solid var(--border-strong)',
                borderRadius: '3px',
              }}
            >
              {playerRoutes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                  {r.status === 'snapped' ? ' [Snapped]' : r.status === 'strained' ? ' [!]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Partner: <strong>{partnerNode?.name}</strong> ({partnerNode?.status}) •{' '}
            {activeRoute.kind === 'sea' ? 'Sea Lane' : 'Overland Road'} ({activeRoute.transitTurns}T transit)
            {usable && (
              <>
                {' '}• Piracy/Bandit Risk: <strong className="tabular">{piracyPct}%</strong>
              </>
            )}
          </div>

          {!usable ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--crimson-500)', padding: '6px 0' }}>
              This trade artery is severed or closed by collapse.
            </div>
          ) : (
            <>
              <div className="stepper-row">
                <span style={{ fontSize: '0.82rem' }}>
                  {activeRoute.kind === 'sea' ? 'War Galley Escorts' : 'Chariot Guards'} (
                  {activeRoute.kind === 'sea' ? forecast.galleysAvailable : forecast.chariotsAvailable} home):
                </span>
                <div className="stepper-controls">
                  <button
                    type="button"
                    aria-label="Remove escort"
                    disabled={activeRoute.escortAssigned <= 0}
                    onClick={() =>
                      dispatch({
                        type: 'SET_ROUTE_ESCORT',
                        routeId: activeRoute.id,
                        count: activeRoute.escortAssigned - 1,
                      })
                    }
                  >
                    −
                  </button>
                  <strong className="tabular" style={{ minInlineSize: '20px', textAlign: 'center' }}>
                    {activeRoute.escortAssigned}
                  </strong>
                  <button
                    type="button"
                    aria-label="Assign escort"
                    disabled={
                      activeRoute.escortAssigned >= 2 ||
                      (activeRoute.kind === 'sea'
                        ? forecast.galleysAvailable <= 0
                        : forecast.chariotsAvailable <= 0)
                    }
                    onClick={() =>
                      dispatch({
                        type: 'SET_ROUTE_ESCORT',
                        routeId: activeRoute.id,
                        count: activeRoute.escortAssigned + 1,
                      })
                    }
                  >
                    +
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {suggestedOrders.map((ord, idx) => {
                  const isActive =
                    activeRoute.order?.mode === ord.mode &&
                    activeRoute.order?.sendResource === ord.sendResource &&
                    activeRoute.order?.receiveResource === ord.receiveResource;
                  const label =
                    ord.mode === 'aid'
                      ? `Send Aid: ${ord.sendAmount} ${ord.sendResource.toUpperCase()} → Bolster ${partnerNode?.name}`
                      : `Import ${ord.receiveAmount} ${ord.receiveResource?.toUpperCase()} (Pay ${ord.sendAmount} ${ord.sendResource.toUpperCase()})`;
                  return (
                    <button
                      key={idx}
                      type="button"
                      id={`btn-route-order-${activeRoute.id}-${idx}`}
                      className="seg-btn"
                      aria-pressed={isActive}
                      style={{ textAlign: 'start', paddingInline: '10px' }}
                      onClick={() =>
                        dispatch({
                          type: 'SET_ROUTE_ORDER',
                          routeId: activeRoute.id,
                          order: isActive ? undefined : ord,
                        })
                      }
                    >
                      {isActive ? '✓ STAGED: ' : ''}
                      {label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* 2. Foundry: 9:1 Bronze Alloy Crucible & Bloomery Iron Pivot */}
        <div className="panel-surface triage-box">
          <div className="stepper-row">
            <h2 className="panel-title">Foundry & Iron Crucible</h2>
            <span className="tabular" style={{ fontSize: '0.74rem', color: 'var(--clay-baked)' }}>
              {game.ironStage === 'tempered'
                ? 'TEMPERED IRON'
                : game.ironStage === 'early'
                  ? 'EARLY IRON'
                  : `Iron ${game.ironPips}/12`}
            </span>
          </div>

          <div className="stepper-row">
            <div style={{ fontSize: '0.82rem' }}>
              <strong>
                {game.allocations.useScrapSmelting ? 'Arsenical Copper Scrap' : 'Tin-Bronze Crucible'}
              </strong>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                {game.allocations.useScrapSmelting
                  ? `${SCRAP_BATCH_COPPER} Cu + ${SCRAP_BATCH_TIMBER} Timb → +${SCRAP_BATCH_OUTPUT} Brz`
                  : `${BRONZE_BATCH_COPPER} Cu + ${BRONZE_BATCH_TIN} Tin + ${BRONZE_BATCH_TIMBER} Timb → +${BRONZE_BATCH_OUTPUT} Brz`}
              </div>
            </div>
            <div className="stepper-controls">
              <button
                type="button"
                id="btn-bronze-minus"
                aria-label="Decrease bronze smelting batches"
                disabled={game.allocations.bronzeBatches <= 0}
                onClick={() =>
                  dispatch({
                    type: 'SET_BRONZE_BATCHES',
                    batches: game.allocations.bronzeBatches - 1,
                    useScrap: game.allocations.useScrapSmelting,
                  })
                }
              >
                −
              </button>
              <strong className="tabular" style={{ minInlineSize: '22px', textAlign: 'center' }}>
                {game.allocations.bronzeBatches}
              </strong>
              <button
                type="button"
                id="btn-bronze-plus"
                aria-label="Increase bronze smelting batches"
                onClick={() =>
                  dispatch({
                    type: 'SET_BRONZE_BATCHES',
                    batches: game.allocations.bronzeBatches + 1,
                    useScrap: game.allocations.useScrapSmelting,
                  })
                }
              >
                +
              </button>
            </div>
          </div>

          {canScrap && (
            <button
              type="button"
              className="btn-subtle"
              aria-pressed={game.allocations.useScrapSmelting}
              onClick={() =>
                dispatch({
                  type: 'SET_BRONZE_BATCHES',
                  batches: game.allocations.bronzeBatches,
                  useScrap: !game.allocations.useScrapSmelting,
                })
              }
            >
              {game.allocations.useScrapSmelting
                ? '✓ Using Tin-Free Arsenical Scrap'
                : 'Switch to Tin-Free Arsenical Scrap (T2)'}
            </button>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingBlockStart: '4px', borderBlockStart: '1px solid var(--border-hairline)' }}>
            <div className="iron-pip-track" role="img" aria-label={`Bloomery Iron Progress ${game.ironPips} of 12`}>
              {Array.from({ length: 12 }, (_, idx) => (
                <span key={idx} className="iron-pip" data-lit={idx < forecast.ironPipsNext} />
              ))}
            </div>
            <button
              type="button"
              id="btn-toggle-iron"
              className="seg-btn"
              aria-pressed={game.allocations.fundIronBloomery}
              disabled={game.ironPips >= 12}
              onClick={() =>
                dispatch({
                  type: 'TOGGLE_IRON_BLOOMERY',
                  enabled: !game.allocations.fundIronBloomery,
                })
              }
            >
              {game.ironPips >= 12
                ? '✓ Bloomery Iron Unlocked (Tin Dependency Broken)'
                : game.allocations.fundIronBloomery
                  ? `✓ Stoking Bloomery (-${ironCost.timber} Timber, -${ironCost.silver} Silver → +${ironCost.pipsGain} Pips)`
                  : `Stoke Bloomery Iron (-${ironCost.timber} Timber, -${ironCost.silver} Silver → +${ironCost.pipsGain} Pips)`}
            </button>
          </div>
        </div>

        {/* 3. Domestic Citadel Dials (Rations, Scribes, Walls & Exodus Arks) */}
        <div className="panel-surface triage-box">
          <div className="stepper-row">
            <h2 className="panel-title">Citadel Dials & Arks</h2>
            <span className="tabular" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              Defense: <strong>{forecast.homeDefensePower}</strong>
            </span>
          </div>
          {game.kingdomId === 'egypt' && (
            <div
              id="badge-nile-ambush-p2"
              className="tabular"
              style={{
                fontSize: '0.74rem',
                padding: '4px 8px',
                borderRadius: '3px',
                background:
                  game.kingdomState.nileAmbushCharges > 0
                    ? 'rgb(184 134 59 / 0.16)'
                    : 'rgb(27 23 20 / 0.05)',
                border: `1px solid ${
                  game.kingdomState.nileAmbushCharges > 0 ? 'var(--bronze-500)' : 'var(--border-hairline)'
                }`,
              }}
            >
              Nile Mouth Ambush:{' '}
              <strong>
                {game.kingdomState.nileAmbushCharges}/2{' '}
                {game.kingdomState.nileAmbushCharges > 0 ? 'Armed (+22 Def)' : 'Unarmed'}
              </strong>
            </div>
          )}

          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBlockEnd: '4px' }}>
              Granary Dole (Controls Grain vs. Mandate)
            </div>
            <div className="segmented-row" role="group" aria-label="Granary Rationing">
              {(['full', 'tight', 'starvation'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  className="seg-btn"
                  aria-pressed={game.allocations.granaryRation === r}
                  onClick={() => dispatch({ type: 'SET_GRANARY_RATION', ration: r })}
                >
                  {r === 'full' ? 'Full' : r === 'tight' ? 'Tight' : 'Starve'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBlockEnd: '4px' }}>
              Scribal Archive Stipend (Protects UI Literacy)
            </div>
            <div className="segmented-row" role="group" aria-label="Scribal Guild Funding">
              {(['full', 'reduced', 'none'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  id={`btn-scribe-${f}`}
                  className="seg-btn"
                  aria-pressed={game.allocations.scribeFunding === f}
                  onClick={() => dispatch({ type: 'SET_SCRIBE_FUNDING', funding: f })}
                >
                  {f === 'full' ? 'Full' : f === 'reduced' ? 'Half' : 'Cut'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={game.allocations.repairWalls}
              onClick={() =>
                dispatch({ type: 'TOGGLE_WALL_REPAIR', enabled: !game.allocations.repairWalls })
              }
            >
              {game.allocations.repairWalls ? '✓ ' : ''}Mend Walls (-{WALL_REPAIR_TIMBER} Timb → +{WALL_REPAIR_GAIN}%)
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={game.allocations.buildExodusArk}
              disabled={game.exodusArks >= 4}
              onClick={() =>
                dispatch({
                  type: 'TOGGLE_EXODUS_ARK',
                  enabled: !game.allocations.buildExodusArk,
                })
              }
            >
              {game.exodusArks >= 4
                ? '✓ 4/4 Arks Ready'
                : `${game.allocations.buildExodusArk ? '✓ ' : ''}Ark Hull (${game.exodusArks}/4) -${arkCost.timber}T`}
            </button>
          </div>
        </div>
          </div>
        </>
      )}
    </section>
  );
}
