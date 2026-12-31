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
  type EnvoyPurpose,
  type NodeId,
  type TradeRouteId,
} from '@last-kiln/sim';
import { getUiSprite, getUnitSprite, getVerdictStampSprite } from '../assets/assetManifest';
import { soundEngine } from '../audio/soundscape';
import { useGameStore } from '../store/gameStore';
import { CourtAndDistrictsPanel } from './CourtAndDistrictsPanel';
import { ReliefMapCanvas } from './ReliefMapCanvas';
import { WorldDiplomacyOverlays } from './WorldDiplomacyOverlays';

type MapTokenKind = 'galley' | 'chariot' | 'scout' | 'barge';

export function ReliefMapStage() {
  const game = useGameStore((s) => s.game);
  const selectedRouteId = useGameStore((s) => s.selectedRouteId);
  const setSelectedRoute = useGameStore((s) => s.setSelectedRoute);
  const dispatch = useGameStore((s) => s.dispatch);
  const activeMapToken = useGameStore((s) => s.activeMapToken);
  const setActiveMapToken = useGameStore((s) => s.setActiveMapToken);
  const setDraggingMapToken = useGameStore((s) => s.setDraggingMapToken);
  const archivistClarity = useGameStore((s) => s.archivistClarity);
  const focusLens = game.courtIntrigue?.scribeFocusLens ?? 'ledger';
  const chartsClear = game.pillars.literacy.tier >= 3 || archivistClarity || focusLens === 'charts';
  const [subTab, setSubTab] = useState<'map' | 'court'>('map');
  const [dockExpanded, setDockExpanded] = useState(false);
  const [envoyOpen, setEnvoyOpen] = useState(false);
  const foreignNodes = Object.values(game.nodes).filter((n) => !n.isPlayer && n.status !== 'fallen');
  const [envoyTarget, setEnvoyTarget] = useState<NodeId>(foreignNodes[0]?.id ?? 'hattusa');
  const [envoyPurpose, setEnvoyPurpose] = useState<EnvoyPurpose>('relief_plea');
  const [envoyCounterfeit, setEnvoyCounterfeit] = useState(false);
  const [envoySpoof, setEnvoySpoof] = useState<NodeId>('pi_ramesses');

  const forecast = computeTurnForecast(game);
  const scoutSkiffsLeft = Math.max(
    0,
    (game.warTable?.scoutSkiffsTotal ?? 2) - (game.warTable?.scoutSkiffsUsedThisTurn ?? 0),
  );
  const startTokenDrag = (
    e: React.PointerEvent<HTMLButtonElement>,
    kind: MapTokenKind,
    disabled: boolean,
  ) => {
    if (disabled || e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
        moved = true;
      }
      if (moved) {
        setDraggingMapToken({ kind, x: ev.clientX, y: ev.clientY });
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (moved) {
        // Dispatch custom drop event handled directly by ReliefMapCanvas hit-targets
        window.dispatchEvent(
          new CustomEvent('kiln-token-drop', {
            detail: { kind, clientX: ev.clientX, clientY: ev.clientY },
          }),
        );
        setDraggingMapToken(null);
      } else {
        // Quick click toggles armed token selection for click-to-place accessibility
        soundEngine.playBronzePing();
        setActiveMapToken(activeMapToken === kind ? null : kind);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };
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
  const canScrap =
    game.pillars.metallurgy.tier <= 3 || game.stockpile.tin < BRONZE_BATCH_TIN;
  const brittleStock = game.kilnState?.brittleBronzeStock ?? 0;
  const cedarStoked = Boolean(game.kilnState?.cedarStokedThisTurn);

  return (
    <section
      className={subTab === 'map' ? 'war-table-stage' : 'court-stage-wrap'}
      aria-label="Phase 2: The Relief Map — Supply Chain, Alloy Crucible & Domestic Triage"
    >
      <div className="subtab-bar war-table-subtabs" role="tablist" aria-label="Phase 2 Views">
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
        <div className="court-sheet">
          <CourtAndDistrictsPanel mode="map" />
        </div>
      ) : (
        <>
          {/* Single Full-Screen War-Table Interactive Overlay (Zero Inner Frame!) */}
          <ReliefMapCanvas interactive={true} fullScreenOverlay={true} />

          {/* Bottom-Docked Collapsible War-Table Foundry & Trade Bar */}
          <div className="war-table-dock" data-expanded={dockExpanded}>
            <WorldDiplomacyOverlays />
            {dockExpanded && (
              <div className="triage-grid war-table-drawer">
                {/* 1. Selected Trade Route Dispatch Dial & Escorts */}
                <div className="panel-surface triage-box">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <h2 className="panel-title">Trade Artery & Escorts</h2>
                    <select
                      aria-label="Select trade route"
                      className="carved-select"
                      value={activeRoute.id}
                      onChange={(e) => setSelectedRoute(e.target.value as TradeRouteId)}
                    >
                      {playerRoutes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                          {r.status === 'snapped' ? ' [Snapped]' : r.status === 'strained' ? ' [!]' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Partner: <strong>{partnerNode?.name}</strong> ({partnerNode?.status}) •{' '}
                    {activeRoute.kind === 'sea' ? 'Sea Lane' : 'Overland Road'} ({activeRoute.transitTurns}T)
                    {usable && (
                      <>
                        {' '}• Risk:{' '}
                        <strong className="tabular">
                          {chartsClear
                            ? `${piracyPct}%${game.pillars.literacy.tier <= 2 && focusLens === 'charts' ? ' (Charts)' : ''}`
                            : piracyPct >= 35
                              ? 'Perilous'
                              : piracyPct >= 18
                                ? 'Moderate'
                                : 'Low'}
                        </strong>
                      </>
                    )}
                  </div>

                  {!usable ? (
                    <div style={{ fontSize: '0.86rem', color: 'var(--crimson-500)', padding: '6px 0' }}>
                      This trade artery is severed or closed by collapse.
                    </div>
                  ) : (
                    <>
                      <div className="stepper-row">
                        <span style={{ fontSize: '0.86rem' }}>
                          {activeRoute.kind === 'sea' ? 'War Galley Escorts' : 'Chariot Guards'} (
                          {activeRoute.kind === 'sea' ? forecast.galleysAvailable : forecast.chariotsAvailable} home):
                        </span>
                        <div className="stepper-controls">
                          <button
                            type="button"
                            className="stepper-btn-minus"
                            aria-label="Remove escort"
                            disabled={activeRoute.escortAssigned <= 0}
                            onClick={() =>
                              dispatch({
                                type: 'SET_ROUTE_ESCORT',
                                routeId: activeRoute.id,
                                count: activeRoute.escortAssigned - 1,
                              })
                            }
                          />
                          <strong className="tabular" style={{ minInlineSize: '20px', textAlign: 'center' }}>
                            {activeRoute.escortAssigned}
                          </strong>
                          <button
                            type="button"
                            className="stepper-btn-plus"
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
                          />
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
                    <span className="tabular" style={{ fontSize: '0.8rem', color: 'var(--clay-baked)' }}>
                      {game.ironStage === 'tempered'
                        ? 'TEMPERED IRON'
                        : game.ironStage === 'early'
                          ? 'EARLY IRON'
                          : `Iron ${game.ironPips}/12`}
                    </span>
                  </div>

                  <div className="stepper-row">
                    <div style={{ fontSize: '0.86rem' }}>
                      <strong>
                        {game.allocations.useScrapSmelting ? 'Arsenical Copper Scrap' : 'Tin-Bronze Crucible'}
                      </strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {game.allocations.useScrapSmelting
                          ? `${SCRAP_BATCH_COPPER} Cu + ${SCRAP_BATCH_TIMBER} Timb → +${SCRAP_BATCH_OUTPUT} Brz`
                          : `${BRONZE_BATCH_COPPER} Cu + ${BRONZE_BATCH_TIN} Tin + ${BRONZE_BATCH_TIMBER} Timb → +${BRONZE_BATCH_OUTPUT} Brz`}
                      </div>
                    </div>
                    <div className="stepper-controls">
                      <button
                        type="button"
                        id="btn-bronze-minus"
                        className="stepper-btn-minus"
                        aria-label="Decrease bronze smelting batches"
                        disabled={game.allocations.bronzeBatches <= 0}
                        onClick={() =>
                          dispatch({
                            type: 'SET_BRONZE_BATCHES',
                            batches: game.allocations.bronzeBatches - 1,
                            useScrap: game.allocations.useScrapSmelting,
                          })
                        }
                      />
                      <strong className="tabular" style={{ minInlineSize: '22px', textAlign: 'center' }}>
                        {game.allocations.bronzeBatches}
                      </strong>
                      <button
                        type="button"
                        id="btn-bronze-plus"
                        className="stepper-btn-plus"
                        aria-label="Increase bronze smelting batches"
                        onClick={() =>
                          dispatch({
                            type: 'SET_BRONZE_BATCHES',
                            batches: game.allocations.bronzeBatches + 1,
                            useScrap: game.allocations.useScrapSmelting,
                          })
                        }
                      />
                    </div>
                  </div>

                  {canScrap && (
                    <button
                      type="button"
                      id="btn-toggle-scrap"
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
                        ? '✓ Desperate Brittle Bronze (Tin-Free)'
                        : 'Desperate Brittle Bronze (Tin-Free Scrap)'}
                    </button>
                  )}

                  {brittleStock > 0 && (
                    <div className="brittle-bronze-warn tabular" id="badge-brittle-bronze">
                      Brittle Stock: {brittleStock} batch{brittleStock === 1 ? '' : 'es'} (25% snap risk in assault)
                    </div>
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
                    {game.ironPips < 12 && (
                      <button
                        type="button"
                        id="btn-stoke-cedar"
                        className="seg-btn cedar-stoke-btn"
                        disabled={cedarStoked || game.citadelIntegrity <= 12}
                        onClick={() => dispatch({ type: 'STOKE_BLOOMERY_CEDAR' })}
                      >
                        {cedarStoked
                          ? '✓ Palace Cedars Burned This Season'
                          : 'Stoke Palace Cedar (+1 Iron Now • -8 Mandate, -6 Walls)'}
                      </button>
                    )}
                  </div>
                </div>

                {/* 3. Domestic Citadel Dials (Rations, Scribes, Walls & Exodus Arks) */}
                <div className="panel-surface triage-box">
                  <div className="stepper-row">
                    <h2 className="panel-title">Citadel Dials & Arks</h2>
                    <span className="tabular" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Defense: <strong>{forecast.homeDefensePower}</strong>
                    </span>
                  </div>
                  {game.kingdomId === 'egypt' && (
                    <div
                      id="badge-nile-ambush-p2"
                      className="tabular"
                      style={{
                        fontSize: '0.8rem',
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
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBlockEnd: '4px' }}>
                      Granary Dole (Grain vs. Mandate)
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
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBlockEnd: '4px' }}>
                      Scribal Archive Stipend (Protects Literacy)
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
                      {game.allocations.repairWalls ? '✓ ' : ''}Mend Walls (-{WALL_REPAIR_TIMBER}T → +{WALL_REPAIR_GAIN}%)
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
            )}

            {/* Compact Painted Bronze Token Tray — Drag onto map or click then click */}
            <div className="war-token-tray" role="toolbar" aria-label="War-Table Miniature Token Tray">
              {(
                [
                  {
                    kind: 'galley' as const,
                    label: 'Galley',
                    sprite: getUnitSprite('galley_idle'),
                    count: forecast.galleysAvailable,
                    hint: 'Drag onto sea lane to escort',
                    disabled: forecast.galleysAvailable <= 0,
                  },
                  {
                    kind: 'chariot' as const,
                    label: 'Chariot',
                    sprite: getUnitSprite('chariot_idle'),
                    count: forecast.chariotsAvailable,
                    hint: 'Drag onto road pass to guard',
                    disabled: forecast.chariotsAvailable <= 0,
                  },
                  {
                    kind: 'scout' as const,
                    label: 'Scout',
                    sprite: getUnitSprite('scout_skiff'),
                    count: scoutSkiffsLeft,
                    hint: 'Drag onto raider fleet to shadow (+8 Def)',
                    disabled: scoutSkiffsLeft <= 0 || game.seaPeoplesWaves.every((w) => w.scouted),
                  },
                  {
                    kind: 'barge' as const,
                    label: 'Barge',
                    sprite: getUnitSprite('merchant_barge'),
                    count: playerRoutes.filter((r) => isRouteUsableByPlayer(game, r)).length,
                    hint: 'Drag onto route to stage import',
                    disabled: !playerRoutes.some((r) => isRouteUsableByPlayer(game, r)),
                  },
                ]
              ).map((tok) => {
                const isArmed = activeMapToken === tok.kind;
                return (
                  <button
                    key={tok.kind}
                    type="button"
                    id={`btn-token-${tok.kind}`}
                    className="war-token-slot"
                    data-armed={isArmed}
                    disabled={tok.disabled}
                    aria-pressed={isArmed}
                    title={tok.hint}
                    onPointerDown={(e) => startTokenDrag(e, tok.kind, tok.disabled)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (!tok.disabled) setActiveMapToken(isArmed ? null : tok.kind);
                      }
                    }}
                  >
                    <span className="war-token-icon">
                      {tok.sprite ? <img src={tok.sprite} alt="" draggable={false} /> : null}
                    </span>
                    <span className="war-token-meta">
                      <span className="war-token-name">{tok.label}</span>
                      <span className="war-token-count tabular">×{tok.count}</span>
                    </span>
                  </button>
                );
              })}

              {(game.warTable?.harborChainTrapArmed || game.warTable?.reroutedConvoysThisTurn) && (
                <div className="war-table-status-badges" aria-live="polite">
                  {game.warTable?.harborChainTrapArmed && (
                    <span className="dock-staged-badge" id="badge-trap-armed">
                      CHAIN TRAP (+18)
                    </span>
                  )}
                  {game.warTable?.reroutedConvoysThisTurn && (
                    <button
                      type="button"
                      className="dock-staged-badge dock-staged-btn"
                      id="badge-reroute-active"
                      title="Click to restore direct coastal shipping"
                      onClick={() => dispatch({ type: 'TOGGLE_CONVOYS_REROUTE', enabled: false })}
                    >
                      REROUTED -65% ×
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Sleek Single-Row Docked War-Table Foundry & Trade Strip */}
            <div className="war-table-dock-bar">
              <div className="dock-group">
                <span className="dock-label">Artery</span>
                <select
                  aria-label="Quick select trade artery"
                  className="carved-select dock-select"
                  value={activeRoute.id}
                  onChange={(e) => setSelectedRoute(e.target.value as TradeRouteId)}
                >
                  {playerRoutes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
                {activeRoute.order && (
                  <span className="dock-staged-badge">
                    {activeRoute.order.mode === 'aid'
                      ? 'AID'
                      : `+${activeRoute.order.receiveResource?.toUpperCase()}`}
                  </span>
                )}
              </div>

              <div className="dock-group">
                <span className="dock-label">Bronze</span>
                <button
                  type="button"
                  className="stepper-btn-minus"
                  aria-label="Quick decrease bronze batch"
                  disabled={game.allocations.bronzeBatches <= 0}
                  onClick={() =>
                    dispatch({
                      type: 'SET_BRONZE_BATCHES',
                      batches: game.allocations.bronzeBatches - 1,
                      useScrap: game.allocations.useScrapSmelting,
                    })
                  }
                />
                <strong className="tabular dock-count">{game.allocations.bronzeBatches}</strong>
                <button
                  type="button"
                  className="stepper-btn-plus"
                  aria-label="Quick increase bronze batch"
                  onClick={() =>
                    dispatch({
                      type: 'SET_BRONZE_BATCHES',
                      batches: game.allocations.bronzeBatches + 1,
                      useScrap: game.allocations.useScrapSmelting,
                    })
                  }
                />
              </div>

              <div className="dock-group">
                <span className="dock-label">Iron</span>
                <button
                  type="button"
                  id="btn-dock-iron-toggle"
                  className="stone-toggle-btn"
                  aria-pressed={game.allocations.fundIronBloomery}
                  aria-label="Toggle Bloomery Iron funding"
                  disabled={game.ironPips >= 12}
                  onClick={() =>
                    dispatch({
                      type: 'TOGGLE_IRON_BLOOMERY',
                      enabled: !game.allocations.fundIronBloomery,
                    })
                  }
                />
              </div>

              <div className="dock-group">
                <span className="dock-label">Walls</span>
                <button
                  type="button"
                  id="btn-dock-walls-toggle"
                  className="stone-toggle-btn"
                  aria-pressed={game.allocations.repairWalls}
                  aria-label="Toggle Citadel Wall repairs"
                  onClick={() =>
                    dispatch({
                      type: 'TOGGLE_WALL_REPAIR',
                      enabled: !game.allocations.repairWalls,
                    })
                  }
                />
              </div>

              <button
                type="button"
                id="btn-open-envoy-modal"
                className="btn-subtle envoy-dock-btn"
                disabled={Boolean(game.diplomacy?.envoySentThisTurn) || foreignNodes.length === 0}
                onClick={() => setEnvoyOpen(true)}
                title="Dispatch one proactive royal envoy per season (or forge a counterfeit seal)"
              >
                {getUiSprite('icon_envoy_tablet') && (
                  <img
                    src={getUiSprite('icon_envoy_tablet')!}
                    alt=""
                    aria-hidden="true"
                    style={{ inlineSize: '18px', blockSize: '18px', objectFit: 'contain' }}
                  />
                )}
                {game.diplomacy?.envoySentThisTurn ? 'Envoy Sent' : 'Press Envoy Tablet'}
              </button>

              <button
                type="button"
                id="btn-war-table-drawer"
                className="btn-subtle"
                aria-expanded={dockExpanded}
                onClick={() => setDockExpanded((e) => !e)}
              >
                {dockExpanded ? 'Hide Foundry & Trade ▼' : 'Trade & Foundry ▲'}
              </button>
            </div>
          </div>

          {envoyOpen && (() => {
            const archivistLoyal = game.ministers?.archivist?.status === 'loyal';
            const forgeSurcharge = envoyCounterfeit && !archivistLoyal ? 25 : 0;
            const baseCost =
              envoyPurpose === 'relief_plea'
                ? 35
                : envoyPurpose === 'redirect_raiders'
                  ? 40
                  : envoyPurpose === 'dynastic_marriage'
                    ? 45
                    : 0;
            const totalCost = baseCost + forgeSurcharge;
            const exposureRiskPct = Math.round(
              Math.min(
                0.78,
                Math.max(
                  0.08,
                  0.18 +
                    (game.diplomacy?.whisperHeat ?? 0) * 0.006 -
                    (archivistLoyal ? 0.14 : 0) -
                    (game.pillars.literacy.tier >= 4 ? 0.08 : 0),
                ),
              ) * 100,
            );
            const cfSeal = getVerdictStampSprite('seal_counterfeit');
            return (
              <div className="envoy-modal-backdrop" role="dialog" aria-modal="true" aria-label="Proactive Royal Envoy & Whisper Network">
                <div className="envoy-modal-card">
                  <div className="stepper-row">
                    <div>
                      <div className="decree-kicker">TWO-WAY DIPLOMACY • ONCE PER SEASON</div>
                      <h2 className="display-font" style={{ fontSize: '1.15rem' }}>
                        Press Royal Envoy Tablet
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="intercept-wheel-close"
                      aria-label="Close envoy modal"
                      onClick={() => setEnvoyOpen(false)}
                    >
                      ×
                    </button>
                  </div>

                  <div className="envoy-form-grid">
                    <label className="bargain-dial">
                      <span>Target Kingdom</span>
                      <select
                        id="select-envoy-target"
                        className="carved-select"
                        value={envoyTarget}
                        onChange={(e) => setEnvoyTarget(e.target.value as NodeId)}
                      >
                        {foreignNodes.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.name} (Trust {n.trust}%)
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="bargain-dial">
                      <span>Envoy Purpose</span>
                      <select
                        id="select-envoy-purpose"
                        className="carved-select"
                        value={envoyPurpose}
                        onChange={(e) => setEnvoyPurpose(e.target.value as EnvoyPurpose)}
                      >
                        <option value="relief_plea">Plea for Relief (-35S → +Grain/Cu/Tin)</option>
                        <option value="raider_warning">Share Raider Warning (Free → +10 Trust)</option>
                        <option value="redirect_raiders">Redirect Raiders (-40S → Weaken Wave)</option>
                        <option value="dynastic_marriage">Dynastic Marriage (-45S → Pact)</option>
                      </select>
                    </label>
                  </div>

                  <div className="whisper-toggle-box" data-active={envoyCounterfeit}>
                    {cfSeal && (
                      <img src={cfSeal} alt="" aria-hidden="true" className="counterfeit-seal-img" />
                    )}
                    <div style={{ flex: 1, minInlineSize: 0 }}>
                      <label className="whisper-check-row">
                        <input
                          type="checkbox"
                          id="chk-counterfeit-seal"
                          checked={envoyCounterfeit}
                          onChange={(e) => setEnvoyCounterfeit(e.target.checked)}
                        />
                        <strong>Use Counterfeit Foreign Seal (Whisper Network)</strong>
                      </label>
                      <div style={{ fontSize: '0.72rem', color: 'var(--ink-700)', marginBlockStart: '2px' }}>
                        {archivistLoyal
                          ? `Loyal Archivist covers forgery fee • Exposure Risk: ${exposureRiskPct}%`
                          : `+25S black-market carver fee • Exposure Risk: ${exposureRiskPct}%`}
                      </div>
                      {envoyCounterfeit && (
                        <select
                          aria-label="Spoofed foreign sender"
                          className="carved-select"
                          style={{ marginBlockStart: '6px' }}
                          value={envoySpoof}
                          onChange={(e) => setEnvoySpoof(e.target.value as NodeId)}
                        >
                          {foreignNodes
                            .filter((n) => n.id !== envoyTarget)
                            .map((n) => (
                              <option key={n.id} value={n.id}>
                                Stamp as: {n.name}
                              </option>
                            ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {game.diplomacy?.lastEnvoyLog && (
                    <div style={{ fontSize: '0.74rem', fontStyle: 'italic', color: 'var(--ink-700)' }}>
                      Last Dispatch: {game.diplomacy.lastEnvoyLog}
                    </div>
                  )}

                  <div className="stepper-row" style={{ marginBlockStart: '4px' }}>
                    <span className="tabular" style={{ fontSize: '0.78rem' }}>
                      Cost: <strong>{totalCost} Silver</strong> • Whisper Heat: <strong>{game.diplomacy?.whisperHeat ?? 0}%</strong>
                    </span>
                    <button
                      type="button"
                      id="btn-send-envoy"
                      className="btn-primary-cta"
                      disabled={game.stockpile.silver < totalCost}
                      onClick={() => {
                        dispatch({
                          type: 'SEND_PROACTIVE_ENVOY',
                          targetNode: envoyTarget,
                          purpose: envoyPurpose,
                          counterfeit: envoyCounterfeit,
                          spoofSender: envoyCounterfeit ? envoySpoof : undefined,
                        });
                        setEnvoyOpen(false);
                      }}
                    >
                      Seal &amp; Dispatch Envoy →
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </>
      )}
    </section>
  );
}
